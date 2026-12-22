import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  Clock,
  Home,
  Lock,
  Megaphone,
  Paperclip,
  Pin,
  Plus,
  Ticket,
  User,
  Users,
  X,
} from "lucide-react";
import { ComputerMonitorFrame, MobilePhoneFrame, SocietyBadgeIcon } from "./DeviceFrames";
import { formatClock, formatDateTime, formatShortDayDate, useCurrentTime } from "../Utils";

const BUILDINGS = ["Tower A", "Tower B"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DEMO_POLL = {
  question: "Exterior repaint colour for Tower A & B?",
  details: "Choose the shade for next month's society repainting.",
  options: ["Ivory Cream", "Warm Sandstone", "Sage Mist"],
  pickIndex: 1, // Warm Sandstone
};

const DEMO_NOTICE = {
  title: "Water Tank Cleaning Schedule",
  body: "Overhead water tanks in Tower A & B will be cleaned this Sunday from 9:00 am to 1:00 pm. Please store water in advance.",
};

function getFutureIsoDate(daysAhead = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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

// "2026-12-25" -> "25 Dec, 11:59 pm"
function formatClose(dateStr) {
  if (!dateStr) return "—";
  const [, m, d] = dateStr.split("-").map(Number);
  if (!m || !d) return "—";
  return `${d} ${MONTHS[m - 1]}, 11:59 pm`;
}


export function PollNoticeSection({ mode = "poll", onSelectCommunity }) {
  const isPoll = mode === "poll";
  const now = useCurrentTime();
  const clockText = formatClock(now);
  const shortDateText = formatShortDayDate(now);
  const currentDateTime = formatDateTime(now);

  // Poll admin state
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollDetails, setPollDetails] = useState("");
  const [pollOptions, setPollOptions] = useState([
    { id: "opt1", label: "" },
    { id: "opt2", label: "" },
  ]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [closeDate, setCloseDate] = useState("");
  const [audience, setAudience] = useState("whole"); // "whole" | "buildings"
  const [sentPoll, setSentPoll] = useState(null);
  const [sentPolls, setSentPolls] = useState([]);
  const [pollVotes, setPollVotes] = useState({});
  const optionCounter = useRef(2);

  // Notice admin state
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [noticeAudience, setNoticeAudience] = useState("whole"); // "whole" | "buildings"
  const [noticeBuildings, setNoticeBuildings] = useState(BUILDINGS);
  const [noticeImportant, setNoticeImportant] = useState(false);
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeShowUntil, setNoticeShowUntil] = useState("");
  const [noticeAttachments, setNoticeAttachments] = useState([]);
  const [sentNotice, setSentNotice] = useState(null);
  const [selectedMobileNotice, setSelectedMobileNotice] = useState(null);
  const [noticeScreen, setNoticeScreen] = useState("detail");
  const [noticesList, setNoticesList] = useState([]);
  const [noticePage, setNoticePage] = useState(1);
  const NOTICES_PER_PAGE = 3;
  const [showNewNoticeModal, setShowNewNoticeModal] = useState(false);
  const [noticeToast, setNoticeToast] = useState(null);
  const noticeToastTimerRef = useRef(null);
  const noticeFileInputRef = useRef(null);
  const noticeAttachmentIdRef = useRef(0);
  const noticeObjectUrlsRef = useRef(new Set());

  // Flow state: "idle" -> "sent" (lock screen) -> "opened" (app) -> "acted" (voted / acknowledged)
  const [stage, setStage] = useState("idle");
  const [showNewPollModal, setShowNewPollModal] = useState(false);
  const [noticeAudienceError, setNoticeAudienceError] = useState("");

  // 5-step scroll-driven animation state (Poll & Notice modes)
  const scrollTrackRef = useRef(null);
  const pollModalRef = useRef(null);
  const noticeModalRef = useRef(null);
  const stepTimersRef = useRef([]);
  const stepIntervalsRef = useRef([]);
  const isAnimatingRef = useRef(false);
  const currentStepRef = useRef(0);
  const pendingStepRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start start", "end end"],
  });
  const [pollStep, setPollStep] = useState(0); // 0..5
  const [pollAutoStep, setPollAutoStep] = useState("idle");
  const [noticeAutoStep, setNoticeAutoStep] = useState("idle");
  const targetCloseDate = useMemo(() => getFutureIsoDate(7), []);
  const demoPollObj = useMemo(
    () => ({
      id: "poll-scroll-demo",
      question: DEMO_POLL.question,
      details: DEMO_POLL.details,
      closeDate: targetCloseDate,
      allowMultiple: false,
      audienceLabel: "Whole society",
      options: [
        { id: "opt1", label: DEMO_POLL.options[0] },
        { id: "opt2", label: DEMO_POLL.options[1] },
        { id: "opt3", label: DEMO_POLL.options[2] },
      ],
    }),
    [targetCloseDate]
  );
  const demoNoticeObj = useMemo(() => {
    const untilText = ` · until ${formatClose(targetCloseDate).split(",")[0]} ${targetCloseDate.split("-")[0]}`;
    const sentAtText = formatDateTime(new Date());
    return {
      id: "notice-scroll-demo",
      title: DEMO_NOTICE.title,
      meta: `${sentAtText} · Whole society${untilText} · opened by 0/7`,
      mobileMeta: `${sentAtText} · My Society Management`,
      body: DEMO_NOTICE.body,
      pinned: true,
      important: true,
      attachment: null,
      attachments: [],
    };
  }, [targetCloseDate]);

  const clearStepTimers = useCallback(() => {
    stepTimersRef.current.forEach((id) => clearTimeout(id));
    stepTimersRef.current = [];
    stepIntervalsRef.current.forEach((id) => clearInterval(id));
    stepIntervalsRef.current = [];
  }, []);

  // Map continuous scroll progress (0..1) into 5 discrete scroll steps
  const getStepFromProgress = (p) => {
    if (p < 0.08) return 0;
    if (p < 0.28) return 1; // 1st scroll: click New Poll & open form
    if (p < 0.50) return 2; // 2nd scroll: fill form
    if (p < 0.70) return 3; // 3rd scroll: submit form & notify mobile
    if (p < 0.86) return 4; // 4th scroll: click notification & open poll
    return 5;               // 5th scroll: add vote
  };

  // Queue step transitions so the next animation only starts after the current one completes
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
    setPollStep(nextStep);
  }, []);

  const finishCurrentStep = useCallback(() => {
    isAnimatingRef.current = false;
    const pending = pendingStepRef.current;
    const current = currentStepRef.current;
    if (pending !== null && pending !== current) {
      const nextStep = current + Math.sign(pending - current);
      pendingStepRef.current = pending === nextStep ? null : pending;
      currentStepRef.current = nextStep;
      setPollStep(nextStep);
    } else {
      pendingStepRef.current = null;
    }
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const targetStep = getStepFromProgress(Math.max(0, Math.min(1, latest)));
    requestStep(targetStep);
  });

  useEffect(() => {
    clearStepTimers();
    const initialStep = getStepFromProgress(Math.max(0, Math.min(1, scrollYProgress.get())));
    currentStepRef.current = initialStep;
    pendingStepRef.current = null;
    isAnimatingRef.current = false;
    setPollStep(initialStep);
    setPollAutoStep("idle");
    setNoticeAutoStep("idle");
  }, [mode, scrollYProgress, clearStepTimers]);

  useEffect(() => {
    if (!isPoll) {
      // 5-step sequential scroll animation for NOTICE mode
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

      const fillNoticeInstant = () => {
        setNoticeTitle(DEMO_NOTICE.title);
        setNoticeBody(DEMO_NOTICE.body);
        setNoticeAudience("whole");
        setNoticeImportant(true);
        setNoticePinned(true);
        setNoticeShowUntil(targetCloseDate);
      };

      const clearNoticeInstant = () => {
        setNoticeTitle("");
        setNoticeBody("");
        setNoticeAudience("whole");
        setNoticeImportant(false);
        setNoticePinned(false);
        setNoticeShowUntil("");
      };

      if (pollStep === 0) {
        isAnimatingRef.current = false;
        setNoticeAutoStep("idle");
        setShowNewNoticeModal(false);
        clearNoticeInstant();
        setSentNotice(null);
        setSelectedMobileNotice(null);
        setNoticesList([]);
        setNoticeScreen("detail");
        setStage("idle");
        finishCurrentStep();
      } else if (pollStep === 1) {
        // 1st scroll: click New Notice & open modal
        isAnimatingRef.current = true;
        clearNoticeInstant();
        setSentNotice(null);
        setSelectedMobileNotice(null);
        setNoticesList([]);
        setNoticeScreen("detail");
        setStage("idle");
        setNoticeAutoStep("click-new-notice");
        schedule(() => {
          setShowNewNoticeModal(true);
          setNoticeAutoStep("modal-open");
          if (noticeModalRef.current) noticeModalRef.current.scrollTop = 0;
          schedule(() => finishCurrentStep(), 650);
        }, 700);
      } else if (pollStep === 2) {
        // 2nd scroll: fill Notice form & smoothly scroll modal down
        isAnimatingRef.current = true;
        setSentNotice(null);
        setSelectedMobileNotice(null);
        setNoticesList([]);
        setNoticeScreen("detail");
        setStage("idle");
        setShowNewNoticeModal(true);
        clearNoticeInstant();
        if (noticeModalRef.current) noticeModalRef.current.scrollTop = 0;

        setNoticeAutoStep("typing-title");
        typeFast(DEMO_NOTICE.title, setNoticeTitle, 38, () => {
          schedule(() => {
            setNoticeAutoStep("typing-body");
            typeFast(DEMO_NOTICE.body, setNoticeBody, 24, () => {
              schedule(() => {
                setNoticeAutoStep("set-audience");
                setNoticeAudience("whole");
                if (noticeModalRef.current) {
                  noticeModalRef.current.scrollTo({
                    top: noticeModalRef.current.scrollHeight,
                    behavior: "smooth",
                  });
                }
                schedule(() => {
                  setNoticeAutoStep("toggle-important");
                  setNoticeImportant(true);
                  schedule(() => {
                    setNoticeAutoStep("toggle-pinned");
                    setNoticePinned(true);
                    schedule(() => {
                      setNoticeAutoStep("set-date");
                      setNoticeShowUntil(targetCloseDate);
                      if (noticeModalRef.current) {
                        noticeModalRef.current.scrollTo({
                          top: noticeModalRef.current.scrollHeight,
                          behavior: "smooth",
                        });
                      }
                      schedule(() => finishCurrentStep(), 750);
                    }, 550);
                  }, 550);
                }, 550);
              }, 260);
            });
          }, 250);
        });
      } else if (pollStep === 3) {
        // 3rd scroll: click Post Notice & notify on mobile lock screen
        isAnimatingRef.current = true;
        fillNoticeInstant();
        setShowNewNoticeModal(true);
        setNoticeAutoStep("click-post");
        schedule(() => {
          if (noticeModalRef.current) {
            noticeModalRef.current.scrollTop = noticeModalRef.current.scrollHeight;
          }
        }, 30);
        schedule(() => {
          setShowNewNoticeModal(false);
          setSentNotice(demoNoticeObj);
          setSelectedMobileNotice(demoNoticeObj);
          setNoticesList([demoNoticeObj]);
          setNoticeScreen("detail");
          setStage("sent");
          setNoticeAutoStep("sent");
          schedule(() => finishCurrentStep(), 900);
        }, 750);
      } else if (pollStep === 4) {
        // 4th scroll: tap lock screen notification & open notice detail
        isAnimatingRef.current = true;
        fillNoticeInstant();
        setShowNewNoticeModal(false);
        setSentNotice(demoNoticeObj);
        setSelectedMobileNotice(demoNoticeObj);
        setNoticesList([demoNoticeObj]);
        setNoticeScreen("detail");
        setStage("sent");
        setNoticeAutoStep("tap-notif");
        schedule(() => {
          setStage("opened");
          setNoticeAutoStep("opened");
          schedule(() => finishCurrentStep(), 750);
        }, 750);
      } else if (pollStep === 5) {
        // 5th scroll: tap back arrow & view pinned Important notice in Notices list
        isAnimatingRef.current = true;
        fillNoticeInstant();
        setShowNewNoticeModal(false);
        setSentNotice(demoNoticeObj);
        setSelectedMobileNotice(demoNoticeObj);
        setNoticesList([demoNoticeObj]);
        setStage("opened");
        setNoticeScreen("detail");
        setNoticeAutoStep("tap-back");
        schedule(() => {
          setNoticeScreen("list");
          setStage("acted");
          setNoticeAutoStep("done");
          schedule(() => finishCurrentStep(), 950);
        }, 750);
      }

      return () => {
        clearStepTimers();
      };
    }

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

    const pickedOptId = `opt${DEMO_POLL.pickIndex + 1}`;
    const fillFullFormInstant = () => {
      setPollQuestion(DEMO_POLL.question);
      setPollDetails(DEMO_POLL.details);
      optionCounter.current = 3;
      setPollOptions([
        { id: "opt1", label: DEMO_POLL.options[0] },
        { id: "opt2", label: DEMO_POLL.options[1] },
        { id: "opt3", label: DEMO_POLL.options[2] },
      ]);
      setCloseDate(targetCloseDate);
      setAudience("whole");
    };

    const clearFormInstant = () => {
      setPollQuestion("");
      setPollDetails("");
      optionCounter.current = 2;
      setPollOptions([
        { id: "opt1", label: "" },
        { id: "opt2", label: "" },
      ]);
      setCloseDate("");
      setAudience("whole");
    };

    if (pollStep === 0) {
      // Idle
      isAnimatingRef.current = false;
      setPollAutoStep("idle");
      setShowNewPollModal(false);
      clearFormInstant();
      setSentPoll(null);
      setSentPolls([]);
      setPollVotes({});
      setStage("idle");
      finishCurrentStep();
    } else if (pollStep === 1) {
      // 1st scroll: click New Poll & open form
      isAnimatingRef.current = true;
      clearFormInstant();
      setSentPoll(null);
      setSentPolls([]);
      setPollVotes({});
      setStage("idle");
      setPollAutoStep("click-new-poll");
      schedule(() => {
        setShowNewPollModal(true);
        setPollAutoStep("modal-open");
        if (pollModalRef.current) pollModalRef.current.scrollTop = 0;
        schedule(() => finishCurrentStep(), 650);
      }, 700);
    } else if (pollStep === 2) {
      // 2nd scroll: fill the entire form & smoothly scroll modal to bottom
      isAnimatingRef.current = true;
      setSentPoll(null);
      setSentPolls([]);
      setPollVotes({});
      setStage("idle");
      setShowNewPollModal(true);
      clearFormInstant();
      if (pollModalRef.current) pollModalRef.current.scrollTop = 0;

      setPollAutoStep("typing-question");
      typeFast(DEMO_POLL.question, setPollQuestion, 34, () => {
        schedule(() => {
          setPollAutoStep("typing-details");
          typeFast(DEMO_POLL.details, setPollDetails, 26, () => {
            schedule(() => {
              setPollAutoStep("typing-opt1");
              typeFast(
                DEMO_POLL.options[0],
                (val) =>
                  setPollOptions((prev) =>
                    prev.map((o) => (o.id === "opt1" ? { ...o, label: val } : o))
                  ),
                46,
                () => {
                  schedule(() => {
                    setPollAutoStep("typing-opt2");
                    typeFast(
                      DEMO_POLL.options[1],
                      (val) =>
                        setPollOptions((prev) =>
                          prev.map((o) => (o.id === "opt2" ? { ...o, label: val } : o))
                        ),
                      46,
                      () => {
                        setPollAutoStep("click-add-opt");
                        schedule(() => {
                          optionCounter.current = 3;
                          setPollOptions((prev) => [...prev, { id: "opt3", label: "" }]);
                          setPollAutoStep("typing-opt3");
                          if (pollModalRef.current) {
                            pollModalRef.current.scrollTo({
                              top: pollModalRef.current.scrollHeight,
                              behavior: "smooth",
                            });
                          }
                          typeFast(
                            DEMO_POLL.options[2],
                            (val) =>
                              setPollOptions((prev) =>
                                prev.map((o) => (o.id === "opt3" ? { ...o, label: val } : o))
                              ),
                            46,
                            () => {
                              setPollAutoStep("set-date");
                              setCloseDate(targetCloseDate);
                              schedule(() => {
                                setPollAutoStep("set-audience");
                                setAudience("whole");
                                if (pollModalRef.current) {
                                  pollModalRef.current.scrollTo({
                                    top: pollModalRef.current.scrollHeight,
                                    behavior: "smooth",
                                  });
                                }
                                schedule(() => finishCurrentStep(), 750);
                              }, 550);
                            }
                          );
                        }, 650);
                      }
                    );
                  }, 250);
                }
              );
            }, 250);
          });
        }, 250);
      });
    } else if (pollStep === 3) {
      // 3rd scroll: submit form & notify on mobile lock screen
      isAnimatingRef.current = true;
      fillFullFormInstant();
      setPollVotes({});
      setShowNewPollModal(true);
      setPollAutoStep("click-start");
      schedule(() => {
        if (pollModalRef.current) {
          pollModalRef.current.scrollTop = pollModalRef.current.scrollHeight;
        }
      }, 30);
      schedule(() => {
        setShowNewPollModal(false);
        setSentPoll(demoPollObj);
        setSentPolls([demoPollObj]);
        setStage("sent");
        setPollAutoStep("sent");
        schedule(() => finishCurrentStep(), 900);
      }, 750);
    } else if (pollStep === 4) {
      // 4th scroll: click notification & open poll in app
      isAnimatingRef.current = true;
      fillFullFormInstant();
      setShowNewPollModal(false);
      setSentPoll(demoPollObj);
      setSentPolls([demoPollObj]);
      setPollVotes({});
      setStage("sent");
      setPollAutoStep("tap-notif");
      schedule(() => {
        setStage("opened");
        setPollAutoStep("opened");
        schedule(() => finishCurrentStep(), 750);
      }, 750);
    } else if (pollStep === 5) {
      // 5th scroll: select option & add vote
      isAnimatingRef.current = true;
      fillFullFormInstant();
      setShowNewPollModal(false);
      setSentPoll(demoPollObj);
      setSentPolls([demoPollObj]);
      setStage("opened");
      setPollAutoStep("tap-option");
      schedule(() => {
        setPollVotes({
          [demoPollObj.id]: {
            selectedIds: [],
            draftIds: [pickedOptId],
            isEditingVote: false,
          },
        });
        setPollAutoStep("tap-vote");
        schedule(() => {
          setPollVotes({
            [demoPollObj.id]: {
              selectedIds: [pickedOptId],
              draftIds: [pickedOptId],
              isEditingVote: false,
            },
          });
          setStage("acted");
          setPollAutoStep("done");
          schedule(() => finishCurrentStep(), 950);
        }, 750);
      }, 700);
    }

    return () => {
      clearStepTimers();
    };
  }, [isPoll, pollStep, targetCloseDate, demoPollObj, demoNoticeObj, clearStepTimers, finishCurrentStep]);

  const dismissNoticeToast = () => {
    if (noticeToastTimerRef.current) {
      clearTimeout(noticeToastTimerRef.current);
      noticeToastTimerRef.current = null;
    }
    setNoticeToast(null);
  };

  const showNoticeToast = (notice) => {
    if (noticeToastTimerRef.current) {
      clearTimeout(noticeToastTimerRef.current);
    }
    setNoticeToast(notice);
    noticeToastTimerRef.current = setTimeout(() => {
      setNoticeToast(null);
      noticeToastTimerRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    setStage("idle");
    setShowNewPollModal(false);
    setShowNewNoticeModal(false);
    dismissNoticeToast();
  }, [mode]);

  useEffect(() => {
    const objectUrls = noticeObjectUrlsRef.current;
    return () => {
      if (noticeToastTimerRef.current) {
        clearTimeout(noticeToastTimerRef.current);
      }
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.clear();
    };
  }, []);

  const audienceLabel = "Whole society";

  const noticeAudienceLabel =
    noticeAudience === "whole"
      ? "Whole society"
      : noticeBuildings.length
        ? noticeBuildings.join(" & ")
        : "No buildings chosen";

  /* ---------- Resident handlers ---------- */
  // Flats can change their vote until the poll closes
  const handleStartChangeVote = (pollId) => {
    setPollVotes((prev) => {
      const current = prev[pollId] || { selectedIds: [], draftIds: [], isEditingVote: false };
      return {
        ...prev,
        [pollId]: {
          ...current,
          draftIds: [...current.selectedIds],
          isEditingVote: true,
        },
      };
    });
    setStage("opened");
  };

  const displayPoll = sentPoll || {
    id: "preview-poll",
    question: pollQuestion,
    details: pollDetails,
    closeDate,
    allowMultiple,
    audienceLabel,
    options: pollOptions,
  };

  const pollsToDisplay = sentPolls;
  const unvotedCount = pollsToDisplay.filter(
    (p) => !((pollVotes[p.id]?.selectedIds || []).length > 0)
  ).length;
  const activeMobileNotice = selectedMobileNotice || sentNotice || noticesList[0];
  const totalNoticePages = Math.max(1, Math.ceil(noticesList.length / NOTICES_PER_PAGE));
  const safeNoticePage = Math.min(noticePage, totalNoticePages);
  const noticeStartIdx = (safeNoticePage - 1) * NOTICES_PER_PAGE;
  const paginatedNotices = noticesList.slice(noticeStartIdx, noticeStartIdx + NOTICES_PER_PAGE);
  const noticeRangeStart = noticesList.length === 0 ? 0 : noticeStartIdx + 1;
  const noticeRangeEnd = Math.min(noticeStartIdx + NOTICES_PER_PAGE, noticesList.length);

  return (
    <div
      ref={scrollTrackRef}
      className="relative min-h-[260vh]"
    >
      <div className="sticky top-0 flex min-h-screen items-center py-12">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
      {/* LEFT SECTION: Admin Panel */}
      <div className="lg:col-span-7">
        {isPoll ? (
          <div className="space-y-3">
            <ComputerMonitorFrame>
              <div className="relative flex min-h-full flex-1 bg-[#edf3f2] text-left text-slate-800">
                {/* Admin Main Content */}
                <div
                  className="relative flex min-w-0 flex-1 flex-col"
                  style={{
                    background:
                      "radial-gradient(circle at 12% 0%, rgba(167,243,225,0.45), transparent 42%), radial-gradient(circle at 96% 18%, rgba(191,219,254,0.45), transparent 42%), radial-gradient(circle at 25% 100%, rgba(209,250,229,0.35), transparent 45%), #f7fbfb",
                  }}
                >
                  {/* Polls List View */}
                  <div className="relative flex flex-1 flex-col gap-3 overflow-y-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15px] font-bold leading-tight text-slate-900">
                          Polls
                        </h3>
                        <p className="mt-0.5 text-[9px] leading-snug text-slate-500">
                          One vote per flat. Residents can change their flat&apos;s vote until the poll closes; you see which flat voted what.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={isPoll ? undefined : () => setShowNewPollModal(true)}
                        className={`relative inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0b6e63] px-2.5 py-1.5 text-[10px] font-semibold text-white shadow-xs transition ${
                          pollAutoStep === "click-new-poll"
                            ? "scale-[0.95] ring-2 ring-[#3de0c6] ring-offset-1"
                            : "hover:bg-[#095c53]"
                        }`}
                      >
                        <Plus className="h-3 w-3" />
                        New Poll
                        <TapPulse active={pollAutoStep === "click-new-poll"} />
                      </button>
                    </div>

                    {/* Created Polls (preserves all old polls) */}
                    {pollsToDisplay.length === 0 ? (
                      <div className="mt-1 rounded-xl border border-dashed border-slate-300/90 bg-white/35 px-5 py-10 text-center">
                        <p className="text-[11px] font-bold text-slate-900">
                          No polls yet
                        </p>
                        <p className="mt-1 text-[9.5px] text-slate-500">
                          Ask residents to decide on paint colours, event dates, rules...
                        </p>
                      </div>
                    ) : (
                      pollsToDisplay.map((poll) => {
                        const pv = pollVotes[poll.id] || { selectedIds: [], draftIds: [], isEditingVote: false };
                        const pollHasVoted = pv.selectedIds.length > 0;
                        const pollFlatsVoted = pollHasVoted ? 1 : 0;
                        return (
                          <div key={poll.id} className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs">
                            <div className="flex items-center gap-2">
                              <span className="text-[11.5px] font-bold text-slate-900">
                                {poll.question}
                              </span>
                              <span className="rounded-full bg-[#0b6e63] px-2 py-0.5 text-[8px] font-semibold text-white">
                                Open
                              </span>
                            </div>
                            <p className="mt-0.5 text-[9px] text-slate-500">
                              {pollFlatsVoted} flat{pollFlatsVoted === 1 ? "" : "s"} voted · closes{" "}
                              {formatClose(poll.closeDate)} · {poll.audienceLabel}
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {poll.options.map((opt) => {
                                const isSelected = pv.selectedIds.includes(opt.id);
                                const votes = pollHasVoted && isSelected ? 1 : 0;
                                const pct = pollFlatsVoted > 0 ? Math.round((votes / pollFlatsVoted) * 100) : 0;
                                return (
                                  <div key={opt.id}>
                                    <div className="flex items-center justify-between text-[9.5px] text-slate-700">
                                      <span>{opt.label || "Untitled option"}</span>
                                      <span className="tabular-nums text-slate-500">{votes}</span>
                                    </div>
                                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className="h-full rounded-full bg-[#0b6e63] transition-all duration-300"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}

                    {/* Centered "New poll" Modal */}
                    <AnimatePresence>
                      {showNewPollModal && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-slate-900/45 p-2 backdrop-blur-[1px]"
                        >
                          <motion.div
                            ref={pollModalRef}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="max-h-full w-full max-w-[325px] overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="text-[12.5px] font-bold text-slate-900">New poll</h4>
                                <p className="text-[9px] text-slate-500">One vote per flat.</p>
                              </div>
                              <button
                                type="button"
                                tabIndex={-1}
                                aria-label="Close modal"
                                className="pointer-events-none rounded-md p-0.5 text-slate-400"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <form onSubmit={(e) => e.preventDefault()} className="mt-2 space-y-1.5">
                              {/* Question */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Question
                                </label>
                                <input
                                  type="text"
                                  value={pollQuestion}
                                  readOnly
                                  placeholder="Type poll question..."
                                  className={`w-full rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10.5px] text-slate-900 placeholder-slate-400 transition focus:outline-none ${
                                    pollAutoStep === "typing-question"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                              </div>

                              {/* Details (optional) */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Details (optional)
                                </label>
                                <textarea
                                  rows={2}
                                  value={pollDetails}
                                  readOnly
                                  placeholder="Add context for residents…"
                                  className={`w-full resize-none rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-900 placeholder-slate-400 transition focus:outline-none ${
                                    pollAutoStep === "typing-details"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                              </div>

                              {/* Options */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Options
                                </label>
                                <div className="space-y-1.5">
                                  {pollOptions.map((opt, idx) => {
                                    const isTypingThisOpt =
                                      (idx === 0 && pollAutoStep === "typing-opt1") ||
                                      (idx === 1 && pollAutoStep === "typing-opt2") ||
                                      (idx === 2 && pollAutoStep === "typing-opt3");
                                    return (
                                      <div key={opt.id} className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={opt.label}
                                          readOnly
                                          placeholder={`Option ${idx + 1}`}
                                          className={`w-full rounded-lg bg-slate-50 px-2.5 py-1 text-[10px] text-slate-900 placeholder-slate-400 transition focus:outline-none ${
                                            isTypingThisOpt
                                              ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                              : "border border-slate-300"
                                          }`}
                                        />
                                        {pollOptions.length > 2 && (
                                          <span
                                            aria-hidden="true"
                                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-300"
                                          >
                                            <X className="h-3 w-3" />
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  className={`pointer-events-none relative mt-1.5 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition ${
                                    pollAutoStep === "click-add-opt"
                                      ? "scale-[0.95] border-[#0d7a6f] bg-[#e6f7f5] text-[#0b6e63] ring-2 ring-[#3de0c6]/60"
                                      : "border-slate-300 bg-white text-slate-800"
                                  }`}
                                >
                                  <Plus className="h-3 w-3" />
                                  Option
                                  <TapPulse active={pollAutoStep === "click-add-opt"} />
                                </button>
                              </div>

                              {/* Multi-select toggle */}
                              <div className="pointer-events-none flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  role="switch"
                                  aria-checked={allowMultiple}
                                  className={`relative h-4 w-7 shrink-0 rounded-full transition ${allowMultiple ? "bg-[#0b6e63]" : "bg-slate-300"
                                    }`}
                                >
                                  <span
                                    className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${allowMultiple ? "left-[14px]" : "left-0.5"
                                      }`}
                                  />
                                </button>
                                <span className="text-[10px] text-slate-700">
                                  Flats may choose more than one option
                                </span>
                              </div>

                              {/* Closes at the end of */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Closes at the end of
                                </label>
                                <input
                                  type="date"
                                  value={closeDate}
                                  readOnly
                                  className={`w-36 rounded-lg bg-slate-50 px-2.5 py-1 text-[10px] text-slate-800 transition focus:outline-none ${
                                    pollAutoStep === "set-date"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                              </div>

                              {/* Who votes */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Who votes
                                </label>
                                <div className="pointer-events-none flex flex-wrap items-center gap-1.5">
                                  {[
                                    { key: "whole", label: "Whole Society" },
                                    { key: "buildings", label: "Chosen Buildings" },
                                  ].map((a) => (
                                    <button
                                      key={a.key}
                                      type="button"
                                      tabIndex={-1}
                                      className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                                        audience === a.key
                                          ? `bg-[#0b6e63] text-white ${
                                              pollAutoStep === "set-audience"
                                                ? "ring-2 ring-[#3de0c6] ring-offset-1"
                                                : ""
                                            }`
                                          : "border border-slate-300 bg-white text-slate-700"
                                      }`}
                                    >
                                      {a.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <button
                                type="button"
                                tabIndex={-1}
                                className={`pointer-events-none relative mt-1 w-full rounded-lg bg-[#0b6e63] py-2 text-[11px] font-bold text-white shadow-sm transition ${
                                  pollAutoStep === "click-start"
                                    ? "scale-[0.97] bg-[#095c53] ring-2 ring-[#3de0c6] ring-offset-1"
                                    : ""
                                }`}
                              >
                                Start Poll
                                <TapPulse active={pollAutoStep === "click-start"} />
                              </button>
                            </form>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </ComputerMonitorFrame>

            {/* Flow Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-white/70">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "idle"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  1. Admin Sends
                </span>
                <span className="text-white/30">→</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "sent"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  2. Tap Lock Screen Notification
                </span>
                <span className="text-white/30">→</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "opened" || stage === "acted"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  3. Vote in App
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-medium text-[#8ff3e4]/85 tabular-nums">
                  {pollStep === 0
                    ? "Scroll ↓"
                    : pollStep === 5
                      ? "5 / 5 · Done"
                      : `Step ${pollStep} / 5`}
                </span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#3de0c6] transition-all duration-300"
                    style={{ width: `${(pollStep / 5) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <ComputerMonitorFrame>
              <div className="relative flex min-h-full flex-1 bg-[#edf3f2] text-left text-slate-800">
                {/* Admin Main Content */}
                <div className="relative flex min-w-0 flex-1 flex-col bg-[#f2f6f5]">
                  {/* Notices List View */}
                  <div className="relative flex flex-1 flex-col overflow-hidden p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15px] font-bold leading-tight text-slate-900">
                          Notices
                        </h3>
                        <p className="mt-0.5 text-[9px] leading-snug text-slate-500">
                          Posted to residents&apos; phones (with a notification). Important notices stand out.
                        </p>
                      </div>
                      <button
                        type="button"
                        tabIndex={-1}
                        className={`pointer-events-none relative inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0b6e63] px-2.5 py-1.5 text-[10px] font-semibold text-white shadow-xs transition ${
                          noticeAutoStep === "click-new-notice"
                            ? "scale-[0.95] ring-2 ring-[#3de0c6] ring-offset-1"
                            : ""
                        }`}
                      >
                        <Plus className="h-3 w-3" />
                        New Notice
                        <TapPulse active={noticeAutoStep === "click-new-notice"} />
                      </button>
                    </div>

                    {/* Notices Feed (preserves all old notices) */}
                    <div className="mt-2.5 max-h-[415px] flex-1 space-y-2 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {noticesList.length === 0 ? (
                        <div className="mt-1 rounded-xl border border-dashed border-slate-300/90 bg-white/35 px-5 py-10 text-center">
                          <p className="text-[11px] font-bold text-slate-900">
                            No notices yet
                          </p>
                          <p className="mt-1 text-[9.5px] text-slate-500">
                            Post important updates, maintenance schedules, rules...
                          </p>
                        </div>
                      ) : (
                        paginatedNotices.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs"
                          >
                            <div className="flex items-center gap-1.5">
                              {item.pinned && (
                                <Pin className="h-3 w-3 shrink-0 text-slate-500" />
                              )}
                              <span className="truncate text-[11px] font-bold text-slate-900">
                                {item.title}
                              </span>
                              {item.important && (
                                <span className="shrink-0 rounded-full bg-red-600 px-1.5 py-0.5 text-[7.5px] font-semibold text-white">
                                  Important
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[8.5px] text-slate-500">
                              {item.meta}
                            </p>
                            <p className="mt-1.5 line-clamp-2 text-[9.5px] leading-snug text-slate-700">
                              {item.body}
                            </p>
                            {item.attachment && (
                              <div className="mt-1.5 inline-flex items-center gap-1 text-[8.5px] font-medium text-[#0b6e63]">
                                <Paperclip className="h-2.5 w-2.5" />
                                <span className="underline">{item.attachment}</span>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Footer Pagination */}
                    {noticesList.length > 0 && (
                      <div className="mt-2.5 flex items-center justify-between pt-1 text-[9px] text-slate-500">
                        <span>
                          {noticeRangeStart}–{noticeRangeEnd} of {noticesList.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safeNoticePage <= 1}
                            onClick={() => setNoticePage((p) => Math.max(1, p - 1))}
                            className={`rounded-md border border-slate-200 bg-white px-2 py-0.5 transition ${
                              safeNoticePage <= 1
                                ? "cursor-not-allowed text-slate-400"
                                : "font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            &lt; Previous
                          </button>
                          <button
                            type="button"
                            disabled={safeNoticePage >= totalNoticePages}
                            onClick={() => setNoticePage((p) => Math.min(totalNoticePages, p + 1))}
                            className={`rounded-md border border-slate-200 bg-white px-2 py-0.5 transition ${
                              safeNoticePage >= totalNoticePages
                                ? "cursor-not-allowed text-slate-400"
                                : "font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            Next &gt;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Centered "New notice" Modal */}
                    <AnimatePresence>
                      {showNewNoticeModal && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-slate-900/45 p-2 backdrop-blur-[1px]"
                        >
                          <motion.div
                            ref={noticeModalRef}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="max-h-full w-full max-w-[335px] overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="text-[12.5px] font-bold text-slate-900">
                                  New notice
                                </h4>
                                <p className="text-[9px] text-slate-500">
                                  Residents get a notification as soon as you post.
                                </p>
                              </div>
                              <button
                                type="button"
                                tabIndex={-1}
                                aria-label="Close modal"
                                className="pointer-events-none rounded-md p-0.5 text-slate-400"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <form onSubmit={(e) => e.preventDefault()} className="mt-2 space-y-1.5">
                              {/* Title */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Title
                                </label>
                                <input
                                  type="text"
                                  value={noticeTitle}
                                  readOnly
                                  placeholder="Type notice title..."
                                  className={`w-full rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-900 placeholder-slate-400 transition focus:outline-none ${
                                    noticeAutoStep === "typing-title"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                              </div>

                              {/* Notice Body */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Notice
                                </label>
                                <textarea
                                  rows={3}
                                  value={noticeBody}
                                  readOnly
                                  placeholder="Write notice details..."
                                  className={`w-full resize-none rounded-lg bg-slate-50 px-2.5 py-1.5 text-[9.5px] leading-snug text-slate-900 placeholder-slate-400 transition focus:outline-none ${
                                    noticeAutoStep === "typing-body"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                              </div>

                              {/* Send to */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Send to
                                </label>
                                <div className="pointer-events-none flex flex-wrap items-center gap-1.5">
                                  {[
                                    { key: "whole", label: "Whole Society" },
                                    { key: "buildings", label: "Chosen Buildings" },
                                  ].map((a) => (
                                    <button
                                      key={a.key}
                                      type="button"
                                      tabIndex={-1}
                                      className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                                        noticeAudience === a.key
                                          ? `bg-[#0b6e63] text-white ${
                                              noticeAutoStep === "set-audience"
                                                ? "ring-2 ring-[#3de0c6] ring-offset-1"
                                                : ""
                                            }`
                                          : "border border-slate-300 bg-white text-slate-700"
                                      }`}
                                    >
                                      {a.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Toggles: Important & Pin to top */}
                              <div className="pointer-events-none flex flex-wrap items-center gap-3 pt-0.5">
                                <div
                                  className={`flex items-center gap-1.5 rounded-full px-1 py-0.5 transition ${
                                    noticeAutoStep === "toggle-important"
                                      ? "ring-2 ring-[#3de0c6]/70"
                                      : ""
                                  }`}
                                >
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    role="switch"
                                    aria-checked={noticeImportant}
                                    className={`relative h-4 w-7 shrink-0 rounded-full transition ${noticeImportant ? "bg-[#0b6e63]" : "bg-slate-300"
                                      }`}
                                  >
                                    <span
                                      className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${noticeImportant ? "left-[14px]" : "left-0.5"
                                        }`}
                                    />
                                  </button>
                                  <span className="text-[9.5px] text-slate-700">
                                    Important (louder alert)
                                  </span>
                                </div>

                                <div
                                  className={`flex items-center gap-1.5 rounded-full px-1 py-0.5 transition ${
                                    noticeAutoStep === "toggle-pinned"
                                      ? "ring-2 ring-[#3de0c6]/70"
                                      : ""
                                  }`}
                                >
                                  <button
                                    type="button"
                                    tabIndex={-1}
                                    role="switch"
                                    aria-checked={noticePinned}
                                    className={`relative h-4 w-7 shrink-0 rounded-full transition ${noticePinned ? "bg-[#0b6e63]" : "bg-slate-300"
                                      }`}
                                  >
                                    <span
                                      className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${noticePinned ? "left-[14px]" : "left-0.5"
                                        }`}
                                    />
                                  </button>
                                  <span className="text-[9.5px] text-slate-700">
                                    Pin to top
                                  </span>
                                </div>
                              </div>

                              {/* Show until (optional) */}
                              <div>
                                <label className="mb-1 block text-[10px] font-semibold text-slate-800">
                                  Show until (optional)
                                </label>
                                <input
                                  type="date"
                                  value={noticeShowUntil}
                                  readOnly
                                  className={`w-36 rounded-lg bg-slate-50 px-2.5 py-1 text-[10px] text-slate-800 transition focus:outline-none ${
                                    noticeAutoStep === "set-date"
                                      ? "border-2 border-[#0d7a6f] bg-white shadow-[0_0_0_2px_rgba(13,122,111,0.12)]"
                                      : "border border-slate-300"
                                  }`}
                                />
                                <p className="mt-0.5 text-[8.5px] text-slate-500">
                                  After this day it disappears from residents&apos; apps.
                                </p>
                              </div>

                              <button
                                type="button"
                                tabIndex={-1}
                                className={`pointer-events-none relative mt-1 w-full rounded-lg bg-[#0b6e63] py-2 text-[11px] font-bold text-white shadow-sm transition ${
                                  noticeAutoStep === "click-post"
                                    ? "scale-[0.97] bg-[#095c53] ring-2 ring-[#3de0c6] ring-offset-1"
                                    : ""
                                }`}
                              >
                                Post Notice
                                <TapPulse active={noticeAutoStep === "click-post"} />
                              </button>
                            </form>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </ComputerMonitorFrame>

            {/* Flow Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-white/70">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "idle"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  1. Admin Sends
                </span>
                <span className="text-white/30">→</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "sent"
                    ? "bg-[#0fa3a8]/25 text-[#8ff3e4] ring-1 ring-[#0fa3a8]/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  2. Tap Lock Screen Notification
                </span>
                <span className="text-white/30">→</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${stage === "opened" || stage === "acted"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white/60"
                    }`}
                >
                  3. Read Notice in App
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-medium text-[#8ff3e4]/85 tabular-nums">
                  {pollStep === 0
                    ? "Scroll ↓"
                    : pollStep === 5
                      ? "5 / 5 · Done"
                      : `Step ${pollStep} / 5`}
                </span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#3de0c6] transition-all duration-300"
                    style={{ width: `${(pollStep / 5) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SECTION: User Mobile (Lock Screen -> Notification Tap -> App Action) */}
      <div className="flex flex-col items-center lg:col-span-5">
        <MobilePhoneFrame
          darkStatusBar
          showStatusBar={stage !== "idle"}
        >
          <AnimatePresence mode="wait">
            {stage === "idle" ? (
              /* Screen Off with Always-On Display (AOD) until notification arrives */
              <motion.div
                key="aod-screen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="relative flex flex-1 flex-col items-center justify-between bg-black px-4 pt-16 pb-8 text-center text-white"
              >
                <div className="flex flex-col items-center">
                  <div className="text-5xl font-light tracking-tight text-white/55 tabular-nums">
                    {clockText}
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-white/40">{shortDateText}</div>
                </div>
              </motion.div>
            ) : stage === "sent" ? (
              <motion.div
                key="lockscreen"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.25 }}
                className="relative flex flex-1 flex-col pt-7 text-white"
              >
                {/* Moody Bokeh Wallpaper */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 18% 12%, rgba(234,179,8,0.28), transparent 42%), radial-gradient(circle at 48% 8%, rgba(34,197,94,0.22), transparent 40%), radial-gradient(circle at 82% 14%, rgba(239,68,68,0.24), transparent 42%), radial-gradient(circle at 22% 88%, rgba(59,130,246,0.24), transparent 45%), radial-gradient(circle at 78% 88%, rgba(245,158,11,0.22), transparent 45%), linear-gradient(180deg, #1b1918 0%, #0e0d0c 100%)",
                  }}
                />

                {/* Lock Icon & Clock */}
                <div className="relative z-10 mt-5 flex flex-col items-center text-center">
                  <Lock className="mb-1.5 h-4 w-4 text-white/75" />
                  <div className="text-5xl font-light tracking-tight text-[#f4ede4] tabular-nums">
                    {clockText}
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#d8cfc5]">{shortDateText}</div>
                </div>

                {/* Lock Screen Notification */}
                <div className="relative z-10 mx-3 mt-7">
                  <motion.button
                    type="button"
                    onClick={undefined}
                    initial={{ opacity: 0, y: -18, scale: 0.95 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale:
                        (isPoll && pollAutoStep === "tap-notif") ||
                        (!isPoll && noticeAutoStep === "tap-notif")
                          ? 0.96
                          : 1,
                    }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className={`group relative w-full rounded-[26px] bg-[#1e1c1a]/95 px-3.5 py-3.5 text-left shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xl transition ${
                      (isPoll && pollAutoStep === "tap-notif") ||
                      (!isPoll && noticeAutoStep === "tap-notif")
                        ? "ring-2 ring-[#3de0c6]"
                        : ""
                    }`}
                  >
                    <TapPulse
                      active={
                        (isPoll && pollAutoStep === "tap-notif") ||
                        (!isPoll && noticeAutoStep === "tap-notif")
                      }
                    />
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#19b5a3]">
                        <SocietyBadgeIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-1 text-[11.5px] leading-tight">
                          <span className="min-w-0 truncate font-semibold text-[#ede4da]">
                            {isPoll ? "New poll" : sentNotice?.title || noticeTitle}
                          </span>
                          <span className="shrink-0 whitespace-nowrap text-[10.5px] text-[#c7bdb3]">
                            · now
                          </span>
                          <Bell className="h-3 w-3 shrink-0 fill-[#ede4da] text-[#ede4da]" />
                        </div>
                        <p className="mt-0.5 truncate text-[11px] leading-snug text-[#dcd3c9]">
                          {isPoll ? displayPoll.question : sentNotice?.body || noticeBody}
                        </p>
                      </div>
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#463d37] text-[#f4ede4] transition group-hover:bg-[#574c45]">
                        <ChevronDown className="h-3.5 w-3.5 stroke-[2.5]" />
                      </div>
                    </div>
                  </motion.button>
                </div>

                {/* Bottom Lock Screen Hint */}
                <div className="relative z-10 mt-auto pb-4 text-center">
                  <div className="mx-auto mb-2 h-1 w-20 rounded-full bg-white/30" />
                  <span className="text-[10px] tracking-wide text-white/55">
                    Tap notification above
                  </span>
                </div>
              </motion.div>
            ) : isPoll ? (
              /* Opened Mobile App Screen - Community Polls */
              <motion.div
                key="app-screen-poll"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="relative flex min-h-0 flex-1 flex-col bg-gradient-to-b from-[#062420] via-[#041816] to-[#031110] px-3 pt-8 pb-2.5 text-left text-white"
              >
                {/* App Top Header */}
                <div className="flex items-center justify-between px-0.5 pb-2.5">
                  <span className="text-[15px] font-bold tracking-tight text-white">
                    Community
                  </span>
                  <div className="flex items-center gap-3">
                    <Bell className="h-4 w-4" />
                    <User className="h-4 w-4 text-white/85" />
                  </div>
                </div>

                {/* Community Sub-Tabs */}
                <div className="flex items-center gap-1.5 pb-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("notice")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Notices
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("poll")}
                    className="cursor-pointer rounded-lg bg-[#3de0c6] px-2.5 py-1 text-[9.5px] font-bold text-[#03221f] shadow-[0_2px_10px_rgba(61,224,198,0.25)]"
                  >
                    {unvotedCount > 0 ? `Polls (${unvotedCount})` : "Polls"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("helpdesk")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Helpdesk
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("amenities")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Amenities
                  </button>
                </div>

                {/* Scrollable Polls Feed */}
                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {/* Created Polls (preserves all old polls) */}
                  {pollsToDisplay.map((poll) => {
                    const pv = pollVotes[poll.id] || { selectedIds: [], draftIds: [], isEditingVote: false };
                    const pollHasVoted = pv.selectedIds.length > 0;
                    const pollShowResults = pollHasVoted && !pv.isEditingVote;
                    const pollFlatsVoted = pollHasVoted ? 1 : 0;

                    return (
                      <div key={poll.id} className="rounded-2xl border border-white/10 bg-[#071f1d]/90 p-3 shadow-lg">
                        <h4 className="text-[12.5px] font-bold leading-snug text-white">
                          {poll.question}
                        </h4>
                        {poll.details?.trim() && (
                          <p className="mt-0.5 text-[9.5px] leading-snug text-white/65">
                            {poll.details}
                          </p>
                        )}

                        {!pollShowResults ? (
                          <>
                            <p className="mt-0.5 text-[9.5px] text-white/60">
                              Closes {formatClose(poll.closeDate)} ·{" "}
                              {poll.allowMultiple ? "Choose multiple" : "Choose one"}
                            </p>

                            <div className="mt-2.5 space-y-1.5">
                              {poll.options.map((opt, optIdx) => {
                                const isPicked = pv.draftIds.includes(opt.id);
                                const isAutoTappingOpt =
                                  pollAutoStep === "tap-option" &&
                                  optIdx === DEMO_POLL.pickIndex;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    tabIndex={-1}
                                    className={`pointer-events-none relative flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                                      isAutoTappingOpt
                                        ? "scale-[0.98] border-[#3de0c6] bg-[#0c2d29] ring-1 ring-[#3de0c6]/60"
                                        : isPicked
                                          ? "border-[#3de0c6]/70 bg-[#0c2d29]"
                                          : "border-white/10 bg-[#041513]/80"
                                    }`}
                                  >
                                    <TapPulse active={isAutoTappingOpt} />
                                    <span
                                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition ${poll.allowMultiple ? "rounded" : "rounded-full"
                                        } ${isPicked
                                          ? "border-[#3de0c6] bg-[#3de0c6] text-[#03221f]"
                                          : "border-white/45 bg-transparent"
                                        }`}
                                    >
                                      {isPicked &&
                                        (poll.allowMultiple ? (
                                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                                        ) : (
                                          <span className="h-1.5 w-1.5 rounded-full bg-[#03221f]" />
                                        ))}
                                    </span>
                                    <span className="text-[10.5px] font-medium leading-tight text-white/95">
                                      {opt.label || "Untitled option"}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              tabIndex={-1}
                              className={`pointer-events-none relative mt-2.5 w-full rounded-xl py-2 text-[11px] font-bold transition ${
                                pollAutoStep === "tap-vote"
                                  ? "scale-[0.97] bg-[#3de0c6] text-[#03221f] shadow-[0_4px_14px_rgba(61,224,198,0.45)] ring-2 ring-white/70"
                                  : pv.draftIds.length > 0
                                    ? "bg-[#3de0c6] text-[#03221f] shadow-[0_4px_14px_rgba(61,224,198,0.3)]"
                                    : "bg-[#1f5c54]/70 text-[#05201c]"
                              }`}
                            >
                              Vote
                              <TapPulse active={pollAutoStep === "tap-vote"} />
                            </button>
                          </>
                        ) : (
                          <>
                            <p className="mt-0.5 text-[9.5px] text-white/60">
                              Closes {formatClose(poll.closeDate)}
                            </p>

                            <div className="mt-2.5 space-y-2.5">
                              {poll.options.map((opt) => {
                                const isSelected = pv.selectedIds.includes(opt.id);
                                const votes = isSelected ? 1 : 0;
                                const pct =
                                  pollFlatsVoted > 0 ? Math.round((votes / pollFlatsVoted) * 100) : 0;

                                return (
                                  <div key={opt.id}>
                                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                                      <span className="flex items-center gap-1 font-medium text-white/95">
                                        <span>{opt.label || "Untitled option"}</span>
                                        {isSelected && (
                                          <Check className="h-3 w-3 shrink-0 text-white" />
                                        )}
                                      </span>
                                      <span className="shrink-0 text-[10px] font-medium tabular-nums text-white/65">
                                        {votes}
                                      </span>
                                    </div>
                                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                      <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${pct}%` }}
                                        transition={{ duration: 0.9, ease: "easeOut" }}
                                        className="h-full rounded-full bg-[#3de0c6]"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="mt-3 flex items-center justify-between text-[9.5px]">
                              <span className="text-white/60">
                                {pollFlatsVoted} {pollFlatsVoted === 1 ? "flat" : "flats"} voted
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartChangeVote(poll.id)}
                                className="font-semibold text-white transition hover:text-[#3de0c6]"
                              >
                                Change Vote
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Navigation Bar */}
                <div className="mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-[#081c1a]/95 px-2.5 py-1.5 backdrop-blur-md">
                  {[
                    { label: "Home", icon: Home, active: false },
                    { label: "Visitors", icon: Clock, active: false },
                    { label: "Guest passes", icon: Ticket, active: false },
                    { label: "Community", icon: Megaphone, active: true },
                    { label: "Household", icon: Users, active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex flex-col items-center gap-0.5 text-[7.5px] font-medium ${item.active ? "text-[#3de0c6]" : "text-white/65"
                          }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : noticeScreen === "list" ? (
              /* Opened Mobile App Screen - Community Notices List */
              <motion.div
                key="app-screen-notice-list"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="relative flex min-h-0 flex-1 flex-col bg-gradient-to-b from-[#062420] via-[#041816] to-[#031110] px-3 pt-8 pb-2.5 text-left text-white"
              >
                {/* App Top Header */}
                <div className="flex items-center justify-between px-0.5 pb-2.5">
                  <span className="text-[15px] font-bold tracking-tight text-white">
                    Community
                  </span>
                  <div className="flex items-center gap-3">
                    <Bell className="h-4 w-4" />
                    <User className="h-4 w-4 text-white/85" />
                  </div>
                </div>

                {/* Community Sub-Tabs */}
                <div className="flex items-center gap-1.5 pb-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("notice")}
                    className="cursor-pointer rounded-lg bg-[#3de0c6] px-2.5 py-1 text-[9.5px] font-bold text-[#03221f] shadow-[0_2px_10px_rgba(61,224,198,0.25)]"
                  >
                    Notices
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("poll")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Polls
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("helpdesk")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Helpdesk
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCommunity?.("amenities")}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[9.5px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    Amenities
                  </button>
                </div>

                {/* Scrollable Notices Feed */}
                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {noticesList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-[#071f1d]/70 px-4 py-8 text-center">
                      <p className="text-[11px] font-semibold text-white/90">
                        No notices yet
                      </p>
                      <p className="mt-1 text-[9.5px] text-white/55">
                        Committee notices will appear here.
                      </p>
                    </div>
                  ) : (
                    noticesList.map((item) => {
                      const hasAttachment =
                        Boolean(item.attachment) || (item.attachments && item.attachments.length > 0);
                      const timeLabel =
                        item.mobileMeta?.split(" · ")[0] ||
                        item.meta?.split(" · ")[0] ||
                        currentDateTime;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedMobileNotice(item);
                            setNoticeScreen("detail");
                          }}
                          className={`w-full rounded-2xl border p-3 text-left shadow-lg transition hover:brightness-110 ${item.important
                              ? "border-[#ef4444]/65 bg-[#0d1d21]/90"
                              : "border-white/10 bg-[#0d1d21]/90 hover:border-[#3de0c6]/35"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              {item.pinned && (
                                <Pin className="h-3 w-3 shrink-0 -rotate-45 text-white/75" />
                              )}
                              <h4 className="truncate text-[11.5px] font-bold leading-snug text-white">
                                {item.title}
                              </h4>
                            </div>
                            {hasAttachment && (
                              <Paperclip className="mt-0.5 h-3 w-3 shrink-0 rotate-45 text-white/70" />
                            )}
                          </div>

                          {item.important && (
                            <p className="mt-0.5 text-[9.5px] font-semibold text-[#f87171]">
                              Important
                            </p>
                          )}

                          <p className="mt-1 line-clamp-2 text-[9.5px] leading-snug text-white/70">
                            {item.body}
                          </p>

                          <p className="mt-1.5 text-[9px] text-white/50">
                            {timeLabel}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Bottom Navigation Bar */}
                <div className="mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-[#081c1a]/95 px-2.5 py-1.5 backdrop-blur-md">
                  {[
                    { label: "Home", icon: Home, active: false },
                    { label: "Visitors", icon: Clock, active: false },
                    { label: "Guest passes", icon: Ticket, active: false },
                    { label: "Community", icon: Megaphone, active: true },
                    { label: "Household", icon: Users, active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex flex-col items-center gap-0.5 text-[7.5px] font-medium ${item.active ? "text-[#3de0c6]" : "text-white/65"
                          }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              /* Opened Mobile App Screen - Notice Detail */
              <motion.div
                key="app-screen"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="flex min-h-0 flex-1 flex-col bg-gradient-to-b from-[#083830] via-[#091c1e] to-[#0a0f12] text-left text-white"
              >
                {/* App Top Bar */}
                <div className="flex items-center gap-3 bg-[#0d3b32] px-3.5 pt-8 pb-3">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Back to Community notices"
                    className={`pointer-events-none relative rounded-full p-0.5 text-white/90 transition ${
                      noticeAutoStep === "tap-back"
                        ? "scale-[0.9] bg-white/15 ring-2 ring-[#3de0c6]"
                        : ""
                    }`}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <TapPulse active={noticeAutoStep === "tap-back"} />
                  </button>
                  <span className="text-[14px] font-semibold tracking-tight text-white">
                    Notices
                  </span>
                </div>

                {/* Scrollable Notice Content */}
                <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pt-4 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <h4 className="text-[16px] font-bold leading-snug tracking-tight text-[#f1f5f4]">
                    {activeMobileNotice?.title || noticeTitle}
                  </h4>

                  <p className="mt-1.5 text-[10px] text-[#9eb0ad]">
                    {activeMobileNotice?.mobileMeta || activeMobileNotice?.meta || `${currentDateTime} · My Society Management`}
                  </p>

                  <p className="mt-3.5 whitespace-pre-line text-[11.5px] leading-relaxed text-[#e6ecea]">
                    {activeMobileNotice?.body || noticeBody}
                  </p>

                  {/* Attachments sent from computer */}
                  {(() => {
                    const activeAtts = activeMobileNotice?.attachments
                      ? activeMobileNotice.attachments
                      : activeMobileNotice?.attachment
                        ? [{ name: activeMobileNotice.attachment, url: null, isImage: /\.(png|jpe?g|webp|gif)$/i.test(activeMobileNotice.attachment) }]
                        : [];
                    if (activeAtts.length === 0) return null;
                    return (
                      <div className="mt-4 space-y-2.5">
                        {activeAtts.map((att, idx) =>
                          att.url && att.isImage ? (
                            <div
                              key={att.id || `${att.name}-${idx}`}
                              className="overflow-hidden rounded-xl border border-white/10 bg-[#181c1f] shadow-lg"
                            >
                              <img
                                src={att.url}
                                alt={att.name}
                                className="h-auto w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div
                              key={att.id || `${att.name}-${idx}`}
                              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[10.5px] text-white/90"
                            >
                              <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#3de0c6]" />
                              <span className="truncate">{att.name}</span>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* In-app Heads-Up Notification Banner (auto-dismisses after 5s) */}
          <AnimatePresence>
            {!isPoll && noticeToast && (
              <motion.button
                key={`notice-toast-${noticeToast.id}`}
                type="button"
                onClick={() => {
                  setSelectedMobileNotice(noticeToast);
                  setNoticeScreen("detail");
                  dismissNoticeToast();
                }}
                initial={{ opacity: 0, y: -24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className="group absolute inset-x-2.5 top-8 z-40 cursor-pointer rounded-[22px] border border-white/10 bg-[#1e1c1a]/95 px-3 py-2.5 text-left shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xl transition hover:bg-[#25221f]/95"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#19b5a3]">
                    <SocietyBadgeIcon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1 text-[11px] leading-tight">
                      <span className="min-w-0 truncate font-semibold text-[#ede4da]">
                        {noticeToast.title}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-[9.5px] text-[#c7bdb3]">
                        · now
                      </span>
                      <Bell className="h-2.5 w-2.5 shrink-0 fill-[#ede4da] text-[#ede4da]" />
                    </div>
                    <p className="mt-0.5 truncate text-[10px] leading-snug text-[#dcd3c9]">
                      {noticeToast.body}
                    </p>
                  </div>
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label="Dismiss notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      dismissNoticeToast();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        dismissNoticeToast();
                      }
                    }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#463d37] text-[#f4ede4] transition hover:bg-[#574c45]"
                  >
                    <X className="h-3 w-3" />
                  </span>
                </div>
              </motion.button>
            )}
          </AnimatePresence>
        </MobilePhoneFrame>
      </div>
        </div>
      </div>
    </div>
  );
}
