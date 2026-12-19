import type { IncomingHttpHeaders } from "node:http";
import { ConfidentialClientApplication } from "@azure/msal-node";
import { Client } from "@microsoft/microsoft-graph-client";
// Vercel runs this as a native ES module, which needs the .js on its own files.
import { APPLY_EMAIL, JOBS, OPEN_APPLICATION } from "../src/content/careers.js";
import {
  AVAILABILITY,
  CV_MAX_BYTES,
  EMPTY_FIELDS,
  LABELS,
  SOURCES,
  fullUrl,
  oneLine,
  validateApplication,
  type ApplicationFields,
} from "../src/lib/job-application.js";

/*
 * An application from the careers popup, emailed the way LawgicHub's are: one email to the hiring inbox with the
 * answers, the CV attached and Reply-To set to the candidate, then a short acknowledgement to the candidate.
 * It goes out through the same Microsoft mailbox as the contact form (api/contact.ts).
 *
 * There is no database here, so the email IS the record: the popup is told "received" only once Microsoft has
 * accepted the email to the hiring inbox. The mailbox's Sent folder keeps a copy.
 */

type ApiRequest = { method?: string; headers: IncomingHttpHeaders; body?: unknown };
type ApiResponse = {
  setHeader(name: string, value: string): void;
  status(code: number): { json(body: unknown): void };
};

const hiringInbox = () => process.env.CAREERS_INBOX_EMAIL?.trim() || APPLY_EMAIL;

// --- Rate limiting (in-memory, per instance) ---
const MAX_REQUESTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const requestLog = new Map<string, number[]>();

const isRateLimited = (ip: string) => {
  const now = Date.now();
  const recent = (requestLog.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  requestLog.set(ip, [...recent, now]);
  return false;
};

// --- Reading the application ---
const MIN_FILL_MS = 3000;

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};
const text = (value: unknown) => (typeof value === "string" ? value.split("\u0000").join("") : "");

const LONG_ANSWERS = new Set<string>(["workInterest", "whyInterested", "project"]);

const readFields = (body: Record<string, unknown>): ApplicationFields => {
  const fields = { ...EMPTY_FIELDS };
  for (const key of Object.keys(fields) as (keyof ApplicationFields)[]) {
    const value = text(body[key]);
    fields[key] = LONG_ANSWERS.has(key) ? value.trim() : oneLine(value);
  }
  return fields;
};

const CV_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Whether the bytes are what the file's name says: a PDF, or a zip holding a Word document. */
const isRealCv = (kind: keyof typeof CV_TYPES, data: Buffer) =>
  kind === "pdf"
    ? data.subarray(0, 1024).includes("%PDF-")
    : data.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && data.includes("word/");

// --- The two emails ---
const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const link = (value: string) => {
  const url = fullUrl(value);
  return url ? `<a href="${escapeHtml(url)}" style="color:#006644;">${escapeHtml(value)}</a>` : "Not given";
};

const layout = (content: string) => `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1d23;font-size:15px;line-height:1.6;">
  <p style="margin:0 0 28px;font-size:15px;font-weight:bold;letter-spacing:2px;">XARKA</p>
  ${content}
</div>`;

const notifyEmail = (role: string, fields: ApplicationFields, cvName: string) => {
  const appliedAt = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
  const source =
    fields.source === "other" && fields.sourceOther ? `Other: ${fields.sourceOther}` : SOURCES[fields.source];
  const rows: [string, string][] = [
    ["Role", escapeHtml(role)],
    ["Name", escapeHtml(fields.fullName)],
    ["Email", `<a href="mailto:${escapeHtml(fields.email)}" style="color:#006644;">${escapeHtml(fields.email)}</a>`],
    ["Phone", escapeHtml(fields.phone)],
    ["City", escapeHtml(fields.city)],
    ["Background", escapeHtml(fields.background)],
    ["Can start", escapeHtml(AVAILABILITY[fields.availability])],
    ["Found us through", escapeHtml(source)],
    ["LinkedIn", link(fields.linkedinUrl)],
    ["Work link", link(fields.portfolioUrl)],
    ["CV", `${escapeHtml(cvName)} (attached)`],
    ["Applied", `${escapeHtml(appliedAt)} IST`],
  ];
  const answer = (title: string, value: string) => `
  <p style="margin:28px 0 6px;font-weight:bold;">${escapeHtml(title)}</p>
  <p style="margin:0;white-space:pre-wrap;">${escapeHtml(value)}</p>`;

  return {
    subject: `New application: ${role} · ${fields.fullName}`,
    html: layout(`
  <h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;">New application</h1>
  <table style="width:100%;border-collapse:collapse;">
    ${rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:7px 16px 7px 0;color:#5f6673;width:130px;vertical-align:top;">${label}</td><td style="padding:7px 0;vertical-align:top;">${value}</td></tr>`,
      )
      .join("\n    ")}
  </table>
  ${fields.opportunity === OPEN_APPLICATION.slug ? answer(LABELS.workInterest, fields.workInterest) : ""}
  ${answer(LABELS.whyInterested, fields.whyInterested)}
  ${answer(LABELS.project, fields.project)}
  <p style="margin:32px 0 0;color:#5f6673;font-size:13px;">Reply to this email to write to the candidate.</p>`),
  };
};

/** The acknowledgement goes to whatever address was typed, so a "name" that is a web address is never repeated in it. */
const firstName = (fullName: string) => {
  const first = fullName.split(" ")[0];
  return /[.:/\\]/.test(first) && !/^\p{L}{1,2}\.$/u.test(first) ? "there" : first;
};

const acknowledgementEmail = (fields: ApplicationFields) => ({
  subject: "We've received your application | Xarka",
  html: layout(
    [
      `Hi ${firstName(fields.fullName)},`,
      "Thank you for your interest in working with Xarka.",
      "We've received your application and will review your background and interests. If we see a potential fit, we'll reach out to discuss the opportunity further.",
      "Thank you for taking the time to introduce yourself.",
      "Team Xarka",
    ]
      .map((line) => `<p style="margin:0 0 16px;">${escapeHtml(line)}</p>`)
      .join("\n  "),
  ),
});

// --- Sending ---
type Mail = {
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  attachment?: { name: string; contentType: string; data: Buffer };
};

const getGraphClient = async () => {
  const msalClient = new ConfidentialClientApplication({
    auth: {
      clientId: process.env.AZURE_CLIENT_ID!,
      clientSecret: process.env.AZURE_CLIENT_SECRET!,
      authority: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}`,
    },
  });
  const result = await msalClient.acquireTokenByClientCredential({
    scopes: ["https://graph.microsoft.com/.default"],
  });
  if (!result?.accessToken) throw new Error("Failed to acquire OAuth2 access token");
  return Client.init({ authProvider: (done) => done(null, result.accessToken) });
};

const sendMail = (client: Client, mail: Mail) =>
  client.api(`/users/${process.env.SMTP_USER}/sendMail`).post({
    message: {
      subject: mail.subject,
      body: { contentType: "HTML", content: mail.html },
      from: { emailAddress: { address: process.env.SMTP_USER } },
      toRecipients: [{ emailAddress: { address: mail.to } }],
      replyTo: [{ emailAddress: { address: mail.replyTo } }],
      ...(mail.attachment && {
        attachments: [
          {
            "@odata.type": "#microsoft.graph.fileAttachment",
            name: mail.attachment.name,
            contentType: mail.attachment.contentType,
            contentBytes: mail.attachment.data.toString("base64"),
          },
        ],
      }),
    },
  });

// --- Handler ---
export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }
  if (!String(req.headers["content-type"] ?? "").toLowerCase().includes("application/json")) {
    return res.status(415).json({ success: false, message: "Content-Type must be application/json." });
  }
  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "unknown";
  if (isRateLimited(ip)) {
    return res
      .status(429)
      .json({ success: false, message: "Too many attempts from this connection. Please wait a few minutes and try again." });
  }

  const body = record(req.body);

  // A bot that fills the hidden field, or sends in an instant, is told "received" and nothing goes out.
  if (text(body.website).trim() || !(Number(body.elapsedMs) >= MIN_FILL_MS)) {
    return res.status(200).json({ success: true });
  }

  const fields = readFields(body);
  const opportunity = [OPEN_APPLICATION, ...JOBS].find(({ slug }) => slug === fields.opportunity);
  if (!opportunity) {
    const message = "This role is no longer open. Choose another one.";
    return res.status(400).json({ success: false, message, errors: { opportunity: message } });
  }

  const upload = record(body.cv);
  const cvName = oneLine(text(upload.name)).replace(/[\\/:*?"<>|]/g, "-").slice(-150);
  const cvData = Buffer.from(text(upload.data), "base64");
  const errors = validateApplication(fields, cvName ? { name: cvName, size: cvData.length } : null);
  const kind = /\.pdf$/i.test(cvName) ? "pdf" : "docx";
  if (!errors.cv && !isRealCv(kind, cvData)) {
    errors.cv = "That file could not be read as a PDF or Word document. Choose your CV again.";
  }
  if (Object.keys(errors).length) {
    return res
      .status(cvData.length > CV_MAX_BYTES ? 413 : 400)
      .json({ success: false, message: "Please fix the highlighted fields.", errors });
  }

  let client: Client;
  try {
    client = await getGraphClient();
    await sendMail(client, {
      to: hiringInbox(),
      replyTo: fields.email,
      ...notifyEmail(opportunity.title, fields, cvName),
      attachment: { name: cvName, contentType: CV_TYPES[kind], data: cvData },
    });
  } catch (error) {
    console.error("careers: application email not sent:", error);
    return res
      .status(502)
      .json({ success: false, message: "We couldn't send your application just now. Please try again in a minute." });
  }

  // The application is in. The acknowledgement can only add to that, never take it back.
  try {
    await sendMail(client, { to: fields.email, replyTo: hiringInbox(), ...acknowledgementEmail(fields) });
  } catch (error) {
    console.error("careers: acknowledgement not sent:", error);
  }
  return res.status(200).json({ success: true });
}
