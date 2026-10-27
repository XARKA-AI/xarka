import { ArrowRight, AudioLines, Bot, Check, Cpu, FileText, ScanEye, TrendingUp } from "lucide-react";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import SectionHeader from "./SectionHeader";
import SectionPhotoBackdrop from "./SectionPhotoBackdrop";
import { BOOKING_HREF, handleBookingClick } from "@/lib/booking";
import { useReveal } from "@/hooks/use-reveal";

export const CAPABILITIES_SECTION_ID = "capabilities";

const ITEMS = [
  { key: "vision", icon: ScanEye },
  { key: "agents", icon: Bot },
  { key: "llm", icon: Cpu },
  { key: "documents", icon: FileText },
  { key: "predictive", icon: TrendingUp },
  { key: "voice", icon: AudioLines },
] as const;

const Capabilities = () => {
  const { t } = useTranslation();
  const ref = useReveal<HTMLDivElement>();

  return (
    <section id={CAPABILITIES_SECTION_ID} className="relative overflow-hidden section-padding-lg">
      <SectionPhotoBackdrop src="/assets/xarka7.jpg" />

      <div ref={ref} className="container-narrow relative z-10">
        <div data-reveal>
          <SectionHeader
            eyebrow={`03 · ${t("capabilities.chapter")}`}
            title={t("capabilities.heading")}
            description={t("capabilities.subtitle")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {ITEMS.map(({ key, icon: Icon }, i) => {
            const points = t(`capabilities.items.${key}.points`, { returnObjects: true }) as string[];
            return (
              <article key={key} data-reveal style={{ "--i": i % 3 } as CSSProperties} className="border border-border bg-background/60 backdrop-blur-md transition-colors duration-300 hover:border-foreground/25 flex flex-col p-6 sm:p-7">
                <span className="flex size-11 items-center justify-center border border-border bg-background/50 text-foreground mb-6">
                  <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h3 className="text-base font-medium text-foreground sm:text-lg">{t(`capabilities.items.${key}.title`)}</h3>
                <p className="mt-2 text-sm font-light leading-relaxed text-muted-foreground">{t(`capabilities.items.${key}.desc`)}</p>
                <ul className="mt-5 space-y-2 border-t border-border pt-5">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm font-light text-foreground/90">
                      <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <div data-reveal className="border border-border bg-background/60 backdrop-blur-md transition-colors duration-300 hover:border-foreground/25 mt-5 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h3 className="text-lg font-medium text-foreground">{t("capabilities.moreTitle")}</h3>
            <p className="mt-1 text-sm font-light leading-relaxed text-muted-foreground">{t("capabilities.moreDesc")}</p>
          </div>
          <a href={BOOKING_HREF} onClick={handleBookingClick} className="btn-cta w-full justify-between sm:w-fit">
            {t("capabilities.moreCta")}
            <span className="btn-cta-icon">
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Capabilities;
