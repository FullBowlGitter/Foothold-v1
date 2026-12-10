import { exportSaveString, importSaveString, defaultSave } from '../engine/storage.js';

export function createMenusUI({ registry, getSave, replaceSave, saveAndRefresh, onBackFromSubscreen }) {
  let selectedTech = null;

  function renderTechTree() {
    const save = getSave();
    document.getElementById('tech-rd').textContent = save.researchData;
    const grid = document.getElementById('tech-grid');
    grid.innerHTML = '';

    for (const node of registry.tech.values()) {
      const unlocked = save.unlockedTech.includes(node.id);
      const card = document.createElement('button');
      card.className = `tech-node-card ${unlocked ? 'unlocked' : ''} ${selectedTech?.id === node.id ? 'selected' : ''}`;
      card.innerHTML = `
        <strong>${node.name}</strong>
        <span class="muted small-text">${unlocked ? 'Unlocked' : `${node.cost} RD`}</span>
      `;
      card.onclick = () => selectTechNode(node);
      grid.appendChild(card);
    }
    if (!selectedTech) {
      selectTechNode([...registry.tech.values()][0]);
    }
  }

  function selectTechNode(node) {
    selectedTech = node;
    const save = getSave();
    const meta = document.getElementById('tech-meta');
    if (!node) {
      meta.classList.add('hidden');
      return;
    }
    meta.classList.remove('hidden');
    const unlocked = save.unlockedTech.includes(node.id);
    const reqsMet = (node.requires || []).every((r) => save.unlockedTech.includes(r));
    const reqNames = (node.requires || []).map((r) => registry.tech.get(r)?.name || r).join(', ') || 'None';

    document.getElementById('tech-name').textContent = node.name;
    document.getElementById('tech-desc').textContent = node.description;
    document.getElementById('tech-cost').textContent = unlocked ? 'Researched' : `${node.cost} RD`;
    document.getElementById('tech-req').textContent = reqNames;

    const btn = document.getElementById('btn-buy-tech');
    btn.disabled = unlocked || !reqsMet || save.researchData < node.cost;
    btn.textContent = unlocked ? 'Unlocked' : !reqsMet ? 'Prerequisites Locked' : `Research (${node.cost} RD)`;
    btn.onclick = () => {
      if (unlocked || !reqsMet || save.researchData < node.cost) return;
      save.researchData -= node.cost;
      save.unlockedTech.push(node.id);
      saveAndRefresh();
      renderTechTree();
      selectTechNode(node);
    };
  }

  function syncSettingsUI() {
    const save = getSave();
    const s = save.settings;
    document.getElementById('opt-wait-waves').checked = Boolean(s.waitBetweenWaves);
    document.getElementById('opt-audio').checked = Boolean(s.audio);
    document.getElementById('opt-colourblind').checked = Boolean(s.colourblind);
    document.getElementById('opt-reduced-motion').checked = Boolean(s.reducedMotion);
    document.getElementById('opt-text-scale').value = String(s.textScale || 1);
    applyVisualSettings(s);
  }

  function applyVisualSettings(s) {
    document.body.classList.toggle('colourblind', Boolean(s.colourblind));
    document.documentElement.style.setProperty('--ui-scale', String(s.textScale || 1));
  }

  ['opt-wait-waves', 'opt-audio', 'opt-colourblind', 'opt-reduced-motion'].forEach((id) => {
    document.getElementById(id).onchange = () => {
      const save = getSave();
      save.settings.waitBetweenWaves = document.getElementById('opt-wait-waves').checked;
      save.settings.audio = document.getElementById('opt-audio').checked;
      save.settings.colourblind = document.getElementById('opt-colourblind').checked;
      save.settings.reducedMotion = document.getElementById('opt-reduced-motion').checked;
      applyVisualSettings(save.settings);
      saveAndRefresh();
    };
  });

  document.getElementById('opt-text-scale').onchange = (e) => {
    const save = getSave();
    save.settings.textScale = Number(e.target.value) || 1;
    applyVisualSettings(save.settings);
    saveAndRefresh();
  };

  document.getElementById('btn-export-save').onclick = () => {
    const box = document.getElementById('save-text-box');
    box.value = exportSaveString(getSave());
    box.select();
    document.getElementById('save-status-msg').textContent = 'Save string exported. Copy and store safely.';
  };

  document.getElementById('btn-import-save').onclick = () => {
    const box = document.getElementById('save-text-box');
    const status = document.getElementById('save-status-msg');
    try {
      const imported = importSaveString(box.value);
      replaceSave(imported);
      syncSettingsUI();
      status.textContent = 'Campaign save restored successfully.';
    } catch (err) {
      status.textContent = `Import failed: ${err.message}`;
    }
  };

  document.getElementById('btn-reset-save').onclick = () => {
    replaceSave(defaultSave());
    syncSettingsUI();
    document.getElementById('save-status-msg').textContent = 'Campaign save reset to initial state.';
  };

  document.getElementById('btn-tech-back').onclick = onBackFromSubscreen;
  document.getElementById('btn-settings-back').onclick = onBackFromSubscreen;

  return { renderTechTree, syncSettingsUI };
}