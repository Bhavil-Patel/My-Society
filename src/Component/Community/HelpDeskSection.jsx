import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  Home,
  Megaphone,
  Plus,
  Star,
  Ticket,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { ComputerMonitorFrame, MobilePhoneFrame } from "./DeviceFrames";

const INITIAL_CATEGORIES = [
  { id: "Plumbing", name: "Plumbing", shown: true },
  { id: "Electrical", name: "Electrical", shown: true },
  { id: "Lift", name: "Lift", shown: true },
  { id: "Security", name: "Security", shown: true },
  { id: "Housekeeping", name: "Housekeeping", shown: true },
  { id: "Parking", name: "Parking", shown: true },
  { id: "Noise", name: "Noise", shown: true },
  { id: "Other", name: "Other", shown: true },
];

const ASSIGNEES = ["Unassigned", "Aditi Makadiya", "kashish Jethwani"];

const STATUS_BADGE = {
  Open: "bg-[#dc000f] text-white border border-transparent",
  Closed: "bg-white/60 text-slate-700 border border-slate-300/90",
  "In Progress": "bg-sky-100 text-sky-800 border border-sky-200",
  Resolved: "bg-white/60 text-slate-700 border border-slate-300/90",
};

const MOBILE_STATUS_BADGE = {
  Open: "bg-[#5a2428] text-[#f4c0c3]",
  Closed: "bg-white/10 text-white/75",
  "In Progress": "bg-sky-500/20 text-sky-200",
  Resolved: "bg-[#235244] text-[#b4f2d8]",
};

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

const PAGE_SIZE = 9;

export function HelpDeskSection({ onSelectCommunity }) {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [adminTab, setAdminTab] = useState("complaints");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [page, setPage] = useState(1);

  const [mobileView, setMobileView] = useState("list"); // "list" | "new" | "detail"
  const [activeMobileTicketId, setActiveMobileTicketId] = useState(null);
  const [category, setCategory] = useState("Electrical");
  const [locationChoice, setLocationChoice] = useState("My Flat (A-101)");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDetails, setIssueDetails] = useState("");
  const [photoPreview, setPhotoPreview] = useState(null);
  const [mobileComment, setMobileComment] = useState("");
  const [ratingValue, setRatingValue] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const photoInputRef = useRef(null);

  const [tickets, setTickets] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [adminToast, setAdminToast] = useState(null);
  const [mobileNotif, setMobileNotif] = useState(null);

  useEffect(() => {
    if (!adminToast) return;
    const timer = setTimeout(() => setAdminToast(null), 3000);
    return () => clearTimeout(timer);
  }, [adminToast]);

  useEffect(() => {
    if (!mobileNotif) return;
    const timer = setTimeout(() => setMobileNotif(null), 4500);
    return () => clearTimeout(timer);
  }, [mobileNotif]);

  const notifyMobileIfNotViewing = (ticketId, title, body) => {
    if (mobileView === "detail" && activeMobileTicketId === ticketId) return;
    setMobileNotif({
      id: Date.now(),
      ticketId,
      title,
      body,
    });
  };

  const visibleCategories = categories.filter((c) => c.shown);

  const handleToggleCategory = (id) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, shown: !c.shown } : c))
    );
    if (category === id) {
      const nextVisible = categories.find((c) => c.id !== id && c.shown);
      setCategory(nextVisible ? nextVisible.id : "");
    }
  };

  const handleRenameCategory = (id, value) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: value } : c))
    );
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const exists = categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) return;
    setCategories((prev) => [
      ...prev,
      { id: `${trimmed}-${Date.now()}`, name: trimmed, shown: true },
    ]);
    setNewCategoryName("");
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitTicket = (e) => {
    e.preventDefault();
    const title = issueTitle.trim();
    if (!title) return;
    const chosenCat = categories.find((c) => c.id === category && c.shown);
    if (!chosenCat) return;
    const maxId = tickets.reduce((max, t) => Math.max(max, Number(t.id) || 0), 0);
    const newId = maxId + 1;
    const isCommonArea = locationChoice === "Common Area";
    const newTicket = {
      id: newId,
      title,
      category: chosenCat ? chosenCat.name : category,
      location: isCommonArea ? "Common area" : "Flat",
      flat: "A-101",
      resident: "Bhavil Sagpariya",
      description: issueDetails.trim() || title,
      attachment: photoPreview,
      status: "Open",
      assigned: "Unassigned",
      updated: "Just now",
      timeline: [],
      isNew: true,
    };
    setTickets((prev) => [newTicket, ...prev.map((t) => ({ ...t, isNew: false }))]);
    setPage(1);
    setIssueTitle("");
    setIssueDetails("");
    setPhotoPreview(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
    setMobileView("list");
  };

  const handleMobileAddComment = () => {
    const trimmed = mobileComment.trim();
    if (!activeMobileTicketId || !trimmed) return;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== activeMobileTicketId) return t;
        return {
          ...t,
          updated: "Just now",
          timeline: [
            ...t.timeline,
            {
              id: `res-c-${Date.now()}`,
              type: "reply",
              author: t.resident,
              text: trimmed,
              time: "Just now",
            },
          ],
        };
      })
    );
    setMobileComment("");
  };

  const handleStatusChange = (id, nextStatus, author = "Society office") => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          status: nextStatus,
          updated: "Just now",
          timeline: [
            ...t.timeline,
            {
              id: `st-${Date.now()}`,
              type: "status",
              author,
              text: `Status: ${nextStatus}`,
              time: "Just now",
            },
          ],
        };
      })
    );
    if (author === "Society office") {
      notifyMobileIfNotViewing(
        id,
        `Complaint #${id} updated`,
        `Status changed to ${nextStatus}`
      );
    }
  };

  const handleAssigneeChange = (id, nextAssignee) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          assigned: nextAssignee,
          updated: "Just now",
          timeline: [
            ...t.timeline,
            {
              id: `as-${Date.now()}`,
              type: "status",
              text:
                nextAssignee === "Unassigned"
                  ? "Unassigned complaint"
                  : `Assigned to ${nextAssignee}`,
              time: "Just now",
            },
          ],
        };
      })
    );
    notifyMobileIfNotViewing(
      id,
      `Complaint #${id} updated`,
      nextAssignee === "Unassigned"
        ? "Complaint unassigned"
        : `Assigned to ${nextAssignee}`
    );
  };

  const handleSendReply = (markResolved = false) => {
    const trimmed = replyText.trim();
    if (!selectedTicketId || (!trimmed && !markResolved)) return;

    const targetTicketId = selectedTicketId;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== targetTicketId) return t;
        const newEntries = [];
        if (trimmed) {
          newEntries.push({
            id: `rep-${Date.now()}`,
            type: "reply",
            author: "Society office",
            text: trimmed,
            time: "Just now",
          });
        }
        if (markResolved) {
          newEntries.push({
            id: `res-${Date.now() + 1}`,
            type: "status",
            author: "Society office",
            text: "Status: Resolved",
            time: "Just now",
          });
        }
        return {
          ...t,
          status: markResolved ? "Resolved" : t.status,
          updated: "Just now",
          timeline: [...t.timeline, ...newEntries],
        };
      })
    );
    setReplyText("");
    if (markResolved) {
      setAdminToast("Marked resolved");
      notifyMobileIfNotViewing(
        targetTicketId,
        `Complaint #${targetTicketId} resolved`,
        trimmed
          ? `Society office: ${trimmed}`
          : "Society office marked your complaint as Resolved."
      );
    } else if (trimmed) {
      notifyMobileIfNotViewing(
        targetTicketId,
        `New message on #${targetTicketId}`,
        `Society office: ${trimmed}`
      );
    }
  };

  const handleCloseAndRate = () => {
    if (!activeMobileTicketId) return;
    const comment = ratingComment.trim();
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== activeMobileTicketId) return t;
        const newEntries = [
          {
            id: `rate-${Date.now()}`,
            type: "status",
            author: t.resident,
            text: "Status: Closed",
            time: "Just now",
          },
        ];
        if (comment) {
          newEntries.push({
            id: `rate-c-${Date.now() + 1}`,
            type: "reply",
            author: t.resident,
            text: comment,
            time: "Just now",
          });
        }
        return {
          ...t,
          status: "Closed",
          rating: ratingValue > 0 ? ratingValue : t.rating,
          updated: "Just now",
          timeline: [...t.timeline, ...newEntries],
        };
      })
    );
    setRatingValue(0);
    setHoverRating(0);
    setRatingComment("");
  };

  const handleReopenTicket = () => {
    if (!activeMobileTicketId) return;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== activeMobileTicketId) return t;
        return {
          ...t,
          status: "Open",
          updated: "Just now",
          timeline: [
            ...t.timeline,
            {
              id: `reopen-${Date.now()}`,
              type: "status",
              author: t.resident,
              text: "Status: Open",
              time: "Just now",
            },
          ],
        };
      })
    );
    setRatingValue(0);
    setHoverRating(0);
    setRatingComment("");
  };

  const activeMobileTicket = tickets.find((t) => t.id === activeMobileTicketId);
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId);

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus =
      statusFilter === "All statuses" || ticket.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      ticket.title.toLowerCase().includes(q) ||
      String(ticket.id).toLowerCase().includes(q) ||
      `#${ticket.id}`.includes(q) ||
      ticket.flat.toLowerCase().includes(q) ||
      ticket.category.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const totalCount = filteredTickets.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedTickets = filteredTickets.slice(startIndex, startIndex + PAGE_SIZE);
  const rangeStart = totalCount === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalCount);

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
      {/* LEFT: User Mobile App (Helpdesk) */}
      <div className="flex flex-col items-center lg:col-span-5">
        <MobilePhoneFrame darkStatusBar={true}>
          <div
            className="relative flex flex-1 min-h-0 flex-col pt-7 text-left text-white"
            style={MOBILE_BG_STYLE}
          >
            {/* Incoming Notification Banner (when complaint is not open on mobile) */}
            <AnimatePresence>
              {mobileNotif && (
                <motion.div
                  key={mobileNotif.id}
                  initial={{ opacity: 0, y: -24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  onClick={() => {
                    setActiveMobileTicketId(mobileNotif.ticketId);
                    setMobileView("detail");
                    setMobileNotif(null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setActiveMobileTicketId(mobileNotif.ticketId);
                      setMobileView("detail");
                      setMobileNotif(null);
                    }
                  }}
                  className="absolute inset-x-2.5 top-7 z-40 flex cursor-pointer items-start gap-2 rounded-2xl border border-[#6ee2c5]/30 bg-[#0b2320]/95 p-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)] backdrop-blur-md"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#6ee2c5]/20 text-[#6ee2c5]">
                    <Bell className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[10px] font-bold text-white">
                        {mobileNotif.title}
                      </span>
                      <span className="shrink-0 text-[8px] text-white/45">now</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-white/75">
                      {mobileNotif.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileNotif(null);
                    }}
                    className="shrink-0 rounded p-0.5 text-white/45 transition hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {mobileView === "list" && (
                <motion.div
                  key="mobile-list"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-1 min-h-0 flex-col"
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

                  {/* Body */}
                  <div className="flex flex-1 min-h-0 flex-col overflow-y-auto px-3 pt-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {/* Sub-tabs */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {COMMUNITY_PILLS.map((pill) => {
                        const active = pill.id === "helpdesk";
                        return (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => onSelectCommunity?.(pill.id)}
                            className={`cursor-pointer rounded-lg py-1.5 text-center text-[9.5px] font-medium transition ${
                              active
                                ? "bg-[#6ee2c5] text-[#06241d] font-semibold"
                                : "border border-white/[0.08] bg-white/[0.05] text-white/85 hover:bg-white/[0.1] hover:text-white"
                            }`}
                          >
                            {pill.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Raise A Complaint CTA */}
                    <button
                      type="button"
                      onClick={() => setMobileView("new")}
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6ee2c5] py-2 text-[11px] font-semibold text-[#06241d] shadow-sm transition hover:bg-[#5cd8b9] active:scale-[0.98]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Raise A Complaint
                    </button>

                    {/* Complaints List */}
                    <div className="mt-3 space-y-2.5">
                      {tickets.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-3 py-8 text-center">
                          <p className="text-[11px] font-semibold text-white/80">
                            No complaints yet
                          </p>
                          <p className="mt-1 text-[9.5px] text-white/45">
                            Tap &ldquo;+ Raise A Complaint&rdquo; to report an issue.
                          </p>
                        </div>
                      ) : (
                        tickets.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setActiveMobileTicketId(t.id);
                              setMobileView("detail");
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#122625]/70 px-3 py-2.5 text-left transition hover:bg-[#173231]/80 active:scale-[0.99]"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[11.5px] font-semibold text-white">
                                #{t.id} {t.title}
                              </div>
                              <div className="mt-0.5 truncate text-[9.5px] text-white/55">
                                {t.category} ·{" "}
                                {t.location === "Common area" ? "Common area" : t.flat} ·{" "}
                                {t.updated}
                              </div>
                              <span
                                className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[8.5px] font-medium ${
                                  MOBILE_STATUS_BADGE[t.status] || MOBILE_STATUS_BADGE.Open
                                }`}
                              >
                                {t.status}
                              </span>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/50" />
                          </button>
                        ))
                      )}
                    </div>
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

              {mobileView === "new" && (
                <motion.form
                  key="mobile-new"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 14 }}
                  transition={{ duration: 0.16 }}
                  onSubmit={handleSubmitTicket}
                  className="flex flex-1 min-h-0 flex-col"
                >
                  {/* Header */}
                  <div className="flex items-center gap-2.5 border-b border-white/[0.06] bg-[#08342a]/70 px-3.5 py-2.5">
                    <button
                      type="button"
                      aria-label="Back to complaints"
                      onClick={() => setMobileView("list")}
                      className="text-white/90 transition hover:text-white"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="text-[14px] font-semibold text-white">
                      New complaint
                    </span>
                  </div>

                  {/* Form Body */}
                  <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto px-3.5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {/* Category */}
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                        Category
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {visibleCategories.map((cat) => {
                          const active = category === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setCategory(cat.id)}
                              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${
                                active
                                  ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
                                  : "border border-white/[0.08] bg-white/[0.06] text-white/90 hover:bg-white/[0.1]"
                              }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Where */}
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                        Where
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {["My Flat (A-101)", "Common Area"].map((loc) => {
                          const active = locationChoice === loc;
                          return (
                            <button
                              key={loc}
                              type="button"
                              onClick={() => setLocationChoice(loc)}
                              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${
                                active
                                  ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
                                  : "border border-white/[0.08] bg-white/[0.06] text-white/90 hover:bg-white/[0.1]"
                              }`}
                            >
                              {loc}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* What's wrong? */}
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                        What&apos;s wrong?
                      </div>
                      <input
                        type="text"
                        required
                        value={issueTitle}
                        onChange={(e) => setIssueTitle(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/35 focus:border-[#6ee2c5]/70 focus:outline-none"
                      />
                    </div>

                    {/* Details (optional) */}
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                        Details (optional)
                      </div>
                      <textarea
                        rows={2}
                        value={issueDetails}
                        onChange={(e) => setIssueDetails(e.target.value)}
                        className="w-full resize-none rounded-lg border border-white/10 bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/35 focus:border-[#6ee2c5]/70 focus:outline-none"
                      />
                    </div>

                    {/* Photos (optional) */}
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                        Photos (optional)
                      </div>
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/30 text-white/80 transition hover:border-[#6ee2c5]/50 hover:text-white"
                      >
                        {photoPreview ? (
                          <img
                            src={photoPreview}
                            alt="Selected complaint"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="mt-auto w-full rounded-lg bg-[#6ee2c5] py-2.5 text-[11px] font-semibold text-[#06241d] shadow-sm transition hover:bg-[#5cd8b9] active:scale-[0.98]"
                    >
                      Raise Complaint
                    </button>
                  </div>
                  <div className="mx-auto mt-1 mb-2 h-1 w-20 rounded-full bg-white/30" />
                </motion.form>
              )}

              {mobileView === "detail" && activeMobileTicket && (
                <motion.div
                  key="mobile-detail"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 14 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-1 min-h-0 flex-col"
                >
                  {/* Header */}
                  <div className="flex items-center gap-2.5 border-b border-white/[0.06] bg-[#08342a]/70 px-3.5 py-2.5">
                    <button
                      type="button"
                      aria-label="Back to complaints"
                      onClick={() => {
                        setMobileView("list");
                        setMobileComment("");
                      }}
                      className="text-white/90 transition hover:text-white"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="text-[14px] font-semibold text-white">
                      Complaint #{activeMobileTicket.id}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 min-h-0 flex-col overflow-y-auto px-3.5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <span
                      className={`w-fit rounded-full px-2 py-0.5 text-[8.5px] font-medium ${
                        MOBILE_STATUS_BADGE[activeMobileTicket.status] ||
                        MOBILE_STATUS_BADGE.Open
                      }`}
                    >
                      {activeMobileTicket.status}
                    </span>

                    <h4 className="mt-2 text-[14px] font-bold leading-snug text-white">
                      {activeMobileTicket.title}
                    </h4>

                    <p className="mt-1 text-[9.5px] text-white/60">
                      {activeMobileTicket.category} ·{" "}
                      {activeMobileTicket.location === "Common area"
                        ? "Common area"
                        : activeMobileTicket.flat}{" "}
                      · {activeMobileTicket.updated}
                    </p>

                    {activeMobileTicket.description &&
                      activeMobileTicket.description !== activeMobileTicket.title && (
                        <p className="mt-2 text-[10px] leading-relaxed text-white/80">
                          {activeMobileTicket.description}
                        </p>
                      )}

                    {activeMobileTicket.attachment && (
                      <img
                        src={activeMobileTicket.attachment}
                        alt="Complaint attachment"
                        className="mt-2.5 h-20 w-20 rounded-xl border border-white/10 object-cover"
                      />
                    )}

                    <div className="my-3 h-px w-full bg-white/10" />

                    {/* Updates */}
                    <h5 className="text-[12px] font-semibold text-white">Updates</h5>

                    {activeMobileTicket.timeline.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {activeMobileTicket.timeline.map((entry) => (
                          <div
                            key={entry.id}
                            className="border-l-2 border-[#4cc9b0] pl-2.5 py-0.5"
                          >
                            <div className="text-[8.5px] text-white/55">
                              {entry.author || "Society office"} · {entry.time}
                            </div>
                            <p className="mt-0.5 text-[10.5px] font-semibold text-white">
                              {entry.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Is it fixed? Rate the work card (shown when Resolved) */}
                    {activeMobileTicket.status === "Resolved" && (
                      <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
                        <div className="text-[11px] font-semibold text-white">
                          Is it fixed? Rate the work
                        </div>

                        {/* 5-Star Rating */}
                        <div
                          className="mt-2 flex items-center gap-1.5"
                          onMouseLeave={() => setHoverRating(0)}
                        >
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= (hoverRating || ratingValue);
                            return (
                              <button
                                key={star}
                                type="button"
                                aria-label={`Rate ${star} out of 5 stars`}
                                onMouseEnter={() => setHoverRating(star)}
                                onClick={() => setRatingValue(star)}
                                className="transition hover:scale-110 active:scale-95"
                              >
                                <Star
                                  className={`h-5 w-5 transition ${
                                    active
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-white/55"
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          value={ratingComment}
                          onChange={(e) => setRatingComment(e.target.value)}
                          placeholder="Comment (optional)"
                          className="mt-2.5 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-[10px] text-white placeholder-white/40 focus:border-[#6ee2c5]/70 focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={handleCloseAndRate}
                          className={`mt-2 w-full rounded-lg py-2 text-[10.5px] font-semibold transition active:scale-[0.98] ${
                            ratingValue > 0
                              ? "bg-[#6ee2c5] text-[#06241d] hover:bg-[#5cd8b9]"
                              : "bg-[#3f857b] text-[#0d2824] hover:bg-[#49968b]"
                          }`}
                        >
                          Close And Rate
                        </button>

                        <button
                          type="button"
                          onClick={handleReopenTicket}
                          className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 py-2 text-[10.5px] font-semibold text-white transition hover:bg-white/[0.08] active:scale-[0.98]"
                        >
                          Not Fixed – Reopen
                        </button>
                      </div>
                    )}

                    {activeMobileTicket.status === "Closed" ? (
                      activeMobileTicket.rating > 0 && (
                        <p className="mt-4 text-center text-[11.5px] font-medium text-white/90">
                          You rated {activeMobileTicket.rating}/5
                        </p>
                      )
                    ) : (
                      <>
                        {/* Add a comment */}
                        <input
                          type="text"
                          value={mobileComment}
                          onChange={(e) => setMobileComment(e.target.value)}
                          placeholder="Add a comment"
                          className="mt-2.5 w-full rounded-lg border border-white/10 bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/40 focus:border-[#6ee2c5]/70 focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={handleMobileAddComment}
                          className={`mt-2 w-full rounded-lg border py-2 text-[10.5px] font-medium transition ${
                            mobileComment.trim()
                              ? "border-[#6ee2c5]/50 bg-[#6ee2c5]/20 text-[#6ee2c5] hover:bg-[#6ee2c5]/30"
                              : "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]"
                          }`}
                        >
                          Send
                        </button>

                        {activeMobileTicket.status !== "Resolved" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(
                                activeMobileTicket.id,
                                "Closed",
                                activeMobileTicket.resident
                              )
                            }
                            className="mt-2 w-full rounded-lg bg-[#8c3b3f] py-2 text-[10.5px] font-semibold text-white transition hover:bg-[#9f4449] active:scale-[0.98]"
                          >
                            Close Complaint
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <div className="mx-auto mt-1 mb-2 h-1 w-20 rounded-full bg-white/30" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MobilePhoneFrame>
      </div>

      {/* RIGHT: Computer Admin Panel */}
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
                  Helpdesk
                </h3>
                <p className="mt-0.5 text-[10.5px] text-slate-600 sm:text-[11px]">
                  Residents&apos; complaints and requests. They get a notification when you reply or change the status.
                </p>
              </div>

              {/* Segmented Tabs: Complaints | Categories */}
              <div className="mt-3 inline-flex w-fit items-center rounded-lg border border-slate-200/70 bg-white/60 p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setAdminTab("complaints")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                    adminTab === "complaints"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Complaints
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab("categories")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold transition ${
                    adminTab === "categories"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Categories
                </button>
              </div>

              <AnimatePresence mode="wait">
                {adminTab === "complaints" ? (
                  <motion.div
                    key="tab-complaints"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="mt-3"
                  >
                    {/* Filter Bar */}
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Search title or #number"
                        className="h-8 w-full max-w-[180px] rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] text-slate-800 placeholder-slate-500 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/75 focus:outline-none"
                      />

                      <div className="relative">
                        <select
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                          }}
                          aria-label="Filter complaints by status"
                          className="h-8 appearance-none rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/75 focus:outline-none"
                        >
                          <option value="All statuses">All statuses</option>
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      </div>
                    </div>

                    {/* Complaints Table / Empty State */}
                    {totalCount === 0 ? (
                      <div className="mt-3 rounded-xl border border-dashed border-slate-300/80 bg-white/25 px-6 py-10 text-center">
                        <p className="text-[12.5px] font-bold text-slate-900">
                          No complaints
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Residents raise them from the app&apos;s Community tab.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="mt-2.5 overflow-x-auto rounded-xl border border-slate-300/60 bg-white/35 backdrop-blur-sm">
                          <table className="w-full min-w-[540px] border-collapse text-left">
                            <thead>
                              <tr className="border-b border-slate-300/60 text-[10px] font-bold text-slate-900">
                                <th className="w-8 py-2 pl-3 pr-1">#</th>
                                <th className="py-2 px-2">Complaint</th>
                                <th className="w-16 py-2 px-2">Flat</th>
                                <th className="w-20 py-2 px-2">Status</th>
                                <th className="w-28 py-2 px-2">Assigned</th>
                                <th className="w-28 py-2 pl-2 pr-3">Updated</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-300/50 text-[10.5px]">
                              {paginatedTickets.map((ticket) => (
                                <tr
                                  key={ticket.id}
                                  onClick={() => setSelectedTicketId(ticket.id)}
                                  className={`cursor-pointer transition-colors hover:bg-white/60 ${
                                    selectedTicketId === ticket.id
                                      ? "bg-white/75"
                                      : ticket.isNew
                                      ? "bg-emerald-50/70"
                                      : ""
                                  }`}
                                >
                                  <td className="py-2 pl-3 pr-1 font-medium text-slate-700">
                                    {ticket.id}
                                  </td>
                                  <td className="py-2 px-2">
                                    <div className="font-semibold text-slate-900 leading-tight">
                                      {ticket.title}
                                    </div>
                                    <div className="mt-0.5 text-[9.5px] text-slate-500">
                                      {ticket.category} · {ticket.location}
                                    </div>
                                  </td>
                                  <td className="py-2 px-2 font-medium text-slate-800 whitespace-nowrap">
                                    {ticket.flat}
                                  </td>
                                  <td className="py-2 px-2">
                                    <span
                                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold leading-none ${
                                        STATUS_BADGE[ticket.status] || STATUS_BADGE.Open
                                      }`}
                                    >
                                      {ticket.status}
                                    </span>
                                  </td>
                                  <td className="py-2 px-2 text-slate-700 whitespace-nowrap">
                                    {ticket.assigned && ticket.assigned !== "Unassigned"
                                      ? ticket.assigned
                                      : "—"}
                                  </td>
                                  <td className="py-2 pl-2 pr-3 text-slate-500 whitespace-nowrap">
                                    {ticket.updated}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="mt-2.5 flex items-center justify-between text-[10.5px] text-slate-600">
                          <span>
                            {rangeStart}–{rangeEnd} of {totalCount}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              className={`inline-flex items-center gap-0.5 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                                safePage <= 1
                                  ? "cursor-not-allowed border-slate-300/60 bg-white/25 text-slate-400"
                                  : "border-slate-300/80 bg-white/60 text-slate-700 hover:bg-white"
                              }`}
                            >
                              <ChevronLeft className="h-3 w-3" />
                              Previous
                            </button>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                              className={`inline-flex items-center gap-0.5 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                                safePage >= totalPages
                                  ? "cursor-not-allowed border-slate-300/60 bg-white/25 text-slate-400"
                                  : "border-slate-300/80 bg-white/60 text-slate-700 hover:bg-white"
                              }`}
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
                    key="tab-categories"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="mt-3"
                  >
                    <div className="max-w-md space-y-2">
                      {categories.map((cat) => (
                        <div key={cat.id} className="flex items-center gap-3">
                          <input
                            type="text"
                            value={cat.name}
                            onChange={(e) => handleRenameCategory(cat.id, e.target.value)}
                            className="h-8 flex-1 rounded-lg border border-slate-300/70 bg-white/30 px-2.5 text-xs font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/70 focus:outline-none"
                          />
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cat.shown}
                            onClick={() => handleToggleCategory(cat.id)}
                            className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-700"
                          >
                            <span
                              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                                cat.shown ? "bg-[#0e7c7b]" : "bg-slate-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                                  cat.shown ? "translate-x-3.5" : "translate-x-0.5"
                                }`}
                              />
                            </span>
                            <span className="w-11 text-left">
                              {cat.shown ? "Shown" : "Hidden"}
                            </span>
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={handleAddCategory}
                        className="flex items-center gap-2.5 pt-1"
                      >
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="New category"
                          className="h-8 flex-1 rounded-lg border border-slate-300/70 bg-white/30 px-2.5 text-xs text-slate-800 placeholder-slate-500 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/70 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!newCategoryName.trim()}
                          className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-white transition ${
                            newCategoryName.trim()
                              ? "bg-[#0e7c7b] shadow-sm hover:bg-[#0b6968]"
                              : "cursor-not-allowed bg-[#72adaa]"
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </form>

                      <p className="pt-1 text-[10.5px] text-slate-600">
                        Hidden categories can&apos;t be chosen for new complaints; existing ones keep theirs.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Slide-over Complaint Detail Drawer */}
            <AnimatePresence>
              {selectedTicket && (
                <div className="absolute inset-0 z-20 flex justify-end">
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => {
                      setSelectedTicketId(null);
                      setReplyText("");
                    }}
                    className="absolute inset-0 bg-slate-900/40"
                  />

                  {/* Drawer Panel */}
                  <motion.aside
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ type: "spring", stiffness: 360, damping: 34 }}
                    className="relative z-10 flex h-full w-[66%] max-w-[390px] flex-col overflow-y-auto bg-[#e9f1f0] shadow-2xl [scrollbar-width:thin] sm:w-[58%]"
                  >
                    {/* Drawer Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-slate-300/60 px-4 py-3">
                      <div className="min-w-0">
                        <h4 className="truncate text-[13px] font-bold text-slate-900">
                          #{selectedTicket.id} {selectedTicket.title}
                        </h4>
                        <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                          {selectedTicket.category} · {selectedTicket.location} ·{" "}
                          {selectedTicket.flat} · raised by {selectedTicket.resident} on{" "}
                          {selectedTicket.updated}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close complaint details"
                        onClick={() => {
                          setSelectedTicketId(null);
                          setReplyText("");
                        }}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#0e7c7b] text-[#0e7c7b] transition hover:bg-[#0e7c7b] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Drawer Body */}
                    <div className="flex flex-1 flex-col gap-3 px-4 py-3">
                      <p className="text-[11px] text-slate-800">
                        {selectedTicket.description}
                      </p>

                      {selectedTicket.attachment && (
                        <img
                          src={selectedTicket.attachment}
                          alt="Complaint attachment"
                          className="h-20 w-20 rounded-lg border border-slate-200 object-cover shadow-sm"
                        />
                      )}

                      {/* Status & Assignee Controls */}
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="relative">
                          <select
                            aria-label="Change complaint status"
                            value={selectedTicket.status}
                            onChange={(e) =>
                              handleStatusChange(selectedTicket.id, e.target.value)
                            }
                            className="h-8 appearance-none rounded-lg border border-slate-300/90 bg-white/40 py-1 pr-6 pl-2.5 text-[10.5px] font-medium text-slate-800 focus:border-[#0e7c7b] focus:outline-none"
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Closed">Closed</option>
                          </select>
                          <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                        </div>

                        <div className="relative">
                          <select
                            aria-label="Assign complaint"
                            value={selectedTicket.assigned}
                            onChange={(e) =>
                              handleAssigneeChange(selectedTicket.id, e.target.value)
                            }
                            className="h-8 appearance-none rounded-lg border border-slate-300/90 bg-white/40 py-1 pr-6 pl-2.5 text-[10.5px] font-medium text-slate-800 focus:border-[#0e7c7b] focus:outline-none"
                          >
                            {ASSIGNEES.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                        </div>
                      </div>

                      {selectedTicket.rating > 0 && (
                        <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-900">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span>Rated {selectedTicket.rating}/5</span>
                        </div>
                      )}

                      {/* Timeline */}
                      <div className="pt-0.5">
                        <h5 className="text-[11.5px] font-bold text-slate-900">
                          Timeline
                        </h5>
                        {selectedTicket.timeline.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {selectedTicket.timeline.map((entry) => (
                              <div
                                key={entry.id}
                                className="border-l-2 border-[#4ea89d] pl-2.5 py-0.5"
                              >
                                <div className="text-[9px] text-slate-500">
                                  {entry.author || "Society office"} · {entry.time}
                                </div>
                                <p className="mt-0.5 text-[10px] font-medium text-slate-900">
                                  {entry.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Reply Composer */}
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Reply to the resident"
                        className="w-full rounded-lg border border-slate-300/80 bg-white/30 px-2.5 py-2 text-[10.5px] text-slate-800 placeholder-slate-500 focus:border-[#0e7c7b] focus:bg-white/70 focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSendReply(false)}
                          className={`rounded-lg px-3 py-1.5 text-[10.5px] font-semibold text-white transition ${
                            replyText.trim()
                              ? "bg-[#0e7c7b] shadow-sm hover:bg-[#0b6968]"
                              : "bg-[#6baea9] hover:bg-[#5c9e99]"
                          }`}
                        >
                          Send Reply
                        </button>
                        {selectedTicket.status !== "Resolved" &&
                          selectedTicket.status !== "Closed" && (
                            <button
                              type="button"
                              onClick={() => handleSendReply(true)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50"
                            >
                              Reply And Mark Resolved
                            </button>
                          )}
                      </div>
                    </div>
                  </motion.aside>
                </div>
              )}
            </AnimatePresence>

            {/* Admin Toast Notification */}
            <AnimatePresence>
              {adminToast && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute top-3 right-3 z-30 flex items-center gap-2 rounded-lg bg-[#062417] px-3.5 py-2 text-[11px] font-medium text-[#86efac] shadow-lg ring-1 ring-emerald-500/20"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />
                  <span>{adminToast}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ComputerMonitorFrame>
      </div>
    </div>
  );
}
