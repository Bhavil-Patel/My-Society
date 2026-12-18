import { forwardRef, useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Lock, Wifi } from "lucide-react";
import { drawResidentHome3D } from "../3DModels/ResidentHome3D";
import { VisitorPortrait } from "./VisitorScreens";

function SocietyHomeIcon({ className = "h-4 w-4" }) {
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

export const ResidentHomeScene = forwardRef(function ResidentHomeScene(
  { notified = false, selectedRole = "resident" },
  ref
) {
  const canvasRef = useRef(null);
  const [visitorPhase, setVisitorPhase] = useState({ seconds: 115, pressing: false, allowed: false });

  useEffect(() => {
    if (!notified || selectedRole !== "visitor") {
      setVisitorPhase({ seconds: 115, pressing: false, allowed: false });
      return;
    }
    setVisitorPhase({ seconds: 115, pressing: false, allowed: false });
  }, [notified, selectedRole]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let rafId = 0;
    const start = performance.now();
    let lastSec = 115;
    let lastPress = false;
    let lastAllow = false;

    const drawFrame = (now) => {
      const wCss = canvas.clientWidth;
      const hCss = canvas.clientHeight;
      const elapsed = notified ? (now - start) / 1000 : 0;

      // For visitor role: reach (0.5..1.28s), lift to view (1.28..2.11s), tap Allow (2.25..2.70s)
      const phoneAction =
        notified && selectedRole === "visitor"
          ? Math.min(1, Math.max(0, (elapsed - 0.5) / 2.3))
          : 0;

      if (notified && selectedRole === "visitor") {
        const sec = Math.max(112, 115 - Math.floor(elapsed));
        const pressing = elapsed >= 2.25 && elapsed < 2.65;
        const allowed = elapsed >= 2.65;
        if (sec !== lastSec || pressing !== lastPress || allowed !== lastAllow) {
          lastSec = sec;
          lastPress = pressing;
          lastAllow = allowed;
          setVisitorPhase({ seconds: sec, pressing, allowed });
        }
      }

      if (wCss && hCss) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(wCss * dpr);
        const h = Math.round(hCss * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, wCss, hCss);

        // Single notification: pulse & vibrate once, then settle
        const pulsePhase = notified ? Math.min(1, elapsed / 0.9) : 0;
        const vibratePhase = notified && elapsed < 0.65 ? elapsed / 0.65 : 0;
        drawResidentHome3D(ctx, wCss, hCss, {
          notified,
          pulsePhase,
          vibratePhase,
          phoneAction,
          time: elapsed,
        });
      }
      if (notified) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const handleResize = () => drawFrame(performance.now());
    drawFrame(start);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [notified, selectedRole]);

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden bg-[#efe6d8] opacity-0"
      aria-hidden={!notified}
    >
      <style>{`
        @keyframes phoneVibrateOnce {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          15% { transform: translate3d(-2.5px, 0.5px, 0) rotate(-0.55deg); }
          30% { transform: translate3d(2.5px, -0.5px, 0) rotate(0.55deg); }
          45% { transform: translate3d(-2px, 0.5px, 0) rotate(-0.4deg); }
          60% { transform: translate3d(2px, -0.5px, 0) rotate(0.4deg); }
          75% { transform: translate3d(-1px, 0, 0) rotate(-0.2deg); }
          90% { transform: translate3d(1px, 0, 0) rotate(0.2deg); }
        }
      `}</style>
      {/* Full-screen 3D Living Room Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full select-none"
        aria-label="3D view of a man seated on a sofa at his home with his mobile phone on the sofa receiving a parcel notification"
      />

      {/* Enlarged Lock Screen View of the Man's Mobile Phone */}
      <div className="pointer-events-none relative z-10 flex h-full w-full items-end justify-center p-3 pb-3 sm:items-center sm:justify-end sm:p-5 lg:pr-8 xl:pr-14">
        <div
          className={`w-[min(76vw,252px)] transition-all duration-700 ease-out sm:w-[270px] lg:w-[285px] ${
            notified
              ? "translate-y-0 scale-100 opacity-100"
              : "translate-y-8 scale-95 opacity-0"
          }`}
        >
          {/* Phone Outer Frame (matches MobileGuardPreview frame, vibrates once on single notification) */}
          <div
            className="overflow-hidden rounded-[2rem] border-[5px] border-[#0b191c] bg-[#061316] p-1 shadow-[0_28px_70px_rgba(2,21,22,0.65)] ring-1 ring-[#8ff3e4]/25"
            style={{
              animation: notified
                ? "phoneVibrateOnce 0.55s cubic-bezier(0.36, 0.07, 0.19, 0.97) 0.2s 1 both"
                : "none",
            }}
          >
            {/* Screen */}
            {selectedRole === "visitor" ? (
              <div className="relative flex h-[min(56dvh,400px)] flex-col overflow-hidden rounded-[1.55rem] bg-[#0a0b0c] text-slate-900 sm:h-[490px]">
                {/* Android Status Bar */}
                <div className="relative z-20 flex items-center justify-between px-4 pt-2 pb-1 text-[10px] font-semibold text-white/90">
                  <span>1:55</span>
                  <span className="pointer-events-none absolute top-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#0b191c] ring-1 ring-white/10" />
                  <div className="flex items-center gap-1.5">
                    <Wifi className="h-3 w-3" />
                    <span className="rounded-sm border border-current px-1 text-[8px] leading-tight">
                      11%
                    </span>
                  </div>
                </div>

                {/* Centered Visitor Approval Modal */}
                <div className="flex flex-1 items-center justify-center px-4 pb-4">
                  <div className="w-full rounded-[24px] bg-white px-4 py-5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
                    <div className="text-[11px] font-semibold text-[#78350f]">
                      At Main Gate for A-101
                    </div>

                    <VisitorPortrait className="mx-auto mt-3 h-24 w-24 rounded-2xl border border-slate-100 shadow-sm sm:h-28 sm:w-28" />

                    <div className="mt-3 text-base font-extrabold tracking-tight text-slate-900">
                      Nakul Sharma
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Guest
                    </div>

                    <div className="mt-2.5 text-xl font-extrabold tracking-tight text-[#78350f] tabular-nums">
                      {`${String(Math.floor(visitorPhase.seconds / 60)).padStart(2, "0")}:${String(visitorPhase.seconds % 60).padStart(2, "0")}`}
                    </div>

                    {visitorPhase.allowed ? (
                      <div className="mt-3.5 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-4 w-4" />
                        Allowed
                      </div>
                    ) : (
                      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl bg-[#dc2626] py-2 text-xs font-bold text-white shadow-sm">
                          Deny
                        </div>
                        <div
                          className={`rounded-xl bg-[#007a74] py-2 text-xs font-bold text-white shadow-sm transition-transform duration-150 ${
                            visitorPhase.pressing
                              ? "scale-95 ring-4 ring-[#8ff3e4]/60"
                              : ""
                          }`}
                        >
                          Allow
                        </div>
                      </div>
                    )}

                    <div className="mt-3 text-[11px] font-medium text-slate-500">
                      Later
                    </div>
                  </div>
                </div>
              </div>
            ) : (
            /* Lock Screen */
            <div className="relative flex h-[min(56dvh,400px)] flex-col overflow-hidden rounded-[1.55rem] bg-[#111010] text-white sm:h-[490px]">
              {/* Moody Bokeh Wallpaper */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 18% 12%, rgba(234,179,8,0.28), transparent 42%), radial-gradient(circle at 48% 8%, rgba(34,197,94,0.22), transparent 40%), radial-gradient(circle at 82% 14%, rgba(239,68,68,0.24), transparent 42%), radial-gradient(circle at 22% 88%, rgba(59,130,246,0.24), transparent 45%), radial-gradient(circle at 78% 88%, rgba(245,158,11,0.22), transparent 45%), linear-gradient(180deg, #1b1918 0%, #0e0d0c 100%)",
                }}
              />

              {/* Android Status Bar (matches MobileGuardPreview) */}
              <div className="relative z-20 flex items-center justify-between px-4 pt-2 pb-1 text-[10px] font-semibold text-white/90">
                <span>11:40</span>
                {/* Camera Punch-hole */}
                <span className="pointer-events-none absolute top-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#0b191c] ring-1 ring-white/10" />
                <div className="flex items-center gap-1.5">
                  <Wifi className="h-3 w-3" />
                  <span className="rounded-sm border border-current px-1 text-[8px] leading-tight">
                    84%
                  </span>
                </div>
              </div>

              {/* Lock Icon + Clock */}
              <div className="relative z-10 mt-3 flex flex-col items-center text-center sm:mt-7">
                <Lock className="mb-1.5 h-3.5 w-3.5 text-white/75 sm:mb-2 sm:h-4 sm:w-4" />
                <div className="text-4xl font-light tracking-tight text-[#f4ede4] tabular-nums sm:text-5xl">
                  11:40
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#d8cfc5] sm:text-xs">
                  Thu, 17 Dec
                </div>
              </div>

              {/* Lock Screen Notification Card (single notification) */}
              <div
                className={`relative z-10 mx-2.5 mt-4 transition-all delay-200 duration-500 ease-out sm:mt-7 ${
                  notified
                    ? "translate-y-0 opacity-100"
                    : "-translate-y-3 opacity-0"
                }`}
              >
                <div className="flex items-center gap-2.5 rounded-[22px] border border-white/10 bg-[#1a1816]/90 px-3 py-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.48)] backdrop-blur-xl">
                  {/* Left Teal Circular Badge */}
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10a392] shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]">
                    <SocietyHomeIcon className="h-4 w-4" />
                  </div>

                  {/* Notification Text */}
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-baseline gap-1 text-[12px] leading-snug">
                      <span className="font-semibold text-[#ede4da]">
                        Parcel at the gate
                      </span>
                      <span className="text-[10.5px] text-[#b9afa5]">· now</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#dcd3c9]">
                      Amazon for A-101 is waiting at the gate.
                    </p>
                  </div>

                  {/* Right Expand Chevron */}
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3a3531] text-white/90">
                    <ChevronDown className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>

              {/* Bottom Lock Screen Hint */}
              <div className="relative z-10 mt-auto pb-2.5 text-center sm:pb-4">
                <div className="mx-auto mb-1.5 h-1 w-20 rounded-full bg-white/30 sm:mb-2" />
                <span className="text-[10px] tracking-wide text-white/55">
                  Swipe up to unlock
                </span>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
