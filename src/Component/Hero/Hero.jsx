import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Car, ChevronDown, Package, UserCheck } from "lucide-react";
import { useGateDrive } from "./useGateDrive";
import { CameraPreview } from "./CameraPreview";
import { VehicleLogHighlight } from "./VehicleLogHighlight";
import { ComputerLogScreen } from "./ComputerLogScreen";
import { MobileGuardPreview } from "./MobileGuardPreview";
import { ResidentHomeScene } from "./ResidentHomeScene";

const WHITE = "#ffffff";
const CHAPTERS = [
  {
    id: "resident",
    number: "01",
    label: "Resident",
    pill: "CHAPTER 01 · RESIDENT ENTRY",
    titleBefore: "Seamless entry for",
    titleAccent: "every resident",
    lead: "From roadside arrival to smart barricade verification—",
    highlight: "instant ANPR fast-pass",
    tail: "with automatic entry logs and quick guard mobile scan.",
    accent: "#0fa3a8",
    accentDark: "#0b4a4d",
    accentSoft: "#e6fbf8",
    accentBorder: "rgba(11,74,77,0.18)",
    accentGlow: "rgba(143,243,228,0.42)",
    gradientText: "from-[#0b4a4d] via-[#0fa3a8] to-[#0b4a4d]",
    pillBg: "bg-[#e6fbf8]/95 text-[#052a2c] border-[#0b4a4d]/15",
    highlightClass: "bg-[#e6fbf8] text-[#0b4a4d]",
    railGradient: "from-[#0fa3a8] via-[#57dbd0] to-[#8ff3e4]",
    railDot: "bg-[#8ff3e4] shadow-[0_0_8px_rgba(143,243,228,0.85)]",
    railBadge: "border-[#0fa3a8]/35 bg-[#021516]/88 text-[#8ff3e4]",
    Icon: Car,
  },
  {
    id: "visitor",
    number: "02",
    label: "Visitor",
    pill: "CHAPTER 02 · VISITOR ENTRY",
    titleBefore: "Verified guests,",
    titleAccent: "zero gate chaos",
    lead: "Every visitor vehicle is captured automatically—",
    highlight: "one-tap resident approval",
    tail: "keeps your guard desk fast, polite, and fully traceable.",
    accent: "#d97706",
    accentDark: "#78350f",
    accentSoft: "#fef3c7",
    accentBorder: "rgba(180,83,9,0.22)",
    accentGlow: "rgba(251,191,36,0.36)",
    gradientText: "from-[#92400e] via-[#d97706] to-[#b45309]",
    pillBg: "bg-[#fef3c7]/95 text-[#78350f] border-[#d97706]/25",
    highlightClass: "bg-[#fef3c7] text-[#92400e]",
    railGradient: "from-[#d97706] via-[#f59e0b] to-[#fcd34d]",
    railDot: "bg-[#fcd34d] shadow-[0_0_8px_rgba(252,211,77,0.85)]",
    railBadge: "border-[#f59e0b]/40 bg-[#1f1303]/88 text-[#fcd34d]",
    Icon: UserCheck,
  },
  {
    id: "service-partner",
    number: "03",
    label: "Service partner",
    pill: "CHAPTER 03 · SERVICE PARTNER",
    titleBefore: "Fast parcel drops,",
    titleAccent: "fully tracked",
    lead: "Delivery bikes are logged at the gate—",
    highlight: "verified parcel handover",
    tail: "alerts the resident immediately and tracks safe exit.",
    accent: "#e15d3e",
    accentDark: "#7c2d12",
    accentSoft: "#ffede8",
    accentBorder: "rgba(225,93,62,0.24)",
    accentGlow: "rgba(255,122,89,0.34)",
    gradientText: "from-[#9a3412] via-[#e15d3e] to-[#c2410c]",
    pillBg: "bg-[#ffede8]/95 text-[#7c2d12] border-[#e15d3e]/25",
    highlightClass: "bg-[#ffede8] text-[#9a3412]",
    railGradient: "from-[#c2410c] via-[#e15d3e] to-[#ff9b82]",
    railDot: "bg-[#ff9b82] shadow-[0_0_8px_rgba(255,155,130,0.85)]",
    railBadge: "border-[#ff7a59]/40 bg-[#230c06]/88 text-[#ffb199]",
    Icon: Package,
  },
];

// [x, y, width, height, fill, rx, opacity]
const R = ({ d }) =>
  d.map(([x, y, width, height, fill, rx, opacity], i) => (
    <rect key={i} x={x} y={y} width={width} height={height} fill={fill} rx={rx} opacity={opacity} />
  ));

// stops: [offset, color, opacity]
const Grad = ({ id, stops, to = [0, 1], radial, c }) => {
  const kids = stops.map(([o, color, a]) => <stop key={o} offset={o} stopColor={color} stopOpacity={a} />);
  return radial ? (
    <radialGradient id={id} cx={c?.[0]} cy={c?.[1]} r={c ? "70%" : "50%"}>{kids}</radialGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="0" x2={to[0]} y2={to[1]}>{kids}</linearGradient>
  );
};

export default function Hero({
  onScrollStateChange,
  onHeroProgressChange,
  onFirstDriveComplete,
  introDone = true,
  navUnlockTrigger = 0,
  customizationJumpTrigger = 0,
  restartTrigger = 0,
}) {
  const rootRef = useRef(null);
  const sceneRef = useRef(null);
  const copyRef = useRef(null);
  const canvasRef = useRef(null);
  const previewRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const logCardRef = useRef(null);
  const computerRef = useRef(null);
  const mobileRef = useRef(null);
  const mobileCanvasRef = useRef(null);
  const residentHomeRef = useRef(null);

  const [selectedRole, setSelectedRole] = useState("resident");
  const [chapterFlash, setChapterFlash] = useState(null);
  const chapterFlashTimerRef = useRef(null);

  const chapterIndex = Math.max(0, CHAPTERS.findIndex((c) => c.id === selectedRole));
  const activeChapter = CHAPTERS[chapterIndex];
  const nextChapter = CHAPTERS[chapterIndex + 1] || null;
  const prevChapter = CHAPTERS[chapterIndex - 1] || null;

  const triggerChapterFlash = (chapter) => {
    if (chapterFlashTimerRef.current) {
      clearTimeout(chapterFlashTimerRef.current);
    }
    setChapterFlash(chapter);
    chapterFlashTimerRef.current = setTimeout(() => {
      setChapterFlash(null);
      chapterFlashTimerRef.current = null;
    }, 720);
  };

  useEffect(() => {
    return () => {
      if (chapterFlashTimerRef.current) {
        clearTimeout(chapterFlashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (restartTrigger > 0) {
      setSelectedRole("resident");
      setChapterFlash(null);
    }
  }, [restartTrigger]);

  const switchToChapter = (chapter) => {
    setSelectedRole(chapter.id);
    triggerChapterFlash(chapter);
    restartFromStart(chapter.id);
  };

  const handleChapterEnd = (currentRole) => {
    const idx = CHAPTERS.findIndex((c) => c.id === currentRole);
    const next = CHAPTERS[idx + 1];
    if (!next) return false;
    switchToChapter(next);
    return true;
  };

  const handleChapterPrev = (currentRole) => {
    const idx = CHAPTERS.findIndex((c) => c.id === currentRole);
    const prev = CHAPTERS[idx - 1];
    if (!prev) return false;
    switchToChapter(prev);
    return true;
  };

  const {
    atGate,
    atComputer,
    previewState,
    logAdded,
    mobileState,
    residentNotified,
    homeScrollReady,
    heroStage,
    totalStages,
    heroComplete,
    scrollProgress,
    restartFromStart,
  } = useGateDrive({
    rootRef,
    sceneRef,
    copyRef,
    canvasRef,
    previewRef,
    previewCanvasRef,
    logCardRef,
    computerRef,
    mobileRef,
    mobileCanvasRef,
    residentHomeRef,
    onScrollStateChange,
    onFirstDriveComplete,
    onChapterEnd: handleChapterEnd,
    onChapterPrev: handleChapterPrev,
    selectedRole,
    introDone,
    navUnlockTrigger,
    customizationJumpTrigger,
    restartTrigger,
  });

  useEffect(() => {
    const chapterProgress = heroComplete
      ? 1
      : Math.min(1, Math.max(0, scrollProgress || 0));
    const unifiedProgress = Math.min(
      1,
      Math.max(0, (chapterIndex + chapterProgress) / CHAPTERS.length)
    );
    onHeroProgressChange?.(unifiedProgress);
  }, [chapterIndex, heroComplete, scrollProgress, onHeroProgressChange]);

  const handleRoleChange = (roleId) => {
    const target = CHAPTERS.find((c) => c.id === roleId);
    if (!target || roleId === selectedRole) return;
    switchToChapter(target);
  };

  return (
    <section
      id="scene-gate"
      ref={rootRef}
      className="relative h-screen supports-[height:100dvh]:h-dvh min-h-[540px] w-full overflow-hidden bg-[#d7f1f4] font-['Bricolage_Grotesque',system-ui,sans-serif]"
    >
      <div ref={sceneRef} className="absolute top-0 left-0">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full select-none"
          role="img"
          aria-label="Daytime 3D view of My Society residential complex with a car turning into the gate and stopping at the barricade"
        >
          <defs>
            <Grad id="daySky" stops={[["0%", "#94d5f2"], ["52%", "#d4f0f4"], ["100%", "#effaf9"]]} />
            <Grad id="sunGlow" radial stops={[["0%", "#fffef5", 0.95], ["40%", "#fef3c7", 0.45], ["100%", "#fef3c7", 0]]} />
          </defs>

          {/* Sky */}
          <R d={[[0, 0, 1440, 900, "url(#daySky)"]]} />
          <g className="hero-sun-halo" style={{ transformOrigin: "1240px 140px" }}>
            <circle cx="1240" cy="140" r="195" fill="url(#sunGlow)" opacity="0.65" />
          </g>
          <circle cx="1240" cy="140" r="145" fill="url(#sunGlow)" />
          <circle cx="1240" cy="140" r="32" fill="#fffdf2" opacity="0.96" />
          <g className="hero-cloud-1" opacity="0.88">
            <path fill={WHITE} d="M110 148 h160 a26 26 0 0 0 -10 -48 a38 38 0 0 0 -72 -12 a32 32 0 0 0 -62 18 a22 22 0 0 0 -16 42 z" />
          </g>
          <g className="hero-cloud-2" opacity="0.8">
            <path fill={WHITE} d="M840 112 h170 a28 28 0 0 0 -12 -50 a42 42 0 0 0 -78 -14 a34 34 0 0 0 -62 20 a24 24 0 0 0 -18 44 z" />
          </g>
          <g className="hero-cloud-3" opacity="0.58">
            <path fill={WHITE} d="M470 78 h124 a18 18 0 0 0 -8 -32 a28 28 0 0 0 -52 -10 a24 24 0 0 0 -46 14 a16 16 0 0 0 -18 28 z" />
          </g>
        </svg>

        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />
      </div>

      <div className="relative z-10 flex h-full w-full items-start px-4 pt-20 sm:px-8 sm:pt-24 lg:px-14 lg:pt-28">
        <div
          ref={copyRef}
          className="glass-rim relative max-w-[min(92vw,32rem)] overflow-hidden rounded-2xl border border-white/80 bg-white/78 p-4 backdrop-blur-md transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_24px_64px_rgba(11,74,77,0.18)] sm:rounded-3xl sm:p-6 lg:p-7"
        >
          <div
            aria-hidden="true"
            className="animate-soft-halo pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full blur-2xl transition-colors duration-500"
            style={{ backgroundColor: activeChapter.accentGlow }}
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative will-change-[transform,opacity]"
            >
              <div
                className={`hero-copy-item relative inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold tracking-[0.08em] sm:px-3.5 sm:py-1.5 sm:text-[11px] ${activeChapter.pillBg}`}
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 motion-reduce:animate-none"
                    style={{ backgroundColor: activeChapter.accent }}
                  />
                  <span
                    className="relative inline-flex h-2 w-2 rounded-full"
                    style={{ backgroundColor: activeChapter.accent }}
                  />
                </span>
                {activeChapter.pill}
              </div>
              <h1 className="hero-copy-item relative mt-2.5 text-2xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:mt-3.5 sm:text-4xl lg:text-5xl">
                {activeChapter.titleBefore}{" "}
                <span
                  className={`animate-gradient-text bg-gradient-to-r ${activeChapter.gradientText} bg-clip-text text-transparent`}
                >
                  {activeChapter.titleAccent}
                </span>
                .
              </h1>
              <p className="hero-copy-item relative mt-2 text-xs leading-relaxed text-[#052a2c]/90 sm:mt-3 sm:text-sm lg:text-base">
                {activeChapter.lead}{" "}
                <span
                  className={`rounded-md px-1.5 py-0.5 font-bold ${activeChapter.highlightClass}`}
                >
                  {activeChapter.highlight}
                </span>{" "}
                {activeChapter.tail}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Sequential 3-Chapter Story Timeline (scrolls through automatically; clickable to jump) */}
          <div className="hero-copy-item relative mt-4 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2" role="tablist" aria-label="Gate story chapters">
            {CHAPTERS.map((ch, idx) => {
              const isActive = idx === chapterIndex;
              const isPast = idx < chapterIndex;
              const Icon = ch.Icon;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleRoleChange(ch.id)}
                  className={`group flex flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-[background-color,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-3 ${
                    isActive
                      ? "bg-white/95 shadow-[0_6px_18px_rgba(2,21,22,0.08)]"
                      : "border-transparent bg-white/45 hover:bg-white/75"
                  }`}
                  style={{
                    borderColor: isActive ? ch.accentBorder : undefined,
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className="flex items-center gap-1 text-[10px] font-bold tracking-wider tabular-nums"
                      style={{ color: isActive || isPast ? ch.accent : "rgba(5,42,44,0.45)" }}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      {ch.number}
                    </span>
                    {isPast && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: ch.accent }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span
                    className={`truncate text-[11px] font-semibold leading-none sm:text-xs ${
                      isActive ? "text-[#021516]" : "text-[#052a2c]/65 group-hover:text-[#052a2c]"
                    }`}
                  >
                    {ch.label}
                  </span>
                  <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#021516]/10">
                    <div
                      className="h-full w-full origin-left rounded-full will-change-transform transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        transform: `scaleX(${isPast ? 1 : isActive ? Math.max(0.18, scrollProgress) : 0})`,
                        backgroundColor: ch.accent,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cinematic Chapter Transition Overlay */}
      <AnimatePresence>
        {chapterFlash && (
          <motion.div
            key={`flash-${chapterFlash.id}`}
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.03, y: -12 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center px-6"
            aria-hidden="true"
          >
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-white/30 bg-[#021516]/90 px-8 py-5 text-center shadow-[0_24px_70px_rgba(2,21,22,0.5)] backdrop-blur-md">
              <span
                className="text-[11px] font-bold tracking-[0.22em] uppercase"
                style={{ color: chapterFlash.accent }}
              >
                Chapter {chapterFlash.number} of 03
              </span>
              <span className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {chapterFlash.label} Entry
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Chapter & Scroll Progress Rail */}
      <AnimatePresence>
        {introDone && (
          <motion.div
            key="hero-rail"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 sm:right-5 sm:flex"
          >
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wider tabular-nums shadow-sm backdrop-blur-md ${activeChapter.railBadge}`}>
              CH {chapterIndex + 1}/{CHAPTERS.length}
            </span>
            <div className="flex flex-col items-center gap-2">
              <div className="relative h-28 w-1.5 overflow-hidden rounded-full bg-[#021516]/25 backdrop-blur-sm">
                <div
                  className={`h-full w-full origin-top rounded-full bg-gradient-to-b ${activeChapter.railGradient} shadow-[0_0_10px_rgba(143,243,228,0.55)] will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`}
                  style={{ transform: `scaleY(${Math.max(0.1, scrollProgress)})` }}
                />
              </div>
              <div className="flex flex-col items-center gap-1.5">
                {Array.from({ length: totalStages }, (_, i) => {
                  const active = heroComplete || heroStage >= i + 1;
                  return (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 rounded-full transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        active ? `scale-110 ${activeChapter.railDot}` : "bg-[#021516]/30"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wider tabular-nums shadow-sm backdrop-blur-md ${activeChapter.railBadge}`}>
              {heroComplete ? (nextChapter ? "NEXT" : "DONE") : `${Math.min(heroStage, totalStages)}/${totalStages}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {introDone && heroStage === 0 && (
          <motion.div
            key={`prompt-start-${selectedRole}`}
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-20 w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="animate-float-gentle flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/88 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.34)] backdrop-blur-md sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full" style={{ backgroundColor: activeChapter.accent }} />
              <span>
                Scroll down to start Chapter {activeChapter.number} · {activeChapter.label}
                {prevChapter ? " (or up for previous)" : ""}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-float-gentle" />
            </div>
          </motion.div>
        )}

        {atGate && !previewState.active && (
          <motion.div
            key="prompt-gate"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-20 w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/88 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.34)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
              <span>
                {selectedRole === "service-partner" ? "Service bike" : "Car"} stopped at gate • Scroll again for ANPR camera preview
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <VehicleLogHighlight ref={logCardRef} phase={previewState.phase} selectedRole={selectedRole} />

      <CameraPreview
        ref={previewRef}
        canvasRef={previewCanvasRef}
        phase={previewState.phase}
        scanProgress={previewState.scanProgress}
        selectedRole={selectedRole}
      />

      <ComputerLogScreen ref={computerRef} logAdded={logAdded} selectedRole={selectedRole} />

      <AnimatePresence mode="wait">
        {atComputer && !mobileState.active && (
          <motion.div
            key="prompt-computer"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-40 w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/88 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.34)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
              <span>
                {selectedRole === "service-partner"
                  ? "Service bike logged • Scroll again for parcel handover"
                  : selectedRole === "visitor"
                    ? "Vehicle logged • Scroll again for driver to meet guard"
                    : "Vehicle logged • Scroll again for guard mobile scan"}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <MobileGuardPreview
        ref={mobileRef}
        canvasRef={mobileCanvasRef}
        step={mobileState.step}
        scanProgress={mobileState.scanProgress}
        selectedRole={selectedRole}
      />

      <ResidentHomeScene ref={residentHomeRef} notified={residentNotified} selectedRole={selectedRole} />

      <AnimatePresence mode="wait">
        {residentNotified && homeScrollReady && (selectedRole === "service-partner" || selectedRole === "visitor") && (
          <motion.div
            key="prompt-home"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-[60] w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/88 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.34)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
              <span>
                {selectedRole === "visitor"
                  ? "Entry approved • Scroll again to return to gate"
                  : "Notification sent • Scroll again to hand parcel to guard"}
              </span>
            </div>
          </motion.div>
        )}

        {heroComplete && (
          <motion.div
            key={`prompt-complete-${selectedRole}`}
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-[60] w-max max-w-[92vw] sm:bottom-16"
          >
            <div
              className="animate-float-gentle flex items-center justify-center gap-2 rounded-full border bg-[#021516]/90 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#e6fbf8] shadow-[0_14px_34px_rgba(2,21,22,0.42)] backdrop-blur-md sm:text-xs"
              style={{ borderColor: `${(nextChapter || activeChapter).accent}88` }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: (nextChapter || activeChapter).accent }}
              />
              <span>
                {nextChapter
                  ? `Scroll down for Chapter ${nextChapter.number} · ${nextChapter.label}`
                  : "Scroll down for Community section"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-float-gentle" style={{ color: (nextChapter || activeChapter).accent }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}