import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Delete,
  History,
  Home,
  Lock,
  Megaphone,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Ticket,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { ComputerMonitorFrame, MobilePhoneFrame } from "./DeviceFrames";
import { addDays, formatShortDayDate, toIsoDate, useCurrentTime } from "../Utils";

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MOBILE_BG_STYLE = {
  background:
    "radial-gradient(circle at 22% 8%, #105546 0%, rgba(16,85,70,0) 48%), linear-gradient(180deg, #0b3c32 0%, #0d2124 44%, #0f1621 100%)",
};

const COMMUNITY_PILLS = [
  { id: "notice", label: "Notices" },
  { id: "poll", label: "Polls" },
  { id: "helpdesk", label: "Helpdesk" },
  { id: "amenities", label: "Amenities" },
];

const BOTTOM_NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "visitors", label: "Visitors", icon: History },
  { id: "passes", label: "Guest passes", icon: Ticket },
  { id: "community", label: "Community", icon: Megaphone, active: true },
  { id: "household", label: "Household", icon: UserPlus },
];

const MOBILE_STATUS_BADGE = {
  Confirmed: "bg-[#14433a] text-[#6ee2c5]",
  Pending: "bg-amber-500/20 text-amber-300",
  Cancelled: "bg-white/10 text-white/65",
};

const INITIAL_AMENITIES = [
  {
    id: "amenity-clubhouse",
    name: "Clubhouse",
    peoplePerSlot: 1,
    description: "Air-conditioned hall for gatherings and society events.",
    slots: [
      { start: "10:00", end: "14:00" },
      { start: "17:00", end: "22:00" },
    ],
    openDays: [...DAYS_OF_WEEK],
    feePerBooking: 500,
    refundableDeposit: 1000,
    chargePerPerson: false,
    maxPerFlatPerWeek: "1",
    bookUpToDays: 14,
    cancelUntilHours: 24,
    rules: "No loud music after 10:00 pm. Leave the hall clean.",
    needsApproval: false,
    openForBooking: true,
  },
  {
    id: "amenity-pool",
    name: "Swimming Pool",
    peoplePerSlot: 12,
    description: "Temperature-controlled pool with lifeguard on duty.",
    slots: [
      { start: "06:00", end: "07:00" },
      { start: "07:00", end: "08:00" },
      { start: "18:00", end: "19:00" },
    ],
    openDays: [...DAYS_OF_WEEK],
    feePerBooking: 150,
    refundableDeposit: 0,
    chargePerPerson: true,
    maxPerFlatPerWeek: "",
    bookUpToDays: 7,
    cancelUntilHours: 4,
    rules: "Proper swimwear and shower required before entry.",
    needsApproval: false,
    openForBooking: true,
  },
  {
    id: "amenity-gym",
    name: "Fitness Gym",
    peoplePerSlot: 8,
    description: "Cardio, strength machines and free weights.",
    slots: [
      { start: "06:00", end: "07:30" },
      { start: "19:00", end: "20:30" },
    ],
    openDays: [...DAYS_OF_WEEK],
    feePerBooking: 0,
    refundableDeposit: 0,
    chargePerPerson: false,
    maxPerFlatPerWeek: "",
    bookUpToDays: 7,
    cancelUntilHours: 2,
    rules: "Carry a towel and wipe equipment after use.",
    needsApproval: false,
    openForBooking: true,
  },
];

const DEMO_BOOKING_NOTE = "Family dinner gathering";
const DEMO_TXN_ID = "429183746520";
const TOTAL_STEPS = 6;

function TapPulse({ active, className = "" }) {
  if (!active) return null;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 overflow-visible ${className}`}
    >
      <motion.span
        initial={{ scale: 0.7, opacity: 0.9 }}
        animate={{ scale: 1.45, opacity: 0 }}
        transition={{ duration: 0.75, ease: "easeOut", repeat: 1 }}
        className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3de0c6] bg-[#3de0c6]/30"
      />
      <motion.span
        initial={{ scale: 1 }}
        animate={{ scale: [1, 0.78, 1] }}
        transition={{ duration: 0.55, ease: "easeInOut" }}
        className="absolute top-1/2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(61,224,198,0.9)] ring-2 ring-[#0b6e63]"
      />
    </span>
  );
}

function getSlotRange(slot) {
  return slot ? `${slot.start}–${slot.end}` : "06:00–07:00";
}

function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== "string") return null;
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function isDateOpenForAmenity(dateIso, openDays) {
  if (!openDays || openDays.length === 0) return false;
  if (openDays.length === 7) return true;
  const dt = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return true;
  const dayLabel = DAYS_OF_WEEK[(dt.getDay() + 6) % 7];
  return openDays.includes(dayLabel);
}

function isSlotPast(dateIso, slot, now) {
  const todayIso = toIsoDate(now);
  if (dateIso < todayIso) return true;
  if (dateIso > todayIso) return false;
  const startMinutes = parseTimeToMinutes(slot?.start);
  if (startMinutes === null) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= startMinutes;
}

function getSlotBookedCount(bookingsList, amenityId, dateIso, slotRange) {
  return bookingsList.reduce((sum, b) => {
    if (
      b.amenityId === amenityId &&
      b.dateIso === dateIso &&
      b.slot === slotRange &&
      b.status !== "Cancelled"
    ) {
      return sum + (Number(b.people) || 1);
    }
    return sum;
  }, 0);
}

function formatOpenDays(openDays) {
  if (!openDays || openDays.length === 0) return "Closed";
  if (openDays.length === 7) return "Every day";
  return openDays.join(", ");
}

function formatSlotsSummary(slots) {
  if (!slots || slots.length === 0) return "0 slots";
  const ranges = slots.map((s) => `${s.start}–${s.end}`).join(", ");
  return `${slots.length} slots (${ranges})`;
}

function formatBookingDate(isoOrLabel) {
  if (!isoOrLabel) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrLabel)) {
    const dt = new Date(`${isoOrLabel}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  return isoOrLabel;
}

function GPayLogo({ className = "h-5" }) {
  return (
    <span className={`inline-flex items-center font-sans font-bold tracking-tight ${className}`}>
      <span className="text-[#4285F4]">G</span>
      <span className="ml-0.5 text-slate-800">Pay</span>
    </span>
  );
}

export function AmenitiesSection({ onSelectCommunity }) {
  const now = useCurrentTime();
  const todayIso = toIsoDate(now);
  const tomorrowIso = useMemo(
    () => toIsoDate(addDays(new Date(`${todayIso}T00:00:00`), 1)),
    [todayIso]
  );
  const defaultStartDate = todayIso;
  const defaultEndDate = useMemo(
    () => toIsoDate(addDays(new Date(`${todayIso}T00:00:00`), 30)),
    [todayIso]
  );
  const mobileDateOptions = useMemo(
    () =>
      [0, 1, 2].map((offset) => {
        const dt = addDays(new Date(`${todayIso}T00:00:00`), offset);
        return { label: formatShortDayDate(dt), iso: toIsoDate(dt) };
      }),
    [todayIso]
  );

  // Pre-created amenities
  const [amenities] = useState(INITIAL_AMENITIES);
  const demoAmenity = amenities[0]; // Clubhouse

  // Computer Admin Panel State
  const [adminTab, setAdminTab] = useState("amenities"); // "bookings" | "amenities"
  const [bookings, setBookings] = useState([]);

  // Mobile Phone UI State
  const [mobileView, setMobileView] = useState("list"); // "list" | "detail"
  const [selectedAmenityId, setSelectedAmenityId] = useState(demoAmenity.id);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [selectedDateIso, setSelectedDateIso] = useState(tomorrowIso);
  const [peopleCount, setPeopleCount] = useState(1);
  const [bookingNote, setBookingNote] = useState("");
  // paymentStage: "idle" | "gpay-sheet" | "gpay-pin" | "gpay-processing" | "gpay-success"
  const [paymentStage, setPaymentStage] = useState("idle");
  const [upiPin, setUpiPin] = useState("");
  const [activeKey, setActiveKey] = useState(null);
  const [processingText, setProcessingText] = useState("Connecting securely to HDFC Bank...");
  const [stage, setStage] = useState("idle"); // "idle" | "paying" | "confirmed"

  // 6-step sequential scroll-driven animation state
  const scrollTrackRef = useRef(null);
  const mobileDetailRef = useRef(null);
  const stepTimersRef = useRef([]);
  const stepIntervalsRef = useRef([]);
  const isAnimatingRef = useRef(false);
  const currentStepRef = useRef(0);
  const pendingStepRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start start", "end end"],
  });

  const [amenityStep, setAmenityStep] = useState(0); // 0..6
  const [autoStep, setAutoStep] = useState("idle");

  const demoBookingObj = useMemo(() => {
    const slot = demoAmenity.slots[1]; // 17:00–22:00
    const slot24 = getSlotRange(slot);
    const tomorrowObj = mobileDateOptions[1] || mobileDateOptions[0];
    return {
      id: "AMN-4821",
      amenityId: demoAmenity.id,
      amenityName: demoAmenity.name,
      flat: "A-101",
      resident: "Bhavil Sagpariya",
      people: 1,
      shortDate: tomorrowObj.label,
      dateLabel: formatBookingDate(tomorrowObj.iso),
      dateIso: tomorrowObj.iso,
      slot: slot24,
      note: DEMO_BOOKING_NOTE,
      amount: demoAmenity.feePerBooking + demoAmenity.refundableDeposit,
      status: "Confirmed",
    };
  }, [demoAmenity, mobileDateOptions]);

  const selectedAmenity = useMemo(
    () => amenities.find((a) => a.id === selectedAmenityId) || demoAmenity,
    [amenities, selectedAmenityId, demoAmenity]
  );

  const selectedDateObj = useMemo(
    () =>
      mobileDateOptions.find((d) => d.iso === selectedDateIso) ||
      mobileDateOptions[0],
    [mobileDateOptions, selectedDateIso]
  );

  const selectedDateIsOpen = isDateOpenForAmenity(
    selectedDateObj.iso,
    selectedAmenity.openDays
  );

  const feeSubtotal = useMemo(() => {
    const fee = Number(selectedAmenity.feePerBooking) || 0;
    return selectedAmenity.chargePerPerson ? fee * peopleCount : fee;
  }, [selectedAmenity, peopleCount]);

  const depositAmount = Number(selectedAmenity.refundableDeposit) || 0;
  const payableAmount = feeSubtotal + depositAmount;

  const clearStepTimers = useCallback(() => {
    stepTimersRef.current.forEach((id) => clearTimeout(id));
    stepTimersRef.current = [];
    stepIntervalsRef.current.forEach((id) => clearInterval(id));
    stepIntervalsRef.current = [];
  }, []);

  const getStepFromProgress = (p) => {
    if (p < 0.06) return 0;
    if (p < 0.22) return 1; // 1st scroll: tap Clubhouse & open booking screen
    if (p < 0.40) return 2; // 2nd scroll: select date, slot, note & tap Book
    if (p < 0.56) return 3; // 3rd scroll: GPay sheet -> Proceed to pay
    if (p < 0.72) return 4; // 4th scroll: enter 4-digit UPI PIN & confirm
    if (p < 0.86) return 5; // 5th scroll: processing -> GPay blue checkmark receipt
    return 6;               // 6th scroll: booking confirmed on Mobile & Admin
  };

  const requestStep = useCallback((targetStep) => {
    const current = currentStepRef.current;
    if (isAnimatingRef.current) {
      pendingStepRef.current = targetStep;
      return;
    }
    if (targetStep === current) {
      pendingStepRef.current = null;
      return;
    }
    const nextStep = current + Math.sign(targetStep - current);
    pendingStepRef.current = targetStep === nextStep ? null : targetStep;
    currentStepRef.current = nextStep;
    setAmenityStep(nextStep);
  }, []);

  const finishCurrentStep = useCallback(() => {
    isAnimatingRef.current = false;
    const pending = pendingStepRef.current;
    const current = currentStepRef.current;
    if (pending !== null && pending !== current) {
      const nextStep = current + Math.sign(pending - current);
      pendingStepRef.current = pending === nextStep ? null : pending;
      currentStepRef.current = nextStep;
      setAmenityStep(nextStep);
    } else {
      pendingStepRef.current = null;
    }
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const targetStep = getStepFromProgress(Math.max(0, Math.min(1, latest)));
    requestStep(targetStep);
  });

  useEffect(() => {
    const initialStep = getStepFromProgress(
      Math.max(0, Math.min(1, scrollYProgress.get()))
    );
    currentStepRef.current = initialStep;
    pendingStepRef.current = null;
    isAnimatingRef.current = false;
    setAmenityStep(initialStep);
  }, [scrollYProgress]);

  useEffect(() => {
    clearStepTimers();

    const schedule = (fn, ms) => {
      const id = setTimeout(fn, ms);
      stepTimersRef.current.push(id);
      return id;
    };

    const typeFast = (text, setter, stepMs, onDone) => {
      let i = 0;
      const iv = setInterval(() => {
        i += 1;
        setter(text.slice(0, i));
        if (i >= text.length) {
          clearInterval(iv);
          stepIntervalsRef.current = stepIntervalsRef.current.filter((x) => x !== iv);
          if (onDone) onDone();
        }
      }, stepMs);
      stepIntervalsRef.current.push(iv);
    };

    const setupDemoSelection = () => {
      setSelectedAmenityId(demoAmenity.id);
      setSelectedDateIso(tomorrowIso);
      setSelectedSlotIdx(1); // 17:00–22:00
      setPeopleCount(1);
      setBookingNote(DEMO_BOOKING_NOTE);
    };

    if (amenityStep === 0) {
      isAnimatingRef.current = false;
      setAutoStep("idle");
      setAdminTab("amenities");
      setBookings([]);
      setMobileView("list");
      setSelectedAmenityId(demoAmenity.id);
      setSelectedDateIso(todayIso);
      setSelectedSlotIdx(0);
      setPeopleCount(1);
      setBookingNote("");
      setPaymentStage("idle");
      setUpiPin("");
      setActiveKey(null);
      setStage("idle");
      finishCurrentStep();
    } else if (amenityStep === 1) {
      // Step 1: tap Clubhouse card on mobile -> open booking detail
      isAnimatingRef.current = true;
      setAdminTab("amenities");
      setBookings([]);
      setPaymentStage("idle");
      setUpiPin("");
      setActiveKey(null);
      setBookingNote("");
      setSelectedDateIso(todayIso);
      setSelectedSlotIdx(0);
      setPeopleCount(1);
      setStage("idle");
      setMobileView("list");
      setAutoStep("tap-clubhouse");

      schedule(() => {
        setSelectedAmenityId(demoAmenity.id);
        setMobileView("detail");
        setAutoStep("detail-open");
        if (mobileDetailRef.current) mobileDetailRef.current.scrollTop = 0;
        schedule(() => finishCurrentStep(), 600);
      }, 700);
    } else if (amenityStep === 2) {
      // Step 2: select tomorrow date, evening slot, type note & tap Book
      isAnimatingRef.current = true;
      setAdminTab("amenities");
      setBookings([]);
      setPaymentStage("idle");
      setUpiPin("");
      setActiveKey(null);
      setStage("idle");
      setSelectedAmenityId(demoAmenity.id);
      setSelectedDateIso(todayIso);
      setSelectedSlotIdx(0);
      setPeopleCount(1);
      setBookingNote("");
      setMobileView("detail");
      if (mobileDetailRef.current) mobileDetailRef.current.scrollTop = 0;

      setAutoStep("pick-date");
      schedule(() => {
        setSelectedDateIso(tomorrowIso);
        schedule(() => {
          setAutoStep("pick-slot");
          setSelectedSlotIdx(1);
          schedule(() => {
            if (mobileDetailRef.current) {
              mobileDetailRef.current.scrollTo({
                top: mobileDetailRef.current.scrollHeight,
                behavior: "smooth",
              });
            }
            setAutoStep("typing-note");
            typeFast(DEMO_BOOKING_NOTE, setBookingNote, 32, () => {
              schedule(() => {
                setAutoStep("tap-book");
                schedule(() => finishCurrentStep(), 750);
              }, 240);
            });
          }, 550);
        }, 550);
      }, 450);
    } else if (amenityStep === 3) {
      // Step 3: GPay bottom sheet slides up -> tap Proceed to pay
      isAnimatingRef.current = true;
      setupDemoSelection();
      setAdminTab("amenities");
      setBookings([]);
      setMobileView("detail");
      setUpiPin("");
      setActiveKey(null);
      setStage("paying");
      setPaymentStage("gpay-sheet");
      setAutoStep("gpay-sheet-open");

      schedule(() => {
        setAutoStep("tap-proceed-pay");
        schedule(() => finishCurrentStep(), 800);
      }, 650);
    } else if (amenityStep === 4) {
      // Step 4: UPI PIN screen -> auto-type 4 digits & tap submit
      isAnimatingRef.current = true;
      setupDemoSelection();
      setAdminTab("amenities");
      setBookings([]);
      setMobileView("detail");
      setStage("paying");
      setPaymentStage("gpay-pin");
      setUpiPin("");
      setActiveKey(null);
      setAutoStep("typing-pin");

      const pinDigits = ["4", "8", "2", "1"];
      let idx = 0;
      const enterNext = () => {
        if (idx < pinDigits.length) {
          const digit = pinDigits[idx];
          idx += 1;
          setActiveKey(digit);
          setUpiPin((prev) => prev + digit);
          schedule(() => {
            setActiveKey(null);
            schedule(enterNext, 160);
          }, 180);
        } else {
          setActiveKey("submit");
          setAutoStep("tap-pin-submit");
          schedule(() => {
            setActiveKey(null);
            finishCurrentStep();
          }, 600);
        }
      };
      schedule(enterNext, 420);
    } else if (amenityStep === 5) {
      // Step 5: Processing spinner -> GPay blue checkmark receipt
      isAnimatingRef.current = true;
      setupDemoSelection();
      setAdminTab("amenities");
      setMobileView("detail");
      setUpiPin("4821");
      setActiveKey(null);
      setStage("paying");
      setProcessingText("Connecting securely to HDFC Bank...");
      setPaymentStage("gpay-processing");
      setAutoStep("gpay-processing");

      schedule(() => {
        setProcessingText("Verifying UPI PIN...");
        schedule(() => {
          setProcessingText("Confirming amenity slot...");
          schedule(() => {
            setBookings([demoBookingObj]);
            setPaymentStage("gpay-success");
            setStage("confirmed");
            setAutoStep("gpay-success");
            schedule(() => finishCurrentStep(), 1000);
          }, 650);
        }, 650);
      }, 650);
    } else if (amenityStep === 6) {
      // Step 6: Tap Done -> Mobile My bookings + Admin Bookings tab live
      isAnimatingRef.current = true;
      setupDemoSelection();
      setBookings([demoBookingObj]);
      setPaymentStage("gpay-success");
      setStage("confirmed");
      setAutoStep("tap-done");

      schedule(() => {
        setPaymentStage("idle");
        setUpiPin("");
        setMobileView("list");
        setAdminTab("bookings");
        setAutoStep("done");
        schedule(() => finishCurrentStep(), 900);
      }, 750);
    }

    return () => {
      clearStepTimers();
    };
  }, [amenityStep, demoAmenity.id, todayIso, tomorrowIso, demoBookingObj, clearStepTimers, finishCurrentStep]);

  const statusBadgeClass = (status) => {
    if (status === "Confirmed") return "bg-white/70 text-slate-900 border-slate-300/80";
    if (status === "Pending") return "bg-amber-50/90 text-amber-800 border-amber-300/70";
    return "bg-white/50 text-slate-700 border-slate-300/80";
  };

  return (
    <div ref={scrollTrackRef} className="relative min-h-[320vh]">
      <div className="sticky top-0 flex min-h-screen items-center py-12">
        <div className="w-full space-y-4">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
            {/* LEFT: Computer Admin Panel (Amenities) */}
            <div className="lg:col-span-7">
              <ComputerMonitorFrame>
                <div
                  className="relative flex h-full min-h-0 flex-col overflow-hidden text-left text-slate-900"
                  style={{
                    background:
                      "radial-gradient(circle at 0% 0%, #c8f1ea 0%, rgba(200,241,234,0) 46%), radial-gradient(circle at 100% 0%, #dbeafe 0%, rgba(219,234,254,0) 48%), radial-gradient(circle at 42% 100%, #e4f8eb 0%, rgba(228,248,235,0) 52%), #f3f9fa",
                  }}
                >
                  {/* Scrollable Main Content */}
                  <div className="flex h-full min-h-0 flex-col overflow-y-auto px-4 py-4 [scrollbar-width:thin] sm:px-5 sm:py-4">
                    {/* Header */}
                    <div>
                      <h3 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                        Amenities
                      </h3>
                      <p className="mt-0.5 text-[10.5px] text-slate-600 sm:text-[11px]">
                        Clubhouse, gym, courts and halls residents can book by slot.
                      </p>
                    </div>

                    {/* Segmented Tabs: Bookings | Amenities */}
                    <div className="pointer-events-none mt-3 inline-flex w-fit items-center rounded-lg border border-slate-200/70 bg-white/60 p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm">
                      <span
                        className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                          adminTab === "bookings"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600"
                        }`}
                      >
                        Bookings
                      </span>
                      <span
                        className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                          adminTab === "amenities"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600"
                        }`}
                      >
                        Amenities
                      </span>
                    </div>

                    <AnimatePresence mode="wait">
                      {adminTab === "bookings" ? (
                        <motion.div
                          key="tab-bookings"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
                          className="mt-3"
                        >
                          {/* Filter Row */}
                          <div className="pointer-events-none flex flex-wrap items-center gap-2">
                            <div className="relative">
                              <div className="flex h-8 items-center rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm">
                                All amenities
                              </div>
                              <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                            </div>

                            <div className="relative">
                              <div className="flex h-8 items-center rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm">
                                All statuses
                              </div>
                              <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                            </div>

                            <input
                              type="date"
                              readOnly
                              value={defaultStartDate}
                              aria-label="Start date"
                              className="h-8 rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm"
                            />

                            <input
                              type="date"
                              readOnly
                              value={defaultEndDate}
                              aria-label="End date"
                              className="h-8 rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm"
                            />
                          </div>

                          {/* Bookings Table */}
                          {bookings.length === 0 ? (
                            <div className="mt-3 rounded-xl border border-dashed border-slate-300/80 bg-white/25 px-6 py-10 text-center">
                              <p className="text-[12.5px] font-bold text-slate-900">
                                No bookings in this period
                              </p>
                              <p className="mt-1 text-[11px] text-slate-600">
                                Residents book from the app&apos;s Community tab.
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="mt-3 overflow-x-auto border-t border-slate-300/60">
                                <table className="w-full min-w-[540px] border-collapse text-left">
                                  <thead>
                                    <tr className="border-b border-slate-300/70 text-[10px] font-bold text-slate-900">
                                      <th className="py-2 pr-2">When</th>
                                      <th className="py-2 px-2">Amenity</th>
                                      <th className="py-2 px-2">Flat</th>
                                      <th className="py-2 px-2">Status</th>
                                      <th className="py-2 px-2">Payment</th>
                                      <th className="py-2 pl-2 text-right">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-300/50 text-[10.5px]">
                                    {bookings.map((b) => (
                                      <motion.tr
                                        key={b.id}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-emerald-50/70 transition-colors"
                                      >
                                        <td className="whitespace-nowrap py-2 pr-2">
                                          <div className="font-medium text-slate-900">
                                            {b.dateLabel}
                                          </div>
                                          <div className="text-[9.5px] text-slate-500">
                                            {b.slot}
                                          </div>
                                        </td>
                                        <td className="py-2 px-2">
                                          <div className="font-medium text-slate-900">
                                            {b.amenityName}
                                          </div>
                                          {b.note && (
                                            <div className="text-[9.5px] text-slate-500">
                                              {b.note}
                                            </div>
                                          )}
                                        </td>
                                        <td className="whitespace-nowrap py-2 px-2">
                                          <div className="font-medium text-slate-900">
                                            {b.flat}
                                          </div>
                                          <div className="text-[9.5px] text-slate-500">
                                            {b.resident}
                                          </div>
                                        </td>
                                        <td className="whitespace-nowrap py-2 px-2">
                                          <span
                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[9.5px] font-semibold ${statusBadgeClass(
                                              b.status
                                            )}`}
                                          >
                                            {b.status}
                                          </span>
                                        </td>
                                        <td className="whitespace-nowrap py-2 px-2 text-[10px] font-medium">
                                          <span className="text-[#0f766e]">
                                            ₹{b.amount} paid
                                          </span>
                                        </td>
                                        <td className="whitespace-nowrap py-2 pl-2 text-right">
                                          <span className="text-[10px] font-semibold text-slate-900">
                                            Cancel
                                          </span>
                                        </td>
                                      </motion.tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              {/* Pagination Footer */}
                              <div className="pointer-events-none mt-2.5 flex items-center justify-between text-[10px] text-slate-600">
                                <span>
                                  1–{bookings.length} of {bookings.length}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex items-center gap-0.5 rounded-md border border-slate-300/80 bg-white/50 px-2 py-1 text-[10px] font-medium text-slate-400">
                                    <ChevronLeft className="h-3 w-3" />
                                    Previous
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 rounded-md border border-slate-300/80 bg-white/50 px-2 py-1 text-[10px] font-medium text-slate-400">
                                    Next
                                    <ChevronRight className="h-3 w-3" />
                                  </span>
                                </div>
                              </div>
                            </>
                          )}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="tab-amenities"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
                          className="mt-3"
                        >
                          {/* + Add Amenity Button */}
                          <div className="pointer-events-none">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d736a] px-3.5 py-2 text-[11px] font-semibold text-white shadow-sm">
                              <Plus className="h-3.5 w-3.5" />
                              Add Amenity
                            </span>
                          </div>

                          {/* Pre-created Amenities Grid */}
                          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {amenities.map((item) => {
                              const isSelected = selectedAmenity?.id === item.id;
                              const feeText =
                                item.feePerBooking > 0
                                  ? `Fee ₹${item.feePerBooking}${
                                      item.chargePerPerson ? " / person" : ""
                                    }`
                                  : "Free";
                              const depositText =
                                item.refundableDeposit > 0
                                  ? ` + deposit ₹${item.refundableDeposit}`
                                  : "";
                              const approvalText = item.needsApproval
                                ? "Needs approval"
                                : "Instant";

                              return (
                                <div
                                  key={item.id}
                                  className={`rounded-xl border px-3.5 py-3 transition ${
                                    isSelected && amenityStep > 0
                                      ? "border-[#0d736a]/70 bg-white/60 shadow-sm"
                                      : "border-slate-300/75 bg-white/35"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 truncate text-[12px] font-bold tracking-tight text-slate-900">
                                      {item.name}
                                    </div>
                                    <div className="pointer-events-none flex shrink-0 items-center gap-1.5">
                                      <span className="rounded p-1 text-slate-600">
                                        <Pencil className="h-3.5 w-3.5" />
                                      </span>
                                      <span className="rounded p-1 text-[#c81e2c]">
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </span>
                                    </div>
                                  </div>

                                  <p className="mt-2 text-[10px] leading-relaxed text-slate-600">
                                    {formatSlotsSummary(item.slots)} ·{" "}
                                    {formatOpenDays(item.openDays)} ·{" "}
                                    {item.peoplePerSlot} per slot
                                  </p>
                                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-600">
                                    {feeText}
                                    {depositText} · {approvalText}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </ComputerMonitorFrame>
            </div>

            {/* RIGHT: Mobile Phone (Community -> Amenities) */}
            <div className="flex flex-col items-center lg:col-span-5">
              <MobilePhoneFrame darkStatusBar={paymentStage !== "gpay-pin"}>
                <div
                  className="relative flex min-h-0 flex-1 flex-col pt-7 text-left text-white"
                  style={MOBILE_BG_STYLE}
                >
                  <AnimatePresence mode="wait">
                    {mobileView === "list" && (
                      <motion.div
                        key="mobile-amenities-list"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.16 }}
                        className="flex min-h-0 flex-1 flex-col"
                      >
                        {/* Top Bar */}
                        <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#08342a]/70 px-3.5 py-2.5">
                          <span className="text-[15px] font-semibold tracking-tight text-white">
                            Community
                          </span>
                          <div className="flex items-center gap-3 text-white/90">
                            <Bell className="h-4 w-4" />
                            <User className="h-4 w-4" />
                          </div>
                        </div>

                        {/* Scrollable Body */}
                        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pt-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          {/* Sub-tabs */}
                          <div className="grid grid-cols-4 gap-1.5">
                            {COMMUNITY_PILLS.map((pill) => {
                              const active = pill.id === "amenities";
                              return (
                                <button
                                  key={pill.id}
                                  type="button"
                                  onClick={() => onSelectCommunity?.(pill.id)}
                                  className={`cursor-pointer rounded-lg py-1.5 text-center text-[9.5px] font-medium transition ${
                                    active
                                      ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
                                      : "border border-white/[0.08] bg-white/[0.05] text-white/85 hover:bg-white/[0.1] hover:text-white"
                                  }`}
                                >
                                  {pill.label}
                                </button>
                              );
                            })}
                          </div>

                          {/* Amenities List */}
                          <div className="mt-3 space-y-2">
                            {amenities
                              .filter((a) => a.openForBooking)
                              .map((item) => {
                                const firstSlot = item.slots[0];
                                const slotRange = firstSlot
                                  ? `${firstSlot.start}–${firstSlot.end}`
                                  : "06:00–07:00";
                                const isTapping =
                                  autoStep === "tap-clubhouse" &&
                                  item.id === demoAmenity.id;
                                return (
                                  <div
                                    key={item.id}
                                    className={`pointer-events-none relative flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                                      isTapping
                                        ? "scale-[0.98] border-[#3de0c6] bg-[#6ee2c5]/15 ring-2 ring-[#3de0c6]/70"
                                        : "border-white/10 bg-white/[0.04]"
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate text-[11.5px] font-bold tracking-wide text-white uppercase">
                                        {item.name}
                                      </div>
                                      <div className="mt-0.5 text-[9.5px] text-white/60">
                                        {slotRange}
                                      </div>
                                      <div className="mt-0.5 text-[9.5px] text-white/75">
                                        {item.needsApproval
                                          ? "Needs approval"
                                          : "Confirmed instantly"}
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5 text-right">
                                      <div>
                                        <div className="text-[11px] font-bold text-white">
                                          {item.feePerBooking > 0 ? (
                                            <>
                                              ₹{item.feePerBooking}
                                              {item.chargePerPerson && (
                                                <span className="text-[9px] font-normal text-white/65">
                                                  {" "}
                                                  / person
                                                </span>
                                              )}
                                            </>
                                          ) : (
                                            "Free"
                                          )}
                                        </div>
                                        {item.refundableDeposit > 0 && (
                                          <div className="mt-0.5 text-[8.5px] text-white/60">
                                            + Deposit ₹{item.refundableDeposit}
                                          </div>
                                        )}
                                      </div>
                                      <ChevronRight className="h-3.5 w-3.5 text-white/50" />
                                    </div>
                                    <TapPulse active={isTapping} />
                                  </div>
                                );
                              })}
                          </div>

                          {/* My bookings */}
                          {bookings.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mt-4"
                            >
                              <h4 className="text-[13px] font-semibold tracking-tight text-white">
                                My bookings
                              </h4>
                              <div className="mt-2 space-y-2">
                                {bookings.map((b) => (
                                  <div
                                    key={b.id}
                                    className="rounded-xl border border-[#6ee2c5]/25 bg-[#6ee2c5]/[0.06] px-3 py-2.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate text-[11px] font-semibold text-white uppercase">
                                        {b.amenityName}
                                      </span>
                                      <span
                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-semibold ${
                                          MOBILE_STATUS_BADGE[b.status] ||
                                          MOBILE_STATUS_BADGE.Confirmed
                                        }`}
                                      >
                                        {b.status}
                                      </span>
                                    </div>
                                    <div className="mt-1 text-[9px] text-white/65">
                                      {b.flat} · {b.shortDate || b.dateLabel} · {b.slot}
                                    </div>
                                    <div className="mt-1 text-[9.5px] font-medium">
                                      <span className="text-[#34d399]">
                                        Paid ₹{b.amount}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>

                        {/* Floating Bottom Nav */}
                        <div className="px-2.5 pt-1.5 pb-2.5">
                          <div className="grid grid-cols-5 items-center rounded-2xl border border-white/10 bg-[#161f29]/90 px-1 py-2 backdrop-blur-md">
                            {BOTTOM_NAV_ITEMS.map((item) => {
                              const Icon = item.icon;
                              return (
                                <div
                                  key={item.id}
                                  className={`flex flex-col items-center gap-0.5 ${
                                    item.active ? "text-[#6ee2c5]" : "text-white/55"
                                  }`}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                  <span className="truncate text-[7px] font-medium">
                                    {item.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-white/30" />
                        </div>
                      </motion.div>
                    )}

                    {mobileView === "detail" && selectedAmenity && (
                      <motion.div
                        key="mobile-amenity-detail"
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 14 }}
                        transition={{ duration: 0.16 }}
                        className="flex min-h-0 flex-1 flex-col"
                      >
                        {/* Header */}
                        <div className="flex items-center gap-2.5 border-b border-white/[0.06] bg-[#08342a]/70 px-3.5 py-2.5">
                          <span className="p-0.5 text-white/90">
                            <ArrowLeft className="h-4 w-4" />
                          </span>
                          <span className="truncate text-[13.5px] font-semibold tracking-tight text-white uppercase">
                            {selectedAmenity.name}
                          </span>
                        </div>

                        {/* Scrollable Booking Details */}
                        <div
                          ref={mobileDetailRef}
                          className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                          {selectedAmenity.description && (
                            <p className="text-[11px] leading-snug font-semibold text-white">
                              {selectedAmenity.description}
                            </p>
                          )}

                          <p className="mt-2 text-[9.5px] leading-relaxed text-white/70">
                            A-101 · Fee ₹{selectedAmenity.feePerBooking}
                            {selectedAmenity.chargePerPerson ? " / person" : ""}
                            {selectedAmenity.refundableDeposit > 0
                              ? ` · Deposit ₹${selectedAmenity.refundableDeposit}`
                              : ""}{" "}
                            ·{" "}
                            {selectedAmenity.needsApproval
                              ? "Needs approval"
                              : "Confirmed instantly"}{" "}
                            · {selectedAmenity.peoplePerSlot} per slot
                          </p>

                          {selectedAmenity.rules && (
                            <p className="mt-1.5 whitespace-pre-line text-[9.5px] leading-relaxed text-white/65">
                              Rules: {selectedAmenity.rules}
                            </p>
                          )}

                          {/* Date */}
                          <div className="mt-4">
                            <div className="mb-2 text-[11px] font-semibold text-white">
                              Date
                            </div>
                            <div className="pointer-events-none grid grid-cols-3 gap-1.5">
                              {mobileDateOptions.map((d, idx) => {
                                const active = selectedDateIso === d.iso;
                                const isPicking =
                                  autoStep === "pick-date" && idx === 1;
                                return (
                                  <span
                                    key={d.iso}
                                    className={`relative rounded-lg py-1.5 text-center text-[9.5px] font-semibold transition ${
                                      active
                                        ? "bg-[#6ee2c5] text-[#06241d]"
                                        : "border border-white/10 bg-white/[0.04] text-white/85"
                                    } ${isPicking ? "ring-2 ring-[#3de0c6]" : ""}`}
                                  >
                                    {d.label}
                                    <TapPulse active={isPicking} />
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Slot */}
                          <div className="mt-4">
                            <div className="mb-2 text-[11px] font-semibold text-white">
                              Slot
                            </div>
                            <div className="pointer-events-none flex flex-wrap gap-2">
                              {selectedAmenity.slots.map((s, idx) => {
                                const active = selectedSlotIdx === idx;
                                const range = getSlotRange(s);
                                const past = isSlotPast(selectedDateObj.iso, s, now);
                                const booked = getSlotBookedCount(
                                  bookings,
                                  selectedAmenity.id,
                                  selectedDateObj.iso,
                                  range
                                );
                                const left = Math.max(
                                  0,
                                  (Number(selectedAmenity.peoplePerSlot) || 1) -
                                    booked
                                );
                                const isPicking =
                                  autoStep === "pick-slot" && idx === 1;
                                return (
                                  <span
                                    key={idx}
                                    className={`relative rounded-lg border px-2.5 py-2 text-left transition ${
                                      active
                                        ? "border-[#6ee2c5] bg-[#6ee2c5]/10 text-white"
                                        : "border-white/10 bg-white/[0.04] text-white/85"
                                    } ${isPicking ? "ring-2 ring-[#3de0c6]" : ""}`}
                                  >
                                    <div className="text-[11px] font-bold">
                                      {range}
                                    </div>
                                    <div className="mt-0.5 text-[8.5px] text-white/65">
                                      {!selectedDateIsOpen
                                        ? "Closed"
                                        : past
                                          ? "Passed"
                                          : left <= 0
                                            ? "Full"
                                            : `${left} left`}
                                    </div>
                                    <TapPulse active={isPicking} />
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* People Stepper */}
                          <div className="pointer-events-none mt-4 flex items-center gap-3">
                            <span className="text-[11px] font-semibold text-white">
                              People
                            </span>
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.06] text-white/50">
                                <Minus className="h-3 w-3" />
                              </span>
                              <span className="min-w-[14px] text-center text-[11.5px] font-semibold text-white">
                                {peopleCount}
                              </span>
                              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.06] text-white/50">
                                <Plus className="h-3 w-3" />
                              </span>
                            </div>
                          </div>

                          {/* Cost Breakdown Card */}
                          <div className="mt-3.5 rounded-xl border border-white/[0.07] bg-white/[0.04] p-3 text-[10px]">
                            <div className="flex items-center justify-between text-white/65">
                              <span>
                                {selectedAmenity.chargePerPerson
                                  ? `₹${selectedAmenity.feePerBooking} × ${peopleCount}`
                                  : "Booking fee"}
                              </span>
                              <span className="font-medium text-white/90">
                                ₹{feeSubtotal}
                              </span>
                            </div>
                            {depositAmount > 0 && (
                              <div className="mt-1.5 flex items-center justify-between text-white/65">
                                <span>Refundable deposit</span>
                                <span className="font-medium text-white/90">
                                  ₹{depositAmount}
                                </span>
                              </div>
                            )}
                            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] font-bold text-white">
                              <span>Total</span>
                              <span>₹{payableAmount}</span>
                            </div>
                          </div>

                          {/* Note (optional) */}
                          <input
                            type="text"
                            readOnly
                            value={bookingNote}
                            placeholder="Note (optional)"
                            className={`mt-2.5 w-full rounded-xl bg-white/[0.03] px-3 py-2 text-[10.5px] text-white placeholder-white/40 transition focus:outline-none ${
                              autoStep === "typing-note"
                                ? "border-2 border-[#3de0c6] bg-black/30"
                                : "border border-white/10"
                            }`}
                          />

                          {/* Book CTA */}
                          <button
                            type="button"
                            tabIndex={-1}
                            className={`pointer-events-none relative mt-3 w-full rounded-xl bg-[#6ee2c5] py-2.5 text-[11.5px] font-semibold text-[#06241d] shadow-sm transition ${
                              autoStep === "tap-book"
                                ? "scale-[0.96] bg-[#5cd8b9] ring-2 ring-[#3de0c6] ring-offset-1 ring-offset-[#0f1621]"
                                : ""
                            }`}
                          >
                            Book · ₹{payableAmount}
                            <TapPulse active={autoStep === "tap-book"} />
                          </button>
                        </div>
                        <div className="mx-auto mt-1 mb-2 h-1 w-20 rounded-full bg-white/30" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* GPay Bottom Sheet Overlay */}
                  <AnimatePresence>
                    {paymentStage === "gpay-sheet" && selectedAmenity && (
                      <motion.div
                        key="gpay-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-30 flex flex-col justify-end bg-black/60 backdrop-blur-[1px]"
                      >
                        <motion.div
                          initial={{ y: "100%" }}
                          animate={{ y: 0 }}
                          exit={{ y: "100%" }}
                          transition={{ type: "spring", stiffness: 320, damping: 30 }}
                          className="rounded-t-[26px] bg-white px-4 pt-2.5 pb-4 text-slate-900 shadow-[0_-12px_40px_rgba(0,0,0,0.35)]"
                        >
                          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-slate-200" />

                          {/* GPay Header */}
                          <div className="flex items-center justify-between">
                            <GPayLogo className="text-[17px]" />
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8.5px] font-bold tracking-wider text-slate-600 uppercase">
                                UPI
                              </span>
                              <span className="rounded-full p-0.5 text-slate-400">
                                <X className="h-4 w-4" />
                              </span>
                            </div>
                          </div>

                          {/* Merchant Summary Card */}
                          <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d736a] text-[10px] font-bold text-white">
                                  MS
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1 truncate text-[11px] font-bold text-slate-900">
                                    <span className="truncate">My Society</span>
                                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 fill-[#1a73e8] text-white" />
                                  </div>
                                  <div className="truncate text-[9px] text-slate-500">
                                    mysociety@okaxis
                                  </div>
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                <div className="text-[16px] leading-tight font-extrabold text-slate-900">
                                  ₹{payableAmount}
                                </div>
                                <div className="text-[8.5px] text-slate-500">
                                  {selectedDateObj.label}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Selected Bank Account */}
                          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-[#004c8f] text-[8px] font-extrabold tracking-tight text-white">
                                HDFC
                              </div>
                              <div>
                                <div className="text-[10.5px] font-bold text-slate-900">
                                  HDFC Bank •••• 4821
                                </div>
                                <div className="text-[8.5px] text-slate-500">
                                  Savings account · bhavil@okicici
                                </div>
                              </div>
                            </div>
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                          </div>

                          {/* Pay Button */}
                          <button
                            type="button"
                            tabIndex={-1}
                            className={`pointer-events-none relative mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1a73e8] py-2.5 text-[12px] font-semibold text-white shadow-md transition ${
                              autoStep === "tap-proceed-pay"
                                ? "scale-[0.96] bg-[#1557b0] ring-2 ring-[#4285F4] ring-offset-1"
                                : ""
                            }`}
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Proceed to pay ₹{payableAmount}
                            <TapPulse active={autoStep === "tap-proceed-pay"} />
                          </button>

                          {/* Footer Security Line */}
                          <div className="mt-3 flex items-center justify-center gap-1.5 text-[8.5px] text-slate-400">
                            <Lock className="h-2.5 w-2.5" />
                            <span>Powered by</span>
                            <span className="font-bold tracking-wider text-slate-500">
                              UPI
                            </span>
                            <span>· 256-bit encrypted</span>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* NPCI / UPI PIN Entry Screen */}
                  <AnimatePresence>
                    {paymentStage === "gpay-pin" && selectedAmenity && (
                      <motion.div
                        key="gpay-pin-screen"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 24 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 z-30 flex flex-col bg-white pt-7 text-slate-900"
                      >
                        {/* Bank Header */}
                        <div className="flex items-center justify-between px-3.5 py-2.5">
                          <div>
                            <div className="text-[11px] font-bold text-slate-900">
                              HDFC Bank
                            </div>
                            <div className="text-[9px] text-slate-500">XXXX4821</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[9px] font-extrabold tracking-widest text-[#097939] italic">
                              UPI
                            </span>
                            <span className="p-0.5 text-slate-400">
                              <X className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>

                        {/* Merchant Navy Strip */}
                        <div className="flex items-center justify-between bg-[#1b3c73] px-3.5 py-2 text-white">
                          <div className="min-w-0">
                            <div className="text-[8px] tracking-wide text-blue-200 uppercase">
                              Sending to
                            </div>
                            <div className="truncate text-[10.5px] font-semibold">
                              My Society Amenities
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-[8px] text-blue-200">Sending</div>
                            <div className="text-[12px] font-bold">
                              ₹{payableAmount}.00
                            </div>
                          </div>
                        </div>

                        {/* PIN Dots */}
                        <div className="flex flex-1 flex-col items-center justify-center px-4">
                          <div className="text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                            Enter 4-digit UPI PIN
                          </div>

                          <div className="mt-4 flex items-center gap-4">
                            {[0, 1, 2, 3].map((i) => {
                              const filled = i < upiPin.length;
                              return (
                                <div key={i} className="flex flex-col items-center gap-1.5">
                                  <motion.div
                                    animate={{ scale: filled ? 1 : 0.7 }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 500,
                                      damping: 25,
                                    }}
                                    className={`h-3 w-3 rounded-full ${
                                      filled ? "bg-[#1b3c73]" : "bg-transparent"
                                    }`}
                                  />
                                  <div
                                    className={`h-[2px] w-7 rounded-full ${
                                      i === upiPin.length
                                        ? "bg-[#1b3c73]"
                                        : "bg-slate-300"
                                    }`}
                                  />
                                </div>
                              );
                            })}
                          </div>

                          {/* NPCI Warning Banner */}
                          <div className="mt-5 flex items-start gap-1.5 rounded-lg bg-[#fff8e1] px-2.5 py-2 text-[8.5px] leading-snug text-[#795548]">
                            <Lock className="mt-0.5 h-3 w-3 shrink-0 text-[#f9a825]" />
                            <span>
                              You are transferring money from your account to My Society
                              Amenities.
                            </span>
                          </div>
                        </div>

                        {/* Numeric Keypad */}
                        <div className="pointer-events-none grid grid-cols-3 bg-[#f1f3f4] px-2 pt-2 pb-4 text-center">
                          {[
                            "1",
                            "2",
                            "3",
                            "4",
                            "5",
                            "6",
                            "7",
                            "8",
                            "9",
                            "back",
                            "0",
                            "submit",
                          ].map((key) => {
                            const pressed = activeKey === key;
                            if (key === "back") {
                              return (
                                <div
                                  key={key}
                                  className="flex h-10 items-center justify-center rounded-lg text-[#1b3c73]"
                                >
                                  <Delete className="h-4 w-4" />
                                </div>
                              );
                            }
                            if (key === "submit") {
                              return (
                                <div
                                  key={key}
                                  className="relative flex h-10 items-center justify-center"
                                >
                                  <span
                                    className={`flex h-8 w-8 items-center justify-center rounded-full bg-[#1b3c73] text-white shadow transition ${
                                      pressed ? "scale-90 ring-2 ring-[#3de0c6]" : ""
                                    }`}
                                  >
                                    <Check className="h-4 w-4 stroke-[3]" />
                                  </span>
                                  <TapPulse active={pressed} />
                                </div>
                              );
                            }
                            return (
                              <div
                                key={key}
                                className={`flex h-10 items-center justify-center rounded-lg text-[16px] font-semibold text-[#1b3c73] transition ${
                                  pressed ? "scale-95 bg-slate-300/80" : ""
                                }`}
                              >
                                {key}
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* GPay Processing Screen */}
                  <AnimatePresence>
                    {paymentStage === "gpay-processing" && selectedAmenity && (
                      <motion.div
                        key="gpay-processing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white px-6 text-center text-slate-900"
                      >
                        <div className="relative flex h-16 w-16 items-center justify-center">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{
                              repeat: Infinity,
                              duration: 0.9,
                              ease: "linear",
                            }}
                            className="h-16 w-16 rounded-full border-[4px] border-t-[#4285F4] border-r-[#34A853] border-b-[#FBBC05] border-l-[#EA4335]"
                          />
                          <span className="absolute text-[10px] font-bold text-slate-700">
                            UPI
                          </span>
                        </div>
                        <div className="mt-5 text-[13px] font-bold text-slate-900">
                          Paying ₹{payableAmount}
                        </div>
                        <motion.div
                          key={processingText}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-1 text-[10.5px] font-medium text-slate-500"
                        >
                          {processingText}
                        </motion.div>
                        <div className="absolute inset-x-0 bottom-7 flex items-center justify-center gap-1.5 text-[9px] text-slate-400">
                          <ShieldCheck className="h-3 w-3 text-emerald-600" />
                          <span>Do not press back or close this screen</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* GPay Full-Screen Blue Checkmark Receipt Screen */}
                  <AnimatePresence>
                    {paymentStage === "gpay-success" && selectedAmenity && (
                      <motion.div
                        key="gpay-success"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-40 flex flex-col items-center justify-between bg-[#1a73e8] px-5 pt-14 pb-6 text-center text-white"
                      >
                        <div />

                        <div className="flex flex-col items-center">
                          <div className="relative flex items-center justify-center">
                            <motion.div
                              initial={{ scale: 0.7, opacity: 0.65 }}
                              animate={{ scale: 1.9, opacity: 0 }}
                              transition={{ duration: 1.3, repeat: Infinity }}
                              className="absolute h-20 w-20 rounded-full bg-white/30"
                            />
                            <motion.div
                              initial={{ scale: 0.8, opacity: 0.5 }}
                              animate={{ scale: 1.45, opacity: 0 }}
                              transition={{
                                duration: 1.3,
                                delay: 0.35,
                                repeat: Infinity,
                              }}
                              className="absolute h-20 w-20 rounded-full bg-white/25"
                            />
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 260,
                                damping: 18,
                              }}
                              className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#1a73e8] shadow-xl"
                            >
                              <Check className="h-10 w-10 stroke-[3.2]" />
                            </motion.div>
                          </div>

                          <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="mt-5"
                          >
                            <div className="text-[28px] leading-none font-extrabold">
                              ₹{payableAmount}
                            </div>
                            <div className="mt-2 text-[12px] font-semibold text-white">
                              Paid to My Society Amenities
                            </div>
                            <div className="mt-0.5 text-[9.5px] text-blue-100">
                              mysociety@okaxis
                            </div>
                          </motion.div>

                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35 }}
                            className="mt-5 w-full max-w-[210px] rounded-xl bg-white/12 px-3 py-2.5 text-left text-[9px] text-blue-50 backdrop-blur-sm"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-blue-200">Amenity</span>
                              <span className="font-semibold text-white uppercase">
                                {selectedAmenity.name}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between">
                              <span className="text-blue-200">Bank</span>
                              <span className="font-medium text-white">
                                HDFC •••• 4821
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between">
                              <span className="text-blue-200">UPI txn ID</span>
                              <span className="font-mono font-semibold text-white">
                                {DEMO_TXN_ID}
                              </span>
                            </div>
                          </motion.div>
                        </div>

                        <button
                          type="button"
                          tabIndex={-1}
                          className={`pointer-events-none relative w-full max-w-[180px] rounded-full bg-white py-2 text-[11.5px] font-bold text-[#1a73e8] shadow-md transition ${
                            autoStep === "tap-done"
                              ? "scale-95 ring-2 ring-[#3de0c6] ring-offset-2 ring-offset-[#1a73e8]"
                              : ""
                          }`}
                        >
                          Done
                          <TapPulse active={autoStep === "tap-done"} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </MobilePhoneFrame>
            </div>
          </div>

          {/* Flow Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-white/70">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "idle"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                1. Pick Amenity &amp; Slot
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "paying"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                2. Pay with GPay UPI
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "confirmed"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                3. Booking Confirmed
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] font-medium text-[#8ff3e4]/85 tabular-nums">
                {amenityStep === 0
                  ? "Scroll ↓"
                  : amenityStep === TOTAL_STEPS
                    ? `${TOTAL_STEPS} / ${TOTAL_STEPS} · Done`
                    : `Step ${amenityStep} / ${TOTAL_STEPS}`}
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#3de0c6] transition-all duration-300"
                  style={{ width: `${(amenityStep / TOTAL_STEPS) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
