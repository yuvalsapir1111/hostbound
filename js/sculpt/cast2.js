// PARAXITICAL 3D — the rest of the cast: archer, zealot, the four bug-men and the three later bosses.
// Same body plan and conventions as js/sculpt/models.js (faces +x, +z toward the camera, near side = left).
// Parts that move on their own (wings) are extra sculpts listed in opts.attach: name -> [joint part, [x, y, z]];
// js/sculpt/dress25.js hangs them on that part's joint.
import { vnoise } from './sdf.js';
import { CAST, make, PAINT as C, DRESS as D, lerpC } from './models.js';

// ---- bug parts ----
// compound eyes (the glowing eye of the body sits on each), mandibles, feelers
function bugHead(H, chitin, eye, { feelers = true, mandibles = true } = {}) {
  const dark = lerpC(chitin, 0x000000, 0.45);
  for (const z of [0.068, -0.068]) H.add({ t: 'ell', at: [0.072, 0.13, z], r: [0.05, 0.055, 0.04], c: (x, y, zz) => vnoise(x * 160, y * 160, zz * 160) > 0.5 ? lerpC(eye, 0x000000, 0.25) : eye, pat: 'none', k: 0.012 });
  H.add({ t: 'ell', at: [0.0, 0.2, 0], r: [0.1, 0.06, 0.085], c: chitin, pat: 'metal', k: 0.03 }); // a hard brow plate
  if (mandibles) for (const s of [1, -1]) H.add({ t: 'cap', a: [0.11, 0.05, 0.035 * s], b: [0.17, 0.02, 0.006 * s], r1: 0.016, r2: 0.004, c: dark, pat: 'metal', k: 0.008 })
    .add({ t: 'cap', a: [0.17, 0.02, 0.006 * s], b: [0.155, -0.01, -0.012 * s], r1: 0.006, r2: 0.002, c: dark, pat: 'metal', k: 0.003 });
  if (feelers) for (const s of [1, -1]) H.add({ t: 'cap', a: [0.07, 0.22, 0.035 * s], b: [0.0, 0.36, 0.08 * s], r1: 0.009, r2: 0.006, c: dark, pat: 'metal', k: 0.006 })
    .add({ t: 'cap', a: [0.0, 0.36, 0.08 * s], b: [-0.13, 0.44, 0.12 * s], r1: 0.006, r2: 0.003, c: dark, pat: 'metal', k: 0.004 });
}
// chitin bands over a part (a darker seam every so often)
const banded = (a, b, f, w = 0.18) => (x, y) => (((y * f) % 1) + 1) % 1 < w ? b : a;
function plates(S, chitin, f = 18) {
  const dark = lerpC(chitin, 0x000000, 0.35);
  for (const k of ['uaN', 'uaF', 'faN', 'faF', 'thN', 'thF']) S[k].cover({ c: banded(chitin, dark, f), pat: 'metal', puff: 0.008 });
  for (const k of ['shN', 'shF']) S[k].cover({ c: banded(chitin, dark, f), pat: 'metal', puff: 0.006, above: -0.3 });
}
// a thin wing in its own sculpt: the root at the origin, the wing running back (-x)
function wing(len, w, tint, vein) {
  return (W) => W.add({ t: 'fn', bounds: [[-len - 0.02, -w - 0.02, -0.02], [0.03, w + 0.02, 0.02]], pat: 'none', k: 0.003,
    c: (x, y) => Math.abs(y - 0.25 * w * Math.sin(x / len * 3)) < 0.006 || Math.abs((x * 17) % 1) < 0.05 ? vein : tint,
    f: (x, y, z) => { const t = Math.max(0, Math.min(1, -x / len)); const hw = w * Math.sin(Math.PI * Math.pow(t, 0.6)) + 0.004; return Math.max(Math.abs(y) - hw, Math.abs(z) - 0.005, x - 0.01, -len - x) * 0.85; } });
}
// spurs down the back of each shin
function spurs(S, sp, c) {
  for (const k of ['shN', 'shF']) for (let i = 0; i < 3; i++) S[k].add({ t: 'cap', a: [-0.03, -0.08 - i * 0.09, 0], b: [-0.08, -0.06 - i * 0.09, 0], r1: 0.012, r2: 0.002, c, pat: 'metal', k: 0.006 });
}
// a scythe forelimb along the forearm: a curved, toothed blade from the elbow past the hand
function scythe(F, sp, c) {
  let prev = null;
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([0.035 + 0.22 * t * t, -0.04 - (sp.fa + 0.25) * t + 0.08 * t * t * t, 0]); }
  pts.forEach((p, i) => { if (prev) F.add({ t: 'cap', a: prev, b: p, r1: 0.03 - i * 0.002, r2: 0.028 - i * 0.002, c, pat: 'metal', k: 0.008 }); prev = p; });
  for (let i = 3; i < 11; i++) { const p = pts[i]; F.add({ t: 'cap', a: [p[0] - 0.01, p[1], 0], b: [p[0] - 0.05, p[1] - 0.025, 0], r1: 0.008, r2: 0.002, c: lerpC(c, 0xffffff, 0.2), pat: 'none', k: 0.004 }); }
}
// long, hooked fingers instead of a fist
function talons(F, sp, side, c) {
  for (let i = 0; i < 3; i++) { const z = (-0.02 + i * 0.02) * side; F.add({ t: 'cap', a: [0.01, -sp.fa - 0.06, z], b: [0.06, -sp.fa - 0.14, z * 1.3], r1: 0.01, r2: 0.003, c, pat: 'metal', k: 0.01 }); }
}
// a ground-length robe: a cone with deep folds that open toward the hem
function robe(S, c, len = 0.95, wide = 0.22) {
  S.pelvis.add({ t: 'fn', bounds: [[-0.6, -len - 0.03, -0.6], [0.6, 0.12, 0.6]], c, pat: 'cloth', k: 0.05, ragged: [-len + 0.03, 0.08, 9],
    f: (x, y, z) => { const t = Math.max(0, Math.min(1, (0.05 - y) / (len - 0.08))); const a = Math.atan2(z, x); const R = 0.2 + wide * t + (0.012 + 0.035 * t) * Math.sin(a * 9 + t * 1.5); return Math.max((Math.hypot(x - 0.02 * t, z) - R) * 0.8, y - 0.08, -len - y); } });
}
// a hook on a chain, hanging from a belt
function hangingHook(S, x, z, len) {
  for (let i = 0; i < 4; i++) S.pelvis.add({ t: 'tor', at: [x, 0.02 - i * 0.04, z], R: 0.018, r: 0.006, c: C.steelDark, pat: 'metal', k: 0.003, rot: [i % 2 ? Math.PI / 2 : 0, 0, 0] });
  let prev = [x, 0.02 - len, z];
  S.pelvis.add({ t: 'cap', a: [x, -0.12, z], b: prev, r1: 0.008, c: C.steelDark, pat: 'metal', k: 0.004 });
  for (let i = 1; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI * 1.3, p = [x + 0.05 + Math.cos(a) * 0.05, 0.02 - len + Math.sin(a) * -0.05 - 0.0, z]; S.pelvis.add({ t: 'cap', a: prev, b: p, r1: 0.011, r2: 0.009, c: C.steel, pat: 'metal', k: 0.004 }); prev = p; }
}

Object.assign(CAST, {
  // Archer: a hooded bowman in a leather jerkin, a short cloak and a quiver of grey-fletched arrows
  archer() {
    return make({ skin: C.skin, scale: 0.98, chest: [0.145, 0.165, 0.195], face: { nose: 1.15, jaw: 0.95 } }, (S, sp) => {
      const jerk = 0x5a4430, hood = 0x3b3d33;
      D.torsoCoat(S, sp, jerk, 'quilt', 0.022);
      S.torso.paint({ t: 'box', at: [0.0, 0.25, 0], h: [0.3, 0.012, 0.3], c: C.leatherDark, pat: 'rope', rot: [0.6, 0, 0] }); // the quiver strap
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.016, 0x4a4b40, 'cloth'); F.add({ t: 'cap', a: [0, -sp.fa * 0.3, 0], b: [0, -sp.fa + 0.01, 0], r1: sp.arm[2] + 0.014, r2: sp.arm[3] + 0.016, c: C.leather, pat: 'rope', k: 0.01 }); }
      D.skirt(S, sp, 0.02, -0.22, 0.155, 0.19, jerk, 'quilt', 0.03);
      D.belt(S, sp, C.leatherDark);
      D.trousers(S, sp, 0x3e3a30); D.boots(S, sp);
      // the hood and a short cloak over the shoulders, falling down the back
      D.hood(S.head, hood, 0.55);
      S.torso.add({ t: 'ell', at: [-0.03, 0.5, 0], r: [0.16, 0.08, 0.23], c: hood, pat: 'cloth', k: 0.04, rough: [0.008, 16] })
        .add({ t: 'box', at: [-0.17, 0.2, 0], h: [0.03, 0.32, 0.2], r: 0.02, c: hood, pat: 'cloth', k: 0.05, ragged: [-0.1, 0.06, 12], rot: [0, 0, -0.08] });
      // the quiver on the back, arrows standing out of it
      S.torso.add({ t: 'cyl', at: [-0.2, 0.3, 0.06], r: 0.045, h: 0.2, e: 0.01, c: C.leather, pat: 'rope', k: 0.01, rot: [0.25, 0, 0.35] });
      for (let i = 0; i < 5; i++) { const z = 0.03 + (i % 3) * 0.025, x = -0.24 + (i % 2) * 0.02; S.torso.add({ t: 'cap', a: [x, 0.45, z], b: [x - 0.08, 0.64, z + 0.04], r1: 0.006, c: C.wood, pat: 'wood', k: 0.003 }).add({ t: 'box', at: [x - 0.07, 0.6, z + 0.035], h: [0.008, 0.04, 0.016], r: 0.004, c: 0x9a948a, pat: 'none', k: 0.003, rot: [0, 0, 0.4] }); }
    }, { weapon: 'bow' });
  },
  // Zealot: a flagellant, bare-backed and scourged, in sackcloth and a rope belt, a tonsure, a chain round the wrist
  zealot() {
    return make({ skin: 0xc29a86, scale: 0.97, chest: [0.14, 0.16, 0.19], belly: [0.12, 0.14, 0.14], arm: [0.064, 0.05, 0.052, 0.04], face: { brow: 1.3, jaw: 0.95 }, eyes: 0xffd8a0, eyeGlow: true }, (S, sp) => {
      // lash marks across the back and shoulders
      for (let i = 0; i < 9; i++) { const y = 0.12 + i * 0.045; S.torso.paint({ t: 'cap', a: [-0.12, y, -0.15], b: [-0.13, y + 0.07, 0.14], r1: 0.006, c: i % 3 ? 0x7a1d18 : 0x5a1210, pat: 'skin' }); }
      for (const P of [S.uaN, S.uaF]) P.paint({ t: 'cap', a: [-0.05, -0.05, -0.05], b: [-0.06, -0.15, 0.05], r1: 0.005, c: 0x7a1d18, pat: 'skin' });
      S.torso.paint({ t: 'cap', a: [0.12, 0.35, -0.08], b: [0.14, 0.18, 0.05], r1: 0.006, c: 0x7a1d18, pat: 'skin' });
      // sackcloth falling to the shins, tied with a rope
      D.skirt(S, sp, 0.04, -0.58, 0.15, 0.23, 0x6b5a46, 'cloth', 0.08, 0.04);
      S.pelvis.add({ t: 'tor', at: [0, 0.05, 0], R: sp.pelvis[2] + 0.025, r: 0.014, c: 0x9a8a64, pat: 'rope', k: 0.006 })
        .add({ t: 'cap', a: [0.15, 0.04, 0.05], b: [0.17, -0.3, 0.08], r1: 0.011, c: 0x9a8a64, pat: 'rope', k: 0.006 });
      // a ragged cowl hanging back off the shoulders
      S.torso.add({ t: 'tor', at: [-0.04, 0.5, 0], R: 0.12, r: 0.04, c: 0x5a4a3a, pat: 'cloth', k: 0.03, rough: [0.008, 18], rot: [0, 0, -0.5] });
      // bare feet bound in rags, a tonsure, a chain wound round the weapon wrist
      for (const P of [S.shN, S.shF]) P.cover({ c: 0x6a5e4c, pat: 'rope', puff: 0.006, below: -sp.sh + 0.08 });
      S.head.add({ t: 'tor', at: [-0.03, 0.18, 0], R: 0.085, r: 0.035, c: 0x3a2a1e, pat: 'cloth', k: 0.02, rough: [0.006, 30], rot: [0, 0, 0.35] });
      D.scar(S.head, 0.1, 0.22, 0.14);
      for (let i = 0; i < 5; i++) S.faF.add({ t: 'tor', at: [0, -sp.fa * 0.4 - i * 0.03, 0], R: sp.arm[2] + 0.01, r: 0.007, c: C.steelDark, pat: 'metal', k: 0.003, rot: [i % 2 ? 0.4 : -0.4, 0, 0] });
    }, { weapon: 'flail' });
  },
  // Locust: a hunched, wiry bug-man in dun chitin, wings folded down the back, spurred legs, hooked talons
  locust() {
    const ch = 0x9a8650;
    return make({ skin: ch, scale: 0.95, eyes: 0xff9a3a, eyeGlow: true, chest: [0.13, 0.15, 0.17], belly: [0.11, 0.13, 0.12], pelvis: [0.11, 0.1, 0.14], arm: [0.05, 0.04, 0.042, 0.032], leg: [0.07, 0.05, 0.05, 0.035], th: 0.42, sh: 0.46, neck: 0.045, face: { nose: 0.2, jaw: 0.8 } }, (S, sp) => {
      const dark = lerpC(ch, 0x000000, 0.4);
      S.torso.cover({ c: banded(ch, dark, 14, 0.12), pat: 'metal', puff: 0.012, below: 0.47 });
      S.torso.add({ t: 'ell', at: [-0.06, 0.32, 0], r: [0.13, 0.2, 0.17], c: dark, pat: 'metal', k: 0.04 }); // the thorax shell
      plates(S, ch);
      bugHead(S.head, ch, 0x7a2a14);
      spurs(S, sp, dark);
      for (const [F, s] of [[S.faN, 1], [S.faF, -1]]) talons(F, sp, s, dark);
      D.skirt(S, sp, 0.03, -0.2, 0.12, 0.16, 0x5a4a2a, 'cloth', 0.07);
    }, { attach: { wingN: ['torso', [-0.13, 0.44, 0.06]], wingF: ['torso', [-0.13, 0.44, -0.06]] }, wings: 'fold',
      parts: { wingN: wing(0.55, 0.07, 0xb8a070, 0x6a5430), wingF: wing(0.55, 0.07, 0xa8905e, 0x6a5430) } });
  },
  // Mantis: a tall, thin green bug-man with a wedge head and two toothed scythes for forearms
  mantis() {
    const ch = 0x7f9a5c;
    return make({ skin: ch, scale: 1.1, eyes: 0xd8ff6a, eyeGlow: true, chest: [0.12, 0.17, 0.15], belly: [0.09, 0.15, 0.1], pelvis: [0.1, 0.09, 0.12], arm: [0.045, 0.035, 0.04, 0.03], leg: [0.06, 0.042, 0.042, 0.03], ua: 0.32, fa: 0.3, th: 0.48, sh: 0.48, neck: 0.04, face: { nose: 0.2, jaw: 0.7 } }, (S, sp) => {
      const dark = lerpC(ch, 0x000000, 0.4);
      S.torso.cover({ c: banded(ch, dark, 12, 0.1), pat: 'metal', puff: 0.01, below: 0.47 });
      S.torso.add({ t: 'cap', a: [0.0, 0.3, 0], b: [0.04, 0.6, 0], r1: 0.07, r2: 0.045, c: ch, pat: 'metal', k: 0.04 }); // a long neck-thorax
      plates(S, ch, 14);
      // a wedge head: wide at the eyes, narrowing to the mouth
      S.head.add({ t: 'cap', a: [0.02, 0.17, 0], b: [0.12, 0.04, 0], r1: 0.09, r2: 0.03, c: ch, pat: 'metal', k: 0.04 });
      bugHead(S.head, ch, 0x5a7a2a, { mandibles: true });
      for (const F of [S.faN, S.faF]) scythe(F, sp, lerpC(ch, 0xd8e0a0, 0.25));
      spurs(S, sp, dark);
      // ragged green-brown leaf wings over the back, and a rag
      S.torso.add({ t: 'box', at: [-0.16, 0.18, 0], h: [0.02, 0.32, 0.12], r: 0.02, c: 0x5a7040, pat: 'cloth', k: 0.05, ragged: [-0.16, 0.06, 10], rot: [0, 0, -0.12] });
      D.skirt(S, sp, 0.03, -0.18, 0.11, 0.14, 0x3a4a2a, 'cloth', 0.07);
    });
  },
  // Wasp: a black-and-gold bug-man, a striped abdomen with a stinger, clear wings that never stop
  wasp() {
    const gold = 0xc39a36, blk = 0x1e1b16;
    return make({ skin: gold, scale: 0.98, eyes: 0xff5a2a, eyeGlow: true, chest: [0.13, 0.15, 0.17], belly: [0.08, 0.1, 0.09], pelvis: [0.1, 0.09, 0.13], arm: [0.045, 0.035, 0.04, 0.03], leg: [0.055, 0.04, 0.04, 0.028], neck: 0.04, face: { nose: 0.2, jaw: 0.8 } }, (S, sp) => {
      S.torso.cover({ c: (x, y) => y > 0.3 ? blk : gold, pat: 'metal', puff: 0.012, below: 0.47 });
      plates(S, blk, 16);
      bugHead(S.head, gold, 0x6a1a0e);
      S.head.paint({ t: 'ell', at: [0.03, 0.2, 0], r: [0.1, 0.04, 0.09], c: blk, pat: 'metal' });
      for (const [F, s] of [[S.faN, 1], [S.faF, -1]]) talons(F, sp, s, blk);
      // the abdomen, hanging back and down from the waist, banded, with the sting
      S.pelvis.add({ t: 'ell', at: [-0.2, -0.16, 0], r: [0.2, 0.13, 0.13], c: (x) => ((((x + 0.5) * 12) % 1) < 0.45 ? blk : gold), pat: 'metal', k: 0.04, rot: [0, 0, 0.55] })
        .add({ t: 'cap', a: [-0.36, -0.3, 0], b: [-0.47, -0.42, 0], r1: 0.035, r2: 0.003, c: blk, pat: 'metal', k: 0.01 });
    }, { attach: { wingN: ['torso', [-0.1, 0.46, 0.06]], wingF: ['torso', [-0.1, 0.46, -0.06]] }, wings: 'fly',
      parts: { wingN: wing(0.62, 0.11, 0xc6d4dc, 0x5a646a), wingF: wing(0.62, 0.11, 0xb4c2ca, 0x5a646a) } });
  },
  // Beetle: a huge armoured bug-man, a blue-black carapace over the back, a horn, a maul
  beetle() {
    const ch = 0x3a4760, dark = 0x1e2434;
    return make({ skin: ch, scale: 1.25, eyes: 0x8ad0ff, eyeGlow: true, chest: [0.2, 0.22, 0.26], belly: [0.18, 0.18, 0.21], pelvis: [0.15, 0.12, 0.2], sw: 0.28, hw: 0.12,
      arm: [0.1, 0.08, 0.082, 0.062], leg: [0.11, 0.085, 0.085, 0.06], ua: 0.31, fa: 0.3, neck: 0.075, hand: 1.35, foot: 1.2, hipY: 0.92, face: { nose: 0.3, jaw: 1.2, brow: 1.5 } }, (S, sp) => {
      const shell = (x, y, z) => vnoise(x * 8, y * 8, z * 8) > 0.55 ? 0x4e6488 : ch;
      S.torso.cover({ c: banded(ch, dark, 10, 0.1), pat: 'metal', puff: 0.016, below: 0.47 });
      // the carapace: a split dome over the back and shoulders
      S.torso.add({ t: 'ell', at: [-0.1, 0.3, 0], r: [0.2, 0.34, 0.33], c: shell, pat: 'metal', k: 0.05, above: 0.0 })
        .paint({ t: 'box', at: [-0.3, 0.3, 0], h: [0.1, 0.4, 0.008], c: dark, pat: 'metal' });
      plates(S, ch, 10);
      for (const U of [S.uaN, S.uaF]) U.add({ t: 'ell', at: [0, -0.02, 0], r: [0.13, 0.09, 0.13], c: shell, pat: 'metal', k: 0.02, above: -0.05 });
      bugHead(S.head, ch, 0x1a3a6a, { feelers: false });
      S.head.add({ t: 'cap', a: [0.1, 0.2, 0], b: [0.16, 0.36, 0], r1: 0.04, r2: 0.022, c: dark, pat: 'metal', k: 0.03 })
        .add({ t: 'cap', a: [0.16, 0.36, 0], b: [0.1, 0.46, 0], r1: 0.022, r2: 0.004, c: dark, pat: 'metal', k: 0.01 });
      D.skirt(S, sp, 0.03, -0.2, 0.2, 0.24, 0x22262e, 'cloth', 0.05);
      D.belt(S, sp, C.leatherDark);
      spurs(S, sp, dark);
    }, { weapon: 'maul' });
  },
  // The Mother of Hooks: tall and gaunt in a sea-green hooded robe, two more arms from the back, hooks on chains
  motherHooks() {
    return make({ skin: 0x7f8f88, scale: 1.45, eyes: 0x8affd0, eyeGlow: true, chest: [0.13, 0.17, 0.17], belly: [0.1, 0.14, 0.12], arm: [0.05, 0.04, 0.042, 0.032], ua: 0.36, fa: 0.34, neck: 0.045, face: { jaw: 1.2, nose: 0.8 } }, (S, sp) => {
      const rb = 0x233532, rb2 = 0x16211f;
      D.torsoCoat(S, sp, rb, 'cloth', 0.024);
      robe(S, rb, 0.95, 0.24);
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) { D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.03, rb, 'cloth'); F.add({ t: 'cap', a: [0, 0, 0], b: [0, -sp.fa * 0.55, 0], r1: sp.arm[2] + 0.03, r2: sp.arm[3] + 0.06, c: rb, pat: 'cloth', k: 0.03, ragged: [-sp.fa * 0.55, 0.03, 20] }); talons(F, sp, 1, lerpC(sp.skin, 0x000000, 0.3)); }
      D.hood(S.head, rb2, 0.65);
      S.head.add({ t: 'cap', a: [-0.13, 0.2, 0], b: [-0.34, 0.06, 0], r1: 0.05, r2: 0.012, c: rb2, pat: 'cloth', k: 0.05 });
      // two more arms out of the back, each ending in a hook
      for (const s of [1, -1]) {
        const sh = [-0.1, 0.4, 0.12 * s], el = [-0.3, 0.25, 0.26 * s], wr = [-0.18, -0.05, 0.3 * s];
        S.torso.add({ t: 'cap', a: sh, b: el, r1: 0.045, r2: 0.036, c: sp.skin, pat: 'skin', k: 0.03 })
          .add({ t: 'cap', a: el, b: wr, r1: 0.036, r2: 0.026, c: sp.skin, pat: 'skin', k: 0.02 });
        let prev = wr;
        for (let i = 1; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI * 1.4, p = [wr[0] + 0.07 + Math.cos(a) * 0.07, wr[1] - 0.12 + Math.sin(a) * 0.07, wr[2]]; S.torso.add({ t: 'cap', a: prev, b: p, r1: 0.016, r2: 0.014, c: C.steelDark, pat: 'metal', k: 0.005 }); prev = p; }
      }
      hangingHook(S, 0.12, 0.16, 0.3); hangingHook(S, 0.06, -0.19, 0.4); hangingHook(S, -0.14, 0.12, 0.34);
      S.pelvis.add({ t: 'tor', at: [0, 0.05, 0], R: sp.pelvis[2] + 0.04, r: 0.014, c: C.leatherDark, pat: 'rope', k: 0.006 });
    }, { weapon: 'hook' });
  },
  // The Choir Colossus: a vast, bald singer, his body grown over with the heads of his choir, every mouth open
  choirColossus() {
    const skin = 0xb59a8a, pale = 0xc9ac98;
    return make({ skin, scale: 1.9, eyes: 0xfff0b0, eyeGlow: true, chest: [0.24, 0.24, 0.31], belly: [0.26, 0.24, 0.32], pelvis: [0.2, 0.14, 0.26], sw: 0.32, hw: 0.14,
      arm: [0.11, 0.09, 0.09, 0.07], leg: [0.12, 0.095, 0.095, 0.07], ua: 0.3, fa: 0.28, neck: 0.09, hand: 1.4, foot: 1.3, hipY: 0.9, res: 0.012, face: { jaw: 1.3 } }, (S, sp) => {
      // the singing mouth
      S.head.sub({ t: 'ell', at: [0.13, 0.04, 0], r: [0.06, 0.045, 0.045], c: 0x1a0505, k: 0.015 });
      // the choir: small heads pushing out of the chest and belly, mouths open
      const spots = [[0.32, 0.12], [0.4, -0.1], [0.26, -0.2], [0.18, 0.2], [0.12, -0.05], [0.42, 0.18], [0.05, 0.2], [0.02, -0.18], [0.3, 0.0], [0.15, 0.08], [0.22, -0.26], [0.36, 0.25]];
      spots.forEach(([y, z], i) => {
        const R = y > 0.2 ? sp.chest : sp.belly, ry = y > 0.2 ? 0.3 : 0.1;
        const x = R[0] * Math.sqrt(Math.max(0.05, 1 - (z / R[2]) ** 2 - ((y - ry) / R[1]) ** 2)) + 0.025;
        const s = 1.1 + (i % 3) * 0.15;
        S.torso.add({ t: 'ell', at: [x, y, z], r: [0.055 * s, 0.065 * s, 0.052 * s], c: pale, pat: 'skin', k: 0.025 })
          .sub({ t: 'ell', at: [x + 0.05 * s, y - 0.025 * s, z], r: [0.014 * s, 0.016 * s, 0.013 * s], c: 0x3a0a0a, k: 0.006 })
          .sub({ t: 'sph', at: [x + 0.05 * s, y + 0.018 * s, z + 0.02 * s], r: 0.008 * s, c: 0x3a2a24, k: 0.004 })
          .sub({ t: 'sph', at: [x + 0.05 * s, y + 0.018 * s, z - 0.02 * s], r: 0.008 * s, c: 0x3a2a24, k: 0.004 });
      });
      // a choir robe from the waist down, a stole, bare feet
      robe(S, 0x4a2020, 0.9, 0.3);
      S.torso.add({ t: 'tor', at: [0.0, 0.5, 0], R: 0.2, r: 0.04, c: 0xd8ccb0, pat: 'cloth', k: 0.03, rot: [0, 0, -0.3] });
      for (const s of [1, -1]) S.torso.add({ t: 'cap', a: [0.15, 0.52, 0.12 * s], b: [0.3, 0.0, 0.14 * s], r1: 0.035, c: 0x7c1d19, pat: 'cloth', k: 0.02 });
      S.pelvis.add({ t: 'tor', at: [0, 0.06, 0], R: sp.pelvis[2] + 0.03, r: 0.02, c: 0x9a8a64, pat: 'rope', k: 0.008 });
    });
  },
  // The Rival: another host, armoured, red-cloaked, a crown of iron spikes and the red worm in its skull
  rivalParasite() {
    return make({ skin: 0x9a8a7a, scale: 1.08, eyes: 0xff3a2a, eyeGlow: true, chest: [0.16, 0.18, 0.21], gloves: C.steelDark, face: { jaw: 1.15, brow: 1.3 } }, (S, sp) => {
      const plate = 0x5e6468, red = 0x6a1414;
      D.torsoCoat(S, sp, C.mail, 'mail', 0.018);
      S.torso.add({ t: 'ell', at: [0.03, 0.28, 0], r: [0.19, 0.22, 0.24], c: plate, pat: 'metal', k: 0.03, below: 0.44, above: 0.06 })
        .paint({ t: 'box', at: [0.2, 0.25, 0], h: [0.06, 0.22, 0.03], c: red, pat: 'cloth' });
      for (const [U, F] of [[S.uaN, S.faN], [S.uaF, S.faF]]) {
        D.sleeve(U, sp, sp.ua, sp.arm[0] + 0.016, C.mail, 'mail');
        U.add({ t: 'ell', at: [0, -0.02, 0], r: [0.12, 0.09, 0.12], c: plate, pat: 'metal', k: 0.01, above: -0.06 });
        for (let i = 0; i < 3; i++) U.add({ t: 'cap', a: [-0.02 + i * 0.03, 0.05, 0], b: [-0.04 + i * 0.03, 0.15, 0], r1: 0.016, r2: 0.002, c: C.steelDark, pat: 'metal', k: 0.006 });
        F.add({ t: 'cap', a: [0, -sp.fa * 0.25, 0], b: [0, -sp.fa + 0.01, 0], r1: sp.arm[2] + 0.02, r2: sp.arm[3] + 0.02, c: plate, pat: 'metal', k: 0.01 });
      }
      // a torn red cloak down the back
      S.torso.add({ t: 'box', at: [-0.2, 0.0, 0], h: [0.025, 0.5, 0.2], r: 0.02, c: red, pat: 'cloth', k: 0.05, ragged: [-0.5, 0.1, 10], rot: [0, 0, -0.12] });
      D.skirt(S, sp, 0.02, -0.3, 0.16, 0.2, C.mail, 'mail', 0.02, 0.03);
      D.skirt(S, sp, 0.05, -0.42, 0.19, 0.24, red, 'cloth', 0.08, 0.03);
      D.belt(S, sp, C.leatherDark);
      for (const P of [S.thN, S.thF]) P.cover({ c: C.mail, pat: 'mail', puff: 0.014 });
      for (const P of [S.shN, S.shF]) P.add({ t: 'cap', a: [0.02, 0.0, 0], b: [0.02, -sp.sh + 0.06, 0], r1: sp.leg[2] + 0.02, r2: sp.leg[3] + 0.018, c: plate, pat: 'metal', k: 0.02 });
      D.boots(S, sp, C.steelDark);
      // bare-headed, a crown of iron spikes, a long scar
      D.hair(S.head, 0x1a1210, false);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; S.head.add({ t: 'cap', a: [-0.012 + Math.cos(a) * 0.105, 0.2, Math.sin(a) * 0.1], b: [-0.012 + Math.cos(a) * 0.12, 0.3 + (i % 2) * 0.05, Math.sin(a) * 0.115], r1: 0.014, r2: 0.002, c: C.steelDark, pat: 'metal', k: 0.006 }); }
      S.head.add({ t: 'tor', at: [-0.012, 0.2, 0], R: 0.108, r: 0.014, c: C.steelDark, pat: 'metal', k: 0.006 });
      D.scar(S.head, 0.085, 0.22, 0.06);
    }, { weapon: 'axe' });
  },
});
