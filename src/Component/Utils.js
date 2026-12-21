import { useEffect, useState } from "react";

const whatsappNumber = process.env.REACT_APP_WHATSAPP_NUMBER;
const whatsappMessage = process.env.REACT_APP_WHATSAPP_MESSAGE;

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function buildWhatsAppUrl() {
    const encoded = encodeURIComponent(whatsappMessage);
    const cleanPhone = whatsappNumber ? whatsappNumber.replace(/[^\d]/g, "") : "";
    return cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;
}

export function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

export function toIsoDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function formatClock(date = new Date()) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    h = h % 12 || 12;
    return `${h}:${m}`;
}

export function formatTime12(date = new Date()) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    const suffix = h >= 12 ? "pm" : "am";
    h = h % 12 || 12;
    return `${h}:${m} ${suffix}`;
}

export function formatDayMonth(date = new Date()) {
    return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export function formatShortDayDate(date = new Date()) {
    return `${SHORT_DAYS[date.getDay()]}, ${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export function formatDateTime(date = new Date()) {
    return `${formatDayMonth(date)}, ${formatTime12(date)}`;
}

export function useCurrentTime(intervalMs = 30000) {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = setInterval(() => {
            setNow(new Date());
        }, intervalMs);
        return () => clearInterval(id);
    }, [intervalMs]);

    return now;
}
