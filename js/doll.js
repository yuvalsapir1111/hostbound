// HOSTBOUND — the host as a dress-up figure for the market stall: a plain body with the host's own painted face,
// and every piece of gear drawn on top in its own shape. Used for the big figure beside the counter and,
// cropped, for each item's picture on the stall.
import { GEAR } from './data.js';

const VB = '0 0 240 440';
// crop boxes for item pictures, per slot
const CROP = { head: '62 14 116 116', shoulders: '30 96 180 90', chest: '58 100 124 210', legs: '66 236 108 180', feet: '66 330 108 100', potion: '0 0 100 100' };

let uid = 0;

// full figure. gear: { slot: itemId } (what to draw), face: portrait image url or null
export function dollSVG(gear, face, opts = {}) {
  const id = 'd' + (++uid);
  const parts = [defs(id, face), base(id, face)];
  const order = ['legs', 'feet', 'chest', 'shoulders', 'head'];
  // the banner pole stands behind the body
  const sh = GEAR[gear.shoulders];
  if (sh?.look.kind === 'banner') parts.unshift(bannerPole(sh.look));
  for (const slot of order) { const it = GEAR[gear[slot]]; if (it) parts.push(draw(slot, it.look, id)); }
  const w = GEAR[gear.weapon]; if (w) parts.push(weapon(w));
  return `<svg class="doll ${opts.cls || ''}" viewBox="${VB}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}

// one item on its own, cropped to its part of the body (potions get a bottle)
export function itemSVG(itemId) {
  const it = GEAR[itemId]; if (!it) return '';
  const id = 'i' + (++uid);
  if (it.slot === 'potion') return `<svg class="gear-pic" viewBox="${CROP.potion}">${bottle(it.look.c)}</svg>`;
  const ghost = `<g opacity="0.18">${base(id, null, true)}</g>`;
  // weapons lie diagonally on the stall so the long ones still read at card size
  if (it.slot === 'weapon') return `<svg class="gear-pic" viewBox="-42 83 200 200"><g transform="rotate(40 58 183)">${weapon(it)}</g></svg>`;
  const body = draw(it.slot, it.look, id);
  return `<svg class="gear-pic" viewBox="${CROP[it.slot]}">${defs(id)}${ghost}${body}</svg>`;
}

function defs(id, face) {
  return `<defs>
    <clipPath id="${id}-face"><circle cx="120" cy="72" r="38"/></clipPath>
    <pattern id="${id}-ring" width="7" height="6" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3" r="2.6" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="1.1"/></pattern>
    <pattern id="${id}-quilt" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H14M0 0V14" stroke="rgba(0,0,0,0.3)" stroke-width="1.2" stroke-dasharray="3 2"/></pattern>
    <linearGradient id="${id}-steel" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient>
  </defs>`;
}

const INK = 'stroke="#140e0a" stroke-width="2.5" stroke-linejoin="round"';
const SKIN = '#b89e84';

function base(id, face, bare = false) {
  return `<g ${INK}>
    <rect x="82" y="250" width="34" height="155" rx="10" fill="#3a3530"/><rect x="124" y="250" width="34" height="155" rx="10" fill="#3a3530"/>
    <ellipse cx="97" cy="410" rx="22" ry="9" fill="${SKIN}"/><ellipse cx="143" cy="410" rx="22" ry="9" fill="${SKIN}"/>
    <rect x="46" y="128" width="24" height="138" rx="11" fill="#5a5048"/><rect x="170" y="128" width="24" height="138" rx="11" fill="#5a5048"/>
    <circle cx="58" cy="272" r="11" fill="${SKIN}"/><circle cx="182" cy="272" r="11" fill="${SKIN}"/>
    <path d="M70 126 Q120 112 170 126 L162 258 Q120 268 78 258 Z" fill="#5a5048"/>
    <rect x="108" y="100" width="24" height="26" fill="${SKIN}"/>
    <circle cx="120" cy="72" r="38" fill="${SKIN}"/>
    ${face && !bare ? `<image href="${face}" x="45" y="14" width="150" height="150" clip-path="url(#${id}-face)" preserveAspectRatio="xMidYMid slice" stroke="none"/><circle cx="120" cy="72" r="38" fill="none"/>` : ''}
  </g>`;
}

const TORSO = 'M70 126 Q120 112 170 126 L162 258 Q120 268 78 258 Z';
const LEGS = (y0 = 250, y1 = 405) => `<rect x="80" y="${y0}" width="38" height="${y1 - y0}" rx="10"/><rect x="122" y="${y0}" width="38" height="${y1 - y0}" rx="10"/>`;

function draw(slot, L, id) {
  const c = L.c, c2 = L.c2, k = L.kind;
  if (slot === 'head') {
    if (k === 'cap') return `<g ${INK}><path d="M80 76 Q80 28 120 28 Q160 28 160 76 Q150 62 120 60 Q90 62 80 76 Z" fill="${c}"/><path d="M120 30 V60" stroke="${c2}" stroke-width="2" fill="none"/><path d="M78 76 Q120 64 162 76 L160 82 Q120 72 80 82 Z" fill="${c2}"/></g>`;
    if (k === 'sallet') return `<g ${INK}><path d="M74 94 Q72 26 120 24 Q168 26 166 94 Q120 86 74 94 Z" fill="${c}"/><path d="M74 94 L58 108 L82 100 Z M166 94 L182 108 L158 100 Z" fill="${c2}"/><rect x="88" y="62" width="64" height="7" fill="#0c0806" stroke="none"/><path d="M120 26 Q112 50 120 60" stroke="${c2}" fill="none"/><path d="M74 94 Q72 26 120 24 Q168 26 166 94 Q120 86 74 94 Z" fill="url(#${id}-steel)" stroke="none"/></g>`;
    if (k === 'great') return `<g ${INK}><rect x="76" y="26" width="88" height="96" rx="8" fill="${c}"/><rect x="76" y="26" width="88" height="96" rx="8" fill="url(#${id}-steel)" stroke="none"/><rect x="84" y="62" width="72" height="7" fill="#0c0806" stroke="none"/><rect x="116" y="62" width="8" height="46" fill="${c2}"/><rect x="92" y="84" width="56" height="6" fill="${c2}"/>${[0, 1, 2].map(i => `<circle cx="${136 + i * 8}" cy="100" r="1.8" fill="#0c0806" stroke="none"/>`).join('')}</g>`;
    if (k === 'thorns') return `<g ${INK}><path d="M80 56 Q120 44 160 56 L160 66 Q120 54 80 66 Z" fill="${c}"/>${[84, 96, 108, 120, 132, 144, 156].map((x, i) => `<path d="M${x - 5} ${58 - (i % 2) * 2} L${x} ${38 - (i % 2) * 6} L${x + 5} ${58 - (i % 2) * 2} Z" fill="${c}"/>`).join('')}${[92, 128, 150].map(x => `<path d="M${x} 66 q-2 8 0 12 q2 -4 0 -12" fill="${c2}" stroke="none"/>`).join('')}</g>`;
  }
  if (slot === 'shoulders') {
    const pair = (f) => f(58, 1) + f(182, -1);
    if (k === 'padded') return `<g ${INK}>${pair((x) => `<ellipse cx="${x}" cy="134" rx="28" ry="20" fill="${c}"/><path d="M${x - 20} 132 H${x + 20} M${x - 16} 142 H${x + 16}" stroke="${c2}" stroke-dasharray="4 3" fill="none"/>`)}</g>`;
    if (k === 'plates') return `<g ${INK}>${pair((x, s) => [0, 1, 2].map(i => `<path d="M${x - 28} ${130 + i * 13} Q${x} ${112 + i * 13} ${x + 28} ${130 + i * 13} L${x + 26} ${142 + i * 13} Q${x} ${126 + i * 13} ${x - 26} ${142 + i * 13} Z" fill="${i ? c2 : c}"/>`).reverse().join(''))}</g>`;
    if (k === 'spiked') return `<g ${INK}>${pair((x) => `<path d="M${x - 9} 122 L${x - 4} 98 L${x + 1} 122 Z M${x + 4} 124 L${x + 14} 104 L${x + 14} 126 Z M${x - 20} 126 L${x - 24} 106 L${x - 12} 122 Z" fill="${c2}"/><path d="M${x - 30} 140 Q${x} 108 ${x + 30} 140 Q${x} 132 ${x - 30} 140 Z" fill="${c}"/>`)}</g>`;
    if (k === 'banner') return `<g ${INK}><path d="M30 140 Q58 108 86 140 Q58 130 30 140 Z" fill="${c}"/><path d="M154 140 Q182 108 210 140 Q182 130 154 140 Z" fill="${c}"/></g>`;
  }
  if (slot === 'chest') {
    if (k === 'quilt') return `<g ${INK}><path d="${TORSO}" fill="${c}"/><path d="${TORSO}" fill="url(#${id}-quilt)" stroke="none"/><path d="M120 118 V262" stroke="${c2}" fill="none"/></g>`;
    if (k === 'chain' || k === 'barbed') {
      const long = 'M70 126 Q120 112 170 126 L166 300 Q120 310 74 300 Z';
      const hooks = k === 'barbed' ? [[92, 160], [140, 150], [110, 200], [150, 220], [90, 250], [130, 280]].map(([x, y]) => `<path d="M${x} ${y} q6 -2 6 4 q0 4 -4 4" fill="none" stroke="${c2}" stroke-width="2.2"/>`).join('') : '';
      return `<g ${INK}><path d="${long}" fill="${c}"/><path d="${long}" fill="url(#${id}-ring)" stroke="none"/><path d="M90 124 Q120 136 150 124" fill="none" stroke="${c2}"/>${hooks}</g>`;
    }
    if (k === 'plate') return `<g ${INK}><path d="M72 128 Q120 112 168 128 L160 236 Q120 250 80 236 Z" fill="${c}"/><path d="M72 128 Q120 112 168 128 L160 236 Q120 250 80 236 Z" fill="url(#${id}-steel)" stroke="none"/><path d="M120 120 V244" stroke="rgba(0,0,0,0.35)" fill="none"/><rect x="113" y="150" width="14" height="58" fill="${c2}"/><rect x="98" y="166" width="44" height="13" fill="${c2}"/>${[0, 1, 2].map(i => `<path d="M${80 - i} ${236 + i * 12} Q120 ${252 + i * 12} ${160 + i} ${236 + i * 12} L${160 + i} ${248 + i * 12} Q120 ${264 + i * 12} ${80 - i} ${248 + i * 12} Z" fill="${c}"/>`).join('')}</g>`;
  }
  if (slot === 'legs') {
    if (k === 'cloth') return `<g ${INK} fill="${c}">${LEGS(252, 398)}<path d="M99 300 V390 M141 300 V390" stroke="${c2}" fill="none"/></g>`;
    if (k === 'chain') return `<g ${INK}><g fill="${c}">${LEGS(252, 398)}</g><g fill="url(#${id}-ring)" stroke="none">${LEGS(252, 398)}</g></g>`;
    if (k === 'splint') return `<g ${INK}><g fill="${c2}">${LEGS(252, 398)}</g>${[86, 96, 106, 128, 138, 148].map(x => `<rect x="${x}" y="268" width="7" height="122" rx="3" fill="${c}"/>`).join('')}<path d="M80 300 H118 M122 300 H160 M80 350 H118 M122 350 H160" stroke="#2a1a10" stroke-width="4"/></g>`;
  }
  if (slot === 'feet') {
    if (k === 'sandals') return `<g ${INK}><ellipse cx="97" cy="412" rx="24" ry="7" fill="${c2}"/><ellipse cx="143" cy="412" rx="24" ry="7" fill="${c2}"/>${[97, 143].map(x => `<path d="M${x - 16} 404 L${x + 16} 384 M${x + 16} 404 L${x - 16} 384 M${x - 16} 380 L${x + 16} 362 M${x + 16} 380 L${x - 16} 362 M${x - 18} 404 H${x + 18}" stroke="${c}" stroke-width="4" fill="none"/>`).join('')}</g>`;
    if (k === 'boots') return `<g ${INK} fill="${c}"><path d="M80 372 H118 V406 L124 420 H74 V406 Z"/><path d="M122 372 H160 V406 L166 420 H116 V406 Z"/><path d="M76 416 H122 M118 416 H164" stroke="${c2}" stroke-dasharray="2 4"/></g>`;
    if (k === 'tall') return `<g ${INK} fill="${c}"><path d="M78 330 H120 V406 L126 420 H72 V406 Z"/><path d="M120 330 H162 V406 L168 420 H114 V406 Z"/><path d="M78 336 H120 M120 336 H162" stroke="${c2}" stroke-width="5"/></g>`;
    if (k === 'sabatons') return `<g ${INK} fill="${c}">${[0, 1, 2, 3].map(i => `<rect x="${78 - i}" y="${376 + i * 10}" width="${42 + i * 2}" height="12" rx="4"/><rect x="${120 - i}" y="${376 + i * 10}" width="${42 + i * 2}" height="12" rx="4"/>`).join('')}<path d="M72 420 H124 M116 420 H168" stroke="${c2}" stroke-width="4"/></g>`;
  }
  return '';
}

// the weapon in the figure's right hand (viewer's left), point up
function weapon(it) {
  const L = it.look, x = 58, y = 272;
  if (it.kind === 'sword') {
    const top = L.long ? 96 : 140;
    const veins = L.veins ? `<path d="M${x} ${top + 14} q-3 30 1 60 q3 30 -1 70" stroke="${L.veins}" stroke-width="1.6" fill="none"/>` : '';
    return `<g ${INK}><path d="M${x - 6} ${y - 16} V${top + 12} L${x} ${top} L${x + 6} ${top + 12} V${y - 16} Z" fill="${L.blade}"/>${veins}<rect x="${x - 20}" y="${y - 20}" width="40" height="7" rx="2" fill="${L.hilt}"/><rect x="${x - 4}" y="${y - 13}" width="8" height="26" fill="${L.hilt}"/><circle cx="${x}" cy="${y + 16}" r="6" fill="${L.hilt}"/></g>`;
  }
  if (it.kind === 'axe') {
    const w = L.wide ? 34 : 24;
    return `<g ${INK}><rect x="${x - 4}" y="150" width="8" height="${y + 24 - 150}" rx="3" fill="${L.hilt}"/><path d="M${x + 3} 152 L${x + w} ${L.wide ? 146 : 140} Q${x + w + 6} 172 ${x + w} ${L.wide ? 204 : 196} L${x + 3} 190 Z" fill="${L.blade}"/></g>`;
  }
  if (it.kind === 'spear') {
    const tassel = L.tassel ? `<path d="M${x} 108 q-8 14 -4 26 M${x} 108 q8 14 4 26" stroke="${L.tassel}" stroke-width="3" fill="none"/>` : '';
    return `<g ${INK}><rect x="${x - 3}" y="96" width="6" height="${y + 40 - 96}" fill="${L.hilt}"/><path d="M${x - 8} 106 L${x} 54 L${x + 8} 106 Z" fill="${L.blade}"/>${tassel}</g>`;
  }
  if (it.kind === 'maul') return `<g ${INK}><rect x="${x - 4}" y="170" width="8" height="${y + 34 - 170}" rx="3" fill="${L.hilt}"/><rect x="${x - 22}" y="140" width="44" height="40" rx="5" fill="${L.blade}"/><path d="M${x - 22} 152 H${x + 22} M${x - 22} 168 H${x + 22}" stroke="rgba(0,0,0,0.4)"/></g>`;
  return '';
}

function bannerPole(L) {
  return `<g ${INK}><rect x="186" y="40" width="6" height="110" fill="#4b3520"/><path d="M192 44 H230 L222 60 L232 76 L200 80 L192 82 Z" fill="${L.c2}"/><path d="M204 52 V72 M196 62 H214" stroke="#b89a52" stroke-width="2"/></g>`;
}

function bottle(c) {
  return `<g ${INK}><rect x="42" y="12" width="16" height="12" fill="#6b4a2a"/><path d="M44 24 H56 V36 Q78 44 78 66 Q78 92 50 92 Q22 92 22 66 Q22 44 44 36 Z" fill="${c}"/><path d="M30 60 Q40 50 48 58" stroke="rgba(255,255,255,0.35)" stroke-width="3" fill="none"/></g>`;
}
