import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import './App.css';
import Navbar from './Component/Common/Navbar';
import Strip from './Component/Common/Strip';
import WhatsAppFloat from './Component/Common/WhatsAppFloat';
import LandingPage from './Component/Intro/LandingPage';
import Hero from './Component/Hero/Hero';
import Community from './Component/Community';
import Customization from './Component/Customization';
import { setStepScrollLockBypass } from './Component/Community/useStepScrollLock';

function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#0fa3a8] via-[#8ff3e4] to-[#ff7a59] shadow-[0_0_12px_rgba(143,243,228,0.45)]"
      style={{ scaleX }}
    />
  );
}

function App() {
  const [heroScrolled, setHeroScrolled] = useState(false);
  const [sectionsLoaded, setSectionsLoaded] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [navUnlockTrigger, setNavUnlockTrigger] = useState(0);
  const [customizationJumpTrigger, setCustomizationJumpTrigger] = useState(0);
  const [smartGateResetTrigger, setSmartGateResetTrigger] = useState(0);
  const [restartTrigger, setRestartTrigger] = useState(0);
  const bypassCleanupRef = useRef(null);
  const jumpTokenRef = useRef(0);
  const deferredJumpTimerRef = useRef(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // Wait for window load, fonts, and all section images before revealing the hero
  useEffect(() => {
    let cancelled = false;

    const waitForWindowLoad = () =>
      new Promise((resolve) => {
        if (document.readyState === 'complete') {
          resolve();
          return;
        }
        window.addEventListener('load', resolve, { once: true });
      });

    const waitForImages = () => {
      const images = Array.from(document.querySelectorAll('img'));
      return Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        })
      );
    };

    const waitForFonts = () =>
      document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();

    const waitForPaint = () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

    Promise.all([waitForWindowLoad(), waitForFonts()])
      .then(() => waitForImages())
      .then(() => waitForPaint())
      .then(() => {
        if (!cancelled) setSectionsLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const clearPendingJump = () => {
    jumpTokenRef.current += 1;
    if (deferredJumpTimerRef.current) {
      clearTimeout(deferredJumpTimerRef.current);
      deferredJumpTimerRef.current = null;
    }
    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.getAnimations?.().forEach((anim) => anim.cancel());
      mainEl.style.willChange = '';
      mainEl.style.opacity = '';
    }
  };

  const runSmoothJump = (performJump, afterJump) => {
    clearPendingJump();
    const token = jumpTokenRef.current;
    const mainEl = document.querySelector('main');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!mainEl || reduce || typeof mainEl.animate !== 'function') {
      performJump();
      afterJump?.();
      return;
    }

    mainEl.style.willChange = 'opacity';
    const fadeOut = mainEl.animate([{ opacity: 1 }, { opacity: 0.2 }], {
      duration: 130,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });

    fadeOut.onfinish = () => {
      if (jumpTokenRef.current !== token) return;
      performJump();
      requestAnimationFrame(() => {
        if (jumpTokenRef.current !== token) return;
        const fadeIn = mainEl.animate([{ opacity: 0.2 }, { opacity: 1 }], {
          duration: 240,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        });
        fadeIn.onfinish = () => {
          if (jumpTokenRef.current !== token) return;
          mainEl.style.willChange = '';
          mainEl.getAnimations?.().forEach((anim) => anim.cancel());
        };
        deferredJumpTimerRef.current = setTimeout(() => {
          deferredJumpTimerRef.current = null;
          if (jumpTokenRef.current !== token) return;
          afterJump?.();
        }, 60);
      });
    };
  };

  const handleNavigate = (id, href) => {
    if (id === 'customization') {
      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
        bypassCleanupRef.current = null;
      }
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      setStepScrollLockBypass(true);
      setNavUnlockTrigger((n) => n + 1);

      const targetEl = document.querySelector(href);
      const jumpToCustomization = () => {
        if (!targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const destY = Math.max(0, window.scrollY + rect.top);
        window.scrollTo({ top: destY, left: 0, behavior: 'instant' });
      };

      const clearBypass = () => {
        setStepScrollLockBypass(false);
        clearTimeout(fallbackTimer);
        if (bypassCleanupRef.current === clearBypass) {
          bypassCleanupRef.current = null;
        }
      };
      const fallbackTimer = setTimeout(clearBypass, 800);
      bypassCleanupRef.current = clearBypass;

      runSmoothJump(jumpToCustomization, () => {
        setCustomizationJumpTrigger((n) => n + 1);
        requestAnimationFrame(clearBypass);
      });
      return;
    }

    if (id === 'community') {
      clearPendingJump();
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      setStepScrollLockBypass(true);
      setNavUnlockTrigger((n) => n + 1);

      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
        bypassCleanupRef.current = null;
      }

      const targetEl = document.querySelector(href);
      const isAtTarget = () => {
        if (!targetEl) return true;
        const rect = targetEl.getBoundingClientRect();
        const atBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4;
        return Math.abs(rect.top) <= 120 || atBottom;
      };

      const clearBypass = () => {
        setStepScrollLockBypass(false);
        window.removeEventListener('scrollend', onScrollEnd);
        clearTimeout(fallbackTimer);
        if (bypassCleanupRef.current === clearBypass) {
          bypassCleanupRef.current = null;
        }
      };
      const onScrollEnd = () => {
        if (isAtTarget()) {
          clearBypass();
        }
      };
      const fallbackTimer = setTimeout(clearBypass, 4500);
      window.addEventListener('scrollend', onScrollEnd);
      bypassCleanupRef.current = clearBypass;

      requestAnimationFrame(() => {
        targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }

    if (id === 'top' || id === 'smart-gate') {
      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
        bypassCleanupRef.current = null;
      }
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      setStepScrollLockBypass(true);
      setNavUnlockTrigger((n) => n + 1);

      const clearBypass = () => {
        setStepScrollLockBypass(false);
        clearTimeout(fallbackTimer);
        if (bypassCleanupRef.current === clearBypass) {
          bypassCleanupRef.current = null;
        }
      };
      const fallbackTimer = setTimeout(clearBypass, 800);
      bypassCleanupRef.current = clearBypass;

      runSmoothJump(
        () => {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          setRestartTrigger((n) => n + 1);
        },
        () => {
          setSmartGateResetTrigger((n) => n + 1);
          requestAnimationFrame(clearBypass);
        }
      );
      return;
    }
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    return () => {
      clearPendingJump();
      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
      }
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="App min-h-screen bg-[#021516] text-white">
        <ScrollProgressBar />
        <Navbar forceScrolled={heroScrolled} onNavigate={handleNavigate} />
        <main>
          <Hero
            onScrollStateChange={setHeroScrolled}
            introDone={introDone}
            navUnlockTrigger={navUnlockTrigger}
            customizationJumpTrigger={customizationJumpTrigger}
            restartTrigger={restartTrigger}
          />
          <Community
            navUnlockTrigger={navUnlockTrigger}
            customizationJumpTrigger={customizationJumpTrigger}
            smartGateResetTrigger={smartGateResetTrigger}
          />
          <Customization />
        </main>
        <WhatsAppFloat />
        <Strip />
        <LandingPage
          wipeOffsetY={12}
          wipeAt={2500}
          ready={sectionsLoaded}
          onComplete={() => setIntroDone(true)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
