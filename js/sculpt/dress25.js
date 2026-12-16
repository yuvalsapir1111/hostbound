// HOSTBOUND 2.5D — dress a game Body (js/actors.js) in sculpted parts.
// The Body keeps its joints (hips, legL/legR, torso, head, armL/armR) and its animation, sever, explode and
// flash code; this hides the old block meshes and hangs a sculpted part on every joint instead.
// Sculpts face +x with +z toward the camera; the Body faces +z, so every part sits in a holder turned -90°
// about y, and joint positions map sculpt (x, y, z) -> body (-z, y, x). The sculpt's near side (+z) is the
// Body's left (armL, legL), its far side the right (armR, the weapon arm).
// Behind ?look=25d while it is being built (docs/25d-remake-plan.md).
import * as THREE from 'three';
import { defOf, anatomy, sculptWeapon, stumpCap, glowSprite } from './models.js';
import { partMesh, sculptMat } from './look.js';
import { unpack } from './pack.js';

import { LOOK25 } from './flag.js';
export { LOOK25 };

// game body kind -> sculpted cast member
export const KIND = { host: 'host', grunt: 'grunt', knight: 'knight', ghoul: 'ghoul', brute: 'brute', bellAbbot: 'bellAbbot' };
// game weapon type -> sculpted weapon
const WEAPON = { sword: 'sword', axe: 'axe', maul: 'maul', flail: 'flail', spear: 'spear', staff: 'staff', longsword: 'longsword', censer: 'censer' };
export const WEAPON_KINDS = ['sword', 'longsword', 'axe', 'maul', 'flail', 'spear', 'staff', 'censer', 'shield'];
// the game's bodies stand about 2.1 tall; the sculpts about 1.8
const FIT = 1.15;
const RES = 0.011; // mesh resolution (metres per cell); the head and weapons are finer

export const has25 = (kind) => LOOK25 && !!KIND[kind];

// ---- sculpting (slow: seconds per body). tools/art3d/bake.mjs runs these and writes assets/models/*.bin ----
export function sculptParts(kind) {
  const d = defOf(KIND[kind]);
  const sp = d.spec, S = anatomy(sp);
  d.dress?.(S, sp);
  const geo = {};
  for (const k of Object.keys(S)) geo[k] = S[k].mesh(k === 'head' ? Math.min(RES, 0.008) : RES);
  return { sp, geo, opts: d.opts };
}
export const sculptWeaponGeo = (kind) => sculptWeapon(kind).mesh(kind === 'spear' || kind === 'staff' ? 0.01 : 0.008);

// ---- baked models: loaded once in the background when the 2.5D look is on; sculpting live is the fallback ----
const CACHE = new Map(), WCACHE = new Map();
export const BAKED = { ready: !LOOK25, promise: null };
export function loadBaked(base = 'assets/models/') {
  if (BAKED.promise) return BAKED.promise;
  BAKED.promise = (async () => {
    try {
      const idx = await (await fetch(base + 'index.json', { cache: 'no-cache' })).json();
      await Promise.all(idx.models.map(async ({ file, kind, weapons }) => {
        const res = await fetch(base + file + '?v=' + idx.v[file]); // gzip inside, unzipped here (servers may not)
        const { meta, parts } = unpack(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        if (weapons) for (const [k, g] of Object.entries(parts)) WCACHE.set(k, g);
        else CACHE.set(kind, { sp: meta.sp, opts: meta.opts, geo: parts });
      }));
    } catch (e) { console.warn('2.5D: no baked models, sculpting live', e); }
    BAKED.ready = true;
  })();
  return BAKED.promise;
}
if (LOOK25) loadBaked();

function partsFor(kind) {
  if (!CACHE.has(kind)) CACHE.set(kind, sculptParts(kind));
  return CACHE.get(kind);
}
function weaponGeo(kind) {
  if (!WCACHE.has(kind)) WCACHE.set(kind, sculptWeaponGeo(kind));
  return WCACHE.get(kind);
}

const B = (x, y, z) => new THREE.Vector3(-z, y, x); // sculpt -> body coordinates
function holder(parent, geo, mat, thick = 0.011) {
  const h = new THREE.Group(); h.rotation.y = -Math.PI / 2; parent.add(h);
  const m = partMesh(geo, { thick, mat }); h.add(m);
  return h;
}

// Dress `body` as `kind`. Returns false when there is no sculpt for it (the caller falls back to the puppet).
export function dress25(body, kind, { weapon, shield, boss } = {}) {
  if (!has25(kind)) return false;
  const { sp, geo, opts } = partsFor(kind);
  const mat = sculptMat(); body.mats.push(mat); // one material per body: hit flashes stay on this body
  // hide the old build; parasites and boss props added later are left to the caller
  const keep = new Set(); body.wormTail?.traverse(o => keep.add(o));
  for (const m of body._baseMeshes || []) if (!keep.has(m)) m.visible = false;
  if (body.cape) body.cape.visible = false;
  if (body.tabard) body.tabard.visible = false;
  body.dressed = true; body.sculpted = true; body.sp25 = sp;

  // a fit group between the scaled container and the hips: the game rescales `inner` freely (elites, bosses)
  const fit = new THREE.Group(); fit.scale.setScalar(FIT * (boss ? 1.05 : (sp.scale ?? 1)));
  body.inner.remove(body.hips); fit.add(body.hips); body.inner.add(fit); body.fit = fit;

  // joints moved to the sculpt's proportions
  body.hips.position.set(0, sp.hipY, 0);
  holder(body.hips, geo.pelvis, mat);
  body.torso.position.copy(B(0, 0.06, 0));
  holder(body.torso, geo.torso, mat);
  body.head.position.copy(B(0.03, 0.55, 0));
  holder(body.head, geo.head, mat, 0.009);
  // arms: shoulder group = the Body's arm, an elbow group under it carries the forearm and the hand
  const arm = (g, side, ua, fa) => {
    g.position.copy(B(-0.01, 0.4, side * sp.sw));
    holder(g, geo[ua], mat);
    const el = new THREE.Group(); el.position.copy(B(0, -sp.ua, 0)); el.rotation.x = -0.35; g.add(el);
    holder(el, geo[fa], mat);
    const hand = new THREE.Group(); hand.position.copy(B(0.012, -sp.fa - 0.055 * sp.hand, 0)); el.add(hand);
    return [el, hand];
  };
  [body.elL, body.handL] = arm(body.armL, 1, 'uaN', 'faN');
  [body.elR, body.handR] = arm(body.armR, -1, 'uaF', 'faF');
  const leg = (g, side, th, sh) => {
    g.position.copy(B(0, -0.03, side * sp.hw));
    holder(g, geo[th], mat);
    const kn = new THREE.Group(); kn.position.copy(B(0, -sp.th, 0)); kn.rotation.x = 0.08; g.add(kn);
    holder(kn, geo[sh], mat);
    return kn;
  };
  body.knL = leg(body.legL, 1, 'thN', 'shN');
  body.knR = leg(body.legR, -1, 'thF', 'shF');

  // eyes: a glow, or a pale eyeball with an iris (hidden for closed helms)
  const old = body.eyes || [];
  body.eyes = [0.042, -0.042].map((z, i) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 10), sp.eyeGlow ? (old[i]?.material || new THREE.MeshBasicMaterial({ color: sp.eyes })) : new THREE.MeshToonMaterial({ color: 0xcfc6ac }));
    if (sp.eyeGlow) e.material = new THREE.MeshBasicMaterial({ color: sp.eyes, fog: true });
    e.position.copy(B(0.106, 0.124, z)); body.head.add(e);
    if (sp.eyeGlow) e.add(glowSprite(sp.eyes, 0.09));
    if (sp.eyes === 0x000000) e.visible = false;
    return e;
  });
  body.eyeGlow25 = !!sp.eyeGlow;

  // weapon in the right hand, a shield on the left forearm
  const wk = WEAPON[weapon] ?? opts.weapon;
  if (wk && wk !== 'none') {
    const w = new THREE.Group(); body.handR.add(w);
    w.rotation.x = -0.35; // tip a little up from the forearm line
    holder(w, weaponGeo(wk), mat, 0.008);
    body.weapon = w; body.weapon25 = wk;
  }
  if (shield ?? opts.offhand === 'shield') {
    const s = new THREE.Group(); body.elL.add(s);
    const h = holder(s, weaponGeo('shield'), mat, 0.009);
    h.children[0].position.set(0.03, -sp.fa * 0.55, 0.085);
    body.shield = s;
  }
  body.dims = { ...body.dims, legLen: sp.hipY * FIT, torsoH: 0.55 };
  return true;
}

// A meat-and-bone cap for a cut: on the body (facing the lost part) or on the part (facing the body).
export function stump25(body, name, onPart) {
  const sp = body.sp25;
  const r = name.startsWith('arm') ? sp.arm[0] : name.startsWith('leg') ? sp.leg[0] : name === 'head' ? sp.neck * 1.3 : sp.belly[0];
  const cap = stumpCap(r * 1.1);
  const up = name === 'head' || name === 'torso'; // these parts leave upward
  cap.rotation.x = (up ? onPart : !onPart) ? Math.PI : 0;
  return cap;
}
