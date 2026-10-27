import { useEffect, useRef, useState, type RefObject } from "react";

/** shared by the "Twins in action" cards (DigitalTwin.tsx and ProjectCases.tsx) */
export const caseCard = "border border-border bg-background/60 backdrop-blur-md transition-colors duration-300 hover:border-foreground/25 flex w-full flex-col overflow-hidden";
export const caseEyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em] text-primary dark:text-emerald-400";

/** loads once the element nears the viewport, and tracks whether it is on screen */
export const useInView = <T extends Element>() => {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const n = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" });
    const v = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    n.observe(node);
    v.observe(node);
    return () => { n.disconnect(); v.disconnect(); };
  }, []);
  return { ref, near, visible };
};

export const useMotionOk = () =>
  useState(() => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches)[0];

/** plays a looping clip while on screen and reports the frame it is showing */
export const useVideoFrame = (video: RefObject<HTMLVideoElement>, fps: number, frames: number, visible: boolean, near: boolean, motionOk: boolean) => {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!visible || !motionOk) { v.pause(); return; }
    v.play().catch(() => {});
    let raf = 0;
    const tick = () => {
      setFrame(Math.min(frames - 1, Math.floor(v.currentTime * fps)));   // (React skips the render when unchanged)
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [video, fps, frames, visible, near, motionOk]);
  return frame;
};

/** a JSON file from public/, fetched once the card nears the viewport */
export const useLazyJson = <T,>(url: string, near: boolean) => {
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    if (!near || data) return;
    let live = true;
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((j) => live && j && setData(j as T)).catch(() => {});
    return () => { live = false; };
  }, [url, near, data]);
  return data;
};

/** a wall clock that ticks once a second while on screen, as hh:mm:ss */
export const useCamClock = (start: number, running: boolean) => {
  const [clock, setClock] = useState(start);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setClock((c) => c + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return [Math.floor(clock / 3600) % 24, Math.floor(clock / 60) % 60, clock % 60].map((v) => String(v).padStart(2, "0")).join(":");
};
