import { buildWhatsAppUrl } from "../Utils";
import WhatsAppIcon from "../../assets/images/WhatsAppIcon";

export default function WhatsAppFloat() {
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp about Society Management System"
      class="fixed bottom-4 right-4 z-50 inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#25d366]">
      <div class="absolute z-10 top-0 left-0 w-full h-full rounded-full bg-[#25d366] animate-ping"></div>
      <div class="relative z-20">
        <WhatsAppIcon
          size={30}
          color="#FFFFFF"
          className="relative z-10"
        />
      </div>
    </a>
  );
}
