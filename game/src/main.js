// Emberwood main: game loop, input, camera, and canvas rendering.
import { TUNING, COSTS, BUILD_KEYS } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Threats } from './threats.js';
import { Hud } from './hud.js';
import { SoundBank } from './audio.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

class EmberwoodGame {
  constructor() {
    this.world = new World(20261130);
    this.player = new Player(TUNING.worldWidth / 2, TUNING.worldHeight / 2);
    this.threats = new Threats();
    this.hud = new Hud();
    this.sounds = new SoundBank();
    this.state = 'title'; // title | playing | paused | won | lost
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false };
    this.camera = { x: 0, y: 0 };
    this.last = performance.now();
    this.gatherCooldown = 0;
    this.nightAnnounced = false;
    this.won = false;
    this.bindInput();
    const shot = new URLSearchParams(location.search).get('shot');
    if (shot) applyShotPreset(this, shot);
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      this.sounds.unlock();
      if (k === 'enter' && this.state === 'title') this.startPlay();
      if (k === 'p' && (this.state === 'playing' || this.state === 'paused')) {
        this.state = this.state === 'playing' ? 'paused' : 'playing';
      }
      if (k === 'r' && (this.state === 'won' || this.state === 'lost')) this.restart();
      if (this.state !== 'playing') return;
      if (k === 'e') this.tryGather();
      if (k === 'q') this.tryEat();
      if (k >= '1' && k <= '4') {
        this.player.selected = Number(k) - 1;
        if (this.player.selected === 3) this.tryEat();
        else this.tryBuild(BUILD_KEYS[this.player.selected]);
      }
      if (k === ' ') { e.preventDefault(); this.trySwing(); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (W / r.width);
      this.mouse.y = (e.clientY - r.top) * (H / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      this.sounds.unlock();
      if (this.state === 'title') { this.startPlay(); return; }
      if (this.state === 'paused') { this.state = 'playing'; return; }
      if (this.state === 'won' || this.state === 'lost') { this.restart(); return; }
      const wx = this.mouse.x + this.camera.x;
      const wy = this.mouse.y + this.camera.y;
      const angle = Math.atan2(wy - this.player.y, wx - this.player.x);
      this.trySwing(angle);
    });
  }

  startPlay() {
    this.state = 'playing';
    this.hud.say('Gather by day. Survive the night. Press E near a tree, rock or bush.');
    this.sounds.dawn();
  }

  restart() {
    const fresh = new EmberwoodGame();
    Object.assign(this, fresh);
    this.state = 'playing';
  }

  tryGather() {
    if (this.gatherCooldown > 0) return;
    const p = this.player;
    const target = this.world.nearestResource(p.x, p.y, TUNING.gatherRange);
    if (!target) { this.hud.say('Nothing to gather nearby — walk up to a tree, rock or bush.'); return; }
    this.gatherCooldown = 0.35;
    const res = this.world.harvest(target, p.pack);
    if (target.kind === 'tree') this.sounds.chop();
    else if (target.kind === 'stone') this.sounds.chop();
    else this.sounds.pickup();
    if (res.done) this.hud.say(res.got);
    else this.hud.flash(res.got);
  }

  tryEat() {
    if (this.player.eatBerries()) {
      this.sounds.eat();
      this.hud.say('Ate berries (+30 hunger, +5 health).');
    } else if (this.player.pack.berries <= 0) {
      this.hud.say('No berries! Pick some from a bush first.');
      this.sounds.denied();
    }
  }

  tryBuild(kind) {
    const p = this.player;
    const cost = COSTS[kind];
    const placed = this.world.build(kind, p.x + 60 * p.facing, p.y + 30, p.pack, cost);
    if (placed) {
      this.sounds.build();
      this.hud.say(cost.label + ' built! ' + Object.entries(cost).map(([k, v]) => `-${v} ${k}`).join(' '));
    } else {
      this.sounds.denied();
      this.hud.say('Not enough resources for ' + cost.label + ' — need ' +
        Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ') + '.');
    }
  }

  trySwing(angle) {
    const p = this.player;
    const a = angle !== undefined ? angle : (p.facing === 1 ? 0 : Math.PI);
    if (!p.swing(a)) return;
    this.sounds.swing();
    const kills = this.threats.axeHit(p.x, p.y, a);
    if (kills > 0) {
      this.sounds.wolfHit();
      this.hud.flash(kills > 1 ? kills + ' wolves driven off!' : 'Wolf driven off!');
      p.pack.wood += 1;
    }
  }

  update(dt) {
    if (this.state !== 'playing') return;
    const p = this.player;
    const world = this.world;
    const wasNight = world.isNight();
    const dawn = world.tick(dt);
    if (dawn === 'dawn') {
      if (world.day >= TUNING.winDay) {
        this.state = 'won';
        this.won = true;
        this.sounds.win();
        return;
      }
      this.sounds.dawn();
      this.hud.flash('☀ Dawn of Day ' + world.day + ' — you made it through the night!');
    }
    if (!wasNight && world.isNight() && !this.nightAnnounced) {
      this.nightAnnounced = true;
      this.hud.flash('🌙 Night falls — wolves are coming. Stay near your fire!');
    }
    if (!world.isNight()) this.nightAnnounced = false;
    p.move(this.keys, dt);
    p.tick(dt, world.nearFire(p.x, p.y));
    if (this.gatherCooldown > 0) this.gatherCooldown -= dt;
    const bites = this.threats.tick(dt, p, world, this.sounds);
    if (bites > 0) {
      this.sounds.hurt();
      this.hud.say('A wolf bit you! Swing your axe (click) to fight back.');
    }
    this.hud.tick(dt);
    if (!p.alive) {
      this.state = 'lost';
      this.sounds.lose();
    }
    // Camera follows the player, clamped to the world.
    this.camera.x = Math.max(0, Math.min(TUNING.worldWidth - W, p.x - W / 2));
    this.camera.y = Math.max(0, Math.min(TUNING.worldHeight - H, p.y - H / 2));
  }

  drawGround() {
    const cam = this.camera;
    ctx.fillStyle = '#4a7a35';
    ctx.fillRect(0, 0, W, H);
    // Grass tufts.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const gx = ((i * 211) % TUNING.worldWidth) - cam.x;
      const gy = ((i * 137) % TUNING.worldHeight) - cam.y;
      if (gx < -20 || gx > W + 20 || gy < -20 || gy > H + 20) continue;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 4, gy - 8);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 4, gy - 8);
      ctx.stroke();
    }
    for (const f of this.world.flowers) {
      const fx = f.x - cam.x, fy = f.y - cam.y;
      if (fx < 0 || fx > W || fy < 0 || fy > H) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
    }
    for (const pond of this.world.ponds) {
      ctx.fillStyle = '#3f7fae';
      ctx.beginPath();
      ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(pond.x - cam.x - 20, pond.y - cam.y - 12, pond.rx * 0.5, pond.ry * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWorld() {
    const cam = this.camera;
    const toScreen = (x, y) => [x - cam.x, y - cam.y];
    const night = this.world.isNight();
    for (const t of this.world.trees) {
      const [sx, sy] = toScreen(t.x, t.y);
      if (sx < -60 || sx > W + 60 || sy < -80 || sy > H + 60) continue;
      const sway = Math.sin(performance.now() / 900 + t.sway) * 3;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(sx - 5, sy - 6, 10, 26);
      ctx.fillStyle = t.hp < TUNING.chopHits ? '#5da244' : '#2f6b24';
      ctx.beginPath(); ctx.arc(sx + sway, sy - 26, t.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3c8a2e';
      ctx.beginPath(); ctx.arc(sx + sway - 8, sy - 14, t.size * 0.6, 0, Math.PI * 2); ctx.fill();
      if (t.hp < TUNING.chopHits) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🪓'.repeat(t.hp), sx, sy - 52);
      }
    }
    for (const s of this.world.stones) {
      const [sx, sy] = toScreen(s.x, s.y);
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      ctx.fillStyle = '#8d8d8d';
      ctx.beginPath(); ctx.arc(sx, sy, s.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b5b5b5';
      ctx.beginPath(); ctx.arc(sx - 5, sy - 6, s.size * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    for (const b of this.world.bushes) {
      const [sx, sy] = toScreen(b.x, b.y);
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(sx, sy, b.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d81b60';
      for (let i = 0; i < b.berries; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * 10, sy + Math.sin(a) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const s of this.world.structures) {
      const [sx, sy] = toScreen(s.x, s.y);
      if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
      if (s.kind === 'campfire') {
        ctx.fillStyle = '#7a7a7a';
        ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a5a5a';
        ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
        const flick = 18 + Math.sin(performance.now() / 90) * 5 + Math.random() * 4;
        ctx.fillStyle = '#ff7b00';
        ctx.beginPath(); ctx.arc(sx, sy - 8, flick, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(sx, sy - 6, flick * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(sx - 16, sy + 8, 32, 6);
      } else if (s.kind === 'wall') {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(sx - 8, sy - 26, 16, 52);
        ctx.fillStyle = '#a06a35';
        ctx.fillRect(sx - 8, sy - 26, 16, 10);
        ctx.fillRect(sx - 8, sy - 2, 16, 10);
      } else if (s.kind === 'torch') {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(sx - 3, sy - 4, 6, 26);
        const flick = 9 + Math.sin(performance.now() / 110 + sx) * 2;
        ctx.fillStyle = '#ff9d00';
        ctx.beginPath(); ctx.arc(sx, sy - 8, flick, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(sx, sy - 8, flick * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  drawPlayer() {
    const p = this.player;
    const sx = p.x - this.camera.x, sy = p.y - this.camera.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 3 : 0;
    ctx.save();
    if (p.hurtTimer > 0 && Math.floor(performance.now() / 90) % 2 === 0) ctx.globalAlpha = 0.5;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Body.
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath(); ctx.arc(sx, sy + bob, p.radius, 0, Math.PI * 2); ctx.fill();
    // Hood / face.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(sx, sy + bob - 6, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath(); ctx.arc(sx + p.facing * 4, sy + bob - 5, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(sx + p.facing * 7, sy + bob - 7, 1.8, 0, Math.PI * 2); ctx.fill();
    // Axe in hand.
    const ax = sx + p.facing * 18, ay = sy + bob - 2;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx + p.facing * 8, sy + bob + 6); ctx.lineTo(ax, ay - 8); ctx.stroke();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath(); ctx.arc(ax, ay - 10, 7, 0, Math.PI * 2); ctx.fill();
    // Swing arc.
    if (p.swingTimer > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, TUNING.axeRange, p.swingAngle - TUNING.axeArc, p.swingAngle + TUNING.axeArc);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWolves() {
    for (const w of this.threats.wolves) {
      const sx = w.x - this.camera.x, sy = w.y - this.camera.y;
      if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) {
        // Off-screen danger marker: a red chevron at the screen edge
        // pointing toward the wolf, so the camera shows danger early.
        const cx = Math.max(24, Math.min(W - 24, sx));
        const cy = Math.max(24, Math.min(H - 24, sy));
        const ang = Math.atan2(sy - cy, sx - cx);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🐺', 0, -14);
        ctx.restore();
        continue;
      }
      const bob = Math.sin(w.phase) * 2;
      ctx.save();
      if (w.hurtFlash > 0) ctx.globalAlpha = 0.6;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(sx, sy + 12, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a5a6e';
      ctx.beginPath(); ctx.ellipse(sx, sy + bob, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
      const dir = this.player.x >= w.x ? 1 : -1;
      ctx.beginPath(); ctx.arc(sx + dir * 22, sy + bob - 6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a5a6e';
      ctx.beginPath(); ctx.moveTo(sx + dir * 16, sy + bob - 14); ctx.lineTo(sx + dir * 20, sy + bob - 24); ctx.lineTo(sx + dir * 24, sy + bob - 13); ctx.fill();
      ctx.fillStyle = '#ff2222';
      ctx.beginPath(); ctx.arc(sx + dir * 25, sy + bob - 8, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a5a6e';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(sx - dir * 22, sy + bob - 2); ctx.lineTo(sx - dir * 32, sy + bob - 12); ctx.stroke();
      // Health bar.
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - 18, sy - 30, 36, 5);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(sx - 18, sy - 30, 36 * (w.hp / 70), 5);
      ctx.restore();
    }
  }

  drawNight() {
    const light = this.world.daylight();
    if (light >= 0.98) return;
    const dark = 1 - light;
    ctx.fillStyle = `rgba(8, 10, 40, ${0.62 * dark})`;
    ctx.fillRect(0, 0, W, H);
    // Firelight pools.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.world.campfires()) {
      const sx = f.x - this.camera.x, sy = f.y - this.camera.y;
      const r = TUNING.campfireLightRadius * (0.9 + Math.sin(performance.now() / 200) * 0.08);
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      g.addColorStop(0, 'rgba(255,170,60,0.30)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    const px = this.player.x - this.camera.x, py = this.player.y - this.camera.y;
    const pg = ctx.createRadialGradient(px, py, 10, px, py, 150);
    pg.addColorStop(0, 'rgba(255,240,180,0.14)');
    pg.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, 150, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Moon.
    if (this.world.isNight()) {
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath(); ctx.arc(W - 120, 90, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8cdea';
      ctx.beginPath(); ctx.arc(W - 128, 84, 7, 0, Math.PI * 2); ctx.fill();
    }
  }

  render() {
    ctx.clearRect(0, 0, W, H);
    if (this.state === 'title') {
      this.hud.drawTitle(ctx, W, H);
      return;
    }
    this.drawGround();
    this.drawWorld();
    this.drawPlayer();
    this.drawWolves();
    this.drawNight();
    this.hud.draw(ctx, this, W, H);
    if (this.state === 'paused') this.hud.drawPaused(ctx, W, H);
    if (this.state === 'won') this.hud.drawEnd(ctx, W, H, true, this.world.day);
    if (this.state === 'lost') this.hud.drawEnd(ctx, W, H, false, this.world.day);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

const game = new EmberwoodGame();
window.emberwood = game;
game.run();
