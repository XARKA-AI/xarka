import { useLayoutEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Paperclip, Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { JOBS, OPEN_APPLICATION } from "@/content/careers";
import {
  AVAILABILITY,
  CV_LIMIT_TEXT,
  EMPTY_FIELDS,
  FIELD_ORDER,
  LABELS,
  SOURCES,
  TEXT_MAX,
  validateApplication,
  validateField,
  type ApplicationFields,
  type FieldErrors,
  type FieldKey,
} from "@/lib/job-application";
import { cn } from "@/lib/utils";

/*
 * The application form every Apply opens, built like LawgicHub's: what was typed is kept when the popup is closed
 * and opened again, typing never raises an error, a click outside does not close it, and "Application received."
 * shows only once the server says the email to the hiring inbox went (api/careers.ts).
 */

const OPPORTUNITIES = Object.fromEntries([...JOBS, OPEN_APPLICATION].map(({ slug, title }) => [slug, title]));
const OPTIONAL = new Set<FieldKey>(["linkedinUrl", "portfolioUrl", "sourceOther"]);
const id = (key: string) => `apply-${key}`;

// 16px on phones: below that an iPhone zooms the page when a box is tapped.
const box =
  "w-full rounded-lg border-0 bg-foreground/[0.06] px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:bg-foreground/[0.08] focus:bg-foreground/[0.1] focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-60 aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-red-500/70 sm:text-sm";
const footerButton =
  "inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-60";
const greyButton = cn(footerButton, "bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.12]");
const mainButton = cn(footerButton, "bg-primary text-primary-foreground hover:bg-accent-hover");

const GrowingTextarea = ({
  value,
  ...props
}: { value: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 420)}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={3}
      value={value}
      className={cn(box, "min-h-24 resize-none overflow-y-auto py-2.5 leading-6")}
      {...props}
    />
  );
};

const readBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

type Reply = { success?: boolean; message?: string; errors?: FieldErrors };

/** opportunity: the role's slug, or "open", that was clicked; null while the popup is closed. */
type ApplicationDialogProps = { opportunity: string | null; onClose: () => void };

const ApplicationDialog = ({ opportunity, onClose }: ApplicationDialogProps) => {
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const [fields, setFields] = useState<ApplicationFields>(EMPTY_FIELDS);
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [received, setReceived] = useState(false);
  const [website, setWebsite] = useState("");
  const startedAt = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // A newly clicked Apply preselects its role; everything already typed stays.
  if (opportunity !== openedFor) {
    setOpenedFor(opportunity);
    if (opportunity) {
      setFields((current) => ({ ...current, opportunity }));
      setErrors({});
      setFormError(null);
      setReceived(false);
    }
  }

  const close = () => {
    if (!sending) onClose();
  };

  const set = (key: keyof ApplicationFields) => (value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };
  const check = (key: FieldKey) => () =>
    setErrors((current) => ({ ...current, [key]: validateField(key, fields, cv) }));

  const chooseFile = (file: File | null) => {
    setCv(file);
    setErrors((current) => ({ ...current, cv: file ? validateField("cv", fields, file) : undefined }));
    setFormError(null);
  };

  const showProblems = (found: FieldErrors) => {
    setErrors(found);
    setFormError("Please fix the highlighted fields.");
    const first = FIELD_ORDER.find((key) => found[key]);
    const target = cardRef.current?.querySelector<HTMLElement>(
      `[data-field="${first}"] :is(button, textarea, input:not([type="file"]))`,
    );
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const found = validateApplication(fields, cv);
    if (Object.keys(found).length || !cv) return showProblems(found);

    setSending(true);
    setFormError(null);
    try {
      const response = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          cv: { name: cv.name, data: await readBase64(cv) },
          elapsedMs: Date.now() - startedAt.current,
          website,
        }),
      });
      const reply: Reply = await response.json().catch(() => ({}));
      if (response.ok && reply.success === true) {
        setReceived(true);
        setFields({ ...EMPTY_FIELDS, opportunity: fields.opportunity });
        setCv(null);
        setErrors({});
      } else if (reply.errors && Object.keys(reply.errors).length) {
        showProblems(reply.errors);
      } else {
        setFormError(
          `${reply.message ?? "We couldn't send your application just now. Please try again in a minute."} Your answers are still here.`,
        );
      }
    } catch {
      setFormError(
        "Your application could not be sent. Check your connection and try again. Your answers are still here.",
      );
    } finally {
      setSending(false);
    }
  };

  const describedBy = (key: FieldKey) => (errors[key] ? id(`${key}-error`) : undefined);

  // Plain functions, not components: a component made here would be new on every keystroke and lose the cursor.
  const field = (key: FieldKey, control: ReactNode, extra: { hint?: string; aside?: ReactNode } = {}) => (
    <div data-field={key}>
      <div className="flex items-center gap-4">
        <div className="min-w-0">
          <label htmlFor={id(key)} className="text-sm font-medium text-foreground">
            {LABELS[key]}
            {!OPTIONAL.has(key) && (
              <span className="font-normal text-muted-foreground" aria-hidden="true">
                {" "}
                *
              </span>
            )}
          </label>
          {extra.hint && <p className="mt-0.5 text-[13px] text-muted-foreground">{extra.hint}</p>}
        </div>
        {extra.aside}
      </div>
      {control && <div className="mt-2">{control}</div>}
      {errors[key] && (
        <p id={id(`${key}-error`)} role="alert" className="mt-1.5 text-[13px] leading-5 text-red-600 dark:text-red-400">
          {errors[key]}
        </p>
      )}
    </div>
  );

  const shared = (key: keyof ApplicationFields) => ({
    id: id(key),
    disabled: sending,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": describedBy(key),
    "aria-required": !OPTIONAL.has(key),
  });

  const input = (key: keyof ApplicationFields, props: InputHTMLAttributes<HTMLInputElement>) =>
    field(
      key,
      <input
        {...shared(key)}
        value={fields[key]}
        onChange={(event) => set(key)(event.target.value)}
        onBlur={check(key)}
        className={cn(box, "h-11")}
        {...props}
      />,
    );

  const answer = (key: "workInterest" | "whyInterested" | "project", hint?: string) =>
    field(
      key,
      <GrowingTextarea
        {...shared(key)}
        value={fields[key]}
        maxLength={TEXT_MAX}
        onChange={(event) => set(key)(event.target.value)}
        onBlur={check(key)}
      />,
      { hint },
    );

  const choice = (
    key: "opportunity" | "availability" | "source",
    options: Record<string, string>,
    placeholder: string,
  ) =>
    field(
      key,
      <Select dir="ltr" value={fields[key]} onValueChange={set(key)} disabled={sending}>
        <SelectTrigger {...shared(key)} className={cn(box, "h-11 ring-offset-0 focus:ring-0 focus:ring-offset-0")}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent lang="en">
          {Object.entries(options).map(([value, label]) => (
            <SelectItem key={value} value={value} className="py-2.5">
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );

  const pickFile = () => fileRef.current?.click();

  return (
    <Dialog open={opportunity !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        ref={cardRef}
        lang="en"
        dir="ltr"
        className={cn(
          "flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 outline-none sm:rounded-2xl",
          received ? "max-w-sm" : "max-w-[36rem]",
        )}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (!startedAt.current) startedAt.current = Date.now();
          cardRef.current?.focus();
        }}
        onInteractOutside={(event) => {
          if (!received) event.preventDefault();
        }}
        {...(!received && { "aria-describedby": undefined })}
      >
        {received ? (
          <div className="p-6 pt-10 text-center sm:p-8 sm:pt-10">
            <DialogTitle className="text-xl font-medium">Application received.</DialogTitle>
            <DialogDescription className="mt-3 text-base font-light leading-relaxed">
              Thanks for introducing yourself. If we see a potential fit, we'll be in touch.
            </DialogDescription>
            <button type="button" className={cn(greyButton, "mt-7 w-full")} onClick={close}>
              Done
            </button>
          </div>
        ) : (
          <>
            <DialogTitle className="border-b border-border py-4 pl-5 pr-12 text-lg font-medium leading-snug sm:pl-7">
              {fields.opportunity === OPEN_APPLICATION.slug
                ? OPEN_APPLICATION.title
                : `Apply for ${OPPORTUNITIES[fields.opportunity]}`}
            </DialogTitle>

            <form
              onSubmit={submit}
              noValidate
              className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-6 pt-5 [scrollbar-width:thin] dark:[color-scheme:dark] sm:px-7 sm:pb-7"
            >
              {choice("opportunity", OPPORTUNITIES, "Choose an opportunity")}
              {input("fullName", { autoComplete: "name", maxLength: 120 })}
              {input("email", { type: "email", inputMode: "email", autoComplete: "email", maxLength: 254 })}
              {input("phone", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 32, placeholder: "+91" })}
              {input("city", { autoComplete: "address-level2", maxLength: 80 })}
              {input("background", {
                maxLength: 300,
                placeholder: "For example: Robotics engineer, or B.Tech student",
              })}

              {field(
                "cv",
                cv && (
                  <div className="flex items-center gap-3 rounded-lg bg-foreground/[0.06] py-1.5 pl-3.5 pr-1.5">
                    <Paperclip size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-sm">{cv.name}</span>
                    <button
                      type="button"
                      onClick={pickFile}
                      disabled={sending}
                      className="min-h-9 shrink-0 rounded-md px-2.5 text-sm font-medium hover:bg-foreground/[0.08]"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => chooseFile(null)}
                      disabled={sending}
                      aria-label="Remove this file"
                      className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-foreground/[0.08]"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                ),
                {
                  hint: `PDF or Word (.docx), up to ${CV_LIMIT_TEXT}.`,
                  aside: (
                    <>
                      <input
                        ref={fileRef}
                        id={id("cv")}
                        type="file"
                        tabIndex={-1}
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        className="sr-only"
                        disabled={sending}
                        onChange={(event) => {
                          if (event.target.files?.[0]) chooseFile(event.target.files[0]);
                          event.target.value = "";
                        }}
                      />
                      {!cv && (
                        <button
                          type="button"
                          onClick={pickFile}
                          disabled={sending}
                          aria-label="Choose your CV"
                          aria-describedby={describedBy("cv")}
                          className={cn(
                            "grid size-11 shrink-0 place-items-center rounded-full bg-foreground/[0.08] transition-colors hover:bg-foreground/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            errors.cv && "ring-1 ring-red-500/70",
                          )}
                        >
                          <Plus size={20} strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      )}
                    </>
                  ),
                },
              )}

              {input("linkedinUrl", {
                type: "url",
                inputMode: "url",
                autoComplete: "url",
                maxLength: 500,
                placeholder: "linkedin.com/in/…",
              })}
              {input("portfolioUrl", { type: "url", inputMode: "url", maxLength: 500, placeholder: "https://" })}
              {choice("availability", AVAILABILITY, "Choose when you could start")}
              {fields.opportunity === OPEN_APPLICATION.slug &&
                answer(
                  "workInterest",
                  "You don't need to propose a complete role. Tell us what interests you and where you think you could contribute.",
                )}
              {answer("whyInterested")}
              {answer(
                "project",
                "What makes it interesting, what you learned building it, and what you'd attempt with greater resources.",
              )}
              {choice("source", SOURCES, "Choose one")}
              {fields.source === "other" && input("sourceOther", { maxLength: 200 })}

              {/* Hidden from people; a bot that fills it is told "received" and nothing is sent. */}
              <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
                <label htmlFor={id("website")}>Website</label>
                <input
                  id={id("website")}
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm leading-relaxed text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button type="button" className={greyButton} onClick={close} disabled={sending}>
                  Cancel
                </button>
                <button type="submit" className={mainButton} disabled={sending} aria-busy={sending}>
                  {sending ? "Sending…" : "Send application"}
                </button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ApplicationDialog;
