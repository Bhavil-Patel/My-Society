import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { MobilePhoneFrame } from "./DeviceFrames";

const AMENITIES = [
  {
    id: "clubhouse",
    name: "Clubhouse Party Hall",
    price: 1500,
    capacity: "Up to 60 guests",
    slot: "06:00 PM - 10:00 PM",
    accent: "from-teal-500 to-emerald-600",
  },
  {
    id: "badminton",
    name: "Badminton Court",
    price: 300,
    capacity: "4 players",
    slot: "07:00 AM - 08:00 AM",
    accent: "from-cyan-500 to-teal-600",
  },
  {
    id: "pool",
    name: "Swimming Pool",
    price: 200,
    capacity: "Resident Pass",
    slot: "05:00 PM - 06:30 PM",
    accent: "from-sky-500 to-blue-600",
  },
  {
    id: "rooftop",
    name: "Rooftop Lounge",
    price: 800,
    capacity: "Up to 25 guests",
    slot: "07:30 PM - 10:30 PM",
    accent: "from-emerald-500 to-teal-700",
  },
];

const STEPS_META = [
  { id: "browse", label: "Choose Amenity & Slot" },
  { id: "gpay-sheet", label: "Open GPay UPI Sheet" },
  { id: "gpay-processing", label: "Verify & Pay via GPay" },
  { id: "confirmed", label: "Booking Pass Confirmed" },
];

function GPayLogo({ className = "h-5" }) {
  return (
    <span className={`inline-flex items-center font-sans font-bold tracking-tight ${className}`}>
      <span className="text-[#4285F4]">G</span>
      <span className="ml-0.5 text-slate-800">Pay</span>
    </span>
  );
}

export function AmenitiesSection() {
  const [selectedAmenity, setSelectedAmenity] = useState(null);
  const [selectedDate, setSelectedDate] = useState("Sun, 20 Dec");
  // stage: "browse" | "gpay-sheet" | "gpay-processing" | "gpay-success" | "confirmed"
  const [stage, setStage] = useState("browse");
  const [autoPlaying, setAutoPlaying] = useState(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const startPaymentSequence = () => {
    clearTimers();
    setStage("gpay-processing");
    const t1 = setTimeout(() => setStage("gpay-success"), 1500);
    const t2 = setTimeout(() => {
      setStage("confirmed");
      setAutoPlaying(false);
    }, 3400);
    timersRef.current.push(t1, t2);
  };

  const handlePlayFullDemo = () => {
    if (!selectedAmenity) setSelectedAmenity(AMENITIES[0]);
    clearTimers();
    setAutoPlaying(true);
    setStage("browse");
    const t0 = setTimeout(() => setStage("gpay-sheet"), 700);
    const t1 = setTimeout(() => setStage("gpay-processing"), 1900);
    const t2 = setTimeout(() => setStage("gpay-success"), 3300);
    const t3 = setTimeout(() => {
      setStage("confirmed");
      setAutoPlaying(false);
    }, 5200);
    timersRef.current.push(t0, t1, t2, t3);
  };

  const handleReset = () => {
    clearTimers();
    setAutoPlaying(false);
    setStage("browse");
  };

  const activeStepIndex =
    stage === "browse"
      ? 0
      : stage === "gpay-sheet"
        ? 1
        : stage === "gpay-processing" || stage === "gpay-success"
          ? 2
          : 3;

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
      {/* LEFT: Amenity Selection + Animation Controls */}
      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-2xl border border-[#8ff3e4]/20 bg-[#052326]/90 p-5 shadow-[0_24px_60px_rgba(0,12,15,0.55)] backdrop-blur-md sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-base font-bold text-white sm:text-lg">
                Book Society Amenities with GPay
              </h3>
              <p className="mt-0.5 text-xs text-[#8ff3e4]/75">
                Pick an amenity and watch the complete animated Google Pay booking flow
              </p>
            </div>

            <div className="flex items-center gap-2">
              {stage !== "browse" && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/85 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={handlePlayFullDemo}
                disabled={autoPlaying}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0fa3a8] to-[#0d9488] px-4 py-2 text-xs font-bold text-white shadow-[0_10px_25px_rgba(15,163,168,0.35)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {autoPlaying ? "Playing GPay Flow..." : "Play Full GPay Animation"}
              </button>
            </div>
          </div>

          {/* Amenity Cards */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AMENITIES.map((item) => {
              const active = selectedAmenity?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedAmenity(item);
                    if (stage === "confirmed") setStage("browse");
                  }}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? "border-[#8ff3e4] bg-[#0b393d] shadow-[0_0_0_1px_rgba(143,243,228,0.35)]"
                      : "border-white/10 bg-[#021516]/70 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold text-white">{item.name}</div>
                    <span className="rounded-lg bg-[#0fa3a8]/20 px-2 py-0.5 text-xs font-extrabold text-[#8ff3e4]">
                      ₹{item.price}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-white/70">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-[#0fa3a8]" />
                      {item.capacity}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#0fa3a8]" />
                      {item.slot}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Step Progress */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STEPS_META.map((step, idx) => {
              const done = idx < activeStepIndex || stage === "confirmed";
              const current = idx === activeStepIndex && stage !== "confirmed";
              return (
                <div
                  key={step.id}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    done
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : current
                        ? "border-[#8ff3e4]/50 bg-[#0fa3a8]/20 text-[#8ff3e4]"
                        : "border-white/10 bg-white/5 text-white/50"
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider">
                    Step {idx + 1}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold leading-tight">
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT: Mobile Phone with Full GPay Booking Animation */}
      <div className="flex flex-col items-center lg:col-span-5">
        <MobilePhoneFrame darkStatusBar={stage === "gpay-success"}>
          <div className="relative flex flex-1 flex-col overflow-hidden bg-[#eef9f7] text-left text-slate-900">
            {/* Base Booking Screen (visible in browse & behind gpay-sheet) */}
            {(stage === "browse" || stage === "gpay-sheet" || stage === "gpay-processing") && (
              !selectedAmenity ? (
                <div className="flex flex-1 flex-col px-3.5 pt-2 pb-3.5">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Book Amenity</span>
                    </div>
                    <span className="rounded-full bg-[#0d9488]/15 px-2 py-0.5 text-[9px] font-bold text-[#0b4a4d]">
                      A-101
                    </span>
                  </div>
                  <div className="mt-6 rounded-xl border border-dashed border-slate-300/90 bg-white/60 px-4 py-10 text-center">
                    <p className="text-[11px] font-bold text-slate-900">
                      No amenity selected
                    </p>
                    <p className="mt-1 text-[9.5px] text-slate-500">
                      Pick an amenity on the left to preview booking &amp; GPay payment.
                    </p>
                  </div>
                </div>
              ) : (
              <div className="flex flex-1 flex-col px-3.5 pt-2 pb-3.5">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Book Amenity</span>
                  </div>
                  <span className="rounded-full bg-[#0d9488]/15 px-2 py-0.5 text-[9px] font-bold text-[#0b4a4d]">
                    A-101
                  </span>
                </div>

                {/* Selected Amenity Hero Card */}
                <div
                  className={`mt-3 rounded-2xl bg-gradient-to-br ${selectedAmenity.accent} p-3.5 text-white shadow-md`}
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold text-white/85">
                    <span>My Society Club</span>
                    <span>{selectedAmenity.capacity}</span>
                  </div>
                  <div className="mt-1 text-base font-extrabold">{selectedAmenity.name}</div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-sm">
                    <Clock className="h-3 w-3" />
                    {selectedAmenity.slot}
                  </div>
                </div>

                {/* Date Picker */}
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold text-slate-600">
                    <Calendar className="h-3 w-3 text-[#0d9488]" />
                    Select Date
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Sat, 19 Dec", "Sun, 20 Dec", "Mon, 21 Dec"].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        className={`rounded-lg border py-1.5 text-[9.5px] font-bold transition ${
                          selectedDate === d
                            ? "border-[#0d9488] bg-[#0d9488] text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fare Breakdown */}
                <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-600">
                    <span>Booking Charge</span>
                    <span className="font-semibold text-slate-900">₹{selectedAmenity.price}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10.5px] text-slate-600">
                    <span>Convenience Fee</span>
                    <span className="font-semibold text-emerald-600">FREE</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs font-extrabold text-slate-900">
                    <span>Total Payable</span>
                    <span>₹{selectedAmenity.price}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStage("gpay-sheet")}
                  className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b7e73] active:scale-95"
                >
                  <span>Book &amp; Pay ₹{selectedAmenity.price}</span>
                </button>
              </div>
              )
            )}

            {/* GPay Bottom Sheet Overlay */}
            <AnimatePresence>
              {(stage === "gpay-sheet" || stage === "gpay-processing") && (
                <motion.div
                  key="gpay-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col justify-end bg-black/50 backdrop-blur-[1px]"
                >
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    className="rounded-t-3xl bg-white p-4 shadow-[0_-12px_40px_rgba(0,0,0,0.25)]"
                  >
                    <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
                    <div className="flex items-center justify-between">
                      <GPayLogo className="text-base" />
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-[#1a73e8]">
                        UPI Secure
                      </span>
                    </div>

                    <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-bold text-slate-900">
                            My Society Amenities
                          </div>
                          <div className="text-[9.5px] text-slate-500">mysociety@okaxis</div>
                        </div>
                        <div className="text-base font-extrabold text-slate-900">
                          ₹{selectedAmenity.price}
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[9.5px] text-slate-600">
                        <span>HDFC Bank •••• 4821</span>
                        <span className="font-mono text-slate-500">bhavil@okicici</span>
                      </div>
                    </div>

                    {stage === "gpay-processing" ? (
                      <div className="mt-4 flex flex-col items-center py-3">
                        <div className="relative h-10 w-10">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                            className="h-10 w-10 rounded-full border-[3px] border-t-[#4285F4] border-r-[#34A853] border-b-[#FBBC05] border-l-[#EA4335]"
                          />
                        </div>
                        <div className="mt-2.5 text-xs font-bold text-slate-800">
                          Processing GPay UPI Payment...
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Verifying with HDFC Bank
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2">
                        <button
                          type="button"
                          onClick={startPaymentSequence}
                          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#1557b0] active:scale-95"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Pay ₹{selectedAmenity.price}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStage("browse")}
                          className="w-full py-1 text-center text-[10.5px] font-semibold text-slate-500 hover:text-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* GPay Full-Screen Blue Checkmark Success Animation */}
            <AnimatePresence>
              {stage === "gpay-success" && (
                <motion.div
                  key="gpay-success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#1a73e8] px-5 text-center text-white"
                >
                  <div className="relative flex items-center justify-center">
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0.7 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 1.1, repeat: Infinity }}
                      className="absolute h-20 w-20 rounded-full bg-white/30"
                    />
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 260, damping: 18 }}
                      className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#1a73e8] shadow-xl"
                    >
                      <Check className="h-10 w-10 stroke-[3]" />
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                    className="mt-5"
                  >
                    <div className="text-2xl font-extrabold">₹{selectedAmenity.price} Paid</div>
                    <div className="mt-1 text-xs font-medium text-blue-100">
                      To My Society Amenities
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 font-mono text-[10px] text-white/95">
                      UPI Ref: 4092817364
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Confirmed Amenity Pass */}
            <AnimatePresence>
              {stage === "confirmed" && (
                <motion.div
                  key="confirmed-pass"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-1 flex-col bg-[#eef9f7] px-3.5 pt-2 pb-3.5"
                >
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <span className="text-xs font-bold text-slate-900">Booking Confirmed</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Paid via GPay
                    </span>
                  </div>

                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-white p-3.5 text-center shadow-sm">
                    <div className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[9.5px] font-bold text-[#0b4a4d]">
                      <Sparkles className="h-3 w-3 text-[#0d9488]" />
                      Amenity Entry Pass
                    </div>
                    <div className="mt-2 text-sm font-extrabold text-slate-900">
                      {selectedAmenity.name}
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-medium text-slate-500">
                      {selectedDate} • {selectedAmenity.slot}
                    </div>

                    <div className="mx-auto my-3 flex h-24 w-24 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                      <QrCode className="h-16 w-16 text-slate-800" />
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[10px]">
                      <span className="text-slate-500">Flat A-101</span>
                      <span className="font-mono font-bold text-slate-800">#AMN-8421</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Book Another Amenity
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MobilePhoneFrame>
      </div>
    </div>
  );
}
