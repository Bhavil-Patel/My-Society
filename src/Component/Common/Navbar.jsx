import { useEffect, useRef, useState } from "react";
import logo from "../../assets/images/logo.svg";
import { ChevronRight } from "lucide-react";
import { buildWhatsAppUrl } from "../Utils";

const NAV_ITEMS = [
  { id: "smart-gate", label: "Smart Gate", href: "#scene-gate" },
  { id: "community", label: "Community", href: "#community" },
  { id: "customization", label: "Customization", href: "#customization" },
];

/* Liquid glass styles: dark frosted backdrop (blur + tint), edge highlights, one-time sheen */
const GLASS_CSS = `
.lg-glass {
  position: relative;
  isolation: isolate;
  background: linear-gradient(
    135deg,
    rgba(6, 44, 47, 0.84) 0%,
    rgba(3, 24, 26, 0.76) 50%,
    rgba(6, 44, 47, 0.82) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.45),
    inset 0 -1px 0 rgba(255,255,255,0.12),
    inset 1px 0 0 rgba(255,255,255,0.22),
    inset -1px 0 0 rgba(255,255,255,0.12),
    inset 0 0 24px rgba(143,243,228,0.06),
    0 14px 36px rgba(0,12,15,0.55),
    0 2px 8px rgba(0,0,0,0.25);
}
/* Backdrop: strong frosted blur so scrolled text never bleeds through */
.lg-glass::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -2;
  border-radius: inherit;
  -webkit-backdrop-filter: blur(22px) saturate(160%);
  backdrop-filter: blur(22px) saturate(160%);
}
/* Specular sheen that sweeps once on load */
.lg-glass::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(
    105deg,
    transparent 30%,
    rgba(255,255,255,0.45) 48%,
    transparent 66%
  );
  background-size: 250% 100%;
  background-position: 130% 0;
  animation: lg-sheen 1.4s 0.55s cubic-bezier(.22,.8,.3,1) 1 forwards;
}
@keyframes lg-sheen { to { background-position: -30% 0; } }
@keyframes lg-drop {
  from { opacity: 0; transform: translateY(-28px) scale(0.9); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
.lg-drop { animation: lg-drop 0.8s cubic-bezier(.34,1.45,.5,1) both; }
.lg-text { text-shadow: 0 1px 8px rgba(0,25,30,0.45); }
@media (prefers-reduced-motion: reduce) {
  .lg-drop, .lg-glass::after { animation: none; }
  .lg-glass *, .lg-glass { transition-duration: 0.01ms !important; }
}
`;

export default function Navbar({
  brandName = "My Society",
  forceScrolled = false,
  onNavigate,
}) {
  const [scrolled, setScrolled] = useState(false);
  const isScrolled = scrolled || forceScrolled;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [pill, setPill] = useState({ left: 0, width: 0, visible: false, instant: false });

  const wrapRef = useRef(null);
  const navListRef = useRef(null);
  const itemRefs = useRef({});
  const targetIdRef = useRef(null);
  targetIdRef.current = hoveredId || activeId;

  /* Compact on scroll */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Escape + click outside close the mobile menu */
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [mobileOpen]);

  /* Scroll spy for the active link */
  useEffect(() => {
    const targets = NAV_ITEMS.map((item) => ({
      id: item.id,
      el: document.querySelector(item.href),
    })).filter((t) => t.el);

    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const hit = targets.find((t) => t.el === entry.target);
            if (hit) setActiveId(hit.id);
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );

    targets.forEach((t) => observer.observe(t.el));
    return () => observer.disconnect();
  }, []);

  /* Sliding glass indicator */
  const moveTo = (id, instant = false) => {
    const el = itemRefs.current[id];
    if (!el) return;
    setPill((prev) => ({
      left: el.offsetLeft,
      width: el.offsetWidth,
      visible: true,
      instant: instant || !prev.visible,
    }));
  };

  const restorePill = (instant = false) => {
    const targetId = hoveredId || activeId;
    if (targetId) moveTo(targetId, instant);
    else setPill((p) => ({ ...p, visible: false }));
  };

  useEffect(() => {
    restorePill(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, hoveredId]);

  /* Keep pill locked to active/hovered item during navbar shrink/expand and window resize */
  useEffect(() => {
    const listEl = navListRef.current;
    if (!listEl) return;

    const syncInstant = () => {
      const targetId = targetIdRef.current;
      if (!targetId) return;
      const el = itemRefs.current[targetId];
      if (!el) return;
      setPill({ left: el.offsetLeft, width: el.offsetWidth, visible: true, instant: true });
    };

    let skipFirst = true;
    const ro = new ResizeObserver(() => {
      if (skipFirst) {
        skipFirst = false;
        return;
      }
      syncInstant();
    });
    ro.observe(listEl);
    Object.values(itemRefs.current).forEach((el) => {
      if (el) ro.observe(el);
    });
    window.addEventListener("resize", syncInstant);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncInstant);
    };
  }, []);

  const handleLinkClick = (e, href, id) => {
    setMobileOpen(false);

    if (onNavigate) {
      e.preventDefault();
      onNavigate(id, href);
      return;
    }

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const whatsappUrl = buildWhatsAppUrl();

  return (
    <>
      <style>{GLASS_CSS}</style>

      {/* SVG filter used for the glass refraction */}
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "absolute" }}
      >
        <filter
          id="lg-distort"
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.02"
            numOctaves="2"
            seed="3"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softNoise"
            scale="22"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      <header
        className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 font-['Bricolage_Grotesque',system-ui,sans-serif] sm:top-4"
      >
        <div
          ref={wrapRef}
          className={`lg-drop pointer-events-auto w-full max-w-[420px] transition-[width] duration-500 ease-out md:max-w-none ${isScrolled
            ? "md:w-[min(92vw,860px)]"
            : "md:w-[min(92vw,1040px)]"
            }`}
        >
          <div className="lg-glass overflow-hidden rounded-[28px] md:rounded-full">
            <nav
              aria-label="Primary Navigation"
              className="flex h-14 items-center justify-between gap-2 p-1.5 pl-2.5 md:h-[68px] md:gap-4 lg:gap-6 md:py-2 md:pl-4 md:pr-2.5"
            >
              {/* Brand */}
              <a
                href="#top"
                onClick={(e) => handleLinkClick(e, "#top", "top")}
                className="group flex items-center gap-2.5 rounded-full text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/70"
              >
                <img
                  src={logo}
                  alt={`${brandName} logo`}
                  className="h-9 w-9 rounded-full object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[8deg] group-hover:scale-105"
                />
                <div
                  className={`overflow-hidden whitespace-nowrap transition-all duration-500 ease-out ${isScrolled
                    ? "max-w-0 opacity-0 md:max-w-0"
                    : "max-w-[160px] opacity-100"
                    }`}
                >
                  <div className="lg-text flex flex-col pr-1 leading-none">
                    <span className="text-base font-extrabold tracking-tight">
                      {brandName}
                    </span>
                  </div>
                </div>
              </a>

              {/* Desktop links with sliding glass indicator */}
              <ul
                ref={navListRef}
                className="relative hidden items-center md:flex md:flex-1 md:justify-center md:gap-1 lg:gap-2"
                onMouseLeave={() => setHoveredId(null)}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 my-auto h-9 will-change-[transform,width] ${pill.instant
                    ? "transition-none"
                    : "transition-[transform,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    }`}
                  style={{
                    transform: `translate3d(${pill.left}px, 0, 0)`,
                    width: pill.width,
                  }}
                >
                  <span
                    className={`block h-full w-full rounded-full bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(255,255,255,0.12),0_4px_16px_rgba(143,243,228,0.16)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${pill.visible ? "scale-100 opacity-100" : "scale-90 opacity-0"
                      }`}
                  />
                </span>
                {NAV_ITEMS.map((item) => (
                  <li
                    key={item.id}
                    ref={(el) => (itemRefs.current[item.id] = el)}
                  >
                    <a
                      href={item.href}
                      aria-current={activeId === item.id ? "true" : undefined}
                      onMouseEnter={() => setHoveredId(item.id)}
                      onFocus={() => setHoveredId(item.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={(e) => handleLinkClick(e, item.href, item.id)}
                      className={`lg-text relative block whitespace-nowrap rounded-full px-3.5 py-2.5 text-[15px] font-medium transition-[color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/70 lg:px-5 ${activeId === item.id || hoveredId === item.id
                        ? "text-white"
                        : "text-white/80 hover:text-white"
                        }`}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-1.5">
                {/* CTA */}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex h-10 items-center gap-1 rounded-full bg-[#8ff3e4]/90 pl-4 pr-3 text-sm font-bold md:h-12 md:pl-6 md:pr-4 md:text-[15px] text-[#03282b] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_4px_16px_rgba(143,243,228,0.4)] transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-[#a6f7ec] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_8px_24px_rgba(143,243,228,0.55)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 active:translate-y-0 active:scale-95"
                >
                  <span>Book Demo</span>
                  <ChevronRight
                    size={16}
                    strokeWidth={2.6}
                    className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                  />
                </a>

                {/* Mobile hamburger that morphs into a close icon */}
                <button
                  type="button"
                  aria-label={
                    mobileOpen ? "Close navigation menu" : "Open navigation menu"
                  }
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-nav-drawer"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff3e4]/70 md:hidden"
                >
                  <span
                    className={`absolute h-[2px] w-[18px] rounded-full bg-current transition-all duration-300 ${mobileOpen ? "rotate-45" : "-translate-y-[6px]"
                      }`}
                  />
                  <span
                    className={`absolute h-[2px] w-[18px] rounded-full bg-current transition-all duration-300 ${mobileOpen ? "scale-x-0 opacity-0" : "opacity-100"
                      }`}
                  />
                  <span
                    className={`absolute h-[2px] w-[18px] rounded-full bg-current transition-all duration-300 ${mobileOpen ? "-rotate-45" : "translate-y-[6px]"
                      }`}
                  />
                </button>
              </div>
            </nav>

            {/* Mobile drawer: expands inside the same glass shape */}
            <div
              id="mobile-nav-drawer"
              aria-hidden={!mobileOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out md:hidden ${mobileOpen
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
                }`}
            >
              <div className="min-h-0 overflow-hidden">
                <ul className="space-y-1 px-2 pb-3 pt-1">
                  {NAV_ITEMS.map((item, i) => (
                    <li
                      key={item.id}
                      className={`transition-all duration-500 ease-out ${mobileOpen
                        ? "translate-y-0 opacity-100"
                        : "-translate-y-2 opacity-0"
                        }`}
                      style={{ transitionDelay: mobileOpen ? `${80 + i * 60}ms` : "0ms" }}
                    >
                      <a
                        href={item.href}
                        tabIndex={mobileOpen ? 0 : -1}
                        onClick={(e) => handleLinkClick(e, item.href, item.id)}
                        className={`lg-text block rounded-2xl px-4 py-3 text-base font-semibold transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:translate-x-1 hover:bg-white/10 hover:text-white ${activeId === item.id
                          ? "bg-white/[0.12] text-white"
                          : "text-white/85"
                          }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}