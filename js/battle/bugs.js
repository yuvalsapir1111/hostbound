// PARAXITICAL — the late-game bug-human hybrids: Locust-Child, Mantis-Penitent, Wasp-Cantor (flying) and Carapace Brother.
// Until their own painted sheets exist (docs/enemy-art-ask.md), each borrows a human sheet, tinted like chitin, and wears
// insect parts drawn here on canvas: wings, mandibles, compound eyes, antennae, scythes, a carapace, a striped abdomen.
// Dropping a sheet named after the kind into assets/puppets replaces the borrowed body (see puppet.js, BUG_BASE).
import * as THREE from 'three';
import { spriteMat } from '../art/puppet.js';

const INK = '#15120e';
const cache = {};
function tex(key, w, h, draw) {
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.lineJoin = 'round'; x.lineCap = 'round';
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (cache[key] = t);
}
const grad = (x, x0, y0, x1, y1, stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

// ---------- the drawings (all face right: +x = forward, up = up) ----------
const DRAW = {
  // a long veined wing, root at the left
  wing: (tint) => tex('wing' + tint, 256, 96, (x, w, h) => {
    x.beginPath(); x.moveTo(8, h / 2); x.bezierCurveTo(60, 4, 200, 2, 250, 34); x.bezierCurveTo(236, 70, 120, 92, 8, h / 2 + 6); x.closePath();
    x.fillStyle = tint; x.globalAlpha = 0.42; x.fill(); x.globalAlpha = 1;
    x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    x.strokeStyle = 'rgba(30,24,16,0.75)'; x.lineWidth = 2;
    for (const [a, b, c, d] of [[10, 48, 230, 30], [10, 50, 200, 66], [60, 36, 120, 14], [100, 40, 170, 12], [90, 56, 150, 78], [150, 44, 220, 52]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 6, c, d); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(150, 30, 60, 8, -0.1, 0, Math.PI * 2); x.fill();
  }),
  // segmented, striped abdomen hanging from the hips, stinger at the bottom
  abdomen: () => tex('abdomen', 128, 256, (x, w, h) => {
    const seg = 6;
    for (let i = seg - 1; i >= 0; i--) {
      const cy = 30 + i * 34, rw = 46 - Math.abs(i - 2) * 6;
      x.beginPath(); x.ellipse(64, cy, rw, 24, 0, 0, Math.PI * 2);
      x.fillStyle = grad(x, 64 - rw, cy, 64 + rw, cy, [[0, i % 2 ? '#2a1d10' : '#8a6420'], [0.45, i % 2 ? '#4a3418' : '#d8a640'], [1, i % 2 ? '#140e08' : '#5a3a12']]);
      x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    }
    x.beginPath(); x.moveTo(52, 212); x.lineTo(64, 254); x.lineTo(76, 212); x.closePath(); x.fillStyle = '#1e1a14'; x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,240,200,0.28)'; x.beginPath(); x.ellipse(80, 90, 10, 60, 0.1, 0, Math.PI * 2); x.fill();
  }),
  // a big glossy compound eye
  eye: (col) => tex('eye' + col, 64, 64, (x) => {
    x.beginPath(); x.ellipse(32, 32, 26, 22, -0.2, 0, Math.PI * 2);
    x.fillStyle = grad(x, 10, 10, 54, 54, [[0, col], [1, '#120808']]); x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.5;
    for (let i = 14; i < 54; i += 7) { x.beginPath(); x.moveTo(i, 12); x.lineTo(i - 4, 52); x.stroke(); x.beginPath(); x.moveTo(10, i); x.lineTo(54, i - 4); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.ellipse(24, 22, 7, 4, -0.5, 0, Math.PI * 2); x.fill();
  }),
  // two curved hooks for a mouth
  mandibles: () => tex('mand', 96, 64, (x) => {
    for (const s of [-1, 1]) {
      x.beginPath(); x.moveTo(10, 32 + s * 8); x.quadraticCurveTo(60, 32 + s * 30, 88, 32 + s * 4); x.quadraticCurveTo(56, 32 + s * 14, 14, 32 + s * 2); x.closePath();
      x.fillStyle = grad(x, 10, 0, 90, 0, [[0, '#3a2a1a'], [1, '#a08a62']]); x.fill(); x.strokeStyle = INK; x.lineWidth = 3.5; x.stroke();
    }
  }),
  // a pair of thin feelers
  antennae: () => tex('ant', 128, 128, (x) => {
    x.strokeStyle = INK; x.lineWidth = 5;
    for (const [a, b] of [[100, 6], [124, 30]]) { x.beginPath(); x.moveTo(6, 122); x.bezierCurveTo(30, 60, 60, 20, a, b); x.stroke(); }
    x.strokeStyle = '#6a5a40'; x.lineWidth = 2;
    for (const [a, b] of [[100, 6], [124, 30]]) { x.beginPath(); x.moveTo(6, 122); x.bezierCurveTo(30, 60, 60, 20, a, b); x.stroke(); }
  }),
  // a serrated mantis scythe, hinge at the left
  scythe: () => tex('scythe', 256, 96, (x) => {
    x.beginPath(); x.moveTo(6, 70); x.quadraticCurveTo(120, 4, 250, 20); x.quadraticCurveTo(150, 30, 40, 86); x.closePath();
    x.fillStyle = grad(x, 0, 0, 0, 96, [[0, '#cfe0a8'], [0.5, '#6f8a4a'], [1, '#2a3a1e']]); x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke();
    x.fillStyle = INK;
    for (let i = 0; i < 9; i++) { const px = 60 + i * 20, py = 40 - i * 2.2; x.beginPath(); x.moveTo(px, py + 6); x.lineTo(px + 6, py + 18); x.lineTo(px + 12, py + 5); x.fill(); }
    x.fillStyle = 'rgba(255,255,230,0.4)'; x.beginPath(); x.ellipse(150, 18, 70, 4, -0.08, 0, Math.PI * 2); x.fill();
  }),
  // a glossy domed back-shell
  carapace: () => tex('shell', 192, 256, (x) => {
    x.beginPath(); x.moveTo(150, 10); x.bezierCurveTo(40, 0, 0, 120, 30, 246); x.lineTo(176, 246); x.bezierCurveTo(186, 150, 186, 60, 150, 10); x.closePath();
    x.fillStyle = grad(x, 0, 0, 192, 0, [[0, '#0c1018'], [0.35, '#2c3a52'], [0.6, '#56708e'], [1, '#141a24']]); x.fill(); x.strokeStyle = INK; x.lineWidth = 6; x.stroke();
    x.strokeStyle = 'rgba(10,14,20,0.9)'; x.lineWidth = 4; x.beginPath(); x.moveTo(150, 14); x.bezierCurveTo(110, 80, 100, 160, 104, 246); x.stroke();
    for (const y of [80, 140, 200]) { x.beginPath(); x.moveTo(26, y); x.quadraticCurveTo(100, y - 18, 180, y - 4); x.stroke(); }
    x.strokeStyle = 'rgba(200,220,255,0.5)'; x.lineWidth = 5; x.beginPath(); x.moveTo(70, 40); x.bezierCurveTo(40, 100, 36, 160, 44, 220); x.stroke();
  }),
  // a curved beetle horn
  horn: () => tex('horn', 96, 128, (x) => {
    x.beginPath(); x.moveTo(10, 120); x.quadraticCurveTo(20, 30, 86, 6); x.quadraticCurveTo(46, 50, 50, 120); x.closePath();
    x.fillStyle = grad(x, 0, 128, 96, 0, [[0, '#1a1e26'], [1, '#7a8aa0']]); x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
  }),
};

// a flat part in the body's profile plane (local YZ, image-right = facing forward), like puppet.js does
function part(map, w, h, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, h);
  const ax = opts.ax ?? 0, ay = opts.ay ?? 0.5;
  geo.translate((0.5 - ax) * w, (0.5 - ay) * h, 0);
  geo.rotateY(-Math.PI / 2);
  const mat = spriteMat(map, opts.tint ?? 0xe2d9cf);
  if (opts.glass) { mat.transparent = true; mat.alphaTest = 0.02; mat.depthWrite = false; }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
  m.renderOrder = opts.glass ? 3 : 2;
  return { m, mat };
}

// the human sheet each bug borrows until it has its own, and how its painted parts are tinted
export const BUG_BASE = { locust: 'zealot', mantis: 'ghoul', wasp: 'ghoul', beetle: 'brute' };
export const BUG_TINT = { locust: 0xc9b47a, mantis: 0xa9c890, wasp: 0xd8c08a, beetle: 0x8a96b0 };

// hang the insect parts on a dressed (or 3D) body; adds wing flapping to its animation
export function dressBug(body, kind, ownSheet) {
  const add = (joint, p) => { joint.add(p.m); body.mats.push(p.mat); return p.m; };
  const hs = body.o.headSize ?? 1, th = body.dims.torsoH;
  const wings = [];
  if (!ownSheet) {
    // a bug's face on the borrowed head: compound eye, mandibles, feelers
    add(body.head, part(DRAW.eye(kind === 'mantis' ? '#6a8a3a' : kind === 'beetle' ? '#3a4a6a' : '#8a2a1a'), 0.2 * hs, 0.18 * hs, { ax: 0.5, y: 0.3 * hs, z: 0.12 * hs, x: 0.05 }));
    add(body.head, part(DRAW.mandibles(), 0.24 * hs, 0.16 * hs, { ax: 0, y: 0.12 * hs, z: 0.12 * hs, x: 0.05 }));
    if (kind !== 'beetle') add(body.head, part(DRAW.antennae(), 0.42 * hs, 0.42 * hs, { ax: 0, ay: 0, y: 0.4 * hs, z: 0.02, x: 0.02 }));
  }
  if (kind === 'beetle' && !ownSheet) {
    add(body.torso, part(DRAW.carapace(), 0.75, 1.0, { ax: 0.75, ay: 0.08, y: -0.08, z: 0.02, x: 0.12 }));
    add(body.head, part(DRAW.horn(), 0.3 * hs, 0.4 * hs, { ax: 0.1, ay: 0, y: 0.42 * hs, z: 0.06, x: 0.06 }));
  }
  if (kind === 'mantis' && !ownSheet) {
    for (const arm of [body.armL, body.armR]) { const s = add(arm, part(DRAW.scythe(), 0.95, 0.36, { ax: 0.04, y: -0.6, z: 0.02, x: arm === body.armR ? 0.08 : -0.08 })); s.rotation.x = -0.9; }
  }
  if (kind === 'locust' || kind === 'wasp') {
    const tint = kind === 'wasp' ? '#d8e4f0' : '#b8a070';
    const len = kind === 'wasp' ? 1.25 : 0.8;
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group(); g.position.set(i ? 0.1 : -0.1, th * 0.78, -0.1);
      const p = part(DRAW.wing(tint), len, len * 0.38, { glass: true, ax: 0 });
      p.m.rotation.x = Math.PI; // root at the back, pointing backward
      g.add(p.m); body.mats.push(p.mat); body.torso.add(g);
      g.userData.base = kind === 'wasp' ? (i ? -0.5 : -0.1) : (i ? 0.25 : 0.4); // locust wings lie folded down the back
      wings.push(g);
    }
  }
  if (kind === 'wasp' && !ownSheet) {
    add(body.hips, part(DRAW.abdomen(), 0.55, 1.1, { ax: 0.5, ay: 1, y: 0.05, z: -0.22 })).rotation.x = 0.6;
    body.legL.visible = false; body.legR.visible = false; // a hovering body: the abdomen hangs where the legs were
  }
  if (wings.length) {
    const an = body.animate.bind(body);
    body.animate = (dt, st) => {
      an(dt, st);
      body._wt = (body._wt || Math.random() * 9) + dt;
      const flying = kind === 'wasp' && st.mode !== 'dead' && st.mode !== 'down';
      wings.forEach((g, i) => { g.rotation.x = g.userData.base + (flying ? Math.sin(body._wt * 46 + i * 1.7) * 0.55 : st.mode === 'walk' && kind === 'locust' ? Math.sin(body._wt * 30) * 0.12 : 0); });
    };
  }
}
