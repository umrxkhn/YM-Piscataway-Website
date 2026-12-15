import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import WrappedChart from "@/components/wrapped/WrappedChart";
import { collagePhotos } from "@/lib/wrapped-assets";
import { clampStoryIndex, formatWrappedCount, formatWrappedMetric } from "@/lib/wrapped";
import type { StoryScene } from "@/lib/wrapped-scenes";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const listener = () => setReduced(query.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);
  return reduced;
}

function CountUp({ value, reduced }: { value: number; reduced: boolean }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1400, 1);
      setShown(value * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <>{formatWrappedCount(shown, value)}</>;
}

type WrappedPlayerProps = {
  scenes: StoryScene[];
  durationMs: number;
  label: string;
  onExit: () => void;
};

const WrappedPlayer = ({ scenes, durationMs, label, onExit }: WrappedPlayerProps) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [runId, setRunId] = useState(0);
  const reduced = usePrefersReducedMotion();
  const remaining = useRef(durationMs);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const scene = scenes[clampStoryIndex(index, scenes.length)];
  const sceneDuration = scene?.durationMs ?? durationMs;
  const headerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ top: 100, height: 0, scale: 1 });

  useLayoutEffect(() => {
    const header = headerRef.current;
    const content = contentRef.current;
    const copy = copyRef.current;
    if (!header || !content || !copy) return;
    const measure = () => {
      const top = header.offsetHeight + 20;
      const bottom = parseFloat(getComputedStyle(content).paddingBottom);
      const height = copy.offsetHeight;
      const available = Math.max(1, content.clientHeight - top - bottom - 12);
      const scale = Math.min(1, available / Math.max(1, height), copy.clientWidth / Math.max(1, copy.scrollWidth));
      setFit((previous) => previous.top === top && previous.height === height && previous.scale === scale ? previous : { top, height, scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(content);
    observer.observe(copy);
    return () => observer.disconnect();
  }, [scene?.id, runId]);

  const goTo = useCallback((next: number) => {
    setEnded(false);
    setRunId((value) => value + 1);
    setIndex(clampStoryIndex(next, scenes.length));
  }, [scenes.length]);

  const replay = useCallback(() => {
    setPaused(false);
    goTo(0);
  }, [goTo]);

  useEffect(() => {
    remaining.current = sceneDuration;
  }, [index, runId, sceneDuration]);

  useEffect(() => {
    if (paused || ended) return;
    const started = performance.now();
    const timer = window.setTimeout(() => {
      if (index < scenes.length - 1) goTo(index + 1);
      else setEnded(true);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [index, paused, ended, runId, scenes.length, goTo]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") goTo(index + 1);
      else if (event.key === "ArrowLeft") goTo(index - 1);
      else if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      } else if (event.key === "Escape") onExit();
      else if (event.key.toLowerCase() === "r") replay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, goTo, onExit, replay]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    [...scenes.map((item) => item.image), ...collagePhotos].forEach((source) => {
      if (source) new Image().src = source;
    });
    return () => {
      document.body.style.overflow = previous;
    };
  }, [scenes]);

  if (!scene) return null;

  const accentClass = `wrapped-accent-${scene.accent}`;
  const isPhoto = scene.kind === "photo" && scene.image;
  const isCollage = scene.kind === "collage";
  const hasMetric = scene.metric !== null && scene.metric !== undefined;

  return (
    <div
      className="wrapped-story"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onTouchStart={(event) => {
        touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }}
      onTouchEnd={(event) => {
        if (!touchStart.current) return;
        const dx = event.changedTouches[0].clientX - touchStart.current.x;
        const dy = event.changedTouches[0].clientY - touchStart.current.y;
        touchStart.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) goTo(dx < 0 ? index + 1 : index - 1);
      }}
    >
      <div key={`${scene.id}-${runId}`} className={`wrapped-scene wrapped-scene--${scene.accent}`}>
        {isPhoto && (
          <>
            <img src={scene.image} alt="" className="wrapped-photo" />
            <div className="wrapped-photo-shade" />
          </>
        )}
        {isCollage && (
          <>
            <div className="wrapped-collage">
              {[scene.image, ...collagePhotos].filter(Boolean).slice(0, 4).map((source) => (
                <img key={source} src={source} alt="" />
              ))}
            </div>
            <div className="wrapped-photo-shade" />
          </>
        )}
        <div className="wrapped-orb wrapped-orb--one" />
        <div className="wrapped-orb wrapped-orb--two" />
        <div className="wrapped-vignette" />
        <div className={`wrapped-shape ${accentClass}`} style={{ width: "74vmin", height: "74vmin", top: "-25vmin", right: "-23vmin", animationDelay: "0.6s", opacity: 0.14 }} />
        <div className={`wrapped-shape ${accentClass}`} style={{ width: "48vmin", height: "48vmin", top: "-12vmin", right: "-10vmin" }} />
        <div className={`wrapped-shape ${accentClass}`} style={{ width: "26vmin", height: "26vmin", bottom: "8vmin", left: "-8vmin", animationDelay: "1.2s" }} />

        <div ref={contentRef} style={{ paddingTop: fit.top }} className={`wrapped-scene-content ${scene.kind === "closing" || scene.kind === "twin" ? "text-center" : ""} ${isPhoto || isCollage ? "!justify-end" : ""}`}>
          <div className="wrapped-scene-fit" style={{ height: fit.height ? fit.height * fit.scale : undefined }}>
          <div style={{ transform: `scale(${fit.scale})`, transformOrigin: "top center" }}>
          <div ref={copyRef} className={`wrapped-scene-copy ${scene.chart ? "wrapped-scene-copy--chart" : ""}`}>
            <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-[hsl(var(--wrapped-muted))]">
              {scene.eyebrow}
            </p>

            {scene.kind === "twin" ? (
              <>
                <h2 className="wrapped-display mt-4 text-5xl sm:text-7xl">{scene.title}</h2>
                <div className="wrapped-twin-stage">
                  <div className="wrapped-twin-reveal wrapped-twin-card" data-testid="wrapped-twin-card">
                    <p className="wrapped-twin-edition">YM Piscataway · Wrapped 2026</p>
                    <div className="wrapped-twin-emblem" aria-hidden="true">
                      <span>{(scene.twinSelfName ?? "You").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("")}</span>
                      <span>{(scene.twinName ?? "YM").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("")}</span>
                    </div>
                    <p className="wrapped-twin-label">You</p>
                    <p className="wrapped-twin-self">{scene.twinSelfName ?? "You"}</p>
                    <div className="wrapped-twin-link" aria-hidden="true"><span /> & <span /></div>
                    <p className="wrapped-twin-label">Your YM twin</p>
                    <p className="wrapped-twin-name">{scene.twinName ?? "To be revealed"}</p>
                    <p className="wrapped-twin-description">{scene.description}</p>
                    <p className="wrapped-twin-signoff">Two brothers. One brotherhood.</p>
                  </div>
                </div>
              </>
            ) : hasMetric ? (
              <>
                <p className={`wrapped-scene-number mt-4 ${accentClass} ${`${scene.metricPrefix ?? ""}${formatWrappedMetric(Number(scene.metric))}`.length > 4 ? "wrapped-scene-number--long" : ""}`}>
                  {scene.metricPrefix}
                  <CountUp value={Number(scene.metric)} reduced={reduced} />
                  {scene.metricSuffix && <span className="text-[0.28em] tracking-normal">{scene.metricSuffix}</span>}
                </p>
                <h2 className="wrapped-display mt-6 text-4xl sm:text-6xl">{scene.title}</h2>
                <p className="mt-4 max-w-xl text-base sm:text-xl text-[hsl(var(--wrapped-foreground)/0.75)]">{scene.description}</p>
              </>
            ) : (
              <>
                <h2 className={`wrapped-scene-title mt-4 ${isPhoto || isCollage ? "" : accentClass}`}>{scene.title}</h2>
                <p className={`mt-6 max-w-2xl text-lg sm:text-2xl text-[hsl(var(--wrapped-foreground)/0.8)] ${scene.kind === "closing" ? "mx-auto" : ""}`}>
                  {scene.description}
                </p>
              </>
            )}

            {scene.footer && <div className="mt-8">{scene.footer}</div>}
            </div>
            {scene.chart && <WrappedChart chart={scene.chart} />}
          </div>
          </div>
          </div>
        </div>
      </div>

      <button type="button" tabIndex={-1} aria-label="Previous slide" className="outline-none absolute inset-y-0 left-0 z-[2] w-[30%] cursor-w-resize" onClick={() => goTo(index - 1)} />
      <button type="button" tabIndex={-1} aria-label="Next slide" className="outline-none absolute inset-y-0 right-0 z-[2] w-[70%] cursor-e-resize" onClick={() => goTo(index + 1)} />

      {index > 0 && (
        <button type="button" aria-label="Previous" className="wrapped-arrow left-6" onClick={() => goTo(index - 1)}>
          <ChevronLeft size={26} />
        </button>
      )}
      {index < scenes.length - 1 && (
        <button type="button" aria-label="Next" className="wrapped-arrow right-6" onClick={() => goTo(index + 1)}>
          <ChevronRight size={26} />
        </button>
      )}

      <div ref={headerRef} className="absolute inset-x-0 top-0 z-10 px-4 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="flex gap-1" aria-hidden="true">
          {scenes.map((item, position) => (
            <div key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-[hsl(var(--wrapped-foreground)/0.22)]">
              {position < index || (position === index && ended) ? (
                <div className="h-full w-full bg-[hsl(var(--wrapped-foreground))]" />
              ) : position === index ? (
                <div
                  key={`${index}-${runId}`}
                  className="wrapped-progress h-full w-full bg-[hsl(var(--wrapped-foreground))]"
                  style={{ animationDuration: `${sceneDuration}ms`, animationPlayState: paused ? "paused" : "running" }}
                />
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{label}</p>
            <p className="text-xs text-[hsl(var(--wrapped-muted))]">
              {index + 1} of {scenes.length}
              {scene.sample ? " · Sample data" : ""}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="wrapped-icon-button" aria-label={paused ? "Resume" : "Pause"} onClick={() => setPaused((value) => !value)}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button type="button" className="wrapped-icon-button" aria-label="Exit" onClick={onExit}>
              <X size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WrappedPlayer;
