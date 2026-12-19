import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/careers";
import ApplicationDialog from "@/components/ApplicationDialog";
import { APPLY_EMAIL, JOBS, jobPath, jobPostingSchema } from "@/content/careers";
import { CV_MAX_BYTES } from "@/lib/job-application";

type SentMail = {
  subject: string;
  body: { content: string };
  toRecipients: { emailAddress: { address: string } }[];
  replyTo: { emailAddress: { address: string } }[];
  attachments?: { name: string; contentType: string; contentBytes: string }[];
};

const post = vi.hoisted(() => vi.fn());
vi.mock("@azure/msal-node", () => ({
  ConfidentialClientApplication: class {
    acquireTokenByClientCredential = async () => ({ accessToken: "test" });
  },
}));
vi.mock("@microsoft/microsoft-graph-client", () => ({ Client: { init: () => ({ api: () => ({ post }) }) } }));

const pdf = (size = 200) => Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(size)]).toString("base64");
const application = {
  opportunity: "founding-engineer",
  fullName: "Asha <b>Rao</b>",
  email: "asha@example.com",
  phone: "+91 98200 00000",
  city: "Pune",
  background: "Maintenance engineer",
  linkedinUrl: "linkedin.com/in/asha",
  portfolioUrl: "",
  availability: "within_1_month",
  workInterest: "",
  whyInterested: "Twins that are tied to real machinery.",
  project: "Rebuilt a press line's vibration monitoring.",
  source: "linkedin",
  sourceOther: "",
  cv: { name: "Asha CV.pdf", data: pdf() },
  elapsedMs: 60_000,
  website: "",
};

let visitor = 0;
const send = async (change: Record<string, unknown> = {}) => {
  const reply = { status: 0, body: {} as { success?: boolean; errors?: Record<string, string> } };
  visitor += 1;
  await handler(
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${visitor}` },
      body: { ...application, ...change },
    },
    {
      setHeader: () => undefined,
      status: (code) => ({
        json: (body) => {
          reply.status = code;
          reply.body = body as typeof reply.body;
        },
      }),
    },
  );
  return reply;
};
const mails = () => post.mock.calls.map(([payload]) => (payload as { message: SentMail }).message);

beforeEach(() => {
  post.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("emailing an application", () => {
  it("emails the hiring inbox with the CV, then acknowledges to the candidate", async () => {
    expect(await send()).toMatchObject({ status: 200, body: { success: true } });
    const [toInbox, toCandidate] = mails();

    expect(toInbox.toRecipients[0].emailAddress.address).toBe(APPLY_EMAIL);
    expect(toInbox.replyTo[0].emailAddress.address).toBe("asha@example.com");
    expect(toInbox.attachments).toMatchObject([
      { name: "Asha CV.pdf", contentType: "application/pdf", contentBytes: application.cv.data },
    ]);
    expect(toInbox.body.content).toContain("Asha &lt;b&gt;Rao&lt;/b&gt;");
    expect(toInbox.body.content).toContain("Within a month");

    expect(toCandidate.toRecipients[0].emailAddress.address).toBe("asha@example.com");
    expect(toCandidate.replyTo[0].emailAddress.address).toBe(APPLY_EMAIL);
    expect(toCandidate.attachments).toBeUndefined();
  });

  it("does not say received when the email to the hiring inbox fails", async () => {
    post.mockRejectedValue(new Error("mailbox unavailable"));
    expect(await send()).toMatchObject({ status: 502, body: { success: false } });
  });

  it("still says received when only the acknowledgement fails", async () => {
    post.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("no such address"));
    expect(await send()).toMatchObject({ status: 200, body: { success: true } });
  });

  it("sends nothing for a bot, a bad CV, missing answers or an unknown role", async () => {
    expect((await send({ website: "spam.example" })).status).toBe(200);
    expect((await send({ elapsedMs: 100 })).status).toBe(200);
    expect((await send({ cv: { name: "cv.pdf", data: Buffer.from("MZ not a pdf").toString("base64") } })).body.errors?.cv).toBeTruthy();
    expect((await send({ cv: { name: "cv.pdf", data: pdf(CV_MAX_BYTES) } })).status).toBe(413);
    expect((await send({ cv: undefined, email: { $ne: 1 }, availability: "constructor" })).body.errors).toMatchObject({
      cv: expect.any(String),
      email: expect.any(String),
      availability: expect.any(String),
    });
    expect((await send({ opportunity: "head-of-growth" })).status).toBe(400);
    expect(post).not.toHaveBeenCalled();
  });

  it("names the role, and asks an open application what they would work on", async () => {
    await send({ opportunity: "ai-research-engineer" });
    expect(mails()[0].subject).toBe("New application: AI Research Engineer · Asha <b>Rao</b>");

    expect((await send({ opportunity: "open" })).body.errors).toEqual({ workInterest: expect.any(String) });
    await send({ opportunity: "open", workInterest: "Evaluating agents on real plant data." });
    expect(mails()[2].subject).toContain("Open application");
    expect(mails()[2].body.content).toContain("Evaluating agents on real plant data.");
  });

  it("never repeats a web address given as a name to the candidate", async () => {
    await send({ fullName: "win-prizes.example/x now" });
    expect(mails()[1].body.content).not.toContain("win-prizes");
  });

  it("keeps the largest allowed CV inside Microsoft's 4 MB request limit", async () => {
    await send({
      cv: { name: "cv.pdf", data: pdf(CV_MAX_BYTES - 9) },
      opportunity: "open",
      workInterest: "अ".repeat(3000),
      whyInterested: "अ".repeat(3000),
      project: "अ".repeat(3000),
    });
    expect(Buffer.byteLength(JSON.stringify(post.mock.calls[0][0]))).toBeLessThan(4 * 1000 * 1000);
  });
});

describe("the application popup", () => {
  const type = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it("names the problems and sends nothing until they are fixed", () => {
    Element.prototype.scrollIntoView = vi.fn();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ApplicationDialog opportunity="founding-engineer" onClose={() => undefined} />);

    fireEvent.click(screen.getByRole("button", { name: "Send application" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText(/Attach your CV/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    type(/Full name/, "Asha Rao");
    expect(screen.queryByText("Enter your full name.")).not.toBeInTheDocument();
  });

  it("keeps what was typed when it is closed and opened again", async () => {
    const { rerender } = render(<ApplicationDialog opportunity="founding-engineer" onClose={() => undefined} />);
    type(/Full name/, "Asha Rao");
    rerender(<ApplicationDialog opportunity={null} onClose={() => undefined} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    rerender(<ApplicationDialog opportunity="founding-engineer" onClose={() => undefined} />);
    expect(screen.getByLabelText(/Full name/)).toHaveValue("Asha Rao");
  });

  it("opens on the role that was clicked, and asks one more question of an open application", () => {
    const { rerender } = render(<ApplicationDialog opportunity="ai-research-engineer" onClose={() => undefined} />);
    expect(screen.getByRole("dialog", { name: "Apply for AI Research Engineer" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/What would you like to work on/)).not.toBeInTheDocument();
    rerender(<ApplicationDialog opportunity="open" onClose={() => undefined} />);
    expect(screen.getByLabelText(/What would you like to work on/)).toBeInTheDocument();
  });
});

describe("what search engines are told", () => {
  it("gives Google each role's own pay", () => {
    const posting = (slug: string) =>
      jobPostingSchema(JOBS.find((job) => job.slug === slug)!, "https://www.xarka.in");
    expect(posting("founding-engineer")).toMatchObject({
      jobBenefits: "ESOPs",
      employmentType: "FULL_TIME",
      baseSalary: { value: { minValue: 1200000, maxValue: 2400000, unitText: "YEAR" } },
    });
    expect(posting("founding-engineer").description).toContain("₹12–24 LPA + ESOPs");
    expect(posting("research-intern-physical-ai")).toMatchObject({
      employmentType: "INTERN",
      baseSalary: { value: { minValue: 15000, maxValue: 30000, unitText: "MONTH" } },
    });
    expect(posting("ai-research-engineer")).not.toHaveProperty("jobBenefits");
  });

  it("lists every role in the sitemap, and no role that is gone", () => {
    const sitemap = fs.readFileSync("public/sitemap.xml", "utf8");
    const listed = [...sitemap.matchAll(/xarka\.in(\/careers\/[^<]+)/g)].map((match) => match[1]);
    expect(listed.sort()).toEqual(JOBS.map(jobPath).sort());
  });
});
