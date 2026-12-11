// js/engine/audio.js
// Procedural Web Audio API sound synthesiser. Unlocked on first user gesture.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._lastPlayed = new Map();
    this.ambient = null;
    this.ambientProfile = 'menu';
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ambient?.gain && this.ctx) {
      this.ambient.gain.gain.setTargetAtTime(this.muted ? 0 : 0.018, this.ctx.currentTime, 0.08);
    }
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startAmbient(this.ambientProfile);
      return;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;
    try {
      this.ctx = new Ctx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startAmbient(this.ambientProfile);
    } catch {
      this.ctx = null;
    }
  }

  startAmbient(profile = 'menu') {
    this.ambientProfile = profile;
    if (!this.ctx || this.ambient) return;
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const low = this.ctx.createOscillator();
    const high = this.ctx.createOscillator();
    const frequencies = profile === 'game' ? [73.42, 110] : [55, 82.41];
    low.type = 'sine';
    high.type = 'triangle';
    low.frequency.value = frequencies[0];
    high.frequency.value = frequencies[1];
    high.detune.value = -7;
    filter.type = 'lowpass';
    filter.frequency.value = profile === 'game' ? 340 : 240;
    gain.gain.value = this.muted ? 0 : 0.018;
    low.connect(filter);
    high.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    low.start();
    high.start();
    this.ambient = { low, high, filter, gain };
  }

  setBackgrounded(backgrounded) {
    if (!this.ctx) return;
    if (backgrounded) {
      if (this.ambient?.gain) this.ambient.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      this.ctx.suspend().catch(() => {});
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.ambient?.gain) this.setMuted(this.muted);
      }).catch(() => {});
    }
  }

  setAmbientProfile(profile) {
    this.ambientProfile = profile;
    if (!this.ambient || !this.ctx) return;
    const frequencies = profile === 'game' ? [73.42, 110] : [55, 82.41];
    this.ambient.low.frequency.setTargetAtTime(frequencies[0], this.ctx.currentTime, 0.5);
    this.ambient.high.frequency.setTargetAtTime(frequencies[1], this.ctx.currentTime, 0.5);
    this.ambient.filter.frequency.setTargetAtTime(profile === 'game' ? 340 : 240, this.ctx.currentTime, 0.5);
  }

  _throttle(name, minMs) {
    const now = performance.now();
    const prev = this._lastPlayed.get(name) || 0;
    if (now - prev < minMs) return false;
    this._lastPlayed.set(name, now);
    return true;
  }

  play(name) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    switch (name) {
      case 'shoot:kinetic':
        if (!this._throttle(name, 55)) return;
        this._tone(520 * jitter, 220 * jitter, 0.055, 'triangle', 0.08, t);
        break;
      case 'shoot:energy':
        if (!this._throttle(name, 90)) return;
        this._tone(780 * jitter, 320 * jitter, 0.12, 'sawtooth', 0.07, t);
        break;
      case 'shoot:explosive':
        if (!this._throttle(name, 110)) return;
        this._tone(160 * jitter, 52, 0.18, 'sawtooth', 0.12, t);
        break;
      case 'shoot:cryo':
        if (!this._throttle(name, 140)) return;
        this._tone(920 * jitter, 1280 * jitter, 0.11, 'sine', 0.05, t);
        break;
      case 'shoot:thermal':
        if (!this._throttle(name, 100)) return;
        this._tone(130 * jitter, 390 * jitter, 0.14, 'sawtooth', 0.07, t);
        break;
      case 'shoot:toxic':
        if (!this._throttle(name, 130)) return;
        this._tone(280 * jitter, 95, 0.18, 'square', 0.045, t);
        break;
      case 'enemy:died':
        if (!this._throttle(name, 45)) return;
        this._tone(240 * jitter, 110, 0.08, 'square', 0.06, t);
        break;
      case 'tower:built':
        this._tone(330, 520, 0.09, 'triangle', 0.11, t);
        this._tone(520, 660, 0.08, 'sine', 0.08, t + 0.05);
        break;
      case 'tower:upgraded':
        this._tone(440, 660, 0.09, 'triangle', 0.11, t);
        this._tone(660, 880, 0.12, 'triangle', 0.1, t + 0.06);
        break;
      case 'tower:sold':
        this._tone(500, 290, 0.11, 'sine', 0.09, t);
        break;
      case 'wave:start':
        this._tone(220, 330, 0.16, 'triangle', 0.11, t);
        this._tone(330, 440, 0.18, 'triangle', 0.09, t + 0.1);
        break;
      case 'wave:cleared':
        this._tone(440, 554, 0.11, 'sine', 0.1, t);
        this._tone(554, 659, 0.16, 'sine', 0.1, t + 0.09);
        break;
      case 'outpost:damaged':
        if (!this._throttle(name, 120)) return;
        this._tone(180, 75, 0.22, 'sawtooth', 0.14, t);
        break;
      case 'ability:used':
        this._tone(180, 680, 0.25, 'sawtooth', 0.12, t);
        break;
      case 'victory':
        this._tone(392, 392, 0.12, 'triangle', 0.11, t);
        this._tone(494, 494, 0.12, 'triangle', 0.11, t + 0.11);
        this._tone(587, 784, 0.28, 'triangle', 0.12, t + 0.22);
        break;
      case 'defeat':
        this._tone(311, 246, 0.2, 'sawtooth', 0.1, t);
        this._tone(246, 155, 0.34, 'sawtooth', 0.11, t + 0.18);
        break;
      case 'ui:click':
        this._tone(620, 480, 0.035, 'sine', 0.05, t);
        break;
    }
  }

  _tone(f0, f1, dur, type, vol, start) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }
}
