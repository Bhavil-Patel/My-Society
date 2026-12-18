import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Lock,
  Megaphone,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Vote,
} from "lucide-react";
import { MobilePhoneFrame, SocietyBadgeIcon } from "./DeviceFrames";

const DEFAULT_POLL = {
  question: "Upgrade Clubhouse Gym Equipment?",
  target: "All Residents • Tower A & B",
  options: [
    { id: "opt1", label: "Yes, upgrade cardio & weights", baseVotes: 42 },
    { id: "opt2", label: "Only replace broken machines", baseVotes: 18 },
    { id: "opt3", label: "Hold until next quarter", baseVotes: 9 },
  ],
};

const DEFAULT_NOTICE = {
  title: "Scheduled Water Tank Maintenance",
  category: "Maintenance",
  target: "All Towers • Urgent",
  body: "Water supply will be paused on Sunday, 20 Dec from 10:00 AM to 2:00 PM for overhead tank cleaning. Please store water in advance.",
};

export function PollNoticeSection({ mode = "poll" }) {
  const isPoll = mode === "poll";

  // Admin state
  const [pollQuestion, setPollQuestion] = useState(DEFAULT_POLL.question);
  const [pollOptions, setPollOptions] = useState(DEFAULT_POLL.options);
  const [noticeTitle, setNoticeTitle] = useState(DEFAULT_NOTICE.title);
  const [noticeCategory, setNoticeCategory] = useState(DEFAULT_NOTICE.category);
  const [noticeBody, setNoticeBody] = useState(DEFAULT_NOTICE.body);

  // Flow state: "idle" -> "sent" (lock screen notification) -> "opened" (app screen) -> "acted" (voted / acknowledged)
  const [stage, setStage] = useState("idle");
  const [vibrateKey, setVibrateKey] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);

  // Reset flow when switching between Poll and Notice radio buttons
  useEffect(() => {
    setStage("idle");
    setSelectedOption(null);
    setBookmarked(false);
  }, [mode]);

  const handleAdminSend = (e) => {
    e.preventDefault();
    setSelectedOption(null);
    setBookmarked(false);
    setStage("sent");
    setVibrateKey((k) => k + 1);
  };

  const handleTapNotification = () => {
    if (stage === "sent") {
      setStage("opened");
    }
  };

  const handleVote = (optId) => {
    setSelectedOption(optId);
    setStage("acted");
  };

  const handleAcknowledge = () => {
    setStage("acted");
  };

  const handleReset = () => {
    setStage("idle");
    setSelectedOption(null);
    setBookmarked(false);
  };

  const totalVotes = pollOptions.reduce(
    (sum, o) => sum + o.baseVotes + (stage === "acted" && selectedOption === o.id ? 1 : 0),
    0
  );

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
      {/* LEFT SECTION: Admin Panel */}
      <div className="lg:col-span-7">
        <div className="overflow-hidden rounded-2xl border border-[#8ff3e4]/20 bg-[#052326]/90 shadow-[0_24px_60px_rgba(0,12,15,0.55)] backdrop-blur-md">
          {/* Admin Header Bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#03191b] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0fa3a8]/20 text-[#8ff3e4]">
                {isPoll ? <Vote className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {isPoll ? "Admin Panel • Create & Send Poll" : "Admin Panel • Broadcast Notice"}
                </div>
                <div className="text-[11px] text-[#8ff3e4]/75">
                  Push real-time {isPoll ? "polls" : "notices"} directly to resident lock screens
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Admin Online
            </span>
          </div>

          {/* Admin Form */}
          <form onSubmit={handleAdminSend} className="space-y-4 p-5 sm:p-6">
            {isPoll ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#8ff3e4]">
                    Poll Question
                  </label>
                  <input
                    type="text"
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#021516]/80 px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#0fa3a8] focus:outline-none focus:ring-1 focus:ring-[#0fa3a8]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#8ff3e4]">
                    Poll Options
                  </label>
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-bold text-[#8ff3e4]">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => {
                            const next = [...pollOptions];
                            next[idx] = { ...opt, label: e.target.value };
                            setPollOptions(next);
                          }}
                          required
                          className="w-full rounded-xl border border-white/15 bg-[#021516]/80 px-3 py-2 text-xs text-white focus:border-[#0fa3a8] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#8ff3e4]">
                      Notice Title
                    </label>
                    <input
                      type="text"
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-[#021516]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#0fa3a8] focus:outline-none focus:ring-1 focus:ring-[#0fa3a8]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#8ff3e4]">
                      Category
                    </label>
                    <select
                      value={noticeCategory}
                      onChange={(e) => setNoticeCategory(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#021516] px-3 py-2.5 text-sm text-white focus:border-[#0fa3a8] focus:outline-none"
                    >
                      <option value="Maintenance">Maintenance</option>
                      <option value="Urgent">Urgent</option>
                      <option value="Event">Society Event</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#8ff3e4]">
                    Notice Message
                  </label>
                  <textarea
                    rows={3}
                    value={noticeBody}
                    onChange={(e) => setNoticeBody(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#021516]/80 px-3.5 py-2.5 text-xs leading-relaxed text-white focus:border-[#0fa3a8] focus:outline-none focus:ring-1 focus:ring-[#0fa3a8]"
                  />
                </div>
              </>
            )}

            {/* Audience & Send Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#021516]/60 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-white/80">
                <Users className="h-4 w-4 text-[#0fa3a8]" />
                <span>{isPoll ? DEFAULT_POLL.target : DEFAULT_NOTICE.target}</span>
              </div>

              <div className="flex items-center gap-2">
                {stage !== "idle" && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0fa3a8] to-[#0d9488] px-4 py-2 text-xs font-bold text-white shadow-[0_10px_25px_rgba(15,163,168,0.35)] transition hover:brightness-110 active:scale-95"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isPoll ? "Send Poll to Residents" : "Send Notice to Residents"}
                </button>
              </div>
            </div>

            {/* Flow Status Indicator */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-white/70">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "idle"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                1. Admin Sends
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "sent"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                2. Tap Lock Screen Notification
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "opened" || stage === "acted"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                3. {isPoll ? "Vote in App" : "Acknowledge Notice"}
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* RIGHT SECTION: User Mobile (Lock Screen -> Notification Tap -> App Action) */}
      <div className="flex flex-col items-center lg:col-span-5">
        <MobilePhoneFrame
          vibrateKey={vibrateKey}
          darkStatusBar={stage === "idle" || stage === "sent"}
        >
          <AnimatePresence mode="wait">
            {stage === "idle" || stage === "sent" ? (
              <motion.div
                key="lockscreen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.25 }}
                className="relative flex flex-1 flex-col text-white"
              >
                {/* Moody Bokeh Wallpaper (matches ResidentHomeScene) */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 18% 12%, rgba(234,179,8,0.28), transparent 42%), radial-gradient(circle at 48% 8%, rgba(34,197,94,0.22), transparent 40%), radial-gradient(circle at 82% 14%, rgba(239,68,68,0.24), transparent 42%), radial-gradient(circle at 22% 88%, rgba(59,130,246,0.24), transparent 45%), radial-gradient(circle at 78% 88%, rgba(245,158,11,0.22), transparent 45%), linear-gradient(180deg, #1b1918 0%, #0e0d0c 100%)",
                  }}
                />

                {/* Lock Icon & Clock */}
                <div className="relative z-10 mt-6 flex flex-col items-center text-center">
                  <Lock className="mb-1.5 h-4 w-4 text-white/75" />
                  <div className="text-5xl font-light tracking-tight text-[#f4ede4] tabular-nums">
                    11:40
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#d8cfc5]">
                    Fri, 18 Dec
                  </div>
                </div>

                {/* Lock Screen Notification */}
                <div className="relative z-10 mx-3 mt-7">
                  <AnimatePresence>
                    {stage === "sent" ? (
                      <motion.button
                        type="button"
                        onClick={handleTapNotification}
                        initial={{ opacity: 0, y: -18, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className="group w-full cursor-pointer rounded-[22px] border border-[#8ff3e4]/30 bg-[#1a1816]/95 p-3 text-left shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xl transition hover:border-[#8ff3e4]/60"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10a392]">
                            <SocietyBadgeIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-1 text-[11.5px]">
                              <span className="font-semibold text-[#ede4da]">
                                {isPoll ? "New Society Poll" : `Notice: ${noticeCategory}`}
                              </span>
                              <span className="text-[10px] text-[#b9afa5]">· now</span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#dcd3c9]">
                              {isPoll ? pollQuestion : noticeTitle}
                            </p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3a3531] text-white/90 transition group-hover:bg-[#0fa3a8]">
                            <ChevronDown className="h-3.5 w-3.5" />
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-[#0fa3a8]/20 py-1 text-[10px] font-semibold text-[#8ff3e4]">
                          <Sparkles className="h-3 w-3 animate-pulse" />
                          Tap notification to open in app
                        </div>
                      </motion.button>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="rounded-2xl border border-white/10 bg-white/5 px-3 py-4 text-center text-[11px] text-white/55 backdrop-blur-sm"
                      >
                        <Bell className="mx-auto mb-1.5 h-4 w-4 text-white/40" />
                        Waiting for admin to send {isPoll ? "a poll" : "a notice"}...
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Bottom Lock Screen Hint */}
                <div className="relative z-10 mt-auto pb-4 text-center">
                  <div className="mx-auto mb-2 h-1 w-20 rounded-full bg-white/30" />
                  <span className="text-[10px] tracking-wide text-white/55">
                    {stage === "sent" ? "Tap notification above" : "Swipe up to unlock"}
                  </span>
                </div>
              </motion.div>
            ) : (
              /* Opened Mobile App Screen */
              <motion.div
                key="app-screen"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="flex flex-1 flex-col bg-[#eef9f7] px-3.5 pt-2 pb-3.5 text-left text-slate-900"
              >
                {/* App Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <button
                    type="button"
                    onClick={() => setStage("sent")}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-[#0d9488]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{isPoll ? "Society Poll" : "Society Notice"}</span>
                  </button>
                  <span className="rounded-full bg-[#0d9488]/15 px-2 py-0.5 text-[9px] font-bold text-[#0b4a4d]">
                    A-101
                  </span>
                </div>

                {isPoll ? (
                  <div className="mt-3 flex flex-1 flex-col">
                    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[9px] font-bold text-teal-800">
                      <Vote className="h-2.5 w-2.5" />
                      Active Poll • Ends Sun
                    </span>
                    <h4 className="mt-2 text-sm font-extrabold leading-snug text-slate-900">
                      {pollQuestion}
                    </h4>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Tap an option below to cast your flat's vote.
                    </p>

                    <div className="mt-3.5 space-y-2.5">
                      {pollOptions.map((opt) => {
                        const votes =
                          opt.baseVotes + (stage === "acted" && selectedOption === opt.id ? 1 : 0);
                        const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                        const isSelected = selectedOption === opt.id;

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleVote(opt.id)}
                            className={`relative w-full overflow-hidden rounded-xl border p-2.5 text-left transition ${
                              isSelected
                                ? "border-[#0d9488] bg-white ring-2 ring-[#0d9488]/25"
                                : "border-slate-200 bg-white hover:border-[#0d9488]/50"
                            }`}
                          >
                            {stage === "acted" && (
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.55, ease: "easeOut" }}
                                className={`absolute inset-y-0 left-0 ${
                                  isSelected ? "bg-[#0d9488]/15" : "bg-slate-100"
                                }`}
                              />
                            )}
                            <div className="relative z-10 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-800">
                                {opt.label}
                              </span>
                              {stage === "acted" && (
                                <span className="shrink-0 text-[10px] font-bold text-[#0b4a4d]">
                                  {pct}%
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {stage === "acted" && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-auto flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200"
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          Vote Recorded!
                        </span>
                        <span className="text-[10px] font-medium text-emerald-600">
                          {totalVotes} votes
                        </span>
                      </motion.div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-1 flex-col">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[9.5px] font-bold text-amber-800">
                        {noticeCategory}
                      </span>
                      <span className="text-[9.5px] text-slate-500">18 Dec · 11:40 AM</span>
                    </div>

                    <h4 className="mt-2.5 text-sm font-extrabold leading-snug text-slate-900">
                      {noticeTitle}
                    </h4>

                    <div className="mt-2.5 rounded-xl border border-slate-200/80 bg-white p-3 text-[11px] leading-relaxed text-slate-600 shadow-sm">
                      {noticeBody}
                    </div>

                    <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
                      Issued by My Society Management
                    </div>

                    <div className="mt-auto space-y-2 pt-3">
                      {stage === "acted" ? (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Notice Acknowledged
                        </motion.div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAcknowledge}
                          className="w-full rounded-xl bg-[#0d9488] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b7e73] active:scale-95"
                        >
                          Acknowledge Notice
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setBookmarked((b) => !b)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${
                            bookmarked ? "fill-[#0d9488] text-[#0d9488]" : "text-slate-400"
                          }`}
                        />
                        {bookmarked ? "Saved to My Notices" : "Save Notice"}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </MobilePhoneFrame>
      </div>
    </div>
  );
}
