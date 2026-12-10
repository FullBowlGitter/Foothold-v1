export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.08, type = 'triangle', gainVal = 0.07) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    unlock: ensureContext,
    setEnabled(val) {
      enabled = Boolean(val);
    },
    playShoot(damageType) {
      const map = { kinetic: 340, energy: 620, thermal: 210, cryo: 520, explosive: 130, toxic: 280 };
      playTone(map[damageType] || 320, 0.06, 'triangle', 0.04);
    },
    playBuild() {
      playTone(440, 0.09, 'sine', 0.08);
      setTimeout(() => playTone(660, 0.11, 'sine', 0.08), 55);
    },
    playWave() {
      playTone(260, 0.18, 'sawtooth', 0.06);
    },
    playVictory() {
      [440, 554, 659, 880].forEach((f, i) => setTimeout(() => playTone(f, 0.16, 'triangle', 0.08), i * 90));
    },
    playDefeat() {
      [300, 240, 180].forEach((f, i) => setTimeout(() => playTone(f, 0.22, 'sawtooth', 0.08), i * 130));
    },
  };
}