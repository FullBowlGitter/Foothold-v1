// js/game/waves.js
// Handwritten wave scheduler with preparation countdown, early-call bonus, and per-wave HP scaling.

export class WaveManager {
  constructor(sector, options = {}) {
    this.sector = sector;
    this.waves = sector.waves;
    this.totalWaves = sector.waves.length;
    this.waitBetweenWaves = Boolean(options.waitBetweenWaves);
    this.earlyBonusRate = sector.earlyBonusRate ?? 0.5;
    this.hpScalePerWave = sector.hpScalePerWave ?? 1.08;
    this.sectorHpMult = sector.hpMultiplier ?? 1.0;

    this.currentWaveIndex = -1; // -1 = initial prep before wave 1
    this.state = 'prep';        // prep | spawning | clearing | complete
    this.countdown = sector.prepTime ?? 14;
    this.activeGroups = [];
    this.waveTime = 0;
  }

  getWaveNumber() {
    return Math.max(1, this.currentWaveIndex + 1);
  }

  getNextWaveDef() {
    return this.waves[this.currentWaveIndex + 1] || null;
  }

  /** @param {{getAliveEnemyCount: () => number}|null} [world] */
  canCallEarly(world = null) {
    void world;
    return this.state === 'prep' && this.currentWaveIndex + 1 < this.totalWaves;
  }

  /** @param {{getAliveEnemyCount: () => number}|null} [world] */
  getEarlyBonus(world = null) {
    if (!this.canCallEarly(world)) return 0;
    if (this.waitBetweenWaves || this.currentWaveIndex < 0) {
      return this.currentWaveIndex < 0 ? 0 : Math.round(5 * this.earlyBonusRate * 2);
    }
    return Math.max(0, Math.floor(this.countdown * this.earlyBonusRate));
  }

  callNextWave(world) {
    if (!this.canCallEarly(world)) return 0;
    const bonus = this.getEarlyBonus(world);
    if (this.state === 'clearing') {
      this._finishCurrentWave(world);
    }
    if (bonus > 0) {
      world.economy.addCredits(bonus);
      world.emit('credits:changed', { credits: world.economy.credits, delta: bonus });
    }
    this._startNextWave(world);
    return bonus;
  }

  _finishCurrentWave(world) {
    if (this.state !== 'clearing') return;

    if (this.currentWaveIndex + 1 >= this.totalWaves) {
      this.state = 'complete';
    } else {
      this.state = 'prep';
      const nextDef = this.waves[this.currentWaveIndex + 1];
      // Keep the countdown started when the final spawn left the scheduler.
      if (this.countdown <= 0) {
        this.countdown = nextDef?.delay ?? 16;
      }
    }

    const clearBonus = 15 + (this.currentWaveIndex + 1) * 5;
    const outpostIncome = world.outposts.reduce((sum, op) => sum + (op.integrity > 0 ? op.incomeBonus : 0), 0);
    const totalBonus = clearBonus + outpostIncome;
    world.economy.addCredits(totalBonus);
    world.emit('credits:changed', { credits: world.economy.credits, delta: totalBonus });
    world.emit('wave:cleared', {
      waveIndex: this.currentWaveIndex,
      waveNumber: this.currentWaveIndex + 1,
      bonus: totalBonus,
    });
  }

  _startNextWave(world) {
    this.currentWaveIndex++;
    const waveDef = this.waves[this.currentWaveIndex];
    if (!waveDef) {
      this.state = 'complete';
      return;
    }

    this.state = 'spawning';
    this.waveTime = 0;
    this.activeGroups = waveDef.groups.map((g) => {
      const interval = Math.max(0.05, Number(g.interval ?? 0.9) || 0.9);
      const startDelay = Math.max(0, Number(g.startDelay ?? 0) || 0);
      return {
        enemy: g.enemy,
        remaining: Math.max(0, Math.floor(Number(g.count) || 0)),
        interval,
        startDelay,
        path: g.path || this.sector.paths[0].id,
        nextSpawnAt: startDelay,
      };
    });

    world.emit('wave:start', {
      waveIndex: this.currentWaveIndex,
      waveNumber: this.currentWaveIndex + 1,
      totalWaves: this.totalWaves,
    });
  }

  getWaveHpMultiplier(waveIndex) {
    return Math.pow(this.hpScalePerWave, Math.max(0, waveIndex)) * this.sectorHpMult;
  }

  update(dt, world) {
    if (this.state === 'complete') return;

    if (this.state === 'prep') {
      if (!this.waitBetweenWaves) {
        this.countdown -= dt;
        if (this.countdown <= 0) {
          this.countdown = 0;
          this._startNextWave(world);
        }
      }
      return;
    }

    if (this.state === 'spawning') {
      this.waveTime += dt;
      for (const g of this.activeGroups) {
        while (g.remaining > 0 && this.waveTime >= g.nextSpawnAt) {
          world.spawnEnemy(g.enemy, g.path, 0, this.getWaveHpMultiplier(this.currentWaveIndex));
          g.remaining--;
          g.nextSpawnAt += g.interval;
        }
      }

      if (!this.activeGroups.some((group) => group.remaining > 0)) {
        this.state = 'clearing';
        const nextDef = this.waves[this.currentWaveIndex + 1];
        this.countdown = nextDef?.delay ?? 16;
        return;
      }
    }

    if (this.state === 'clearing') {
      if (!this.waitBetweenWaves) {
        this.countdown = Math.max(0, this.countdown - dt);
        if (this.countdown <= 0) {
          this._finishCurrentWave(world);
          if (this.currentWaveIndex + 1 < this.totalWaves) {
            this._startNextWave(world);
          }
          return;
        }
      }
      const aliveCount = world.getAliveEnemyCount();
      if (aliveCount === 0) {
        this._finishCurrentWave(world);
      }
    }
  }
}
