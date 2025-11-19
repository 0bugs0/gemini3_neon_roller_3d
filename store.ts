import { create } from 'zustand';
import { GameState } from './types';
import { STAGE_COLORS, GAME_CONFIG } from './constants';

interface GameStore extends GameState {
  startGame: () => void;
  endGame: () => void;
  resetGame: () => void;
  toggleHardMode: () => void;
  togglePause: () => void;
  quitGame: () => void;
  updateGameLoop: (delta: number) => void; // Called every frame to update distance/stage
  addCoins: (amount: number) => void;
  setSpeed: (speed: number) => void;
  setStage: (stage: number) => void;
  setLanes: (lanes: number) => void;
  setCurrentColor: (color: string) => void;
}

// Cumulative distances for the first 9 stages in Normal Mode (Progressive difficulty)
// Standard Stage Length = 500m
// Stage 1: 10% (50m) -> Total 50
// Stage 2: 20% (100m) -> Total 150
// Stage 3: 30% (150m) -> Total 300
// Stage 4: 40% (200m) -> Total 500
// Stage 5: 50% (250m) -> Total 750
// Stage 6: 60% (300m) -> Total 1050
// Stage 7: 70% (350m) -> Total 1400
// Stage 8: 80% (400m) -> Total 1800
// Stage 9: 90% (450m) -> Total 2250
// Stage 10+: 100% (500m)
const NORMAL_STAGE_THRESHOLDS = [
  50, 150, 300, 500, 750, 1050, 1400, 1800, 2250
];

export const useGameStore = create<GameStore>((set, get) => ({
  isPlaying: false,
  isGameOver: false,
  isPaused: false,
  score: 0,
  coins: 0,
  distance: 0,
  stage: 1,
  speed: GAME_CONFIG.BASE_SPEED,
  lanes: GAME_CONFIG.BASE_LANES,
  isHardMode: false,
  currentColor: STAGE_COLORS[0],

  toggleHardMode: () => set((state) => ({ isHardMode: !state.isHardMode })),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  
  startGame: () => set((state) => ({ 
    isPlaying: true, 
    isGameOver: false,
    isPaused: false,
    distance: 0,
    score: 0,
    coins: 0,
    stage: 1,
    // Hard Mode starts at max speed immediately
    speed: state.isHardMode 
      ? GAME_CONFIG.BASE_SPEED * GAME_CONFIG.MAX_SPEED_MULTIPLIER 
      : GAME_CONFIG.BASE_SPEED,
    lanes: GAME_CONFIG.BASE_LANES,
    currentColor: STAGE_COLORS[0]
  })),

  endGame: () => set({ isPlaying: false, isGameOver: true }),

  resetGame: () => set({ 
    isPlaying: false, 
    isGameOver: false, 
    isPaused: false,
    distance: 0,
    score: 0,
    coins: 0,
    stage: 1 
  }),

  quitGame: () => set({
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    distance: 0,
    score: 0,
    coins: 0,
    stage: 1
  }),

  addCoins: (amount) => set((state) => ({ 
    coins: state.coins + amount,
    score: state.score + (amount * 10) // Coins also add to score
  })),

  setSpeed: (speed) => set({ speed }),
  setStage: (stage) => set({ stage }),
  setLanes: (lanes) => set({ lanes }),
  setCurrentColor: (currentColor) => set({ currentColor }),

  updateGameLoop: (delta) => {
    const state = get();
    if (!state.isPlaying || state.isGameOver || state.isPaused) return;

    const newDistance = state.distance + (state.speed * delta);
    
    // Calculate Stage
    let newStage = 1;

    if (state.isHardMode) {
      // Hard Mode: Standard Linear Progression (500m per stage)
      newStage = Math.floor(newDistance / GAME_CONFIG.STAGE_LENGTH) + 1;
    } else {
      // Normal Mode: Progressive shortened stages for the first 9 levels
      if (newDistance < NORMAL_STAGE_THRESHOLDS[0]) newStage = 1;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[1]) newStage = 2;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[2]) newStage = 3;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[3]) newStage = 4;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[4]) newStage = 5;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[5]) newStage = 6;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[6]) newStage = 7;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[7]) newStage = 8;
      else if (newDistance < NORMAL_STAGE_THRESHOLDS[8]) newStage = 9;
      else {
        // Stage 10+: Linear 500m increments starting from the end of stage 9
        const extraDist = newDistance - NORMAL_STAGE_THRESHOLDS[8];
        newStage = 10 + Math.floor(extraDist / GAME_CONFIG.STAGE_LENGTH);
      }
    }
    
    // Calculate Speed
    let newSpeed = state.speed;
    
    if (state.isHardMode) {
      // Hard Mode: Constant Max Speed
      newSpeed = GAME_CONFIG.BASE_SPEED * GAME_CONFIG.MAX_SPEED_MULTIPLIER;
    } else {
      // Normal Mode: Accelerate until stage 10
      const speedStage = Math.min(newStage, 10);
      const progress = (speedStage - 1) / 9; // 0 to 1
      const addedSpeed = (GAME_CONFIG.BASE_SPEED * GAME_CONFIG.MAX_SPEED_MULTIPLIER - GAME_CONFIG.BASE_SPEED) * progress;
      newSpeed = GAME_CONFIG.BASE_SPEED + addedSpeed;
    }

    // Calculate Lanes
    let newLanes = 3;
    if (newStage >= 10) newLanes = 4;
    if (newStage >= 100) newLanes = 5;
    if (newStage >= 1000) newLanes = 6;

    // Color
    const colorIndex = (newStage - 1) % STAGE_COLORS.length;
    const newColor = STAGE_COLORS[colorIndex];

    set({
      distance: newDistance,
      score: Math.floor(newDistance) + (state.coins * 100),
      stage: newStage,
      speed: newSpeed,
      lanes: newLanes,
      currentColor: newColor
    });
  }
}));