import { Wifi } from "lucide-react";

export function SocietyBadgeIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 10.5L12 3.5L21 10.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5Z"
        stroke="#0b2421"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="8.2" y="11" width="3" height="3" rx="0.4" fill="#0b2421" />
      <rect x="12.8" y="11" width="3" height="3" rx="0.4" fill="#0b2421" />
      <rect x="8.2" y="15.5" width="3" height="3" rx="0.4" fill="#0b2421" />
      <rect x="12.8" y="15.5" width="3" height="3" rx="0.4" fill="#0b2421" />
    </svg>
  );
}

export function MobilePhoneFrame({
  children,
  vibrateKey = 0,
  time = "11:40",
  battery = "84%",
  darkStatusBar = true,
  showStatusBar = true,
  viewportWidth = 394,
  viewportHeight = 800,
  dpr = 3.1,
  className = "",
}) {
  const physicalWidth = Math.round(viewportWidth * dpr);
  const physicalHeight = Math.round(viewportHeight * dpr);

  return (
    <div
      className={`mx-auto w-[min(86vw,290px)] sm:w-[292px] ${className}`}
      data-viewport={`${viewportWidth}x${viewportHeight}`}
      data-dpr={dpr}
      data-resolution={`${physicalWidth}x${physicalHeight}`}
    >
      <style>{`
        @keyframes communityPhoneVibrate {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          15% { transform: translate3d(-2.5px, 0.5px, 0) rotate(-0.6deg); }
          30% { transform: translate3d(2.5px, -0.5px, 0) rotate(0.6deg); }
          45% { transform: translate3d(-2px, 0.5px, 0) rotate(-0.4deg); }
          60% { transform: translate3d(2px, -0.5px, 0) rotate(0.4deg); }
          75% { transform: translate3d(-1px, 0, 0) rotate(-0.2deg); }
          90% { transform: translate3d(1px, 0, 0) rotate(0.2deg); }
        }
      `}</style>
      <div
        key={vibrateKey}
        className="overflow-hidden rounded-[2.2rem] border-[3px] border-[#0b191c] bg-[#061316] p-1 shadow-[0_28px_70px_rgba(2,21,22,0.65)] ring-1 ring-[#8ff3e4]/25"
        style={{
          animation:
            vibrateKey > 0
              ? "communityPhoneVibrate 0.55s cubic-bezier(0.36, 0.07, 0.19, 0.97) 1 both"
              : "none",
        }}
      >
        <div
          className="relative flex w-full flex-col overflow-hidden rounded-[1.75rem] bg-black antialiased"
          style={{
            aspectRatio: `${viewportWidth} / ${viewportHeight}`,
            textRendering: "optimizeLegibility",
          }}
        >
          {/* Transparent Android Status Bar Overlay */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-transparent px-4 pt-2 pb-1 text-[10px] font-semibold ${darkStatusBar ? "text-white/90" : "text-slate-800"
              }`}
          >
            <span className={showStatusBar ? "opacity-100" : "opacity-0"}>{time}</span>
            <span className="pointer-events-none absolute top-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#0b191c] ring-1 ring-white/10" />
            <div className={`flex items-center gap-1.5 ${showStatusBar ? "opacity-100" : "opacity-0"}`}>
              <Wifi className="h-3 w-3" />
              <span className="rounded-sm border border-current px-1 text-[8px] leading-tight">
                {battery}
              </span>
            </div>
          </div>

          {/* Screen Body */}
          <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function ComputerMonitorFrame({ children, className = "" }) {
  return (
    <div className={`mx-auto w-full max-w-[800px] ${className}`}>
      <div className="flex h-[350px] w-full flex-col overflow-hidden rounded-2xl border-[6px] border-[#0b2528] bg-[#f4fbfa] shadow-[0_28px_80px_rgba(2,21,22,0.7)] ring-1 ring-[#8ff3e4]/30">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {children}
        </div>
      </div>
      {/* Monitor Stand */}
      <div className="mx-auto hidden flex-col items-center sm:flex" aria-hidden="true">
        <div className="h-5 w-16 bg-gradient-to-b from-[#0b2528] to-[#06181a]" />
        <div className="h-2 w-40 rounded-full bg-[#0b2528] ring-1 ring-[#8ff3e4]/20" />
      </div>
    </div>
  );
}
