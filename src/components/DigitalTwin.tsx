import { useEffect, useRef, useState } from "react";
import {
  ClipboardCheck,
  Flame,
  FlaskConical,
  MousePointerClick,
  Radio,
  Rotate3d,
  ScanEye,
  ServerCog,
  Wind,
  Wrench,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CSSProperties } from "react";
import SectionHeader from "./SectionHeader";
import SectionPhotoBackdrop from "./SectionPhotoBackdrop";
import { useReveal } from "@/hooks/use-reveal";
import { caseCard, caseEyebrow, useInView } from "./case-ui";
import { PortCase, SolarCase, VikshanCase } from "./ProjectCases";

// The section keeps the id the hero's "Explore the platform" button scrolls to.
export const DIGITAL_TWIN_SECTION_ID = "platform";

const TWIN_PREVIEW_SRC = "/twin-preview/index.html";

// what the twin can show; each id matches a feature in public/twin-preview (twin-mini/js/mini.js)
// (ms: how long the bar stays on it, long enough for the scene's own tour of shots)
const TWIN_FEATURES = [
  { id: "overview", icon: Rotate3d, ms: 21000 },
  { id: "sensors", icon: Radio, ms: 8000 },
  { id: "vision", icon: ScanEye, ms: 7000 },
  { id: "gas", icon: Wind, ms: 7000 },
  { id: "fire", icon: Flame, ms: 9000 },
  { id: "maintenance", icon: Wrench, ms: 7000 },
  { id: "permits", icon: ClipboardCheck, ms: 8000 },
] as const;
type TwinFeatureId = (typeof TWIN_FEATURES)[number]["id"];
const featureMs = (id: TwinFeatureId) => TWIN_FEATURES.find((f) => f.id === id)?.ms ?? 7000;

/**
 * A small 3D twin of a demo plant (public/twin-preview, ~200 KB gzipped). The iframe loads only
 * when the section nears the viewport and renders only while on screen. A feature bar along its
 * top steps through what the twin can show (and the visitor can pick any); the scene ignores the
 * pointer until the visitor chooses to explore, so scrolling the page past it never gets captured.
 */
const TwinPreview = () => {
  const { t, i18n } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  const [feature, setFeature] = useState<TwinFeatureId>("overview");
  // the bar steps through the features on its own until the visitor takes over
  const [cycling, setCycling] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: "400px" });
    const onScreen = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      frameRef.current?.contentWindow?.postMessage(e.isIntersecting ? "twin:play" : "twin:pause", window.location.origin);
    });
    near.observe(node);
    onScreen.observe(node);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data === "twin:ready") setReady(true);
      else if (e.data === "twin:interact") setCycling(false);
    };
    window.addEventListener("message", onMessage);
    return () => {
      near.disconnect();
      onScreen.disconnect();
      window.removeEventListener("message", onMessage);
    };
  }, []);

  // tell the scene what to show, with its labels in the page's language
  useEffect(() => {
    if (!ready) return;
    frameRef.current?.contentWindow?.postMessage(
      { type: "twin:feature", id: feature, text: t("digitalTwin.fx", { returnObjects: true }) },
      window.location.origin,
    );
  }, [ready, feature, t, i18n.language]);

  useEffect(() => {
    if (!ready || !visible || !cycling) return;
    const timer = window.setTimeout(() => {
      const i = TWIN_FEATURES.findIndex((f) => f.id === feature);
      setFeature(TWIN_FEATURES[(i + 1) % TWIN_FEATURES.length].id);
    }, featureMs(feature));
    return () => window.clearTimeout(timer);
  }, [ready, visible, cycling, feature]);

  // keep the current tab in view inside the bar (without scrolling the page)
  useEffect(() => {
    const bar = barRef.current;
    const tab = bar?.querySelector<HTMLElement>(`[data-feature="${feature}"]`);
    if (!bar || !tab) return;
    const left = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [feature]);

  const pick = (id: TwinFeatureId) => {
    setCycling(false);
    setFeature(id);
  };

  return (
    <div
      ref={hostRef}
      className="relative aspect-[4/3] w-full overflow-hidden border border-border bg-[#0a0f0e] shadow-[0_24px_80px_-30px_rgba(0,0,0,0.8)] sm:aspect-[16/9]"
    >
      {load && (
        <iframe
          ref={frameRef}
          src={TWIN_PREVIEW_SRC}
          title={t("digitalTwin.previewTitle")}
          loading="lazy"
          className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"} ${active ? "pointer-events-auto" : "pointer-events-none"}`}
        />
      )}

      {!ready && (
        <div className="absolute inset-0 grid place-items-center text-[11px] font-medium uppercase tracking-[0.25em] text-white/70">
          {t("digitalTwin.previewLoading")}
        </div>
      )}

      {/* the feature bar: a carousel of what the twin can show */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 bg-gradient-to-b from-black/75 via-black/45 to-transparent px-3 pb-6 pt-3 sm:px-4">
        <span
          className="relative flex size-2 shrink-0"
          title={t("digitalTwin.previewLabel")}
          aria-label={t("digitalTwin.previewLabel")}
          role="img"
        >
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-red-500" />
        </span>
        <div
          ref={barRef}
          role="tablist"
          aria-label={t("digitalTwin.previewLabel")}
          className="flex min-w-0 flex-1 snap-x gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TWIN_FEATURES.map(({ id, icon: Icon }) => {
            const on = id === feature;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                data-feature={id}
                disabled={!ready}
                onClick={() => pick(id)}
                className={`relative inline-flex shrink-0 snap-start items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors disabled:opacity-50 ${
                  on
                    ? "border-white/50 bg-white/[0.14] text-white"
                    : "border-white/15 bg-black/35 text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                {t(`digitalTwin.bar.${id}.label`)}
                {on && cycling && ready && visible && (
                  <span
                    key={feature}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/80"
                    style={{ animation: `twin-progress ${featureMs(id)}ms linear forwards` }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {active ? (
        <p className="pointer-events-none absolute bottom-3 left-3 max-w-[85%] rounded-full bg-black/40 px-3 py-1 text-[11px] text-white/80 backdrop-blur-md sm:bottom-4 sm:left-4">
          {t(`digitalTwin.bar.${feature}.desc`)} · {t("digitalTwin.previewHint")}
        </p>
      ) : (
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 pt-16 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <p className="max-w-md text-xs font-light leading-relaxed text-white/85 sm:text-sm" aria-live="polite">
            {t(`digitalTwin.bar.${feature}.desc`)}
          </p>
          <button
            type="button"
            onClick={() => setActive(true)}
            disabled={!ready}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25 disabled:opacity-50"
          >
            <MousePointerClick size={16} aria-hidden="true" />
            {t("digitalTwin.previewCta")}
          </button>
        </div>
      )}
    </div>
  );
};


/**
 * Crowd safety: the main concert arena of a large festival park on a show night, live from one fixed
 * camera. The twin's crowd moves (a 4 s loop); our crowd analytics run on every frame: the density
 * map is in the clip, the counts below are per frame, and the front-of-stage pit is the twin's own pit
 * projected into the camera.
 */
// per frame of the 24 fps, 96-frame loop: people in view, people in the pit; the pit as this camera sees it
// (stage front, barrier wall, kiosk) and the point its label hangs from, in the clip's pixels
const LIVE_TOTAL = [1614, 1601, 1683, 1627, 1662, 1649, 1648, 1643, 1687, 1711, 1676, 1663, 1676, 1665, 1681, 1679, 1661, 1651, 1670, 1672, 1692, 1703, 1682, 1708, 1670, 1687, 1704, 1714, 1693, 1673, 1697, 1677, 1644, 1613, 1680, 1634, 1642, 1636, 1638, 1678, 1684, 1619, 1604, 1628, 1631, 1693, 1634, 1630, 1625, 1625, 1652, 1677, 1640, 1645, 1650, 1618, 1664, 1656, 1634, 1615, 1629, 1657, 1711, 1659, 1647, 1657, 1651, 1684, 1700, 1700, 1717, 1686, 1706, 1643, 1707, 1679, 1677, 1679, 1696, 1623, 1639, 1632, 1632, 1614, 1635, 1626, 1659, 1670, 1679, 1643, 1610, 1624, 1651, 1705, 1670, 1608];
const LIVE_PIT = [900, 909, 978, 918, 940, 918, 935, 928, 957, 979, 949, 926, 937, 926, 939, 939, 921, 899, 926, 921, 936, 936, 929, 939, 922, 921, 941, 951, 940, 911, 951, 940, 922, 893, 942, 910, 907, 905, 918, 955, 959, 903, 898, 935, 925, 987, 931, 910, 918, 907, 917, 944, 920, 935, 943, 913, 943, 936, 917, 891, 905, 918, 965, 925, 912, 919, 899, 936, 948, 941, 955, 945, 937, 901, 942, 931, 918, 925, 958, 926, 920, 895, 906, 897, 897, 902, 920, 931, 933, 911, 895, 902, 919, 966, 941, 904];
const LIVE_PIT_PATH = "M751,408 L854,408 L903,408 L950,408 L977,409 L1013,409 L1030,410 L1043,411 L1050,412 L1055,414 L1058,416 L1061,418 L1064,420 L1069,424 L1071,427 L1076,432 L1080,438 L1088,448 L1092,454 L1096,462 L1098,468 L1100,479 L1101,487 L1102,499 L1102,510 L1101,534 L1100,545 L1097,555 L1094,562 L1087,570 L1081,574 L1071,577 L1061,578 L1039,579 L1027,580 L1013,580 L1001,580 L979,580 L965,580 L943,580 L922,580 L878,580 L856,580 L832,579 L814,579 L786,578 L768,578 L744,577 L722,576 L678,574 L656,573 L632,572 L614,571 L586,570 L568,569 L544,567 L522,566 L478,562 L456,561 L434,559 L418,558 L394,556 L380,554 L361,553 L345,551 L315,547 L300,545 L285,543 L274,542 L259,539 L250,537 L240,535 L231,532 L215,528 L207,525 L200,523 L195,521 L189,518 L186,517 L183,515 L181,513 L178,509 L177,507 L177,505 L178,504 L180,501 L182,499 L187,497 L191,494 L202,489 L207,486 L214,484 L221,481 L232,478 L240,475 L251,472 L263,469 L287,463 L299,460 L313,457 L323,454 L339,450 L350,448 L364,444 L377,441 L403,436 L416,433 L430,430 L439,428 L455,425 L463,423 L475,421 L485,420 L505,416 L514,415 L524,414 L529,413 L538,411 L542,411 L546,410 L550,410 L555,409 L562,409 L575,409 L592,408 L628,408 L655,408 L702,408 Z";
const LIVE_PIT_TOP = [300, 460];
const LIVE_LABEL_Y = 392;   // the label sits above the crowd, on a leader line from the pit
const CAM_START = 21 * 3600 + 42 * 60 + 7;

const ArenaCase = () => {
  const { t, i18n } = useTranslation();
  const { ref, near, visible } = useInView<HTMLDivElement>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionOk] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [frame, setFrame] = useState(0);
  const [clock, setClock] = useState(CAM_START);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (!visible || !motionOk) { v.pause(); return; }
    v.play().catch(() => {});
    let raf = 0;
    const tick = () => {
      setFrame(Math.floor(v.currentTime * 24) % LIVE_TOTAL.length);   // (React skips the render when unchanged)
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const id = window.setInterval(() => setClock((c) => c + 1), 1000);
    return () => { cancelAnimationFrame(raf); window.clearInterval(id); };
  }, [visible, near, motionOk]);

  const fmt = (n: number) => n.toLocaleString(i18n.language);
  const hms = [Math.floor(clock / 3600) % 24, Math.floor(clock / 60) % 60, clock % 60].map((v) => String(v).padStart(2, "0")).join(":");
  const [px, py] = LIVE_PIT_TOP;

  return (
    <article className={caseCard}>
      <div ref={ref} className="relative aspect-[16/10] w-full overflow-hidden bg-[#1b1d2b] font-mono">
        <video
          ref={videoRef}
          src={near ? "/assets/cases/arena-crowd.mp4" : undefined}
          poster="/assets/cases/arena-crowd.jpg"
          muted
          loop
          playsInline
          preload="none"
          aria-label={t("digitalTwin.cases.crowd.title")}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />

        {/* the pit, in the clip's own pixels: xMaxYMid slice = the same crop as object-cover + object-right */}
        <svg viewBox="0 0 1280 659" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" className="absolute inset-0 h-full w-full">
          <path d={LIVE_PIT_PATH} className="fill-white/[0.06] stroke-white/85" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <line x1={px} y1={py} x2={px} y2={LIVE_LABEL_Y} className="stroke-white/80" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          <circle cx={px} cy={py} r={6} className="fill-red-500 stroke-white" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </svg>
        <div
          className="absolute -translate-x-3 whitespace-nowrap rounded-sm border border-red-400/60 bg-black/70 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white backdrop-blur-sm"
          style={{ left: `${((px - 1280 * (1 - 1.6 / (1280 / 659))) / (1280 * (1.6 / (1280 / 659)))) * 100}%`, bottom: `${(1 - LIVE_LABEL_Y / 659) * 100}%` }}
        >
          <span className="mr-1 inline-block size-1.5 rounded-full bg-red-500 align-middle" />
          {t("digitalTwin.cases.crowd.pit")} · {fmt(LIVE_PIT[frame])} · {t("digitalTwin.cases.crowd.high")}
        </div>

        {/* camera HUD */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded bg-black/60 px-2 py-1 text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-sm">
          <span className="size-1.5 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" />
          {t("digitalTwin.cases.crowd.cam")}
          <span className="tabular-nums text-white/60">{hms}</span>
        </div>
        <div className="absolute right-3 top-3 rounded bg-black/60 px-2.5 py-1.5 text-right text-white backdrop-blur-sm">
          <span className="block text-[9px] uppercase tracking-wider text-white/60">{t("digitalTwin.cases.crowd.total")}</span>
          <span className="text-base tabular-nums leading-tight">{fmt(LIVE_TOTAL[frame])}</span>
        </div>
        {/* the density map's colour scale */}
        <div className="absolute bottom-3 right-3 w-24 rounded bg-black/60 px-2 py-1.5 text-[9px] uppercase tracking-wider text-white/70 backdrop-blur-sm">
          <span className="block h-1.5 rounded-sm bg-[linear-gradient(90deg,#00008f,#0070ff,#00ffff,#80ff80,#ffff00,#ff7000,#8f0000)]" />
          <span className="mt-1 flex justify-between">
            <span>{t("digitalTwin.cases.crowd.low")}</span>
            <span>{t("digitalTwin.cases.crowd.dense")}</span>
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className={caseEyebrow}>{t("digitalTwin.cases.crowd.label")}</p>
        <h4 className="mt-2 text-lg font-medium text-foreground">{t("digitalTwin.cases.crowd.title")}</h4>
        <p className="mt-2 text-sm font-light leading-relaxed text-muted-foreground">{t("digitalTwin.cases.crowd.desc")}</p>
      </div>
    </article>
  );
};

/**
 * Manufacturing: a robotic welding cell built and validated in simulation, welding a steel part on
 * the corrected path. The inset is drawn from the same video every frame, magnifying the torch on
 * the seam, so the zoom always moves with the robots. Plays only while on screen.
 */
// the weld zone in the 1280x720 clip, magnified in the inset (same aspect as the inset)
const WELD_ZOOM = { x: 860, y: 330, w: 200, h: 245 };
// from our seam tracking on every frame of the clip (24 fps), in the zoom's own pixels (200 x 245):
// the seam once the part has stopped, and the arc wherever it is found on the seam
const WELD_SEAM = { from: 24, x: 61, top: 79, bottom: 170 };
const WELD_ARC: Record<number, [number, number]> = {
  65: [63, 78], 66: [59, 76], 67: [67, 89], 68: [66, 98], 69: [67, 101], 70: [68, 111], 71: [68, 116], 72: [64, 124], 73: [66, 139], 74: [65, 147], 75: [65, 150], 76: [66, 152], 77: [63, 163], 78: [66, 159], 79: [64, 163],
};

const WeldingCase = () => {
  const { t } = useTranslation();
  const [onSeam, setOnSeam] = useState(false);
  const { ref, near, visible } = useInView<HTMLDivElement>();
  const mainRef = useRef<HTMLVideoElement>(null);
  const zoomRef = useRef<HTMLCanvasElement>(null);
  const [motionOk] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const v = mainRef.current, canvas = zoomRef.current;
    if (!v || !canvas) return;
    const ctx = canvas.getContext("2d");
    const seamTag = t("digitalTwin.cases.welding.seam"), arcTag = t("digitalTwin.cases.welding.arc");
    const tag = (c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) => {
      c.font = "600 15px ui-monospace, monospace";
      const w = c.measureText(text).width + 10;
      c.fillStyle = color; c.fillRect(x, y - 20, w, 20);
      c.fillStyle = "#04130d"; c.fillText(text, x + 5, y - 5);
    };
    const draw = () => {
      if (!ctx || v.readyState < 2) return;
      const k = canvas.width / WELD_ZOOM.w;
      ctx.drawImage(v, WELD_ZOOM.x, WELD_ZOOM.y, WELD_ZOOM.w, WELD_ZOOM.h, 0, 0, canvas.width, canvas.height);
      const f = Math.floor(v.currentTime * 24);
      if (f >= WELD_SEAM.from) {
        // the seam the camera found, with its end marks
        const x = WELD_SEAM.x * k, y0 = WELD_SEAM.top * k, y1 = WELD_SEAM.bottom * k;
        ctx.strokeStyle = "#34d399"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1);
        ctx.moveTo(x - 9, y0); ctx.lineTo(x + 9, y0); ctx.moveTo(x - 9, y1); ctx.lineTo(x + 9, y1); ctx.stroke();
        tag(ctx, seamTag, x + 12, y0 + 4, "#34d399");
      }
      const arc = WELD_ARC[f];
      if (arc) {
        // the arc, boxed, with its crosshair
        const x = arc[0] * k, y = arc[1] * k, r = 17;
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5;
        ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
        ctx.beginPath(); ctx.moveTo(x - r - 7, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + r + 7, y);
        ctx.moveTo(x, y - r - 7); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + r + 7); ctx.stroke();
        tag(ctx, arcTag, x + r + 4, y - r + 18, "#fbbf24");
      }
      setOnSeam(!!arc);                                        // (React skips the render when unchanged)
    };
    v.addEventListener("loadeddata", draw);
    v.addEventListener("seeked", draw);
    if (!visible || !motionOk) {
      v.pause();
      return () => { v.removeEventListener("loadeddata", draw); v.removeEventListener("seeked", draw); };
    }
    v.play().catch(() => {});
    let raf = 0;
    const tick = () => { draw(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("loadeddata", draw);
      v.removeEventListener("seeked", draw);
    };
  }, [visible, near, motionOk, t]);

  return (
    <article className={caseCard}>
      <div ref={ref} className="relative aspect-[16/10] w-full overflow-hidden bg-[#e9ecef]">
        <video
          ref={mainRef}
          src={near ? "/assets/cases/welding-cell.mp4" : undefined}
          poster="/assets/cases/welding-cell.jpg"
          muted
          loop
          playsInline
          preload="none"
          aria-label={t("digitalTwin.cases.welding.title")}
          className="absolute inset-0 h-full w-full object-cover object-[65%_50%]"
        />
        {/* the zoom: the torch on the seam, magnified (on the left, clear of the robots) */}
        <figure className="absolute bottom-3 left-3 w-[30%] overflow-hidden rounded-md border border-white/60 bg-black shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)]">
          <div
            className="relative aspect-[200/245] bg-no-repeat"
            style={{
              // the poster's weld zone stands in until the clip has a frame
              backgroundImage: "url(/assets/cases/welding-cell.jpg)",
              backgroundSize: `${(1280 / WELD_ZOOM.w) * 100}% auto`,
              backgroundPosition: `${(WELD_ZOOM.x / (1280 - WELD_ZOOM.w)) * 100}% ${(WELD_ZOOM.y / (720 - WELD_ZOOM.h)) * 100}%`,
            }}
          >
            <canvas ref={zoomRef} width={WELD_ZOOM.w * 2} height={WELD_ZOOM.h * 2} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          </div>
          <figcaption className="absolute inset-x-0 top-0 bg-black/60 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white/90 backdrop-blur-sm">
            {t("digitalTwin.cases.welding.zoomLabel")}
          </figcaption>
          <p className={`absolute inset-x-0 bottom-0 px-2 py-1 text-[11px] font-semibold transition-colors ${onSeam ? "bg-amber-300/95 text-amber-950" : "bg-emerald-400/90 text-emerald-950"}`}>
            {onSeam ? t("digitalTwin.cases.welding.accuracy") : t("digitalTwin.cases.welding.tracking")}
          </p>
        </figure>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className={caseEyebrow}>{t("digitalTwin.cases.welding.label")}</p>
        <h4 className="mt-2 text-lg font-medium text-foreground">{t("digitalTwin.cases.welding.title")}</h4>
        <p className="mt-2 text-sm font-light leading-relaxed text-muted-foreground">{t("digitalTwin.cases.welding.desc")}</p>
      </div>
    </article>
  );
};

const DigitalTwin = () => {
  const { t } = useTranslation();
  const reveal = useReveal<HTMLDivElement>();

  const features = [Radio, ScanEye, FlaskConical, ServerCog].map((icon, i) => ({
    icon,
    title: t(`digitalTwin.features.${i}.title`),
    desc: t(`digitalTwin.features.${i}.desc`),
  }));

  return (
    <section id={DIGITAL_TWIN_SECTION_ID} className="relative overflow-hidden section-padding-lg" aria-label={t("trust.ariaLabel")}>
      <SectionPhotoBackdrop src="/assets/xarka2.jpg" />
      {/* the section opens on the hero's dark, with the company statement, and the photo fades in below it */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] bg-[linear-gradient(to_bottom,hsl(220,18%,8%)_0%,hsl(220,18%,8%)_35%,transparent_100%)]" aria-hidden="true" />
      {/* the hero's starfield carries on and thins out, so there is no seam under the hero */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 22%, rgba(255,255,255,0.55), transparent 60%), radial-gradient(1px 1px at 64% 12%, rgba(255,255,255,0.4), transparent 60%), radial-gradient(1px 1px at 38% 48%, rgba(255,255,255,0.35), transparent 60%), radial-gradient(1px 1px at 86% 34%, rgba(255,255,255,0.45), transparent 60%), radial-gradient(1px 1px at 24% 70%, rgba(255,255,255,0.25), transparent 60%)",
          backgroundSize: "360px 220px",
        }}
        aria-hidden="true"
      />

      <div ref={reveal} className="container-narrow relative z-10">
        {/* the page's one opening: what Xarka builds; the chapters follow (01 here, 02 LawgicHub, 03 capabilities) */}
        <div data-reveal>
          <SectionHeader
            eyebrow={t("digitalTwin.sectionLabel")}
            title={t("trust.heading")}
            className="mb-14 sm:mb-20"
            titleClassName="max-w-none [text-wrap:wrap] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]"
          />
        </div>

        <div data-reveal>
          <SectionHeader
            eyebrow={`01 · ${t("digitalTwin.chapter")}`}
            title={t("digitalTwin.heading")}
            description={t("digitalTwin.subtitle")}
            className="mb-10 sm:mb-12"
          />
        </div>

        <div data-reveal>
          <TwinPreview />
        </div>

        <div className="mt-5 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <div key={f.title} data-reveal style={{ "--i": i } as CSSProperties} className="bg-background/85 p-5 backdrop-blur-md sm:p-6">
              <f.icon className="mb-3 size-5 text-foreground" strokeWidth={1.5} aria-hidden="true" />
              <h3 className="text-sm font-medium text-foreground">{f.title}</h3>
              <p className="mt-1.5 text-sm font-light leading-relaxed text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>

        <h3 data-reveal className="mt-16 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground sm:mt-20">
          <span className="h-px w-8 bg-foreground/30" aria-hidden="true" />
          {t("digitalTwin.cases.title")}
        </h3>
        {/* the deployments first (the solar plant across the full width), then the two capability demos */}
        <div data-reveal className="mt-6 flex"><SolarCase /></div>
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
          <div data-reveal className="flex"><VikshanCase /></div>
          <div data-reveal style={{ "--i": 1 } as CSSProperties} className="flex"><PortCase /></div>
        </div>
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
          <div data-reveal className="flex"><ArenaCase /></div>
          <div data-reveal style={{ "--i": 1 } as CSSProperties} className="flex"><WeldingCase /></div>
        </div>

      </div>
    </section>
  );
};

export default DigitalTwin;
