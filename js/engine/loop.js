export function createGameLoop({ step, render, fixedDt = 1 / 60 }) {
  let rafId = null;
  let lastTime = 0;
  let accumulator = 0;
  let speed = 1;
  let paused = false;

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (!lastTime) lastTime = now;
    const rawDt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (!paused) {
      accumulator += rawDt * speed;
      let steps = 0;
      while (accumulator >= fixedDt && steps < 12) {
        step(fixedDt);
        accumulator -= fixedDt;
        steps++;
      }
    }
    render(accumulator / fixedDt);
  }

  return {
    start() {
      if (rafId) return;
      lastTime = 0;
      accumulator = 0;
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    },
    setSpeed(mult) {
      speed = mult;
    },
    getSpeed() {
      return speed;
    },
    setPaused(val) {
      paused = Boolean(val);
    },
    isPaused() {
      return paused;
    },
  };
}