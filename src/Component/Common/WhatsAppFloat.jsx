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
      className="fixed bottom-14 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366]">
      <div className="motion-reduce:animate-none absolute left-0 top-0 z-10 h-full w-full animate-ping rounded-full bg-[#25d366]"></div>
      <div className="relative z-20">
        <WhatsAppIcon
          size={30}
          color="#FFFFFF"
          className="relative z-10"
        />
      </div>
    </a>
  );
}
