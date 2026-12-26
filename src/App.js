import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import './App.css';
import Navbar from './Component/Common/Navbar';
import ScrollProgressBar from './Component/Common/ScrollProgressBar';
import Strip from './Component/Common/Strip';
import WhatsAppFloat from './Component/Common/WhatsAppFloat';
import AutoScrollFloat from './Component/Common/AutoScrollFloat';
import LandingPage from './Component/Intro/LandingPage';
import Hero from './Component/Hero/Hero';
import Community from './Component/Community';
import Customization from './Component/Customization';
import { setStepScrollLockBypass } from './Component/Community/useStepScrollLock';
import { loadCar3D } from './Component/3DModels/Car3D';
import { preloadResidentMan3D } from './Component/3DModels/ResidentMan3D';

const MemoCommunity = memo(Community);
const MemoCustomization = memo(Customization);

const PRELOAD_SPRITES = [
  '/models/rider-bike.webp',
  '/models/driver-sheet.webp',
  '/models/delivery-sheet.webp',
  '/models/delivery-carry.webp',
  '/models/guard-walk.webp',
  '/models/guard-actions.webp',
];

const CAR_MODEL_URL = '/models/mercedes-benz_sls_amg_coupe_black_series.glb';
const RESIDENT_MODEL_URL = '/models/Male Sitting Pose.fbx';
const LOAD_SAFETY_TIMEOUT_MS = 12000;

function App() {
  const [heroScrolled, setHeroScrolled] = useState(false);
  const [heroProgress, setHeroProgress] = useState(0);
  const [sectionsLoaded, setSectionsLoaded] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [firstDriveDone, setFirstDriveDone] = useState(false);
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

  // Wait for window load, fonts, DOM images, 3D models, and sprite sheets before revealing the hero
  useEffect(() => {
    let cancelled = false;
    let settled = false;

    const finishLoading = () => {
      if (cancelled || settled) return;
      settled = true;
      setSectionsLoaded(true);
    };

    const safetyTimer = setTimeout(finishLoading, LOAD_SAFETY_TIMEOUT_MS);

    const waitForWindowLoad = () =>
      new Promise((resolve) => {
        if (document.readyState === 'complete') {
          resolve();
          return;
        }
        window.addEventListener('load', resolve, { once: true });
      });

    const waitForFonts = () =>
      document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();

    const waitForImages = () => {
      const images = Array.from(document.querySelectorAll('img'));
      if (!images.length) return Promise.resolve();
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

    // Download sprite sheets cleanly without forcing synchronous multi-MB main-thread decode during intro
    const preloadSprites = () =>
      Promise.all(
        PRELOAD_SPRITES.map(
          (src) =>
            new Promise((resolve) => {
              const img = new Image();
              img.onload = resolve;
              img.onerror = resolve;
              img.src = src;
              if (img.complete) resolve();
            })
        )
      );

    // Warm the HTTP cache for the 6.8 MB FBX on the network thread with ZERO main-thread JS parsing stall
    const prefetchResidentModel = () =>
      fetch(RESIDENT_MODEL_URL, { cache: 'force-cache' })
        .then((res) => (res.ok ? res.blob() : null))
        .catch(() => null);

    const preloadCarModel = () => loadCar3D(CAR_MODEL_URL).catch(() => {});

    const waitForPaint = () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

    const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const startLoading = async () => {
      await waitMs(160);
      if (cancelled) return;

      await Promise.all([
        waitForWindowLoad(),
        waitForFonts(),
        preloadSprites(),
        prefetchResidentModel(),
        preloadCarModel(),
      ]);
      if (cancelled) return;

      await waitForImages();
      await waitForPaint();
      if (cancelled) return;

      clearTimeout(safetyTimer);
      finishLoading();
    };

    startLoading();

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, []);

  // Parse the already-cached 6.8 MB resident FBX only AFTER the first car drive finishes
  // so synchronous FBX parsing never stalls the car running animation on first scroll
  useEffect(() => {
    if (!firstDriveDone) return;
    let cancelled = false;
    const kickOff = () => {
      if (!cancelled) {
        preloadResidentMan3D(RESIDENT_MODEL_URL).catch(() => {});
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(kickOff, { timeout: 2000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback?.(id);
      };
    }
    const timer = setTimeout(kickOff, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [firstDriveDone]);

  const handleFirstDriveComplete = useCallback(() => {
    setFirstDriveDone(true);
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
        <ScrollProgressBar visible={introDone} heroProgress={heroProgress} />
        <Navbar forceScrolled={heroScrolled} onNavigate={handleNavigate} />
        <main>
          <Hero
            onScrollStateChange={setHeroScrolled}
            onHeroProgressChange={setHeroProgress}
            onFirstDriveComplete={handleFirstDriveComplete}
            introDone={introDone}
            navUnlockTrigger={navUnlockTrigger}
            customizationJumpTrigger={customizationJumpTrigger}
            restartTrigger={restartTrigger}
          />
          <MemoCommunity
            navUnlockTrigger={navUnlockTrigger}
            customizationJumpTrigger={customizationJumpTrigger}
            smartGateResetTrigger={smartGateResetTrigger}
          />
          <MemoCustomization />
        </main>
        <AutoScrollFloat
          introDone={introDone}
          navUnlockTrigger={navUnlockTrigger}
          onRestartFromTop={() => handleNavigate('top', '#top')}
          onNavigateSection={handleNavigate}
        />
        <WhatsAppFloat />
        <Strip />
        <LandingPage
          wipeOffsetY={12}
          minDuration={1600}
          ready={sectionsLoaded}
          onComplete={() => setIntroDone(true)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
