// Emberwood threats: wolves that hunt at night and prowl the dark.
import { TUNING } from './config.js';

export class Wolf {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.hp = 70;
    this.speed = TUNING.wolfSpeed;
    this.biteTimer = 0;
    this.hurtFlash = 0;
    this.phase = Math.random() * 6.28;
    this.state = 'hunt';
  }

  tick(dt, player, world) {
    const d = Math.hypot(player.x - this.x, player.y - this.y);
    const nearFire = world.nearFire(this.x, this.y);
    if (nearFire && d > TUNING.wolfFearRadius) this.state = 'circle';
    else this.state = 'hunt';
    let tx = player.x, ty = player.y;
    if (this.state === 'circle') {
      const a = Math.atan2(this.y - player.y, this.x - player.x) + dt * 0.6;
      tx = player.x + Math.cos(a) * (TUNING.wolfFearRadius + 30);
      ty = player.y + Math.sin(a) * (TUNING.wolfFearRadius + 30);
    }
    const dx = tx - this.x, dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    const sp = this.state === 'hunt' ? this.speed : this.speed * 0.55;
    this.x += (dx / len) * sp * dt;
    this.y += (dy / len) * sp * dt;
    this.phase += dt * 8;
    if (this.biteTimer > 0) this.biteTimer -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (d < 44 && this.biteTimer <= 0) {
      this.biteTimer = TUNING.wolfBiteCooldownSec;
      player.hurt(TUNING.wolfDamage);
      return 'bite';
    }
    return null;
  }

  takeHit(damage, fromX, fromY) {
    this.hp -= damage;
    this.hurtFlash = 0.25;
    const dx = this.x - fromX, dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.x += (dx / len) * 26;
    this.y += (dy / len) * 26;
    return this.hp <= 0;
  }
}

export class Threats {
  constructor() {
    this.wolves = [];
    this.spawnTimer = 0;
    this.nightHowled = false;
  }

  spawnWolfNear(player, world) {
    const a = Math.random() * Math.PI * 2;
    const r = 520 + Math.random() * 160;
    const x = Math.max(40, Math.min(worldWidth(world) - 40, player.x + Math.cos(a) * r));
    const y = Math.max(40, Math.min(worldHeight(world) - 40, player.y + Math.sin(a) * r));
    this.wolves.push(new Wolf(x, y));
  }

  tick(dt, player, world, sounds) {
    const night = world.isNight();
    if (night && !this.nightHowled) {
      this.nightHowled = true;
      sounds.growl();
      this.spawnWolfNear(player, world);
      this.spawnWolfNear(player, world);
    }
    if (!night) this.nightHowled = false;
    if (night) {
      this.spawnTimer -= dt;
      const cap = world.day >= 2 ? 4 : 3;
      if (this.spawnTimer <= 0 && this.wolves.length < cap) {
        this.spawnTimer = 14;
        this.spawnWolfNear(player, world);
      }
    }
    let bites = 0;
    for (const w of this.wolves) {
      if (w.tick(dt, player, world) === 'bite') bites += 1;
    }
    return bites;
  }

  axeHit(px, py, angle) {
    let kills = 0;
    for (let i = this.wolves.length - 1; i >= 0; i--) {
      const w = this.wolves[i];
      const d = Math.hypot(w.x - px, w.y - py);
      if (d > TUNING.axeRange + 20) continue;
      const a = Math.atan2(w.y - py, w.x - px);
      let diff = Math.abs(a - angle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff < TUNING.axeArc) {
        if (w.takeHit(TUNING.axeDamage, px, py)) {
          this.wolves.splice(i, 1);
          kills += 1;
        }
      }
    }
    return kills;
  }
}

function worldWidth(world) { return TUNING.worldWidth; }
function worldHeight(world) { return TUNING.worldHeight; }
