import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { CalendarCheck, HelpCircle, Megaphone, Vote } from "lucide-react";
import { PollSection } from "./PollSection";
import { NoticeSection } from "./NoticeSection";
import { HelpDeskSection } from "./HelpDeskSection";
import { AmenitiesSection } from "./AmenitiesSection";
import { isStepScrollLockBypassed, useStepScrollLock } from "./useStepScrollLock";

const COMMUNITY_OPTIONS = [
  {
    id: "poll",
    label: "Poll",
    subtitle: "Admin sends a poll → Resident taps lock-screen notification → Votes in app",
    icon: Vote,
  },
  {
    id: "notice",
    label: "Notice",
    subtitle: "Admin broadcasts notice → Resident taps lock-screen alert → Acknowledges",
    icon: Megaphone,
  },
  {
    id: "helpdesk",
    label: "HelpDesk",
    subtitle: "Resident raises support ticket on mobile → Appears live on Admin computer",
    icon: HelpCircle,
  },
  {
    id: "amenities",
    label: "Amenities",
    subtitle: "Resident books amenity slot → Animated GPay UPI payment & confirmed pass",
    icon: CalendarCheck,
  },
];

// Sequential scroll steps across all 4 community demos (indices 0..23):
// Poll (0..5) -> Notice (1..5) -> HelpDesk (1..7) -> Amenities (1..6)
const SEQUENCE_STEPS = [
  { section: "poll", step: 0 },
  { section: "poll", step: 1 },
  { section: "poll", step: 2 },
  { section: "poll", step: 3 },
  { section: "poll", step: 4 },
  { section: "poll", step: 5 },
  { section: "notice", step: 1 },
  { section: "notice", step: 2 },
  { section: "notice", step: 3 },
  { section: "notice", step: 4 },
  { section: "notice", step: 5 },
  { section: "helpdesk", step: 1 },
  { section: "helpdesk", step: 2 },
  { section: "helpdesk", step: 3 },
  { section: "helpdesk", step: 4 },
  { section: "helpdesk", step: 5 },
  { section: "helpdesk", step: 6 },
  { section: "helpdesk", step: 7 },
  { section: "amenities", step: 1 },
  { section: "amenities", step: 2 },
  { section: "amenities", step: 3 },
  { section: "amenities", step: 4 },
  { section: "amenities", step: 5 },
  { section: "amenities", step: 6 },
];

const LAST_INDEX = SEQUENCE_STEPS.length - 1;

const SECTION_START_INDEX = {
  poll: 0,
  notice: 6,
  helpdesk: 11,
  amenities: 18,
};

function getIndexFromProgress(p) {
  const clamped = Math.max(0, Math.min(1, p));
  return Math.round(clamped * LAST_INDEX);
}

export default function Community({
  navUnlockTrigger = 0,
  customizationJumpTrigger = 0,
  smartGateResetTrigger = 0,
}) {
  const [seqIndex, setSeqIndex] = useState(0);
  const currentSeq = SEQUENCE_STEPS[seqIndex] || SEQUENCE_STEPS[0];
  const selectedCommunity = currentSeq.section;
  const activeStep = currentSeq.step;
  const activeMeta = COMMUNITY_OPTIONS.find((opt) => opt.id === selectedCommunity);

  const scrollTrackRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const lockedScrollYRef = useRef(null);
  const currentIndexRef = useRef(0);
  const safetyTimerRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef(null);

  useStepScrollLock(isAnimatingRef, lockedScrollYRef);

  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start 84px", "end end"],
  });

  const clearSafetyTimer = useCallback(() => {
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const clearProgrammaticScroll = useCallback(() => {
    isProgrammaticScrollRef.current = false;
    if (programmaticScrollTimerRef.current) {
      clearTimeout(programmaticScrollTimerRef.current);
      programmaticScrollTimerRef.current = null;
    }
  }, []);

  const handleStepComplete = useCallback(() => {
    clearSafetyTimer();
    lockedScrollYRef.current = null;
    isAnimatingRef.current = false;
  }, [clearSafetyTimer]);

  const requestIndex = useCallback(
    (targetIdx) => {
      if (isProgrammaticScrollRef.current || isStepScrollLockBypassed()) return;
      const current = currentIndexRef.current;
      if (isAnimatingRef.current) return;
      if (targetIdx === current) return;

      const nextIdx = current + Math.sign(targetIdx - current);
      currentIndexRef.current = nextIdx;

      if (nextIdx !== 0) {
        lockedScrollYRef.current = window.scrollY;
        isAnimatingRef.current = true;
        clearSafetyTimer();
        // Safety unlock in case a tab switch interrupts a step animation
        safetyTimerRef.current = setTimeout(() => {
          lockedScrollYRef.current = null;
          isAnimatingRef.current = false;
          safetyTimerRef.current = null;
        }, 5500);
      } else {
        handleStepComplete();
      }

      setSeqIndex(nextIdx);
    },
    [clearSafetyTimer, handleStepComplete]
  );

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (isStepScrollLockBypassed()) {
      clearSafetyTimer();
      lockedScrollYRef.current = null;
      isAnimatingRef.current = false;
      return;
    }
    const targetIdx = getIndexFromProgress(latest);
    requestIndex(targetIdx);
  });

  // Immediately release any Community step scroll lock on direct navbar navigation
  useEffect(() => {
    if (navUnlockTrigger <= 0) return;
    clearSafetyTimer();
    clearProgrammaticScroll();
    lockedScrollYRef.current = null;
    isAnimatingRef.current = false;
  }, [navUnlockTrigger, clearSafetyTimer, clearProgrammaticScroll]);

  // Complete Community state cleanly when jumping directly to Customization
  useEffect(() => {
    if (customizationJumpTrigger <= 0) return;
    clearSafetyTimer();
    clearProgrammaticScroll();
    lockedScrollYRef.current = null;
    isAnimatingRef.current = false;
    currentIndexRef.current = LAST_INDEX;
    setSeqIndex(LAST_INDEX);
  }, [customizationJumpTrigger, clearSafetyTimer, clearProgrammaticScroll]);

  // Reset Community state cleanly when jumping back to Smart Gate
  useEffect(() => {
    if (smartGateResetTrigger <= 0) return;
    clearSafetyTimer();
    clearProgrammaticScroll();
    lockedScrollYRef.current = null;
    isAnimatingRef.current = false;
    currentIndexRef.current = 0;
    setSeqIndex(0);
  }, [smartGateResetTrigger, clearSafetyTimer, clearProgrammaticScroll]);

  useEffect(() => {
    const initialIdx = getIndexFromProgress(scrollYProgress.get());
    currentIndexRef.current = initialIdx;
    isAnimatingRef.current = false;
    lockedScrollYRef.current = null;
    setSeqIndex(initialIdx);
    return () => {
      clearSafetyTimer();
      clearProgrammaticScroll();
    };
  }, [scrollYProgress, clearSafetyTimer, clearProgrammaticScroll]);

  // Manual click on any radio tab pill jumps directly to that section & syncs scroll position
  const handleSelectCommunity = useCallback(
    (sectionId) => {
      const targetIdx = SECTION_START_INDEX[sectionId] ?? 0;
      clearSafetyTimer();
      clearProgrammaticScroll();
      lockedScrollYRef.current = null;
      isAnimatingRef.current = false;
      currentIndexRef.current = targetIdx;
      setSeqIndex(targetIdx);

      const track = scrollTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const trackTopDoc = window.scrollY + rect.top;
      const startY = trackTopDoc - 84;
      const endY = trackTopDoc + track.offsetHeight - window.innerHeight;
      const scrollable = Math.max(0, endY - startY);
      const progress = LAST_INDEX > 0 ? targetIdx / LAST_INDEX : 0;
      const destY = Math.max(0, startY + scrollable * progress);

      if (Math.abs(window.scrollY - destY) < 4) return;

      isProgrammaticScrollRef.current = true;
      const onScrollEnd = () => {
        window.removeEventListener("scrollend", onScrollEnd);
        clearProgrammaticScroll();
      };
      window.addEventListener("scrollend", onScrollEnd, { once: true });
      programmaticScrollTimerRef.current = setTimeout(() => {
        window.removeEventListener("scrollend", onScrollEnd);
        clearProgrammaticScroll();
      }, 1500);

      window.scrollTo({ top: destY, behavior: "smooth" });
    },
    [clearSafetyTimer, clearProgrammaticScroll]
  );

  return (
    <section
      id="community"
      className="relative scroll-mt-0 overflow-x-clip bg-[#021516] px-3 pt-20 pb-8 text-white sm:px-6 sm:pt-24 sm:pb-10 lg:px-10 lg:pt-24 lg:pb-10 xl:px-14"
    >
      {/* Top gradient hairline divider */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8ff3e4]/35 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle architectural dot grid fading out toward edges */}
      <div
        className="bg-dot-grid pointer-events-none absolute inset-0 opacity-40"
        style={{
          maskImage:
            "radial-gradient(70% 55% at 50% 15%, black 0%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(70% 55% at 50% 15%, black 0%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      {/* Subtle Ambient Teal Glow */}
      <div
        className="animate-ambient-breathe pointer-events-none absolute top-0 left-1/2 h-[460px] w-[min(94vw,1000px)] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(15,163,168,0.5) 0%, rgba(143,243,228,0.12) 38%, rgba(2,21,22,0) 72%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/25 bg-[#052a2c]/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#8ff3e4] uppercase shadow-[0_0_20px_rgba(15,163,168,0.18)] backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8ff3e4] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0fa3a8]" />
            </span>
            Community Experience
          </div>

          <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Everything your society needs,{" "}
            <span className="animate-gradient-text bg-gradient-to-r from-[#8ff3e4] via-[#b8faf0] to-[#0fa3a8] bg-clip-text text-transparent">
              connected live
            </span>
            .
          </h2>

          <div className="mt-3 flex min-h-[24px] items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.p
                key={selectedCommunity}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="text-sm leading-relaxed text-white/75 sm:text-base"
              >
                {activeMeta?.subtitle}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Unified Scroll Track: Poll -> Notice -> HelpDesk -> Amenities */}
        <div ref={scrollTrackRef} className="relative mt-4 min-h-[760vh] sm:mt-6">
          <div className="sticky top-[78px] py-2 sm:py-3 lg:top-[84px] lg:flex lg:min-h-[calc(100dvh-126px)] lg:flex-col lg:justify-center lg:py-2">
            {/* 4 Radio Buttons with spring-animated shared-element active pill */}
            <fieldset className="mb-2.5 flex flex-wrap items-center justify-center gap-2 sm:mb-3 sm:gap-2.5 lg:mb-4">
              <legend className="sr-only">Select Community Feature</legend>
              {COMMUNITY_OPTIONS.map((option) => {
                const Icon = option.icon;
                const checked = selectedCommunity === option.id;
                return (
                  <label
                    key={option.id}
                    className={`relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-full border px-3.5 py-1.5 text-xs font-bold transition-[color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] sm:gap-2 sm:px-5 sm:py-2 sm:text-sm ${
                      checked
                        ? "border-[#8ff3e4]/80 text-white shadow-[0_10px_28px_rgba(15,163,168,0.38)]"
                        : "border-white/15 bg-[#052326]/85 text-[#8ff3e4]/85 hover:border-[#8ff3e4]/45 hover:bg-[#073135]"
                    }`}
                  >
                    {checked && (
                      <motion.span
                        layoutId="community-active-pill"
                        transition={{ type: "spring", stiffness: 320, damping: 30, mass: 0.7 }}
                        className="pointer-events-none absolute inset-0 rounded-full bg-[#0fa3a8] will-change-transform"
                      />
                    )}
                    <input
                      type="radio"
                      name="communitySection"
                      value={option.id}
                      checked={checked}
                      onChange={() => handleSelectCommunity(option.id)}
                      className="relative z-10 h-3.5 w-3.5 cursor-pointer accent-[#8ff3e4]"
                    />
                    <Icon className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">{option.label}</span>
                  </label>
                );
              })}
            </fieldset>

            {/* Subtle step progress bar with glowing tip & step readout */}
            <div
              aria-hidden="true"
              className="mx-auto mb-3 flex items-center justify-center gap-2.5 sm:mb-4"
            >
              <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10 sm:w-52">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#0fa3a8] via-[#5ce1d6] to-[#8ff3e4] shadow-[0_0_12px_rgba(143,243,228,0.55)] will-change-transform"
                  animate={{
                    scaleX: Math.max(0.04, (seqIndex + 1) / SEQUENCE_STEPS.length),
                  }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <motion.span
                key={seqIndex}
                initial={{ scale: 0.88, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-full border border-white/10 bg-[#052326]/90 px-2 py-0.5 font-mono text-[10px] font-bold text-[#8ff3e4]/85 tabular-nums"
              >
                {seqIndex + 1}/{SEQUENCE_STEPS.length}
              </motion.span>
            </div>

            {/* Dynamic Result Based on Scroll / Selected Radio Button */}
            <div className="w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCommunity}
                  initial={{ opacity: 0, y: 14, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.99 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  className="will-change-[transform,opacity]"
                >
                  {selectedCommunity === "poll" && (
                    <PollSection
                      onSelectCommunity={handleSelectCommunity}
                      controlledStep={activeStep}
                      onStepComplete={handleStepComplete}
                    />
                  )}
                  {selectedCommunity === "notice" && (
                    <NoticeSection
                      onSelectCommunity={handleSelectCommunity}
                      controlledStep={activeStep}
                      onStepComplete={handleStepComplete}
                    />
                  )}
                  {selectedCommunity === "helpdesk" && (
                    <HelpDeskSection
                      onSelectCommunity={handleSelectCommunity}
                      controlledStep={activeStep}
                      onStepComplete={handleStepComplete}
                    />
                  )}
                  {selectedCommunity === "amenities" && (
                    <AmenitiesSection
                      onSelectCommunity={handleSelectCommunity}
                      controlledStep={activeStep}
                      onStepComplete={handleStepComplete}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
