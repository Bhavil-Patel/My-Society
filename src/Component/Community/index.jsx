import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, HelpCircle, Megaphone, Vote } from "lucide-react";
import { PollSection } from "./PollSection";
import { NoticeSection } from "./NoticeSection";
import { HelpDeskSection } from "./HelpDeskSection";
import { AmenitiesSection } from "./AmenitiesSection";

const COMMUNITY_OPTIONS = [
  {
    id: "poll",
    label: "Poll",
    subtitle: "Admin sends a poll → Resident taps lock-screen notification → Votes in app",
    icon: Vote,
  },
  {
    id: "notice",
    label: "Notice",
    subtitle: "Admin broadcasts notice → Resident taps lock-screen alert → Acknowledges",
    icon: Megaphone,
  },
  {
    id: "helpdesk",
    label: "HelpDesk",
    subtitle: "Resident raises support ticket on mobile → Appears live on Admin computer",
    icon: HelpCircle,
  },
  {
    id: "amenities",
    label: "Amenities",
    subtitle: "Resident books amenity slot → Animated GPay UPI payment & confirmed pass",
    icon: CalendarCheck,
  },
];

export default function Community() {
  const [selectedCommunity, setSelectedCommunity] = useState("poll");
  const activeMeta = COMMUNITY_OPTIONS.find((opt) => opt.id === selectedCommunity);

  return (
    <section
      id="community"
      className="relative scroll-mt-0 overflow-x-clip bg-[#021516] px-3 pt-20 pb-16 text-white sm:px-6 sm:pt-24 sm:pb-24 lg:px-10 lg:pt-28 lg:pb-28 xl:px-14"
    >
      {/* Subtle Ambient Teal Glow */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[min(92vw,960px)] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(15,163,168,0.45) 0%, rgba(2,21,22,0) 72%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8ff3e4]/25 bg-[#052a2c]/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#8ff3e4] uppercase">
            <span className="h-2 w-2 rounded-full bg-[#0fa3a8]" />
            Community Experience
          </div>

          <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Everything your society needs,{" "}
            <span className="text-[#8ff3e4]">connected live</span>.
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
            {activeMeta?.subtitle}
          </p>

          {/* 4 Radio Buttons */}
          <fieldset className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:mt-7 sm:gap-3">
            <legend className="sr-only">Select Community Feature</legend>
            {COMMUNITY_OPTIONS.map((option) => {
              const Icon = option.icon;
              const checked = selectedCommunity === option.id;
              return (
                <label
                  key={option.id}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm ${checked
                    ? "border-[#8ff3e4] bg-[#0fa3a8] text-white shadow-[0_10px_28px_rgba(15,163,168,0.38)]"
                    : "border-white/15 bg-[#052326]/80 text-[#8ff3e4]/85 hover:border-[#8ff3e4]/45 hover:bg-[#073135]"
                    }`}
                >
                  <input
                    type="radio"
                    name="communitySection"
                    value={option.id}
                    checked={checked}
                    onChange={() => setSelectedCommunity(option.id)}
                    className="h-3.5 w-3.5 cursor-pointer accent-[#8ff3e4]"
                  />
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </fieldset>
        </div>

        {/* Dynamic Result Based on Selected Radio Button */}
        <div className="mt-8 sm:mt-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCommunity}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {selectedCommunity === "poll" && (
                <PollSection onSelectCommunity={setSelectedCommunity} />
              )}
              {selectedCommunity === "notice" && (
                <NoticeSection onSelectCommunity={setSelectedCommunity} />
              )}
              {selectedCommunity === "helpdesk" && (
                <HelpDeskSection onSelectCommunity={setSelectedCommunity} />
              )}
              {selectedCommunity === "amenities" && (
                <AmenitiesSection onSelectCommunity={setSelectedCommunity} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
