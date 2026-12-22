import { useEffect, useState } from "react";
import { Wifi } from "lucide-react";
import { formatClock, useCurrentTime } from "../Utils";

const MONITOR_NATIVE_W = 640;
const MONITOR_NATIVE_H = 380;
const PHONE_NATIVE_W = 292;
const PHONE_NATIVE_H = 593;

function useDeviceScales() {
  const [size, setSize] = useState(() => ({
    vw: typeof window !== "undefined" ? window.innerWidth : 1280,
    vh: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const update = () => {
      setSize({ vw: window.innerWidth, vh: window.innerHeight });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  if (size.vw >= 1024) {
    return { isCompact: false, monitorScale: 1, phoneScale: 1 };
  }

  // Reserve space for fixed Navbar (~80px), bottom Strip (~46px), and gap + status bar (~54px)
  const usableH = Math.max(360, size.vh - 180);
  const usableW = Math.max(260, size.vw - 24);

  // Computer monitor gets up to 43% of usable height
  const maxMonitorH = usableH * 0.43;
  const monitorScale = Math.min(
    1,
    usableW / MONITOR_NATIVE_W,
    maxMonitorH / MONITOR_NATIVE_H
  );
  const renderedMonitorH = MONITOR_NATIVE_H * monitorScale;

  // Mobile phone fills the remaining vertical space cleanly
  const maxPhoneH = Math.max(200, usableH - renderedMonitorH);
  const phoneScale = Math.min(
    1,
    usableW / PHONE_NATIVE_W,
    maxPhoneH / PHONE_NATIVE_H
  );

  return {
    isCompact: true,
    monitorScale: Number(monitorScale.toFixed(3)),
    phoneScale: Number(phoneScale.toFixed(3)),
  };
}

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
  time,
  battery = "84%",
  darkStatusBar = true,
  showStatusBar = true,
  viewportWidth = 394,
  viewportHeight = 800,
  dpr = 3.1,
  className = "",
}) {
  const now = useCurrentTime();
  const { isCompact, phoneScale } = useDeviceScales();
  const displayTime = time ?? formatClock(now);
  const physicalWidth = Math.round(viewportWidth * dpr);
  const physicalHeight = Math.round(viewportHeight * dpr);

  const frame = (
    <div
      className={isCompact ? "w-[292px]" : `mx-auto w-[292px] ${className}`}
      data-viewport={`${viewportWidth}x${viewportHeight}`}
      data-dpr={dpr}
      data-resolution={`${physicalWidth}x${physicalHeight}`}
    >
      <div className="overflow-hidden rounded-[2.2rem] border-[3px] border-[#0b191c] bg-[#061316] p-1 shadow-[0_28px_70px_rgba(2,21,22,0.65)] ring-1 ring-[#8ff3e4]/25">
        <div
          className="relative flex w-full flex-col overflow-hidden rounded-[1.75rem] bg-black antialiased"
          style={{
            aspectRatio: `${viewportWidth} / ${viewportHeight}`,
            textRendering: "optimizeLegibility",
          }}
        >
          {/* Transparent Android Status Bar Overlay */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-transparent px-4 pt-2 pb-1 text-[10px] font-semibold ${
              darkStatusBar ? "text-white/90" : "text-slate-800"
            }`}
          >
            <span className={showStatusBar ? "opacity-100" : "opacity-0"}>
              {displayTime}
            </span>
            <span className="pointer-events-none absolute top-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-black ring-white/10" />
            <div
              className={`flex items-center gap-1.5 ${
                showStatusBar ? "opacity-100" : "opacity-0"
              }`}
            >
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

  if (!isCompact) return frame;

  return (
    <div
      className={`relative mx-auto shrink-0 ${className}`}
      style={{
        width: Math.round(PHONE_NATIVE_W * phoneScale),
        height: Math.round(PHONE_NATIVE_H * phoneScale),
      }}
    >
      <div
        className="origin-top-left"
        style={{
          width: PHONE_NATIVE_W,
          transform: `scale(${phoneScale})`,
        }}
      >
        {frame}
      </div>
    </div>
  );
}

export function ComputerMonitorFrame({ children, className = "" }) {
  const { isCompact, monitorScale } = useDeviceScales();

  const frame = (
    <div className={isCompact ? "w-[640px]" : `mx-auto w-full max-w-[800px] ${className}`}>
      <div
        className={`flex w-full flex-col overflow-hidden rounded-2xl border-[6px] border-[#0b2528] bg-[#f4fbfa] shadow-[0_28px_80px_rgba(2,21,22,0.7)] ring-1 ring-[#8ff3e4]/30 ${
          isCompact ? "h-[380px]" : "h-[400px]"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {children}
        </div>
      </div>
      {/* Monitor Stand (desktop only) */}
      {!isCompact && (
        <div className="mx-auto hidden flex-col items-center lg:flex" aria-hidden="true">
          <div className="h-5 w-16 bg-gradient-to-b from-[#0b2528] to-[#06181a]" />
          <div className="h-2 w-40 rounded-full bg-[#0b2528] ring-1 ring-[#8ff3e4]/20" />
        </div>
      )}
    </div>
  );

  if (!isCompact) return frame;

  return (
    <div
      className={`relative mx-auto shrink-0 ${className}`}
      style={{
        width: Math.round(MONITOR_NATIVE_W * monitorScale),
        height: Math.round(MONITOR_NATIVE_H * monitorScale),
      }}
    >
      <div
        className="origin-top-left"
        style={{
          width: MONITOR_NATIVE_W,
          transform: `scale(${monitorScale})`,
        }}
      >
        {frame}
      </div>
    </div>
  );
}
