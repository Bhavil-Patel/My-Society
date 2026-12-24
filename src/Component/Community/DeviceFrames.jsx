import { useEffect, useState } from "react";
import { Wifi } from "lucide-react";
import { formatClock, useCurrentTime } from "../Utils";

const MONITOR_NATIVE_W = 640;
const MONITOR_NATIVE_H = 380;
const PHONE_NATIVE_W = 292;
const PHONE_NATIVE_H = 593;

function getViewportSize() {
  if (typeof window === "undefined") {
    return { vw: 1280, vh: 800 };
  }
  const vv = window.visualViewport;
  return {
    vw: Math.round(vv ? Math.min(window.innerWidth, vv.width) : window.innerWidth),
    vh: Math.round(vv ? Math.min(window.innerHeight, vv.height) : window.innerHeight),
  };
}

function useDeviceScales() {
  const [size, setSize] = useState(getViewportSize);

  useEffect(() => {
    const update = () => {
      setSize(getViewportSize());
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", update);
    }
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      if (vv) {
        vv.removeEventListener("resize", update);
      }
    };
  }, []);

  if (size.vw >= 1024) {
    return { isCompact: false, monitorScale: 1, phoneScale: 1 };
  }

  // Reserve vertical space for:
  // - Sticky top offset (78px) + top/bottom padding (~16px)
  // - Radio pill tabs (~84px when wrapped into 2 rows on <640px, ~50px single row on sm/md)
  // - Step progress bar + margin (~32px mobile, ~36px sm/md)
  // - Grid gap between phone & monitor (~12px mobile, ~20px sm/md)
  // - Fixed bottom Strip (~36px) + breathing room (~22px)
  const reservedH = size.vw < 640 ? 280 : 254;
  const usableH = Math.max(300, size.vh - reservedH);
  const usableW = Math.max(260, size.vw - 24);

  // Computer monitor gets up to 44% of usable height so it's always fully visible
  const maxMonitorH = usableH * 0.44;
  const monitorScale = Math.min(
    1,
    usableW / MONITOR_NATIVE_W,
    maxMonitorH / MONITOR_NATIVE_H
  );
  const renderedMonitorH = MONITOR_NATIVE_H * monitorScale;

  // Mobile phone fills the remaining vertical space cleanly
  const maxPhoneH = Math.max(160, usableH - renderedMonitorH);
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
      <div className="relative overflow-hidden rounded-[2.2rem] border-[3px] border-[#0b191c] bg-[#061316] p-1 shadow-[0_28px_70px_rgba(2,21,22,0.65)] ring-1 ring-[#8ff3e4]/25 transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_32px_84px_rgba(15,163,168,0.22)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -left-6 z-40 h-28 w-28 rounded-full bg-[#8ff3e4]/10 blur-2xl"
        />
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
        className={`relative flex w-full flex-col overflow-hidden rounded-2xl border-[6px] border-[#0b2528] bg-[#f4fbfa] shadow-[0_28px_80px_rgba(2,21,22,0.7)] ring-1 ring-[#8ff3e4]/30 transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_34px_92px_rgba(15,163,168,0.2)] ${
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
