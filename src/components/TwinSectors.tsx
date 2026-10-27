import { Building2, Factory, HardHat, Users } from "lucide-react";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useReveal } from "@/hooks/use-reveal";

const SECTORS = [
  { key: "industrial", icon: HardHat },
  { key: "manufacturing", icon: Factory },
  { key: "crowd", icon: Users },
  { key: "more", icon: Building2 },
] as const;

/** where the twins go, kept to a compact strip: the case clips above already show what they do */
const TwinSectors = () => {
  const { t } = useTranslation();
  const ref = useReveal<HTMLDivElement>();

  return (
    // no top padding: it follows straight on from the digital twin section's own bottom padding
    <section id="twin-sectors" className="relative section-padding !pt-0">
      <div ref={ref} className="container-narrow relative z-10">
        <h2 data-reveal className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          <span className="h-px w-8 bg-foreground/30" aria-hidden="true" />
          {t("digitalTwin.typesTitle")}
        </h2>
        <div className="mt-6 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map(({ key, icon: Icon }, i) => (
            <article key={key} data-reveal style={{ "--i": i } as CSSProperties} className="bg-background/85 p-5 backdrop-blur-md sm:p-6">
              <Icon className="mb-3 size-5 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <h3 className="text-sm font-medium text-foreground">{t(`digitalTwin.types.${key}.title`)}</h3>
              <ul className="mt-3 space-y-1.5">
                {(t(`digitalTwin.types.${key}.points`, { returnObjects: true }) as string[]).map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm font-light leading-snug text-muted-foreground">
                    <span className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-foreground/40" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TwinSectors;
