import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  Refunded: "bg-[#1c3f52] text-[#7dd3fc]",
  Cancelled: "bg-white/10 text-white/65",
};

const INITIAL_FORM = {
  name: "",
  peoplePerSlot: "1",
  description: "",
  slots: [{ start: "06:00", end: "07:00" }],
  openDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  feePerBooking: "0",
  refundableDeposit: "0",
  chargePerPerson: false,
  maxPerFlatPerWeek: "",
  bookUpToDays: "14",
  cancelUntilHours: "24",
  rules: "",
  needsApproval: false,
  openForBooking: true,
};

const PAGE_SIZE = 9;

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
      b.status !== "Cancelled" &&
      b.paymentStatus !== "refunded"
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

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked ? "bg-[#0d736a]" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[15px]" : "translate-x-[2px]"
        }`}
      />
    </button>
  );
}

export function AmenitiesSection({ onSelectCommunity }) {
  const now = useCurrentTime();
  const todayIso = toIsoDate(now);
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

  // Computer Admin Panel State
  const [adminTab, setAdminTab] = useState("bookings"); // "bookings" | "amenities"
  const [amenities, setAmenities] = useState([]);
  const [bookings, setBookings] = useState([]);

  // Bookings Filters
  const [amenityFilter, setAmenityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [page, setPage] = useState(1);

  // Add / Edit Amenity Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  // Mobile Phone UI State
  const [mobileView, setMobileView] = useState("list"); // "list" | "detail"
  const [selectedAmenityId, setSelectedAmenityId] = useState(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [selectedDateIso, setSelectedDateIso] = useState(todayIso);
  const [peopleCount, setPeopleCount] = useState(1);
  const [bookingNote, setBookingNote] = useState("");
  const [bookingError, setBookingError] = useState("");
  // paymentStage: "idle" | "gpay-sheet" | "gpay-pin" | "gpay-processing" | "gpay-success"
  const [paymentStage, setPaymentStage] = useState("idle");
  const [upiPin, setUpiPin] = useState("");
  const [processingText, setProcessingText] = useState("Connecting securely to HDFC Bank...");
  const [upiTxnId, setUpiTxnId] = useState("");
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const selectedAmenity = useMemo(
    () =>
      amenities.find((a) => a.id === selectedAmenityId) ||
      amenities.find((a) => a.openForBooking) ||
      null,
    [amenities, selectedAmenityId]
  );

  const selectedDateObj = useMemo(
    () =>
      mobileDateOptions.find((d) => d.iso === selectedDateIso) ||
      mobileDateOptions[0],
    [mobileDateOptions, selectedDateIso]
  );

  const selectedSlot = selectedAmenity
    ? selectedAmenity.slots[selectedSlotIdx] || selectedAmenity.slots[0]
    : null;
  const selectedSlotRange = getSlotRange(selectedSlot);
  const selectedSlotIsPast = selectedAmenity
    ? isSlotPast(selectedDateObj.iso, selectedSlot, now)
    : false;
  const selectedDateIsOpen = selectedAmenity
    ? isDateOpenForAmenity(selectedDateObj.iso, selectedAmenity.openDays)
    : true;
  const selectedSlotBooked = selectedAmenity
    ? getSlotBookedCount(bookings, selectedAmenity.id, selectedDateObj.iso, selectedSlotRange)
    : 0;
  const selectedSlotRemaining = selectedAmenity
    ? Math.max(0, (Number(selectedAmenity.peoplePerSlot) || 1) - selectedSlotBooked)
    : 0;
  const isSelectedSlotBookable =
    Boolean(selectedAmenity) &&
    selectedDateIsOpen &&
    !selectedSlotIsPast &&
    selectedSlotRemaining > 0 &&
    peopleCount <= selectedSlotRemaining;

  useEffect(() => {
    if (selectedSlotRemaining > 0 && peopleCount > selectedSlotRemaining) {
      setPeopleCount(selectedSlotRemaining);
    }
  }, [selectedSlotRemaining, peopleCount]);

  useEffect(() => {
    setBookingError("");
  }, [selectedDateIso, selectedSlotIdx, selectedAmenityId]);

  const feeSubtotal = useMemo(() => {
    if (!selectedAmenity) return 0;
    const fee = Number(selectedAmenity.feePerBooking) || 0;
    return selectedAmenity.chargePerPerson ? fee * peopleCount : fee;
  }, [selectedAmenity, peopleCount]);

  const depositAmount = useMemo(() => {
    if (!selectedAmenity) return 0;
    return Number(selectedAmenity.refundableDeposit) || 0;
  }, [selectedAmenity]);

  const payableAmount = feeSubtotal + depositAmount;

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setShowAddModal(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      peoplePerSlot: String(item.peoplePerSlot),
      description: item.description || "",
      slots: item.slots.map((s) => ({ ...s })),
      openDays: [...item.openDays],
      feePerBooking: String(item.feePerBooking),
      refundableDeposit: String(item.refundableDeposit),
      chargePerPerson: Boolean(item.chargePerPerson),
      maxPerFlatPerWeek: item.maxPerFlatPerWeek || "",
      bookUpToDays: String(item.bookUpToDays ?? "14"),
      cancelUntilHours: String(item.cancelUntilHours ?? "24"),
      rules: item.rules || "",
      needsApproval: Boolean(item.needsApproval),
      openForBooking: Boolean(item.openForBooking),
    });
    setShowAddModal(true);
  };

  const handleToggleDay = (day) => {
    setForm((prev) => {
      const exists = prev.openDays.includes(day);
      return {
        ...prev,
        openDays: exists
          ? prev.openDays.filter((d) => d !== day)
          : [...prev.openDays, day],
      };
    });
  };

  const handleSlotChange = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      slots: prev.slots.map((s, i) => (i === idx ? { ...s, [field]: value } : s)),
    }));
  };

  const handleAddSlot = () => {
    setForm((prev) => {
      const last = prev.slots[prev.slots.length - 1] || { start: "06:00", end: "07:00" };
      const [hStr, mStr] = (last.end || "07:00").split(":");
      const nextStartH = Number(hStr) % 24;
      const nextEndH = (nextStartH + 1) % 24;
      return {
        ...prev,
        slots: [
          ...prev.slots,
          {
            start: `${String(nextStartH).padStart(2, "0")}:${mStr || "00"}`,
            end: `${String(nextEndH).padStart(2, "0")}:${mStr || "00"}`,
          },
        ],
      };
    });
  };

  const handleRemoveSlot = (idx) => {
    setForm((prev) => ({
      ...prev,
      slots: prev.slots.length > 1 ? prev.slots.filter((_, i) => i !== idx) : prev.slots,
    }));
  };

  const handleSaveAmenity = (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    const payload = {
      id: editingId || `amenity-${Date.now()}`,
      name: trimmedName,
      peoplePerSlot: Math.max(1, Number(form.peoplePerSlot) || 1),
      description: form.description.trim(),
      slots: form.slots.length > 0 ? form.slots : [{ start: "06:00", end: "07:00" }],
      openDays: form.openDays,
      feePerBooking: Math.max(0, Number(form.feePerBooking) || 0),
      refundableDeposit: Math.max(0, Number(form.refundableDeposit) || 0),
      chargePerPerson: form.chargePerPerson,
      maxPerFlatPerWeek: form.maxPerFlatPerWeek.trim(),
      bookUpToDays: Math.max(1, Number(form.bookUpToDays) || 14),
      cancelUntilHours: Math.max(0, Number(form.cancelUntilHours) || 24),
      rules: form.rules.trim(),
      needsApproval: form.needsApproval,
      openForBooking: form.openForBooking,
    };

    if (editingId) {
      setAmenities((prev) => prev.map((a) => (a.id === editingId ? { ...a, ...payload } : a)));
      if (editingId === selectedAmenityId) {
        setSelectedSlotIdx((prevIdx) => (prevIdx >= payload.slots.length ? 0 : prevIdx));
      }
    } else {
      setAmenities((prev) => [...prev, payload]);
      if (!selectedAmenityId) setSelectedAmenityId(payload.id);
    }

    setShowAddModal(false);
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleDeleteAmenity = (id) => {
    setAmenities((prev) => prev.filter((a) => a.id !== id));
    setBookings((prev) => prev.filter((b) => b.amenityId !== id));
    if (amenityFilter === id) {
      setAmenityFilter("all");
    }
    if (selectedAmenityId === id) {
      clearTimers();
      setSelectedAmenityId(null);
      setMobileView("list");
      setPaymentStage("idle");
      setUpiPin("");
    }
  };

  const recordBooking = (amenity) => {
    const target = amenity || selectedAmenity;
    if (!target) return false;
    const slot = target.slots[selectedSlotIdx] || target.slots[0];
    const slot24 = getSlotRange(slot);

    if (!isDateOpenForAmenity(selectedDateObj.iso, target.openDays)) {
      setBookingError("This amenity is closed on the selected day.");
      return false;
    }

    if (isSlotPast(selectedDateObj.iso, slot, new Date())) {
      setBookingError("This slot time has already passed.");
      return false;
    }

    const capacity = Math.max(1, Number(target.peoplePerSlot) || 1);
    const currentBooked = getSlotBookedCount(bookings, target.id, selectedDateObj.iso, slot24);
    if (currentBooked + peopleCount > capacity) {
      setBookingError(
        currentBooked >= capacity
          ? "This slot is already fully booked."
          : `Only ${capacity - currentBooked} spot(s) left in this slot.`
      );
      return false;
    }

    const ref = `AMN-${Math.floor(1000 + Math.random() * 9000)}`;
    const fee = Number(target.feePerBooking) || 0;
    const deposit = Number(target.refundableDeposit) || 0;
    const total = (target.chargePerPerson ? fee * peopleCount : fee) + deposit;

    const newBooking = {
      id: ref,
      amenityId: target.id,
      amenityName: target.name,
      flat: "A-101",
      resident: "Bhavil Sagpariya",
      people: peopleCount,
      shortDate: selectedDateObj.label,
      dateLabel: formatBookingDate(selectedDateObj.iso),
      dateIso: selectedDateObj.iso,
      slot: slot24,
      note: bookingNote.trim(),
      amount: total,
      paymentStatus: "paid",
      status: target.needsApproval ? "Pending" : "Confirmed",
    };

    setBookings((prev) => {
      const latestBooked = getSlotBookedCount(prev, target.id, selectedDateObj.iso, slot24);
      if (latestBooked + peopleCount > capacity) {
        return prev;
      }
      return [newBooking, ...prev];
    });
    setPage(1);
    setBookingNote("");
    setPeopleCount(1);
    setBookingError("");
    return true;
  };

  const handleOpenAmenityDetail = (item) => {
    setSelectedAmenityId(item.id);
    setSelectedDateIso(todayIso);
    setSelectedSlotIdx(0);
    setPeopleCount(1);
    setBookingNote("");
    setBookingError("");
    setPaymentStage("idle");
    setMobileView("detail");
  };

  const finishPaymentAndClose = () => {
    clearTimers();
    setPaymentStage("idle");
    setUpiPin("");
    setMobileView("list");
  };

  const startPaymentSequence = () => {
    if (!selectedAmenity) return;
    clearTimers();
    const txnId = `${Math.floor(100000 + Math.random() * 900000)}${Math.floor(
      100000 + Math.random() * 900000
    )}`;
    setUpiTxnId(txnId);
    setProcessingText("Connecting securely to HDFC Bank...");
    setPaymentStage("gpay-processing");

    const t0 = setTimeout(() => setProcessingText("Verifying UPI PIN..."), 850);
    const t1 = setTimeout(() => setProcessingText("Confirming amenity slot..."), 1650);
    const t2 = setTimeout(() => {
      const ok = recordBooking(selectedAmenity);
      if (ok) {
        setPaymentStage("gpay-success");
      } else {
        clearTimers();
        setPaymentStage("idle");
        setUpiPin("");
      }
    }, 2350);
    const t3 = setTimeout(() => {
      setPaymentStage("idle");
      setUpiPin("");
      setMobileView("list");
    }, 5800);
    timersRef.current.push(t0, t1, t2, t3);
  };

  const handleOpenPinScreen = () => {
    setUpiPin("");
    setPaymentStage("gpay-pin");
  };

  const handlePinKey = (key) => {
    if (key === "back") {
      setUpiPin((prev) => prev.slice(0, -1));
      return;
    }
    if (key === "submit") {
      if (upiPin.length === 4) {
        startPaymentSequence();
      } else {
        // Convenience: auto-fill demo PIN and proceed
        setUpiPin("1234");
        const t = setTimeout(() => startPaymentSequence(), 220);
        timersRef.current.push(t);
      }
      return;
    }
    if (upiPin.length >= 4) return;
    const next = upiPin + key;
    setUpiPin(next);
    if (next.length === 4) {
      const t = setTimeout(() => startPaymentSequence(), 260);
      timersRef.current.push(t);
    }
  };

  const handleBookClick = () => {
    if (!selectedAmenity) return;
    if (!selectedDateIsOpen) {
      setBookingError("This amenity is closed on the selected day.");
      return;
    }
    if (selectedSlotIsPast) {
      setBookingError("This slot time has already passed.");
      return;
    }
    if (selectedSlotRemaining <= 0) {
      setBookingError("This slot is already fully booked.");
      return;
    }
    if (peopleCount > selectedSlotRemaining) {
      setBookingError(`Only ${selectedSlotRemaining} spot(s) left in this slot.`);
      return;
    }
    setBookingError("");
    if (payableAmount > 0) {
      setUpiPin("");
      setPaymentStage("gpay-sheet");
    } else if (recordBooking(selectedAmenity)) {
      setMobileView("list");
    }
  };

  const handleBookingStatusChange = (id, status) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const handleMarkPaid = (id) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, paymentStatus: "paid" } : b))
    );
  };

  const handleClearFilters = () => {
    setAmenityFilter("all");
    setStatusFilter("all");
    setStartDate(defaultStartDate);
    setEndDate(defaultEndDate);
    setPage(1);
  };

  const hasActiveFilters =
    amenityFilter !== "all" ||
    statusFilter !== "all" ||
    startDate !== defaultStartDate ||
    endDate !== defaultEndDate;

  const filteredBookings = bookings.filter((b) => {
    const matchAmenity = amenityFilter === "all" || b.amenityId === amenityFilter;
    const matchStatus = statusFilter === "all" || b.status === statusFilter;
    const matchStart = !startDate || b.dateIso >= startDate;
    const matchEnd = !endDate || b.dateIso <= endDate;
    return matchAmenity && matchStatus && matchStart && matchEnd;
  });

  const totalCount = filteredBookings.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedBookings = filteredBookings.slice(startIndex, startIndex + PAGE_SIZE);
  const rangeStart = totalCount === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalCount);

  const statusBadgeClass = (status) => {
    if (status === "Confirmed") return "bg-white/70 text-slate-900 border-slate-300/80";
    if (status === "Pending") return "bg-amber-50/90 text-amber-800 border-amber-300/70";
    return "bg-white/50 text-slate-700 border-slate-300/80";
  };

  return (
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
              <div className="mt-3 inline-flex w-fit items-center rounded-lg border border-slate-200/70 bg-white/60 p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setAdminTab("bookings")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                    adminTab === "bookings"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Bookings
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab("amenities")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                    adminTab === "amenities"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Amenities
                </button>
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
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <select
                          value={amenityFilter}
                          onChange={(e) => {
                            setAmenityFilter(e.target.value);
                            setPage(1);
                          }}
                          aria-label="Filter by amenity"
                          className="h-8 appearance-none rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d736a] focus:bg-white/75 focus:outline-none"
                        >
                          <option value="all">All amenities</option>
                          {amenities.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      </div>

                      <div className="relative">
                        <select
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                          }}
                          aria-label="Filter by status"
                          className="h-8 appearance-none rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d736a] focus:bg-white/75 focus:outline-none"
                        >
                          <option value="all">All statuses</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Pending">Pending</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      </div>

                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          setPage(1);
                        }}
                        aria-label="Start date"
                        className="h-8 rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d736a] focus:bg-white/75 focus:outline-none"
                      />

                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          setPage(1);
                        }}
                        aria-label="End date"
                        className="h-8 rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d736a] focus:bg-white/75 focus:outline-none"
                      />

                      {(hasActiveFilters || totalCount > 0) && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="h-8 rounded-lg bg-[#0d736a] px-3 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#0b5e57] active:scale-[0.98]"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* Bookings Empty State or Table */}
                    {totalCount === 0 ? (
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
                              {paginatedBookings.map((b) => (
                                <tr key={b.id} className="transition-colors hover:bg-white/40">
                                  <td className="py-2 pr-2 whitespace-nowrap">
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
                                    {b.people > 1 && (
                                      <div className="text-[9.5px] text-slate-500">
                                        {b.people} people
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    <div className="font-medium text-slate-900">
                                      {b.flat}
                                    </div>
                                    <div className="text-[9.5px] text-slate-500">
                                      {b.resident}
                                    </div>
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap">
                                    <span
                                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[9.5px] font-semibold ${statusBadgeClass(
                                        b.status
                                      )}`}
                                    >
                                      {b.status}
                                    </span>
                                  </td>
                                  <td className="py-2 px-2 whitespace-nowrap text-[10px] font-medium">
                                    {b.paymentStatus === "refunded" ? (
                                      <span className="text-[#c27803]">
                                        Refunded ₹{b.amount}
                                      </span>
                                    ) : b.paymentStatus === "due" ? (
                                      <span className="text-[#c27803]">
                                        ₹{b.amount} due
                                      </span>
                                    ) : (
                                      <span className="text-[#0f766e]">
                                        ₹{b.amount} paid
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 pl-2 text-right whitespace-nowrap">
                                    {b.status === "Pending" && (
                                      <button
                                        type="button"
                                        onClick={() => handleBookingStatusChange(b.id, "Confirmed")}
                                        className="mr-1.5 rounded-md bg-[#0d736a] px-2 py-1 text-[9.5px] font-semibold text-white hover:bg-[#0b5e57]"
                                      >
                                        Approve
                                      </button>
                                    )}
                                    {b.status === "Confirmed" && b.paymentStatus === "due" && (
                                      <button
                                        type="button"
                                        onClick={() => handleMarkPaid(b.id)}
                                        className="mr-2 rounded-md border border-slate-300/90 bg-white/80 px-2.5 py-1 text-[9.5px] font-semibold text-slate-800 shadow-sm hover:bg-white"
                                      >
                                        Mark Paid
                                      </button>
                                    )}
                                    {b.status !== "Cancelled" && (
                                      <button
                                        type="button"
                                        onClick={() => handleBookingStatusChange(b.id, "Cancelled")}
                                        className="text-[10px] font-semibold text-slate-900 hover:text-rose-700"
                                      >
                                        Cancel
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-600">
                          <span>
                            {rangeStart}–{rangeEnd} of {totalCount}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              className="inline-flex items-center gap-0.5 rounded-md border border-slate-300/80 bg-white/50 px-2 py-1 text-[10px] font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <ChevronLeft className="h-3 w-3" />
                              Previous
                            </button>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                              className="inline-flex items-center gap-0.5 rounded-md border border-slate-300/80 bg-white/50 px-2 py-1 text-[10px] font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              Next
                              <ChevronRight className="h-3 w-3" />
                            </button>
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
                    <div>
                      <button
                        type="button"
                        onClick={openAddModal}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d736a] px-3.5 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#0b5e57] active:scale-[0.98]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Amenity
                      </button>
                    </div>

                    {/* Amenities Empty State or List */}
                    {amenities.length === 0 ? (
                      <div className="mt-3 rounded-xl border border-dashed border-slate-300/80 bg-white/25 px-6 py-10 text-center">
                        <p className="text-[12.5px] font-bold text-slate-900">
                          No amenities yet
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Add the clubhouse, gym, pool or party hall.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {amenities.map((item) => {
                          const isSelected = selectedAmenity?.id === item.id;
                          const feeText = `Fee ₹${item.feePerBooking}${
                            item.chargePerPerson ? " / person" : ""
                          }`;
                          const depositText =
                            item.refundableDeposit > 0
                              ? ` + deposit ₹${item.refundableDeposit}`
                              : "";
                          const approvalText = item.needsApproval ? "Needs approval" : "Instant";

                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                handleOpenAmenityDetail(item);
                              }}
                              className={`cursor-pointer rounded-xl border px-3.5 py-3 transition ${
                                isSelected
                                  ? "border-[#0d736a]/70 bg-white/55 shadow-sm"
                                  : "border-slate-300/75 bg-white/30 hover:bg-white/50"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 truncate text-[12px] font-bold tracking-tight text-slate-900">
                                  {item.name}
                                </div>
                                <div
                                  className="flex shrink-0 items-center gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    aria-label={`Edit ${item.name}`}
                                    className="rounded p-1 text-slate-700 transition hover:bg-slate-200/70 hover:text-slate-950"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAmenity(item.id)}
                                    aria-label={`Delete ${item.name}`}
                                    className="rounded p-1 text-[#c81e2c] transition hover:bg-rose-100/80 hover:text-red-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <p className="mt-2 text-[10px] leading-relaxed text-slate-600">
                                {formatSlotsSummary(item.slots)} · {formatOpenDays(item.openDays)} ·{" "}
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
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Add / Edit Amenity Modal */}
            <AnimatePresence>
              {showAddModal && (
                <motion.div
                  key="amenity-modal-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-2.5 backdrop-blur-[1px]"
                  onClick={() => setShowAddModal(false)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ duration: 0.16 }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex max-h-[372px] w-full max-w-[430px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#f4f7f7] shadow-2xl"
                  >
                    <form
                      onSubmit={handleSaveAmenity}
                      className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3.5 [scrollbar-width:thin]"
                    >
                      {/* Modal Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-[14px] font-bold text-slate-900">
                            {editingId ? "Edit amenity" : "Add amenity"}
                          </h4>
                          <p className="mt-0.5 text-[9.5px] text-slate-500">
                            Times are India time. Changing slots doesn&apos;t affect bookings already made.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddModal(false)}
                          aria-label="Close modal"
                          className="rounded p-0.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Name & People per slot */}
                      <div className="mt-3 grid grid-cols-12 gap-2.5">
                        <div className="col-span-8">
                          <label className="mb-1 block text-[10px] font-bold text-slate-800">
                            Name
                          </label>
                          <input
                            type="text"
                            autoFocus
                            value={form.name}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, name: e.target.value }))
                            }
                            className="h-8 w-full rounded-lg border-2 border-[#0d736a] bg-white px-2.5 text-[11px] text-slate-900 focus:outline-none"
                          />
                        </div>
                        <div className="col-span-4">
                          <label className="mb-1 block text-[10px] font-bold text-slate-800">
                            People per slot
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={form.peoplePerSlot}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                peoplePerSlot: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2.5 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                          <p className="mt-0.5 text-[8.5px] text-slate-500">
                            1 for a hall
                          </p>
                        </div>
                      </div>

                      {/* Description (optional) */}
                      <div className="mt-2.5">
                        <label className="mb-1 block text-[10px] font-bold text-slate-800">
                          Description (optional)
                        </label>
                        <textarea
                          rows={2}
                          value={form.description}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                          className="w-full resize-none rounded-lg border border-slate-300 bg-white/70 px-2.5 py-1.5 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                        />
                      </div>

                      {/* Slots */}
                      <div className="mt-2.5">
                        <label className="mb-1 block text-[10px] font-bold text-slate-800">
                          Slots
                        </label>
                        <div className="space-y-1.5">
                          {form.slots.map((slot, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <input
                                type="time"
                                value={slot.start}
                                onChange={(e) =>
                                  handleSlotChange(idx, "start", e.target.value)
                                }
                                className="h-7 rounded-lg border border-slate-300 bg-white/80 px-2 text-[10.5px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                              />
                              <span className="text-[11px] text-slate-500">–</span>
                              <input
                                type="time"
                                value={slot.end}
                                onChange={(e) =>
                                  handleSlotChange(idx, "end", e.target.value)
                                }
                                className="h-7 rounded-lg border border-slate-300 bg-white/80 px-2 text-[10.5px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                              />
                              {form.slots.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSlot(idx)}
                                  aria-label="Remove slot"
                                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleAddSlot}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
                        >
                          <Plus className="h-3 w-3" />
                          Slot
                        </button>
                      </div>

                      {/* Open on */}
                      <div className="mt-2.5">
                        <label className="mb-1 block text-[10px] font-bold text-slate-800">
                          Open on
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {DAYS_OF_WEEK.map((day) => {
                            const active = form.openDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => handleToggleDay(day)}
                                className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                                  active
                                    ? "bg-[#0d736a] text-white"
                                    : "border border-slate-300 bg-white/70 text-slate-600 hover:bg-white"
                                }`}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Fee & Deposit */}
                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[10px] font-bold text-slate-800">
                            Fee per booking (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={form.feePerBooking}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                feePerBooking: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2.5 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-bold text-slate-800">
                            Refundable deposit (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={form.refundableDeposit}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                refundableDeposit: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2.5 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Charge fee per person toggle */}
                      <div className="mt-2.5">
                        <div className="flex items-center gap-2">
                          <ToggleSwitch
                            checked={form.chargePerPerson}
                            label="Charge fee per person"
                            onChange={(val) =>
                              setForm((prev) => ({ ...prev, chargePerPerson: val }))
                            }
                          />
                          <span className="text-[10.5px] font-medium text-slate-800">
                            Charge fee per person
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9px] text-slate-500">
                          {form.chargePerPerson
                            ? "Fee is multiplied by number of people booked."
                            : "Flat fee per booking, regardless of how many people."}
                        </p>
                      </div>

                      {/* Limits Row */}
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div>
                          <label className="mb-1 block text-[9.5px] font-bold text-slate-800">
                            Max per flat per week
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={form.maxPerFlatPerWeek}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                maxPerFlatPerWeek: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                          <p className="mt-0.5 text-[8.5px] text-slate-500">
                            Empty = no limit
                          </p>
                        </div>
                        <div>
                          <label className="mb-1 block text-[9.5px] font-bold text-slate-800">
                            Book up to (days ahead)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={form.bookUpToDays}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                bookUpToDays: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[9.5px] font-bold text-slate-800">
                            Cancel until (hours before)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={form.cancelUntilHours}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                cancelUntilHours: e.target.value,
                              }))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white/70 px-2 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Rules (optional) */}
                      <div className="mt-2.5">
                        <label className="mb-1 block text-[10px] font-bold text-slate-800">
                          Rules (optional)
                        </label>
                        <textarea
                          rows={2}
                          value={form.rules}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, rules: e.target.value }))
                          }
                          className="w-full resize-none rounded-lg border border-slate-300 bg-white/70 px-2.5 py-1.5 text-[11px] text-slate-900 focus:border-[#0d736a] focus:outline-none"
                        />
                      </div>

                      {/* Bottom Toggles */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <ToggleSwitch
                            checked={form.needsApproval}
                            label="Bookings need the office's approval"
                            onChange={(val) =>
                              setForm((prev) => ({ ...prev, needsApproval: val }))
                            }
                          />
                          <span className="text-[10px] font-medium text-slate-800">
                            Bookings need the office&apos;s approval
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ToggleSwitch
                            checked={form.openForBooking}
                            label="Open for booking"
                            onChange={(val) =>
                              setForm((prev) => ({ ...prev, openForBooking: val }))
                            }
                          />
                          <span className="text-[10px] font-medium text-slate-800">
                            Open for booking
                          </span>
                        </div>
                      </div>

                      {/* Save Button */}
                      <button
                        type="submit"
                        disabled={!form.name.trim()}
                        className="mt-3.5 w-full rounded-lg bg-[#0d736a] py-2 text-[11.5px] font-semibold text-white shadow-sm transition hover:bg-[#0b5e57] disabled:cursor-not-allowed disabled:bg-[#0d736a]/55"
                      >
                        Save
                      </button>
                    </form>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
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
                      {amenities.filter((a) => a.openForBooking).length === 0 ? (
                        <p className="pt-1 text-[11px] text-white/55">
                          No amenities to book yet.
                        </p>
                      ) : (
                        amenities
                          .filter((a) => a.openForBooking)
                          .map((item) => {
                            const firstSlot = item.slots[0];
                            const slotRange = firstSlot
                              ? `${firstSlot.start}–${firstSlot.end}`
                              : "06:00–07:00";
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleOpenAmenityDetail(item)}
                                className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:bg-white/[0.08] active:scale-[0.99]"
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
                              </button>
                            );
                          })
                      )}
                    </div>

                    {/* My bookings (only shown when bookings exist) */}
                    {bookings.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-[13px] font-semibold tracking-tight text-white">
                          My bookings
                        </h4>
                        <div className="mt-2 space-y-2">
                          {bookings.map((b) => (
                            <div
                              key={b.id}
                              className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-[11px] font-semibold text-white uppercase">
                                  {b.amenityName}
                                </span>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-semibold ${
                                    MOBILE_STATUS_BADGE[
                                      b.paymentStatus === "refunded"
                                        ? "Refunded"
                                        : b.status
                                    ] || MOBILE_STATUS_BADGE.Confirmed
                                  }`}
                                >
                                  {b.paymentStatus === "refunded"
                                    ? "Refunded"
                                    : b.status}
                                </span>
                              </div>
                              <div className="mt-1 text-[9px] text-white/65">
                                {b.flat} · {b.shortDate || b.dateLabel} · {b.slot}
                                {b.people > 1 ? ` · ${b.people} people` : ""}
                              </div>
                              <div className="mt-1 text-[9.5px] font-medium">
                                {b.paymentStatus === "due" ||
                                b.paymentStatus === "refunded" ? (
                                  <span className="text-[#f59e0b]">
                                    ₹{b.amount} due · pay to confirm your slot
                                  </span>
                                ) : (
                                  <span className="text-[#34d399]">Paid</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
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
                    <button
                      type="button"
                      onClick={() => {
                        clearTimers();
                        setPaymentStage("idle");
                        setUpiPin("");
                        setMobileView("list");
                      }}
                      aria-label="Back to amenities"
                      className="rounded p-0.5 text-white/90 hover:bg-white/10"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="truncate text-[13.5px] font-semibold tracking-tight text-white uppercase">
                      {selectedAmenity.name}
                    </span>
                  </div>

                  {/* Scrollable Booking Details */}
                  <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {selectedAmenity.description && (
                      <p className="text-[11px] leading-snug font-semibold text-white">
                        {selectedAmenity.description}
                      </p>
                    )}

                    <p
                      className={`${
                        selectedAmenity.description ? "mt-2" : ""
                      } text-[9.5px] leading-relaxed text-white/70`}
                    >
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
                      <div className="grid grid-cols-3 gap-1.5">
                        {mobileDateOptions.map((d) => {
                          const active = selectedDateIso === d.iso;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={() => setSelectedDateIso(d.iso)}
                              className={`rounded-lg py-1.5 text-[9.5px] font-semibold transition ${
                                active
                                  ? "bg-[#6ee2c5] text-[#06241d]"
                                  : "border border-white/10 bg-white/[0.04] text-white/85 hover:bg-white/[0.08]"
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Slot */}
                    <div className="mt-4">
                      <div className="mb-2 text-[11px] font-semibold text-white">
                        Slot
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                            (Number(selectedAmenity.peoplePerSlot) || 1) - booked
                          );
                          const disabled = !selectedDateIsOpen || past || left <= 0;
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={disabled}
                              onClick={() => setSelectedSlotIdx(idx)}
                              className={`rounded-lg border px-2.5 py-2 text-left transition ${
                                disabled
                                  ? "cursor-not-allowed border-white/10 bg-white/[0.02] text-white/35"
                                  : active
                                  ? "border-[#6ee2c5] bg-[#6ee2c5]/10 text-white"
                                  : "border-white/10 bg-white/[0.04] text-white/85 hover:bg-white/[0.08]"
                              }`}
                            >
                              <div className="text-[11px] font-bold">
                                {range}
                              </div>
                              <div
                                className={`mt-0.5 text-[8.5px] ${
                                  !selectedDateIsOpen || past
                                    ? "text-white/40"
                                    : left <= 0
                                    ? "text-rose-300/80"
                                    : "text-white/65"
                                }`}
                              >
                                {!selectedDateIsOpen
                                  ? "Closed"
                                  : past
                                  ? "Passed"
                                  : left <= 0
                                  ? "Full"
                                  : `${left} left`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* People Stepper */}
                    <div className="mt-4 flex items-center gap-3">
                      <span className="text-[11px] font-semibold text-white">
                        People
                      </span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={peopleCount <= 1 || !isSelectedSlotBookable}
                          onClick={() => setPeopleCount((c) => Math.max(1, c - 1))}
                          aria-label="Decrease people"
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.06] text-white/85 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[14px] text-center text-[11.5px] font-semibold text-white">
                          {peopleCount}
                        </span>
                        <button
                          type="button"
                          disabled={
                            selectedSlotIsPast ||
                            selectedSlotRemaining <= 0 ||
                            peopleCount >= selectedSlotRemaining
                          }
                          onClick={() =>
                            setPeopleCount((c) =>
                              Math.min(Math.max(1, selectedSlotRemaining), c + 1)
                            )
                          }
                          aria-label="Increase people"
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.06] text-white/85 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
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
                      value={bookingNote}
                      onChange={(e) => setBookingNote(e.target.value)}
                      placeholder="Note (optional)"
                      className="mt-2.5 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[10.5px] text-white placeholder-white/40 focus:border-[#6ee2c5]/70 focus:outline-none"
                    />

                    {/* Booking Error */}
                    {bookingError && (
                      <p className="mt-2 text-[10px] font-medium text-rose-300">
                        {bookingError}
                      </p>
                    )}

                    {/* Book CTA */}
                    <button
                      type="button"
                      disabled={!isSelectedSlotBookable}
                      onClick={handleBookClick}
                      className="mt-3 w-full rounded-xl bg-[#6ee2c5] py-2.5 text-[11.5px] font-semibold text-[#06241d] shadow-sm transition hover:bg-[#5cd8b9] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/45"
                    >
                      {!selectedDateIsOpen
                        ? "Closed on this day"
                        : selectedSlotIsPast
                        ? "Slot passed"
                        : selectedSlotRemaining <= 0
                        ? "Slot full"
                        : payableAmount > 0
                        ? `Book · ₹${payableAmount}`
                        : "Book slot"}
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
                  onClick={() => {
                    clearTimers();
                    setPaymentStage("idle");
                    setUpiPin("");
                  }}
                  className="absolute inset-0 z-30 flex flex-col justify-end bg-black/60 backdrop-blur-[1px]"
                >
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    onClick={(e) => e.stopPropagation()}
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
                        <button
                          type="button"
                          onClick={() => {
                            clearTimers();
                            setPaymentStage("idle");
                            setUpiPin("");
                          }}
                          aria-label="Close payment sheet"
                          className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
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
                      onClick={handleOpenPinScreen}
                      className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1a73e8] py-2.5 text-[12px] font-semibold text-white shadow-md transition hover:bg-[#1557b0] active:scale-[0.98]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Proceed to pay ₹{payableAmount}
                    </button>

                    {/* Footer Security Line */}
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-[8.5px] text-slate-400">
                      <Lock className="h-2.5 w-2.5" />
                      <span>Powered by</span>
                      <span className="font-bold tracking-wider text-slate-500">UPI</span>
                      <span>· 256-bit encrypted</span>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Realistic NPCI / UPI PIN Entry Screen */}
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
                      <button
                        type="button"
                        onClick={() => {
                          clearTimers();
                          setPaymentStage("gpay-sheet");
                          setUpiPin("");
                        }}
                        aria-label="Cancel PIN"
                        className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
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
                      <div className="text-[12px] font-bold">₹{payableAmount}.00</div>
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
                              transition={{ type: "spring", stiffness: 500, damping: 25 }}
                              className={`h-3 w-3 rounded-full ${
                                filled ? "bg-[#1b3c73]" : "bg-transparent"
                              }`}
                            />
                            <div
                              className={`h-[2px] w-7 rounded-full ${
                                i === upiPin.length ? "bg-[#1b3c73]" : "bg-slate-300"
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
                        Amenities. Tap any 4 digits or ✓ to demo.
                      </span>
                    </div>
                  </div>

                  {/* Numeric Keypad */}
                  <div className="grid grid-cols-3 bg-[#f1f3f4] px-2 pt-2 pb-4 text-center">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "submit"].map(
                      (key) => {
                        if (key === "back") {
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handlePinKey("back")}
                              aria-label="Backspace"
                              className="flex h-10 items-center justify-center rounded-lg text-[#1b3c73] active:bg-slate-200"
                            >
                              <Delete className="h-4 w-4" />
                            </button>
                          );
                        }
                        if (key === "submit") {
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handlePinKey("submit")}
                              aria-label="Confirm UPI PIN"
                              className="flex h-10 items-center justify-center active:opacity-80"
                            >
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1b3c73] text-white shadow">
                                <Check className="h-4 w-4 stroke-[3]" />
                              </span>
                            </button>
                          );
                        }
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handlePinKey(key)}
                            className="flex h-10 items-center justify-center rounded-lg text-[16px] font-semibold text-[#1b3c73] transition active:bg-slate-200"
                          >
                            {key}
                          </button>
                        );
                      }
                    )}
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
                      transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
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
                        transition={{ duration: 1.3, delay: 0.35, repeat: Infinity }}
                        className="absolute h-20 w-20 rounded-full bg-white/25"
                      />
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 18 }}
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
                        <span className="font-medium text-white">HDFC •••• 4821</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-blue-200">UPI txn ID</span>
                        <span className="font-mono font-semibold text-white">
                          {upiTxnId || "409281736421"}
                        </span>
                      </div>
                    </motion.div>
                  </div>

                  <button
                    type="button"
                    onClick={finishPaymentAndClose}
                    className="w-full max-w-[180px] rounded-full bg-white py-2 text-[11.5px] font-bold text-[#1a73e8] shadow-md transition hover:bg-blue-50 active:scale-95"
                  >
                    Done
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
