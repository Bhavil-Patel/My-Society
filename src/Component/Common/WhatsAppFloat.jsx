import { motion } from "framer-motion";
import { buildWhatsAppUrl } from "../Utils";
import WhatsAppIcon from "../../assets/images/WhatsAppIcon";

export default function WhatsAppFloat() {
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <motion.a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp about Society Management System"
      initial={{ opacity: 0, scale: 0.7, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.6, type: "spring", stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.08, y: -2 }}
      whileTap={{ scale: 0.94 }}
      className="group fixed bottom-14 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] shadow-[0_10px_28px_rgba(37,211,102,0.45)] transition-shadow duration-300 hover:shadow-[0_14px_34px_rgba(37,211,102,0.65)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/90"
    >
      {/* Subtle tooltip on desktop hover */}
      <span className="pointer-events-none absolute right-[calc(100%+12px)] hidden -translate-x-1 whitespace-nowrap rounded-full border border-white/15 bg-[#021516]/92 px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100 sm:block">
        Chat on WhatsApp
      </span>

      <span className="motion-reduce:animate-none absolute inset-0 z-10 animate-ping rounded-full bg-[#25d366]/55" />
      <span
        className="motion-reduce:animate-none absolute inset-[-4px] z-0 animate-soft-halo rounded-full bg-[#25d366]/25 blur-[2px]"
      />
      <span className="relative z-20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[8deg]">
        <WhatsAppIcon
          size={30}
          color="#FFFFFF"
          className="relative z-10"
        />
      </span>
    </motion.a>
  );
}
