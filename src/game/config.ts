export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

export const ICON_SIZE = 52;
export const CELL_W = 80;
export const CELL_H = 72;
export const COLS = 5;
export const ROWS = 4;
export const ENEMY_COUNT = COLS * ROWS;
export const GRID_START_Y = 90;
export const GRID_MARGIN_X = 30;
export const ENEMY_DESCEND_STEP = 28;

export const PLAYER_SPEED = 320;
export const PLAYER_WIDTH = 56;
export const PLAYER_HEIGHT = 68;
export const PLAYER_HITBOX_HALF_WIDTH = 22;
export const PLAYER_HITBOX_HALF_HEIGHT = 28;
export const PLAYER_BULLET_SPEED = 520;
export const ENEMY_BULLET_SPEED = 220;
export const MAX_PLAYER_BULLETS = 2;
export const PLAYER_LIVES = 3;
export const INVINCIBILITY_MS = 2200;
export const TOTAL_WAVES = 3;
export const POKEMON_POOL_MAX_ID = 151;

// Per wave index [0,1,2]
export const WAVE_BASE_SPEED = [55, 95, 150] as const;
export const WAVE_FIRE_INTERVAL = [3800, 2500, 1500] as const;

export const ENEMY_SCORE_VALUES = [
  30, 30, 30, 30, 30,
  20, 20, 20, 20, 20,
  20, 20, 20, 20, 20,
  10, 10, 10, 10, 10,
] as const;
