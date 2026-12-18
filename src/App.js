import { useState } from 'react';
import './App.css';
import Navbar from './Component/Common/Navbar';
import Strip from './Component/Common/Strip';
import WhatsAppFloat from './Component/Common/WhatsAppFloat';
import LandingPage from './Component/Intro/LandingPage';
import Hero from './Component/Hero/Hero';
import Community from './Component/Community';

function App() {
  const [heroScrolled, setHeroScrolled] = useState(false);

  return (
    <div id="top" className="App min-h-screen bg-[#021516] text-white">
      <Navbar forceScrolled={heroScrolled} />
      <main>
        <Hero onScrollStateChange={setHeroScrolled} />
        <Community />
      </main>
      <WhatsAppFloat />
      <Strip />
      <LandingPage wipeOffsetY={12} wipeAt={2500} />
    </div>
  );
}

export default App;
