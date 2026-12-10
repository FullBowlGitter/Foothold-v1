import { totalStars } from '../engine/storage.js';

export function createCampaignUI({ registry, getSave, saveAndRefresh, onLaunchSector, onOpenTech, onOpenSettings, onOpenTitle }) {
  const screenOrbit = document.getElementById('screen-orbit');
  const screenPlanet = document.getElementById('screen-planet');
  const orbitCanvas = document.getElementById('orbit-canvas');
  const planetCards = document.getElementById('planet-cards');
  const planetCanvas = document.getElementById('planet-canvas');
  const sectorNodesEl = document.getElementById('sector-nodes');

  let selectedSector = null;

  function isPlanetUnlocked(planet, save) {
    if (!planet.unlock || planet.unlock === 'start') return true;
    return save.unlockedTech.includes(planet.unlock);
  }

  function isSectorUnlocked(sector, save) {
    if (!sector.requires || sector.requires.length === 0) return true;
    return sector.requires.every((reqId) => (save.sectors[reqId]?.stars || 0) >= 1);
  }

  function renderOrbit() {
    const save = getSave();
    document.getElementById('orbit-rd').textContent = save.researchData;
    document.getElementById('orbit-stars').textContent = totalStars(save);

    // Draw orbital rings
    const ctx = orbitCanvas.getContext('2d');
    const w = (orbitCanvas.width = orbitCanvas.clientWidth || 800);
    const h = (orbitCanvas.height = orbitCanvas.clientHeight || 400);
    ctx.clearRect(0, 0, w, h);

    const planets = [...registry.planets.values()];
    planets.forEach((p, idx) => {
      const cx = (w / (planets.length + 1)) * (idx + 1);
      const cy = h * 0.4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.arc(cx, cy, 56 * (p.orbit?.size || 1), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = p.orbit?.colour || '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * (p.orbit?.size || 1), 0, Math.PI * 2);
      ctx.fill();
    });

    planetCards.innerHTML = '';
    for (const planet of planets) {
      const unlocked = isPlanetUnlocked(planet, save);
      const pSectors = [...registry.sectors.values()].filter((s) => s.planet === planet.id);
      const earned = pSectors.reduce((sum, s) => sum + (save.sectors[s.id]?.stars || 0), 0);

      const card = document.createElement('div');
      card.className = `planet-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="planet-dot" style="background:${planet.orbit?.colour || '#38bdf8'}"></span>
          <strong>${planet.name}</strong>
        </div>
        <p class="muted small-text">${planet.blurb}</p>
        <div class="stat-line"><span>Progress</span><strong>★ ${earned} / ${pSectors.length * 3}</strong></div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-block';
      btn.textContent = unlocked ? 'Enter Orbit' : 'Requires Orbital Tech';
      btn.disabled = !unlocked;
      btn.onclick = () => {
        save.selectedPlanet = planet.id;
        saveAndRefresh();
        openPlanetMap(planet.id);
      };
      card.appendChild(btn);
      planetCards.appendChild(card);
    }
  }

  function openPlanetMap(planetId) {
    const save = getSave();
    const planet = registry.planets.get(planetId) || [...registry.planets.values()][0];
    document.getElementById('planet-title').textContent = planet.name;
    document.getElementById('planet-rd').textContent = save.researchData;
    document.getElementById('planet-stars').textContent = totalStars(save);

    const sectors = [...registry.sectors.values()].filter((s) => s.planet === planet.id);
    const ctx = planetCanvas.getContext('2d');
    const w = (planetCanvas.width = planetCanvas.clientWidth || 640);
    const h = (planetCanvas.height = planetCanvas.clientHeight || 400);

    ctx.fillStyle = planet.palette.ground;
    ctx.fillRect(0, 0, w, h);

    // Draw route lines between prerequisite sectors
    ctx.strokeStyle = planet.palette.accent;
    ctx.lineWidth = 3;
    for (const sec of sectors) {
      for (const reqId of sec.requires || []) {
        const prev = registry.sectors.get(reqId);
        if (!prev) continue;
        ctx.beginPath();
        ctx.moveTo(prev.mapPos[0] * w, prev.mapPos[1] * h);
        ctx.lineTo(sec.mapPos[0] * w, sec.mapPos[1] * h);
        ctx.stroke();
      }
    }

    sectorNodesEl.innerHTML = '';
    for (const sec of sectors) {
      const unlocked = isSectorUnlocked(sec, save);
      const stars = save.sectors[sec.id]?.stars || 0;
      const btn = document.createElement('button');
      btn.className = `sector-node ${unlocked ? '' : 'locked'} ${stars > 0 ? 'cleared' : ''} ${selectedSector?.id === sec.id ? 'selected' : ''}`;
      btn.style.left = `${sec.mapPos[0] * 100}%`;
      btn.style.top = `${sec.mapPos[1] * 100}%`;
      btn.innerHTML = `
        <strong style="font-size:0.78rem">${sec.name}</strong>
        <span style="font-size:0.72rem;color:#facc15">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
      `;
      btn.disabled = !unlocked;
      btn.onclick = () => selectSector(sec);
      sectorNodesEl.appendChild(btn);
    }

    if (!selectedSector || selectedSector.planet !== planet.id) {
      selectSector(sectors[0]);
    }
  }

  function selectSector(sector) {
    selectedSector = sector;
    const save = getSave();
    const meta = document.getElementById('brief-meta');
    if (!sector) {
      meta.classList.add('hidden');
      return;
    }
    meta.classList.remove('hidden');
    const record = save.sectors[sector.id] || { stars: 0 };
    document.getElementById('brief-name').textContent = sector.name;
    document.getElementById('brief-desc').textContent = sector.description;
    document.getElementById('brief-stars').textContent = '★'.repeat(record.stars) + '☆'.repeat(3 - record.stars);
    document.getElementById('brief-integrity').textContent = sector.outposts.reduce((s, o) => s + o.integrity, 0);
    document.getElementById('brief-credits').textContent = sector.startingCredits;
    document.getElementById('brief-waves').textContent = sector.waves.length;
    document.getElementById('brief-reward').textContent = `+${sector.researchReward || 15} RD`;

    const diffSel = document.getElementById('select-difficulty');
    diffSel.value = save.difficulty || 'pioneer';

    const modGroup = document.getElementById('modifier-group');
    if (record.stars >= 3) {
      modGroup.classList.remove('hidden');
    } else {
      modGroup.classList.add('hidden');
      document.getElementById('select-modifier').value = 'none';
    }

    // Highlight selected node
    for (const node of sectorNodesEl.children) {
      node.classList.toggle('selected', node.textContent.includes(sector.name));
    }
  }

  document.getElementById('btn-orbit-title').onclick = onOpenTitle;
  document.getElementById('btn-orbit-tech').onclick = onOpenTech;
  document.getElementById('btn-orbit-settings').onclick = onOpenSettings;

  document.getElementById('btn-planet-orbit').onclick = () => {
    screenPlanet.classList.add('hidden');
    screenOrbit.classList.remove('hidden');
    renderOrbit();
  };
  document.getElementById('btn-planet-tech').onclick = onOpenTech;
  document.getElementById('btn-planet-settings').onclick = onOpenSettings;

  document.getElementById('btn-launch-sector').onclick = () => {
    if (!selectedSector) return;
    const save = getSave();
    save.difficulty = document.getElementById('select-difficulty').value;
    saveAndRefresh();
    onLaunchSector(selectedSector, {
      difficulty: save.difficulty,
      modifier: document.getElementById('select-modifier').value,
    });
  };

  return { renderOrbit, openPlanetMap };
}