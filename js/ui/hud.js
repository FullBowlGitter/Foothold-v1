export function updateHud(world) {
  document.getElementById('hud-credits').textContent = Math.floor(world.credits);
  const critIntegrity = world.outposts
    .filter((o) => o.critical)
    .reduce((sum, o) => sum + o.integrity, 0);
  document.getElementById('hud-integrity').textContent = critIntegrity;

  const w = world.waves;
  const currentWave = Math.min(w.index + 1, w.total);
  document.getElementById('hud-wave').textContent = `${currentWave} / ${w.total}`;

  const callBtn = document.getElementById('btn-call-wave');
  if (w.index >= w.total) {
    callBtn.disabled = true;
    callBtn.textContent = 'Final Wave';
  } else if (w.active) {
    callBtn.disabled = true;
    callBtn.textContent = 'Wave Active';
  } else {
    callBtn.disabled = false;
    const secs = Math.max(0, Math.ceil(w.countdown));
    callBtn.textContent = world.waitBetweenWaves ? 'Call Wave' : `Call (${secs}s)`;
  }
}