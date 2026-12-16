const whatsappNumber = process.env.REACT_APP_WHATSAPP_NUMBER;
const whatsappMessage = process.env.REACT_APP_WHATSAPP_MESSAGE;

export function buildWhatsAppUrl() {
    const encoded = encodeURIComponent(whatsappMessage);
    const cleanPhone = whatsappNumber ? whatsappNumber.replace(/[^\d]/g, "") : "";
    return cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;
}