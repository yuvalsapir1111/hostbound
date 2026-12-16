// PARAXITICAL 2.5D prototype — sculpt-by-code: signed distance fields turned into smooth meshes.
// A part is a list of primitives (spheres, round cones, boxes, tori...) blended with smooth unions,
// carved with subtractions, painted per primitive (a colour or a function of position) and tagged
// with a surface pattern (mail, quilt, wood...) that the shader draws. Surface Nets turns it into a mesh.
import * as THREE from 'three';

// ---------- noise ----------
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
export function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
export function fbm(x, y, z) { return vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.1; }

// ---------- primitives (each returns {d, bounds}) ----------
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const PAT = { none: 0, mail: 1, quilt: 2, wood: 3, metal: 4, skin: 5, cloth: 6, stone: 7, rope: 8 };

function prim(o) {
  // o: {t, ...params, c: colour|fn, pat, k (blend radius), sub, rough:[amp,freq], rot:[x,y,z], at:[x,y,z]}
  const p = Object.assign({ k: 0.02, pat: 'none', rough: null }, o);
  p.patId = PAT[p.pat] ?? 0;
  if (p.rot) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot));
    p.inv = m.clone().invert().elements;
  }
  return p;
}
function local(p, x, y, z) {
  const a = p.at || [0, 0, 0];
  let X = x - a[0], Y = y - a[1], Z = z - a[2];
  if (p.inv) { const e = p.inv; const nx = e[0] * X + e[4] * Y + e[8] * Z, ny = e[1] * X + e[5] * Y + e[9] * Z, nz = e[2] * X + e[6] * Y + e[10] * Z; X = nx; Y = ny; Z = nz; }
  return [X, Y, Z];
}
// distance of one primitive
function dist(p, x, y, z) {
  let d;
  switch (p.t) {
    case 'sph': { const [X, Y, Z] = local(p, x, y, z); d = len(X, Y, Z) - p.r; break; }
    case 'ell': { // ellipsoid (approximate, iq)
      const [X, Y, Z] = local(p, x, y, z); const r = p.r;
      const k0 = len(X / r[0], Y / r[1], Z / r[2]), k1 = len(X / (r[0] * r[0]), Y / (r[1] * r[1]), Z / (r[2] * r[2]));
      d = k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(...r); break;
    }
    case 'cap': { // round cone between points a and b, radii r1 -> r2 (iq sdRoundCone)
      const a = p.a, b = p.b, r1 = p.r1, r2 = p.r2 ?? p.r1;
      const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
      const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
      const pax = x - a[0], pay = y - a[1], paz = z - a[2];
      const yv = pax * bax + pay * bay + paz * baz, zv = yv - l2;
      const cx = pax * l2 - bax * yv, cy = pay * l2 - bay * yv, cz = paz * l2 - baz * yv;
      const x2 = cx * cx + cy * cy + cz * cz, y2 = yv * yv * l2, z2 = zv * zv * l2;
      const kk = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zv) * a2 * z2 > kk) d = Math.sqrt(x2 + z2) * il2 - r2;
      else if (Math.sign(yv) * a2 * y2 < kk) d = Math.sqrt(x2 + y2) * il2 - r1;
      else d = (Math.sqrt(x2 * a2 * il2) + yv * rr) * il2 - r1;
      break;
    }
    case 'box': { // rounded box, half sizes h, rounding r
      const [X, Y, Z] = local(p, x, y, z); const h = p.h, r = p.r || 0;
      const qx = Math.abs(X) - h[0] + r, qy = Math.abs(Y) - h[1] + r, qz = Math.abs(Z) - h[2] + r;
      d = len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; break;
    }
    case 'cyl': { // capped cylinder along local y, half height h, radius r, rounding e
      const [X, Y, Z] = local(p, x, y, z); const e = p.e || 0;
      const dx = Math.sqrt(X * X + Z * Z) - p.r + e, dy = Math.abs(Y) - p.h + e;
      d = Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - e; break;
    }
    case 'tor': { // torus in local xz plane
      const [X, Y, Z] = local(p, x, y, z);
      const q = Math.sqrt(X * X + Z * Z) - p.R; d = Math.sqrt(q * q + Y * Y) - p.r; break;
    }
    case 'barrel': { // a cylinder whose radius bulges in the middle, along local y
      const [X, Y, Z] = local(p, x, y, z);
      const t = Math.max(-1, Math.min(1, Y / p.h));
      const rad = p.r + p.bulge * (1 - t * t);
      const dx = Math.sqrt(X * X + Z * Z) - rad, dy = Math.abs(Y) - p.h;
      d = Math.min(Math.max(dx * 0.9, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - (p.e || 0); break;
    }
    case 'fn': d = p.f(x, y, z); break;
    case 'off': d = dist(p.src, x, y, z) - p.puff; break;
  }
  // clips: keep only the part above / below a (noisy) line, in part space
  if (p.above != null) d = Math.max(d, p.above - y);
  if (p.below != null) d = Math.max(d, y - p.below);
  if (p.ahead != null) d = Math.max(d, p.ahead - x);
  if (p.ragged) { const [y0, amp, f] = p.ragged; d = Math.max(d, y0 + amp * vnoise(x * f + 3.1, 0.5, z * f + 1.3) - y); }
  if (p.rough) { const [amp, fr] = p.rough; d += amp * fbm(x * fr + 7.1, y * fr + 3.3, z * fr + 1.7); }
  return d;
}
function primBounds(p) {
  const pad = (p.rough ? p.rough[0] : 0) + 0.02;
  let c, e;
  switch (p.t) {
    case 'sph': c = p.at; e = [p.r, p.r, p.r]; break;
    case 'ell': c = p.at; { const m = Math.max(...p.r); e = [m, m, m]; } break;
    case 'cap': { const r = Math.max(p.r1, p.r2 ?? p.r1); const mn = [0, 1, 2].map(i => Math.min(p.a[i], p.b[i]) - r), mx = [0, 1, 2].map(i => Math.max(p.a[i], p.b[i]) + r); return [mn.map(v => v - pad), mx.map(v => v + pad)]; }
    case 'box': c = p.at; { const m = len(...p.h); e = [m, m, m]; } break;
    case 'cyl': c = p.at; { const m = Math.hypot(p.r, p.h); e = [m, m, m]; } break;
    case 'tor': c = p.at; { const m = p.R + p.r; e = [m, m, m]; } break;
    case 'barrel': c = p.at; { const m = Math.hypot(p.r + p.bulge, p.h); e = [m, m, m]; } break;
    case 'fn': return p.bounds;
    case 'off': { const [a, b] = primBounds(p.src); return [a.map(v => v - p.puff), b.map(v => v + p.puff)]; }
  }
  c = c || [0, 0, 0];
  return [c.map((v, i) => v - e[i] - pad), c.map((v, i) => v + e[i] + pad)];
}

// ---------- a sculpted part ----------
const _col = new THREE.Color();
export class Sculpt {
  constructor() { this.prims = []; }
  add(o) { this.prims.push(prim(o)); return this; }
  sub(o) { this.prims.push(prim(Object.assign({ sub: true, k: 0.01 }, o))); return this; }
  // cover: wrap every body shape added so far in a layer (cloth, mail, plate) `puff` thick, optionally clipped
  cover(o) {
    const base = this.prims.filter(p => !p.sub && !p.paintOnly && p.t !== 'off');
    for (const src of base) this.prims.push(prim(Object.assign({ t: 'off', src, puff: 0.015, k: src.k }, o)));
    return this;
  }
  // paint: recolour where a primitive is (no shape change)
  paint(o) { this.prims.push(prim(Object.assign({ paintOnly: true }, o))); return this; }
  // evaluate distance, and optionally colour and pattern
  eval(x, y, z, want) {
    let d = 1e9, col = null, pat = 0, best = 1e9;
    for (const p of this.prims) {
      if (p.paintOnly) continue;
      const di = dist(p, x, y, z);
      if (p.sub) {
        const k = p.k; const h = Math.max(0, Math.min(1, 0.5 - 0.5 * (d + di) / k));
        const nd = d * (1 - h) + (-di) * h + k * h * (1 - h);
        if (want && -di > d - k * 0.5 && p.c != null) { col = p.c; pat = p.patId; }
        d = nd;
      } else {
        const k = p.k; const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (di - d) / k));
        if (want) {
          // colour follows the nearer surface; blended only inside the smooth-union seam when the prim asks (blend:true)
          if (di < best) { best = di; col = p.c; pat = p.patId; }
        }
        d = di * (1 - h) + d * h - k * h * (1 - h);
      }
    }
    if (want) {
      // layering: the last-added shape that reaches the surface wins the paint, so clothes cover skin
      const eps = this.layerEps ?? 0.006;
      for (const p of this.prims) {
        if (p.paintOnly) continue;
        const di = dist(p, x, y, z);
        if (p.sub) { if (p.c != null && -di >= d - eps) { col = p.c; pat = p.patId; } }
        else if (di <= d + eps) { col = p.c; pat = p.patId; }
      }
      for (const p of this.prims) if (p.paintOnly && dist(p, x, y, z) < 0) { col = p.c; pat = p.patId; }
      if (typeof col === 'function') col = col(x, y, z);
      return { d, col: col ?? 0xff00ff, pat };
    }
    return d;
  }
  bounds() {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of this.prims) { if (p.sub || p.paintOnly) continue; const [a, b] = primBounds(p); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], a[i]); mx[i] = Math.max(mx[i], b[i]); } }
    return [mn, mx];
  }
  // Surface Nets mesh. res = voxel size in metres.
  mesh(res = 0.012) {
    const [mn, mx] = this.bounds();
    const nx = Math.ceil((mx[0] - mn[0]) / res) + 2, ny = Math.ceil((mx[1] - mn[1]) / res) + 2, nz = Math.ceil((mx[2] - mn[2]) / res) + 2;
    const ox = mn[0] - res, oy = mn[1] - res, oz = mn[2] - res;
    const F = new Float32Array(nx * ny * nz);
    const I = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[I(i, j, k)] = this.eval(ox + i * res, oy + j * res, oz + k * res, false);
    const vid = new Int32Array(nx * ny * nz).fill(-1);
    const pos = [], col = [], pat = [], nor = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const v = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) { v[c] = F[I(i + CO[c][0], j + CO[c][1], k + CO[c][2])]; if (v[c] < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        sx += CO[a][0] + (CO[b][0] - CO[a][0]) * t; sy += CO[a][1] + (CO[b][1] - CO[a][1]) * t; sz += CO[a][2] + (CO[b][2] - CO[a][2]) * t; n++;
      }
      vid[I(i, j, k)] = pos.length / 3;
      pos.push(ox + (i + sx / n) * res, oy + (j + sy / n) * res, oz + (k + sz / n) * res);
    }
    // relax the vertices onto the true surface (one Newton step) and take normal, colour, pattern
    const e = res * 0.25;
    for (let q = 0; q < pos.length; q += 3) {
      let x = pos[q], y = pos[q + 1], z = pos[q + 2];
      const gx = this.eval(x + e, y, z) - this.eval(x - e, y, z), gy = this.eval(x, y + e, z) - this.eval(x, y - e, z), gz = this.eval(x, y, z + e) - this.eval(x, y, z - e);
      const gl = Math.hypot(gx, gy, gz) || 1;
      const d0 = this.eval(x, y, z);
      x -= gx / gl * d0; y -= gy / gl * d0; z -= gz / gl * d0;
      pos[q] = x; pos[q + 1] = y; pos[q + 2] = z;
      nor.push(gx / gl, gy / gl, gz / gl);
      const r = this.eval(x - gx / gl * res * 0.3, y - gy / gl * res * 0.3, z - gz / gl * res * 0.3, true);
      _col.set(r.col); col.push(_col.r, _col.g, _col.b); pat.push(r.pat);
    }
    const idx = [];
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = F[I(i, j, k)] < 0;
      // edge along x from (i,j,k): quad of cells sharing it
      if (a !== (F[I(i + 1, j, k)] < 0)) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], a);
      if (a !== (F[I(i, j + 1, k)] < 0)) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], a);
      if (a !== (F[I(i, j, k + 1)] < 0)) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], a);
    }
    function quad(a, b, c, d, flip) {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aPat', new THREE.Float32BufferAttribute(pat, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
}
