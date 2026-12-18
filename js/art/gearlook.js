// PARAXITICAL — bought armour drawn onto the in-game cut-out host, until painted layers exist (docs/host-art-spec.md).
// Each piece is a small painted shape fixed to the puppet's own joints, so it moves with every animation:
// chest pieces over the torso, pauldrons over each shoulder, boots on each foot; leggings tint the legs.
// The helmet already swaps the puppet's head (actors.js), and the weapon is the puppet's own.
import * as THREE from 'three';
import { GEAR } from '../game/data.js';
import { spriteMat } from './puppet.js';

const cache = {};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ink = '#1a120c';

// one canvas texture per piece (shape drawn from GEAR[id].look)
function pieceTex(id) {
  if (cache[id]) return cache[id];
  const it = GEAR[id], L = it.look || {}, c1 = L.c || '#888', c2 = L.c2 || '#444';
  let c, g;
  if (it.slot === 'chest') {
    c = canvas(128, 160); g = c.getContext('2d');
    g.lineWidth = 6; g.strokeStyle = ink; g.lineJoin = 'round';
    // a coat from collar to hips, a little narrower at the waist
    const coat = () => { g.beginPath(); g.moveTo(22, 10); g.lineTo(106, 10); g.lineTo(112, 60); g.lineTo(104, 150); g.lineTo(24, 150); g.lineTo(16, 60); g.closePath(); };
    coat(); g.fillStyle = c1; g.fill();
    g.save(); coat(); g.clip();
    if (L.kind === 'quilt') { g.strokeStyle = c2; g.lineWidth = 4; for (let y = 28; y < 150; y += 22) { g.beginPath(); g.moveTo(10, y); g.lineTo(118, y); g.stroke(); } for (let x = 30; x < 120; x += 26) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 150); g.stroke(); } }
    if (L.kind === 'chain' || L.kind === 'barbed') { g.strokeStyle = c2; g.lineWidth = 2; for (let y = 14; y < 154; y += 8) for (let x = 14 + (y / 8 % 2) * 4; x < 118; x += 8) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.stroke(); } }
    if (L.kind === 'barbed') { g.fillStyle = c2; for (let i = 0; i < 9; i++) { const x = 22 + (i % 3) * 38, y = 30 + Math.floor(i / 3) * 42; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 4); g.lineTo(x, y + 9); g.fill(); } }
    if (L.kind === 'plate') { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(30, 16, 22, 120); g.fillStyle = c2; g.fillRect(56, 28, 16, 88); g.fillRect(34, 54, 60, 16); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(18, 92); g.lineTo(110, 92); g.moveTo(20, 118); g.lineTo(108, 118); g.stroke(); }
    g.restore();
    coat(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke();
  } else if (it.slot === 'shoulders') {
    c = canvas(96, 96); g = c.getContext('2d');
    g.lineWidth = 5; g.strokeStyle = ink;
    if (L.kind === 'banner') { g.fillStyle = c2; g.fillRect(56, 0, 26, 52); g.fillStyle = '#e8e0cc'; g.fillRect(66, 8, 6, 30); g.fillRect(60, 16, 18, 6); g.strokeRect(56, 0, 26, 52); }
    const dome = () => { g.beginPath(); g.moveTo(8, 70); g.quadraticCurveTo(10, 14, 48, 14); g.quadraticCurveTo(86, 14, 88, 70); g.quadraticCurveTo(48, 58, 8, 70); g.closePath(); };
    dome(); g.fillStyle = c1; g.fill(); g.stroke();
    if (L.kind === 'plates' || L.kind === 'banner') { g.strokeStyle = c2; g.lineWidth = 4; g.beginPath(); g.moveTo(14, 50); g.quadraticCurveTo(48, 36, 82, 50); g.stroke(); }
    if (L.kind === 'padded') { g.strokeStyle = c2; g.lineWidth = 3; for (const x of [30, 48, 66]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 64); g.stroke(); } }
    if (L.kind === 'spiked') { g.fillStyle = c2; g.strokeStyle = ink; g.lineWidth = 3; for (const [x, y] of [[26, 22], [48, 12], [70, 22]]) { g.beginPath(); g.moveTo(x - 7, y + 8); g.lineTo(x, y - 14); g.lineTo(x + 7, y + 8); g.closePath(); g.fill(); g.stroke(); } }
  } else if (it.slot === 'feet') {
    c = canvas(96, 80); g = c.getContext('2d');
    g.lineWidth = 5; g.strokeStyle = ink; g.lineJoin = 'round';
    const tall = L.kind === 'tall' ? 4 : L.kind === 'sandals' ? 30 : 22;
    if (L.kind === 'sandals') { g.strokeStyle = c1; g.lineWidth = 6; for (const y of [18, 34, 50]) { g.beginPath(); g.moveTo(30, y); g.lineTo(62, y + 6); g.stroke(); } g.strokeStyle = ink; g.lineWidth = 5; g.fillStyle = c2; g.fillRect(20, 64, 70, 10); g.strokeRect(20, 64, 70, 10); }
    else {
      g.beginPath(); g.moveTo(26, tall); g.lineTo(62, tall); g.lineTo(64, 46); g.quadraticCurveTo(92, 52, 92, 70); g.lineTo(20, 72); g.closePath();
      g.fillStyle = c1; g.fill(); g.stroke();
      g.fillStyle = c2; g.fillRect(20, 64, 72, 8);
      if (L.kind === 'sabatons') { g.strokeStyle = c2; g.lineWidth = 3; for (const y of [30, 42, 54]) { g.beginPath(); g.moveTo(26, y); g.lineTo(70, y + 4); g.stroke(); } }
      if (L.kind === 'tall') { g.fillStyle = c2; g.fillRect(24, 8, 40, 6); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (cache[id] = t);
}

// a flat piece in a joint's space (the puppet's planes are turned to face the camera the same way)
function piece(tex, w, h, x, y, depth, mats) {
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, -h / 2, 0); // top edge on the anchor point
  geo.rotateY(-Math.PI / 2);
  const m = spriteMat(tex, 0xe2d9cf);
  m.alphaTest = 0.4; m.polygonOffset = true; m.polygonOffsetFactor = -2 - depth; m.polygonOffsetUnits = -4 - depth * 2; // drawn over the part it sits on
  mats.push(m);
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(0, y, x);
  mesh.renderOrder = 2 + depth;
  return mesh;
}

// Repaint one of the puppet's own planes as armour: keeps its outline and shading, keeps red cloth (capes, sashes),
// and lays the piece's colour and a pattern over the rest. kind: 0 plain, 1 quilt, 2 chain, 3 plate, 4 barbed, 5 splint
const KIND = { quilt: 1, chain: 2, plate: 3, barbed: 4, splint: 5, cloth: 0 };
function recolor(mesh, look, mats) {
  const base = mesh.material;
  const m = base.clone();
  m.userData = base.userData; // shares the flash uniforms
  const c1 = new THREE.Color(look.c || '#888'), c2 = new THREE.Color(look.c2 || '#444'), kind = KIND[look.kind] ?? 0;
  m.onBeforeCompile = (sh) => {
    base.onBeforeCompile(sh);
    sh.uniforms.uA = { value: c1 }; sh.uniforms.uB = { value: c2 }; sh.uniforms.uK = { value: kind };
    sh.fragmentShader = 'uniform vec3 uA;\nuniform vec3 uB;\nuniform float uK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 src = diffuseColor.rgb;
        float lum = dot(src, vec3(0.3, 0.59, 0.11));
        bool red = src.r > src.g * 1.6 && src.r > src.b * 1.6 && src.r > 0.12; // capes and sashes stay red
        bool line = lum < 0.025; // ink outlines stay
        vec3 col = uA * (0.5 + lum * 1.4);
        vec2 q = vMapUv * vec2(110.0, 110.0);
        if (uK == 1.0) { float g = step(0.86, fract(q.y * 0.5)) + step(0.86, fract(q.x * 0.5)); col = mix(col, uB * (0.4 + lum), clamp(g, 0.0, 1.0) * 0.8); }
        if (uK == 2.0 || uK == 4.0) { vec2 f = fract(q * 1.4 + vec2(0.5 * step(0.5, fract(q.y * 0.7)), 0.0)) - 0.5; float r = abs(length(f) - 0.32); col = mix(col, uB * (0.3 + lum), smoothstep(0.12, 0.0, r) * 0.75); }
        if (uK == 4.0) { float b = step(0.93, fract(q.x * 0.25 + q.y * 0.25)); col = mix(col, vec3(0.55, 0.1, 0.1), b); }
        if (uK == 3.0) { col = uA * (0.62 + lum * 1.1); float band = step(0.9, fract(q.y * 0.22)); col = mix(col, uB * 0.6, band * 0.7); }
        if (uK == 5.0) { float bar = step(0.55, fract(q.x * 0.35)); col = mix(col, uB * (0.5 + lum), (1.0 - bar) * 0.65); }
        if (!red && !line) diffuseColor.rgb = col;
      }`);
  };
  m.customProgramCacheKey = () => 'puppetArmour';
  m.color.setHex(0xe2d9cf);
  mats.push(m);
  mesh.material = m;
}

// put a host's bought armour on its cut-out puppet; does nothing for painted (frame) bodies
export function dressPuppetGear(body, host) {
  if (!body.sprite || body.frames) return;
  const gear = host.gear || {}, d = body.dims, bulk = body.o?.bulk ?? 1;
  const g = (slot) => gear[slot] && GEAR[gear[slot]] ? gear[slot] : null;
  const chest = g('chest'), sh = g('shoulders'), legs = g('legs'), feet = g('feet');
  const own = (joint) => joint.children.filter(m => m.isMesh && m.material?.map && !m.material.polygonOffset);
  if (chest) { for (const m of own(body.torso)) recolor(m, GEAR[chest].look || {}, body.mats); }
  if (chest && GEAR[chest].look?.kind !== 'quilt') for (const arm of [body.armL, body.armR]) for (const m of own(arm)) recolor(m, { ...GEAR[chest].look, kind: 'chain' }, body.mats); // mail and plate run down the arms
  if (sh) for (const arm of [body.armL, body.armR]) arm.add(piece(pieceTex(sh), 0.32 * bulk, 0.3, 0, 0.2, 2, body.mats));
  if (feet) for (const leg of [body.legL, body.legR]) leg.add(piece(pieceTex(feet), 0.42, 0.35, 0.03, 0.16 - d.legLen + 0.12, 1, body.mats));
  if (legs) for (const leg of [body.legL, body.legR]) for (const m of own(leg)) recolor(m, GEAR[legs].look || {}, body.mats);
}
