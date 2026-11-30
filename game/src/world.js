// Emberwood world: terrain, resources, structures, and the day/night clock.
import { TUNING } from './config.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.time = 0.08; // fraction of the day; 0 = dawn
    this.day = 1;
    this.trees = [];
    this.stones = [];
    this.bushes = [];
    this.structures = []; // {kind:'campfire'|'wall'|'torch', x, y, hp}
    this.flowers = [];
    this.ponds = [];
    this.populate();
  }

  populate() {
    const r = this.rng;
    const W = TUNING.worldWidth, H = TUNING.worldHeight;
    for (let i = 0; i < 46; i++) this.trees.push({ x: 80 + r() * (W - 160), y: 80 + r() * (H - 160), hp: TUNING.chopHits, size: 26 + r() * 18, sway: r() * 6.28 });
    for (let i = 0; i < 26; i++) this.stones.push({ x: 80 + r() * (W - 160), y: 80 + r() * (H - 160), hp: TUNING.mineHits, size: 18 + r() * 14 });
    for (let i = 0; i < 22; i++) this.bushes.push({ x: 80 + r() * (W - 160), y: 80 + r() * (H - 160), hp: 1, berries: 3, size: 20 + r() * 8 });
    for (let i = 0; i < 60; i++) this.flowers.push({ x: r() * W, y: r() * H, color: ['#e86a8a', '#f2d06b', '#c9a7f5'][i % 3] });
    this.ponds.push({ x: W * 0.78, y: H * 0.24, rx: 150, ry: 90 });
    this.ponds.push({ x: W * 0.22, y: H * 0.72, rx: 120, ry: 75 });
  }

  isNight() { return this.time >= TUNING.nightStart && this.time < TUNING.dawnAt; }

  daylight() {
    // 1 = full noon sun, 0 = deep night.
    const t = this.time;
    if (t < 0.45) return 1;
    if (t < TUNING.nightStart) return 1 - (t - 0.45) / (TUNING.nightStart - 0.45) * 0.85;
    if (t < TUNING.dawnAt) return 0.15;
    return 0.15 + (t - TUNING.dawnAt) / (1 - TUNING.dawnAt) * 0.85;
  }

  tick(dt) {
    this.time += dt / TUNING.dayLengthSec;
    if (this.time >= 1) {
      this.time -= 1;
      this.day += 1;
      return 'dawn';
    }
    return null;
  }

  nearestResource(x, y, range) {
    let best = null, bestD = range;
    const scan = (list, kind) => {
      for (const it of list) {
        const d = Math.hypot(it.x - x, it.y - y);
        if (d < bestD) { bestD = d; best = { kind, item: it, dist: d }; }
      }
    };
    scan(this.trees, 'tree');
    scan(this.stones, 'stone');
    scan(this.bushes, 'bush');
    return best;
  }

  harvest(target, pack) {
    const { kind, item } = target;
    if (kind === 'tree') {
      item.hp -= 1;
      if (item.hp <= 0) {
        this.trees.splice(this.trees.indexOf(item), 1);
        pack.wood += TUNING.woodYield;
        return { got: `+${TUNING.woodYield} wood`, done: true };
      }
      return { got: 'Chop…', done: false };
    }
    if (kind === 'stone') {
      item.hp -= 1;
      if (item.hp <= 0) {
        this.stones.splice(this.stones.indexOf(item), 1);
        pack.stone += TUNING.stoneYield;
        return { got: `+${TUNING.stoneYield} stone`, done: true };
      }
      return { got: 'Chip…', done: false };
    }
    if (item.berries > 0) {
      item.berries -= 1;
      pack.berries += TUNING.berryYield;
      if (item.berries <= 0) this.bushes.splice(this.bushes.indexOf(item), 1);
      return { got: `+${TUNING.berryYield} berries`, done: true };
    }
    return { got: '', done: false };
  }

  canAfford(pack, cost) {
    return Object.entries(cost).every(([k, v]) => (pack[k] || 0) >= v);
  }

  pay(pack, cost) {
    for (const [k, v] of Object.entries(cost)) pack[k] -= v;
  }

  build(kind, x, y, pack, cost) {
    if (!this.canAfford(pack, cost)) return false;
    this.pay(pack, cost);
    this.structures.push({ kind, x, y, hp: kind === 'wall' ? 60 : 100 });
    return true;
  }

  campfires() { return this.structures.filter((s) => s.kind === 'campfire' || s.kind === 'torch'); }

  nearFire(x, y) {
    return this.campfires().some((f) => Math.hypot(f.x - x, f.y - y) < TUNING.campfireLightRadius);
  }
}
