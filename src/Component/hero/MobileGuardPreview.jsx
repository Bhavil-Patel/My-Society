import { forwardRef } from "react";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  ClipboardList,
  Flashlight,
  Keyboard,
  Package,
  ParkingSquare,
  QrCode,
  ScanLine,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react";

const PLATE_TEXT = "MH12AB4026";

export const MobileGuardPreview = forwardRef(function MobileGuardPreview(
  { canvasRef, step = "home", scanProgress = 0 },
  ref
) {
  const isScanner = step === "scan" || step === "detected" || step === "logged";
  const isDetected = step === "detected" || step === "logged";
  const isLogged = step === "logged";

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed inset-x-3 bottom-3 z-20 mx-auto w-[min(78vw,270px)] opacity-0 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:mx-0 sm:w-[270px] lg:inset-y-0 lg:right-8 lg:my-auto lg:h-fit lg:w-[285px] xl:right-14"
      aria-live="polite"
    >
      {/* Phone Outer Frame */}
      <div className="overflow-hidden rounded-[2rem] border-[5px] border-[#0b191c] bg-[#061316] p-1 shadow-[0_28px_70px_rgba(2,21,22,0.65)] ring-1 ring-[#8ff3e4]/25">
        {/* Screen */}
        <div className="relative flex h-[470px] flex-col overflow-hidden rounded-[1.55rem] bg-[#eef9f7] text-slate-900 sm:h-[490px]">
          {/* Android Status Bar */}
          <div
            className={`relative z-20 flex items-center justify-between px-4 pt-2 pb-1 text-[10px] font-semibold ${
              step === "home"
                ? "bg-transparent text-white"
                : "bg-[#eef9f7] text-slate-800"
            }`}
          >
            <span>11:39</span>
            {/* Camera Punch-hole */}
            <span className="pointer-events-none absolute top-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#0b191c] ring-1 ring-white/10" />
            <div className="flex items-center gap-1.5">
              <Wifi className="h-3 w-3" />
              <span className="rounded-sm border border-current px-1 text-[8px] leading-tight">
                73%
              </span>
            </div>
          </div>

          {/* STEP 1: Clean Abstract Wallpaper Home Screen (no personal photo) */}
          {step === "home" && (
            <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#03191b] via-[#06383d] to-[#0c696d] px-4 pt-5 pb-4 text-white">
              {/* Subtle geometric glow wallpaper */}
              <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#8ff3e4]/15 blur-2xl" />
              <div className="pointer-events-none absolute bottom-12 -left-10 h-40 w-40 rounded-full bg-[#0fa3a8]/20 blur-2xl" />

              {/* App Grid */}
              <div className="relative z-10 grid grid-cols-4 gap-x-2 gap-y-4 pt-2">
                {[
                  { name: "Gate Log", bg: "bg-slate-800/80" },
                  { name: "Camera", bg: "bg-sky-600/80" },
                  { name: "Alerts", bg: "bg-amber-500/80" },
                  { name: "Directory", bg: "bg-indigo-600/80" },
                  { name: "Visitors", bg: "bg-emerald-600/80" },
                  { name: "Parcels", bg: "bg-cyan-600/80" },
                  { name: "Parking", bg: "bg-teal-700/80" },
                ].map((item) => (
                  <div key={item.name} className="flex flex-col items-center gap-1">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.bg} shadow-sm ring-1 ring-white/15`}
                    >
                      <span className="h-3.5 w-3.5 rounded-sm bg-white/80" />
                    </div>
                    <span className="truncate text-[8px] text-white/80">{item.name}</span>
                  </div>
                ))}

                {/* My Society Guard App Icon (Active/Tapped) */}
                <div className="flex flex-col items-center gap-1">
                  <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0fa3a8] to-[#052a2c] shadow-lg ring-2 ring-[#8ff3e4]">
                    <ShieldCheck className="h-5 w-5 text-[#8ff3e4]" />
                    <span className="absolute -inset-1 animate-ping rounded-xl border border-[#8ff3e4]/70" />
                  </div>
                  <span className="truncate text-[8px] font-semibold text-[#8ff3e4]">
                    My Society Gu...
                  </span>
                </div>
              </div>

              {/* Search Pill & Dock */}
              <div className="relative z-10 space-y-3">
                <div className="mx-auto flex w-4/5 items-center justify-center rounded-full bg-white/15 py-1.5 text-[9px] text-white/80 backdrop-blur-md">
                  Search apps
                </div>
                <div className="mx-auto h-1 w-20 rounded-full bg-white/40" />
              </div>
            </div>
          )}

          {/* STEP 2: My Society Guard App Home */}
          {step === "app" && (
            <div className="flex flex-1 flex-col overflow-hidden bg-[#eef9f7] px-3 pt-1.5 pb-3">
              {/* Top Gate Card */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold leading-tight text-slate-900">
                    Main Gate • Close Digit Residency
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[9px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Online
                    </span>
                    <span>• On duty: Rahul Sharma</span>
                  </div>
                </div>
                <Settings className="h-3.5 w-3.5 text-slate-500" />
              </div>

              {/* 2x3 Action Grid */}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-[#0d9488] py-3 text-white shadow-sm">
                  <UserPlus className="h-4 w-4" />
                  <span className="text-[10px] font-semibold">New visitor</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white py-3 text-slate-800 shadow-sm">
                  <QrCode className="h-4 w-4 text-[#0d9488]" />
                  <span className="text-[10px] font-semibold">Code / QR</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white py-3 text-slate-800 shadow-sm">
                  <Users className="h-4 w-4 text-[#0d9488]" />
                  <span className="text-[10px] font-semibold">Daily help</span>
                </div>
                {/* Scan vehicle - Highlighted */}
                <div className="relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-[#0d9488] bg-[#e6fbf8] py-3 text-[#052a2c] shadow-md">
                  <ScanLine className="h-4 w-4 text-[#0d9488]" />
                  <span className="text-[10px] font-bold">Scan vehicle</span>
                  <span className="absolute -inset-0.5 animate-pulse rounded-xl border border-[#0fa3a8]/60" />
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white py-3 text-slate-800 shadow-sm">
                  <Package className="h-4 w-4 text-[#0d9488]" />
                  <span className="text-[10px] font-semibold">Parcels</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white py-3 text-slate-800 shadow-sm">
                  <ParkingSquare className="h-4 w-4 text-[#0d9488]" />
                  <span className="text-[10px] font-semibold">Parking</span>
                </div>
              </div>

              {/* Inside now list */}
              <div className="mt-3 flex-1 overflow-hidden">
                <div className="text-[10px] font-bold text-slate-800">Inside now (6)</div>
                <div className="mt-1.5 space-y-1.5">
                  {[
                    { name: "Kashish • B-102", time: "Guest • since 10:18 am" },
                    { name: "Rohan • A-204", time: "Guest • since 9:48 am" },
                    { name: "Test • A-102", time: "Guest • since 9:47 am" },
                  ].map((v) => (
                    <div
                      key={v.name}
                      className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-2.5 py-2 shadow-sm"
                    >
                      <div>
                        <div className="text-[9.5px] font-semibold text-slate-800">
                          {v.name}
                        </div>
                        <div className="text-[8px] text-slate-400">{v.time}</div>
                      </div>
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[8.5px] font-semibold text-slate-700">
                        Check Out
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3-5: Vehicle Scanner + 3D Model Car Preview + Recognized / Logged */}
          {isScanner && (
            <div className="flex flex-1 flex-col overflow-hidden bg-[#eef9f7]">
              {/* Top App Bar */}
              <div className="flex items-center gap-2 bg-[#eef9f7] px-3 py-2 text-slate-900">
                <ArrowLeft className="h-4 w-4 text-slate-700" />
                <span className="text-xs font-bold">Vehicle</span>
              </div>

              {/* Live 3D Model Car Camera Viewfinder */}
              <div className="relative flex-1 overflow-hidden bg-[#041d20]">
                <canvas ref={canvasRef} className="h-full w-full" />

                {/* Prompt pill while scanning */}
                {step === "scan" && (
                  <div className="absolute top-3 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-[9.5px] font-medium text-white backdrop-blur-sm">
                    Point the camera at the number plate
                  </div>
                )}

                {/* Scan sweep line */}
                {step === "scan" && (
                  <div
                    className="pointer-events-none absolute inset-x-5 h-0.5 bg-gradient-to-r from-transparent via-[#8ff3e4] to-transparent shadow-[0_0_12px_#8ff3e4]"
                    style={{ top: `${26 + scanProgress * 46}%` }}
                  />
                )}
              </div>

              {/* Bottom Controls: Scanning vs Detected vs Logged */}
              {!isDetected ? (
                <div className="grid grid-cols-2 gap-2 bg-white px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                  <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-[10px] font-semibold text-slate-700">
                    <Keyboard className="h-3.5 w-3.5 text-slate-500" />
                    Type Number
                  </div>
                  <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-[10px] font-semibold text-slate-700">
                    <Flashlight className="h-3.5 w-3.5 text-slate-500" />
                    Light
                  </div>
                </div>
              ) : (
                <div className="space-y-2 bg-white px-3 py-2.5 shadow-[0_-8px_24px_rgba(2,21,22,0.12)]">
                  {/* Resident Vehicle Card */}
                  <div className="rounded-xl border border-emerald-400/70 bg-emerald-50/50 px-3 py-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700">
                      <Car className="h-3.5 w-3.5" />
                      Resident vehicle
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-extrabold tracking-wide text-slate-900">
                      {PLATE_TEXT}
                    </div>
                    <div className="text-[9.5px] text-slate-500">A-101 • Car</div>
                  </div>

                  {!isLogged ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-center gap-1 rounded-lg bg-[#0d9488] py-2 text-[10px] font-bold text-white shadow-sm ring-2 ring-[#8ff3e4]">
                          <ClipboardList className="h-3 w-3" />
                          Log Entry
                        </div>
                        <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white py-2 text-[10px] font-semibold text-slate-700">
                          Log Exit
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-center rounded-lg border border-slate-200 py-1.5 text-[9.5px] font-medium text-slate-600">
                          Scan Another
                        </div>
                        <div className="flex items-center justify-center rounded-lg border border-slate-200 py-1.5 text-[9.5px] font-medium text-slate-600">
                          Change Number
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-50 py-2 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Logged: {PLATE_TEXT}
                      </div>
                      <div className="flex items-center justify-center rounded-lg border border-slate-200 py-1.5 text-[9.5px] font-semibold text-slate-700">
                        Scan Another
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
