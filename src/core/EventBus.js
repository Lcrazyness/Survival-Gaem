// Minimal pub/sub so systems stay decoupled.
export class EventBus {
  constructor() { this._map = new Map(); }
  on(event, fn) {
    if (!this._map.has(event)) this._map.set(event, new Set());
    this._map.get(event).add(fn);
    return () => this.off(event, fn);
  }
  off(event, fn) { const s = this._map.get(event); if (s) s.delete(fn); }
  emit(event, payload) {
    const s = this._map.get(event); if (!s) return;
    for (const fn of [...s]) { try { fn(payload); } catch (e) { console.error('[EventBus]', event, e); } }
  }
  clear() { this._map.clear(); }
}
export const eventBus = new EventBus();
