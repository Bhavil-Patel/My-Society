import { forwardRef } from "react";

export const CameraPreview = forwardRef(function CameraPreview(
  { canvasRef, phase = "idle", scanProgress = 0, selectedRole = "resident" },
  ref
) {
  const plateText = selectedRole === "service-partner" ? "MH 12 AZ 2048" : "MH 12 AB 4026";
  const isPlatePhase = phase === "plate" || phase === "verified";
  const isVerified = phase === "verified";

  // Reveal plate characters progressively during plate recognition
  const revealRatio = isVerified ? 1 : phase === "plate" ? Math.min(1, scanProgress * 1.35) : 0;
  const visibleChars = Math.floor(plateText.length * revealRatio);
  const recognizedText =
    revealRatio >= 1
      ? plateText
      : plateText.slice(0, visibleChars) +
        (visibleChars < plateText.length ? "_" : "");

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-x-3 bottom-12 z-20 mx-auto w-[min(94vw,380px)] opacity-0 will-change-[transform,opacity] sm:inset-x-auto sm:right-4 sm:bottom-14 sm:mx-0 sm:w-[min(46vw,350px)] lg:inset-y-0 lg:right-6 lg:my-auto lg:h-fit lg:w-[min(32vw,390px)] xl:right-14"
      aria-live="polite"
    >
      <div
        className={`glass-rim-dark overflow-hidden rounded-2xl border bg-[#021516]/95 p-2.5 text-white backdrop-blur-md transition-[border-color,box-shadow] duration-500 sm:p-3.5 ${
          isVerified
            ? "border-[#8ff3e4]/75 shadow-[0_24px_60px_rgba(2,21,22,0.55),0_0_28px_rgba(143,243,228,0.28)]"
            : "border-[#0fa3a8]/45"
        }`}
      >
        {/* Camera header */}
        <div className="mb-2 flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#8ff3e4]/90 sm:mb-2.5 sm:text-[11px]">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isVerified
                  ? "bg-[#0fa3a8] shadow-[0_0_10px_#0fa3a8]"
                  : "animate-pulse bg-[#ff7a59] shadow-[0_0_10px_#ff7a59]"
              }`}
            />
            <span>CAM-01 • GATE ANPR</span>
          </div>
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/80">
            LIVE • 60FPS
          </span>
        </div>

        {/* Live camera feed */}
        <div className="relative aspect-[16/8.5] w-full overflow-hidden rounded-xl border border-white/10 bg-[#041d20] sm:aspect-[16/10]">
          <canvas ref={canvasRef} className="h-full w-full" />

          {/* Subtle CCTV scanlines */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(143,243,228,0.12) 2px, rgba(143,243,228,0.12) 4px)",
            }}
          />

          {/* Corner viewfinder brackets */}
          <div className="pointer-events-none absolute inset-2.5">
            <span className="absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-[#8ff3e4]/70" />
            <span className="absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-[#8ff3e4]/70" />
            <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-[#8ff3e4]/70" />
            <span className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-[#8ff3e4]/70" />
          </div>

          {/* OCR scan sweep line with glow trail (GPU-composited translateY) */}
          {phase === "plate" && (
            <div className="pointer-events-none absolute inset-x-4 inset-y-0 overflow-hidden">
              <div
                className="relative h-full w-full will-change-transform"
                style={{ transform: `translate3d(0, ${22 + scanProgress * 56}%, 0)` }}
              >
                <div className="h-6 -mt-3 bg-gradient-to-b from-transparent via-[#8ff3e4]/20 to-transparent" />
                <div className="absolute inset-x-0 top-0 h-0.5 -translate-y-1/2 bg-gradient-to-r from-transparent via-[#8ff3e4] to-transparent shadow-[0_0_14px_#8ff3e4]" />
              </div>
            </div>
          )}

          {/* Top-left feed status pill */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-md bg-[#021516]/80 px-2 py-1 text-[10px] font-semibold tracking-wide text-[#8ff3e4] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8ff3e4]" />
            {phase === "car" && "VEHICLE IN LANE"}
            {phase === "plate" && "READING NUMBER PLATE..."}
            {phase === "verified" && "PLATE RECOGNIZED"}
            {phase === "idle" && "STANDBY"}
          </div>
        </div>

        {/* ANPR Recognition Readout */}
        <div className="mt-2 flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#052a2c]/70 px-2.5 py-2 sm:mt-3 sm:gap-3 sm:px-3 sm:py-2.5">
          <div className="flex items-center gap-2.5">
            {/* Mini IND plate badge */}
            <div
              className={`flex h-8 min-w-[136px] items-center overflow-hidden rounded border transition-[border-color,background-color,box-shadow] duration-300 ${
                isVerified
                  ? "border-[#8ff3e4] bg-white shadow-[0_0_16px_rgba(143,243,228,0.35)]"
                  : isPlatePhase
                  ? "border-[#0fa3a8] bg-white/95"
                  : "border-white/20 bg-white/10"
              }`}
            >
              <div className="flex h-full w-4 flex-col items-center justify-center bg-[#1d4ed8] text-[6px] font-bold leading-none text-white">
                <span>IN</span>
              </div>
              <div
                className={`flex-1 px-2 text-center font-mono text-xs font-extrabold tracking-wider ${
                  isPlatePhase ? "text-[#0f172a]" : "text-white/50"
                }`}
              >
                {isPlatePhase ? recognizedText : "•• •• •• ••••"}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div
              className={`text-[10px] font-bold tracking-wider uppercase ${
                isVerified
                  ? "text-[#8ff3e4]"
                  : isPlatePhase
                  ? "text-[#fbbf24]"
                  : "text-white/60"
              }`}
            >
              {isVerified
                ? "VERIFIED ✓"
                : isPlatePhase
                ? "OCR SCAN"
                : "DETECTING"}
            </div>
            <div className="text-[10px] text-white/65">
              {isVerified
                ? selectedRole === "service-partner"
                  ? "Service • Handover Parcel"
                  : selectedRole === "visitor"
                    ? "Visitor • Verify at Gate"
                    : "Resident • Gate Open"
                : isPlatePhase
                  ? "99.4% Match"
                  : "Awaiting lock"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
