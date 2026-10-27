import { lazy, Suspense, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import SEO, { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL } from "@/components/SEO";

const DigitalTwin = lazy(() => import("@/components/DigitalTwin"));
const Capabilities = lazy(() => import("@/components/Capabilities"));
const Product = lazy(() => import("@/components/Product"));
const TwinSectors = lazy(() => import("@/components/TwinSectors"));
const Solutions = lazy(() => import("@/components/Solutions"));
const SecurityTrust = lazy(() => import("@/components/SecurityTrust"));
const CTABanner = lazy(() => import("@/components/CTABanner"));
const ContactSection = lazy(() => import("@/components/ContactSection"));

const SectionSkeleton = () => (
  <div className="section-padding min-h-[200px] bg-background" aria-hidden="true" />
);

// The sections are lazy-loaded, so the browser's native hash jump (e.g. /#product) can fire
// before they exist. Rendered last inside the Suspense boundary, this runs once they're mounted.
const ScrollToHash = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(
      () => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" }),
      50,
    );
    return () => window.clearTimeout(timer);
  }, [hash]);

  return null;
};

const Index = () => {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "XARKA AI Technologies Private Limited",
    url: SITE_URL,
    logo: `${SITE_URL}/xarka_logo.png`,
    description: DEFAULT_DESCRIPTION,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Mumbai",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Xarka",
    url: SITE_URL,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title={DEFAULT_TITLE}
        description={DEFAULT_DESCRIPTION}
        path="/"
        structuredData={[organizationSchema, websiteSchema]}
      />
      <Navbar />
      <main>
        <Hero />
        <Suspense fallback={<SectionSkeleton />}>
          <DigitalTwin />
          <TwinSectors />
          <Product />
          <Capabilities />
          <Solutions />
          <SecurityTrust />
          <CTABanner />
          <ContactSection />
          <ScrollToHash />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
