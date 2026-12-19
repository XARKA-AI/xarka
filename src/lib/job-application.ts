/*
 * The application form's rules, shared by the popup (components/ApplicationDialog.tsx) and the function that
 * emails the application (api/careers.ts), so both say the same words about a problem. The server checks
 * everything again. Keep this file free of imports: Vercel runs it outside Vite.
 */

/**
 * Microsoft Graph refuses a sendMail request over 4 MB, and an attached file grows by a third on the way, so
 * this is the largest CV that always fits with the answers.
 */
export const CV_MAX_BYTES = 2.5 * 1024 * 1024;
export const CV_LIMIT_TEXT = "2.5 MB";
export const TEXT_MIN = 10;
export const TEXT_MAX = 3000;

export type ApplicationFields = {
  /** a role's slug, or "open" */
  opportunity: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  background: string;
  linkedinUrl: string;
  portfolioUrl: string;
  availability: string;
  /** asked on an open application only */
  workInterest: string;
  whyInterested: string;
  project: string;
  source: string;
  sourceOther: string;
};

export type FieldKey = keyof ApplicationFields | "cv";
export type FieldErrors = Partial<Record<FieldKey, string>>;

export const EMPTY_FIELDS: ApplicationFields = {
  opportunity: "open",
  fullName: "",
  email: "",
  phone: "",
  city: "",
  background: "",
  linkedinUrl: "",
  portfolioUrl: "",
  availability: "",
  workInterest: "",
  whyInterested: "",
  project: "",
  source: "",
  sourceOther: "",
};

/** In the order the form shows them, so the first problem can be focused. */
export const FIELD_ORDER: FieldKey[] = [
  "opportunity",
  "fullName",
  "email",
  "phone",
  "city",
  "background",
  "cv",
  "linkedinUrl",
  "portfolioUrl",
  "availability",
  "workInterest",
  "whyInterested",
  "project",
  "source",
  "sourceOther",
];

/** What each answer is called, on the form and in the email. */
export const LABELS: Record<FieldKey, string> = {
  opportunity: "Opportunity",
  fullName: "Full name",
  email: "Email address",
  phone: "Phone number",
  city: "Current city",
  background: "Current occupation or educational background",
  cv: "Resume / CV",
  linkedinUrl: "LinkedIn profile",
  portfolioUrl: "Portfolio, GitHub or relevant work link",
  availability: "Availability to start",
  workInterest: "What would you like to work on at Xarka?",
  whyInterested: "Why are you interested in Xarka?",
  project: "Something you've built, or a hard problem you've personally worked on",
  source: "How did you discover Xarka?",
  sourceOther: "Tell us where",
};

export const AVAILABILITY: Record<string, string> = {
  immediately: "Immediately",
  within_1_month: "Within a month",
  "1_to_3_months": "In 1 to 3 months",
  over_3_months: "In more than 3 months",
  not_sure: "Not sure yet",
};

export const SOURCES: Record<string, string> = {
  google_search: "Google search",
  linkedin: "LinkedIn",
  ai_assistant: "An AI assistant (ChatGPT, Gemini, Perplexity…)",
  xarka: "Xarka website or product",
  college: "College or university",
  referral: "Referral",
  job_platform: "Job or internship platform",
  other: "Other",
};

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_CHARS = /^[0-9+()\-.\s]{7,32}$/;
const HAS_LETTER = /\p{L}/u;
const LINK_IN_NAME = /(https?:\/\/|www\.|@)/i;

export const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

/** A typed link with its https:// added, or null when it is not a web address. */
export const fullUrl = (value: string): string | null => {
  const raw = oneLine(value);
  if (!raw || raw.length > 500 || raw.includes(" ")) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
};

const checkUrl = (value: string, linkedin: boolean) => {
  if (!oneLine(value)) return undefined;
  const url = fullUrl(value);
  if (!url) return "Enter a full link, for example https://github.com/your-name.";
  const host = new URL(url).hostname.toLowerCase();
  if (linkedin && host !== "linkedin.com" && !host.endsWith(".linkedin.com")) {
    return "Enter your LinkedIn profile link (linkedin.com/in/…).";
  }
  return undefined;
};

export const checkCv = (file: { name: string; size: number } | null) => {
  if (!file) return `Attach your CV (PDF or Word, up to ${CV_LIMIT_TEXT}).`;
  if (!/\.(pdf|docx)$/i.test(file.name)) return "Upload your CV as a PDF or a Word (.docx) file.";
  if (file.size === 0) return "That file is empty. Choose your CV again.";
  if (file.size > CV_MAX_BYTES) return `Your CV must be ${CV_LIMIT_TEXT} or smaller.`;
  return undefined;
};

const checkAnswer = (value: string, whenEmpty: string) => {
  const length = value.trim().length;
  if (length > TEXT_MAX) return `Keep this under ${TEXT_MAX.toLocaleString("en-IN")} characters.`;
  if (length >= TEXT_MIN) return undefined;
  return length > 0 ? `A little more, please: at least ${TEXT_MIN} characters.` : whenEmpty;
};

export const validateField = (
  key: FieldKey,
  fields: ApplicationFields,
  cv: { name: string; size: number } | null,
): string | undefined => {
  if (key === "cv") return checkCv(cv);
  const text = oneLine(fields[key]);
  switch (key) {
    case "opportunity":
      return text ? undefined : "Choose an opportunity.";
    case "fullName":
      return text.length >= 2 && text.length <= 120 && HAS_LETTER.test(text) && !LINK_IN_NAME.test(text)
        ? undefined
        : "Enter your full name.";
    case "email":
      return EMAIL.test(text) && text.length <= 254 ? undefined : "Enter a valid email address.";
    case "phone": {
      if (!text) return "Enter your phone number.";
      const digits = text.replace(/\D/g, "").length;
      return PHONE_CHARS.test(text) && digits >= 7 && digits <= 15
        ? undefined
        : "Enter a phone number with its country code.";
    }
    case "city":
      return text.length >= 2 && text.length <= 80 && HAS_LETTER.test(text) ? undefined : "Enter the city you live in.";
    case "background":
      return text.length >= 2 && text.length <= 300
        ? undefined
        : "Tell us what you do now, or what you study (up to 300 characters).";
    case "linkedinUrl":
      return checkUrl(text, true);
    case "portfolioUrl":
      return checkUrl(text, false);
    case "availability":
      return Object.keys(AVAILABILITY).includes(text) ? undefined : "Choose when you could start.";
    case "workInterest":
      return fields.opportunity === "open"
        ? checkAnswer(fields.workInterest, "Tell us what you'd like to work on at Xarka.")
        : undefined;
    case "whyInterested":
      return checkAnswer(fields.whyInterested, "Tell us why you're interested in Xarka.");
    case "project":
      return checkAnswer(fields.project, "Tell us about something you've built or a problem you've worked on.");
    case "source":
      return Object.keys(SOURCES).includes(text) ? undefined : "Tell us how you found Xarka.";
    case "sourceOther":
      return text.length <= 200 ? undefined : "Keep this under 200 characters.";
  }
};

export const validateApplication = (fields: ApplicationFields, cv: { name: string; size: number } | null) => {
  const errors: FieldErrors = {};
  for (const key of FIELD_ORDER) {
    const problem = validateField(key, fields, cv);
    if (problem) errors[key] = problem;
  }
  return errors;
};
