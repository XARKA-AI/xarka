import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import ApplicationDialog from "@/components/ApplicationDialog";
import CareersReel from "@/components/CareersReel";
import PageLayout from "@/components/PageLayout";
import SEO from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  BUILDING,
  CAREERS_FAQ,
  CAREERS_META,
  JOBS,
  OPEN_APPLICATION,
  WHY_JOIN,
  faqSchema,
  jobPath,
  payLine,
  type Job,
} from "@/content/careers";

const bigHeading = "text-balance text-3xl font-medium leading-[1.1] tracking-tight sm:text-5xl";
const prose = "text-base font-light leading-relaxed text-muted-foreground sm:text-lg";

const ExploreLink = ({ className = "" }: { className?: string }) => (
  <a href="#open-positions" className={`btn-cta ${className}`}>
    Explore open positions
    <span className="btn-cta-icon">
      <ArrowRight size={16} aria-hidden="true" />
    </span>
  </a>
);

/** Opens in place. Native <details> keeps the link to the role's own page in the HTML for search engines. */
const JobRow = ({ job, onApply }: { job: Job; onApply: () => void }) => (
  <details name="open-positions" className="group border-b border-border">
    <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:py-7 md:grid-cols-[1fr_13rem_auto] [&::-webkit-details-marker]:hidden">
      <div>
        <h3 className="text-xl font-medium sm:text-2xl">{job.title}</h3>
        <p className="mt-1.5 text-sm font-light text-muted-foreground sm:text-base">{job.discipline}</p>
      </div>
      <div className="col-start-1 text-sm md:col-start-2">
        <p className="text-foreground">{payLine(job)}</p>
        <p className="mt-0.5 text-muted-foreground">{job.employment}</p>
      </div>
      <Plus
        size={22}
        strokeWidth={1.5}
        aria-hidden="true"
        className="col-start-2 row-span-2 row-start-1 text-muted-foreground transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none md:col-start-3 md:row-span-1"
      />
    </summary>
    <div className="max-w-3xl pb-9">
      <div className={`space-y-4 ${prose}`}>
        {job.summary.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
        <button type="button" onClick={onApply} className="btn-cta">
          Apply now
          <span className="btn-cta-icon">
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </button>
        <Link to={jobPath(job)} className="link-arrow min-h-11 font-medium">
          Full job description
          <span className="sr-only">: {job.title}</span>
        </Link>
      </div>
    </div>
  </details>
);

const Careers = () => {
  const [applyingFor, setApplyingFor] = useState<string | null>(null);

  return (
    <PageLayout>
      <SEO
        title={CAREERS_META.title}
        description={CAREERS_META.description}
        path={CAREERS_META.path}
        structuredData={faqSchema}
      />

      {/* The copy is in English whatever the menu language, so it always reads left to right. */}
      <div lang="en" dir="ltr">
        <section className="bg-background px-4 pb-16 pt-12 sm:px-6 sm:pb-20 md:px-8 lg:px-16 lg:pb-24 lg:pt-14">
          <div className="container-narrow">
            <CareersReel
              intro={
                <>
                  <p className="section-eyebrow">Careers at Xarka · Series A</p>
                  <h1 className="text-balance text-[2.5rem] font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                    Build the intelligence that nations run on.
                  </h1>
                  <p className={`mt-5 max-w-xl ${prose}`}>{CAREERS_META.description}</p>
                </>
              }
              action={<ExploreLink className="mt-7" />}
            />
          </div>
        </section>

        <section className="bg-background px-4 pb-20 sm:px-6 sm:pb-28 md:px-8 lg:px-16 lg:pb-32">
          <div className="container-narrow">
            <p className="max-w-4xl text-balance text-2xl leading-snug tracking-tight text-foreground sm:text-4xl sm:leading-tight">
              Every one of these systems will be transformed by artificial intelligence. At Xarka, we intend to build
              the technology behind that transformation.
            </p>
            <p className={`mt-8 max-w-2xl ${prose}`}>
              From Mumbai, India, we're bringing together engineers, researchers and builders across artificial
              intelligence, robotics, mechanical engineering and computer science, with the ambition of building one of
              the world's great engineering companies.
            </p>
          </div>
        </section>

        <section className="section-padding border-t border-border bg-secondary/50">
          <div className="container-narrow">
            <p className="section-eyebrow">The ambition</p>
            <h2 className={`max-w-4xl ${bigHeading}`}>To build an Indian technology institution that lasts a century.</h2>
            <div className={`mt-10 grid gap-x-14 gap-y-5 lg:mt-14 lg:grid-cols-2 ${prose}`}>
              <p>
                We believe the next generation of industrial power will belong to those who control the intelligence
                behind their machines, infrastructure and institutions.
              </p>
              <p>
                We're building the technology to make that possible. Our work spans industrial digital twins,
                autonomous systems, computer vision, robotics, sovereign language models and multi-agent intelligence.
              </p>
              <p>The problems are multidisciplinary. The engineering is difficult. The potential scale is enormous.</p>
              <p className="font-normal text-foreground">We're looking for people who find that exciting.</p>
            </div>
          </div>
        </section>

        <section className="section-padding border-t border-border bg-background">
          <div className="container-narrow">
            <h2 className="section-heading">What you'll help build</h2>
            <div className="mt-10 grid gap-x-14 sm:mt-14 md:grid-cols-2">
              {BUILDING.map(({ title, text }) => (
                <div key={title} className="border-t border-border py-7">
                  <h3 className="text-lg font-medium sm:text-xl">{title}</h3>
                  <p className="mt-2.5 text-base font-light leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-padding border-t border-border bg-background">
          <div className="container-narrow">
            <h2 className="section-heading">Why join Xarka?</h2>
            <dl className="mt-10 sm:mt-14">
              {WHY_JOIN.map(({ title, text }) => (
                <div key={title} className="grid gap-2.5 border-t border-border py-7 lg:grid-cols-12 lg:gap-14 lg:py-9">
                  <dt className="text-xl font-medium tracking-tight sm:text-2xl lg:col-span-5">{title}</dt>
                  <dd className={`lg:col-span-7 ${prose}`}>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="open-positions" className="section-padding border-t border-border bg-secondary/50">
          <div className="container-narrow">
            <h2 className={bigHeading}>Open positions</h2>
            <p className={`mt-4 ${prose}`}>All positions are based in Mumbai, India, and are on-site.</p>
            <div className="mt-10 border-t border-border sm:mt-12">
              {JOBS.map((job) => (
                <JobRow key={job.slug} job={job} onApply={() => setApplyingFor(job.slug)} />
              ))}
            </div>
          </div>
        </section>

        <section className="section-padding bg-primary text-primary-foreground">
          <div className="container-narrow grid gap-8 lg:grid-cols-12 lg:gap-14">
            <h2 className={`text-primary-foreground lg:col-span-5 ${bigHeading}`}>Show us what you've built.</h2>
            <div className="space-y-5 text-base leading-relaxed text-primary-foreground/90 sm:text-lg lg:col-span-7">
              <p>Some of the most exceptional engineers have unconventional backgrounds.</p>
              <p>
                Perhaps you've built a robot in your bedroom, developed your own programming language, designed an
                engine, trained a neural network, contributed to an open-source project or spent six months solving a
                problem simply because you couldn't leave it alone.
              </p>
              <p>If you're exceptionally good at something and believe it belongs at Xarka, we want to hear from you.</p>
              <p>
                Send us your work. Tell us what makes it interesting, what you learned building it and what you'd
                attempt with greater resources.
              </p>
              <button
                type="button"
                onClick={() => setApplyingFor(OPEN_APPLICATION.slug)}
                className="!mt-8 inline-flex min-h-11 items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-medium text-[hsl(158,100%,14%)] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              >
                Submit an open application
                <span className="flex size-8 items-center justify-center rounded-full bg-primary/10">
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>
        </section>

        <section className="section-padding bg-background">
          <div className="container-narrow grid gap-10 lg:grid-cols-12 lg:gap-14">
            <h2 className="section-heading lg:col-span-5">Frequently asked questions</h2>
            <Accordion type="single" collapsible defaultValue="faq-0" className="border-t border-border lg:col-span-7">
              {CAREERS_FAQ.map(({ question, answer }, index) => (
                <AccordionItem key={question} value={`faq-${index}`}>
                  <AccordionTrigger className="gap-6 py-5 text-left text-base tracking-normal hover:no-underline sm:text-lg">
                    {question}
                  </AccordionTrigger>
                  <AccordionContent className="max-w-2xl pb-6 text-base font-light leading-relaxed text-muted-foreground">
                    {answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <section className="border-t border-border bg-background px-4 py-24 sm:px-6 sm:py-32 md:px-8 lg:px-16 lg:py-40">
          <div className="container-narrow">
            <h2 className="max-w-4xl text-balance text-4xl font-medium leading-[1.06] tracking-tight sm:text-6xl">
              Decades from now, someone will have built it.
            </h2>
            <p className={`mt-8 max-w-2xl ${prose}`}>
              The machines. The intelligence. The infrastructure. The engineering institutions that define the next era
              of industry.
            </p>
            <p className="mt-5 text-xl text-foreground sm:text-2xl">It might as well be us.</p>
            <ExploreLink className="mt-9" />
          </div>
        </section>
      </div>

      <ApplicationDialog opportunity={applyingFor} onClose={() => setApplyingFor(null)} />
    </PageLayout>
  );
};

export default Careers;
