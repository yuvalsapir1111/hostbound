// HOSTBOUND — optional painted art. Drop images in assets/ and list them in assets/manifest.json:
// { "bg_oruth": "assets/bg/oruth.png", "town": "assets/bg/town.png", "portrait_guard": "assets/portraits/guard.png", ... }
// Anything missing falls back to the procedural look.
export const ART = {
  map: {},
  async load() {
    try {
      const r = await fetch('assets/manifest.json', { cache: 'no-store' });
      if (r.ok) this.map = await r.json();
    } catch (e) { /* no painted art yet */ }
  },
  get(key) { return this.map[key] || null; },
  has(key) { return !!this.map[key]; },
};
