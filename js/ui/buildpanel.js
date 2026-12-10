const TYPE_COLOURS = {
  kinetic: 'var(--dmg-kinetic)',
  energy: 'var(--dmg-energy)',
  thermal: 'var(--dmg-thermal)',
  cryo: 'var(--dmg-cryo)',
  explosive: 'var(--dmg-explosive)',
  toxic: 'var(--dmg-toxic)',
};

export function renderBuildPalette({ container, towers, credits, selectedTowerId, onSelect }) {
  container.innerHTML = '';
  towers.forEach((def, idx) => {
    const btn = document.createElement('button');
    btn.className = `palette-btn ${selectedTowerId === def.id ? 'selected' : ''} ${credits < def.cost ? 'unaffordable' : ''}`;
    btn.dataset.index = String(idx + 1);
    const colour = TYPE_COLOURS[def.stats.damageType] || 'var(--accent-primary)';
    btn.innerHTML = `
      <span class="palette-swatch" style="background:${colour}"></span>
      <span class="palette-name">${def.name}</span>
      <span class="palette-cost">${def.cost}</span>
    `;
    btn.onclick = () => onSelect(def);
    container.appendChild(btn);
  });
}