// Emberwood sound: tiny WebAudio synth, no audio files, no network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  chop() { this.noise(0.09, 0.22, 900); this.tone(140, 0.08, 'square', 0.08, 70); }
  pickup() { this.tone(660, 0.09, 'sine', 0.12, 990); }
  eat() { this.tone(420, 0.12, 'triangle', 0.12, 300); }
  build() { this.noise(0.18, 0.18, 700); this.tone(220, 0.15, 'triangle', 0.1, 330); }
  denied() { this.tone(160, 0.18, 'square', 0.1, 110); }
  hurt() { this.tone(220, 0.2, 'sawtooth', 0.14, 90); }
  swing() { this.noise(0.12, 0.12, 2400); }
  wolfHit() { this.tone(300, 0.12, 'sawtooth', 0.12, 140); }
  growl() { this.tone(90, 0.5, 'sawtooth', 0.1, 55); }
  dawn() { this.tone(523, 0.25, 'sine', 0.12); setTimeout(() => this.tone(784, 0.35, 'sine', 0.12), 180); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.12), i * 160)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.1), i * 200)); }
}
