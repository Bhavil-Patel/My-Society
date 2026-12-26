import { forwardRef } from "react";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  ClipboardList,
  Flashlight,
  Keyboard,
} from "lucide-react";
import { MobilePhoneFrame } from "../Community/DeviceFrames";
import { AppHome, ParcelScreens } from "./ParcelScreens";
import { VisitorScreens } from "./VisitorScreens";

export const MobileGuardPreview = forwardRef(function MobileGuardPreview(
  { canvasRef, step = "home", scanProgress = 0, selectedRole = "resident" },
  ref
) {
  const isParcelFlow = selectedRole === "service-partner";
  const isVisitorFlow = selectedRole === "visitor";
  const plateText = "MH12AB4026";
  const isVisitorCamera =
    isVisitorFlow && (step === "visitor-face-scan" || step === "visitor-plate-scan");
  const isScanner =
    step === "scan" || step === "detected" || step === "logged" || isVisitorCamera;
  const isDetected = step === "detected" || step === "logged";
  const isLogged = step === "logged";

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-x-3 bottom-12 z-20 mx-auto w-[min(78vw,270px)] opacity-0 will-change-[transform,opacity] sm:inset-x-auto sm:right-5 sm:bottom-14 sm:mx-0 sm:w-[270px] lg:inset-y-0 lg:right-8 lg:my-auto lg:h-fit lg:w-[285px] xl:right-14"
      aria-live="polite"
    >
      <MobilePhoneFrame battery="73%" darkStatusBar={false} className="!w-full">
        {/* Screen */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#eef9f7] pt-6 text-slate-900">

          {/* App home (no wallpaper) */}
          {(step === "home" || step === "app") && (
            <AppHome
              highlight={
                isParcelFlow
                  ? "Parcels"
                  : isVisitorFlow
                    ? "New visitor"
                    : "Scan vehicle"
              }
            />
          )}

          {/* Parcel entry flow (service partner) */}
          {isParcelFlow && step.startsWith("parcel-") && (
            <ParcelScreens step={step} progress={scanProgress} />
          )}

          {/* Visitor entry flow (form & countdown screens) */}
          {isVisitorFlow && step.startsWith("visitor-") && !isVisitorCamera && (
            <VisitorScreens step={step} progress={scanProgress} />
          )}

          {/* Vehicle / face scanner flow (resident / visitor) */}
          {isScanner && (
            <div className="flex flex-1 flex-col overflow-hidden bg-[#eef9f7]">
              {/* Top App Bar */}
              <div className="flex items-center gap-2 px-3 py-2">
                <ArrowLeft className="h-4 w-4 text-slate-700" />
                <span className="text-xs font-bold">
                  {step === "visitor-face-scan"
                    ? "Face Recognition"
                    : step === "visitor-plate-scan"
                      ? "Scan Number Plate"
                      : "Vehicle"}
                </span>
              </div>

              {/* Live 3D Camera Viewfinder */}
              <div className="relative flex-1 overflow-hidden bg-[#041d20]">
                <canvas ref={canvasRef} className="h-full w-full" />

                {(step === "scan" || isVisitorCamera) && (
                  <>
                    <div className="absolute top-3 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-[9.5px] font-medium text-white backdrop-blur-sm">
                      {step === "visitor-face-scan"
                        ? scanProgress > 0.72
                          ? "Face matched: Nakul Sharma"
                          : "Scanning visitor face..."
                        : step === "visitor-plate-scan" && scanProgress > 0.78
                          ? "Detected: MH12AB4026"
                          : "Point the camera at the number plate"}
                    </div>
                    <div className="pointer-events-none absolute inset-x-5 inset-y-0 overflow-hidden">
                      <div
                        className="relative h-full w-full will-change-transform"
                        style={{ transform: `translate3d(0, ${26 + scanProgress * 46}%, 0)` }}
                      >
                        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#8ff3e4] to-transparent shadow-[0_0_12px_#8ff3e4]" />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Bottom Controls (plate scanner only) */}
              {step === "visitor-face-scan" ? null : !isDetected ? (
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
                  {/* Vehicle Card */}
                  <div className="rounded-xl border border-emerald-400/70 bg-emerald-50/50 px-3 py-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700">
                      <Car className="h-3.5 w-3.5" />
                      Resident vehicle
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-extrabold tracking-wide text-slate-900">
                      {plateText}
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
                        Logged: {plateText}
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
      </MobilePhoneFrame>
    </div>
  );
});