import { useEffect, useRef, useState, type ReactNode } from "react";
import { useInView, useMotionOk } from "@/components/case-ui";
import { cn } from "@/lib/utils";

/*
 * The careers hero: its words, then four lines beside Xarka's own work on each: the clip follows the line being read, and
 * picking a line holds it. The page's only imagery, so every clip must be a real Xarka project.
 */
const SHOTS = [
  {
    line: "The factories that manufacture our goods.",
    clip: "welding-cell",
    caption: "Robotic welding cell, built and trained in NVIDIA Isaac Sim",
  },
  {
    line: "The ports that move them.",
    clip: "port-containers",
    caption: "Port twin that follows every container off the ship",
  },
  {
    line: "The infrastructure that powers our cities.",
    clip: "gas-plant",
    caption: "Demo gas processing site, built on our digital twin engine",
  },
  {
    line: "The machines that defend our borders.",
    clip: "vikshan",
    caption: "VIKSHAN-360, all-round vision for armoured vehicles, in simulation",
  },
];
const SHOT_MS = 5000;

const CareersReel = ({ intro, action }: { intro: ReactNode; action: ReactNode }) => {
  const motionOk = useMotionOk();
  const { ref, visible } = useInView<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    videos.current.forEach((video, index) => {
      if (!video) return;
      if (index === active && visible && motionOk) {
        video.currentTime = 0;
        void video.play().catch(() => undefined);
      } else video.pause();
    });
    if (held || !visible || !motionOk) return;
    const timer = window.setTimeout(() => setActive((active + 1) % SHOTS.length), SHOT_MS);
    return () => window.clearTimeout(timer);
  }, [active, held, visible, motionOk]);

  return (
    <div ref={ref} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
      <div>
        {intro}
        <ul className="mt-7">
          {SHOTS.map(({ line }, index) => (
            <li key={line}>
              <button
                type="button"
                aria-pressed={index === active}
                onClick={() => {
                  setActive(index);
                  setHeld(true);
                }}
                className={cn(
                  "py-1.5 text-left text-base leading-snug transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-lg",
                  index === active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {line}
              </button>
            </li>
          ))}
        </ul>
        {action}
      </div>
      <figure>
        <div className="image-frame relative aspect-video">
          {SHOTS.map(({ clip, caption }, index) => (
            <video
              key={clip}
              ref={(node) => {
                videos.current[index] = node;
              }}
              src={`/assets/cases/${clip}.mp4`}
              poster={`/assets/cases/${clip}.jpg`}
              muted
              loop
              playsInline
              preload="none"
              aria-label={caption}
              aria-hidden={index !== active}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
                index === active ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>
        <figcaption className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{SHOTS[active].caption}</figcaption>
      </figure>
    </div>
  );
};

export default CareersReel;
