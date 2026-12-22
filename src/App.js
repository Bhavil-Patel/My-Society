import { useEffect, useState } from 'react';
import './App.css';
import Navbar from './Component/Common/Navbar';
import Strip from './Component/Common/Strip';
import WhatsAppFloat from './Component/Common/WhatsAppFloat';
import LandingPage from './Component/Intro/LandingPage';
import Hero from './Component/Hero/Hero';
import Community from './Component/Community';

function App() {
  const [heroScrolled, setHeroScrolled] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [navUnlockTrigger, setNavUnlockTrigger] = useState(0);
  const [restartTrigger, setRestartTrigger] = useState(0);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  const handleNavigate = (id, href) => {
    if (id === 'community') {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      setNavUnlockTrigger((n) => n + 1);
      requestAnimationFrame(() => {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    if (id === 'top' || id === 'smart-gate') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      setRestartTrigger((n) => n + 1);
      return;
    }
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div id="top" className="App min-h-screen bg-[#021516] text-white">
      <Navbar forceScrolled={heroScrolled} onNavigate={handleNavigate} />
      <main>
        <Hero
          onScrollStateChange={setHeroScrolled}
          introDone={introDone}
          navUnlockTrigger={navUnlockTrigger}
          restartTrigger={restartTrigger}
        />
        <Community />
      </main>
      <WhatsAppFloat />
      <Strip />
      <LandingPage wipeOffsetY={12} wipeAt={2500} onComplete={() => setIntroDone(true)} />
    </div>
  );
}

export default App;
