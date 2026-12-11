// js/game/economy.js
// Credits, bounties, and tower sell refunds (75% default, 85% with Salvage Protocols tech).

export class EconomyManager {
  constructor({ startingCredits, sellRefundRate = 0.75, allowSell = true }) {
    this.credits = Math.round(startingCredits);
    this.totalEarned = Math.round(startingCredits);
    this.sellRefundRate = sellRefundRate;
    this.allowSell = allowSell;
  }

  canAfford(cost) {
    return this.credits >= cost;
  }

  spend(cost) {
    if (this.credits < cost) return false;
    this.credits -= cost;
    return true;
  }

  addCredits(amount) {
    const rounded = Math.round(amount);
    if (rounded <= 0) return 0;
    this.credits += rounded;
    this.totalEarned += rounded;
    return rounded;
  }

  getSellRefund(tower) {
    if (!this.allowSell) return 0;
    return Math.floor(tower.totalSpent * this.sellRefundRate);
  }
}
