import { useEffect, useRef } from "react";
import { ArrowLeft, Camera, Loader2, ScanFace, ScanLine } from "lucide-react";
import { drawCarDriver3D } from "../3DModels/CarDriver3D";
import { Keyboard } from "./ParcelScreens";

/** Mini 3D portrait of the visitor (CarDriver3D) for avatar and visitor photo thumbnails. */
export function VisitorPortrait({ className = "", round = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const w = canvas?.clientWidth;
    const h = canvas?.clientHeight;
    if (!ctx || !w || !h) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#103a40");
    bg.addColorStop(1, "#25343b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawCarDriver3D(ctx, {
      x: w * 0.5,
      y: h * 1.48,
      yaw: -Math.PI * 0.42,
      scale: h / 38,
      walkPhase: 0,
      walkBlend: 0,
    });
  }, []);

  return (
    <canvas
      ref={ref}
      className={`${round ? "rounded-full" : "rounded-lg"} ${className}`}
    />
  );
}

function InputBox({ label, value, placeholder, active = false }) {
  return (
    <div>
      <div className="mb-0.5 text-[8.5px] font-medium text-slate-600">{label}</div>
      <div
        className={`flex h-7 items-center rounded-lg border bg-white px-2.5 text-[9.5px] ${
          active ? "border-[#0d9488] ring-1 ring-[#0d9488]/30" : "border-slate-200/80"
        } ${
          value ? "font-medium text-slate-900" : "text-slate-400"
        }`}
      >
        <span className="truncate">{value || (!active ? placeholder : "")}</span>
        {active && <span className="ml-0.5 h-3 w-px animate-pulse bg-[#0d9488]" />}
      </div>
    </div>
  );
}

export function VisitorScreens({ step, progress = 0 }) {
  if (step === "visitor-approved") {
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-[#eef9f7] px-3 pt-1.5 text-left">
        <div className="flex items-center gap-2 py-1 text-xs font-bold text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Visitor</span>
        </div>

        {/* Visitor summary */}
        <div className="mt-2.5 flex items-center gap-2.5">
          <VisitorPortrait className="h-14 w-14 shrink-0 border border-white shadow-sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold text-slate-900">
              Nakul Sharma
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-slate-700">
              Guest → A-101
            </div>
            <div className="mt-0.5 font-mono text-[9.5px] text-slate-500">
              MH12AB4026
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[8.5px] font-bold text-emerald-800">
                Inside
              </span>
              <span className="inline-block rounded-full bg-[#d9efec] px-2 py-0.5 text-[8.5px] font-bold text-[#006b66]">
                Slot 128
              </span>
            </div>
          </div>
        </div>

        {/* Approval message */}
        <p className="mt-3.5 text-[11px] font-semibold leading-snug text-[#047857]">
          Approved by Aarav Patel. Direct to Slot 128.
        </p>

        {/* Actions */}
        <div className="mt-3.5 space-y-2">
          <div className="rounded-xl bg-white py-2 text-center text-[10px] font-bold text-slate-800 shadow-sm">
            Check Out
          </div>
          <div className="rounded-xl bg-white py-2 text-center text-[10px] font-bold text-slate-800 shadow-sm">
            Back To Gate
          </div>
        </div>
      </div>
    );
  }

  if (step === "visitor-countdown") {
    const remaining = Math.max(118, 120 - Math.floor(progress * 2.5));
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-[#eef9f7] px-3 pt-1.5 text-left">
        <div className="flex items-center gap-2 py-1 text-xs font-bold text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Visitor</span>
        </div>

        {/* Visitor summary */}
        <div className="mt-2.5 flex items-center gap-2.5">
          <VisitorPortrait className="h-14 w-14 shrink-0 border border-white shadow-sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold text-slate-900">
              Nakul Sharma
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-slate-700">
              Guest → A-101
            </div>
            <div className="mt-0.5 font-mono text-[9.5px] text-slate-500">
              MH12AB4026
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="inline-block rounded-full bg-[#fef3c7] px-2 py-0.5 text-[8.5px] font-bold text-[#92400e]">
                Waiting
              </span>
              <span className="inline-block rounded-full bg-[#d9efec] px-2 py-0.5 text-[8.5px] font-bold text-[#006b66]">
                Slot 128
              </span>
            </div>
          </div>
        </div>

        {/* Countdown card */}
        <div className="mt-4 rounded-2xl bg-white px-4 py-5 text-center shadow-sm">
          <div className="text-[10.5px] font-semibold text-[#78350f]">
            Asking A-101...
          </div>
          <div className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#78350f] tabular-nums">
            {remaining}s
          </div>
          <p className="mt-2 text-[9.5px] leading-relaxed text-[#92400e]/85">
            The resident has been sent an alert. Please ask the visitor to wait.
          </p>
        </div>

        {/* Back to gate button */}
        <div className="mt-3 rounded-xl bg-white py-2 text-center text-[10px] font-semibold text-slate-800 shadow-sm">
          Back To Gate
        </div>
      </div>
    );
  }

  const isEmpty = step === "visitor-form-empty";
  const isTypingFlat = step === "visitor-flat-typing";
  const isFlatFilled = step === "visitor-flat-filled";
  const isReady = step === "visitor-ready" || step === "visitor-asking";
  const isAsking = step === "visitor-asking";
  const isTappingSlot = step === "visitor-ready" && progress >= 0.28 && progress < 0.72;
  const slotSelected = isAsking || (step === "visitor-ready" && progress >= 0.62);

  const flatTyped =
    isReady || isFlatFilled
      ? "A-101"
      : isTypingFlat
        ? "A-101".slice(0, Math.floor(Math.min(1, Math.max(0, progress * 1.15)) * 5))
        : "";
  const pressedKey = isTypingFlat ? flatTyped.slice(-1).toLowerCase() : "";
  const highlightScanFace = isEmpty && progress > 0.45;
  const highlightPlateScan = isFlatFilled && progress > 0.35;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#eef9f7] px-3 pt-1.5 text-left">
      <div className="flex items-center gap-2 py-1 text-xs font-bold text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>New visitor</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 pb-2">
        {/* Flat & Visitor type (shown at top until scrolled down to parking/submit) */}
        {!isReady && (
          <>
            <InputBox
              label="Flat"
              value={flatTyped}
              placeholder="Type flat, e.g. A-101"
              active={isTypingFlat}
            />

            <div>
              <div className="mb-1 text-[8.5px] font-medium text-slate-600">
                Visitor type
              </div>
              <div className="flex gap-1.5">
                {["Guest", "Delivery", "Cab", "Service"].map((t, i) => (
                  <span
                    key={t}
                    className={`rounded-lg px-2 py-1 text-[9px] font-semibold ${
                      i === 0
                        ? "bg-[#00827c] text-white"
                        : "bg-white text-slate-700"
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Face recognition card */}
        <div className="rounded-xl bg-white p-2 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold text-slate-900">
                Face recognition
              </div>
              <div className="text-[8px] leading-tight text-slate-500">
                {isEmpty
                  ? "Scan the visitor's face to fill in their details."
                  : "Returning visitor. Check the details below."}
              </div>
            </div>
            {isEmpty ? (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#00827c] px-2 py-1.5 text-[9px] font-semibold text-white transition-all ${
                  highlightScanFace ? "ring-2 ring-[#8ff3e4] scale-[1.03]" : ""
                }`}
              >
                <ScanFace className="h-3 w-3" />
                Scan Face
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[8.5px] font-semibold text-slate-700">
                <ScanFace className="h-3 w-3" />
                Scan Again
              </span>
            )}
          </div>

          {!isEmpty && (
            <div className="mt-1.5 flex items-center gap-2 border-t border-slate-100 pt-1.5">
              <VisitorPortrait round className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold text-slate-900">
                  Nakul Sharma
                </div>
                <div className="text-[8.5px] text-slate-500">9876543210</div>
              </div>
            </div>
          )}
        </div>

        <InputBox
          label="Visitor name"
          value={isEmpty ? "" : "Nakul Sharma"}
          placeholder="Visitor name"
        />

        <InputBox
          label="Mobile number (optional)"
          value={isEmpty ? "" : "9876543210"}
          placeholder="98765 43210"
        />

        {/* Vehicle number + Scan button */}
        <div>
          <div className="mb-0.5 text-[8.5px] font-medium text-slate-600">
            Vehicle number (optional)
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className={`flex h-7 flex-1 items-center rounded-lg border border-slate-200/80 bg-white px-2.5 text-[9.5px] ${
                isReady ? "font-mono font-semibold text-slate-900" : "text-slate-400"
              }`}
            >
              {isReady ? "MH12AB4026" : "MH12AB1234"}
            </div>
            <span
              className={`inline-flex h-7 items-center gap-1 rounded-lg bg-white px-2.5 text-[9px] font-semibold text-slate-700 shadow-sm ${
                highlightPlateScan ? "ring-2 ring-[#0d9488] text-[#0d9488]" : ""
              }`}
            >
              <ScanLine className="h-3 w-3" />
              Scan
            </span>
          </div>
        </div>

        {/* Visitor parking (shown when scrolled to bottom / ready) */}
        {isReady && (
          <div className="rounded-xl bg-white p-2 shadow-sm">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[8.5px] font-semibold text-slate-700">
                Visitor parking
              </span>
              <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[7.5px] font-bold text-emerald-700 tabular-nums">
                {slotSelected ? "4 empty" : "5 empty"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span
                className={`flex items-center justify-center rounded-lg border py-1 text-[8px] transition-all duration-200 ${
                  slotSelected
                    ? "border-slate-200 bg-slate-50 font-medium text-slate-500"
                    : "border-[#00827c] bg-[#00827c] font-bold text-white"
                }`}
              >
                No Slot
              </span>
              <span
                className={`relative flex flex-col items-center justify-center rounded-lg py-1 transition-all duration-200 ${
                  slotSelected
                    ? "bg-[#00827c] text-white shadow-sm ring-2 ring-[#8ff3e4]"
                    : "border border-dashed border-emerald-300 bg-emerald-50/70 text-emerald-800"
                } ${isTappingSlot ? "scale-95 ring-2 ring-[#0d9488]" : ""}`}
              >
                <span className="text-[8.5px] font-extrabold leading-none">
                  128
                </span>
                <span
                  className={`mt-0.5 text-[6.5px] leading-none ${
                    slotSelected
                      ? "font-semibold text-[#c6faf2]"
                      : "font-medium text-emerald-600"
                  }`}
                >
                  {slotSelected ? "Selected" : "Empty"}
                </span>

                {/* Manual guard tap indicator on Slot 128 */}
                {isTappingSlot && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                  >
                    <span className="h-6 w-6 animate-ping rounded-full bg-[#0d9488]/45" />
                    <span className="absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-[#0d9488]/85 shadow-[0_2px_8px_rgba(2,21,22,0.45)]" />
                  </span>
                )}
              </span>
              {["129", "130", "131", "132"].map((slot) => (
                <span
                  key={slot}
                  className="flex flex-col items-center justify-center rounded-lg border border-dashed border-emerald-300 bg-emerald-50/70 py-1 text-emerald-800"
                >
                  <span className="text-[8.5px] font-bold leading-none">
                    {slot}
                  </span>
                  <span className="mt-0.5 text-[6.5px] font-medium leading-none text-emerald-600">
                    Empty
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Visitor photo */}
        {!isTypingFlat && (
          <div>
            <div className="mb-1 text-[8.5px] font-medium text-slate-600">
              Visitor photo
            </div>
            {isEmpty ? (
              <div className="flex items-center gap-3">
                <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#00827c] py-1.5 text-[9.5px] font-semibold text-white">
                  <Camera className="h-3 w-3" />
                  Take Photo
                </span>
                <span className="px-2 text-[9px] font-medium text-slate-600">
                  No Photo
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <VisitorPortrait className="h-11 w-11 border border-white shadow-sm" />
                <span className="rounded-lg bg-white px-3 py-1 text-[9px] font-semibold text-slate-700 shadow-sm">
                  Retake
                </span>
              </div>
            )}
          </div>
        )}

        {/* Bottom Ask Resident CTA */}
        <div className="mt-auto pt-1">
          <div
            className={`flex items-center justify-center gap-1.5 rounded-xl bg-[#00827c] py-2 text-center text-[10px] font-bold text-white shadow-sm transition-all ${
              isAsking ? "opacity-90 ring-2 ring-[#8ff3e4]" : ""
            }`}
          >
            {isAsking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isAsking ? "Asking Resident..." : "Ask Resident"}</span>
          </div>
        </div>
      </div>

      {isTypingFlat && (
        <div className="absolute inset-x-0 bottom-0 z-20">
          <Keyboard pressed={pressedKey} />
        </div>
      )}
    </div>
  );
}
