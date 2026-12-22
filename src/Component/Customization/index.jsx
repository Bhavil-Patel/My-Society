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
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex h-12 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2.5">
          <div className="h-5 w-5 shrink-0 rounded-lg bg-white/10" />
          <div className="h-2 w-full rounded-full bg-white/10" />
        </div>
        <div className="flex h-12 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2.5">
          <div className="h-5 w-5 shrink-0 rounded-lg bg-white/10" />
          <div className="h-2 w-full rounded-full bg-white/10" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex h-12 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2.5">
          <div className="h-5 w-5 shrink-0 rounded-lg bg-white/10" />
          <div className="h-2 w-4/5 rounded-full bg-white/10" />
        </div>
        <div className="flex h-12 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.05] px-2.5">
          <div className="h-5 w-5 shrink-0 rounded-lg bg-white/10" />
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
      <div className="mb-3 flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            highlight
              ? "border-[#8ff3e4]/50 bg-[#0fa3a8]/20 text-[#8ff3e4]"
              : "border-white/12 bg-white/[0.04] text-white/60"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          {title}
        </span>
        {badge}
      </div>

      {/* Phone shell */}
      <motion.div
        animate={{
          borderColor: highlight
            ? "rgba(143, 243, 228, 0.55)"
            : "rgba(255, 255, 255, 0.14)",
          boxShadow: highlight
            ? "0 24px 60px -12px rgba(15, 163, 168, 0.38)"
            : "0 18px 40px -16px rgba(0, 0, 0, 0.55)",
        }}
        transition={{ duration: 0.4 }}
        className="relative w-full rounded-[34px] border-2 bg-[#041d20] p-2.5"
      >
        {/* Inner screen */}
        <div className="relative overflow-hidden rounded-[26px] border border-white/[0.06] bg-gradient-to-b from-[#06292d] to-[#021618] px-4 pt-3 pb-5">
          {/* Notch / status bar */}
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-white/40">9:41</span>
            <div className="h-1.5 w-14 rounded-full bg-white/15" />
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
            </div>
          </div>

          {/* App header */}
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-white/40 uppercase">
                My Society App
              </p>
              <p className="text-sm font-extrabold text-white">{title}</p>
            </div>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                highlight
                  ? "border-[#8ff3e4]/35 bg-[#0fa3a8]/20 text-[#8ff3e4]"
                  : "border-white/10 bg-white/[0.05] text-white/45"
              }`}
            >
              <Building2 className="h-4 w-4" />
            </div>
          </div>

          {/* Screen body */}
          <div className="min-h-[212px]">{children}</div>
        </div>
      </motion.div>

      {/* Caption under phone */}
      <div className="mt-3 min-h-[24px] text-center">{footer}</div>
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
      className="relative scroll-mt-0 overflow-x-clip bg-[#021516] px-4 pt-20 pb-24 text-white sm:px-6 sm:pt-24 sm:pb-28 lg:px-10 lg:pt-28 lg:pb-32"
    >
      {/* Top divider */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8ff3e4]/25 to-transparent"
        aria-hidden="true"
      />

      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute top-28 left-1/2 h-[460px] w-[min(94vw,900px)] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(15,163,168,0.5) 0%, rgba(2,21,22,0) 72%)",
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
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/25 bg-[#052a2c]/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#8ff3e4] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Customization
          </div>

          <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Your rules. <span className="text-[#8ff3e4]">Only in your app.</span>
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
            Need a new feature for your society’s own rules? We build and add it
            on demand — exclusively for your society.
          </p>
        </motion.div>

        {/* Simple 3-Step Switcher */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {STORY_STEPS.map((s) => {
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStep(s.id)}
                className={`relative cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition-all duration-300 sm:text-sm ${
                  active
                    ? "border-[#8ff3e4] bg-[#0fa3a8] text-white shadow-[0_8px_24px_rgba(15,163,168,0.38)]"
                    : "border-white/15 bg-[#052326]/80 text-white/70 hover:border-[#8ff3e4]/40 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Live Step Caption */}
        <div className="mx-auto mt-5 min-h-[54px] max-w-xl text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <p className="text-base font-bold text-white sm:text-lg">
                {activeStep.headline}
              </p>
              <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
                {activeStep.subtext}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Side-by-Side Phone Comparison */}
        <div className="relative mt-8 grid grid-cols-1 place-items-center gap-10 md:mt-10 md:grid-cols-2 md:gap-8">
          {/* Request Bubble Floating Above Left Phone (Step 1) */}
          <div className="relative flex w-full flex-col items-center">
            <div className="mb-2 flex min-h-[52px] items-end justify-center">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="request-bubble"
                    initial={{ opacity: 0, y: 12, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    className="flex items-center gap-2 rounded-2xl border border-[#8ff3e4]/50 bg-[#073338] px-4 py-2 text-xs font-bold text-white shadow-[0_12px_32px_rgba(15,163,168,0.35)]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#8ff3e4]" />
                    <span>“We need our own rule here”</span>
                    <motion.span
                      animate={{ y: [0, 3, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="text-[#8ff3e4]"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#8ff3e4]/60 bg-[#0fa3a8]/25 px-3.5 py-1.5 text-xs font-bold text-[#8ff3e4]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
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
                <span
                  className={`text-xs font-semibold transition-colors ${
                    step === 2 ? "text-[#8ff3e4]" : "text-white/55"
                  }`}
                >
                  {step === 0 && "Starts with the standard app"}
                  {step === 1 && "Sending your custom requirement..."}
                  {step === 2 && "New feature is live only here"}
                </span>
              }
            >
              <BaseAppSkeleton />

              {/* Animated Custom Feature Slot */}
              <div className="mt-3.5">
                <AnimatePresence mode="wait">
                  {step === 0 && (
                    <motion.div
                      key="slot-empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex h-[84px] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] text-xs font-medium text-white/35"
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
                      className="flex h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#8ff3e4]/65 bg-[#0fa3a8]/12 text-center"
                    >
                      <motion.div
                        animate={{ scale: [1, 1.18, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8ff3e4]/20 text-[#8ff3e4]"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.8} />
                      </motion.div>
                      <span className="text-xs font-bold text-[#8ff3e4]">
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
                      className="relative overflow-hidden rounded-2xl border border-[#8ff3e4]/70 bg-gradient-to-br from-[#0fa3a8]/40 to-[#06363a] p-3.5 shadow-[0_12px_30px_rgba(15,163,168,0.35)]"
                    >
                      {/* One-time shine sweep */}
                      <motion.div
                        initial={{ x: "-120%" }}
                        animate={{ x: "220%" }}
                        transition={{ duration: 0.9, ease: "easeInOut" }}
                        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      />
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#8ff3e4] uppercase">
                          <Sparkles className="h-3.5 w-3.5" />
                          Custom Feature
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-[#8ff3e4]" />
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
            <div className="mb-2 flex min-h-[52px] items-end justify-center">
              <AnimatePresence>
                {step === 2 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/65"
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

                <div className="mt-3.5 flex h-[84px] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 text-center text-xs font-medium text-white/40">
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
          transition={{ duration: 0.5 }}
          className="mt-12 flex flex-col items-center justify-center gap-3 text-center sm:flex-row sm:gap-5"
        >
          <p className="text-sm font-medium text-white/75">
            Want a custom feature for your society?
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full bg-[#8ff3e4] px-6 py-3 text-sm font-bold text-[#03282b] shadow-[0_8px_28px_rgba(143,243,228,0.32)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#a6f7ec] hover:shadow-[0_12px_32px_rgba(143,243,228,0.48)] active:translate-y-0 active:scale-95"
          >
            <span>Tell Us Your Rule</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
