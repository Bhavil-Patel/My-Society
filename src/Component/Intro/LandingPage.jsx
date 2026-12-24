import { useEffect, useRef, useState } from "react";
import logo from "../../assets/images/3d_logo.svg";

export default function LandingPage({
  icon = logo,
  name = "My Society",
  tagline = "Your community, in one app",
  wipeAt = 4800,
  wipeOffsetY = 12,
  ready = true,
  onComplete,
}) {
  const canvasRef = useRef(null);
  const iconRef = useRef(null);
  const doneRef = useRef(onComplete);
  const [phase, setPhase] = useState("intro");
  const [origin, setOrigin] = useState(null);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  // keep the latest onComplete without restarting the timers
  useEffect(() => { doneRef.current = onComplete; }, [onComplete]);

  // Wait for the minimum intro duration so the animation isn't cut short
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduce ? 0 : wipeAt;
    const timer = setTimeout(() => setMinTimeElapsed(true), delay);
    return () => clearTimeout(timer);
  }, [wipeAt]);

  // Start the circular wipe only once all sections have loaded and the intro has played
  useEffect(() => {
    if (phase !== "intro" || !ready || !minTimeElapsed) return;
    // measure the intro logo so the circle collapses exactly onto it
    const r = iconRef.current && iconRef.current.getBoundingClientRect();
    if (r) setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 + wipeOffsetY });
    setPhase("wipe");
  }, [phase, ready, minTimeElapsed, wipeOffsetY]);

  // Finish the intro and reveal the hero section after the wipe animation completes
  useEffect(() => {
    if (phase !== "wipe") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doneDelay = reduce ? 0 : 1400;
    const timer = setTimeout(() => {
      setPhase("done");
      doneRef.current && doneRef.current();
    }, doneDelay);
    return () => clearTimeout(timer);
  }, [phase]);

  // Prevent scrolling (and Hero scroll-observer triggers) until the intro finishes
  const isLocked = phase !== "done";
  useEffect(() => {
    if (!isLocked) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    const blockScroll = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
    const blockScrollKeys = (e) => {
      if (scrollKeys.has(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener("wheel", blockScroll, { passive: false, capture: true });
    window.addEventListener("touchmove", blockScroll, { passive: false, capture: true });
    window.addEventListener("keydown", blockScrollKeys, { passive: false, capture: true });

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener("wheel", blockScroll, { capture: true });
      window.removeEventListener("touchmove", blockScroll, { capture: true });
      window.removeEventListener("keydown", blockScrollKeys, { capture: true });
    };
  }, [isLocked]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const cx = cv.getContext("2d");
    let W, H, raf, P = [];
    const size = () => { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; };
    size();
    window.addEventListener("resize", size);
    const loop = () => {
      cx.clearRect(0, 0, W, H);
      if (Math.random() < 0.7)
        P.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.28, y: H * 0.58 + Math.random() * 30, v: 0.4 + Math.random() * 1.1, r: 1 + Math.random() * 2.2, l: 1, d: (Math.random() - 0.5) * 0.5 });
      P = P.filter((p) => {
        p.y -= p.v; p.x += p.d + Math.sin(p.y / 30) * 0.3; p.l -= 0.006;
        if (p.l <= 0) return false;
        cx.beginPath();
        cx.fillStyle = `rgba(143,243,228,${p.l * 0.8})`;
        cx.shadowColor = "#8ff3e4"; cx.shadowBlur = 8;
        cx.arc(p.x, p.y, p.r, 0, 6.3); cx.fill();
        return true;
      });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);

  if (phase === "done") return null;

  return (
    <>
      <style>{`
        @keyframes ia-icon{to{opacity:1;transform:none}}
        @keyframes ia-char{to{opacity:1;transform:none;filter:none}}
        @keyframes ia-line{to{width:min(320px,60vw)}}
        @keyframes ia-fade{to{opacity:1}}
        @keyframes ia-ring{0%{opacity:0;transform:scale(.55)}35%{opacity:.55}100%{opacity:0;transform:scale(1.65)}}
        @keyframes ia-wipe{to{clip-path:circle(0 at var(--ox,50%) var(--oy,50%))}}
        @keyframes ia-out{to{opacity:0}}
        .ia-root{clip-path:circle(150vmax at var(--ox,50%) var(--oy,50%))}
        .ia-root.is-wipe{animation:ia-wipe 1.2s cubic-bezier(.7,0,.2,1) forwards}
        .ia-root.is-wipe .ia-logo{animation:ia-out .4s .8s forwards}
        .ia-ring{animation:ia-ring 2.6s cubic-bezier(.22,1,.36,1) infinite}
        .ia-ring-delay{animation-delay:.9s}
        .ia-icon{opacity:0;transform:scale(.4) rotate(-12deg);animation:ia-icon 1.3s .3s cubic-bezier(.2,1.3,.4,1) forwards}
        .ia-char{opacity:0;transform:translateY(60%);filter:blur(8px);animation:ia-char .7s forwards;animation-delay:calc(1.3s + var(--c)*.06s)}
        .ia-line{width:0;animation:ia-line 1s 2.2s forwards}
        .ia-tag{opacity:0;animation:ia-fade .8s 2.4s forwards}
        @media (prefers-reduced-motion:reduce){.ia-root{display:none}}
      `}</style>

      <div
        aria-label={`${name} intro`}
        style={origin ? { "--ox": `${origin.x}px`, "--oy": `${origin.y}px` } : undefined}
        className={`ia-root pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-[radial-gradient(60%_55%_at_50%_48%,#0b4a4d_0%,#052a2c_55%,#021516_100%)] font-['Bricolage_Grotesque',system-ui,sans-serif] text-white ${phase === "wipe" ? "is-wipe" : ""}`}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        <div className="ia-logo relative text-center">
          <div className="relative mx-auto flex w-[clamp(96px,16vw,150px)] items-center justify-center">
            <span
              aria-hidden="true"
              className="ia-ring pointer-events-none absolute inset-0 rounded-full border border-[#8ff3e4]/50"
            />
            <span
              aria-hidden="true"
              className="ia-ring ia-ring-delay pointer-events-none absolute inset-0 rounded-full border border-[#0fa3a8]/60"
            />
            <img ref={iconRef} src={icon} alt={`${name} logo`} className="ia-icon relative w-full drop-shadow-[0_0_40px_rgba(15,163,168,.7)]" />
          </div>

          <div className="mt-[18px] flex justify-center text-[clamp(38px,8vw,76px)] font-extrabold tracking-[-0.03em]" aria-label={name}>
            {name.split("").map((ch, i) => (
              <span key={i} aria-hidden="true" className="ia-char inline-block" style={{ "--c": i }}>
                {ch === " " ? "\u00a0" : ch}
              </span>
            ))}
          </div>

          <span className="ia-line mx-auto mt-3.5 block h-0.5 bg-gradient-to-r from-transparent via-[#8ff3e4] to-transparent" />
          <div className="ia-tag mt-3.5 text-[clamp(12px,1.6vw,15px)] tracking-wide text-[#8ff3e4]">{tagline}</div>
        </div>
      </div>
    </>
  );
}