import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  CheckCircle2,
  Lock,
  MessageCircle,
  Plus,
  Sparkles,
} from "lucide-react";
import { buildWhatsAppUrl } from "../Utils";

const STORY_STEPS = [
  {
    id: 0,
    label: "1. Same app",
    headline: "Every society starts with the same app.",
    subtext: "Clean, ready-to-use basics for every building.",
  },
  {
    id: 1,
    label: "2. Your request",
    headline: "Your society asks for something different.",
    subtext: "Have your own rule? Tell us what you need added.",
  },
  {
    id: 2,
    label: "3. Only for you",
    headline: "We add it only to your society’s app.",
    subtext: "Your residents get it right away. Other societies stay untouched.",
  },
];

function BaseAppSkeleton() {
  return (
    <div className="space-y-2 sm:space-y-2.5">
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        <div className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2 sm:h-12 sm:px-2.5">
          <div className="h-4 w-4 shrink-0 rounded-lg bg-white/10 sm:h-5 sm:w-5" />
          <div className="h-2 w-full rounded-full bg-white/10" />
        </div>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2 sm:h-12 sm:px-2.5">
          <div className="h-4 w-4 shrink-0 rounded-lg bg-white/10 sm:h-5 sm:w-5" />
          <div className="h-2 w-full rounded-full bg-white/10" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        <div className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2 sm:h-12 sm:px-2.5">
          <div className="h-4 w-4 shrink-0 rounded-lg bg-white/10 sm:h-5 sm:w-5" />
          <div className="h-2 w-4/5 rounded-full bg-white/10" />
        </div>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2 sm:h-12 sm:px-2.5">
          <div className="h-4 w-4 shrink-0 rounded-lg bg-white/10 sm:h-5 sm:w-5" />
          <div className="h-2 w-4/5 rounded-full bg-white/10" />
        </div>
      </div>
    </div>
  );
}

function PhoneFrame({ title, badge, highlight, children, footer }) {
  return (
    <div className="flex w-full max-w-[300px] flex-col items-center">
      {/* Label above phone */}
      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2 sm:mb-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold sm:text-xs ${highlight
            ? "border-[#8ff3e4]/50 bg-[#0fa3a8]/20 text-[#8ff3e4]"
            : "border-white/12 bg-white/[0.04] text-white/60"
            }`}
        >
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          {title}
        </span>
        {badge}
      </div>

      {/* Phone shell */}
      <motion.div
        whileHover={{ y: -4 }}
        animate={{
          borderColor: highlight
            ? "rgba(143, 243, 228, 0.55)"
            : "rgba(255, 255, 255, 0.14)",
          boxShadow: highlight
            ? "0 24px 60px -12px rgba(15, 163, 168, 0.42), 0 0 28px rgba(143, 243, 228, 0.12)"
            : "0 18px 40px -16px rgba(0, 0, 0, 0.55)",
        }}
        transition={{ duration: 0.4 }}
        className="relative w-full rounded-[28px] border-2 bg-[#041d20] p-2 sm:rounded-[34px] sm:p-2.5"
      >
        {/* Inner screen */}
        <div className="relative overflow-hidden rounded-[22px] border border-white/[0.06] bg-gradient-to-b from-[#06292d] to-[#021618] px-3 pt-2.5 pb-4 sm:rounded-[26px] sm:px-4 sm:pt-3 sm:pb-5">
          {/* Notch / status bar */}
          <div className="mb-3.5 flex items-center justify-between sm:mb-4">
            <span className="text-[10px] font-semibold text-white/40">9:41</span>
            <div className="h-1.5 w-12 rounded-full bg-white/15 sm:w-14" />
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
            </div>
          </div>

          {/* App header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 sm:mb-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-wider text-white/40 uppercase">
                My Society App
              </p>
              <p className="truncate text-sm font-extrabold text-white">{title}</p>
            </div>
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${highlight
                ? "border-[#8ff3e4]/35 bg-[#0fa3a8]/20 text-[#8ff3e4]"
                : "border-white/10 bg-white/[0.05] text-white/45"
                }`}
            >
              <Building2 className="h-4 w-4" />
            </div>
          </div>

          {/* Screen body */}
          <div className="min-h-[190px] sm:min-h-[212px]">{children}</div>
        </div>
      </motion.div>

      {/* Caption under phone */}
      <div className="mt-2.5 min-h-[20px] px-2 text-center sm:mt-3 sm:min-h-[24px]">{footer}</div>
    </div>
  );
}

export default function Customization() {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: false, amount: 0.25 });

  const [step, setStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const whatsappUrl = buildWhatsAppUrl();

  // Auto-advance the 3-step visual story when visible
  useEffect(() => {
    if (!isInView || !autoPlay) return;

    const durations = [2400, 2800, 3800];
    const timer = setTimeout(() => {
      setStep((prev) => (prev + 1) % 3);
    }, durations[step]);

    return () => clearTimeout(timer);
  }, [step, isInView, autoPlay]);

  const handleSelectStep = (id) => {
    setAutoPlay(false);
    setStep(id);
  };

  const activeStep = STORY_STEPS[step];

  return (
    <section
      id="customization"
      ref={sectionRef}
      className="relative scroll-mt-0 overflow-x-clip bg-[#021516] px-4 pt-16 pb-20 text-white sm:px-6 sm:pt-24 sm:pb-28 lg:px-10 lg:pt-28 lg:pb-32"
    >
      {/* Top divider */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8ff3e4]/35 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle architectural dot grid */}
      <div
        className="bg-dot-grid pointer-events-none absolute inset-0 opacity-35"
        style={{
          maskImage:
            "radial-gradient(65% 55% at 50% 42%, black 0%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(65% 55% at 50% 42%, black 0%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      {/* Ambient glow */}
      <div
        className="animate-ambient-breathe pointer-events-none absolute top-28 left-1/2 h-[480px] w-[min(94vw,920px)] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(15,163,168,0.48) 0%, rgba(143,243,228,0.1) 40%, rgba(2,21,22,0) 72%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/25 bg-[#052a2c]/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#8ff3e4] uppercase shadow-[0_0_20px_rgba(15,163,168,0.18)] backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Customization
          </div>

          <h2 className="mt-4 text-[1.75rem] leading-[1.12] font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Your rules.{" "}
            <span className="animate-gradient-text bg-gradient-to-r from-[#8ff3e4] via-[#b8faf0] to-[#0fa3a8] bg-clip-text text-transparent">
              Only in your app.
            </span>
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
            Need a new feature for your society’s own rules? We build and add it
            on demand — exclusively for your society.
          </p>
        </motion.div>

        {/* Simple 3-Step Switcher */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-1.5 sm:mt-8 sm:gap-2.5">
          {STORY_STEPS.map((s) => {
            const active = step === s.id;
            const durationsSec = [2.4, 2.8, 3.8];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStep(s.id)}
                className={`relative min-h-[36px] cursor-pointer overflow-hidden whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition-[color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] sm:min-h-[40px] sm:px-4 sm:py-2 sm:text-sm ${active
                  ? "border-[#8ff3e4]/80 text-white shadow-[0_8px_24px_rgba(15,163,168,0.38)]"
                  : "border-white/15 bg-[#052326]/80 text-white/70 hover:border-[#8ff3e4]/40 hover:text-white"
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="customization-step-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[#0fa3a8]"
                  />
                )}
                <span className="relative z-10">{s.label}</span>
                {active && autoPlay && isInView && (
                  <motion.span
                    key={`progress-${step}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: durationsSec[step], ease: "linear" }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] origin-left bg-[#8ff3e4]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Live Step Caption */}
        <div className="mx-auto mt-5 flex min-h-[72px] max-w-xl flex-col items-center justify-center px-1 text-center sm:min-h-[60px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <p className="text-[15px] leading-snug font-bold text-white sm:text-lg">
                {activeStep.headline}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/65 sm:text-sm">
                {activeStep.subtext}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Side-by-Side Phone Comparison */}
        <div className="relative mx-auto mt-6 grid max-w-4xl grid-cols-1 items-start justify-items-center gap-8 sm:mt-8 md:mt-10 md:grid-cols-2 md:gap-8 lg:gap-12">
          {/* Isolated-update bridge indicator (desktop only) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[54%] left-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 flex-col items-center md:flex"
          >
            <div className="h-14 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent" />
            <div className="relative flex items-center justify-center">
              <AnimatePresence>
                {step === 2 && (
                  <motion.span
                    key="lock-pulse"
                    initial={{ scale: 0.85, opacity: 0.7 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 rounded-full border border-[#8ff3e4]/70"
                  />
                )}
              </AnimatePresence>
              <motion.div
                animate={{
                  borderColor:
                    step === 2 ? "rgba(143, 243, 228, 0.65)" : "rgba(255, 255, 255, 0.16)",
                  scale: step === 2 ? 1.08 : 1,
                  backgroundColor:
                    step === 2 ? "rgba(11, 74, 77, 0.92)" : "rgba(4, 29, 32, 0.9)",
                }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border text-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
              >
                <Lock
                  className={`h-4 w-4 transition-colors duration-300 ${
                    step === 2 ? "text-[#8ff3e4]" : "text-white/40"
                  }`}
                />
              </motion.div>
            </div>
            <div className="h-14 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent" />
          </div>

          {/* Request Bubble Floating Above Left Phone (Step 1) */}
          <div className="relative flex w-full flex-col items-center">
            <div className="mb-2 flex min-h-[46px] w-full items-end justify-center sm:min-h-[52px]">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="request-bubble"
                    initial={{ opacity: 0, y: 12, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    className="flex max-w-full items-center gap-1.5 rounded-2xl border border-[#8ff3e4]/50 bg-[#073338] px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_12px_32px_rgba(15,163,168,0.35)] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#8ff3e4] sm:h-4 sm:w-4" />
                    <span className="truncate">“We need our own rule here”</span>
                    <motion.span
                      animate={{ y: [0, 3, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="shrink-0 text-[#8ff3e4]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </motion.span>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="added-bubble"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 340, damping: 20 }}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#8ff3e4]/60 bg-[#0fa3a8]/25 px-3 py-1.5 text-[11px] font-bold text-[#8ff3e4] sm:px-3.5 sm:text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Added exclusively for you</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <PhoneFrame
              title="Your Society"
              highlight={step >= 1}
              badge={
                step === 2 && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#8ff3e4] px-2.5 py-0.5 text-[10px] font-extrabold text-[#03282b] uppercase"
                  >
                    <Lock className="h-2.5 w-2.5" />
                    Private
                  </motion.span>
                )
              }
              footer={
                <span className={`text-xs font-semibold transition-colors ${step === 2 ? "text-[#8ff3e4]" : "text-white/55"}`}>
                  {step === 0 && "Starts with the standard app"}
                  {step === 1 && "Sending your custom requirement..."}
                  {step === 2 && "New feature is live only here"}
                </span>
              }
            >
              <BaseAppSkeleton />

              {/* Animated Custom Feature Slot */}
              <div className="mt-3 sm:mt-3.5">
                <AnimatePresence mode="wait">
                  {step === 0 && (
                    <motion.div
                      key="slot-empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex min-h-[80px] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-3 text-center text-[11px] font-medium text-white/35 sm:min-h-[84px] sm:text-xs"
                    >
                      Room for your custom feature
                    </motion.div>
                  )}

                  {step === 1 && (
                    <motion.div
                      key="slot-incoming"
                      initial={{ opacity: 0, y: -28, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 20,
                      }}
                      className="flex min-h-[80px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#8ff3e4]/65 bg-[#0fa3a8]/12 px-3 text-center sm:min-h-[84px]"
                    >
                      <motion.div
                        animate={{ scale: [1, 1.18, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8ff3e4]/20 text-[#8ff3e4]"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.8} />
                      </motion.div>
                      <span className="text-[11px] font-bold text-[#8ff3e4] sm:text-xs">
                        Building your new feature...
                      </span>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="slot-ready"
                      initial={{ opacity: 0, y: -36, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{
                        type: "spring",
                        stiffness: 320,
                        damping: 18,
                      }}
                      className="relative flex min-h-[80px] flex-col justify-center overflow-hidden rounded-2xl border border-[#8ff3e4]/70 bg-gradient-to-br from-[#0fa3a8]/40 to-[#06363a] p-3 shadow-[0_12px_30px_rgba(15,163,168,0.35)] sm:min-h-[84px] sm:p-3.5"
                    >
                      {/* One-time shine sweep */}
                      <motion.div
                        initial={{ x: "-120%" }}
                        animate={{ x: "220%" }}
                        transition={{ duration: 0.9, ease: "easeInOut" }}
                        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#8ff3e4] uppercase">
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          Custom Feature
                        </span>
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8ff3e4]" />
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-white">
                        Built for your society’s rule
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/70">
                        Visible only to your residents
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </PhoneFrame>
          </div>

          {/* Right Phone: Other Societies (Always Unchanged) */}
          <div className="flex w-full flex-col items-center">
            <div className={`flex items-end justify-center md:mb-2 md:min-h-[52px] ${step === 2 ? "mb-2 min-h-[36px]" : "mb-0 min-h-0"}`}>
              <AnimatePresence>
                {step === 2 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/65 sm:px-3.5 sm:text-xs"
                  >
                    No change here
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.div
              animate={{ opacity: step === 2 ? 0.68 : 0.92 }}
              transition={{ duration: 0.4 }}
              className="flex w-full justify-center"
            >
              <PhoneFrame
                title="Other Societies"
                highlight={false}
                footer={
                  <span className="text-xs font-medium text-white/50">
                    {step === 2
                      ? "Completely untouched"
                      : "Same standard app"}
                  </span>
                }
              >
                <BaseAppSkeleton />

                <div className="mt-3 flex min-h-[80px] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-3 text-center text-[11px] font-medium text-white/40 sm:mt-3.5 sm:min-h-[84px] sm:px-4 sm:text-xs">
                  {step === 2
                    ? "Your custom feature is not shown here"
                    : "Standard app stays the same"}
                </div>
              </PhoneFrame>
            </motion.div>
          </div>
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 flex flex-col items-center justify-center gap-3 text-center sm:mt-12 sm:flex-row sm:gap-5"
        >
          <p className="text-sm font-medium text-white/75">
            Want a custom feature for your society?
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#8ff3e4] px-5 py-2.5 text-sm font-bold text-[#03282b] shadow-[0_8px_28px_rgba(143,243,228,0.32)] transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#a6f7ec] hover:shadow-[0_12px_32px_rgba(143,243,228,0.48)] active:translate-y-0 active:scale-95 sm:px-6 sm:py-3"
          >
            <span>Tell Us Your Rule</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
          </a>
        </motion.div>

        {/* Minimal Footer */}
        <footer className="mt-14 border-t border-white/10 pt-6 pb-4 text-center text-xs text-white/50 sm:mt-16 sm:flex sm:items-center sm:justify-between sm:text-left">
          <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
            <span className="font-bold text-white/85">My Society</span>
            <span className="hidden sm:inline text-white/25">•</span>
            <span>Smart Gate Security &amp; Community Living</span>
          </div>
          <p className="mt-2 sm:mt-0">
            © {new Date().getFullYear()} My Society. Built for modern communities.
          </p>
        </footer>
      </div>
    </section>
  );
}
