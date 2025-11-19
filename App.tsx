import React, { useEffect, useState, useRef } from 'react';
import { GameScene } from './components/GameScene';
import { useGameStore } from './store';

interface FloatingText {
  id: number;
  text: string;
  x: number; // percentage
  y: number; // percentage
}

const App: React.FC = () => {
  const { 
    isPlaying, 
    isGameOver, 
    isPaused,
    score, 
    distance, 
    stage, 
    coins, 
    lanes,
    speed,
    isHardMode,
    startGame,
    resetGame,
    toggleHardMode,
    togglePause,
    quitGame
  } = useGameStore();

  // Floating Text Logic
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const prevCoins = useRef(coins);

  useEffect(() => {
    if (coins > prevCoins.current) {
      const diff = coins - prevCoins.current;
      const id = Date.now() + Math.random();
      
      // Add new floating text
      setFloatingTexts(prev => [...prev, { 
        id, 
        text: `+${diff}`, 
        x: 50 + (Math.random() * 10 - 5), // Randomize X slightly around center
        y: 60 
      }]);

      // Remove it after animation duration (matches CSS)
      setTimeout(() => {
        setFloatingTexts(prev => prev.filter(ft => ft.id !== id));
      }, 800);
    }
    prevCoins.current = coins;
  }, [coins]);

  // Reset prevCoins when game restarts
  useEffect(() => {
    if (!isPlaying) {
      prevCoins.current = 0;
      setFloatingTexts([]);
    }
  }, [isPlaying]);

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden font-sans select-none">
      
      {/* 3D Layer */}
      <div className="absolute inset-0 z-0">
        <GameScene />
      </div>

      {/* Floating Texts Layer */}
      {isPlaying && !isPaused && floatingTexts.map(ft => (
        <div 
          key={ft.id}
          className="absolute z-50 text-5xl font-black text-yellow-300 animate-float-up pointer-events-none"
          style={{ left: `${ft.x}%`, top: `${ft.y}%` }}
        >
          {ft.text}
        </div>
      ))}

      {/* HUD - Top Bar */}
      {isPlaying && !isGameOver && (
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
          <div className="flex flex-col gap-1">
             <div className="text-4xl font-bold text-yellow-400 drop-shadow-md">{Math.floor(score).toLocaleString()}</div>
             <div className="text-sm text-gray-300 font-mono">SCORE</div>
          </div>
          
          <div className="flex flex-col items-center">
               <div className={`px-3 py-1 rounded-full border ${isHardMode ? 'border-red-500 bg-red-900/50' : 'border-blue-500 bg-blue-900/50'}`}>
                   <span className="text-xs font-bold tracking-wider uppercase">{isHardMode ? 'HARDCORE' : 'NORMAL'}</span>
               </div>
               <div className="mt-2 text-xl font-bold">STAGE {stage}</div>
               <div className="text-xs text-gray-400">Speed: {Math.round(speed)} m/s</div>
          </div>

          <div className="flex flex-col gap-1 text-right">
              <div className="text-2xl font-bold text-green-400">${coins.toLocaleString()}</div>
              <div className="text-sm text-gray-300 font-mono">{Math.floor(distance)}m / Lanes: {lanes}</div>
              <div className="text-xs text-gray-500 mt-1">Press ESC to Pause</div>
          </div>
        </div>
      )}

      {/* Pause Menu */}
      {isPaused && !isGameOver && isPlaying && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-40 backdrop-blur-md">
            <h2 className="text-5xl font-black text-white mb-8 tracking-widest">PAUSED</h2>
            
            <div className="grid grid-cols-2 gap-12 mb-10 text-center">
               <div>
                   <div className="text-sm text-gray-400 uppercase tracking-widest">Current Score</div>
                   <div className="text-4xl font-bold text-yellow-400">{Math.floor(score).toLocaleString()}</div>
               </div>
               <div>
                   <div className="text-sm text-gray-400 uppercase tracking-widest">Coins Collected</div>
                   <div className="text-4xl font-bold text-green-400">${coins}</div>
               </div>
           </div>

            <div className="flex flex-col gap-4 w-64">
                <button 
                    onClick={togglePause}
                    className="w-full py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-transform hover:scale-105"
                >
                    RESUME
                </button>
                <button 
                    onClick={quitGame}
                    className="w-full py-3 border border-red-500 text-red-500 font-bold rounded-full hover:bg-red-900/30 transition-colors"
                >
                    QUIT TO MENU
                </button>
            </div>
        </div>
      )}

      {/* Main Menu Overlay */}
      {!isPlaying && !isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20 backdrop-blur-sm">
          <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-8 tracking-tighter filter drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
            NEON ROLLER
          </h1>
          
          <div className="bg-gray-900/90 p-8 rounded-xl border border-gray-700 shadow-2xl max-w-md w-full text-center backdrop-blur-md">
            <p className="mb-6 text-gray-300 text-sm">
              Dodge obstacles. Collect coins. Match colors.
              <br/>
              <span className="text-gray-500 mt-2 block">Use AD to Move, W/Space to Jump</span>
            </p>

            <div className="mb-8">
              <button 
                onClick={toggleHardMode}
                className={`relative w-full p-4 rounded-lg border transition-all duration-300 flex items-center justify-between ${isHardMode ? 'border-red-500 bg-red-900/20' : 'border-gray-600 bg-gray-800/50 hover:bg-gray-800'}`}
              >
                <div className="text-left">
                    <div className={`font-bold ${isHardMode ? 'text-red-400' : 'text-gray-200'}`}>
                        {isHardMode ? 'HARDCORE MODE' : 'NORMAL MODE'}
                    </div>
                    <div className="text-xs text-gray-400">
                        {isHardMode ? 'Deadly beams & High Speed' : 'Standard difficulty'}
                    </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${isHardMode ? 'border-red-500' : 'border-gray-500'}`}>
                    {isHardMode && <div className="w-3 h-3 bg-red-500 rounded-full" />}
                </div>
              </button>
            </div>

            <button 
              onClick={startGame}
              className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-lg text-xl transition-all transform hover:scale-105 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
            >
              START RUN
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 z-30 backdrop-blur-md">
           <h2 className="text-6xl font-black text-white mb-2 tracking-tight">CRASHED</h2>
           
           <div className="grid grid-cols-2 gap-12 mb-10 text-center mt-8">
               <div>
                   <div className="text-sm text-red-300 uppercase tracking-widest">Distance</div>
                   <div className="text-3xl font-mono font-bold">{Math.floor(distance)}m</div>
               </div>
               <div>
                   <div className="text-sm text-red-300 uppercase tracking-widest">Coins</div>
                   <div className="text-3xl font-mono font-bold">${coins}</div>
               </div>
           </div>
           
           <div className="bg-black/60 px-8 py-4 rounded-xl mb-10 border border-red-500/30">
               <div className="text-xs text-gray-400 uppercase text-center mb-1 tracking-widest">Final Score</div>
               <div className="text-5xl font-black text-yellow-400 drop-shadow-lg">{Math.floor(score).toLocaleString()}</div>
           </div>

           <div className="flex gap-4">
               <button 
                  onClick={() => { resetGame(); startGame(); }}
                  className="px-8 py-3 bg-white text-red-900 font-bold rounded-full text-lg hover:bg-gray-100 transition-transform hover:scale-105 shadow-lg"
                >
                  TRY AGAIN
                </button>
                
                <button 
                  onClick={quitGame}
                  className="px-8 py-3 border-2 border-white/20 text-white font-bold rounded-full text-lg hover:bg-white/10 transition-colors"
                >
                  MENU
                </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;