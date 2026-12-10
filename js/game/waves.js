export function createWaveState(sector, hpMultiplier = 1) {
  return {
    index: 0,
    total: sector.waves.length,
    active: false,
    countdown: 6,
    elapsedInWave: 0,
    spawnedCounts: [],
    hpMultiplier,
  };
}

export function callNextWave(world) {
  const w = world.waves;
  if (w.active || w.index >= w.total) return false;
  const bonus = Math.floor(Math.max(0, w.countdown) * (world.sector.earlyBonusRate ?? 0.5));
  if (bonus > 0) {
    world.credits += bonus;
    world.score += bonus * 5;
  }
  w.active = true;
  w.elapsedInWave = 0;
  w.spawnedCounts = world.sector.waves[w.index].groups.map(() => 0);
  world.events.emit('wave:started', { wave: w.index + 1, bonus });
  return true;
}

export function updateWaves(world, dt, waitBetweenWaves) {
  const w = world.waves;
  if (w.index >= w.total) return;

  if (!w.active) {
    if (!waitBetweenWaves) {
      w.countdown -= dt;
      if (w.countdown <= 0) {
        callNextWave(world);
      }
    }
    return;
  }

  const waveDef = world.sector.waves[w.index];
  w.elapsedInWave += dt;
  let allGroupsDone = true;

  waveDef.groups.forEach((group, gIdx) => {
    const startDelay = group.startDelay || 0;
    if (w.elapsedInWave < startDelay) {
      allGroupsDone = false;
      return;
    }
    const targetSpawned = Math.min(
      group.count,
      Math.floor((w.elapsedInWave - startDelay) / group.interval) + 1
    );
    while (w.spawnedCounts[gIdx] < targetSpawned) {
      w.spawnedCounts[gIdx]++;
      const waveHpScale = Math.pow(1.08, w.index) * w.hpMultiplier;
      world.spawnEnemy(group.enemy, group.path, waveHpScale);
    }
    if (w.spawnedCounts[gIdx] < group.count) {
      allGroupsDone = false;
    }
  });

  if (allGroupsDone && world.enemies.length === 0) {
    w.active = false;
    w.index++;
    const clearBonus = 25 + w.index * 5;
    world.credits += clearBonus;
    world.score += clearBonus * 10;
    world.events.emit('wave:cleared', { wave: w.index, clearBonus });
    if (w.index < w.total) {
      w.countdown = world.sector.waves[w.index].delay ?? 14;
    }
  }
}