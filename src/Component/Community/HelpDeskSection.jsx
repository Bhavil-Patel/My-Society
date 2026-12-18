import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Droplets,
  HelpCircle,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { ComputerMonitorFrame, MobilePhoneFrame } from "./DeviceFrames";

const CATEGORIES = [
  { id: "Plumbing", icon: Droplets },
  { id: "Electrical", icon: Zap },
  { id: "Security", icon: Shield },
  { id: "Maintenance", icon: Wrench },
];

const INITIAL_TICKETS = [
  {
    id: "HD-4089",
    flat: "B-304",
    resident: "Priya Mehta",
    category: "Electrical",
    title: "Corridor LED flickering near lift",
    priority: "Normal",
    status: "In Progress",
    time: "2 hrs ago",
  },
  {
    id: "HD-4085",
    flat: "A-202",
    resident: "Rohan Patel",
    category: "Maintenance",
    title: "Basement parking sensor alignment",
    priority: "Normal",
    status: "Resolved",
    time: "Yesterday",
  },
];

const STATUS_BADGE = {
  Open: "bg-amber-100 text-amber-800 border-amber-200",
  "In Progress": "bg-sky-100 text-sky-800 border-sky-200",
  Resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function HelpDeskSection() {
  const [category, setCategory] = useState("Plumbing");
  const [priority, setPriority] = useState("Urgent");
  const [issueText, setIssueText] = useState("Kitchen sink pipe is leaking near the main valve");
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [submittedTicketId, setSubmittedTicketId] = useState(null);

  const handleSubmitTicket = (e) => {
    e.preventDefault();
    if (!issueText.trim()) return;
    const newId = `HD-${4090 + tickets.length}`;
    const newTicket = {
      id: newId,
      flat: "A-101",
      resident: "Bhavil Sagpariya",
      category,
      title: issueText.trim(),
      priority,
      status: "Open",
      time: "Just now",
      isNew: true,
    };
    setTickets((prev) => [newTicket, ...prev.map((t) => ({ ...t, isNew: false }))]);
    setSubmittedTicketId(newId);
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
    setTickets(INITIAL_TICKETS);
  };

  const activeUserTicket = tickets.find((t) => t.id === submittedTicketId);

  const openCount = tickets.filter((t) => t.status === "Open").length;
  const progressCount = tickets.filter((t) => t.status === "In Progress").length;
  const resolvedCount = tickets.filter((t) => t.status === "Resolved").length;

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
                <span>HelpDesk</span>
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
                    <div className="grid grid-cols-2 gap-1.5">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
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
                            <Icon className="h-3 w-3" />
                            <span>{cat.id}</span>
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
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white p-2 text-[10.5px] leading-snug text-slate-800 focus:border-[#0d9488] focus:outline-none"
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
          <div className="bg-gradient-to-br from-[#f5fcfb] via-[#f8fafc] to-[#ebf4ff] p-4 text-left text-slate-900 sm:p-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d9488] text-white shadow-sm">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                    Society Admin • HelpDesk Queue
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span>Incoming resident tickets sync in real time</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                      Live
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] text-slate-400">
                <Search className="h-3 w-3" />
                <span>Search flat or ticket...</span>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-amber-200/80 bg-white p-2.5 shadow-sm">
                <div className="text-[10px] font-medium text-slate-500">Open</div>
                <div className="mt-0.5 text-lg font-extrabold text-amber-600">{openCount}</div>
              </div>
              <div className="rounded-xl border border-sky-200/80 bg-white p-2.5 shadow-sm">
                <div className="text-[10px] font-medium text-slate-500">In Progress</div>
                <div className="mt-0.5 text-lg font-extrabold text-sky-600">{progressCount}</div>
              </div>
              <div className="rounded-xl border border-emerald-200/80 bg-white p-2.5 shadow-sm">
                <div className="text-[10px] font-medium text-slate-500">Resolved</div>
                <div className="mt-0.5 text-lg font-extrabold text-emerald-600">{resolvedCount}</div>
              </div>
            </div>

            {/* Tickets Table */}
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
              <div className="grid grid-cols-12 border-b border-slate-100 bg-slate-50 px-3 py-2 text-[9px] font-bold tracking-wider text-slate-400 uppercase">
                <div className="col-span-5">Ticket &amp; Issue</div>
                <div className="col-span-2">Flat</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-3 text-right">Admin Action</div>
              </div>

              <div className="divide-y divide-slate-100">
                <AnimatePresence initial={false}>
                  {tickets.map((ticket) => (
                    <motion.div
                      key={ticket.id}
                      layout
                      initial={{ opacity: 0, y: -16, backgroundColor: "#d1fae5" }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        backgroundColor: ticket.isNew ? "#ecfdf5" : "#ffffff",
                      }}
                      transition={{ duration: 0.35 }}
                      className="grid grid-cols-12 items-center px-3 py-2.5 text-[10.5px]"
                    >
                      <div className="col-span-5 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-[#0b4a4d]">
                            {ticket.id}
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
          </div>
        </ComputerMonitorFrame>
      </div>
    </div>
  );
}
