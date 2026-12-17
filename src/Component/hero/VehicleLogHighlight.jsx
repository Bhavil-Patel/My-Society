import { forwardRef } from "react";

export const VehicleLogHighlight = forwardRef(function VehicleLogHighlight(
  { phase = "idle" },
  ref
) {
  const isPlatePhase = phase === "plate" || phase === "verified";
  const isVerified = phase === "verified";

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed top-20 left-4 z-20 w-[min(92vw,340px)] opacity-0 sm:top-1/2 sm:left-8 sm:-translate-y-1/2 lg:left-14"
      aria-live="polite"
    >
      <div className="overflow-hidden rounded-2xl border border-[#8ff3e4]/40 bg-[#021516]/90 p-4 text-white shadow-[0_24px_60px_rgba(2,21,22,0.55)] backdrop-blur-xl sm:p-5">
        {/* Highlight badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/35 bg-[#0fa3a8]/20 px-3 py-1 text-[10px] font-bold tracking-wider text-[#8ff3e4] uppercase">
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
        <h2 className="mt-3 text-lg font-extrabold leading-snug tracking-tight text-white sm:text-xl">
          <span className="text-[#8ff3e4]">Each &amp; every vehicle</span> is logged automatically.
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-white/80 sm:text-[13px]">
          Zero manual registers. Every resident, guest, and delivery entry is captured with{" "}
          <span className="font-semibold text-[#8ff3e4]">plate number</span>,{" "}
          <span className="font-semibold text-[#8ff3e4]">timestamp</span>, and{" "}
          <span className="font-semibold text-[#8ff3e4]">gate status</span>.
        </p>

        {/* Live auto-log entry preview */}
        <div
          className={`mt-3.5 rounded-xl border p-3 transition-all duration-300 ${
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
                {isVerified ? "MH 12 AB 4026" : isPlatePhase ? "MH 12 •• ••••" : "•• •• •• ••••"}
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
              {isVerified ? "RESIDENT • IN" : "PENDING"}
            </span>
          </div>
        </div>

        {/* Key capability tags */}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#8ff3e4]/90">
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
