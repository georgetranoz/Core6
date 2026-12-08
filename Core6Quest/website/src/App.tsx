import React, { useState } from 'react';
import { CartridgeSwitcher } from './components/CartridgeSwitcher';
import { Core6BrandFooter } from './components/Core6BrandFooter';
import { HostAudioArchitecture } from './components/HostAudioArchitecture';
import { HowItPlaysSection } from './components/HowItPlaysSection';
import { Navbar } from './components/Navbar';
import { PlaytestModal } from './components/PlaytestModal';
import { PricingAndManifesto } from './components/PricingAndManifesto';
import { StealthHero } from './components/StealthHero';
import { TacticalShotPreview } from './components/TacticalShotPreview';
import { TwoTierMapShowcase } from './components/TwoTierMapShowcase';
import { CARTRIDGES } from './data/cartridges';
import type { CartridgeId } from './types/core6';

export function App() {
  const [activeCartridgeId, setActiveCartridgeId] =
    useState<CartridgeId>('lumenos-reset');
  const [isPlaytestOpen, setIsPlaytestOpen] = useState(false);

  const activeCartridge = CARTRIDGES[activeCartridgeId];

  const handleOpenPlaytest = () => {
    setIsPlaytestOpen(true);
  };

  const handleClosePlaytest = () => {
    setIsPlaytestOpen(false);
  };

  const handleJumpToPreview = () => {
    const target = document.getElementById('tactical-preview');
    if (!target) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div
      data-cartridge={activeCartridgeId}
      style={
        {
          '--accent-cartridge': activeCartridge.themeAccentHex,
        } as React.CSSProperties
      }
      className="min-h-screen bg-[#06090F] text-[#F1F5F9]"
    >
      <Navbar onOpenPlaytest={handleOpenPlaytest} />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <StealthHero
          onOpenPlaytest={handleOpenPlaytest}
          onJumpToPreview={handleJumpToPreview}
        />

        <HowItPlaysSection />

        <CartridgeSwitcher
          activeCartridgeId={activeCartridgeId}
          onSelectCartridge={setActiveCartridgeId}
        />

        <TacticalShotPreview cartridge={activeCartridge} />

        <TwoTierMapShowcase cartridge={activeCartridge} />

        <HostAudioArchitecture />

        <PricingAndManifesto onOpenPlaytest={handleOpenPlaytest} />
      </main>

      <Core6BrandFooter onOpenPlaytest={handleOpenPlaytest} />

      <PlaytestModal open={isPlaytestOpen} onClose={handleClosePlaytest} />
    </div>
  );
}

export default App;
