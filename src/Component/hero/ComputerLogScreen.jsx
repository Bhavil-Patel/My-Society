import { forwardRef } from "react";
import {
  Activity,
  Building2,
  Calendar,
  Camera,
  Car,
  ChevronDown,
  Download,
  FileSpreadsheet,
  HelpCircle,
  LayoutGrid,
  Megaphone,
  Plus,
  Search,
  Settings,
  Users,
  Video,
  Vote,
} from "lucide-react";

const PREVIOUS_LOGS = [
  {
    plate: "GJ27DK8899",
    color: "Blue",
    type: "CAR",
    camera: "Cam 1",
    location: "Entry Gate - Entry",
    confidence: "65%",
    ago: "1 days ago",
    date: "16 Dec, 6:42 pm",
    carTone: "#3b82f6",
  },
  {
    plate: "GJ02HP7321",
    color: "Blue",
    type: "CAR",
    camera: "Cam 1",
    location: "Entry Gate - Entry",
    confidence: "33%",
    ago: "1 days ago",
    date: "16 Dec, 5:42 pm",
    carTone: "#2563eb",
  },
  {
    plate: "GJ01HP7321",
    color: "Blue",
    type: "CAR",
    camera: "Cam 1",
    location: "Entry Gate - Entry",
    confidence: "69%",
    ago: "2 days ago",
    date: "15 Dec, 5:41 pm",
    carTone: "#1d4ed8",
  },
];

function VehicleThumb({ color = "#0d9488", isNew = false, isBike = false }) {
  return (
    <div
      className={`relative flex h-7 w-10 shrink-0 items-center justify-center overflow-hidden rounded border ${isNew
        ? "border-[#0fa3a8]/50 bg-[#052a2c]"
        : "border-slate-200 bg-slate-800"
        }`}
    >
      <div className="absolute inset-x-0 bottom-0 h-2.5 bg-slate-700/80" />
      {isBike ? (
        <svg viewBox="0 0 40 24" className="relative z-10 h-5 w-8" aria-hidden="true">
          {/* Handlebars & mirrors */}
          <path d="M11 8 L15 9.5 L25 9.5 L29 8" stroke="#cbd5e1" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <circle cx="10.5" cy="7" r="1.3" fill="#334155" />
          <circle cx="29.5" cy="7" r="1.3" fill="#334155" />
          {/* Rider helmet & Amazon teal/orange shoulders */}
          <path d="M14.5 11 Q20 8.5 25.5 11 L24 14.5 L16 14.5 Z" fill="#007185" />
          <rect x="17" y="10.5" width="6" height="2" rx="0.8" fill="#ff9900" />
          <circle cx="20" cy="6" r="2.8" fill="#1e293b" />
          <rect x="18.2" y="5.2" width="3.6" height="1.3" rx="0.5" fill="#0f172a" />
          {/* Front fork, wheel & headlamp */}
          <rect x="18.2" y="14" width="3.6" height="8" rx="1.6" fill="#0f172a" />
          <circle cx="20" cy="11.5" r="2" fill="#fef08a" />
          {/* Front number plate */}
          <rect x="16.5" y="14.2" width="7" height="2.2" rx="0.4" fill="#f8fafc" />
        </svg>
      ) : (
        <svg viewBox="0 0 40 24" className="relative z-10 h-5 w-8" aria-hidden="true">
          <path
            d="M7 15 L10 9.5 Q11.5 8 14 8 L26 8 Q28.5 8 30 9.5 L33 15 Z"
            fill={color}
          />
          <rect x="6" y="13.5" width="28" height="4.5" rx="1.5" fill={color} />
          <rect x="12" y="9.5" width="16" height="3.5" rx="0.8" fill="#cbd5e1" opacity="0.85" />
          <rect x="15" y="15.2" width="10" height="2" rx="0.4" fill="#f8fafc" />
          <circle cx="9.5" cy="15.5" r="1.3" fill="#fef08a" />
          <circle cx="30.5" cy="15.5" r="1.3" fill="#fef08a" />
        </svg>
      )}
    </div>
  );
}

export const ComputerLogScreen = forwardRef(function ComputerLogScreen(
  { logAdded = false, selectedRole = "resident" },
  ref
) {
  const isBike = selectedRole === "service-partner";
  return (
    <div
      ref={ref}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#021516]/35 px-3 pt-14 opacity-0 backdrop-blur-xl backdrop-saturate-150 sm:px-6 sm:pt-0"
      aria-live="polite"
    >
      <div className="max-h-[calc(100dvh-5rem)] w-full max-w-[820px] overflow-y-auto sm:max-h-none sm:overflow-visible">
        {/* Computer Monitor Bezel */}
        <div className="overflow-hidden rounded-2xl border-[6px] border-[#0b2528] bg-[#f4fbfa] shadow-[0_32px_90px_rgba(2,21,22,0.75)] ring-1 ring-[#8ff3e4]/35">
          {/* App Layout: Left Mint Sidebar + Main Content */}
          <div className="flex min-h-[380px] sm:min-h-[420px]">

            {/* Right Main Panel */}
            <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-[#f5fcfb] via-[#f8fafc] to-[#ebf4ff]">
              {/* Page Body */}
              <div className="flex-1 p-3 sm:p-4">
                {/* Header + Action Buttons */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                      CCTV cameras
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span>
                        Connect CCTV cameras and watch live feeds from this panel.
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        Live
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm">
                      <Activity className="h-3 w-3 text-slate-500" />
                      Test All
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#0d9488] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
                      <Plus className="h-3 w-3" />
                      Add Camera
                    </span>
                  </div>
                </div>

                {/* Sub-navigation Tabs */}
                <div className="mt-3 flex items-center gap-1.5 text-[10px]">
                  <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-500">
                    <LayoutGrid className="h-3 w-3" />
                    Live wall (2)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-500">
                    <Video className="h-3 w-3" />
                    All cameras (2)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 font-semibold text-slate-900 shadow-sm">
                    <Car className="h-3 w-3 text-slate-700" />
                    Vehicle logs
                  </span>
                </div>

                {/* Filter Bar */}
                <div className="mt-2.5 flex flex-wrap items-end justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/95 p-2.5 shadow-sm">
                  <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-5">
                    <div>
                      <div className="mb-0.5 text-[8.5px] font-medium text-slate-500">
                        Search
                      </div>
                      <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] text-slate-400">
                        <Search className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">Number plate or color...</span>
                      </div>
                    </div>

                    <div>
                      <div className="mb-0.5 text-[8.5px] font-medium text-slate-500">
                        Camera
                      </div>
                      <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] text-slate-700">
                        <span className="truncate">All cameras</span>
                        <ChevronDown className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      </div>
                    </div>

                    <div>
                      <div className="mb-0.5 text-[8.5px] font-medium text-slate-500">
                        Vehicle type
                      </div>
                      <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] text-slate-700">
                        <span className="truncate">All types</span>
                        <ChevronDown className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <div className="mb-0.5 text-[8.5px] font-medium text-slate-500">
                        From
                      </div>
                      <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] text-slate-600">
                        <span>dd-mm-yyyy</span>
                        <Calendar className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      </div>
                    </div>

                    <div className="hidden sm:block">
                      <div className="mb-0.5 text-[8.5px] font-medium text-slate-500">
                        To
                      </div>
                      <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] text-slate-600">
                        <span>dd-mm-yyyy</span>
                        <Calendar className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[9.5px] font-semibold text-slate-700">
                    <Download className="h-2.5 w-2.5 text-slate-500" />
                    Export
                  </span>
                </div>

                {/* Vehicle Logs Table */}
                <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
                  {/* Table Header */}
                  <div className="grid grid-cols-12 border-b border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[8.5px] font-semibold tracking-wider text-slate-400 uppercase">
                    <div className="col-span-5 sm:col-span-4">Vehicle</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-3 hidden sm:block">Camera / Location</div>
                    <div className="col-span-2 sm:col-span-1">Confidence</div>
                    <div className="col-span-3 text-right sm:col-span-2">Timestamp</div>
                  </div>

                  {/* Newly Detected CCTV Log Row */}
                  <div
                    className={`grid grid-cols-12 items-center border-b px-3 transition-all duration-500 ${logAdded
                      ? "max-h-16 border-emerald-200 bg-emerald-50/75 py-2 opacity-100"
                      : "max-h-0 overflow-hidden border-transparent py-0 opacity-0"
                      }`}
                  >
                    <div className="col-span-5 flex items-center gap-2 sm:col-span-4">
                      <VehicleThumb color="#0d9488" isNew isBike={isBike} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-mono text-[10.5px] font-bold text-slate-900">
                            {isBike ? "MH 12 AZ 2048" : "MH 12 AB 4026"}
                          </span>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        </div>
                        <div className="text-[9px] text-slate-500">
                          {isBike ? "Amazon Delivery" : "Teal"}
                        </div>
                      </div>
                    </div>

                    <div className="col-span-2">
                      <span className="inline-block rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[8.5px] font-semibold text-slate-700">
                        {isBike ? "BIKE" : "CAR"}
                      </span>
                    </div>

                    <div className="col-span-3 hidden sm:block">
                      <div className="text-[10px] font-medium text-slate-800">Cam 1</div>
                      <div className="text-[8.5px] text-slate-400">
                        Entry Gate - Entry
                      </div>
                    </div>

                    <div className="col-span-2 text-[10px] font-semibold text-emerald-700 sm:col-span-1">
                      96%
                    </div>

                    <div className="col-span-3 text-right sm:col-span-2">
                      <div className="text-[10px] font-semibold text-emerald-700">
                        Just now
                      </div>
                      <div className="text-[8.5px] text-slate-400">
                        17 Dec, 10:15 am
                      </div>
                    </div>
                  </div>

                  {/* Existing Vehicle Log Rows */}
                  {PREVIOUS_LOGS.map((row, idx) => (
                    <div
                      key={`${row.plate}-${idx}`}
                      className="grid grid-cols-12 items-center border-b border-slate-100 px-3 py-2 last:border-b-0"
                    >
                      <div className="col-span-5 flex items-center gap-2 sm:col-span-4">
                        <VehicleThumb color={row.carTone} />
                        <div className="min-w-0">
                          <div
                            className={`truncate text-[10.5px] font-semibold ${row.plate === "Plate unreadable"
                              ? "text-slate-500"
                              : "font-mono text-slate-800"
                              }`}
                          >
                            {row.plate}
                          </div>
                          <div className="text-[9px] text-slate-400">{row.color}</div>
                        </div>
                      </div>

                      <div className="col-span-2">
                        <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[8.5px] font-semibold text-slate-600">
                          {row.type}
                        </span>
                      </div>

                      <div className="col-span-3 hidden sm:block">
                        <div className="text-[10px] font-medium text-slate-700">
                          {row.camera}
                        </div>
                        <div className="text-[8.5px] text-slate-400">
                          {row.location}
                        </div>
                      </div>

                      <div className="col-span-2 text-[10px] font-medium text-slate-700 sm:col-span-1">
                        {row.confidence}
                      </div>

                      <div className="col-span-3 text-right sm:col-span-2">
                        <div className="text-[10px] font-semibold text-slate-700">
                          {row.ago}
                        </div>
                        <div className="text-[8.5px] text-slate-400">{row.date}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Computer Monitor Stand */}
        <div className="mx-auto flex flex-col items-center">
          <div className="h-5 w-16 bg-gradient-to-b from-[#0b2528] to-[#05181a]" />
          <div className="h-2 w-40 rounded-full bg-[#0b2528] shadow-[0_10px_25px_rgba(2,21,22,0.6)] ring-1 ring-white/10" />
        </div>
      </div>
    </div>
  );
});
