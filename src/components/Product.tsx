import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import SectionHeader from "./SectionHeader";
import RoseThree from "./RoseThree";
import SectionErrorBoundary from "./SectionErrorBoundary";

const BentoFeatureGrid = lazy(() => import("./lawgichub/BentoFeatureGrid"));

const BentoSkeleton = () => <div className="mt-12 min-h-[32rem] rounded-lg bg-background/40 sm:mt-16 sm:min-h-[44rem]" aria-hidden="true" />;

/** LawgicHub, shown as a case study of a platform Xarka has shipped. */
const Product = () => {
  const { t } = useTranslation();

  return (
    <section id="product" className="relative overflow-hidden section-padding">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.08] dark:opacity-[0.28]">
        <div className="absolute left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 sm:size-[48rem] lg:size-[980px]">
          <RoseThree className="h-full w-full" />
        </div>
      </div>
      <div
        className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-90"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 2%, rgba(129,140,248,0.2), transparent 70%), radial-gradient(35% 28% at 80% 0%, rgba(14,165,233,0.12), transparent 72%)",
        }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 bg-background/40" aria-hidden="true" />

      <div className="container-narrow relative z-10">
        <SectionHeader
          eyebrow={`02 · ${t("product.chapter")}`}
          title={t("product.heading")}
          titleHref="https://www.lawgichub.com/"
          titleLinkLabel={t("product.visitLinkLabel")}
          description={t("product.agentsDesc")}
        />

        <SectionErrorBoundary>
          <Suspense fallback={<BentoSkeleton />}>
            <BentoFeatureGrid />
          </Suspense>
        </SectionErrorBoundary>
      </div>
    </section>
  );
};

export default Product;
