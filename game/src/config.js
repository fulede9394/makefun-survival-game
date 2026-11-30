// Emberwood tuning: every number the game balances on lives here.
export const TUNING = {
  worldWidth: 2400,
  worldHeight: 1800,
  dayLengthSec: 120,
  nightStart: 0.55,
  dawnAt: 0.92,
  playerSpeed: 230,
  playerRadius: 18,
  gatherRange: 70,
  chopHits: 3,
  mineHits: 3,
  berryYield: 2,
  woodYield: 3,
  stoneYield: 2,
  campfireCost: { wood: 5, stone: 3 },
  wallCost: { wood: 4 },
  torchCost: { wood: 2, berries: 1 },
  wolfSpeed: 150,
  wolfDamage: 8,
  wolfBiteCooldownSec: 1.0,
  axeDamage: 34,
  axeRange: 64,
  axeArc: 1.5,
  hungerDrainPerSec: 0.55,
  starveDamagePerSec: 2.0,
  campfireHealPerSec: 1.5,
  campfireLightRadius: 260,
  wolfFearRadius: 200,
  winDay: 2,
  maxHealth: 100,
  maxHunger: 100,
};

export const COSTS = {
  campfire: { wood: 5, stone: 3, label: 'Campfire' },
  wall: { wood: 4, label: 'Wooden Wall' },
  torch: { wood: 2, berries: 1, label: 'Torch' },
};

export const BUILD_KEYS = ['campfire', 'wall', 'torch', 'berries'];
