// Emberwood HUD: health, hunger, clock, backpack hotbar, and messages.
import { TUNING, COSTS, BUILD_KEYS } from './config.js';

export class Hud {
  constructor() {
    this.message = '';
    this.messageTimer = 0;
    this.toast = '';
    this.toastTimer = 0;
  }

  say(text, seconds) {
    this.message = text;
    this.messageTimer = seconds || 2.5;
  }

  flash(text) {
    this.toast = text;
    this.toastTimer = 1.2;
  }

  tick(dt) {
    if (this.messageTimer > 0) this.messageTimer -= dt;
    if (this.toastTimer > 0) this.toastTimer -= dt;
  }

  bar(ctx, x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
  }

  draw(ctx, game, W, H) {
    const p = game.player;
    const world = game.world;
    // Top-left: health + hunger.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('❤ ' + Math.ceil(p.health) + ' / ' + TUNING.maxHealth, 18, 30);
    this.bar(ctx, 18, 40, 220, 16, p.health / TUNING.maxHealth, p.health > 30 ? '#c0392b' : '#e74c3c', 'HEALTH');
    ctx.fillStyle = '#fff';
    ctx.fillText('🍗 ' + Math.ceil(p.hunger) + ' / ' + TUNING.maxHunger, 18, 82);
    this.bar(ctx, 18, 92, 220, 16, p.hunger / TUNING.maxHunger, '#e67e22', 'HUNGER');
    if (p.hunger < 25) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Hungry! Press Q to eat berries.', 18, 130);
    }
    // Top-right: day + clock.
    const night = world.isNight();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Day ' + world.day + (night ? ' — NIGHT 🌙' : ' — Day ☀'), W - 18, 30);
    ctx.font = '14px sans-serif';
    const clockH = 6 + Math.floor(world.time * 18);
    ctx.fillText('Survive until dawn of Day ' + TUNING.winDay + '  •  ' + clockH + ':00', W - 18, 54);
    ctx.fillText('Wolves: ' + game.threats.wolves.length, W - 18, 76);
    // Clock dial.
    ctx.save();
    ctx.translate(W - 40, 110);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2d06b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + world.time * Math.PI * 2); ctx.stroke();
    ctx.fillStyle = night ? '#9db8ff' : '#f2d06b';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Backpack hotbar, bottom centre.
    const slots = [
      { key: '1', name: 'Campfire', cost: COSTS.campfire, icon: '🔥', have: p.pack.wood >= 5 && p.pack.stone >= 3 },
      { key: '2', name: 'Wall', cost: COSTS.wall, icon: '🪵', have: p.pack.wood >= 4 },
      { key: '3', name: 'Torch', cost: COSTS.torch, icon: '🕯', have: p.pack.wood >= 2 && p.pack.berries >= 1 },
      { key: '4', name: 'Eat berry', cost: null, icon: '🫐', have: p.pack.berries > 0 },
    ];
    const bw = 92, bh = 58, gap = 8;
    const total = slots.length * bw + (slots.length - 1) * gap;
    let x0 = (W - total) / 2;
    const y0 = H - bh - 14;
    slots.forEach((s, i) => {
      const x = x0 + i * (bw + gap);
      ctx.fillStyle = p.selected === i ? 'rgba(242,208,107,0.9)' : 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, y0, bw, bh);
      ctx.strokeStyle = p.selected === i ? '#fff' : '#888';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y0, bw, bh);
      ctx.fillStyle = p.selected === i ? '#222' : '#fff';
      ctx.textAlign = 'center';
      ctx.font = '20px sans-serif';
      ctx.fillText(s.icon, x + bw / 2, y0 + 26);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(s.key + ' ' + s.name, x + bw / 2, y0 + 44);
      if (!s.have) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y0, bw, bh); }
    });
    // Backpack counts, bottom-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(14, H - 92, 210, 78);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('🎒 BACKPACK', 24, H - 70);
    ctx.font = '15px sans-serif';
    ctx.fillText('🪵 Wood: ' + p.pack.wood + '    🪨 Stone: ' + p.pack.stone, 24, H - 46);
    ctx.fillText('🫐 Berries: ' + p.pack.berries, 24, H - 24);
    // Controls hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '13px sans-serif';
    ctx.fillText('WASD move • E gather • Click swing • 1-4 build/eat • P pause', W - 16, H - 20);
    // Message + toast.
    if (this.messageTimer > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(this.message, W / 2, 120);
    }
    if (this.toastTimer > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(this.toast, W / 2, H / 2 - 120);
    }
  }

  drawTitle(ctx, W, H) {
    ctx.fillStyle = '#12200f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2c4a22';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % W, y = (i * 97) % H;
      ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f2a541';
    ctx.beginPath(); ctx.arc(W / 2, 150, 60, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath(); ctx.arc(W / 2, 150, 44, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('EMBERWOOD', W / 2, 300);
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = '#f2d06b';
    ctx.fillText('Survive the night. Build your fire. Don\'t go hungry.', W / 2, 348);
    ctx.fillStyle = '#fff';
    ctx.font = '18px sans-serif';
    ctx.fillText('Gather wood, stone and berries by day — wolves hunt after dark.', W / 2, 400);
    ctx.fillText('Build a campfire (1), walls (2), torches (3). Eat berries (4 / Q).', W / 2, 428);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Click or press Enter to play', W / 2, 500);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('WASD / arrows move • E gather • Click swings the axe • P pauses', W / 2, 540);
    ctx.fillText('Survive until dawn of Day 2 to win.', W / 2, 566);
  }

  drawPaused(ctx, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P or click to resume', W / 2, H / 2 + 30);
  }

  drawEnd(ctx, W, H, won, days) {
    ctx.fillStyle = won ? 'rgba(20,50,20,0.82)' : 'rgba(50,10,10,0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText(won ? '☀ YOU SURVIVED!' : '💀 THE WOODS CLAIM YOU', W / 2, H / 2 - 30);
    ctx.font = '20px sans-serif';
    ctx.fillText(won
      ? 'Dawn breaks on Day ' + days + '. Your campfire still burns. Emberwood is yours.'
      : 'Your health reached zero on Day ' + days + '. The wolves feast tonight.',
      W / 2, H / 2 + 14);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press R to play again', W / 2, H / 2 + 60);
  }
}
