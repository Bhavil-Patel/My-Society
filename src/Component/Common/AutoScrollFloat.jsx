import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowUp,
  ChevronLeft,
  ChevronsDown,
  Pause,
  RotateCcw,
  SkipForward,
  X,
} from "lucide-react";

const SCROLL_SPEED_PX_PER_SEC = 110;
const HERO_STEP_INTERVAL_MS = 950;
const RING_RADIUS = 22;
const HINT_DISMISSED_KEY = "my-society:auto-scroll-hint-dismissed";

function readHintDismissed() {
  try {
    return window.localStorage.getItem(HINT_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function saveHintDismissed() {
  try {
    window.localStorage.setItem(HINT_DISMISSED_KEY, "1");
  } catch {
    // Ignore storage access errors in restricted/private contexts
  }
}

const SECTIONS = [
  { id: "top", href: "#top", label: "Smart Gate" },
  { id: "community", href: "#community", label: "Community" },
  { id: "customization", href: "#customization", label: "Customize" },
];

const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  " ",
  "Spacebar",
  "Home",
  "End",
]);

function isAtPageBottom() {
  const maxY = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return maxY > 0 && window.scrollY >= maxY - 2;
}

function getScrollPercent() {
  const maxY = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  if (maxY <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((window.scrollY / maxY) * 100)));
}

function detectActiveSectionIndex() {
  const y = window.scrollY;
  if (y <= 12) return 0;

  const customizationEl = document.getElementById("customization");
  if (customizationEl) {
    const rect = customizationEl.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.45) {
      return 2;
    }
  }

  const communityEl = document.getElementById("community");
  if (communityEl) {
    const rect = communityEl.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.5) {
      return 1;
    }
  }

  return 0;
}

export default function AutoScrollFloat({
  introDone = true,
  navUnlockTrigger = 0,
  onRestartFromTop,
  onNavigateSection,
}) {
  const [isScrolling, setIsScrolling] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [pausedReason, setPausedReason] = useState(null);
  const [showDiscoveryGlow, setShowDiscoveryGlow] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const rafRef = useRef(null);
  const lastFrameTimeRef = useRef(null);
  const subPixelRef = useRef(0);
  const lastTargetYRef = useRef(null);
  const heroTimerRef = useRef(null);
  const transitionWaitRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const pausedNoticeTimerRef = useRef(null);
  const restartTimerRef = useRef(null);
  const skipResumeTimerRef = useRef(null);
  const ignoreNextNavUnlockRef = useRef(false);
  const isMountedRef = useRef(true);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.4,
    restDelta: 0.0002,
  });

  // Brief gentle glow + one-time dismissible hint right after intro finishes
  useEffect(() => {
    if (!introDone) return undefined;
    setShowDiscoveryGlow(true);
    const glowTimer = setTimeout(() => {
      if (isMountedRef.current) setShowDiscoveryGlow(false);
    }, 6500);

    let hintTimer;
    if (!readHintDismissed()) {
      hintTimer = setTimeout(() => {
        if (isMountedRef.current) setShowHint(true);
      }, 1200);
    }

    return () => {
      clearTimeout(glowTimer);
      if (hintTimer) clearTimeout(hintTimer);
    };
  }, [introDone]);

  const dismissHint = useCallback(() => {
    setShowHint(false);
    setShowDiscoveryGlow(false);
    saveHintDismissed();
  }, []);

  const showPausedToast = useCallback((reason = "Tour paused") => {
    if (!isMountedRef.current) return;
    setPausedReason(reason);
    if (pausedNoticeTimerRef.current) {
      clearTimeout(pausedNoticeTimerRef.current);
    }
    pausedNoticeTimerRef.current = setTimeout(() => {
      pausedNoticeTimerRef.current = null;
      if (isMountedRef.current) setPausedReason(null);
    }, 1700);
  }, []);

  const stopAutoScroll = useCallback(
    (reason = null) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (heroTimerRef.current !== null) {
        clearTimeout(heroTimerRef.current);
        heroTimerRef.current = null;
      }
      if (restartTimerRef.current !== null) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      if (skipResumeTimerRef.current !== null) {
        clearTimeout(skipResumeTimerRef.current);
        skipResumeTimerRef.current = null;
      }
      lastFrameTimeRef.current = null;
      subPixelRef.current = 0;
      lastTargetYRef.current = null;
      transitionWaitRef.current = 0;
      if (isMountedRef.current) {
        setIsScrolling((prev) => {
          if (prev && reason) {
            showPausedToast(reason);
          }
          return false;
        });
      }
    },
    [showPausedToast]
  );

  // Track bottom state, progress %, back-to-top visibility, and active section
  useEffect(() => {
    const updateScrollMeta = () => {
      const bottom = isAtPageBottom();
      setAtBottom(bottom);
      setScrollPercent(getScrollPercent());
      setShowBackToTop(window.scrollY > 360);
      setActiveSectionIndex(detectActiveSectionIndex());
    };
    updateScrollMeta();
    window.addEventListener("scroll", updateScrollMeta, { passive: true });
    window.addEventListener("resize", updateScrollMeta);
    return () => {
      window.removeEventListener("scroll", updateScrollMeta);
      window.removeEventListener("resize", updateScrollMeta);
    };
  }, []);

  // Pause automatically when the user navigates via the navbar
  useEffect(() => {
    if (navUnlockTrigger <= 0) return;
    if (ignoreNextNavUnlockRef.current) {
      ignoreNextNavUnlockRef.current = false;
      return;
    }
    stopAutoScroll(null);
  }, [navUnlockTrigger, stopAutoScroll]);

  // Pause automatically if the user switches away from the browser tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        stopAutoScroll("Paused while away");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [stopAutoScroll]);

  // Run the hybrid auto-scroll loop (Hero step driver + line-by-line page glide)
  useEffect(() => {
    isMountedRef.current = true;
    if (!isScrolling) return undefined;

    setPausedReason(null);
    setShowDiscoveryGlow(false);

    const scheduleHeroStep = () => {
      heroTimerRef.current = setTimeout(() => {
        heroTimerRef.current = null;
        if (!isMountedRef.current) return;
        if (window.scrollY <= 8) {
          // Triggers Hero's GSAP Observer keyboard handler to advance one stage
          window.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "ArrowDown",
              bubbles: true,
              cancelable: true,
            })
          );
          scheduleHeroStep();
        }
      }, HERO_STEP_INTERVAL_MS);
    };

    const tick = (now) => {
      if (!isMountedRef.current) return;

      const currentY = window.scrollY;
      const maxY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      // Stop once we reach the bottom of the page
      if (maxY > 0 && currentY >= maxY - 2) {
        setAtBottom(true);
        setScrollPercent(100);
        stopAutoScroll(null);
        return;
      }

      // While inside Hero (top of page), advance its step-based 3D scenes via ArrowDown
      if (currentY <= 8) {
        lastFrameTimeRef.current = now;
        subPixelRef.current = 0;
        lastTargetYRef.current = null;
        lastScrollYRef.current = currentY;
        if (heroTimerRef.current === null) {
          window.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "ArrowDown",
              bubbles: true,
              cancelable: true,
            })
          );
          scheduleHeroStep();
        }
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // Clear any pending hero step timer once we have scrolled past the hero
      if (heroTimerRef.current !== null) {
        clearTimeout(heroTimerRef.current);
        heroTimerRef.current = null;
      }

      // Let Hero's smooth transition down to #community finish without fighting it
      const communityEl = document.getElementById("community");
      const communityTop = communityEl
        ? communityEl.getBoundingClientRect().top + currentY
        : 0;
      const isTransitioningFromHero =
        lastScrollYRef.current <= 8 && currentY > 8 && currentY < communityTop - 8;
      if (isTransitioningFromHero) {
        transitionWaitRef.current = now + 900;
      }
      lastScrollYRef.current = currentY;

      if (now < transitionWaitRef.current) {
        lastFrameTimeRef.current = now;
        subPixelRef.current = 0;
        lastTargetYRef.current = null;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // Compute frame delta (clamped so tab switching never causes a huge jump)
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dt = Math.min(now - lastFrameTimeRef.current, 64) / 1000;
      lastFrameTimeRef.current = now;

      // If a Community step animation locked scroll at a fixed Y, don't accumulate debt
      if (
        lastTargetYRef.current !== null &&
        Math.abs(currentY - lastTargetYRef.current) > 2
      ) {
        subPixelRef.current = 0;
        lastTargetYRef.current = currentY;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      subPixelRef.current += SCROLL_SPEED_PX_PER_SEC * dt;
      const wholePx = Math.floor(subPixelRef.current);

      if (wholePx >= 1) {
        subPixelRef.current -= wholePx;
        const nextY = Math.min(maxY, currentY + wholePx);
        lastTargetYRef.current = nextY;
        window.scrollTo({ top: nextY, left: 0, behavior: "instant" });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    // Real user interactions immediately pause auto-scroll so the user stays in control
    const handleUserWheel = (e) => {
      if (e.isTrusted) stopAutoScroll("Tour paused");
    };
    const handleUserTouchMove = (e) => {
      if (e.isTrusted) stopAutoScroll("Tour paused");
    };
    const handleUserKeyDown = (e) => {
      if (!e.isTrusted) return;
      if (e.key === "Escape" || SCROLL_KEYS.has(e.key)) {
        stopAutoScroll("Tour paused");
      }
    };

    lastScrollYRef.current = window.scrollY;
    rafRef.current = requestAnimationFrame(tick);

    window.addEventListener("wheel", handleUserWheel, {
      passive: true,
      capture: true,
    });
    window.addEventListener("touchmove", handleUserTouchMove, {
      passive: true,
      capture: true,
    });
    window.addEventListener("keydown", handleUserKeyDown, { capture: true });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (heroTimerRef.current !== null) {
        clearTimeout(heroTimerRef.current);
        heroTimerRef.current = null;
      }
      window.removeEventListener("wheel", handleUserWheel, { capture: true });
      window.removeEventListener("touchmove", handleUserTouchMove, {
        capture: true,
      });
      window.removeEventListener("keydown", handleUserKeyDown, {
        capture: true,
      });
    };
  }, [isScrolling, stopAutoScroll]);

  const handleBackToTop = useCallback(() => {
    stopAutoScroll(null);
    setPausedReason(null);
    if (onRestartFromTop) {
      onRestartFromTop();
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  }, [onRestartFromTop, stopAutoScroll]);

  const handleSkipNextSection = useCallback(() => {
    const nextSection = SECTIONS[activeSectionIndex + 1];
    if (!nextSection) return;

    const resumeAfterSkip = isScrolling;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (heroTimerRef.current !== null) {
      clearTimeout(heroTimerRef.current);
      heroTimerRef.current = null;
    }
    lastFrameTimeRef.current = null;
    subPixelRef.current = 0;
    lastTargetYRef.current = null;
    transitionWaitRef.current = 0;

    ignoreNextNavUnlockRef.current = true;
    setIsScrolling(false);

    if (onNavigateSection) {
      onNavigateSection(nextSection.id, nextSection.href);
    } else {
      document
        .querySelector(nextSection.href)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (skipResumeTimerRef.current !== null) {
      clearTimeout(skipResumeTimerRef.current);
    }
    skipResumeTimerRef.current = setTimeout(() => {
      skipResumeTimerRef.current = null;
      ignoreNextNavUnlockRef.current = false;
      if (resumeAfterSkip && isMountedRef.current && !isAtPageBottom()) {
        setIsScrolling(true);
      }
    }, 950);
  }, [activeSectionIndex, isScrolling, onNavigateSection]);

  const handleToggle = useCallback(() => {
    setShowDiscoveryGlow(false);
    if (showHint) dismissHint();
    if (isScrolling) {
      stopAutoScroll(null);
      return;
    }

    if (isAtPageBottom()) {
      setAtBottom(false);
      setPausedReason(null);
      ignoreNextNavUnlockRef.current = true;
      if (onRestartFromTop) {
        onRestartFromTop();
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;
        ignoreNextNavUnlockRef.current = false;
        if (isMountedRef.current) setIsScrolling(true);
      }, 450);
      return;
    }

    setPausedReason(null);
    setIsScrolling(true);
  }, [dismissHint, isScrolling, onRestartFromTop, showHint, stopAutoScroll]);

  // Optional keyboard shortcut: Alt + S to toggle auto-scroll
  useEffect(() => {
    if (!introDone) return undefined;
    const handleShortcut = (e) => {
      if (!e.altKey || e.key.toLowerCase() !== "s") return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      handleToggle();
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [introDone, handleToggle]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pausedNoticeTimerRef.current) {
        clearTimeout(pausedNoticeTimerRef.current);
      }
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      if (skipResumeTimerRef.current) {
        clearTimeout(skipResumeTimerRef.current);
      }
      stopAutoScroll(null);
    };
  }, [stopAutoScroll]);

  if (!introDone) return null;

  const activeSection = SECTIONS[activeSectionIndex] || SECTIONS[0];
  const nextSection = SECTIONS[activeSectionIndex + 1] || null;
  const tooltipText = isScrolling
    ? "Pause tour (Esc)"
    : atBottom
    ? "Replay tour from top"
    : "Auto-scroll tour (Alt+S)";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.78, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.75, type: "spring", stiffness: 260, damping: 22 }}
      className="fixed bottom-[128px] right-5 z-50 flex items-center gap-2"
    >
      {/* First-visit dismissible notification pointing to the auto-scroll button */}
      <AnimatePresence>
        {showHint && !isScrolling && !isExpanded && (
          <motion.div
            key="onboarding-hint"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-[calc(100%+14px)] right-0 w-[212px] rounded-2xl border border-[#8ff3e4]/35 bg-[#031d1f]/95 p-3 shadow-[0_14px_36px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(143,243,228,0.2)] backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="motion-reduce:animate-none absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8ff3e4] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#8ff3e4]" />
                  </span>
                  <p className="text-xs font-bold tracking-tight text-white">
                    Auto-Scroll Tour
                  </p>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-white/75">
                  Tap the button below to scroll the site hands-free.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissHint}
                aria-label="Dismiss auto-scroll notification"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/75 transition-colors duration-200 hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/80"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            </div>
            {/* Downward caret pointing directly to the circular auto-scroll button */}
            <span
              aria-hidden="true"
              className="absolute -bottom-[6px] right-[18px] h-3 w-3 rotate-45 border-b border-r border-[#8ff3e4]/35 bg-[#031d1f]/95"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Left side: either expanded sleek island OR subtle arrow pill + optional toast */}
      <AnimatePresence mode="wait">
        {isExpanded ? (
          <motion.div
            key="expanded-island"
            initial={{ opacity: 0, x: 14, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 12, scale: 0.94 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-10 items-center gap-2 rounded-full border border-[#8ff3e4]/30 bg-[#031d1f]/95 pl-3.5 pr-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(143,243,228,0.18)] backdrop-blur-md"
          >
            {/* Status dot + section + % */}
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="relative flex h-2 w-2 shrink-0">
                {isScrolling && (
                  <span className="motion-reduce:animate-none absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8ff3e4] opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isScrolling ? "bg-[#8ff3e4]" : "bg-[#8ff3e4]/45"
                  }`}
                />
              </span>
              <span className="text-xs font-semibold tracking-tight text-white">
                {pausedReason || activeSection.label}
              </span>
              {!pausedReason && (
                <span className="rounded-full bg-[#8ff3e4]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8ff3e4] tabular-nums">
                  {scrollPercent}%
                </span>
              )}
            </div>

            {(nextSection || showBackToTop) && (
              <span aria-hidden="true" className="h-4 w-px bg-white/12" />
            )}

            {/* Quick action buttons */}
            <div className="flex items-center gap-1">
              {nextSection && (
                <button
                  type="button"
                  onClick={handleSkipNextSection}
                  aria-label={`Skip to ${nextSection.label}`}
                  title={`Skip to ${nextSection.label}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[#8ff3e4] transition-colors duration-200 hover:bg-[#0fa3a8] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/80"
                >
                  <SkipForward className="h-3.5 w-3.5" strokeWidth={2.4} />
                </button>
              )}

              {showBackToTop && (
                <button
                  type="button"
                  onClick={handleBackToTop}
                  aria-label="Back to top"
                  title="Back to top"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-[#8ff3e4] transition-colors duration-200 hover:bg-[#0fa3a8] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/80"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.4} />
                </button>
              )}

              {/* Collapse arrow */}
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Collapse tour controls"
                title="Collapse"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white/65 transition-colors duration-200 hover:bg-white/12 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/80"
              >
                <ChevronLeft className="h-4 w-4 rotate-180" strokeWidth={2.4} />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="collapsed-controls"
            initial={{ opacity: 0, x: 8, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 8, scale: 0.9 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-1.5"
          >
            <AnimatePresence>
              {pausedReason && (
                <motion.span
                  key="paused-toast"
                  role="status"
                  initial={{ opacity: 0, x: 8, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 6, scale: 0.94 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none whitespace-nowrap rounded-full border border-white/15 bg-[#031d1f]/95 px-2.5 py-1 text-[11px] font-semibold text-[#8ff3e4] shadow-[0_8px_22px_rgba(0,0,0,0.42)] backdrop-blur-md"
                >
                  {pausedReason}
                </motion.span>
              )}
            </AnimatePresence>

            {/* Compact standalone expand arrow */}
            <button
              type="button"
              onClick={() => {
                if (showHint) dismissHint();
                setIsExpanded(true);
              }}
              aria-label="Expand tour controls"
              aria-expanded={false}
              title="More controls"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#8ff3e4]/25 bg-[#031d1f]/90 text-[#8ff3e4]/85 shadow-[0_6px_18px_rgba(0,0,0,0.42)] backdrop-blur-md transition-[transform,background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:border-[#8ff3e4]/60 hover:bg-[#073a3d] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/80"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main circular auto-scroll button aligned right above WhatsApp */}
      <motion.button
        type="button"
        onClick={handleToggle}
        aria-label={tooltipText}
        aria-pressed={isScrolling}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        className={`group relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-[background-color,box-shadow] duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/90 ${
          isScrolling
            ? "bg-[#0fa3a8] text-white shadow-[0_10px_28px_rgba(15,163,168,0.5)]"
            : "bg-[#052a2c] text-[#8ff3e4] shadow-[0_10px_26px_rgba(0,0,0,0.48)] hover:bg-[#073a3d]"
        }`}
      >
        {/* Subtle hover tooltip when collapsed and onboarding hint isn't shown */}
        {!isExpanded && !pausedReason && !showHint && (
          <span className="pointer-events-none absolute right-[calc(100%+44px)] hidden -translate-x-1 whitespace-nowrap rounded-full border border-white/15 bg-[#021516]/94 px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-md transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100 sm:block">
            {tooltipText}
          </span>
        )}

        {/* Subtle breathing halo right after intro OR while actively scrolling */}
        {(isScrolling || showDiscoveryGlow) && (
          <span
            className={`motion-reduce:animate-none pointer-events-none absolute inset-0 z-0 animate-ping rounded-full ${
              isScrolling ? "bg-[#8ff3e4]/25" : "bg-[#8ff3e4]/15"
            }`}
          />
        )}

        {/* Flush outer SVG scroll progress ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full -rotate-90"
        >
          <circle
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke={
              isScrolling
                ? "rgba(255,255,255,0.22)"
                : "rgba(143,243,228,0.2)"
            }
            strokeWidth="2.5"
          />
          <motion.circle
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke={isScrolling ? "#ffffff" : "#8ff3e4"}
            strokeWidth="2.6"
            strokeLinecap="round"
            style={{ pathLength: smoothProgress }}
          />
        </svg>

        <span className="relative z-20 flex items-center justify-center">
          {isScrolling ? (
            <Pause className="h-[18px] w-[18px]" strokeWidth={2.4} />
          ) : atBottom ? (
            <RotateCcw
              className="h-[18px] w-[18px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-45"
              strokeWidth={2.4}
            />
          ) : (
            <ChevronsDown
              className="h-5 w-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0.5"
              strokeWidth={2.4}
            />
          )}
        </span>
      </motion.button>
    </motion.div>
  );
}
