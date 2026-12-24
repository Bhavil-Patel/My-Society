import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useGateDrive } from "./useGateDrive";
import { CameraPreview } from "./CameraPreview";
import { VehicleLogHighlight } from "./VehicleLogHighlight";
import { ComputerLogScreen } from "./ComputerLogScreen";
import { MobileGuardPreview } from "./MobileGuardPreview";
import { ResidentHomeScene } from "./ResidentHomeScene";

const WHITE = "#ffffff";
const ENTRY_ROLES = [
  { id: "resident", label: "Resident" },
  { id: "visitor", label: "Visitor" },
  { id: "service-partner", label: "Service partner" },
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
    selectedRole,
    introDone,
    navUnlockTrigger,
    customizationJumpTrigger,
    restartTrigger,
  });

  const handleRoleChange = (roleId) => {
    setSelectedRole(roleId);
    restartFromStart(roleId);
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
          className="glass-rim relative max-w-[min(92vw,32rem)] overflow-hidden rounded-2xl border border-white/80 bg-white/75 p-4 backdrop-blur-md transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_24px_64px_rgba(11,74,77,0.18)] sm:rounded-3xl sm:p-6 lg:p-7"
        >
          <div
            aria-hidden="true"
            className="animate-soft-halo pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[#8ff3e4]/40 blur-2xl"
          />
          <div className="hero-copy-item relative inline-flex items-center gap-2 rounded-full border border-[#0b4a4d]/15 bg-[#e6fbf8]/95 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#052a2c] sm:px-3.5 sm:py-1.5 sm:text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0fa3a8] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0fa3a8]" />
            </span>
            SMART GATE &amp; SOCIETY LIVING
          </div>
          <h1 className="hero-copy-item relative mt-2.5 text-2xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:mt-3.5 sm:text-4xl lg:text-5xl">
            Seamless entry for{" "}
            <span className="animate-gradient-text bg-gradient-to-r from-[#0b4a4d] via-[#0fa3a8] to-[#0b4a4d] bg-clip-text text-transparent">
              every resident
            </span>
            .
          </h1>
          <p className="hero-copy-item relative mt-2 text-xs leading-relaxed text-[#052a2c]/90 sm:mt-3 sm:text-sm lg:text-base">
            From roadside arrival to smart barricade verification—
            <span className="rounded-md bg-[#e6fbf8] px-1.5 py-0.5 font-bold text-[#0b4a4d]">
              each &amp; every vehicle is automatically logged
            </span>{" "}
            with ANPR plate capture, entry timestamps, and visitor records in one place.
          </p>
          <fieldset className="hero-copy-item relative mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-2.5">
            <legend className="sr-only">Select entry type</legend>
            {ENTRY_ROLES.map((role) => {
              const checked = selectedRole === role.id;
              return (
                <label
                  key={role.id}
                  className={`relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full border px-3 py-1.5 text-xs font-semibold transition-[color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] sm:px-3.5 sm:text-sm ${
                    checked
                      ? "border-[#0b4a4d] text-white shadow-[0_8px_22px_rgba(11,74,77,0.32)]"
                      : "border-[#0b4a4d]/20 bg-[#e6fbf8]/85 text-[#052a2c] hover:-translate-y-0.5 hover:border-[#0b4a4d]/45 hover:bg-[#e6fbf8]"
                  }`}
                >
                  {checked && (
                    <motion.span
                      layoutId="hero-role-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-[#0b4a4d] to-[#0f5e62]"
                    />
                  )}
                  <input
                    type="radio"
                    name="entryRole"
                    value={role.id}
                    checked={checked}
                    onChange={() => handleRoleChange(role.id)}
                    className="relative z-10 h-3.5 w-3.5 cursor-pointer accent-[#8ff3e4]"
                  />
                  <span className="relative z-10">{role.label}</span>
                </label>
              );
            })}
          </fieldset>
        </div>
      </div>

      {/* Hero Scroll Progress Rail */}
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
            <div className="flex flex-col items-center gap-2">
              <div className="relative h-28 w-1.5 overflow-hidden rounded-full bg-[#021516]/25 backdrop-blur-sm">
                <div
                  className="w-full rounded-full bg-gradient-to-b from-[#0fa3a8] via-[#57dbd0] to-[#8ff3e4] shadow-[0_0_10px_rgba(143,243,228,0.65)] transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ height: `${Math.max(10, Math.round(scrollProgress * 100))}%` }}
                />
              </div>
              <div className="flex flex-col items-center gap-1.5">
                {Array.from({ length: totalStages }, (_, i) => {
                  const active = heroComplete || heroStage >= i + 1;
                  return (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                        active
                          ? "scale-110 bg-[#8ff3e4] shadow-[0_0_8px_rgba(143,243,228,0.85)]"
                          : "bg-[#021516]/30"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <span className="rounded-full border border-[#0fa3a8]/30 bg-[#021516]/85 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#8ff3e4] tabular-nums shadow-sm backdrop-blur-md">
              {heroComplete ? "DONE" : `${Math.min(heroStage, totalStages)}/${totalStages}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {introDone && heroStage === 0 && (
          <motion.div
            key="prompt-start"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-20 w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="animate-float-gentle flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/88 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.34)] backdrop-blur-md sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
              <span>Scroll down to start the gate animation</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-bounce" />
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
            key="prompt-complete"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-14 left-1/2 z-[60] w-max max-w-[92vw] sm:bottom-16"
          >
            <div className="animate-float-gentle flex items-center justify-center gap-2 rounded-full border border-[#8ff3e4]/60 bg-[#0b4a4d]/92 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#e6fbf8] shadow-[0_14px_34px_rgba(2,21,22,0.42)] backdrop-blur-md sm:text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#8ff3e4]" />
              <span>Scroll down for Community section</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#8ff3e4]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}