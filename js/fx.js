// HOSTBOUND — gore and spell effects: blood, ground splats, gibs, organs, rings, lines, spikes.
import * as THREE from 'three';
import { R, toon, inked, worldToScreen, addShake } from './render.js';
import { TUNE } from './data.js';

const MAX_BLOOD = 2400, MAX_DECALS = 900, MAX_GIBS = 160;
export const FX = {
  blood: null, bloodData: null, bloodCount: 0, bloodNext: 0,
  decals: null, decalNext: 0,
  gibs: [], rings: [], lines: [], spikes: [], texts: [], timed: [],
  bloodColor: new THREE.Color(0x7a0f12),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();

export function initFX() {
  const bg = new THREE.IcosahedronGeometry(0.07, 0);
  const bm = new THREE.MeshBasicMaterial({ color: 0x8e1b1b, fog: true });
  FX.blood = new THREE.InstancedMesh(bg, bm, MAX_BLOOD);
  FX.blood.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  FX.blood.frustumCulled = false;
  FX.bloodData = new Float32Array(MAX_BLOOD * 8); // x y z vx vy vz life size
  for (let i = 0; i < MAX_BLOOD; i++) { FX.bloodData[i * 8 + 6] = 0; hide(FX.blood, i); }
  R.fx.add(FX.blood);

  const dg = new THREE.CircleGeometry(0.5, 10);
  dg.rotateX(-Math.PI / 2);
  const dm = new THREE.MeshBasicMaterial({ color: 0x5a0d10, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, opacity: 0.92 });
  FX.decals = new THREE.InstancedMesh(dg, dm, MAX_DECALS);
  FX.decals.frustumCulled = false;
  for (let i = 0; i < MAX_DECALS; i++) hide(FX.decals, i);
  R.fx.add(FX.decals);
}
function hide(im, i) { _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); }

export function clearFX() {
  for (let i = 0; i < MAX_BLOOD; i++) { FX.bloodData[i * 8 + 6] = 0; hide(FX.blood, i); }
  for (let i = 0; i < MAX_DECALS; i++) hide(FX.decals, i);
  FX.blood.instanceMatrix.needsUpdate = true; FX.decals.instanceMatrix.needsUpdate = true;
  for (const g of FX.gibs) g.obj.parent?.remove(g.obj);
  FX.gibs.length = 0;
  for (const arr of [FX.rings, FX.lines, FX.spikes, FX.timed]) { for (const r of arr) r.obj?.parent?.remove(r.obj); arr.length = 0; }
  for (const t of FX.texts) t.el.remove();
  FX.texts.length = 0;
}

// ---------- Blood ----------
export function blood(pos, n, dir = null, speed = 6, spread = 1) {
  n = Math.round(n * TUNE.gore);
  const d = FX.bloodData;
  for (let k = 0; k < n; k++) {
    const i = FX.bloodNext; FX.bloodNext = (FX.bloodNext + 1) % MAX_BLOOD;
    const o = i * 8;
    d[o] = pos.x + (Math.random() - 0.5) * 0.2; d[o + 1] = pos.y + (Math.random() - 0.5) * 0.2; d[o + 2] = pos.z + (Math.random() - 0.5) * 0.2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    let vx = (Math.random() - 0.5) * 2 * spread, vy = Math.random() * 1.2 + 0.2, vz = (Math.random() - 0.5) * spread;
    if (dir) { vx += dir.x * 1.6; vy += dir.y * 1.6; vz += (dir.z || 0); }
    const len = Math.hypot(vx, vy, vz) || 1;
    d[o + 3] = vx / len * sp; d[o + 4] = vy / len * sp; d[o + 5] = vz / len * sp;
    d[o + 6] = 2.5;
    d[o + 7] = 0.6 + Math.random() * 1.4;
  }
}
export function decal(x, z, size = 1) {
  if (TUNE.gore <= 0) return;
  const i = FX.decalNext; FX.decalNext = (FX.decalNext + 1) % MAX_DECALS;
  _e.set(0, Math.random() * 6.28, 0); _q.setFromEuler(_e);
  const sx = size * (0.6 + Math.random() * 0.8);
  _s.set(sx * (1 + Math.random() * 0.6), 1, sx);
  _p.set(x, 0.045 + Math.random() * 0.01, Math.max(-2.5, Math.min(2.5, z)));
  _m.compose(_p, _q, _s);
  FX.decals.setMatrixAt(i, _m);
  FX.decals.instanceMatrix.needsUpdate = true;
}

function updateBlood(dt) {
  const d = FX.bloodData;
  for (let i = 0; i < MAX_BLOOD; i++) {
    const o = i * 8;
    if (d[o + 6] <= 0) continue;
    d[o + 6] -= dt;
    d[o + 4] -= 22 * dt;
    d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
    if (d[o + 1] < 0.04) {
      if (Math.random() < 0.35) decal(d[o], d[o + 2], 0.12 + d[o + 7] * 0.12);
      d[o + 6] = 0;
    }
    if (d[o + 6] <= 0) { hide(FX.blood, i); continue; }
    const s = d[o + 7];
    _p.set(d[o], d[o + 1], d[o + 2]);
    // stretch along velocity for a liquid streak look
    const vl = Math.hypot(d[o + 3], d[o + 4]);
    _e.set(0, 0, Math.atan2(d[o + 4], d[o + 3]));
    _q.setFromEuler(_e);
    _s.set(s * (1 + Math.min(2.5, vl * 0.12)), s, s);
    _m.compose(_p, _q, _s);
    FX.blood.setMatrixAt(i, _m);
  }
  FX.blood.instanceMatrix.needsUpdate = true;
}

// ---------- Gibs (detached parts and organs) ----------
export function addGib(obj, vel, ang, radius = 0.2, bleed = 1.2) {
  if (obj.parent !== R.fx) R.fx.attach(obj);
  FX.gibs.push({ obj, vel: vel.clone(), ang: ang.clone(), radius, bleed, life: 0, rest: 0, bounced: 0 });
  while (FX.gibs.length > MAX_GIBS) {
    const g = FX.gibs.shift();
    g.obj.parent?.remove(g.obj);
  }
}

const ORG = {};
function organAssets() {
  if (ORG.geos) return ORG;
  ORG.geos = [
    new THREE.CapsuleGeometry(0.07, 0.35, 3, 6),
    new THREE.IcosahedronGeometry(0.12, 0),
    new THREE.CapsuleGeometry(0.06, 0.22, 3, 6),
    new THREE.SphereGeometry(0.1, 6, 5),
  ];
  ORG.mats = [toon(0xb5566a, { rimStr: 0.3 }), toon(0x6e1018, { rimStr: 0.3 }), toon(0xc98a8a, { rimStr: 0.3 }), toon(0x4a0d12, { rimStr: 0.2 })];
  return ORG;
}
export function organs(pos, n, dir = null, speed = 8) {
  n = Math.round(n * Math.min(2, TUNE.gore));
  const A = organAssets();
  for (let i = 0; i < n; i++) {
    const k = Math.floor(Math.random() * A.geos.length);
    const m = inked(A.geos[k], A.mats[k], true, 0.02);
    m.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    R.fx.add(m);
    const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5 + 0.4, (Math.random() - 0.5) * 1.2);
    if (dir) v.add(new THREE.Vector3(dir.x, dir.y, 0).multiplyScalar(1.4));
    v.normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.7));
    addGib(m, v, new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7), 0.1, 0.6);
  }
}
// Guts: a few long sausage pieces flung out together.
export function guts(pos, dir = null, speed = 7) {
  organs(pos, 3, dir, speed);
  blood(pos, 30, dir, speed + 2, 1.2);
}

function updateGibs(dt) {
  for (let i = FX.gibs.length - 1; i >= 0; i--) {
    const g = FX.gibs[i];
    g.life += dt;
    const o = g.obj;
    if (g.rest < 1) {
      g.vel.y -= 24 * dt;
      o.position.addScaledVector(g.vel, dt);
      o.rotation.x += g.ang.x * dt; o.rotation.y += g.ang.y * dt; o.rotation.z += g.ang.z * dt;
      if (o.position.z > 3) { o.position.z = 3; g.vel.z *= -0.4; }
      if (o.position.z < -4) { o.position.z = -4; g.vel.z *= -0.4; }
      if (Math.abs(o.position.x) > 18.5) { o.position.x = Math.sign(o.position.x) * 18.5; g.vel.x *= -0.35; if (Math.abs(g.vel.x) > 3) decal(o.position.x * 0.98, o.position.z, 0.5); }
      if (o.position.y < g.radius) {
        const impact = -g.vel.y;
        o.position.y = g.radius;
        g.vel.y = impact > 2 ? impact * 0.3 : 0;
        g.vel.x *= 0.55; g.vel.z *= 0.55;
        g.ang.multiplyScalar(0.55);
        if (impact > 3 && g.bounced < 3) { decal(o.position.x, o.position.z, 0.35 + g.radius * 1.5); g.bounced++; }
        if (impact < 2 && Math.hypot(g.vel.x, g.vel.z) < 0.4) g.rest += dt * 3;
      }
      // bleeding trail while flying
      if (g.bleed > 0 && g.life < g.bleed && Math.random() < 0.5 * TUNE.gore) {
        blood(o.position, 1, g.vel.clone().multiplyScalar(-0.05), 1.5, 0.4);
      }
    }
    if (g.life > 22) {
      o.position.y -= dt * 0.25; // sink into the ground
      if (g.life > 26) { o.parent?.remove(o); FX.gibs.splice(i, 1); }
    }
  }
}

// ---------- Rings, lines, spikes ----------
const ringGeo = new THREE.RingGeometry(0.85, 1, 48);
export function ring(pos, color = 0x7fbf8a, maxR = 5, dur = 0.5, flat = true) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  if (flat) m.rotation.x = -Math.PI / 2;
  m.position.copy(pos);
  if (flat) m.position.y = Math.max(0.08, pos.y);
  R.fx.add(m);
  FX.rings.push({ obj: m, t: 0, dur, maxR });
}
export function line(a, b, color = 0xd8ffe0, width = 0.18, dur = 0.35) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, width), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.position.z = 1.2;
  m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  R.fx.add(m);
  FX.lines.push({ obj: m, t: 0, dur, width });
  // glow core
  return m;
}
let spikeGeo = null, spikeMat = null;
export function spikes(pos, n = 5, radius = 1.6, life = 1.2) {
  if (!spikeGeo) { spikeGeo = new THREE.ConeGeometry(0.16, 1.6, 5); spikeGeo.translate(0, 0.8, 0); spikeMat = toon(0xc9c2b0, { rimStr: 0.5 }); }
  for (let i = 0; i < n; i++) {
    const s = inked(spikeGeo, spikeMat, true, 0.025);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const r = Math.random() * radius;
    s.position.set(pos.x + Math.cos(a) * r, 0, Math.max(-2.4, Math.min(2.4, pos.z + Math.sin(a) * r * 0.6)));
    s.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 6, (Math.random() - 0.5) * 0.6);
    s.scale.set(1, 0.01, 1);
    const h = 0.7 + Math.random() * 0.9;
    R.fx.add(s);
    FX.spikes.push({ obj: s, t: 0, life, h });
  }
}

// Generic timed object (vortex visuals etc.) with an update callback.
export function timed(obj, dur, update) {
  if (obj) R.fx.add(obj);
  const e = { obj, t: 0, dur, update };
  FX.timed.push(e);
  return e;
}

// ---------- Floating text ----------
export function floatText(pos, text, cls = '') {
  const el = document.createElement('div');
  el.className = 'ftext ' + cls;
  el.textContent = text;
  document.getElementById('ftexts').appendChild(el);
  FX.texts.push({ el, pos: pos.clone(), t: 0, dur: cls.includes('big') ? 1.6 : 1.0 });
}

const _sc = { x: 0, y: 0 };
export function updateFX(dt) {
  updateBlood(dt);
  updateGibs(dt);
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const r = FX.rings[i]; r.t += dt;
    const k = r.t / r.dur;
    r.obj.scale.setScalar(0.1 + k * r.maxR);
    r.obj.material.opacity = 0.9 * (1 - k);
    if (k >= 1) { r.obj.parent?.remove(r.obj); r.obj.material.dispose(); FX.rings.splice(i, 1); }
  }
  for (let i = FX.lines.length - 1; i >= 0; i--) {
    const l = FX.lines[i]; l.t += dt;
    const k = l.t / l.dur;
    l.obj.material.opacity = 1 - k;
    l.obj.scale.y = 1 - k * 0.8;
    if (k >= 1) { l.obj.parent?.remove(l.obj); l.obj.geometry.dispose(); l.obj.material.dispose(); FX.lines.splice(i, 1); }
  }
  for (let i = FX.spikes.length - 1; i >= 0; i--) {
    const s = FX.spikes[i]; s.t += dt;
    const grow = Math.min(1, s.t / 0.08);
    const sink = s.t > s.life ? (s.t - s.life) / 0.4 : 0;
    s.obj.scale.y = Math.max(0.01, s.h * grow * (1 - sink));
    if (sink >= 1) { s.obj.parent?.remove(s.obj); FX.spikes.splice(i, 1); }
  }
  for (let i = FX.timed.length - 1; i >= 0; i--) {
    const e = FX.timed[i]; e.t += dt;
    if (e.update) e.update(e, dt);
    if (e.t >= e.dur || e.done) { e.obj?.parent?.remove(e.obj); FX.timed.splice(i, 1); }
  }
  for (let i = FX.texts.length - 1; i >= 0; i--) {
    const t = FX.texts[i]; t.t += dt;
    const k = t.t / t.dur;
    _p.copy(t.pos); _p.y += k * 1.2;
    worldToScreen(_p, _sc);
    t.el.style.transform = `translate(${_sc.x}px, ${_sc.y}px) translate(-50%, -50%) scale(${1 + (1 - Math.min(1, t.t * 8)) * 0.6})`;
    t.el.style.opacity = String(1 - Math.max(0, (k - 0.6) / 0.4));
    if (k >= 1) { t.el.remove(); FX.texts.splice(i, 1); }
  }
}

export function activeSpikesNear(x, z, r) {
  for (const s of FX.spikes) {
    if (s.t < s.life && s.obj.scale.y > 0.3 && Math.abs(s.obj.position.x - x) < r) return s;
  }
  return null;
}

export { addShake };
