// js/engine/events.js
// Lightweight decoupled pub/sub event bus.

export class EventBus {
  constructor() {
    this._listeners = new Map();
    this._emitting = 0;
    this._pending = null;
  }

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   * @param {string} event
   * @param {Function} handler
   * @returns {Function}
   */
  on(event, handler) {
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    const set = this._listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) this._listeners.delete(event);
  }

  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set) return;
    this._emitting++;
    for (const fn of set) fn(payload);
    this._emitting--;
  }

  clear() {
    this._listeners.clear();
  }
}
