import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ApplicationDialog from "@/components/ApplicationDialog";
import PageLayout from "@/components/PageLayout";
import SEO, { SITE_URL } from "@/components/SEO";
import { APPLY_EMAIL, CAREERS_FAQ, JOBS, jobPath, jobPostingSchema, payLine, type Job } from "@/content/careers";
import NotFound from "./NotFound";

const ApplyButton = ({ onClick, className = "" }: { onClick: () => void; className?: string }) => (
  <button type="button" onClick={onClick} className={`btn-cta justify-between ${className}`}>
    Apply now
    <span className="btn-cta-icon">
      <ArrowRight size={16} aria-hidden="true" />
    </span>
  </button>
);

const APPLY_NOTE = CAREERS_FAQ.find(({ question }) => question.startsWith("What should I include"))?.answer;

const sectionHeading = "text-xl font-medium sm:text-2xl";

const BulletSection = ({ title, items }: { title: string; items: string[] }) => (
  <section>
    <h2 className={sectionHeading}>{title}</h2>
    <ul className="mt-5 list-disc space-y-3 pl-5 text-base font-light leading-relaxed text-muted-foreground marker:text-primary dark:marker:text-emerald-400">
      {items.map((item) => (
        <li key={item} className="pl-1.5">
          {item}
        </li>
      ))}
    </ul>
  </section>
);

const JobPage = ({ job }: { job: Job }) => {
  const [applying, setApplying] = useState(false);
  const apply = () => setApplying(true);

  const facts = [
    ["Salary", job.salary.text],
    ...(job.equity ? [["Equity", job.equity]] : []),
    ["Location", `${job.location}, ${job.workplace.toLowerCase()}`],
    ["Employment", job.employment],
  ];

  return (
    <PageLayout>
      <SEO
        title={job.metaTitle}
        description={job.metaDescription}
        path={jobPath(job)}
        structuredData={jobPostingSchema(job, SITE_URL)}
      />

      {/* The copy is in English whatever the menu language, so it always reads left to right. */}
      <div lang="en" dir="ltr">
        <header className="border-b border-border bg-background px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 md:px-8 lg:px-16">
          <div className="container-narrow">
            <Link
              to="/careers"
              className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Careers
            </Link>
            <h1 className="mt-6 text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              {job.title}
            </h1>
            <p className="mt-4 text-lg font-light text-muted-foreground sm:text-xl">{job.discipline}</p>
            <p className="mt-6 text-base text-foreground">
              {job.location} · {job.employment} · {job.workplace}
            </p>
            <p className="mt-1.5 text-base text-foreground">{payLine(job)}</p>
            <ApplyButton onClick={apply} className="mt-7" />
          </div>
        </header>

        <div className="bg-background px-4 py-12 sm:px-6 sm:py-16 md:px-8 lg:px-16 lg:py-20">
          <div className="container-narrow grid gap-14 lg:grid-cols-12">
            <article className="space-y-12 lg:col-span-8 lg:space-y-14">
              <section>
                <h2 className={sectionHeading}>{job.opportunity ? "The opportunity" : "The role"}</h2>
                <div className="mt-5 space-y-5 text-base leading-relaxed text-foreground sm:text-lg">
                  {(job.opportunity ?? job.summary).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {job.sections.map((section) => (
                <BulletSection key={section.title} {...section} />
              ))}

              {job.notes.length > 0 && (
                <div className="space-y-5 text-base leading-relaxed text-foreground sm:text-lg">
                  {job.notes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </div>
              )}

              <section id="apply" className="border-t border-border pt-12">
                <h2 className="text-2xl font-medium sm:text-3xl">Apply for this position</h2>
                <p className="mt-4 max-w-xl text-base font-light leading-relaxed text-muted-foreground sm:text-lg">
                  {APPLY_NOTE}
                </p>
                <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
                  <ApplyButton onClick={apply} />
                  <a
                    href={`mailto:${APPLY_EMAIL}`}
                    className="text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                  >
                    {APPLY_EMAIL}
                  </a>
                </div>
              </section>
            </article>

            <aside className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-24 ml-6 border-t border-border pt-6">
                <dl className="space-y-5">
                  {facts.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="mt-1 text-base text-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" onClick={apply} className="link-arrow mt-6 min-h-11 font-medium">
                  Apply now
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>

      <ApplicationDialog opportunity={applying ? job.slug : null} onClose={() => setApplying(false)} />
    </PageLayout>
  );
};

const JobDetail = () => {
  const { slug } = useParams();
  const job = JOBS.find((candidate) => candidate.slug === slug);
  return job ? <JobPage key={job.slug} job={job} /> : <NotFound />;
};

export default JobDetail;
