import './App.css';
import Navbar from './Component/Common/Navbar';
import Strip from './Component/Common/Strip';
import WhatsAppFloat from './Component/Common/WhatsAppFloat';
import LandingPage from './Component/intro/LandingPage';

function App() {
  return (
    <div id="top" className="App min-h-screen bg-[#021516] text-white">
      <Navbar />
      <main>
      </main>
      <WhatsAppFloat />
      <Strip />
      <LandingPage wipeOffsetY={12} wipeAt={2500} />
    </div>
  );
}

export default App;
