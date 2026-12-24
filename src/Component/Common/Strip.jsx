import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";

const TICKER = [
  "Pay maintenance online",
  "Pre-approve visitors",
  "Raise & track complaints",
  "Book the clubhouse",
  "Instant notices from the committee",
  "Chat with neighbours",
  "One-tap security alert",
  "Vendor & staff directory",
  "Meeting minutes & polls",
];

function Strip() {
  const trackRef = useRef(null);
  const tweenRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !trackRef.current) return;

    const ctx = gsap.context(() => {
      tweenRef.current = gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 30,
        ease: "none",
        repeat: -1,
        force3D: true,
      });
    }, trackRef);

    return () => ctx.revert();
  }, []);

  const handleMouseEnter = () => {
    if (tweenRef.current) {
      gsap.to(tweenRef.current, { timeScale: 0.25, duration: 0.4, ease: "power2.out" });
    }
  };

  const handleMouseLeave = () => {
    if (tweenRef.current) {
      gsap.to(tweenRef.current, { timeScale: 1, duration: 0.4, ease: "power2.out" });
    }
  };

  return (
    <motion.div
      aria-hidden="true"
      initial={{ y: 48, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="fixed inset-x-0 bottom-0 z-50 overflow-hidden whitespace-nowrap border-t border-[#ff9b82]/45 bg-[#ff7a59] text-[13px] font-semibold text-[#2a0d05] shadow-[0_-6px_28px_rgba(0,0,0,0.32)]"
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
      />
      <div ref={trackRef} className="inline-flex w-max py-[8px] will-change-transform">
        {[...TICKER, ...TICKER].map((t, i) => (
          <span key={i} className="inline-flex items-center">
            <span className="mx-[22px] text-[12px] tracking-[0.01em] transition-opacity duration-300">{t}</span>
            <span className="mx-[10px] inline-block h-1.5 w-1.5 rotate-45 rounded-[1px] bg-[#2a0d05]/45" />
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export default Strip;