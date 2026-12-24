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
  const [restartTrigger, setRestartTrigger] = useState(0);
  const bypassCleanupRef = useRef(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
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

  const handleNavigate = (id, href) => {
    if (id === 'community' || id === 'customization') {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      setStepScrollLockBypass(true);
      setNavUnlockTrigger((n) => n + 1);
      if (id === 'customization') {
        setCustomizationJumpTrigger((n) => n + 1);
      }

      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
        bypassCleanupRef.current = null;
      }

      const clearBypass = () => {
        setStepScrollLockBypass(false);
        window.removeEventListener('scrollend', onScrollEnd);
        clearTimeout(fallbackTimer);
        if (bypassCleanupRef.current === clearBypass) {
          bypassCleanupRef.current = null;
        }
      };
      const onScrollEnd = () => clearBypass();
      const fallbackTimer = setTimeout(clearBypass, 1400);
      window.addEventListener('scrollend', onScrollEnd, { once: true });
      bypassCleanupRef.current = clearBypass;

      requestAnimationFrame(() => {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    if (id === 'top' || id === 'smart-gate') {
      if (bypassCleanupRef.current) {
        bypassCleanupRef.current();
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      setRestartTrigger((n) => n + 1);
      return;
    }
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    return () => {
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
          <Community />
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
