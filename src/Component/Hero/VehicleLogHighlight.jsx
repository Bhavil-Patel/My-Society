import { forwardRef } from "react";

export const VehicleLogHighlight = forwardRef(function VehicleLogHighlight(
  { phase = "idle", selectedRole = "resident" },
  ref
) {
  const isBike = selectedRole === "service-partner";
  const plateText = isBike ? "MH 12 AZ 2048" : "MH 12 AB 4026";
  const roleTag = isBike ? "SERVICE • IN" : selectedRole === "visitor" ? "VISITOR • IN" : "RESIDENT • IN";
  const isPlatePhase = phase === "plate" || phase === "verified";
  const isVerified = phase === "verified";

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-x-3 top-[68px] z-20 mx-auto w-[min(94vw,380px)] opacity-0 will-change-[transform,opacity] sm:inset-x-auto sm:top-auto sm:bottom-14 sm:left-4 sm:mx-0 sm:w-[min(45vw,320px)] lg:inset-y-0 lg:left-6 lg:my-auto lg:h-fit lg:w-[min(28vw,340px)] xl:left-14"
      aria-live="polite"
    >
      <div
        className={`glass-rim-dark overflow-hidden rounded-2xl border bg-[#021516]/95 p-3 text-white backdrop-blur-md transition-[border-color,box-shadow] duration-500 sm:p-4 lg:p-5 ${
          isVerified
            ? "border-[#8ff3e4]/75 shadow-[0_24px_60px_rgba(2,21,22,0.55),0_0_26px_rgba(143,243,228,0.22)]"
            : "border-[#8ff3e4]/40"
        }`}
      >
        {/* Highlight badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/35 bg-[#0fa3a8]/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#8ff3e4] uppercase sm:px-3 sm:py-1">
          <span
            className={`h-2 w-2 rounded-full ${
              isVerified
                ? "bg-[#8ff3e4] shadow-[0_0_10px_#8ff3e4]"
                : "animate-pulse bg-[#fbbf24]"
            }`}
          />
          Automatic Vehicle Logs
        </div>

        {/* Main product value highlight */}
        <h2 className="mt-2 text-base font-extrabold leading-snug tracking-tight text-white sm:mt-3 sm:text-lg lg:text-xl">
          <span className="text-[#8ff3e4]">Each &amp; every vehicle</span> is logged automatically.
        </h2>
        <p className="mt-1.5 hidden text-xs leading-relaxed text-white/80 sm:block sm:text-[13px]">
          Zero manual registers. Every resident, guest, and delivery entry is captured with{" "}
          <span className="font-semibold text-[#8ff3e4]">plate number</span>,{" "}
          <span className="font-semibold text-[#8ff3e4]">timestamp</span>, and{" "}
          <span className="font-semibold text-[#8ff3e4]">gate status</span>.
        </p>

        {/* Live auto-log entry preview */}
        <div
          className={`mt-2.5 rounded-xl border p-2.5 transition-[border-color,background-color,box-shadow] duration-300 sm:mt-3.5 sm:p-3 ${
            isVerified
              ? "border-[#8ff3e4]/75 bg-[#0fa3a8]/20 shadow-[0_0_24px_rgba(15,163,168,0.3)]"
              : "border-white/15 bg-[#052a2c]/70"
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
            <span className="text-white/60">Live Gate Log</span>
            <span
              className={
                isVerified
                  ? "text-[#8ff3e4]"
                  : isPlatePhase
                  ? "text-[#fbbf24]"
                  : "text-white/50"
              }
            >
              {isVerified
                ? "AUTO LOGGED ✓"
                : isPlatePhase
                ? "RECORDING..."
                : "WAITING PLATE"}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
            <div>
              <div className="font-mono text-xs font-extrabold tracking-wider text-white">
                {isVerified ? plateText : isPlatePhase ? "MH 12 •• ••••" : "•• •• •• ••••"}
              </div>
              <div className="mt-0.5 text-[10px] text-white/65">
                Main Gate • CAM-01 ANPR
              </div>
            </div>
            <span
              className={`rounded-md px-2 py-1 font-mono text-[10px] font-bold ${
                isVerified
                  ? "bg-[#8ff3e4]/20 text-[#8ff3e4]"
                  : "bg-white/10 text-white/60"
              }`}
            >
              {isVerified ? roleTag : "PENDING"}
            </span>
          </div>
        </div>

        {/* Key capability tags */}
        <div className="mt-3 hidden flex-wrap gap-1.5 text-[10px] font-semibold text-[#8ff3e4]/90 lg:flex">
          <span className="rounded-md border border-[#0fa3a8]/35 bg-[#052a2c]/80 px-2 py-1">
            100% Auto Capture
          </span>
          <span className="rounded-md border border-[#0fa3a8]/35 bg-[#052a2c]/80 px-2 py-1">
            Entry &amp; Exit History
          </span>
          <span className="rounded-md border border-[#0fa3a8]/35 bg-[#052a2c]/80 px-2 py-1">
            Instant Audit
          </span>
        </div>
      </div>
    </div>
  );
});
