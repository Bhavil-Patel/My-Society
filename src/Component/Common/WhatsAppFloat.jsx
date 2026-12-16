import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "../Utils";

export default function WhatsAppFloat() {
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp about Society Management System"
      className="group fixed bottom-14 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#25D366] px-4 py-3 text-sm font-extrabold text-[#032110] shadow-[0_10px_30px_rgba(37,211,102,0.45)] transition-all duration-300 hover:scale-105 hover:bg-[#2ee573] hover:shadow-[0_14px_36px_rgba(37,211,102,0.6)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-7"
    >
      <span className="relative flex h-5 w-5 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 opacity-60" />
        <MessageCircle size={20} strokeWidth={2.4} className="relative" />
      </span>
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  );
}
