import React, { useState } from 'react';
import Ktv2Dashboard from '../components/features/ktv2/Ktv2Dashboard';
import GudFundSection from '../components/features/gudfund/GudFundSection';
import BankIcon from '../components/common/BankIcon';
import LaunchCountdown from '../components/common/LaunchCountdown';
import RewardsPausedNotice from '../components/common/RewardsPausedNotice';

const HomePage: React.FC = () => {
  const [currentTokenSymbol, setCurrentTokenSymbol] = useState<string | null>('Shina');

  const handleSymbolLoaded = (symbol: string | null) => {
    setCurrentTokenSymbol(symbol);
  };

  // COUNTDOWN SETTINGS
  const showCountdown = import.meta.env.VITE_SHOW_COUNTDOWN === 'true';
  const launchDate = new Date(import.meta.env.VITE_COUNTDOWN_LAUNCH_DATE || 0);

  return (
    <div style={{paddingTop: '80px'}} className="p-4 px-0 md:px-4 max-w-6xl mx-auto relative">
      {showCountdown && <LaunchCountdown targetDate={launchDate} title="Launching In" />}

      <div className="flex justify-center items-center gap-2 mb-10">
        <BankIcon className="text-pink-500 md:w-16 md:h-16 w-12 h-12" />
        <h1 className="bg-linear-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent font-bold text-3xl md:text-4xl">{currentTokenSymbol || ''} Burn Bank</h1>
      </div>

      {/* Temporary: remove this line when reward distributions resume. */}
      <RewardsPausedNotice />

      <Ktv2Dashboard onSymbolLoaded={handleSymbolLoaded} />
      
      <GudFundSection />
    </div>
  );
};

export default HomePage;