import { useEffect } from "react";

const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  " ",
  "Spacebar",
  "Home",
  "End",
]);

let stepScrollLockBypass = false;

export function setStepScrollLockBypass(bypass) {
  stepScrollLockBypass = Boolean(bypass);
}

export function isStepScrollLockBypassed() {
  return stepScrollLockBypass;
}

/**
 * Prevents wheel, touch, keyboard, and scrollbar advance scrolling
 * while the current step animation (`isAnimatingRef.current`) is running.
 * Scroll is immediately re-enabled when `isAnimatingRef.current` becomes false
 * or when a direct navbar jump bypasses step scroll locks.
 */
export function useStepScrollLock(isAnimatingRef, lockedScrollYRef) {
  useEffect(() => {
    const clearLockIfBypassed = () => {
      if (!stepScrollLockBypass) return false;
      isAnimatingRef.current = false;
      if (lockedScrollYRef) lockedScrollYRef.current = null;
      return true;
    };

    const preventIfAnimating = (e) => {
      if (clearLockIfBypassed() || !isAnimatingRef.current) return;
      if (e.cancelable) {
        e.preventDefault();
      }
      e.stopPropagation();
    };

    const preventKeyIfAnimating = (e) => {
      if (clearLockIfBypassed() || !isAnimatingRef.current) return;
      if (!SCROLL_KEYS.has(e.key)) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
    };

    const clampScrollIfAnimating = () => {
      if (clearLockIfBypassed() || !isAnimatingRef.current) return;
      if (
        typeof lockedScrollYRef?.current === "number" &&
        Math.abs(window.scrollY - lockedScrollYRef.current) > 1
      ) {
        window.scrollTo({
          top: lockedScrollYRef.current,
          left: 0,
          behavior: "instant",
        });
      }
    };

    window.addEventListener("wheel", preventIfAnimating, { passive: false, capture: true });
    window.addEventListener("touchmove", preventIfAnimating, { passive: false, capture: true });
    window.addEventListener("keydown", preventKeyIfAnimating, { capture: true });
    window.addEventListener("scroll", clampScrollIfAnimating, { passive: true });

    return () => {
      isAnimatingRef.current = false;
      window.removeEventListener("wheel", preventIfAnimating, { capture: true });
      window.removeEventListener("touchmove", preventIfAnimating, { capture: true });
      window.removeEventListener("keydown", preventKeyIfAnimating, { capture: true });
      window.removeEventListener("scroll", clampScrollIfAnimating);
    };
  }, [isAnimatingRef, lockedScrollYRef]);
}
