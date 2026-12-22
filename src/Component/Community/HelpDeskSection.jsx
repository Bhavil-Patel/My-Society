import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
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

const DEMO_COMPLAINT = {
  id: 1,
  category: "Plumbing",
  locationChoice: "My Flat (A-101)",
  location: "Flat",
  flat: "A-101",
  resident: "Bhavil Sagpariya",
  title: "Kitchen sink tap leaking",
  details: "Continuous dripping under the sink since morning. Please send a plumber.",
  assignee: "Aditi Makadiya",
  adminFirstMessage: "Our plumber will visit your flat by 5:00 pm today.",
  residentReply: "Sure, I will be at home after 4:30 pm.",
  adminReply: "Plumber fixed the washer and checked for leaks.",
  rating: 5,
  ratingComment: "Quick fix, thank you!",
};

const TOTAL_STEPS = 7;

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

export function HelpDeskSection({ onSelectCommunity }) {
  const [adminTab] = useState("complaints");
  const [searchQuery] = useState("");
  const [statusFilter] = useState("All statuses");

  // Mobile state
  const [mobileView, setMobileView] = useState("list"); // "list" | "new" | "detail"
  const [activeMobileTicketId, setActiveMobileTicketId] = useState(null);
  const [category, setCategory] = useState("Electrical");
  const [locationChoice, setLocationChoice] = useState("My Flat (A-101)");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDetails, setIssueDetails] = useState("");
  const [mobileComment, setMobileComment] = useState("");
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [mobileNotif, setMobileNotif] = useState(null);

  // Admin state
  const [tickets, setTickets] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [adminToast, setAdminToast] = useState(null);

  // Flow status indicator: "idle" | "raised" | "resolved" | "closed"
  const [stage, setStage] = useState("idle");

  // 6-step sequential scroll-driven animation state
  const scrollTrackRef = useRef(null);
  const mobileFormRef = useRef(null);
  const mobileDetailRef = useRef(null);
  const adminDrawerRef = useRef(null);
  const stepTimersRef = useRef([]);
  const stepIntervalsRef = useRef([]);
  const isAnimatingRef = useRef(false);
  const currentStepRef = useRef(0);
  const pendingStepRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start start", "end end"],
  });

  const [helpStep, setHelpStep] = useState(0); // 0..6
  const [autoStep, setAutoStep] = useState("idle");

  const visibleCategories = useMemo(
    () => INITIAL_CATEGORIES.filter((c) => c.shown),
    []
  );

  // Pre-built ticket snapshots for clean transitions
  const openTicket = useMemo(
    () => ({
      id: DEMO_COMPLAINT.id,
      title: DEMO_COMPLAINT.title,
      category: DEMO_COMPLAINT.category,
      location: DEMO_COMPLAINT.location,
      flat: DEMO_COMPLAINT.flat,
      resident: DEMO_COMPLAINT.resident,
      description: DEMO_COMPLAINT.details,
      attachment: null,
      status: "Open",
      assigned: "Unassigned",
      updated: "Just now",
      timeline: [],
      isNew: true,
    }),
    []
  );

  const messagedTicket = useMemo(
    () => ({
      ...openTicket,
      status: "Open",
      assigned: DEMO_COMPLAINT.assignee,
      isNew: false,
      timeline: [
        {
          id: "as-demo",
          type: "status",
          author: "Society office",
          text: `Assigned to ${DEMO_COMPLAINT.assignee}`,
          time: "Just now",
        },
        {
          id: "msg-demo",
          type: "reply",
          author: "Society office",
          text: DEMO_COMPLAINT.adminFirstMessage,
          time: "Just now",
        },
      ],
    }),
    [openTicket]
  );

  const residentRepliedTicket = useMemo(
    () => ({
      ...messagedTicket,
      timeline: [
        ...messagedTicket.timeline,
        {
          id: "res-msg-demo",
          type: "reply",
          author: DEMO_COMPLAINT.resident,
          text: DEMO_COMPLAINT.residentReply,
          time: "Just now",
        },
      ],
    }),
    [messagedTicket]
  );

  const resolvedTicket = useMemo(
    () => ({
      ...residentRepliedTicket,
      status: "Resolved",
      timeline: [
        ...residentRepliedTicket.timeline,
        {
          id: "rep-demo",
          type: "reply",
          author: "Society office",
          text: DEMO_COMPLAINT.adminReply,
          time: "Just now",
        },
        {
          id: "res-demo",
          type: "status",
          author: "Society office",
          text: "Status: Resolved",
          time: "Just now",
        },
      ],
    }),
    [residentRepliedTicket]
  );

  const closedTicket = useMemo(
    () => ({
      ...resolvedTicket,
      status: "Closed",
      rating: DEMO_COMPLAINT.rating,
      timeline: [
        ...resolvedTicket.timeline,
        {
          id: "rate-demo",
          type: "status",
          author: DEMO_COMPLAINT.resident,
          text: "Status: Closed",
          time: "Just now",
        },
        {
          id: "rate-c-demo",
          type: "reply",
          author: DEMO_COMPLAINT.resident,
          text: DEMO_COMPLAINT.ratingComment,
          time: "Just now",
        },
      ],
    }),
    [resolvedTicket]
  );

  const clearStepTimers = useCallback(() => {
    stepTimersRef.current.forEach((id) => clearTimeout(id));
    stepTimersRef.current = [];
    stepIntervalsRef.current.forEach((id) => clearInterval(id));
    stepIntervalsRef.current = [];
  }, []);

  const getStepFromProgress = (p) => {
    if (p < 0.05) return 0;
    if (p < 0.16) return 1; // 1st scroll: tap Raise A Complaint & open form
    if (p < 0.30) return 2; // 2nd scroll: fill complaint form automatically
    if (p < 0.44) return 3; // 3rd scroll: submit complaint & show on admin
    if (p < 0.59) return 4; // 4th scroll: admin opens, assigns & just sends a message
    if (p < 0.72) return 5; // 5th scroll: resident taps notification & reads message
    if (p < 0.86) return 6; // 6th scroll: admin sends final reply & marks resolved
    return 7;               // 7th scroll: resident rates 5/5, comments & closes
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
    setHelpStep(nextStep);
  }, []);

  const finishCurrentStep = useCallback(() => {
    isAnimatingRef.current = false;
    const pending = pendingStepRef.current;
    const current = currentStepRef.current;
    if (pending !== null && pending !== current) {
      const nextStep = current + Math.sign(pending - current);
      pendingStepRef.current = pending === nextStep ? null : pending;
      currentStepRef.current = nextStep;
      setHelpStep(nextStep);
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
    setHelpStep(initialStep);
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

    const clearForm = () => {
      setCategory("Electrical");
      setLocationChoice("My Flat (A-101)");
      setIssueTitle("");
      setIssueDetails("");
    };

    const fillFormInstant = () => {
      setCategory(DEMO_COMPLAINT.category);
      setLocationChoice(DEMO_COMPLAINT.locationChoice);
      setIssueTitle(DEMO_COMPLAINT.title);
      setIssueDetails(DEMO_COMPLAINT.details);
    };

    const showFirstMessageNotif = () => {
      setMobileNotif({
        id: "demo-message-notif",
        ticketId: DEMO_COMPLAINT.id,
        title: `New message on #${DEMO_COMPLAINT.id}`,
        body: `Society office: ${DEMO_COMPLAINT.adminFirstMessage}`,
      });
    };

    if (helpStep === 0) {
      isAnimatingRef.current = false;
      setAutoStep("idle");
      setMobileView("list");
      setActiveMobileTicketId(null);
      clearForm();
      setMobileComment("");
      setRatingValue(0);
      setRatingComment("");
      setMobileNotif(null);
      setTickets([]);
      setSelectedTicketId(null);
      setReplyText("");
      setAdminToast(null);
      setStage("idle");
      finishCurrentStep();
    } else if (helpStep === 1) {
      // Step 1: tap Raise A Complaint & open form
      isAnimatingRef.current = true;
      clearForm();
      setMobileComment("");
      setRatingValue(0);
      setRatingComment("");
      setMobileNotif(null);
      setTickets([]);
      setSelectedTicketId(null);
      setReplyText("");
      setAdminToast(null);
      setStage("idle");
      setMobileView("list");
      setAutoStep("tap-raise");
      schedule(() => {
        setMobileView("new");
        setAutoStep("form-open");
        if (mobileFormRef.current) mobileFormRef.current.scrollTop = 0;
        schedule(() => finishCurrentStep(), 600);
      }, 700);
    } else if (helpStep === 2) {
      // Step 2: automatically fill the complaint form
      isAnimatingRef.current = true;
      clearForm();
      setTickets([]);
      setSelectedTicketId(null);
      setReplyText("");
      setAdminToast(null);
      setMobileNotif(null);
      setStage("idle");
      setMobileView("new");
      if (mobileFormRef.current) mobileFormRef.current.scrollTop = 0;

      setAutoStep("pick-category");
      schedule(() => {
        setCategory(DEMO_COMPLAINT.category);
        schedule(() => {
          setAutoStep("pick-location");
          setLocationChoice(DEMO_COMPLAINT.locationChoice);
          schedule(() => {
            setAutoStep("typing-title");
            typeFast(DEMO_COMPLAINT.title, setIssueTitle, 38, () => {
              schedule(() => {
                setAutoStep("typing-details");
                if (mobileFormRef.current) {
                  mobileFormRef.current.scrollTo({
                    top: mobileFormRef.current.scrollHeight * 0.55,
                    behavior: "smooth",
                  });
                }
                typeFast(DEMO_COMPLAINT.details, setIssueDetails, 24, () => {
                  schedule(() => {
                    if (mobileFormRef.current) {
                      mobileFormRef.current.scrollTo({
                        top: mobileFormRef.current.scrollHeight,
                        behavior: "smooth",
                      });
                    }
                    setAutoStep("form-filled");
                    schedule(() => finishCurrentStep(), 650);
                  }, 250);
                });
              }, 220);
            });
          }, 500);
        }, 550);
      }, 450);
    } else if (helpStep === 3) {
      // Step 3: submit complaint -> appears live on Admin Computer
      isAnimatingRef.current = true;
      fillFormInstant();
      setTickets([]);
      setSelectedTicketId(null);
      setReplyText("");
      setAdminToast(null);
      setMobileNotif(null);
      setMobileView("new");
      setAutoStep("tap-submit");
      schedule(() => {
        if (mobileFormRef.current) {
          mobileFormRef.current.scrollTop = mobileFormRef.current.scrollHeight;
        }
      }, 30);
      schedule(() => {
        setTickets([openTicket]);
        setMobileView("list");
        setActiveMobileTicketId(DEMO_COMPLAINT.id);
        setStage("raised");
        setAutoStep("raised");
        schedule(() => finishCurrentStep(), 850);
      }, 750);
    } else if (helpStep === 4) {
      // Step 4: Admin opens ticket, assigns staff & sends first message (stays Open)
      isAnimatingRef.current = true;
      fillFormInstant();
      setMobileView("list");
      setActiveMobileTicketId(DEMO_COMPLAINT.id);
      setMobileNotif(null);
      setAdminToast(null);
      setRatingValue(0);
      setRatingComment("");
      setReplyText("");
      setSelectedTicketId(null);
      setTickets([openTicket]);
      setStage("raised");
      setAutoStep("admin-click-row");

      schedule(() => {
        setSelectedTicketId(DEMO_COMPLAINT.id);
        setAutoStep("admin-assign");
        schedule(() => {
          setTickets([
            {
              ...openTicket,
              isNew: false,
              assigned: DEMO_COMPLAINT.assignee,
              timeline: [
                {
                  id: "as-demo",
                  type: "status",
                  author: "Society office",
                  text: `Assigned to ${DEMO_COMPLAINT.assignee}`,
                  time: "Just now",
                },
              ],
            },
          ]);
          if (adminDrawerRef.current) {
            adminDrawerRef.current.scrollTo({
              top: adminDrawerRef.current.scrollHeight,
              behavior: "smooth",
            });
          }
          schedule(() => {
            setAutoStep("admin-typing-reply");
            typeFast(DEMO_COMPLAINT.adminFirstMessage, setReplyText, 24, () => {
              schedule(() => {
                setAutoStep("admin-click-send");
                if (adminDrawerRef.current) {
                  adminDrawerRef.current.scrollTo({
                    top: adminDrawerRef.current.scrollHeight,
                    behavior: "smooth",
                  });
                }
                schedule(() => {
                  setReplyText("");
                  setTickets([messagedTicket]);
                  showFirstMessageNotif();
                  setStage("messaged");
                  setAutoStep("messaged");
                  schedule(() => finishCurrentStep(), 950);
                }, 650);
              }, 240);
            });
          }, 420);
        }, 650);
      }, 650);
    } else if (helpStep === 5) {
      // Step 5: Resident taps message notification, reads it & sends a reply
      isAnimatingRef.current = true;
      setAdminToast(null);
      setReplyText("");
      setMobileComment("");
      setSelectedTicketId(DEMO_COMPLAINT.id);
      setTickets([messagedTicket]);
      setMobileView("list");
      setActiveMobileTicketId(DEMO_COMPLAINT.id);
      setRatingValue(0);
      setRatingComment("");
      setStage("messaged");
      showFirstMessageNotif();
      setAutoStep("tap-notif");

      schedule(() => {
        setMobileNotif(null);
        setMobileView("detail");
        setAutoStep("detail-open");
        schedule(() => {
          if (mobileDetailRef.current) {
            mobileDetailRef.current.scrollTo({
              top: mobileDetailRef.current.scrollHeight,
              behavior: "smooth",
            });
          }
          setAutoStep("mobile-typing-comment");
          typeFast(DEMO_COMPLAINT.residentReply, setMobileComment, 28, () => {
            schedule(() => {
              setAutoStep("mobile-tap-send");
              schedule(() => {
                setMobileComment("");
                setTickets([residentRepliedTicket]);
                if (mobileDetailRef.current) {
                  mobileDetailRef.current.scrollTo({
                    top: mobileDetailRef.current.scrollHeight,
                    behavior: "smooth",
                  });
                }
                if (adminDrawerRef.current) {
                  adminDrawerRef.current.scrollTo({
                    top: adminDrawerRef.current.scrollHeight,
                    behavior: "smooth",
                  });
                }
                schedule(() => finishCurrentStep(), 850);
              }, 650);
            }, 240);
          });
        }, 300);
      }, 850);
    } else if (helpStep === 6) {
      // Step 6: Admin sends final reply & marks resolved (live update on mobile)
      isAnimatingRef.current = true;
      setAdminToast(null);
      setMobileNotif(null);
      setMobileComment("");
      setRatingValue(0);
      setRatingComment("");
      setReplyText("");
      setSelectedTicketId(DEMO_COMPLAINT.id);
      setTickets([residentRepliedTicket]);
      setMobileView("detail");
      setActiveMobileTicketId(DEMO_COMPLAINT.id);
      setStage("messaged");
      setAutoStep("admin-typing-reply");

      schedule(() => {
        if (adminDrawerRef.current) {
          adminDrawerRef.current.scrollTo({
            top: adminDrawerRef.current.scrollHeight,
            behavior: "smooth",
          });
        }
      }, 40);

      typeFast(DEMO_COMPLAINT.adminReply, setReplyText, 24, () => {
        schedule(() => {
          setAutoStep("admin-click-resolve");
          if (adminDrawerRef.current) {
            adminDrawerRef.current.scrollTo({
              top: adminDrawerRef.current.scrollHeight,
              behavior: "smooth",
            });
          }
          schedule(() => {
            setReplyText("");
            setTickets([resolvedTicket]);
            setAdminToast("Marked resolved");
            setStage("resolved");
            setAutoStep("resolved");
            schedule(() => {
              if (mobileDetailRef.current) {
                mobileDetailRef.current.scrollTo({
                  top: mobileDetailRef.current.scrollHeight,
                  behavior: "smooth",
                });
              }
            }, 120);
            schedule(() => {
              setAdminToast(null);
              finishCurrentStep();
            }, 1050);
          }, 700);
        }, 260);
      });
    } else if (helpStep === 7) {
      // Step 7: Resident rates 5 stars, comments & closes complaint
      isAnimatingRef.current = true;
      setAdminToast(null);
      setMobileNotif(null);
      setReplyText("");
      setSelectedTicketId(DEMO_COMPLAINT.id);
      setTickets([resolvedTicket]);
      setMobileView("detail");
      setActiveMobileTicketId(DEMO_COMPLAINT.id);
      setRatingValue(0);
      setRatingComment("");
      setStage("resolved");
      setAutoStep("rating-stars");

      schedule(() => {
        if (mobileDetailRef.current) {
          mobileDetailRef.current.scrollTop = mobileDetailRef.current.scrollHeight;
        }
      }, 40);

      let star = 0;
      const starIv = setInterval(() => {
        star += 1;
        setRatingValue(star);
        if (star >= DEMO_COMPLAINT.rating) {
          clearInterval(starIv);
          stepIntervalsRef.current = stepIntervalsRef.current.filter((x) => x !== starIv);
          schedule(() => {
            setAutoStep("typing-rating-comment");
            typeFast(DEMO_COMPLAINT.ratingComment, setRatingComment, 32, () => {
              schedule(() => {
                setAutoStep("tap-close-rate");
                schedule(() => {
                  setTickets([closedTicket]);
                  setRatingValue(0);
                  setRatingComment("");
                  setStage("closed");
                  setAutoStep("done");
                  if (mobileDetailRef.current) {
                    mobileDetailRef.current.scrollTo({
                      top: mobileDetailRef.current.scrollHeight,
                      behavior: "smooth",
                    });
                  }
                  if (adminDrawerRef.current) {
                    adminDrawerRef.current.scrollTo({
                      top: adminDrawerRef.current.scrollHeight,
                      behavior: "smooth",
                    });
                  }
                  schedule(() => finishCurrentStep(), 950);
                }, 700);
              }, 260);
            });
          }, 260);
        }
      }, 180);
      stepIntervalsRef.current.push(starIv);
    }

    return () => {
      clearStepTimers();
    };
  }, [
    helpStep,
    openTicket,
    messagedTicket,
    residentRepliedTicket,
    resolvedTicket,
    closedTicket,
    clearStepTimers,
    finishCurrentStep,
  ]);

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
  const rangeStart = totalCount === 0 ? 0 : 1;
  const rangeEnd = totalCount;

  return (
    <div ref={scrollTrackRef} className="relative min-h-[340vh]">
      <div className="sticky top-0 flex min-h-screen items-center py-12">
        <div className="w-full space-y-4">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
            {/* LEFT: User Mobile App (Helpdesk) */}
            <div className="flex flex-col items-center lg:col-span-5">
              <MobilePhoneFrame darkStatusBar={true}>
                <div
                  className="relative flex flex-1 min-h-0 flex-col pt-7 text-left text-white"
                  style={MOBILE_BG_STYLE}
                >
                  {/* Incoming Notification Banner */}
                  <AnimatePresence>
                    {mobileNotif && (
                      <motion.div
                        key={mobileNotif.id}
                        initial={{ opacity: 0, y: -24, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.96 }}
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className={`pointer-events-none absolute inset-x-2.5 top-7 z-40 flex items-start gap-2 rounded-2xl border bg-[#0b2320]/95 p-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)] backdrop-blur-md transition ${
                          autoStep === "tap-notif"
                            ? "scale-[0.98] border-[#3de0c6] ring-2 ring-[#3de0c6]/70"
                            : "border-[#6ee2c5]/30"
                        }`}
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
                        <TapPulse active={autoStep === "tap-notif"} />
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
                                      ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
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
                            tabIndex={-1}
                            className={`pointer-events-none relative mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6ee2c5] py-2 text-[11px] font-semibold text-[#06241d] shadow-sm transition ${
                              autoStep === "tap-raise"
                                ? "scale-[0.96] ring-2 ring-[#3de0c6] ring-offset-1 ring-offset-[#0b3c32]"
                                : ""
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Raise A Complaint
                            <TapPulse active={autoStep === "tap-raise"} />
                          </button>

                          {/* Complaints List */}
                          <div className="mt-3 space-y-2.5">
                            {tickets.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-3 py-8 text-center">
                                <p className="text-[11px] font-semibold text-white/80">
                                  No complaints yet
                                </p>
                                <p className="mt-1 text-[9.5px] text-white/45">
                                  Scroll to watch a complaint raised automatically.
                                </p>
                              </div>
                            ) : (
                              tickets.map((t) => (
                                <motion.div
                                  key={t.id}
                                  initial={{ opacity: 0, y: 8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#122625]/70 px-3 py-2.5 text-left"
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
                                </motion.div>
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
                        onSubmit={(e) => e.preventDefault()}
                        className="flex flex-1 min-h-0 flex-col"
                      >
                        {/* Header */}
                        <div className="flex items-center gap-2.5 border-b border-white/[0.06] bg-[#08342a]/70 px-3.5 py-2.5">
                          <span className="text-white/90">
                            <ArrowLeft className="h-4 w-4" />
                          </span>
                          <span className="text-[14px] font-semibold text-white">
                            New complaint
                          </span>
                        </div>

                        {/* Form Body */}
                        <div
                          ref={mobileFormRef}
                          className="flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto px-3.5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                          {/* Category */}
                          <div>
                            <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                              Category
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {visibleCategories.map((cat) => {
                                const active = category === cat.id;
                                const isPickingThis =
                                  autoStep === "pick-category" &&
                                  cat.id === DEMO_COMPLAINT.category;
                                return (
                                  <button
                                    key={cat.id}
                                    type="button"
                                    tabIndex={-1}
                                    className={`pointer-events-none relative rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${
                                      active
                                        ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
                                        : "border border-white/[0.08] bg-white/[0.06] text-white/90"
                                    } ${
                                      isPickingThis
                                        ? "scale-[0.96] ring-2 ring-[#3de0c6]"
                                        : ""
                                    }`}
                                  >
                                    {cat.name}
                                    <TapPulse active={isPickingThis} />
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
                                const isPickingThis =
                                  autoStep === "pick-location" &&
                                  loc === DEMO_COMPLAINT.locationChoice;
                                return (
                                  <button
                                    key={loc}
                                    type="button"
                                    tabIndex={-1}
                                    className={`pointer-events-none relative rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition ${
                                      active
                                        ? "bg-[#6ee2c5] font-semibold text-[#06241d]"
                                        : "border border-white/[0.08] bg-white/[0.06] text-white/90"
                                    } ${
                                      isPickingThis ? "ring-2 ring-[#3de0c6]" : ""
                                    }`}
                                  >
                                    {loc}
                                    <TapPulse active={isPickingThis} />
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
                              readOnly
                              value={issueTitle}
                              placeholder="Briefly describe the issue"
                              className={`w-full rounded-lg bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/35 transition focus:outline-none ${
                                autoStep === "typing-title"
                                  ? "border-2 border-[#3de0c6] bg-black/40 shadow-[0_0_0_2px_rgba(61,224,198,0.18)]"
                                  : "border border-white/10"
                              }`}
                            />
                          </div>

                          {/* Details (optional) */}
                          <div>
                            <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                              Details (optional)
                            </div>
                            <textarea
                              rows={2}
                              readOnly
                              value={issueDetails}
                              placeholder="Add more context…"
                              className={`w-full resize-none rounded-lg bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/35 transition focus:outline-none ${
                                autoStep === "typing-details"
                                  ? "border-2 border-[#3de0c6] bg-black/40 shadow-[0_0_0_2px_rgba(61,224,198,0.18)]"
                                  : "border border-white/10"
                              }`}
                            />
                          </div>

                          {/* Photos (optional) */}
                          <div>
                            <div className="mb-1.5 text-[10.5px] font-medium text-white/90">
                              Photos (optional)
                            </div>
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/10 bg-black/30 text-white/70">
                              <Camera className="h-4 w-4" />
                            </div>
                          </div>

                          <button
                            type="button"
                            tabIndex={-1}
                            className={`pointer-events-none relative mt-auto w-full rounded-lg bg-[#6ee2c5] py-2.5 text-[11px] font-semibold text-[#06241d] shadow-sm transition ${
                              autoStep === "tap-submit"
                                ? "scale-[0.96] bg-[#5cd8b9] ring-2 ring-[#3de0c6] ring-offset-1 ring-offset-[#0d2124]"
                                : ""
                            }`}
                          >
                            Raise Complaint
                            <TapPulse active={autoStep === "tap-submit"} />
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
                          <span className="text-white/90">
                            <ArrowLeft className="h-4 w-4" />
                          </span>
                          <span className="text-[14px] font-semibold text-white">
                            Complaint #{activeMobileTicket.id}
                          </span>
                        </div>

                        {/* Body */}
                        <div
                          ref={mobileDetailRef}
                          className="flex flex-1 min-h-0 flex-col overflow-y-auto px-3.5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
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

                          <div className="my-3 h-px w-full bg-white/10" />

                          {/* Updates */}
                          <h5 className="text-[12px] font-semibold text-white">Updates</h5>

                          {activeMobileTicket.timeline.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {activeMobileTicket.timeline.map((entry) => (
                                <motion.div
                                  key={entry.id}
                                  initial={{ opacity: 0, x: -4 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  className="border-l-2 border-[#4cc9b0] pl-2.5 py-0.5"
                                >
                                  <div className="text-[8.5px] text-white/55">
                                    {entry.author || "Society office"} · {entry.time}
                                  </div>
                                  <p className="mt-0.5 text-[10.5px] font-semibold text-white">
                                    {entry.text}
                                  </p>
                                </motion.div>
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
                              <div className="mt-2 flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => {
                                  const active = star <= ratingValue;
                                  return (
                                    <motion.span
                                      key={star}
                                      animate={
                                        active && autoStep === "rating-stars"
                                          ? { scale: [1, 1.25, 1] }
                                          : { scale: 1 }
                                      }
                                      transition={{ duration: 0.2 }}
                                    >
                                      <Star
                                        className={`h-5 w-5 transition ${
                                          active
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-white/55"
                                        }`}
                                      />
                                    </motion.span>
                                  );
                                })}
                              </div>

                              <input
                                type="text"
                                readOnly
                                value={ratingComment}
                                placeholder="Comment (optional)"
                                className={`mt-2.5 w-full rounded-lg bg-black/30 px-2.5 py-1.5 text-[10px] text-white placeholder-white/40 transition focus:outline-none ${
                                  autoStep === "typing-rating-comment"
                                    ? "border-2 border-[#3de0c6] bg-black/45"
                                    : "border border-white/10"
                                }`}
                              />

                              <button
                                type="button"
                                tabIndex={-1}
                                className={`pointer-events-none relative mt-2 w-full rounded-lg py-2 text-[10.5px] font-semibold transition ${
                                  ratingValue > 0
                                    ? "bg-[#6ee2c5] text-[#06241d]"
                                    : "bg-[#3f857b] text-[#0d2824]"
                                } ${
                                  autoStep === "tap-close-rate"
                                    ? "scale-[0.96] ring-2 ring-[#3de0c6] ring-offset-1 ring-offset-[#0f1621]"
                                    : ""
                                }`}
                              >
                                Close And Rate
                                <TapPulse active={autoStep === "tap-close-rate"} />
                              </button>

                              <button
                                type="button"
                                tabIndex={-1}
                                className="pointer-events-none mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 py-2 text-[10.5px] font-semibold text-white"
                              >
                                Not Fixed – Reopen
                              </button>
                            </div>
                          )}

                          {activeMobileTicket.status === "Closed" ? (
                            activeMobileTicket.rating > 0 && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.94 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="mt-4 flex flex-col items-center gap-1 rounded-xl border border-[#6ee2c5]/25 bg-[#6ee2c5]/10 px-3 py-2.5 text-center"
                              >
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                    />
                                  ))}
                                </div>
                                <p className="text-[11.5px] font-semibold text-[#8ff3e4]">
                                  You rated {activeMobileTicket.rating}/5
                                </p>
                              </motion.div>
                            )
                          ) : (
                            <>
                              {/* Add a comment */}
                              <input
                                type="text"
                                readOnly
                                value={mobileComment}
                                placeholder="Add a comment"
                                className={`mt-2.5 w-full rounded-lg bg-black/25 px-2.5 py-2 text-[10.5px] text-white placeholder-white/40 transition focus:outline-none ${
                                  autoStep === "mobile-typing-comment"
                                    ? "border-2 border-[#3de0c6] bg-black/40 shadow-[0_0_0_2px_rgba(61,224,198,0.18)]"
                                    : "border border-white/10"
                                }`}
                              />

                              <button
                                type="button"
                                tabIndex={-1}
                                className={`pointer-events-none relative mt-2 w-full rounded-lg border py-2 text-[10.5px] font-medium transition ${
                                  mobileComment.trim() || autoStep === "mobile-tap-send"
                                    ? "border-[#6ee2c5]/50 bg-[#6ee2c5]/20 text-[#6ee2c5]"
                                    : "border-white/10 bg-white/[0.04] text-white/75"
                                } ${
                                  autoStep === "mobile-tap-send"
                                    ? "scale-[0.96] ring-2 ring-[#3de0c6]"
                                    : ""
                                }`}
                              >
                                Send
                                <TapPulse active={autoStep === "mobile-tap-send"} />
                              </button>

                              {activeMobileTicket.status !== "Resolved" && (
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  className="pointer-events-none mt-2 w-full rounded-lg bg-[#8c3b3f] py-2 text-[10.5px] font-semibold text-white"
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
                    <div className="pointer-events-none mt-3 inline-flex w-fit items-center rounded-lg border border-slate-200/70 bg-white/60 p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm">
                      <span
                        className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                          adminTab === "complaints"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600"
                        }`}
                      >
                        Complaints
                      </span>
                      <span
                        className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                          adminTab === "categories"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600"
                        }`}
                      >
                        Categories
                      </span>
                    </div>

                    <div className="mt-3">
                      {/* Filter Bar */}
                      <div className="pointer-events-none flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={searchQuery}
                          placeholder="Search title or #number"
                          className="h-8 w-full max-w-[180px] rounded-lg border border-slate-300/75 bg-white/40 px-2.5 text-[11px] text-slate-800 placeholder-slate-500 backdrop-blur-sm"
                        />

                        <div className="relative">
                          <div className="flex h-8 items-center rounded-lg border border-slate-300/75 bg-white/40 py-1 pr-7 pl-2.5 text-[11px] font-medium text-slate-800 backdrop-blur-sm">
                            {statusFilter}
                          </div>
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
                                {filteredTickets.map((ticket) => (
                                  <motion.tr
                                    key={ticket.id}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`relative transition-colors ${
                                      autoStep === "admin-click-row"
                                        ? "bg-[#d5f5ef] ring-2 ring-inset ring-[#0d7a6f]"
                                        : selectedTicketId === ticket.id
                                          ? "bg-white/75"
                                          : ticket.isNew
                                            ? "bg-emerald-50/70"
                                            : ""
                                    }`}
                                  >
                                    <td className="py-2 pl-3 pr-1 font-medium text-slate-700">
                                      {ticket.id}
                                    </td>
                                    <td className="relative py-2 px-2">
                                      <div className="font-semibold leading-tight text-slate-900">
                                        {ticket.title}
                                      </div>
                                      <div className="mt-0.5 text-[9.5px] text-slate-500">
                                        {ticket.category} · {ticket.location}
                                      </div>
                                      <TapPulse active={autoStep === "admin-click-row"} />
                                    </td>
                                    <td className="whitespace-nowrap py-2 px-2 font-medium text-slate-800">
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
                                    <td className="whitespace-nowrap py-2 px-2 text-slate-700">
                                      {ticket.assigned && ticket.assigned !== "Unassigned"
                                        ? ticket.assigned
                                        : "—"}
                                    </td>
                                    <td className="whitespace-nowrap py-2 pl-2 pr-3 text-slate-500">
                                      {ticket.updated}
                                    </td>
                                  </motion.tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Pagination Footer */}
                          <div className="pointer-events-none mt-2.5 flex items-center justify-between text-[10.5px] text-slate-600">
                            <span>
                              {rangeStart}–{rangeEnd} of {totalCount}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-0.5 rounded-lg border border-slate-300/60 bg-white/25 px-2 py-1 text-[10px] font-medium text-slate-400">
                                <ChevronLeft className="h-3 w-3" />
                                Previous
                              </span>
                              <span className="inline-flex items-center gap-0.5 rounded-lg border border-slate-300/60 bg-white/25 px-2 py-1 text-[10px] font-medium text-slate-400">
                                Next
                                <ChevronRight className="h-3 w-3" />
                              </span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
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
                          className="absolute inset-0 bg-slate-900/40"
                        />

                        {/* Drawer Panel */}
                        <motion.aside
                          ref={adminDrawerRef}
                          initial={{ x: "100%" }}
                          animate={{ x: 0 }}
                          exit={{ x: "100%" }}
                          transition={{ type: "spring", stiffness: 360, damping: 34 }}
                          className="relative z-10 flex h-full w-[66%] max-w-[390px] flex-col overflow-y-auto bg-[#e9f1f0] shadow-2xl [scrollbar-width:none] sm:w-[58%] [&::-webkit-scrollbar]:hidden"
                        >
                          {/* Drawer Header */}
                          <div className="flex items-start justify-between gap-2 border-b border-slate-300/60 px-4 py-3">
                            <div className="min-w-0">
                              <h4 className="truncate text-[13px] font-bold text-slate-900">
                                #{selectedTicket.id} {selectedTicket.title}
                              </h4>
                              <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                                {selectedTicket.category} · {selectedTicket.location} ·{" "}
                                {selectedTicket.flat} · raised by {selectedTicket.resident} ·{" "}
                                {selectedTicket.updated}
                              </p>
                            </div>
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#0e7c7b] text-[#0e7c7b]">
                              <X className="h-3.5 w-3.5" />
                            </span>
                          </div>

                          {/* Drawer Body */}
                          <div className="flex flex-1 flex-col gap-3 px-4 py-3">
                            <p className="text-[11px] text-slate-800">
                              {selectedTicket.description}
                            </p>

                            {/* Status & Assignee Controls */}
                            <div className="pointer-events-none flex items-center justify-between gap-2 pt-0.5">
                              <div className="relative">
                                <div className="flex h-8 items-center rounded-lg border border-slate-300/90 bg-white/50 py-1 pr-6 pl-2.5 text-[10.5px] font-medium text-slate-800">
                                  {selectedTicket.status}
                                </div>
                                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                              </div>

                              <div
                                className={`relative rounded-lg transition ${
                                  autoStep === "admin-assign"
                                    ? "ring-2 ring-[#0d7a6f] ring-offset-1"
                                    : ""
                                }`}
                              >
                                <div className="flex h-8 items-center rounded-lg border border-slate-300/90 bg-white/50 py-1 pr-6 pl-2.5 text-[10.5px] font-medium text-slate-800">
                                  {selectedTicket.assigned}
                                </div>
                                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                                <TapPulse active={autoStep === "admin-assign"} />
                              </div>
                            </div>

                            {selectedTicket.rating > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-900"
                              >
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                <span>Rated {selectedTicket.rating}/5</span>
                              </motion.div>
                            )}

                            {/* Timeline */}
                            <div className="pt-0.5">
                              <h5 className="text-[11.5px] font-bold text-slate-900">
                                Timeline
                              </h5>
                              {selectedTicket.timeline.length > 0 && (
                                <div className="mt-2 space-y-2">
                                  {selectedTicket.timeline.map((entry) => (
                                    <motion.div
                                      key={entry.id}
                                      initial={{ opacity: 0, x: -4 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      className="border-l-2 border-[#4ea89d] pl-2.5 py-0.5"
                                    >
                                      <div className="text-[9px] text-slate-500">
                                        {entry.author || "Society office"} · {entry.time}
                                      </div>
                                      <p className="mt-0.5 text-[10px] font-medium text-slate-900">
                                        {entry.text}
                                      </p>
                                    </motion.div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Reply Composer */}
                            <textarea
                              rows={3}
                              readOnly
                              value={replyText}
                              placeholder="Reply to the resident"
                              className={`w-full resize-none rounded-lg bg-white/40 px-2.5 py-2 text-[10.5px] text-slate-800 placeholder-slate-500 transition focus:outline-none ${
                                autoStep === "admin-typing-reply"
                                  ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                  : "border border-slate-300/80"
                              }`}
                            />

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                tabIndex={-1}
                                className={`pointer-events-none relative rounded-lg px-3 py-1.5 text-[10.5px] font-semibold text-white transition ${
                                  replyText.trim() || autoStep === "admin-click-send"
                                    ? "bg-[#0e7c7b] shadow-sm"
                                    : "bg-[#6baea9]"
                                } ${
                                  autoStep === "admin-click-send"
                                    ? "scale-[0.96] ring-2 ring-[#3de0c6] ring-offset-1"
                                    : ""
                                }`}
                              >
                                Send Reply
                                <TapPulse active={autoStep === "admin-click-send"} />
                              </button>
                              {selectedTicket.status !== "Resolved" &&
                                selectedTicket.status !== "Closed" && (
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    className={`pointer-events-none relative rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-slate-900 shadow-sm transition ${
                                      autoStep === "admin-click-resolve"
                                        ? "scale-[0.96] border-[#0d7a6f] bg-[#e6f7f5] ring-2 ring-[#3de0c6]"
                                        : ""
                                    }`}
                                  >
                                    Reply And Mark Resolved
                                    <TapPulse active={autoStep === "admin-click-resolve"} />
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
                1. Resident Raises
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "raised" || stage === "messaged"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                2. Admin Replies &amp; Resolves
              </span>
              <span className="text-white/30">→</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  stage === "resolved" || stage === "closed"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white/60"
                }`}
              >
                3. Resident Rates &amp; Closes
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] font-medium text-[#8ff3e4]/85 tabular-nums">
                {helpStep === 0
                  ? "Scroll ↓"
                  : helpStep === TOTAL_STEPS
                    ? `${TOTAL_STEPS} / ${TOTAL_STEPS} · Done`
                    : `Step ${helpStep} / ${TOTAL_STEPS}`}
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#3de0c6] transition-all duration-300"
                  style={{ width: `${(helpStep / TOTAL_STEPS) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
