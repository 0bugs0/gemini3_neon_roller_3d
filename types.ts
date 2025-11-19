export enum ObstacleType {
  LOW_BARRIER = 'LOW_BARRIER', // Jumpable
  HIGH_WALL = 'HIGH_WALL',     // Dodge only
  COIN = 'COIN',
  BULLET = 'BULLET'
}

export interface GameState {
  isPlaying: boolean;
  isGameOver: boolean;
  isPaused: boolean;
  score: number;
  coins: number;
  distance: number;
  stage: number;
  speed: number;
  lanes: number;
  isHardMode: boolean;
  currentColor: string;
}

export interface TrackObject {
  id: string;
  type: ObstacleType;
  lane: number;
  z: number;
  active: boolean;
  color?: string; // For bullets
}

export type LaneConfig = {
  min: number;
  max: number;
  count: number;
}