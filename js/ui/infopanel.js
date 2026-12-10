export function renderInfoPanel({ world, tower, onUpgrade, onSell, onChangeTargeting, onClose }) {
  const panel = document.getElementById('info-panel');
  if (!tower) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  document.getElementById('info-title').textContent = tower.def.name;
  document.getElementById('info-sub').textContent = `Tier ${tower.tier} · ${tower.stats.damageType.toUpperCase()}`;

  if (tower.def.attack?.type === 'economy') {
    const inc = Math.round((tower.stats.income || 12) * tower.incomeMult);
    document.getElementById('info-stats').textContent = `Generates +${inc} credits every ${tower.stats.interval || 10}s`;
    document.getElementById('info-targeting').classList.add('hidden');
  } else {
    document.getElementById('info-stats').textContent =
      `Damage: ${tower.stats.damage} · Rate: ${tower.stats.rate}/s · Range: ${tower.effectiveRange.toFixed(1)}`;
    const targetRow = document.getElementById('info-targeting');
    targetRow.classList.remove('hidden');
    for (const btn of targetRow.querySelectorAll('.btn-chip')) {
      btn.classList.toggle('active', btn.dataset.mode === tower.targeting);
      btn.onclick = () => onChangeTargeting(tower, btn.dataset.mode);
    }
  }

  const actions = document.getElementById('info-actions');
  actions.innerHTML = '';

  if (tower.tier === 1 && tower.def.upgrades?.tier2) {
    const up = tower.def.upgrades.tier2;
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary btn-chip';
    btn.textContent = `Upgrade Tier 2 (${up.cost})`;
    btn.disabled = world.credits < up.cost;
    btn.onclick = () => onUpgrade(tower, 0);
    actions.appendChild(btn);
  } else if (tower.tier === 2 && tower.def.upgrades?.tier3) {
    tower.def.upgrades.tier3.forEach((branch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-chip';
      btn.textContent = `${branch.name} (${branch.cost})`;
      btn.disabled = world.credits < branch.cost;
      btn.onclick = () => onUpgrade(tower, idx);
      actions.appendChild(btn);
    });
  }

  if (world.modifier !== 'lean-colony') {
    const refund = Math.floor(tower.totalSpent * 0.75);
    const sellBtn = document.createElement('button');
    sellBtn.className = 'btn btn-danger btn-chip';
    sellBtn.textContent = `Sell (+${refund})`;
    sellBtn.onclick = () => onSell(tower);
    actions.appendChild(sellBtn);
  }

  document.getElementById('btn-close-info').onclick = onClose;
}