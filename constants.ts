export const GAME_CONFIG = {
  LANE_WIDTH: 2.2, // Reduced width for tighter feel
  JUMP_HEIGHT: 2.5,
  JUMP_DURATION: 0.6, // seconds
  BASE_SPEED: 15,
  MAX_SPEED_MULTIPLIER: 2.5,
  STAGE_LENGTH: 500, 
  BASE_LANES: 3,
  PLAYER_RADIUS: 0.5,
};

// Colors for different stages (10 distinct colors)
export const STAGE_COLORS = [
  '#00ffff', // Cyan (Stage 1)
  '#00ff00', // Green
  '#ffff00', // Yellow
  '#ff0000', // Red
  '#ff00ff', // Magenta
  '#0000ff', // Blue
  '#ffa500', // Orange
  '#800080', // Purple
  '#ffc0cb', // Pink
  '#ffffff', // White (Stage 10+)
];

export const OBSTACLE_COLORS = {
  LOW: '#ef4444', // Red-ish
  HIGH: '#3b82f6', // Blue-ish
  COIN: '#fbbf24', // Gold
};

export const BULLET_COLORS = [
  ...STAGE_COLORS
];

export const BACKGROUND_COLORS = [
  '#111827', // Dark Gray
  '#064e3b', // Dark Green
  '#451a03', // Dark Orange
  '#312e81', // Dark Indigo
  '#4c0519', // Dark Rose
];