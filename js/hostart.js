// PARAXITICAL — frame-by-frame host art (see docs/host-art-spec.md).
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

// painted layers, bottom to top: the body, then each worn piece by slot, the near arm, then pieces' "_front" parts
export const LAYER_ORDER = ['feet', 'legs', 'chest', 'shoulders', 'head'];
const BUILD_FALLBACK = { broad: ['lean', 'robed'], lean: ['broad', 'robed'], robed: ['lean', 'broad'] };

export const HOSTART = {
  layers: {},   // `${build}_body`, `${build}_arm`, `${build}_${gearId}`, `${build}_${gearId}_front` → { tex }
  sheets: {},   // (older, simpler art) `${build}_${look}` → { tex }
  weapons: {},  // kind → { tex, w, h, grip: [x, y] }
  anchors: {},  // build → { hand: [[x, y, deg], ...] } one per frame, row by row
  wsheets: {},  // gearId → { tex }: a weapon painted frame by frame, in the hand, on the same grid (drawn on top)
  async load() {
    let man;
    try { const r = await fetch('assets/hosts/manifest.json', { cache: 'no-store' }); if (!r.ok) return; man = await r.json(); } catch (e) { return; }
    const loader = new THREE.TextureLoader();
    const tex = (src) => new Promise((res) => loader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)));
    const ext = man.ext || 'png', q = man.v ? `?v=${man.v}` : ''; // bump man.v when art is replaced under the same name
    await Promise.all([
      ...(man.layers || []).map(async (n) => { const t = await tex(`assets/hosts/${n}.${ext}${q}`); if (t) this.layers[n] = { tex: t }; }),
      ...(man.weaponSheets || []).map(async (id) => { const t = await tex(`assets/hosts/wsheet_${id}.${ext}${q}`); if (t) this.wsheets[id] = { tex: t }; }),
      ...(man.sheets || []).map(async (n) => { const t = await tex(`assets/hosts/${n}.png`); if (t) this.sheets[n] = { tex: t }; }),
      ...Object.entries(man.weapons || {}).map(async ([k, w]) => { const t = await tex(`assets/hosts/${w.file}`); if (t) this.weapons[k] = { tex: t, w: t.image.width, h: t.image.height, grip: w.grip || [t.image.width / 2, t.image.height / 2] }; }),
      ...(man.anchors || []).map(async (b) => { try { const r = await fetch(`assets/hosts/${b}.json`); if (r.ok) this.anchors[b] = await r.json(); } catch (e) { /* no hand points: no weapon layer */ } }),
    ]);
  },
  // the painted layers a host wears, bottom to top, or null when this build has no painted body yet
  layersFor(host) {
    const build = HOST_BUILDS[host.archetype];
    if (!build || !this.layers[`${build}_body`]) return null;
    const gear = host.gear || {}, L = (n) => this.layers[n];
    // a piece not yet painted for this build borrows the nearest build's sheet
    const piece = (id, suffix = '') => [build, ...BUILD_FALLBACK[build]].map(b => L(`${b}_${id}${suffix}`)).find(Boolean);
    const worn = LAYER_ORDER.map(slot => gear[slot]).filter(Boolean);
    const out = [L(`${build}_body`)];
    for (const id of worn) { const x = piece(id); if (x) out.push(x); }
    if (L(`${build}_arm`)) out.push(L(`${build}_arm`));
    for (const id of worn) { const x = piece(id, '_front'); if (x) out.push(x); }
    const ws = L(`${build}_wsheet_${gear.weapon}`) || this.wsheets[gear.weapon]; // the weapon, painted in the hand frame by frame (this build's own, else the shared one)
    if (ws) out.push(ws);
    return { build, look: 'layered', list: out, weaponSheet: !!ws, behind: ws ? faceCover(L(`${build}_body`), ws) : null };
  },
  // the sheet a host wears, or null to keep the puppet
  sheetFor(host) {
    const build = HOST_BUILDS[host.archetype];
    if (!build) return null;
    const chest = host.gear?.chest; // the chestpiece picks the look on the older, whole-body sheets
    const want = chest === 'templarPlate' || chest === 'barbedMail' ? 'plate' : chest ? 'mail' : 'rags';
    for (const look of HOST_LOOKS.slice(0, HOST_LOOKS.indexOf(want) + 1).reverse()) if (this.sheets[`${build}_${look}`]) return { build, look, sheet: this.sheets[`${build}_${look}`] };
    return null;
  },
};

// Frames where the painted weapon would cover the face (a maul resting on the shoulder, a blade raised past the head):
// there it is drawn behind the body, everywhere else in front. Worked out once per body + weapon pair, from the pixels.
function faceCover(bodyL, wsL) {
  const key = bodyL.tex.image?.src || '';
  wsL.cover = wsL.cover || {};
  if (wsL.cover[key]) return wsL.cover[key];
  const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
  let B, Wp;
  try { B = px(bodyL.tex.image); Wp = px(wsL.tex.image); } catch (e) { return (wsL.cover[key] = []); }
  if (B.w !== Wp.w || B.h !== Wp.h) return (wsL.cover[key] = []);
  const cols = Math.round(B.w / CELL.w), rows = Math.round(B.h / CELL.h), sx = B.w / cols / CELL.w, sy = B.h / rows / CELL.h;
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = c * CELL.w * sx, y0 = r * CELL.h * sy, cw = CELL.w * sx;
    // the face: the top of the body in this cell, down one head-height
    let top = -1;
    for (let y = 0; y < CELL.h * sy && top < 0; y += 2) for (let x = 0; x < cw; x += 2) if (B.d[((y0 + y) * B.w + x0 + x) * 4 + 3] > 120) { top = y; break; }
    if (top < 0) { out.push(false); continue; }
    const fh = 46 * sy; let face = 0, hit = 0;
    for (let y = top + 6 * sy; y < top + fh; y += 2) for (let x = 0; x < cw; x += 2) {
      const i = ((y0 + Math.floor(y)) * B.w + x0 + x) * 4;
      if (B.d[i + 3] > 120) { face++; if (Wp.d[i + 3] > 120) hit++; }
    }
    out.push(face > 0 && hit / face > 0.18);
  }
  return (wsL.cover[key] = out);
}

// Replace a host Body's 3D build with one flat, animated painting. Returns false when there is no art.
export function dressHostFrames(body, host) {
  const layered = HOSTART.layersFor(host), pick = layered || HOSTART.sheetFor(host);
  if (!pick) return false;
  const list = layered ? layered.list : [pick.sheet];
  const img = list[0].tex.image, cols = Math.round(img.width / CELL.w), rows = Math.round(img.height / CELL.h);
  const h = BODY_H * CELL.h / BODY_PX, w = h * CELL.w / CELL.h;
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2 - h * (CELL.h - CELL.feet) / CELL.h, 0.05);
  // one plane per layer, stacked a hair apart; every layer shows the same cell of its own sheet
  const group = new THREE.Group();
  const texs = list.map((L, k) => {
    const tex = L.tex.clone(); tex.repeat.set(1 / cols, 1 / rows); tex.needsUpdate = true;
    const mat = spriteMat(tex); body.mats.push(mat);
    const m = new THREE.Mesh(geo, mat); m.position.z = k * 0.004; m.renderOrder = 1 + k; group.add(m);
    return tex;
  });
  body.root.add(group);
  body.inner.visible = false; // the joints keep moving (for hit points, blood), only the painting shows
  body.sprite = true; body.dressed = true;
  const F = body.frames = { behind: layered?.behind, layerMeshes: group.children.slice(), mesh: group, texs, tex: texs[0], cols, rows, build: pick.build, look: pick.look, anim: 'idle', t: 0, scale: w / CELL.w };
  const mesh = group;
  // the weapon: one painting, held at the hand point of each frame
  const W = HOSTART.weapons[host.gear?.weapon] || HOSTART.weapons[host.weapon], A = HOSTART.anchors[pick.build]; // a painting of this very weapon, else of its kind
  if (W && A?.hand && !layered?.weaponSheet) {
    const wh = W.h * F.scale, ww = W.w * F.scale;
    const wg = new THREE.PlaneGeometry(ww, wh);
    wg.translate(ww / 2 - W.grip[0] * F.scale, -(wh / 2 - W.grip[1] * F.scale), 0);
    const wm = spriteMat(W.tex);
    body.mats.push(wm);
    F.weapon = new THREE.Mesh(wg, wm);
    F.weapon.renderOrder = 2;
    F.weapon.position.z = 0.08;
    F.weapon.renderOrder = 1 + texs.length;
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
  for (const t of F.texs) t.offset.set(i / F.cols, 1 - (ROW[anim] + 1) / F.rows);
  F.mesh.scale.x = (st.facing ?? 1) >= 0 ? 1 : -1;
  // the painted weapon is held in the hand, in front of the body, except in frames where it would hide the face
  if (F.behind?.length) {
    const wm = F.layerMeshes[F.layerMeshes.length - 1], back = !!F.behind[ROW[anim] * F.cols + i];
    wm.position.z = back ? -0.004 : (F.layerMeshes.length - 1) * 0.004; wm.renderOrder = back ? 0 : F.layerMeshes.length;
  }
  if (F.weapon) {
    const a = F.hand[FIRST[anim] + i];
    if (a) {
      F.weapon.visible = true;
      // pixel (x, y) in the cell → plane space, where the feet row sits at y = 0
      F.weapon.position.set((a[0] - CELL.w / 2) * F.scale, (CELL.feet - a[1]) * F.scale, 0.02 + F.texs.length * 0.004);
      F.weapon.rotation.z = -(a[2] || 0) * Math.PI / 180;
    } else F.weapon.visible = false;
  }
}
