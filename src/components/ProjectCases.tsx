import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { caseCard, caseEyebrow, useCamClock, useInView, useLazyJson, useMotionOk, useVideoFrame } from "./case-ui";
import {
  Bell, CalendarDots, ChartBar, ChartBarHorizontal, ClockCountdown, Factory, Gauge, HardHat, Heartbeat, Hourglass, SealCheck,
  ShieldCheck, ShieldWarning, Siren, VideoCamera, Warning, WarningOctagon, Waveform, Wrench, type Glyph,
} from "./glyphs";

/*
 * Three deployments for "Twins in action": the solar cell plant twin (across the full width, its clip
 * beside the twin's own dashboards), VIKSHAN-360 (coverage, then detection) and the port twin's container
 * tracking. The clips are renders from each project; every box drawn over them comes from per-frame
 * data in public/assets/cases/*.json, so the overlays move with the picture.
 */

const hud = "rounded bg-black/60 px-2 py-1 text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-sm";
const RecDot = () => <span className="size-1.5 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" />;

// ------------------------------------------------------------------ solar cell plant

/**
 * A TOPCon solar cell plant: 11 lines, 407 process tools, 137 cameras. The clip is captured from the
 * running twin in five shots: the cut-away with every tool coloured by its health, one PECVD tool's dry
 * pump about to fail, the planned swap on that tool, then two cameras flagging PPE violations. Beside
 * it, the twin's dashboards follow the clip shot by shot, laid out as widgets. Plant data is simulated.
 */
const SOLAR_FPS = 24;
const SOLAR_FRAMES = 576;
const SHOTS = ["health", "crit", "pm", "ppe", "ppe2"] as const;
const SHOT_FROM = [0, 120, 240, 360, 480];
const SHOT_VIEW = { health: "fleet", crit: "tool", pm: "wo", ppe: "hse", ppe2: "hse" } as const;
const VIEWS = ["fleet", "tool", "wo", "hse"] as const;
type SolarView = (typeof VIEWS)[number];
const SOLAR_START = 10 * 3600 + 30 * 60 + 4;
// OEE by line (%), as the twin's Machines tab showed it; each drifts a little second by second
const LINE_OEE = [88.4, 84.1, 87.6, 86.9, 85.2, 83.7, 86.1, 87.9, 84.6, 85.8, 87.2];
const OEE_TARGET = 85;
// tools at risk, soonest first: tag, health, remaining useful life (days)
const AT_RISK = [["L05-PEF-02", 22, 2], ["L11-ALD-04", 27, 4], ["L07-PKG-12", 35, 6], ["L04-ALD-05", 34, 8]] as const;
// the plant's 407 tools by health state, coloured as the twin colours them in the clip
const MIX = [["ok", 352, "#d4d4d8"], ["watch", 31, "#ffd60a"], ["risk", 17, "#ff9f0a"], ["pm", 7, "#0a84ff"]] as const;
const SAFETY_TYPES = [["gown", 6], ["chem", 3], ["zone", 2], ["tailgate", 2], ["run", 1]] as const;
// L05-PEF-02's dry pump vibration (mm/s): steady, then the bearing starts to go
const VIB = Array.from({ length: 48 }, (_, i) => 2.2 + 0.25 * Math.sin(i * 1.9) + 0.15 * Math.sin(i * 4.3) + (i > 24 ? ((i - 24) / 23) ** 2 * 5.2 : 0));
const VIB_LIMIT = 4.5;
const VIB_MAX = 8;
const VIB_CROSS = VIB.findIndex((v) => v > VIB_LIMIT);
// maintenance jobs per day over the next two weeks: planned, and predicted by the twin
const FORECAST = [[3, 1], [2, 0], [4, 1], [1, 2], [3, 0], [2, 1], [0, 0], [3, 0], [2, 1], [3, 0], [1, 1], [2, 0], [4, 0], [2, 1]] as const;
const WO_STEPS = ["predicted", "spare", "slot", "approved", "swap", "back"] as const;
const LIVE = {
  gown: { rule: "gown", cam: "CAM-L1-045", zone: "gownZone", conf: 0.96, since: "10:30:14" },
  shield: { rule: "shield", cam: "CAM-L1-032", zone: "shieldZone", conf: 0.93, since: "10:30:41" },
} as const;

/** where the failing pump has got to, p from 0 to 1 over its shot */
const toolState = (p: number) => {
  const n = Math.max(2, Math.round(VIB.length * (0.45 + 0.55 * p)));
  const shown = VIB.slice(0, n);
  return { n, shown, now: shown[n - 1], health: Math.round(41 - 19 * p), rul: Math.max(2, Math.round(4 - 2.4 * p)), crossed: n > VIB_CROSS };
};

/** which of the clip's violations have happened by shot si */
const hseState = (si: number) => {
  const gown = si >= 3, shield = si >= 4;
  return { gown, shield, live: shield ? LIVE.shield : gown ? LIVE.gown : null, compliance: 98.6 - (gown ? 0.2 : 0) - (shield ? 0.2 : 0), events: 13 + (gown ? 1 : 0) + (shield ? 1 : 0) };
};

export const SolarCase = () => {
  const { t, i18n } = useTranslation();
  const { ref, near, visible } = useInView<HTMLDivElement>();
  const motionOk = useMotionOk();
  const video = useRef<HTMLVideoElement>(null);
  const frame = useVideoFrame(video, SOLAR_FPS, SOLAR_FRAMES, visible, near, motionOk);
  const hms = useCamClock(SOLAR_START, visible && motionOk);
  const si = SHOT_FROM.filter((s) => s <= frame).length - 1;
  const shot = SHOTS[si];
  const local = (frame - SHOT_FROM[si]) / ((SHOT_FROM[si + 1] ?? SOLAR_FRAMES) - SHOT_FROM[si]);
  const [tab, setTab] = useState<SolarView | null>(null);    // the dashboard follows the clip unless picked
  const view = tab ?? SHOT_VIEW[shot];
  const sec = Number(hms.slice(-2)) + Number(hms.slice(3, 5)) * 60;
  const num = (v: number, d = 1) => v.toLocaleString(i18n.language, { minimumFractionDigits: d, maximumFractionDigits: d });
  const oee = LINE_OEE.map((b, i) => b + 0.7 * Math.sin(sec * 0.6 + i * 1.7));
  // how far each story has got: the failing pump plays out over its shot, the swap over its own
  const pTool = shot === "crit" ? local : 1;
  const pWo = shot === "pm" ? local : si > 2 ? 1 : 0;
  const s: S = (k, o) => t(`digitalTwin.cases.solar.${k}`, o ?? {});

  const chip = {
    health: null,
    crit: { text: s("flagCrit"), dot: "bg-red-500", border: "border-red-400/60" },
    pm: { text: s("flagPm"), dot: "bg-sky-400", border: "border-sky-400/60" },
    ppe: { text: s("flag"), dot: "bg-red-500", border: "border-red-400/60" },
    ppe2: { text: s("flag2"), dot: "bg-red-500", border: "border-red-400/60" },
  }[shot];
  const hudText = { health: s("healthView"), crit: s("hud.crit"), pm: s("hud.pm"), ppe: s("cam"), ppe2: s("hud.cam2") }[shot];

  return (
    <article className={caseCard}>
      <div className="grid lg:h-[28rem] lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div ref={ref} className="relative aspect-video w-full overflow-hidden bg-[#1a1d22] font-mono lg:aspect-auto lg:h-full">
          <video
            ref={video}
            src={near ? "/assets/cases/solar-twin.mp4" : undefined}
            poster="/assets/cases/solar-twin.jpg"
            muted
            loop
            playsInline
            preload="none"
            aria-label={s("title")}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className={`absolute left-3 top-3 flex items-center gap-1.5 ${hud}`}>
            <RecDot />
            {hudText}
            <span className="tabular-nums text-white/60">{hms}</span>
          </div>
          {chip ? (
            <div className={`absolute bottom-3 left-3 flex items-center gap-1.5 rounded border ${chip.border} bg-black/70 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-sm`}>
              <span className={`size-1.5 rounded-full ${chip.dot}`} />
              {chip.text}
            </div>
          ) : (
            <div className="absolute bottom-3 left-3 flex items-center gap-2.5 rounded bg-black/60 px-2 py-1 text-[9px] uppercase tracking-wider text-white/75 backdrop-blur-sm">
              {MIX.map(([k, , c]) => (
                <span key={k} className="flex items-center gap-1"><span className="size-2" style={{ background: c }} />{s(`legend.${k}`)}</span>
              ))}
            </div>
          )}
        </div>

        {/* the twin's dashboards as a stack of widgets */}
        <div className="flex min-h-[28rem] min-w-0 flex-col border-t border-border bg-[#0d0f12] p-3 text-white sm:p-3.5 lg:min-h-0 lg:overflow-hidden lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2">
            <div className="flex rounded-full bg-white/[0.07] p-0.5 text-[11px] font-medium" role="tablist" aria-label={s("dashboards")}>
              {VIEWS.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={view === k}
                  onClick={() => setTab(tab === k ? null : k)}
                  className={`rounded-full px-2.5 py-1 transition-colors ${view === k ? "bg-white/[0.16] text-white shadow-sm" : "text-white/55 hover:text-white/85"}`}
                >
                  {s(`tab.${k}`)}
                </button>
              ))}
            </div>
            <span className="ml-auto hidden text-[10px] text-white/35 sm:inline">{s("simulated")}</span>
          </div>

          <div className="mt-2.5 grid flex-1 grid-cols-2 content-start gap-2.5">
            {view === "fleet" && <FleetWidgets s={s} num={num} oee={oee} />}
            {view === "tool" && <ToolWidgets s={s} num={num} p={pTool} />}
            {view === "wo" && <WorkOrderWidgets s={s} num={num} p={pWo} />}
            {view === "hse" && <SafetyWidgets s={s} num={num} si={si} hms={hms} />}
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className={caseEyebrow}>{s("label")}</p>
        <h4 className="mt-2 text-lg font-medium text-foreground">{s("title")}</h4>
        <p className="mt-2 max-w-3xl text-sm font-light leading-relaxed text-muted-foreground">{s("desc")}</p>
      </div>
    </article>
  );
};

type S = (k: string, o?: Record<string, unknown>) => string;
type Num = (v: number, d?: number) => string;

// system colours, used for state only
const C = { green: "#30d158", yellow: "#ffd60a", orange: "#ff9f0a", red: "#ff453a", blue: "#0a84ff", teal: "#64d2ff" } as const;
type Tone = keyof typeof C;
const healthTone = (h: number): Tone => (h < 25 ? "red" : h < 40 ? "orange" : h < 60 ? "yellow" : "green");

const Widget = ({ wide, className = "", children }: { wide?: boolean; className?: string; children: ReactNode }) => (
  <div className={`flex min-w-0 flex-col rounded-[20px] bg-white/[0.07] p-3 ring-1 ring-inset ring-white/[0.06] ${wide ? "col-span-2" : ""} ${className}`}>{children}</div>
);

/** a widget's title row: a round icon in the widget's colour, the name, and an optional note on the right */
const Head = ({ icon: Icon, tone, title, aside }: { icon: Glyph; tone: Tone; title: string; aside?: ReactNode }) => (
  <div className="flex items-center gap-1.5" style={{ color: C[tone] }}>
    <Icon className="size-[15px] shrink-0" />
    <span className="truncate text-[12px] font-semibold">{title}</span>
    {aside && <span className="ml-auto shrink-0 text-[10px] tabular-nums text-white/45">{aside}</span>}
  </div>
);

const Big = ({ value, unit, tone }: { value: string; unit?: string; tone?: Tone }) => (
  <p className="truncate text-[26px] font-semibold leading-none tracking-tight tabular-nums" style={tone ? { color: C[tone] } : undefined}>
    {value}
    {unit && <span className="ml-0.5 text-[13px] font-medium tracking-normal text-white/50">{unit}</span>}
  </p>
);

const Sub = ({ children, tone }: { children: ReactNode; tone?: Tone }) => (
  <p className="mt-1 truncate text-[11px] text-white/55" style={tone ? { color: C[tone] } : undefined}>{children}</p>
);

/** an activity-style ring; the track is the same colour, faded */
const Ring = ({ value, tone, children, size = 54 }: { value: number; tone: Tone; children?: ReactNode; size?: number }) => {
  const r = 24, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 60 60" aria-hidden="true" className="size-full -rotate-90">
        <circle cx={30} cy={30} r={r} fill="none" stroke={C[tone]} strokeOpacity={0.2} strokeWidth={7} />
        <circle cx={30} cy={30} r={r} fill="none" stroke={C[tone]} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${c * Math.min(1, Math.max(0, value))} ${c}`} className="transition-[stroke-dasharray] duration-700" />
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center text-[13px] font-semibold tabular-nums">{children}</div>}
    </div>
  );
};

/** hover label for a mark */
const Tip = ({ children }: { children: ReactNode }) => (
  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#2c2c2e] px-2 py-1 text-[10px] text-white shadow-lg group-hover:block">
    {children}
  </span>
);

/** a notification-style alert: app icon, title, time and message */
const Notice = ({ icon: Icon, tone, title, time, children }: { icon: Glyph; tone: Tone; title: string; time: string; children: ReactNode }) => (
  <Widget wide className="!flex-row items-start gap-2.5">
    <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px]" style={{ background: C[tone] }}>
      <Icon className="size-[19px] text-white" />
    </span>
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-[12px] font-semibold">{title}</p>
        <span className="shrink-0 text-[10px] tabular-nums text-white/45">{time}</span>
      </div>
      {children}
    </div>
  </Widget>
);

// ---- the whole plant

const FleetWidgets = ({ s, num, oee }: { s: S; num: Num; oee: number[] }) => {
  const plant = oee.reduce((a, b) => a + b, 0) / oee.length;
  const [worst] = AT_RISK;
  return (
    <>
      <Widget>
        <Head icon={Gauge} tone="green" title={s("kpi.oee")} />
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <Big value={num(plant)} unit="%" />
            <Sub>{s("fleet.target", { n: OEE_TARGET })}</Sub>
          </div>
          <Ring value={plant / 100} tone="green" size={46} />
        </div>
      </Widget>
      <Widget>
        <Head icon={Warning} tone="orange" title={s("atRisk")} />
        <div className="mt-2.5">
          <Big value={String(AT_RISK.length)} tone="orange" />
          <Sub tone="red">{worst[0]} · {s("days", { n: worst[2] })}</Sub>
        </div>
      </Widget>
      <Widget wide>
        <Head icon={ChartBar} tone="teal" title={s("oeeByLine")} aside={s("fleet.target", { n: OEE_TARGET })} />
        <div className="relative mt-2.5 h-16">
          <div className="absolute inset-0 flex justify-between gap-1">
            {oee.map((v, i) => (
              <div key={i} className="group relative flex h-full flex-1 justify-center">
                <Tip>L{String(i + 1).padStart(2, "0")} · {num(v)}%</Tip>
                <div className="relative h-full w-2 overflow-hidden rounded-full bg-white/[0.08]">
                  <div className="absolute inset-x-0 bottom-0 rounded-full transition-[height] duration-700" style={{ height: `${((v - 78) / 14) * 100}%`, background: v < OEE_TARGET ? C.yellow : C.green }} />
                </div>
              </div>
            ))}
          </div>
          <span className="pointer-events-none absolute inset-x-0 h-px bg-white/40" style={{ bottom: `${((OEE_TARGET - 78) / 14) * 100}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[9px] tabular-nums text-white/35">
          <span>L01</span><span>L06</span><span>L11</span>
        </div>
      </Widget>
      <Widget wide>
        <Head icon={Factory} tone="green" title={s("fleet.mix", { n: 407 })} />
        <div className="mt-2.5 flex h-2 gap-[3px] overflow-hidden rounded-full">
          {MIX.map(([k, n, c]) => <span key={k} className="group relative h-full" style={{ width: `${(n / 407) * 100}%`, background: c }}><Tip>{s(`legend.${k}`)} · {n}</Tip></span>)}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 text-[10px]">
          {MIX.map(([k, n, c]) => (
            <span key={k} className="min-w-0">
              <span className="flex items-center gap-1 text-white/55"><span className="size-1.5 shrink-0 rounded-full" style={{ background: c }} /><span className="truncate">{s(`legend.${k}`)}</span></span>
              <span className="block text-[13px] font-semibold tabular-nums">{n}</span>
            </span>
          ))}
        </div>
      </Widget>
    </>
  );
};

// ---- one tool

const ToolWidgets = ({ s, num, p }: { s: S; num: Num; p: number }) => {
  const grad = useId();
  const { n, shown, now, health, rul, crossed } = toolState(p);
  const x = (i: number) => (i / (VIB.length - 1)) * 100;
  const y = (v: number) => 100 - (v / VIB_MAX) * 100;
  const line = shown.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const tone: Tone = crossed ? "red" : "blue";
  const alarm = crossed
    ? { title: "FDC", text: s("tool.fdc"), icon: WarningOctagon, tone: "red" as Tone }
    : { title: s("kind.health"), text: s("tool.pred"), icon: Heartbeat, tone: "orange" as Tone };
  return (
    <>
      <Widget>
        <Head icon={Heartbeat} tone={healthTone(health)} title={s("health")} aside="L05-PEF-02" />
        <div className="mt-2 flex items-center gap-2.5">
          <Ring value={health / 100} tone={healthTone(health)} size={50}>{num(health, 0)}</Ring>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold" style={{ color: C[healthTone(health)] }}>▼ {num(96 - health, 0)}</p>
            <p className="text-[10px] text-white/50">30 d</p>
          </div>
        </div>
      </Widget>
      <Widget>
        <Head icon={Hourglass} tone="orange" title={s("rul")} />
        <div className="mt-2.5">
          <Big value={s("days", { n: rul })} tone="orange" />
          <Sub>{s("tool.window")}</Sub>
        </div>
      </Widget>
      <Widget wide>
        <Head icon={Waveform} tone={tone} title={s("tool.vib")} aside={`${s("tool.limit")} ${num(VIB_LIMIT)}`} />
        <div className="mt-1.5 flex items-baseline gap-2">
          <Big value={num(now)} unit={s("tool.vibUnit")} tone={crossed ? "red" : undefined} />
          <span className="text-[11px] font-medium" style={{ color: C[crossed ? "red" : "green"] }}>▲ {num(now - VIB[0])}</span>
        </div>
        <div className="relative mt-2 h-14">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id={grad} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={C[tone]} stopOpacity={0.35} />
                <stop offset="1" stopColor={C[tone]} stopOpacity={0} />
              </linearGradient>
            </defs>
            <line x1={0} x2={100} y1={y(VIB_LIMIT)} y2={y(VIB_LIMIT)} stroke="rgba(255,255,255,0.35)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <polygon points={`0,100 ${line} ${x(n - 1)},100`} fill={`url(#${grad})`} />
            <polyline points={line} fill="none" stroke={C[tone]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#1f2124]" style={{ left: `${x(n - 1)}%`, top: `${y(now)}%`, background: C[tone] }} />
        </div>
        <div className="mt-1 flex justify-between text-[9px] text-white/35"><span>−24 h</span><span>{s("tool.now")}</span></div>
      </Widget>
      <Notice icon={alarm.icon} tone={alarm.tone} title={alarm.title} time={p > 0.85 ? "10:31:20" : "10:30:52"}>
        <p className="mt-0.5 text-[11px] leading-snug text-white/75">{alarm.text}</p>
        {p > 0.85 && <p className="mt-1 flex items-center gap-1 text-[10px] text-white/55"><Wrench className="size-3" />{s("tool.spare")}</p>}
      </Notice>
    </>
  );
};

// ---- the work order

const WorkOrderWidgets = ({ s, num, p }: { s: S; num: Num; p: number }) => {
  const done = p >= 1;
  const stepAt = done ? WO_STEPS.length : 4 + (p > 0 ? 0.5 : 0);   // four steps done before the swap starts
  const peak = Math.max(...FORECAST.map(([a, b]) => a + b));
  return (
    <>
      <Widget wide>
        <Head icon={Wrench} tone="blue" title="WO-24117" aside={done ? s("wo.done") : s("wo.eta", { t: "11:15" })} />
        <p className="mt-2 truncate text-[13px] font-semibold">{s("wo.title")}</p>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px]">
          <span className="truncate text-white/60">{s(`wo.steps.${done ? "back" : "swap"}`)}</span>
          <span className="font-semibold tabular-nums" style={{ color: done ? C.green : C.blue }}>{Math.round(p * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.1]">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${p * 100}%`, background: done ? C.green : C.blue }} />
        </div>
        <div className="mt-2.5 flex items-center">
          {WO_STEPS.map((k, i) => (
            <div key={k} className="group relative flex flex-1 items-center last:flex-none">
              <Tip>{s(`wo.steps.${k}`)}</Tip>
              <span className="size-2 shrink-0 rounded-full" style={{ background: i < stepAt ? (i + 1 > stepAt ? C.blue : C.green) : "rgba(255,255,255,0.18)" }} />
              {i < WO_STEPS.length - 1 && <span className="h-px flex-1" style={{ background: i + 1 < stepAt ? C.green : "rgba(255,255,255,0.14)" }} />}
            </div>
          ))}
        </div>
      </Widget>
      <Widget>
        <Head icon={ClockCountdown} tone="green" title={s("wo.downtime")} />
        <div className="mt-2.5">
          <Big value="45" unit="min" />
          <Sub>{s("wo.runToFail")}: ~6 h</Sub>
        </div>
      </Widget>
      <Widget>
        <Head icon={SealCheck} tone="green" title={s("kpi.pmComp")} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <Big value={num(96.4)} unit="%" />
          <Ring value={0.964} tone="green" size={42} />
        </div>
      </Widget>
      <Widget wide>
        <Head icon={CalendarDots} tone="blue" title={s("wo.forecast")} aside={
          <span className="flex gap-2">
            <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: C.blue }} />{s("wo.fPlanned")}</span>
            <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: C.orange }} />{s("wo.fPredicted")}</span>
          </span>
        } />
        <div className="mt-2.5 flex h-12 items-end justify-between">
          {FORECAST.map(([pl, pr], i) => (
            <div key={i} className="group relative flex h-full flex-1 justify-center">
              <Tip>{i === 0 ? s("wo.today") : `+${i} d`} · {pl} {s("wo.fPlanned")} · {pr} {s("wo.fPredicted")}</Tip>
              <div className={`flex h-full w-2 flex-col justify-end gap-[2px] overflow-hidden rounded-full bg-white/[0.08] ${i === 0 ? "ring-1 ring-white/50 ring-offset-1 ring-offset-[#1b1d20]" : ""}`}>
                {pr > 0 && <span className="w-full shrink-0 rounded-full" style={{ height: `${(pr / peak) * 100}%`, background: C.orange }} />}
                {pl > 0 && <span className="w-full shrink-0 rounded-full" style={{ height: `${(pl / peak) * 100}%`, background: C.blue }} />}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[9px] text-white/35">
          <span className="font-semibold text-white/70">{s("wo.today")}</span><span>+7 d</span><span>+13 d</span>
        </div>
      </Widget>
    </>
  );
};

// ---- safety

const SafetyWidgets = ({ s, num, si, hms }: { s: S; num: Num; si: number; hms: string }) => {
  const { gown, shield, live, compliance, events } = hseState(si);
  const peak = 8;
  return (
    <>
      {live ? (
        <Notice icon={ShieldWarning} tone="red" title={s(`hse.rule.${live.rule}`)} time={hms}>
          <p className="mt-0.5 truncate text-[11px] text-white/60"><span className="font-mono">{live.cam}</span> · {s(`hse.${live.zone}`)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-white/75">{s("hse.conf")} {num(live.conf, 2)}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-white/75"><Bell className="size-3" />{s("hse.notified")}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-white/75"><VideoCamera className="size-3" />{s("hse.clip")}</span>
          </div>
        </Notice>
      ) : (
        <Notice icon={ShieldCheck} tone="green" title={s("hse.clear")} time={hms}>
          <p className="mt-0.5 text-[11px] text-white/60">{s("hse.clearNote")}</p>
        </Notice>
      )}
      <Widget>
        <Head icon={HardHat} tone={live ? "orange" : "green"} title={s("kpi.compliance")} />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <Big value={num(compliance)} unit="%" />
            <Sub>{s("fleet.target", { n: 98 })}</Sub>
          </div>
          <Ring value={compliance / 100} tone={live ? "orange" : "green"} size={42} />
        </div>
      </Widget>
      <Widget>
        <Head icon={Siren} tone={live ? "red" : "green"} title={s("kpi.open")} />
        <div className="mt-2.5">
          <Big value={num(live ? 1 : 0, 0)} tone={live ? "red" : "green"} />
          <Sub>{s("kpi.events")}: {num(events, 0)} · {s("hse.closedN", { n: events - (live ? 1 : 0) })}</Sub>
        </div>
      </Widget>
      <Widget wide>
        <Head icon={ChartBarHorizontal} tone="orange" title={s("byType")} />
        <ul className="mt-2 space-y-1">
          {SAFETY_TYPES.map(([k, n]) => {
            const v = n + (k === "gown" && gown ? 1 : 0) + (k === "chem" && shield ? 1 : 0);
            const hot = live && ((k === "gown" && !shield) || (k === "chem" && shield));
            return (
              <li key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_1rem] items-center gap-2 text-[11px] leading-4">
                <span className="truncate text-white/70">{s(`type.${k}`)}</span>
                <span className="h-1.5 rounded-full bg-white/[0.08]">
                  <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(v / peak) * 100}%`, background: hot ? C.red : C.orange, opacity: hot ? 1 : 0.7 }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{v}</span>
              </li>
            );
          })}
        </ul>
      </Widget>
    </>
  );
};

// ------------------------------------------------------------------ VIKSHAN-360

/**
 * VIKSHAN-360, simulated: the top-down coverage of the vehicle's sensors, then the day camera and the
 * thermal channel detecting what is around it. Boxes, ranges and bearings come from the scene, frame by
 * frame; the radar plots every contact at its bearing and range.
 */
type VkData = { fps: number; segs: [number, "cov" | "day" | "ir"][]; cls: string[]; f: [number, number | null, number | null, number | null, number | null, number, number][][] };
const VK_COLOUR: Record<string, string> = { PERSON: "#38bdf8", VEHICLE: "#fbbf24", UGV: "#f87171", UAS: "#f87171", OBSTACLE: "#d4d4d8" };
const VK_RANGE = 400;   // metres at the radar's rim

export const VikshanCase = () => {
  const { t } = useTranslation();
  const { ref, near, visible } = useInView<HTMLDivElement>();
  const motionOk = useMotionOk();
  const video = useRef<HTMLVideoElement>(null);
  const data = useLazyJson<VkData>("/assets/cases/vikshan.json", near);
  const frame = useVideoFrame(video, 24, data?.f.length ?? 376, visible, near, motionOk);
  const row = data?.f[frame] ?? [];
  const mode = data ? [...data.segs].reverse().find(([s]) => s <= frame)?.[1] ?? "cov" : "day";

  return (
    <article className={caseCard}>
      <div ref={ref} className="relative aspect-video w-full overflow-hidden bg-[#2a2620] font-mono">
        <video
          ref={video}
          src={near ? "/assets/cases/vikshan.mp4" : undefined}
          poster="/assets/cases/vikshan.jpg"
          muted
          loop
          playsInline
          preload="none"
          aria-label={t("digitalTwin.cases.vikshan.title")}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {data && (
          <>
            <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
              {row.map(([c, x0, y0, x1, y1], i) => {
                if (x0 === null || y0 === null || x1 === null || y1 === null) return null;
                const w = Math.max(9, x1 - x0), h = Math.max(14, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
                return <rect key={i} x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="none" stroke={VK_COLOUR[data.cls[c]]} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />;
              })}
            </svg>
            {row.map(([c, x0, y0, x1, , range], i) => {
              const cls = data.cls[c];
              if (x0 === null || y0 === null || x1 === null || (cls === "PERSON" && range > 200)) return null;
              return (
                <span
                  key={i}
                  className="absolute -translate-y-full whitespace-nowrap px-1 text-[9px] font-medium leading-tight text-black"
                  style={{ left: `${Math.min(92, (x0 + x1) / 2 / 10 - 0.5)}%`, top: `${Math.max(4, y0 / 10 - 0.8)}%`, background: VK_COLOUR[cls] }}
                >
                  {cls} {range} m
                </span>
              );
            })}
            <Radar data={data} row={row} />
          </>
        )}
        <div className={`absolute left-3 top-3 flex items-center gap-1.5 ${hud}`}>
          <RecDot />
          {t(`digitalTwin.cases.vikshan.mode.${mode}`)}
        </div>
        <div className="absolute bottom-3 left-3 rounded bg-black/60 px-2.5 py-1.5 text-white backdrop-blur-sm">
          <span className="block text-[9px] uppercase tracking-wider text-white/60">{t("digitalTwin.cases.vikshan.contacts")}</span>
          <span className="text-base tabular-nums leading-tight">{row.length}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className={caseEyebrow}>{t("digitalTwin.cases.vikshan.label")}</p>
        <h4 className="mt-2 text-lg font-medium text-foreground">{t("digitalTwin.cases.vikshan.title")}</h4>
        <p className="mt-2 text-sm font-light leading-relaxed text-muted-foreground">{t("digitalTwin.cases.vikshan.desc")}</p>
      </div>
    </article>
  );
};

/** every contact at its bearing (0 = ahead, positive = left) and range, around the vehicle */
const Radar = ({ data, row }: { data: VkData; row: VkData["f"][number] }) => (
  <svg viewBox="-50 -50 100 100" aria-hidden="true" className="absolute right-3 top-3 size-24 rounded-full bg-black/60 backdrop-blur-sm sm:size-28">
    {[12, 24, 36, 48].map((r) => <circle key={r} r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={0.6} />)}
    <line x1={0} y1={-48} x2={0} y2={48} stroke="rgba(255,255,255,0.12)" strokeWidth={0.6} />
    <line x1={-48} y1={0} x2={48} y2={0} stroke="rgba(255,255,255,0.12)" strokeWidth={0.6} />
    <g className="origin-center animate-[spin_4s_linear_infinite] motion-reduce:animate-none">
      <path d="M0,0 L0,-48 A48,48 0 0,1 20,-43.6 Z" fill="rgba(52,211,153,0.18)" />
    </g>
    {row.map(([c, , , , , range, bearing], i) => {
      const r = (Math.min(range, VK_RANGE) / VK_RANGE) * 48, b = (bearing * Math.PI) / 180;
      return <circle key={i} cx={-Math.sin(b) * r} cy={-Math.cos(b) * r} r={2} fill={VK_COLOUR[data.cls[c]]} />;
    })}
    <path d="M0,-3 L2.4,2.5 L0,1.4 L-2.4,2.5 Z" fill="#fff" />
  </svg>
);

// ------------------------------------------------------------------ port

/**
 * Port twin: a ship-to-shore crane discharging a container, as the quay camera follows it. The box over
 * the container is its 3D outline, projected from the scene frame by frame; the tally beside it is what
 * the crane logs for the move.
 */
type PortData = { fps: number; f: number[][] };   // per frame, the 8 corners as x,y pairs on 0..1000
// corner pairs that make the container's 12 edges
const EDGES = [[0, 1], [0, 2], [1, 3], [2, 3], [4, 5], [4, 6], [5, 7], [6, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const PORT_LOGGED = 0.8;   // the move is logged as the container nears the end of the lift

export const PortCase = () => {
  const { t } = useTranslation();
  const { ref, near, visible } = useInView<HTMLDivElement>();
  const motionOk = useMotionOk();
  const video = useRef<HTMLVideoElement>(null);
  const data = useLazyJson<PortData>("/assets/cases/port-containers.json", near);
  const frames = data?.f.length ?? 182;
  const frame = useVideoFrame(video, data?.fps ?? 25, frames, visible, near, motionOk);
  const hms = useCamClock(7 * 3600 + 14 * 60 + 52, visible && motionOk);
  const c = data?.f[frame];
  const logged = frame >= frames * PORT_LOGGED;
  const p = (s: string) => t(`digitalTwin.cases.port.${s}`);

  const box = useMemo(() => {
    if (!c) return null;
    const pt = (k: number) => [c[k * 2], c[k * 2 + 1]] as const;
    const d = EDGES.map(([a, b]) => `M${pt(a).join(",")}L${pt(b).join(",")}`).join("");
    const xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2 === 1);
    return { d, x: Math.min(...xs), y: Math.min(...ys) };
  }, [c]);

  const tally = [
    [p("size"), "40' HC"],
    [p("seal"), p("sealOk")],
    [p("damage"), p("damageNone")],
    [p("move"), p("moveV")],
  ];

  return (
    <article className={caseCard}>
      <div ref={ref} className="relative aspect-video w-full overflow-hidden bg-[#9aa7b0] font-mono">
        <video
          ref={video}
          src={near ? "/assets/cases/port-containers.mp4" : undefined}
          poster="/assets/cases/port-containers.jpg"
          muted
          loop
          playsInline
          preload="none"
          aria-label={p("title")}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {box && (
          <>
            <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
              <path d={box.d} fill="none" stroke="#34d399" strokeWidth={1.6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <span
              className="absolute -translate-y-full whitespace-nowrap bg-emerald-400 px-1 text-[9px] font-semibold leading-tight text-black"
              style={{ left: `${Math.min(80, box.x / 10)}%`, top: `${Math.max(6, box.y / 10 - 1)}%` }}
            >
              SIMU 204517 3
            </span>
          </>
        )}
        <div className={`absolute left-3 top-3 flex items-center gap-1.5 ${hud}`}>
          <RecDot />
          {p("cam")}
          <span className="tabular-nums text-white/60">{hms}</span>
        </div>
        <div className="absolute bottom-3 right-3 w-44 rounded bg-black/70 px-2.5 py-2 text-white backdrop-blur-sm sm:w-48">
          <p className="text-[9px] uppercase tracking-wider text-white/55">{p("tally")}</p>
          <p className="mt-0.5 text-[13px] font-semibold tabular-nums">SIMU 204517 3</p>
          <dl className="mt-1 space-y-0.5 text-[10px]">
            {tally.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="text-white/50">{k}</dt>
                <dd className="truncate text-right text-white/90">{v}</dd>
              </div>
            ))}
          </dl>
          <p className={`mt-1.5 flex items-center gap-1.5 text-[10px] font-medium ${logged ? "text-emerald-300" : "text-amber-200"}`}>
            <span className={`size-1.5 rounded-full ${logged ? "bg-emerald-400" : "animate-pulse bg-amber-300 motion-reduce:animate-none"}`} />
            {logged ? p("logged") : p("lifting")}
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className={caseEyebrow}>{p("label")}</p>
        <h4 className="mt-2 text-lg font-medium text-foreground">{p("title")}</h4>
        <p className="mt-2 text-sm font-light leading-relaxed text-muted-foreground">{p("desc")}</p>
      </div>
    </article>
  );
};
