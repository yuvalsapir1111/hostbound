// HOSTBOUND — frame-by-frame host art (see docs/host-art-spec.md).
// Hosts share three body builds; armour picks one of three looks per build; the weapon is one image
// held at a per-frame hand point. Sheets live in assets/hosts/ and are listed in assets/hosts/manifest.json.
// Anything missing falls back to the cut-out puppet, so the game runs before the art exists.
import * as THREE from 'three';
import { spriteMat } from './puppet.js';

// which build each host type wears
export const HOST_BUILDS = {
  guard: 'broad', butcher: 'broad', ringer: 'broad',
  hunter: 'lean', squire: 'lean', widow: 'lean',
  monk: 'robed', pilgrim: 'robed', gravedigger: 'robed', witch: 'robed',
};
export const HOST_LOOKS = ['rags', 'mail', 'plate'];
// rows of every sheet, top to bottom: [name, frames, frames per second, loops]
export const HOST_ANIMS = [
  ['idle', 4, 6, true],
  ['walk', 6, 10, true],
  ['attack', 4, 12, false],
  ['cast', 3, 8, true],
  ['hurt', 2, 6, true],
  ['death', 4, 8, false],
];
export const CELL = { w: 256, h: 384, feet: 372 }; // feet rest on this pixel row, centred
const BODY_PX = 300;    // a standing host is about this many pixels tall in its cell
const BODY_H = 2.25;    // ...and this many world units tall in the arena

export const HOSTART = {
  sheets: {},   // `${build}_${look}` → { tex }
  weapons: {},  // kind → { tex, w, h, grip: [x, y] }
  anchors: {},  // build → { hand: [[x, y, deg], ...] } one per frame, row by row
  async load() {
    let man;
    try { const r = await fetch('assets/hosts/manifest.json', { cache: 'no-store' }); if (!r.ok) return; man = await r.json(); } catch (e) { return; }
    const loader = new THREE.TextureLoader();
    const tex = (src) => new Promise((res) => loader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)));
    await Promise.all([
      ...(man.sheets || []).map(async (n) => { const t = await tex(`assets/hosts/${n}.png`); if (t) this.sheets[n] = { tex: t }; }),
      ...Object.entries(man.weapons || {}).map(async ([k, w]) => { const t = await tex(`assets/hosts/${w.file}`); if (t) this.weapons[k] = { tex: t, w: t.image.width, h: t.image.height, grip: w.grip || [t.image.width / 2, t.image.height / 2] }; }),
      ...(man.anchors || []).map(async (b) => { try { const r = await fetch(`assets/hosts/${b}.json`); if (r.ok) this.anchors[b] = await r.json(); } catch (e) { /* no hand points: no weapon layer */ } }),
    ]);
  },
  // the sheet a host wears, or null to keep the puppet
  sheetFor(host) {
    const build = HOST_BUILDS[host.archetype];
    if (!build) return null;
    const rank = host.upgrades?.mail || 0; // until the market sells armour, Chain and Plate ranks pick the look
    const want = rank >= 3 ? 'plate' : rank >= 1 ? 'mail' : 'rags';
    for (const look of HOST_LOOKS.slice(0, HOST_LOOKS.indexOf(want) + 1).reverse()) if (this.sheets[`${build}_${look}`]) return { build, look, sheet: this.sheets[`${build}_${look}`] };
    return null;
  },
};

// Replace a host Body's 3D build with one flat, animated painting. Returns false when there is no art.
export function dressHostFrames(body, host) {
  const pick = HOSTART.sheetFor(host);
  if (!pick) return false;
  const tex = pick.sheet.tex.clone();
  const img = tex.image, cols = Math.round(img.width / CELL.w), rows = Math.round(img.height / CELL.h);
  tex.repeat.set(1 / cols, 1 / rows);
  tex.needsUpdate = true;
  const h = BODY_H * CELL.h / BODY_PX, w = h * CELL.w / CELL.h;
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2 - h * (CELL.h - CELL.feet) / CELL.h, 0.05);
  const mat = spriteMat(tex);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  body.root.add(mesh);
  body.mats.push(mat);
  body.inner.visible = false; // the joints keep moving (for hit points, blood), only the painting shows
  body.sprite = true; body.dressed = true;
  const F = body.frames = { mesh, tex, cols, rows, build: pick.build, look: pick.look, anim: 'idle', t: 0, scale: w / CELL.w };
  // the weapon: one painting, held at the hand point of each frame
  const W = HOSTART.weapons[host.weapon], A = HOSTART.anchors[pick.build];
  if (W && A?.hand) {
    const wh = W.h * F.scale, ww = W.w * F.scale;
    const wg = new THREE.PlaneGeometry(ww, wh);
    wg.translate(ww / 2 - W.grip[0] * F.scale, -(wh / 2 - W.grip[1] * F.scale), 0);
    const wm = spriteMat(W.tex);
    body.mats.push(wm);
    F.weapon = new THREE.Mesh(wg, wm);
    F.weapon.renderOrder = 2;
    F.weapon.position.z = 0.08;
    mesh.add(F.weapon);
    F.hand = A.hand;
  }
  return true;
}

const ROW = Object.fromEntries(HOST_ANIMS.map((a, i) => [a[0], i]));
const FIRST = (() => { let n = 0; const o = {}; for (const [name, k] of HOST_ANIMS) { o[name] = n; n += k; } return o; })();
// body modes (see Body.animate) → sheet rows
const MODE = { idle: 'idle', walk: 'walk', attack: 'attack', cast: 'cast', grip: 'cast', stun: 'hurt', flail: 'hurt', down: 'hurt', dead: 'death' };

// Called every frame after Body.animate: pick the painting for the current mode.
export function animateFrames(body, dt, st) {
  const F = body.frames; if (!F) return;
  const anim = st.reach && st.mode !== 'attack' && st.mode !== 'walk' ? 'cast' : MODE[st.mode] || 'idle';
  if (anim !== F.anim) { F.anim = anim; F.t = 0; }
  F.t += dt * (anim === 'walk' ? (st.speed ?? 1) : 1);
  const [, n, fps, loop] = HOST_ANIMS[ROW[anim]];
  let i = Math.floor(F.t * fps);
  i = loop ? i % n : Math.min(n - 1, i);
  if (anim === 'attack' && st.t != null && st.t >= 0) i = Math.min(n - 1, Math.floor(st.t * n)); // follow the swing's own clock
  F.tex.offset.set(i / F.cols, 1 - (ROW[anim] + 1) / F.rows);
  F.mesh.scale.x = (st.facing ?? 1) >= 0 ? 1 : -1;
  if (F.weapon) {
    const a = F.hand[FIRST[anim] + i];
    if (a) {
      F.weapon.visible = true;
      // pixel (x, y) in the cell → plane space, where the feet row sits at y = 0
      F.weapon.position.set((a[0] - CELL.w / 2) * F.scale, (CELL.feet - a[1]) * F.scale, 0.08);
      F.weapon.rotation.z = -(a[2] || 0) * Math.PI / 180;
    } else F.weapon.visible = false;
  }
}
