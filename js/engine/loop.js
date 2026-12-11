// js/engine/loop.js
// Fixed-timestep simulation loop (60 Hz) with speed multiplier (1x/2x/3x) and render interpolation.

export const FIXED_DT = 1 / 60;
const MAX_FRAME_DELTA = 0.05;

export class GameLoop {
  /**
   * @param {{ step: (dt: number) => void, render: (alpha: number, frameMs: number) => void }} callbacks
   */
  constructor({ step, render }) {
    this._step = step;
    this._render = render;
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;
    this.running = false;
    this.paused = false;
    this.speed = 1;
    this.frameMs = 16.6;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._accumulator = 0;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this._lastTime = performance.now();
      this._accumulator = 0;
    }
  }

  setSpeed(speed) {
    this.speed = speed === 2 || speed === 3 ? speed : 1;
  }

  cycleSpeed() {
    this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
    return this.speed;
  }

  _tick(now) {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(this._tick);

    const rawMs = now - this._lastTime;
    this._lastTime = now;
    this.frameMs = this.frameMs * 0.9 + rawMs * 0.1;

    const frameDt = Math.min(Math.max(rawMs / 1000, 0), MAX_FRAME_DELTA);

    if (!this.paused) {
      this._accumulator += frameDt;
      // Each fixed tick executes `speed` simulation steps to keep combat deterministic.
      let subFrames = 0;
      while (this._accumulator >= FIXED_DT && subFrames < 4) {
        for (let s = 0; s < this.speed; s++) {
          this._step(FIXED_DT);
        }
        this._accumulator -= FIXED_DT;
        subFrames++;
      }
      if (subFrames === 4) {
        this._accumulator = 0;
      }
    }

    const alpha = this.paused ? 1 : this._accumulator / FIXED_DT;
    this._render(alpha, this.frameMs);
  }
}
