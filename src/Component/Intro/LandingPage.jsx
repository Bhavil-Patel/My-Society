import { useEffect, useRef, useState } from "react";
import logo from "../../assets/images/3d_logo.svg";

// Fixed particle values, computed once. CSS animates them, so no JS runs per frame.
const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  left: `${36 + ((i * 37) % 29)}%`,
  top: `${58 + ((i * 7) % 5)}%`,
  size: 2 + ((i * 13) % 4),
  duration: `${2.8 + ((i * 11) % 18) / 10}s`,
  delay: `${((i * 17) % 28) / 10}s`,
  path: ["ia-rise-a", "ia-rise-b", "ia-rise-c"][i % 3],
}));

export default function LandingPage({
  icon = logo,
  name = "My Society",
  tagline = "Your community, in one app",
  minDuration,
  wipeAt,
  wipeOffsetY = 12,
  ready = true,
  onComplete,
}) {
  const iconRef = useRef(null);
  const doneRef = useRef(onComplete);
  const [phase, setPhase] = useState("intro");
  const [origin, setOrigin] = useState(null);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  const effectiveMinDuration = minDuration ?? wipeAt ?? 1600;

  useEffect(() => {
    doneRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () => setMinTimeElapsed(true),
      reduce ? 0 : effectiveMinDuration
    );
    return () => clearTimeout(timer);
  }, [effectiveMinDuration]);

  useEffect(() => {
    if (phase !== "intro" || !ready || !minTimeElapsed) return;
    const r = iconRef.current?.getBoundingClientRect();
    if (r) {
      // offset of the icon from the disc's centre (50% 48%)
      setOrigin({
        x: r.left + r.width / 2 - window.innerWidth * 0.5,
        y: r.top + r.height / 2 + wipeOffsetY - window.innerHeight * 0.48,
      });
    }
    setPhase("wipe");
  }, [phase, ready, minTimeElapsed, wipeOffsetY]);

  useEffect(() => {
    if (phase !== "wipe") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      setPhase("done");
      doneRef.current?.();
    }, reduce ? 0 : 1220);
    return () => clearTimeout(timer);
  }, [phase]);

  // Lock scrolling until the intro finishes
  const isLocked = phase !== "done";
  useEffect(() => {
    if (!isLocked) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const html = document.documentElement.style;
    const body = document.body.style;
    const prev = [html.overflow, body.overflow, body.overscrollBehavior];
    html.overflow = "hidden";
    body.overflow = "hidden";
    body.overscrollBehavior = "none";

    const block = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const keys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
    const blockKeys = (e) => keys.has(e.key) && block(e);
    const opts = { passive: false, capture: true };

    window.addEventListener("wheel", block, opts);
    window.addEventListener("touchmove", block, opts);
    window.addEventListener("keydown", blockKeys, opts);

    return () => {
      [html.overflow, body.overflow, body.overscrollBehavior] = prev;
      window.removeEventListener("wheel", block, opts);
      window.removeEventListener("touchmove", block, opts);
      window.removeEventListener("keydown", blockKeys, opts);
    };
  }, [isLocked]);

  if (phase === "done") return null;

  return (
    <>
      <style>{`
        @keyframes ia-icon {
          from { opacity: 0; transform: scale3d(.5,.5,1) rotate(-9deg) translate3d(0,10px,0); }
          to { opacity: 1; transform: scale3d(1,1,1) rotate(0) translate3d(0,0,0); }
        }
        @keyframes ia-float {
          0%, 100% { transform: translate3d(0,0,0); }
          50% { transform: translate3d(0,-5px,0); }
        }
        @keyframes ia-char {
          from { opacity: 0; transform: translate3d(0,48%,0); }
          to { opacity: 1; transform: translate3d(0,0,0); }
        }
        @keyframes ia-line {
          from { opacity: 0; transform: scaleX(0); }
          to { opacity: 1; transform: scaleX(1); }
        }
        @keyframes ia-fade {
          from { opacity: 0; transform: translate3d(0,8px,0); }
          to { opacity: 1; transform: translate3d(0,0,0); }
        }
        @keyframes ia-ring {
          0% { opacity: 0; transform: scale3d(.6,.6,1); }
          30% { opacity: .48; }
          100% { opacity: 0; transform: scale3d(1.68,1.68,1); }
        }
        @keyframes ia-wipe {
          from { transform: scale3d(1,1,1); }
          to { transform: scale3d(0,0,1); }
        }
        @keyframes ia-out {
          from { opacity: 1; transform: scale3d(1,1,1); }
          to { opacity: 0; transform: scale3d(.92,.92,1); }
        }
        @keyframes ia-rise-a {
          0% { opacity: 0; transform: translate3d(0,0,0); }
          15% { opacity: .85; }
          100% { opacity: 0; transform: translate3d(-18px,-170px,0); }
        }
        @keyframes ia-rise-b {
          0% { opacity: 0; transform: translate3d(0,0,0); }
          15% { opacity: .85; }
          100% { opacity: 0; transform: translate3d(14px,-230px,0); }
        }
        @keyframes ia-rise-c {
          0% { opacity: 0; transform: translate3d(0,0,0); }
          15% { opacity: .7; }
          100% { opacity: 0; transform: translate3d(4px,-130px,0); }
        }
        .ia-disc {
          position: absolute;
          left: 50%;
          top: 48%;
          width: 180vmax;
          height: 180vmax;
          margin: -90vmax 0 0 -90vmax;
          border-radius: 50%;
          background: radial-gradient(60vw 55vh at center, #0b4a4d 0%, #052a2c 55%, #021516 100%);
          transform-origin: calc(50% + var(--dx, 0px)) calc(50% + var(--dy, 0px));
        }
        .is-wipe .ia-disc {
          will-change: transform;
          animation: ia-wipe 1.15s cubic-bezier(.76,0,.24,1) forwards;
        }
        .is-wipe .ia-logo { animation: ia-out .45s cubic-bezier(.4,0,.2,1) .4s forwards; }
        .is-wipe .ia-dots { opacity: 0; transition: opacity .35s; }
        .ia-dot {
          position: absolute;
          border-radius: 50%;
          background: #b8fff3;
          opacity: 0;
          animation-iteration-count: infinite;
          animation-timing-function: linear;
        }
        .ia-ring { opacity: 0; animation: ia-ring 2.8s cubic-bezier(.22,1,.36,1) infinite; }
        .ia-ring-delay { animation-delay: 1s; }
        .ia-icon-float { animation: ia-float 3.6s ease-in-out 1.2s infinite; }
        .ia-icon { opacity: 0; animation: ia-icon 1s .12s cubic-bezier(.16,1.16,.3,1) forwards; }
        .ia-char {
          opacity: 0;
          animation: ia-char .62s cubic-bezier(.22,1,.36,1) forwards;
          animation-delay: calc(.58s + var(--c) * .044s);
        }
        .ia-line {
          width: min(320px,60vw);
          opacity: 0;
          animation: ia-line .85s 1.15s cubic-bezier(.22,1,.36,1) forwards;
        }
        .ia-tag { opacity: 0; animation: ia-fade .7s 1.3s cubic-bezier(.22,1,.36,1) forwards; }
        @media (prefers-reduced-motion: reduce) {
          .ia-root { display: none; }
        }
      `}</style>

      <div
        aria-label={`${name} intro`}
        style={origin ? { "--dx": `${origin.x}px`, "--dy": `${origin.y}px` } : undefined}
        className={`ia-root pointer-events-none fixed inset-0 z-[100] grid place-items-center overflow-hidden font-['Bricolage_Grotesque',system-ui,sans-serif] text-white ${
          phase === "wipe" ? "is-wipe" : ""
        }`}
      >
        <div aria-hidden="true" className="ia-disc" />

        <div aria-hidden="true" className="ia-dots absolute inset-0">
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className="ia-dot"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                animationName: p.path,
                animationDuration: p.duration,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>

        <div className="ia-logo relative text-center">
          <div className="ia-icon-float relative mx-auto flex w-[clamp(96px,16vw,150px)] items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-[-45%] rounded-full bg-[radial-gradient(circle,rgba(15,163,168,0.52)_0%,rgba(15,163,168,0.18)_42%,transparent_72%)]"
            />
            <span aria-hidden="true" className="ia-ring absolute inset-0 rounded-full border border-[#8ff3e4]/50" />
            <span aria-hidden="true" className="ia-ring ia-ring-delay absolute inset-0 rounded-full border border-[#0fa3a8]/60" />
            <img ref={iconRef} src={icon} alt={`${name} logo`} className="ia-icon relative w-full" />
          </div>

          <div
            className="mt-[18px] flex justify-center text-[clamp(38px,8vw,76px)] font-extrabold tracking-[-0.03em]"
            aria-label={name}
          >
            {name.split("").map((ch, i) => (
              <span key={i} aria-hidden="true" className="ia-char inline-block" style={{ "--c": i }}>
                {ch === " " ? "\u00a0" : ch}
              </span>
            ))}
          </div>

          <span className="ia-line mx-auto mt-3.5 block h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#8ff3e4] to-transparent" />
          <div className="ia-tag mt-3.5 text-[clamp(12px,1.6vw,15px)] tracking-wide text-[#8ff3e4]">
            {tagline}
          </div>
        </div>
      </div>
    </>
  );
}