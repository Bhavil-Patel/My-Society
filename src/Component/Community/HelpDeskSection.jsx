import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Droplets,
  MoreHorizontal,
  ParkingCircle,
  Plus,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Volume2,
  Wrench,
  Zap,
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

const CATEGORY_ICONS = {
  Plumbing: Droplets,
  Electrical: Zap,
  Lift: ArrowUpDown,
  Security: Shield,
  Housekeeping: Building2,
  Parking: ParkingCircle,
  Noise: Volume2,
  Other: MoreHorizontal,
};

const STATUS_BADGE = {
  Open: "bg-amber-100 text-amber-800 border-amber-200",
  "In Progress": "bg-sky-100 text-sky-800 border-sky-200",
  Resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function HelpDeskSection() {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [adminTab, setAdminTab] = useState("complaints");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  const [category, setCategory] = useState("Plumbing");
  const [priority, setPriority] = useState("Urgent");
  const [issueText, setIssueText] = useState("");
  const [tickets, setTickets] = useState([]);
  const [submittedTicketId, setSubmittedTicketId] = useState(null);

  const visibleCategories = categories.filter((c) => c.shown);

  const handleToggleCategory = (id) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, shown: !c.shown } : c))
    );
    if (category === id) {
      const nextVisible = categories.find((c) => c.id !== id && c.shown);
      if (nextVisible) setCategory(nextVisible.id);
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

  const handleSubmitTicket = (e) => {
    e.preventDefault();
    if (!issueText.trim()) return;
    const chosenCat = categories.find((c) => c.id === category);
    const newId = `HD-${4090 + tickets.length}`;
    const newTicket = {
      id: newId,
      flat: "A-101",
      resident: "Bhavil Sagpariya",
      category: chosenCat ? chosenCat.name : category,
      title: issueText.trim(),
      priority,
      status: "Open",
      time: "Just now",
      isNew: true,
    };
    setTickets((prev) => [newTicket, ...prev.map((t) => ({ ...t, isNew: false }))]);
    setSubmittedTicketId(newId);
    setIssueText("");
  };

  const handleAdvanceStatus = (id) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus =
          t.status === "Open" ? "In Progress" : t.status === "In Progress" ? "Resolved" : "Resolved";
        return { ...t, status: nextStatus };
      })
    );
  };

  const handleReset = () => {
    setSubmittedTicketId(null);
    setIssueText("");
  };

  const activeUserTicket = tickets.find((t) => t.id === submittedTicketId);

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus =
      statusFilter === "All statuses" || ticket.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      ticket.title.toLowerCase().includes(q) ||
      ticket.id.toLowerCase().includes(q) ||
      ticket.flat.toLowerCase().includes(q) ||
      ticket.category.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
      {/* LEFT: User Mobile App (Raise HelpDesk Ticket) */}
      <div className="flex flex-col items-center lg:col-span-5">
        <MobilePhoneFrame darkStatusBar={false}>
          <div className="flex flex-1 flex-col bg-[#eef9f7] px-3.5 pt-2 pb-3.5 text-left text-slate-900">
            {/* App Header */}
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Helpdesk</span>
              </div>
              <span className="rounded-full bg-[#0d9488]/15 px-2 py-0.5 text-[9px] font-bold text-[#0b4a4d]">
                Flat A-101
              </span>
            </div>

            <AnimatePresence mode="wait">
              {!activeUserTicket ? (
                <motion.form
                  key="raise-form"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  onSubmit={handleSubmitTicket}
                  className="mt-3 flex flex-1 flex-col"
                >
                  <div className="text-xs font-extrabold text-slate-900">
                    Raise a Support Request
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Sent instantly to the Society Admin computer.
                  </p>

                  {/* Category Grid */}
                  <div className="mt-2.5">
                    <div className="mb-1 text-[9.5px] font-semibold text-slate-600">
                      Category
                    </div>
                    <div className="grid max-h-[116px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
                      {visibleCategories.map((cat) => {
                        const Icon = CATEGORY_ICONS[cat.name] || Wrench;
                        const active = category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCategory(cat.id)}
                            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                              active
                                ? "border-[#0d9488] bg-[#0d9488] text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#0d9488]/40"
                            }`}
                          >
                            <Icon className="h-3 w-3 shrink-0" />
                            <span className="truncate">{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Priority */}
                  <div className="mt-2.5">
                    <div className="mb-1 text-[9.5px] font-semibold text-slate-600">
                      Priority
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {["Normal", "Urgent"].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriority(p)}
                          className={`rounded-lg border py-1.5 text-[10px] font-bold transition ${
                            priority === p
                              ? p === "Urgent"
                                ? "border-rose-500 bg-rose-50 text-rose-700"
                                : "border-[#0d9488] bg-teal-50 text-[#0b4a4d]"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="mt-2.5">
                    <div className="mb-1 text-[9.5px] font-semibold text-slate-600">
                      Issue Description
                    </div>
                    <textarea
                      rows={3}
                      value={issueText}
                      onChange={(e) => setIssueText(e.target.value)}
                      placeholder="Describe your issue..."
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white p-2 text-[10.5px] leading-snug text-slate-800 placeholder-slate-400 focus:border-[#0d9488] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b7e73] active:scale-95"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit HelpDesk Ticket
                  </button>
                </motion.form>
              ) : (
                <motion.div
                  key="ticket-submitted"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 flex flex-1 flex-col"
                >
                  <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 text-center shadow-sm">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div className="mt-2 text-xs font-extrabold text-slate-900">
                      Ticket #{activeUserTicket.id} Raised
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Live on Society Admin Computer
                    </p>

                    <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-left">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-500">Category</span>
                        <span className="font-bold text-slate-800">{activeUserTicket.category}</span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-500">Live Status</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                            STATUS_BADGE[activeUserTicket.status]
                          }`}
                        >
                          {activeUserTicket.status}
                        </span>
                      </div>
                      <p className="mt-2 border-t border-slate-200/80 pt-1.5 text-[10px] text-slate-600">
                        {activeUserTicket.title}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Raise Another Ticket
                  </button>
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
            className="flex h-full min-h-0 flex-col overflow-y-auto p-5 text-left text-slate-900 [scrollbar-width:none] sm:p-6 [&::-webkit-scrollbar]:hidden"
            style={{
              background:
                "radial-gradient(circle at 0% 0%, #c8f1ea 0%, rgba(200,241,234,0) 46%), radial-gradient(circle at 100% 0%, #dbeafe 0%, rgba(219,234,254,0) 48%), radial-gradient(circle at 42% 100%, #e4f8eb 0%, rgba(228,248,235,0) 52%), #f3f9fa",
            }}
          >
            {/* Header */}
            <div>
              <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Helpdesk
              </h3>
              <p className="mt-0.5 text-[11.5px] text-slate-600 sm:text-xs">
                Residents&apos; complaints and requests. They get a notification when you reply or change the status.
              </p>
            </div>

            {/* Segmented Tabs: Complaints | Categories */}
            <div className="mt-4 inline-flex items-center rounded-xl border border-slate-200/70 bg-white/60 p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setAdminTab("complaints")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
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
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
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
                  className="mt-4"
                >
                  {/* Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search title or #number"
                      className="h-9 w-full max-w-[205px] rounded-xl border border-slate-300/70 bg-white/35 px-3 text-xs text-slate-800 placeholder-slate-500 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/70 focus:outline-none"
                    />

                    <div className="relative">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter complaints by status"
                        className="h-9 appearance-none rounded-xl border border-slate-300/70 bg-white/35 py-1.5 pr-8 pl-3 text-xs font-medium text-slate-800 backdrop-blur-sm transition focus:border-[#0d9488] focus:bg-white/70 focus:outline-none"
                      >
                        <option value="All statuses">All statuses</option>
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>

                  {/* Complaints List / Empty State */}
                  {filteredTickets.length === 0 ? (
                    <div className="mt-3.5 rounded-2xl border border-dashed border-slate-300/80 bg-white/25 px-6 py-11 text-center">
                      <p className="text-[13px] font-bold text-slate-900">
                        No complaints
                      </p>
                      <p className="mt-1 text-[11.5px] text-slate-600">
                        Residents raise them from the app&apos;s Community tab.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm backdrop-blur-sm">
                      <div className="grid grid-cols-12 border-b border-slate-200/70 bg-slate-50/70 px-3 py-2 text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                        <div className="col-span-5">Complaint &amp; #Number</div>
                        <div className="col-span-2">Flat</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-3 text-right">Action</div>
                      </div>

                      <div className="divide-y divide-slate-100">
                        <AnimatePresence initial={false}>
                          {filteredTickets.map((ticket) => (
                            <motion.div
                              key={ticket.id}
                              layout
                              initial={{ opacity: 0, y: -12, backgroundColor: "#d1fae5" }}
                              animate={{
                                opacity: 1,
                                y: 0,
                                backgroundColor: ticket.isNew ? "#ecfdf5" : "rgba(255,255,255,0.6)",
                              }}
                              transition={{ duration: 0.3 }}
                              className="grid grid-cols-12 items-center px-3 py-2.5 text-[10.5px]"
                            >
                              <div className="col-span-5 pr-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[10px] font-bold text-[#0b4a4d]">
                                    #{ticket.id}
                                  </span>
                                  {ticket.isNew && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[8px] font-bold text-white">
                                      <Sparkles className="h-2.5 w-2.5" />
                                      NEW
                                    </span>
                                  )}
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8.5px] font-semibold text-slate-600">
                                    {ticket.category}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate font-medium text-slate-800">
                                  {ticket.title}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1 text-[9px] text-slate-400">
                                  <Clock className="h-2.5 w-2.5" />
                                  <span>{ticket.time}</span>
                                </div>
                              </div>

                              <div className="col-span-2">
                                <div className="font-bold text-slate-800">{ticket.flat}</div>
                                <div className="truncate text-[9px] text-slate-500">{ticket.resident}</div>
                              </div>

                              <div className="col-span-2">
                                <span
                                  className={`inline-block rounded-full border px-2 py-0.5 text-[8.5px] font-bold ${
                                    STATUS_BADGE[ticket.status]
                                  }`}
                                >
                                  {ticket.status}
                                </span>
                              </div>

                              <div className="col-span-3 text-right">
                                {ticket.status !== "Resolved" ? (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceStatus(ticket.id)}
                                    className="rounded-lg bg-[#0d9488] px-2.5 py-1 text-[9.5px] font-bold text-white shadow-sm transition hover:bg-[#0b7e73] active:scale-95"
                                  >
                                    {ticket.status === "Open" ? "Assign Tech" : "Mark Resolved"}
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-emerald-600">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Done
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="tab-categories"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="mt-4"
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
        </ComputerMonitorFrame>
      </div>
    </div>
  );
}
