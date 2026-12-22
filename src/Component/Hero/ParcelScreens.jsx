import { useEffect, useRef } from "react";
import {
  ArrowLeft, Car, HeartHandshake, KeyRound, Package, Plus,
  ScanLine, Settings, UserPlus, X,
} from "lucide-react";
// Adjust this path to where your 3DModels folder is
import { drawDeliveryDriver3D } from "../3DModels/DeliveryDriver3D";
import { formatTime12, useCurrentTime } from "../Utils";

/* The "photo": your 3D delivery person holding the parcel */
function ParcelPhoto({ thumb = false, className = "" }) {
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

    ctx.fillStyle = "#0f4247";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#263236";
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    drawDeliveryDriver3D(ctx, {
      x: w / 2,
      y: h * (thumb ? 1.15 : 0.92),
      yaw: -Math.PI * 0.36,
      scale: h / (thumb ? 60 : 80),
      carryParcel: 1,
    });
  }, [thumb]);

  return <canvas ref={ref} className={className} />;
}

export function AppHome({ highlight }) {
  const now = useCurrentTime();
  const tiles = [
    ["New visitor", UserPlus], ["Code / QR", KeyRound], ["Daily help", HeartHandshake],
    ["Scan vehicle", ScanLine], ["Parcels", Package], ["Parking", Car],
  ];
  const inside = [
    ["Riya Shah • B-102", formatTime12(new Date(now.getTime() - 12 * 60 * 1000))],
    ["Nakul Trivedi • A-101", `${formatTime12(new Date(now.getTime() - 78 * 60 * 1000))} • Slot 128`],
    ["Neha Verma • B-102", formatTime12(new Date(now.getTime() - 195 * 60 * 1000))],
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#eef9f7] px-3 pt-2 text-left">
      <div className="flex items-center gap-2 rounded-2xl bg-white p-3">
        <div className="flex-1">
          <div className="text-[11px] font-bold leading-tight">Main Gate • Close Digit Residency</div>
          <div className="mt-1 text-[9px] text-slate-500">On duty: Rahul Sharma</div>
        </div>
        <span className="text-[9px]">Online</span>
        <Settings className="h-3.5 w-3.5" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {tiles.map(([name, Icon], i) => (
          <div
            key={name}
            className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-semibold ${
              i === 0 ? "bg-[#00827c] text-white" : "bg-white"
            } ${name === highlight ? "ring-2 ring-[#0d9488]" : ""}`}
          >
            <Icon className="h-4 w-4" />
            {name}
          </div>
        ))}
      </div>

      <div className="mt-3 text-[11px] font-bold">Inside now (8)</div>
      {inside.map(([name, since]) => (
        <div key={name} className="mt-1.5 flex items-center justify-between rounded-xl bg-white px-2.5 py-2">
          <div>
            <div className="text-[10px] font-semibold">{name}</div>
            <div className="text-[8px] text-slate-500">Guest • since {since}</div>
          </div>
          <span className="rounded-lg border border-slate-100 px-2 py-1 text-[8.5px] font-semibold">Check Out</span>
        </div>
      ))}
    </div>
  );
}

export function Keyboard({ pressed }) {
  return (
    <div className="space-y-1 bg-[#111213] px-1 py-1.5 text-white">
      {["1234567890", "qwertyuiop", "asdfghjkl", "⇧zxcvbnm⌫"].map((row) => (
        <div key={row} className="flex justify-center gap-[3px]">
          {[...row].map((k) => (
            <span
              key={k}
              className={`flex h-6 w-[22px] items-center justify-center rounded text-[11px] ${
                k === pressed ? "bg-[#a8c7fa] text-black" : "bg-[#2c2d30]"
              }`}
            >
              {k}
            </span>
          ))}
        </div>
      ))}
      <div className="flex gap-1 text-[9px]">
        <span className="rounded-full bg-[#2c2d30] px-2 py-1">?123</span>
        <span className="flex-1 rounded bg-[#2c2d30] py-1 text-center">English</span>
        <span className="rounded-full bg-[#a8c7fa] px-3 py-1 text-black">✓</span>
      </div>
    </div>
  );
}

function Field({ label, value, placeholder, active }) {
  return (
    <div>
      <div className="mb-0.5 text-[9px] text-slate-500">{label}</div>
      <div
        className={`flex min-h-[28px] items-center rounded-lg border bg-white px-2.5 text-[10px] ${
          active ? "border-[#0d9488]" : "border-slate-200"
        } ${value ? "text-slate-900" : "text-slate-400"}`}
      >
        {value || (!active && placeholder)}
        {active && <span className="h-3 w-px animate-pulse bg-[#0d9488]" />}
      </div>
    </div>
  );
}

export function ParcelScreens({ step, progress = 0 }) {
  if (step === "parcel-camera" || step === "parcel-shot") {
    return (
      <div className="flex flex-1 flex-col bg-black">
        <div className="relative flex-1">
          <ParcelPhoto className="h-full w-full" />
          {step === "parcel-shot" && <div className="absolute inset-0 bg-white/60" />}
        </div>
        <div className="flex items-center justify-between px-3 py-3 text-[10px] font-semibold">
          <span className="rounded-lg bg-white px-3 py-1.5 text-slate-800">Cancel</span>
          <span className="rounded-lg bg-[#0d9488] px-5 py-1.5 text-white">Take Photo</span>
          <span className="rounded-lg bg-white px-3 py-1.5 text-slate-800">Flip</span>
        </div>
      </div>
    );
  }

  const isForm = step === "parcel-form" || step === "parcel-photo";
  const hasPhoto = step === "parcel-photo";
  const saved = step === "parcel-saved";
  // form progress: 0-0.3 types the flat, 0.35 selects it, 0.4-0.95 types the courier
  const typed = (word, from, to) =>
    word.slice(0, Math.floor(Math.min(1, Math.max(0, (progress - from) / (to - from))) * word.length));
  const flat = hasPhoto ? "A-101" : typed("A-101", 0, 0.3);
  const flatPicked = hasPhoto || progress >= 0.35;
  const courier = hasPhoto ? "Amazon" : typed("Amazon", 0.4, 0.95);
  const typing = step === "parcel-form";
  const pressed = (flatPicked ? courier : flat).slice(-1).toLowerCase();

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-[#eef9f7] px-3 pt-2 text-left">
      <div className="flex items-center gap-2 text-xs font-bold">
        <ArrowLeft className="h-4 w-4" /> Parcels
      </div>
      <div className="mt-3 flex items-center justify-center gap-1 rounded-lg bg-[#0d9488] py-2 text-[10px] font-bold text-white">
        <Plus className="h-3 w-3" /> Receive Parcel
      </div>
      <div className="mt-3 text-[10px] font-bold">At the gate ({saved ? 1 : 0})</div>

      {saved ? (
        <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
          <ParcelPhoto thumb className="h-9 w-9 rounded-lg" />
          <span className="flex-1 text-[10px] font-semibold">A-101 • Amazon</span>
          <span className="rounded-lg border border-slate-200 px-2 py-1 text-[8.5px] font-semibold">
            Hand Over
          </span>
        </div>
      ) : (
        <div className="mt-1.5 text-[9px] text-slate-500">No parcels waiting at the gate.</div>
      )}

      {isForm && (
        <div className="absolute inset-0 flex flex-col justify-end overflow-hidden bg-black/45">
          <div className="space-y-1.5 rounded-t-2xl bg-[#eef9f7] p-3">
            <div className="flex items-center justify-between text-[11px] font-bold">
              Receive parcel <X className="h-3.5 w-3.5" />
            </div>
            {flatPicked ? (
              <div>
                <div className="mb-0.5 text-[9px] text-slate-500">Flat</div>
                <div className="flex justify-between rounded-lg border border-[#0d9488] bg-[#d9efec] px-2.5 py-1.5 text-[10px]">
                  <b>A-101</b> <span>Change</span>
                </div>
              </div>
            ) : (
              <Field label="Flat" value={flat} placeholder="Type flat, e.g. A-101" active />
            )}
            <Field
              label="Courier (optional)"
              value={courier}
              placeholder="Amazon, Flipkart..."
              active={typing && flatPicked}
            />
            <Field label="Description (optional)" value="" />
            {hasPhoto ? (
              <ParcelPhoto thumb className="h-14 w-14 rounded-lg" />
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white py-1.5 text-center text-[10px] font-semibold">
                Take Photo (Optional)
              </div>
            )}
            <div
              className={`rounded-lg bg-[#0d9488] py-2 text-center text-[10px] font-bold text-white ${
                hasPhoto && progress > 0.6 ? "ring-2 ring-[#8ff3e4]" : ""
              }`}
            >
              Save & Notify Resident
            </div>
          </div>
          {typing && <Keyboard pressed={pressed} />}
        </div>
      )}
    </div>
  );
}