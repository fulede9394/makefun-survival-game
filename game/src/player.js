// Emberwood player: movement, backpack, hunger, health, and the axe swing.
import { TUNING } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = TUNING.playerRadius;
    this.facing = 1; // 1 right, -1 left
    this.health = TUNING.maxHealth;
    this.hunger = TUNING.maxHunger;
    this.pack = { wood: 0, stone: 0, berries: 2 };
    this.selected = 0; // hotbar slot 0..3
    this.swingTimer = 0;
    this.swingAngle = 0;
    this.hurtTimer = 0;
    this.walkPhase = 0;
    this.moving = false;
  }

  move(keys, dt) {
    let dx = 0, dy = 0;
    if (keys['arrowleft'] || keys['a']) dx -= 1;
    if (keys['arrowright'] || keys['d']) dx += 1;
    if (keys['arrowup'] || keys['w']) dy -= 1;
    if (keys['arrowdown'] || keys['s']) dy += 1;
    const len = Math.hypot(dx, dy);
    this.moving = len > 0;
    if (len > 0) {
      dx /= len; dy /= len;
      this.x += dx * TUNING.playerSpeed * dt;
      this.y += dy * TUNING.playerSpeed * dt;
      this.facing = dx !== 0 ? Math.sign(dx) : this.facing;
      this.walkPhase += dt * 10;
    }
    this.x = Math.max(30, Math.min(TUNING.worldWidth - 30, this.x));
    this.y = Math.max(30, Math.min(TUNING.worldHeight - 30, this.y));
  }

  tick(dt, nearFire) {
    this.hunger = Math.max(0, this.hunger - TUNING.hungerDrainPerSec * dt);
    if (this.hunger <= 0) this.health -= TUNING.starveDamagePerSec * dt;
    if (nearFire && this.health < TUNING.maxHealth) {
      this.health = Math.min(TUNING.maxHealth, this.health + TUNING.campfireHealPerSec * dt);
    }
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
  }

  eatBerries() {
    if (this.pack.berries <= 0 || this.hunger >= TUNING.maxHunger) return false;
    this.pack.berries -= 1;
    this.hunger = Math.min(TUNING.maxHunger, this.hunger + 30);
    this.health = Math.min(TUNING.maxHealth, this.health + 5);
    return true;
  }

  hurt(amount) {
    if (this.hurtTimer > 0) return;
    this.health -= amount;
    this.hurtTimer = 0.6;
  }

  swing(angle) {
    if (this.swingTimer > 0) return false;
    this.swingTimer = 0.35;
    this.swingAngle = angle;
    return true;
  }

  get alive() { return this.health > 0; }
}
