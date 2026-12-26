import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useSpring, useTransform } from 'framer-motion';

const HERO_PORTION = 0.35;
const HERO_CHAPTER_MARKERS = [
  { id: 'hero-visitor', label: 'Visitor', ratio: HERO_PORTION * (1 / 3) },
  { id: 'hero-partner', label: 'Service partner', ratio: HERO_PORTION * (2 / 3) },
];

const SECTION_TARGETS = [
  { id: 'community', selector: '#community', label: 'Community' },
  { id: 'customization', selector: '#customization', label: 'Customization' },
];

const PROGRESS_SPRING = {
  stiffness: 150,
  damping: 28,
  mass: 0.4,
  restDelta: 0.0002,
};

function computePageProgress() {
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, window.scrollY / maxScroll));
}

export default function ScrollProgressBar({ visible = true, heroProgress = 0 }) {
  const clampedHero = Math.min(1, Math.max(0, heroProgress));
  const heroProgressRef = useRef(clampedHero);
  heroProgressRef.current = clampedHero;

  // Unified 0..1 progress combining Hero's step-locked chapters and document scroll
  const rawProgress = useMotionValue(0);
  const scaleX = useSpring(rawProgress, PROGRESS_SPRING);

  // Pure GPU-composited translateX for the leading spark tip (zero layout/paint thrash)
  const headX = useTransform(
    scaleX,
    (value) => `${(Math.min(1, Math.max(0, value)) - 1) * 100}%`
  );
  const headOpacity = useTransform(scaleX, [0, 0.006, 0.025, 0.99, 1], [0, 0, 1, 1, 0.65]);
  const glowOpacity = useTransform(scaleX, [0, 0.015, 0.98, 1], [0, 0.7, 0.85, 0.95]);

  const [percent, setPercent] = useState(0);
  const [markers, setMarkers] = useState([]);

  useMotionValueEvent(rawProgress, 'change', (latest) => {
    const next = Math.max(0, Math.min(100, Math.round(latest * 100)));
    setPercent((prev) => (prev === next ? prev : next));
  });

  // Keep rawProgress synchronized whenever Hero stage progress changes at the top
  useEffect(() => {
    if (window.scrollY <= 8) {
      rawProgress.set(HERO_PORTION * clampedHero);
    } else {
      const pageProgress = computePageProgress();
      rawProgress.set(HERO_PORTION + (1 - HERO_PORTION) * pageProgress);
    }
  }, [clampedHero, rawProgress]);

  // Synchronize rawProgress with native page scroll past the Hero
  useEffect(() => {
    const syncFromScroll = () => {
      if (window.scrollY <= 8) {
        rawProgress.set(HERO_PORTION * heroProgressRef.current);
      } else {
        const pageProgress = computePageProgress();
        rawProgress.set(HERO_PORTION + (1 - HERO_PORTION) * pageProgress);
      }
    };

    syncFromScroll();
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
    };
  }, [rawProgress]);

  useEffect(() => {
    const computeMarkers = () => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      const pageMarkers =
        maxScroll > 0
          ? SECTION_TARGETS.map(({ id, selector, label }) => {
              if (id === 'community') {
                return { id, label, ratio: HERO_PORTION };
              }
              const el = document.querySelector(selector);
              if (!el) return null;
              const rect = el.getBoundingClientRect();
              const top = Math.max(0, window.scrollY + rect.top);
              const pageRatio = Math.min(1, Math.max(0, top / maxScroll));
              const ratio = HERO_PORTION + (1 - HERO_PORTION) * pageRatio;
              if (ratio <= 0.03 || ratio >= 0.97) return null;
              return { id, label, ratio };
            }).filter(Boolean)
          : [];

      setMarkers([...HERO_CHAPTER_MARKERS, ...pageMarkers]);
    };

    computeMarkers();

    let resizeTimer;
    const scheduleCompute = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(computeMarkers, 120);
    };

    window.addEventListener('resize', scheduleCompute, { passive: true });
    window.addEventListener('load', computeMarkers, { once: true });

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleCompute);
      ro.observe(document.body);
    }

    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', scheduleCompute);
      window.removeEventListener('load', computeMarkers);
      ro?.disconnect();
    };
  }, [visible]);

  const isComplete = percent >= 100;

  return (
    <motion.div
      role="progressbar"
      aria-label="Page scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[14px] select-none overflow-hidden"
    >
      {/* Subtle rail backing (no backdrop-blur on 3px strip to avoid per-frame GPU readback) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] bg-[#021516]/55 shadow-[0_1px_0_rgba(255,255,255,0.06)]"
      />

      {/* Ambient under-glow halo matching the fill */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 origin-left bg-gradient-to-r from-[#0fa3a8] via-[#8ff3e4] to-[#ff7a59] blur-[7px] will-change-[transform,opacity]"
        style={{ scaleX, opacity: glowOpacity }}
      />

      {/* Primary gradient progress fill with crisp top specular edge */}
      <motion.div
        aria-hidden="true"
        className="relative h-[3px] w-full origin-left bg-gradient-to-r from-[#0fa3a8] via-[#8ff3e4] to-[#ff7a59] will-change-transform"
        style={{ scaleX }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-white/30 via-white/65 to-white/40" />
      </motion.div>

      {/* Leading luminous spark riding the exact progress edge via GPU transform */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] will-change-[transform,opacity]"
        style={{ x: headX, opacity: headOpacity }}
      >
        <div className="ml-auto h-full w-7 rounded-r-full bg-gradient-to-r from-transparent via-[#8ff3e4]/80 to-white shadow-[0_0_10px_rgba(255,255,255,0.9),0_0_18px_rgba(143,243,228,0.7)]" />
      </motion.div>

      {/* Subtle section & chapter milestone notches along the rail */}
      {markers.map((marker) => {
        const passed = percent >= marker.ratio * 100 - 0.5;
        return (
          <span
            key={marker.id}
            aria-hidden="true"
            title={marker.label}
            style={{ left: `${marker.ratio * 100}%` }}
            className={`absolute top-0 h-[3px] w-[2px] -translate-x-1/2 rounded-full transition-[background-color,box-shadow] duration-300 ${
              passed
                ? 'bg-[#021516]/45 shadow-[0_0_6px_rgba(255,255,255,0.7)]'
                : 'bg-white/30'
            }`}
          />
        );
      })}

      {/* Soft completion shimmer dot at the far right edge */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isComplete ? 1 : 0,
          scale: isComplete ? 1 : 0.6,
        }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="absolute right-0 top-[-1px] h-[5px] w-[10px] rounded-l-full bg-[#ffcfb8] shadow-[0_0_12px_rgba(255,122,89,0.95)] will-change-[transform,opacity]"
      />
    </motion.div>
  );
}
