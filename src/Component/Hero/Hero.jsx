import { useRef, useState } from "react";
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
      <div ref={sceneRef} className="absolute top-0 left-0 will-change-transform">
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
          <circle cx="1240" cy="140" r="165" fill="url(#sunGlow)" />
          <circle cx="1240" cy="140" r="32" fill="#fffdf2" opacity="0.94" />
          <g className="hero-cloud-1" opacity="0.86">
            <path fill={WHITE} d="M110 148 h160 a26 26 0 0 0 -10 -48 a38 38 0 0 0 -72 -12 a32 32 0 0 0 -62 18 a22 22 0 0 0 -16 42 z" />
          </g>
          <g className="hero-cloud-2" opacity="0.78">
            <path fill={WHITE} d="M840 112 h170 a28 28 0 0 0 -12 -50 a42 42 0 0 0 -78 -14 a34 34 0 0 0 -62 20 a24 24 0 0 0 -18 44 z" />
          </g>
        </svg>

        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />
      </div>

      <div className="relative z-10 flex h-full w-full items-start px-4 pt-20 sm:px-8 sm:pt-24 lg:px-14 lg:pt-28">
        <div
          ref={copyRef}
          className="max-w-[min(92vw,32rem)] rounded-2xl border border-white/80 bg-white/75 p-4 shadow-[0_20px_50px_rgba(2,21,22,0.09)] backdrop-blur-md sm:rounded-3xl sm:p-6 lg:p-7"
        >
          <div className="hero-copy-item inline-flex items-center gap-2 rounded-full border border-[#0b4a4d]/15 bg-[#e6fbf8] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#052a2c] sm:px-3.5 sm:py-1.5 sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-[#0fa3a8]" />
            SMART GATE &amp; SOCIETY LIVING
          </div>
          <h1 className="hero-copy-item mt-2.5 text-2xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:mt-3.5 sm:text-4xl lg:text-5xl">
            Seamless entry for <span className="text-[#0b4a4d]">every resident</span>.
          </h1>
          <p className="hero-copy-item mt-2 text-xs leading-relaxed text-[#052a2c]/90 sm:mt-3 sm:text-sm lg:text-base">
            From roadside arrival to smart barricade verification—
            <span className="rounded-md bg-[#e6fbf8] px-1.5 py-0.5 font-bold text-[#0b4a4d]">
              each &amp; every vehicle is automatically logged
            </span>{" "}
            with ANPR plate capture, entry timestamps, and visitor records in one place.
          </p>
          <fieldset className="hero-copy-item mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-2.5">
            <legend className="sr-only">Select entry type</legend>
            {ENTRY_ROLES.map((role) => {
              const checked = selectedRole === role.id;
              return (
                <label
                  key={role.id}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                    checked
                      ? "border-[#0b4a4d] bg-[#0b4a4d] text-white shadow-sm"
                      : "border-[#0b4a4d]/20 bg-[#e6fbf8]/80 text-[#052a2c] hover:border-[#0b4a4d]/45 hover:bg-[#e6fbf8]"
                  }`}
                >
                  <input
                    type="radio"
                    name="entryRole"
                    value={role.id}
                    checked={checked}
                    onChange={() => handleRoleChange(role.id)}
                    className="h-3.5 w-3.5 cursor-pointer accent-[#0fa3a8]"
                  />
                  <span>{role.label}</span>
                </label>
              );
            })}
          </fieldset>
        </div>
      </div>

      {/* Hero Scroll Progress Rail */}
      {introDone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 sm:right-5 sm:flex"
        >
          <div className="relative h-28 w-1.5 overflow-hidden rounded-full bg-[#021516]/25 backdrop-blur-sm">
            <div
              className="w-full rounded-full bg-gradient-to-b from-[#0fa3a8] to-[#8ff3e4] transition-[height] duration-300 ease-out"
              style={{ height: `${Math.max(10, Math.round(scrollProgress * 100))}%` }}
            />
          </div>
          <span className="rounded-full border border-[#0fa3a8]/30 bg-[#021516]/80 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#8ff3e4] backdrop-blur-md">
            {heroComplete ? "DONE" : `${Math.min(heroStage, totalStages)}/${totalStages}`}
          </span>
        </div>
      )}

      {introDone && heroStage === 0 && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-20 w-max max-w-[92vw] -translate-x-1/2 sm:bottom-16">
          <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/85 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.3)] backdrop-blur-md sm:text-xs">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
            <span>Scroll down to start the gate animation</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-bounce" />
          </div>
        </div>
      )}

      {atGate && !previewState.active && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-20 w-max max-w-[92vw] -translate-x-1/2 sm:bottom-16">
          <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/85 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.3)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
            <span>
              {selectedRole === "service-partner" ? "Service bike" : "Car"} stopped at gate • Scroll again for ANPR camera preview
            </span>
          </div>
        </div>
      )}

      <VehicleLogHighlight ref={logCardRef} phase={previewState.phase} selectedRole={selectedRole} />

      <CameraPreview
        ref={previewRef}
        canvasRef={previewCanvasRef}
        phase={previewState.phase}
        scanProgress={previewState.scanProgress}
        selectedRole={selectedRole}
      />

      <ComputerLogScreen ref={computerRef} logAdded={logAdded} selectedRole={selectedRole} />

      {atComputer && !mobileState.active && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 sm:bottom-16">
          <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/85 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.3)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
            <span>
              {selectedRole === "service-partner"
                ? "Service bike logged • Scroll again for parcel handover"
                : selectedRole === "visitor"
                  ? "Vehicle logged • Scroll again for driver to meet guard"
                  : "Vehicle logged • Scroll again for guard mobile scan"}
            </span>
          </div>
        </div>
      )}

      <MobileGuardPreview
        ref={mobileRef}
        canvasRef={mobileCanvasRef}
        step={mobileState.step}
        scanProgress={mobileState.scanProgress}
        selectedRole={selectedRole}
      />

      <ResidentHomeScene ref={residentHomeRef} notified={residentNotified} selectedRole={selectedRole} />

      {residentNotified && homeScrollReady && (selectedRole === "service-partner" || selectedRole === "visitor") && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-[60] w-max max-w-[92vw] -translate-x-1/2 sm:bottom-16">
          <div className="flex items-center justify-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/85 px-3.5 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.3)] backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#8ff3e4]" />
            <span>
              {selectedRole === "visitor"
                ? "Entry approved • Scroll again to return to gate"
                : "Notification sent • Scroll again to hand parcel to guard"}
            </span>
          </div>
        </div>
      )}

      {heroComplete && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-[60] w-max max-w-[92vw] -translate-x-1/2 sm:bottom-16">
          <div className="flex items-center justify-center gap-2 rounded-full border border-[#8ff3e4]/60 bg-[#0b4a4d]/90 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#e6fbf8] shadow-[0_14px_34px_rgba(2,21,22,0.4)] backdrop-blur-md sm:text-xs">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#8ff3e4]" />
            <span>Scroll down for Community section</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#8ff3e4]" />
          </div>
        </div>
      )}
    </section>
  );
}