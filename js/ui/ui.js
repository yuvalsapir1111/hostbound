// PARAXITICAL — all screens and the battle HUD (DOM over the WebGL canvas).
import { statEstimate, Game } from "../game/game.js";
import { TUNE, RULES, WORLDS, STAT_KEYS, STAT_NAMES, STAT_DESC, TRAITS, SPELLS, SPELL_ORDER, PASSIVES, UPGRADES, ADVISORS, PARASITES, PARASITE_ORDER, DECREES, LORD, MISSION_TYPES, BOSSES, ATTRS, SKILL_TREE } from '../game/data.js';
import { spellScene, lessonScene } from './spellscenes.js';
import { SPELL_ICON, eyeSVG, planetSVG, posterPic, advisorFace, vinesSVG, spiresSVG, parasiteSVG, WHISPER_ICON } from './icons.js';
import { portrait } from './portraits.js';
import { worldToScreen } from '../engine/render.js';
import { SCENE, townRects, townHover } from '../world/scenes.js';
import { SFX, AUDIO, setVolumes } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { ENEMIES, CLASSES, MISSION_TIERS, TOWER, RELICS, TRAINING, GEAR, GEAR_SLOTS, GEAR_WORDS, SELLERS, BOONS } from '../game/data.js';
import { itemSVG } from './doll.js';
import { showHost } from './shopview.js';
import { GLYPH, tile, level, beard, lifeLevel, whisperTile } from './glyphs.js';
import { GFX } from '../engine/gfx.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// "tap to go on", drawn rather than written: a hand pressing, with a ring
const TAP = `<svg class="tap" viewBox="0 0 60 60" aria-hidden="true"><circle cx="24" cy="16" r="8" fill="none" stroke="#9dffb0" stroke-width="3"><animate attributeName="r" values="4;14;4" dur="1.1s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite"/></circle><g><path d="M20 16 V40 L15 35 Q11 32 9 36 L20 52 H42 L46 34 Q46 29 41 29 H38 V27 Q38 23 34 23 H32 V22 Q32 18 28 18 H27 V16 Q27 12 23.5 12 Q20 12 20 16 Z" fill="#e8e2cc" stroke="#111" stroke-width="2" stroke-linejoin="round"/><animateTransform attributeName="transform" type="translate" values="0 0;0 4;0 0" dur="1.1s" repeatCount="indefinite"/></g></svg>`;
const KEYS = { grasp: 'Q', hurl: 'W', ground: 'E', vortex: 'R', rend: 'A', sever: 'S', boil: 'D', puppet: 'F', leech: 'G', smite: 'H' };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class UI {
  constructor(app) {
    this.app = app;
    this.root = $('#ui');
    this.over = $('#overlay');
    this.actions = {};
    this.trailCanvas = $('#trail');
    this.tctx = this.trailCanvas.getContext('2d');
    this.trails = [];
    this.resizeTrail();
    window.addEventListener('resize', () => { this.resizeTrail(); this.relayoutTown3D(); this.fitLabels(); });
    this.initFullscreen();
    // one shared hover tip for anything with data-tip, kept inside the screen
    const tip = document.createElement('div'); tip.id = 'tipbox'; document.body.appendChild(tip); let tipEl = null;
    setInterval(() => { if (tipEl && !tipEl.isConnected) { tipEl = null; tip.classList.remove('on'); } }, 250); // the screen changed under the tip
    const placeTip = (el) => {
      tipEl = el; const s = el?.dataset.tip; if (!s) { tip.classList.remove('on'); return; }
      tip.textContent = s; tip.classList.add('on');
      const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 8;
      let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
      if (y < m) y = r.bottom + 8; // no room above: show below
      x = Math.max(m, Math.min(innerWidth - w - m, x)); y = Math.max(m, Math.min(innerHeight - h - m, y));
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    };
    document.addEventListener('mouseover', (e) => placeTip(e.target.closest?.('[data-tip]')));
    document.addEventListener('pointerdown', () => tip.classList.remove('on'));
    // every screen is laid out at 1600x900 and scaled to the window, so nothing is cropped on any size or rotation
    this.fit();
    window.addEventListener('resize', () => this.fit());
    window.addEventListener('orientationchange', () => setTimeout(() => this.fit(), 200));
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = this.actions[el.dataset.act];
      if (fn) { SFX.ui(); this.clickT = performance.now(); fn(el.dataset.arg, el, e); }
    });
    // a soft tick when the cursor finds something clickable. Keyed by what the thing is (action + arg), not the element:
    // a panel that redraws under a still cursor makes new elements, and that must not tick again
    let lastHover = null;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest?.('[data-act]:not(:disabled), .btn:not(:disabled)');
      const key = el ? (el.dataset.act || '') + '|' + (el.dataset.arg || '') + '|' + (el.dataset.act ? '' : el.textContent) : null;
      const t = performance.now();
      if (key && key !== lastHover && t - (this.hoverT || 0) > 60 && t - (this.clickT || 0) > 250) { this.hoverT = t; SFX.hover(); }
      lastHover = key;
    });
  }
  fit() {
    // portrait screens have height to spare, so they get a narrower layout and bigger text
    const dw = innerHeight > innerWidth ? 1250 : 1600;
    const z = Math.max(0.3, Math.min(innerWidth / dw, innerHeight / 900, 1.6));
    document.documentElement.style.setProperty('--z', z.toFixed(4));
    this.zoom = z;
    document.body.classList.toggle("portrait", dw < 1600);
  }
  get game() { return this.app.game; }
  act(name, fn) { this.actions[name] = fn; return name; }
  clear() { this.root.innerHTML = ''; this.over.innerHTML = ''; this.hudEl = null; this.clearGhost(); this.hintFor = null; $('#labels').innerHTML = ''; this.veil(); this.settleResults = null; }
  // every screen change dips through black like a candle guttering
  veil() { const v = $('#veil'); if (!v) return; v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); this.root.classList.remove('enter'); void this.root.offsetWidth; this.root.classList.add('enter'); }
  // a themed wait between scenes: the turning sigil and one line
  loading(on, text = 'Gathering the enemy') {
    let el = document.getElementById('loadveil');
    if (!el) { el = document.createElement('div'); el.id = 'loadveil'; el.innerHTML = '<div class="boot-sig"><i></i><i></i><div class="boot-eye"></div></div><div class="lv-t"></div>'; document.body.appendChild(el); }
    el.querySelector('.lv-t').textContent = text;
    el.classList.toggle('on', !!on);
  }
  toast(t, ms = 1800) { const el = $('#toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(this.toastT); this.toastT = setTimeout(() => el.style.opacity = 0, ms); }

  // ---------- title ----------
  title() {
    this.clear();
    const g = this.game;
    const cont = g.hasSavedRun();
    this.act('continue', () => this.app.continueRun());
    this.act('new', () => this.runSetup());
    this.act('how', () => this.howToPlay());
    this.act('settings', () => this.settings());
    this.root.innerHTML = `
      <div class="title-screen ts2">
        <div class="ts-col">
          <div class="ts-mark"><i class="ts-sig"></i></div>
          <div class="logo-sub">a parasite's gamble</div>
          <div class="logo">PARA<span>XI</span>TICAL</div>
          <div class="orn" style="width:100%"><span class="diamond"></span></div>
          <div class="title-menu">
            ${cont ? `<button class="btn big green" data-act="continue">▶ Continue</button>` : ''}
            <button class="btn big ${cont ? '' : 'green nudge'}" data-act="new">${cont ? 'New game' : '▶ Play'}</button>
            <button class="btn" data-act="how">How to Play</button>
            <button class="btn" data-act="settings">Settings</button>
          </div>
          <div class="title-foot">Runs ${g.meta.runs} · Decrees ${g.meta.wins} · Parasites ${g.meta.parasites.length} / ${PARASITE_ORDER.length}</div>
        </div>
      </div>`;
  }

  // ---------- full screen: a corner button on every screen, the F key, and a line in Settings ----------
  fsSupported() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); }
  isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  toggleFullscreen() {
    const d = document.documentElement;
    try {
      const done = () => setTimeout(() => this.fsSync?.(), 50);
      if (this.isFullscreen()) { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); p?.then ? p.then(done, done) : done(); }
      else { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); p?.then ? p.then(done, () => { done(); this.toast('Full screen is not allowed here', 2500); }) : done(); }
    } catch (e) { this.toast('Full screen is not allowed here', 2500); }
  }
  initFullscreen() {
    if (!this.fsSupported()) return;
    const ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    const OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
    const b = document.createElement('button'); b.id = 'fs-btn'; b.type = 'button';
    const sync = () => { const on = this.isFullscreen(); b.innerHTML = on ? OFF : ON; b.dataset.tip = on ? 'Leave full screen (F)' : 'Full screen (F)'; document.body.classList.toggle('is-fs', on); const c = $('#s-fs'); if (c) c.checked = on; };
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); // never a grab or a stroke in a fight
    b.addEventListener('click', (e) => { e.stopPropagation(); SFX.click?.(); this.toggleFullscreen(); b.blur(); });
    this.fsSync = sync;
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync); window.addEventListener('resize', sync);
    document.body.appendChild(b); sync();
  }
  settings() {
    this.act('closeOver', () => this.over.innerHTML = '');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame" style="width:520px">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>Settings</h2><div class="sub">Sound, screen and gore</div>
      <div class="kv" style="grid-template-columns:160px 1fr">
        <div class="k">Master volume</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.volume}" id="s-vol">
        <div class="k">Music</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.music}" id="s-mus">
        <div class="k">Effects</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.sfx}" id="s-sfx">
        ${this.fsSupported() ? `<div class="k">Full screen</div><label class="fs-row"><input type="checkbox" id="s-fs" ${this.isFullscreen() ? 'checked' : ''}> <span>F key or the corner button</span></label>` : ''}
        <div class="k">Gore</div><select id="s-gore" class="btn" style="padding:6px"><option value="1">Full</option><option value="0.4">Reduced</option><option value="0">Off</option></select>
        <div class="k">Graphics</div><div><select id="s-gfx" class="btn" style="padding:6px"><option value="auto">Auto</option><option value="high">High</option><option value="low">Low (for slow computers)</option></select>
          <div class="gfx-note" id="s-gfx-note"></div></div>
      </div>
      <p style="color:var(--dim);font-style:italic;margin-top:18px">PARAXITICAL contains explicit dismemberment. Recommended for ages 18 and over.</p>
    </div></div>`;
    const bind = (id, k) => $('#' + id).addEventListener('input', (e) => { AUDIO[k] = +e.target.value; setVolumes(); });
    bind('s-vol', 'volume'); bind('s-mus', 'music'); bind('s-sfx', 'sfx');
    $('#s-fs')?.addEventListener('change', (e) => { if (e.target.checked !== this.isFullscreen()) this.toggleFullscreen(); });
    const gs = $('#s-gore'); gs.value = TUNE.gore >= 1 ? '1' : TUNE.gore > 0 ? '0.4' : '0';
    gs.addEventListener('change', (e) => { TUNE.gore = +e.target.value; });
    const gx = $('#s-gfx'), note = () => { $('#s-gfx-note').textContent = GFX.pref === 'auto' ? `Now: ${GFX.low ? 'Low' : 'High'}. Auto picks Low on slow computers, or when fights run slowly.` : GFX.low ? 'Lower resolution, no shadows or glow, fewer particles.' : 'Shadows, glow and full detail.'; };
    gx.value = GFX.pref; note();
    gx.addEventListener('change', (e) => { GFX.set(e.target.value); note(); });
  }

  howToPlay() {
    this.act('closeOver', () => this.over.innerHTML = '');
    const sp = SPELL_ORDER.map(s => `<div class="tnode"><div class="tn">${SPELL_ICON[s]}${SPELLS[s].name}</div><div class="tg">${SPELLS[s].gesture}</div><div class="tt">${SPELLS[s].desc}</div></div>`).join('');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>The Worm's Catechism</h2><div class="sub">You are a parasite in service of a god. You have 250 years.</div>
      <div class="kv">
        <div class="k">The gamble</div><div>Pick a world by its whispers, then a body by its omen. You only see faint truths.</div>
        <div class="k">Life essence</div><div>Your only currency. Possessing costs essence, riding a host costs essence every year, and you can wager essence on missions. At zero, you are dragged to eternal torment.</div>
        <div class="k">Missions</div><div>Your host fights on its own. You fight with your mind: the mouse is telekinesis. Win, and the Lord's favour grows.</div>
        <div class="k">Contracts</div><div>Optional bets on the Mission Board. Pay a card's stake, then win the way it asks (for example "Slam 3 foes to death"): you get the stake back with profit, and more favour. Fail, and the stake is lost.</div>
        <div class="k">Aging</div><div>Every mission costs years. Hosts grow, peak and decline, then die of age. No host lasts more than about 15 minutes of play. Leave a host in town, at the Black Well, for a partial refund.</div>
        <div class="k">The Decree</div><div>Reach the Lord's satisfaction thresholds to unlock Decree missions. Fulfil all three before year 250.</div>
        <div class="k">Growth</div><div>Gear from the Weaponsmith and Armourer dies with the host; the Apothecary's draughts last one mission. Worm XP buys spell tiers and passives that last the whole run. Finished runs unlock new parasites.</div>
      </div>
      <div class="section-h">Spells</div><div class="tree">${sp}</div>
      <p style="color:var(--dim);font-style:italic">C: Cocoon (once unlocked). Backtick (\`): developer tuning panel.</p>
    </div></div>`;
  }

  // ---------- run setup: parasite and decree ----------
  runSetup() {
    this.clear();
    const g = this.game;
    const fresh = (g.meta.newParasites || []).filter(id => g.meta.parasites.includes(id));
    let para = fresh[fresh.length - 1] || (g.meta.parasites.includes('vermis') ? 'vermis' : g.meta.parasites[0]); // the newest gift is offered first
    let dec = 'bells';
    // only one worm is known at first: nothing to choose, so go straight in
    if (g.meta.parasites.length <= 1) { this.app.startRun(para, dec); return; }
    const draw = () => {
      const pc = PARASITE_ORDER.map(id => {
        const P = PARASITES[id], un = g.meta.parasites.includes(id);
        const isNew = fresh.includes(id);
        return `<div class="para ${un ? '' : 'locked'} ${para === id ? 'sel' : ''} ${isNew ? 'is-new' : ''}" style="position:relative" ${un ? `data-act="para" data-arg="${id}"` : ''}>
          ${isNew ? '<span class="p-new">NEW</span>' : ''}${parasiteSVG(id)}<div class="pn">${un ? P.name : 'Unknown Parasite'}</div><div class="pw">${un ? P.where : '???'}</div>
          <div class="ps">${un ? P.style : ''}</div><div class="pu">${un ? '' : 'Unlock: ' + P.unlock}</div></div>`;
      }).join('');
      const dc = DECREES.map(d => {
        const un = g.meta.decrees.includes(d.id);
        return `<div class="dstep ${dec === d.id ? 'next' : ''}" ${un ? `data-act="dec" data-arg="${d.id}"` : ''} style="cursor:${un ? 'pointer' : 'default'};opacity:${un ? 1 : 0.4}">
          <div class="dn">${un ? d.name : 'Sealed Decree'}</div><div class="dd">${un ? d.steps.map(s => s.name).join(' · ') : d.unlock}</div></div>`;
      }).join('');
      this.root.innerHTML = `<div class="panel-wrap" style="background:rgba(0,0,0,.4)"><div class="panel frame">
        <button class="btn close" data-act="back">✕</button>
        <h2>Choose your parasite</h2><div class="sub">Each lives in a different part of the host, and gives the run its own shape.</div>
        <div class="para-grid">${pc}</div>
        <div class="section-h">The Decree</div><div class="decree-steps">${dc}</div>
        <div style="display:flex;justify-content:center;margin-top:22px"><button class="btn big green nudge" data-act="begin">▶ Play</button></div>
      </div></div>`;
    };
    this.act('para', (id) => { para = id; draw(); });
    this.act('dec', (id) => { dec = id; draw(); });
    this.act('back', () => this.title());
    this.act('begin', () => { g.meta.newParasites = []; g.saveMeta(); this.app.startRun(para, dec); });
    draw();
  }

  // ---------- the Lord speaks ----------
  lordSpeech(lines, done) {
    let i = 0;
    SFX.lord();
    const show = () => {
      this.over.innerHTML = `<div class="lord" data-act="lordNext"><div class="lord-eye">${eyeSVG(1)}</div><div class="lord-line">${[...lines[i]].map((c, k) => `<span class="ch" style="animation-delay:${k * 0.05}s">${esc(c)}</span>`).join('')}</div><div class="lord-hint">${TAP}</div></div>`;
      clearTimeout(this.autoT); const n0 = i; this.autoT = setTimeout(() => { if (i === n0 && this.over.querySelector('[data-act=lordNext]')) this.actions.lordNext(); }, lines[i].length * 50 + 4000); // December 18: a little slower
    };
    this.act('lordNext', () => {
      clearTimeout(this.autoT); i++;
      if (i >= lines.length) { this.over.innerHTML = ''; done && done(); }
      else { show(); if (Math.random() < 0.5) SFX.whisper(); }
    });
    show();
  }

  // ---------- the Lord's boons ----------
  // The eye opens over the hamlet and offers three gifts; the worm must take one. Repeats while boons are pending.
  boonChoice(done) {
    const g = this.game, r = g.run;
    if (!(r.boonsPending > 0)) { done && done(); return; }
    const offers = g.boonOffers();
    const card = (b, i) => {
      const B = BOONS[b.kind];
      const title = b.kind === 'relic' ? RELICS[b.relic].name : B.name;
      const what = b.kind === 'relic' ? RELICS[b.relic].desc + ' For the whole run.'
        : b.kind === 'essence' ? `+${b.amount} life essence, now.`
        : b.kind === 'youth' ? `${esc(g.host.name)} grows ${b.amount} years younger.`
        : `+${b.amount} worm XP, to spend in the Cathedral.`;
      const ic = b.kind === 'relic' ? (GLYPH[RELICS[b.relic].icon] || GLYPH.relic) : (GLYPH[B.icon] || GLYPH.favour);
      return `<div class="boon k-${b.kind}" data-act="boonTake" data-arg="${i}" style="--i:${i}"><div class="bo-ic">${ic}</div><div class="bo-n">${esc(title)}</div><div class="bo-d">${what}</div></div>`;
    };
    SFX.lord(); SFX.tithe?.();
    this.over.innerHTML = `<div class="lord boon-wrap"><div class="lord-eye">${eyeSVG(1)}</div>
      <div class="lord-line">${r.boonsTaken ? 'AGAIN YOU PLEASE ME. CHOOSE.' : 'YOU PLEASE ME, WORM. CHOOSE ONE GIFT.'}</div>
      <div class="boons">${offers.map(card).join('')}</div>
      <div class="bo-note">Gifts come each time you earn ${RULES.boonEvery} favour.</div></div>`;
    this.act('boonTake', (i) => {
      if (!g.takeBoon(offers[+i])) return;
      SFX.coin(); SFX.jackpot?.(1);
      this.over.innerHTML = '';
      this.refreshTown?.();
      this.boonChoice(done);
    });
  }

  // ---------- picture lessons ----------
  // The rules shown as small animated diagrams with a handful of words. Click to go on.
  teachCards(kinds, done) {
    const g = this.game, arrowR = '<div class="tc-arrow">➜</div>';
    const face = (k) => `<div class="tc-face" style="--k:${k}">${GLYPH.life(0.3 + k * 1.6)}</div>`;
    const C = {
      loop: ['HOW TO PLAY', `<div class="tc-row">${`<div class="tc-i">${planetSVG(WORLDS[0], 72)}<span>world</span></div>`}${arrowR}<div class="tc-i">${GLYPH.vigor}<span>body</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<span>fight</span></div>${arrowR}<div class="tc-i fav">${GLYPH.favour}<span>win</span></div></div>`],
      essence: ['GREEN FIRE', `<div class="tc-row"><div class="tc-i ess">${GLYPH.essence}<span>buy</span></div><div class="tc-i ess">${GLYPH.essence}<span>spend</span></div><div class="tc-i bad">${GLYPH.essence}<b class="tc-zero">0</b><span>dead</span></div></div>`],
      goal: ['KILL 3 BOSSES', this.goalTrack()],
      wager: ['CONTRACTS', `<div class="tc-row"><div class="tc-i ess tc-bet">${GLYPH.stake}<span>bet</span></div>${arrowR}<div class="tc-i">${SPELL_ICON.hurl}<b>3×</b><span>do it</span></div>${arrowR}<div class="tc-i fav">${GLYPH.favour}<b>×2</b><span>paid</span></div></div><div class="tc-note">✕ = ${GLYPH.essence}✕</div>`],
      aging: ['BODIES GET OLD', `<div class="tc-row tc-age">${face(0)}${arrowR}${face(0.5)}${arrowR}${face(1)}${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>dies</span></div></div><div class="tc-note">${GLYPH.hourglass} ${GLYPH.up}</div>`],
      advisors: ['THE DEAD KNOW', `<div class="tc-row"><div class="tc-adv">${advisorFace('mourner')}</div>${arrowR}<div class="tc-i">${GLYPH.life(1.6)}<b>†63</b><span>death</span></div><div class="tc-adv">${advisorFace('boneReader')}</div>${arrowR}<div class="tc-i">${GLYPH.vigor}<b>14</b><span>stats</span></div></div><div class="tc-note">${GLYPH.essence}</div>`],
      weaponsmith: ['WEAPONS', `<div class="tc-row"><div class="tc-i">${GLYPH.dmg}<b class="tc-up">${GLYPH.up}</b><span>hit</span></div><div class="tc-i">${GLYPH.vigor}<b class="tc-up">${GLYPH.up}</b><span>life</span></div></div><div class="tc-note">${GLYPH.skull} = ✕</div>`],
      ready: ['DANGER FOR YOU', `<div class="tc-row"><div class="tc-i"><span class="pready rd-safe">You'll manage</span><span>go</span></div><div class="tc-i"><span class="pready rd-fight">A real fight</span><span>careful</span></div><div class="tc-i bad"><span class="pready rd-deadly">Likely death</span><span>not yet</span></div></div><div class="tc-note">${GLYPH.vigor} + ⚔ + ${SPELL_ICON.grasp}</div>`],
      armourer: ['ARMOUR', `<div class="tc-row"><div class="tc-i">${GLYPH.shield}<b class="tc-up">${GLYPH.up}</b><span>guard</span></div><div class="tc-i">${GLYPH.vigor}<b class="tc-up">${GLYPH.up}</b><span>life</span></div></div><div class="tc-note">${GLYPH.skull} = ✕</div>`],
      apothecary: ['POTIONS', `<div class="tc-row"><div class="tc-i ess">${GLYPH.essence}<span>drink</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<b class="tc-up">${GLYPH.up}</b><span>one fight</span></div></div>`],
      leave: ['LEAVE A BODY', `<div class="tc-row">${face(0.8)}${arrowR}<div class="tc-i ess">${GLYPH.essence}<b>+40%</b><span>back</span></div>${arrowR}<div class="tc-i">${GLYPH.vigor}<span>new</span></div></div>`],
      lies: ['HINTS LIE', `<div class="tc-row"><div class="tc-i bad">${GLYPH.lie}<span>lies</span></div><div class="tc-i">${advisorFace('boneReader')}<span>truth</span></div></div>`],
      boss: ['BOSS', `<div class="tc-row"><div class="tc-i bad">${GLYPH.boss}<span>boss</span></div><div class="tc-i fav">${GLYPH.favour}<b>+favour</b><span>goal</span></div></div>`],
    };
    // the first fight's three steps, one idea each: the body fights, you are the worm, copy the green shape
    const mouse = `<svg viewBox="0 0 90 70"><path d="M14 56 Q30 10 76 18" stroke="#9dffb0" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="120" stroke-dashoffset="120"><animate attributeName="stroke-dashoffset" values="120;0;0" keyTimes="0;0.7;1" dur="1.6s" repeatCount="indefinite"/></path><g><path d="M0 0 L0 15 L4 11 L7 18 L10 16.5 L7 10 L12 10 Z" fill="#fff" stroke="#111" stroke-width="1.2"/><animateMotion path="M14 56 Q30 10 76 18" dur="1.6s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.7;1" calcMode="linear"/></g></svg>`;
    C.howHost = ['1 · THE BODY FIGHTS BY ITSELF', `<div class="tc-row"><div class="tc-i">${GLYPH.vigor}<span>your body</span></div>${arrowR}<div class="tc-i">${GLYPH.might}<span>swings on its own</span></div>${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>foes</span></div></div><div class="tc-say">You never click to attack. The body does that.</div>`];
    C.howWorm = ['2 · YOU ARE THE WORM INSIDE', `<div class="tc-row"><div class="tc-i ess">${mouse}<span>your mouse / finger</span></div>${arrowR}<div class="tc-i ess">${SPELL_ICON.grasp}<span>draws spells</span></div></div><div class="tc-say">Drawing shapes over foes is how you fight.</div>`];
    C.howCopy = ['3 · COPY THE GREEN SHAPE', `<div class="tc-row"><div class="tc-i">${spellScene('grasp')}</div><div class="tc-i ess tc-gest">${gestureSVG('grasp', true)}<span>do the same</span></div></div><div class="tc-say">A green hand shows each spell over a foe. Copy it with your mouse.</div>`];
    C.years = ['TIME IS THE PRICE', `<div class="tc-row"><div class="tc-i">${GLYPH.might}<span>a job</span></div>${arrowR}<div class="tc-i">${GLYPH.hourglass}<b>−3</b><span>years pass</span></div>${arrowR}<div class="tc-i">${GLYPH.vigor}<span>the body ages</span></div></div><div class="tc-row"><div class="tc-i">${GLYPH.hourglass}<b>0</b><span>years left</span></div>${arrowR}<div class="tc-i bad">${GLYPH.skull}<span>the Lord ends the run</span></div></div><div class="tc-say">Every job costs years: easy ones few, hard ones many. Kill the 3 great ones before the years run out.</div>`];
    // the abstract rules play as little scenes instead of icon rows
    C.tower = ['THE TOWER', ''];
    const SC = { tower: 'climb → cash out', essence: 'kill → fire → body', goal: 'win → boss → kill', aging: 'old → dead', wager: 'bet more, win more', advisors: 'ghosts see death' };
    for (const k in SC) if (C[k]) C[k][1] = `${lessonScene(k)}<div class="tc-cap">${SC[k]}</div>`;
    let i = 0;
    const show = () => {
      const [t, body] = C[kinds[i]] || ['', ''];
      this.over.innerHTML = `<div class="lord tcard-wrap" data-act="tcNext"><div class="lord-eye small">${eyeSVG(1)}</div><div class="tcard"><div class="tc-t">${t}</div>${body}</div><div class="lord-hint">${TAP}</div></div>`;
      clearTimeout(this.autoT); const n0 = i; this.autoT = setTimeout(() => { if (i === n0 && this.over.querySelector('[data-act=tcNext]')) this.actions.tcNext(); }, 7000);
    };
    this.act('tcNext', () => { clearTimeout(this.autoT); i++; if (i >= kinds.length) { this.over.innerHTML = ''; done && done(); } else show(); });
    SFX.lord();
    show();
  }

  // the story is over: a full-screen beat so no one mistakes the opening for their own fight
  // asked at the start of every run: the tutorial plays unless the player skips it
  tutorialChoice(done) {
    this.clear();
    SFX.lord();
    this.over.innerHTML = `<div class="lord tut-choice"><div class="yt-k">A new run</div><div class="yt-t">PARAXITICAL</div>
      <div class="yt-s">The tutorial is played inside your real run.</div>
      <div class="tc-btns"><button class="btn big green" data-act="tutPlay">▶ Play with tutorial</button><button class="btn" data-act="tutSkip">Play without tutorial</button></div></div>`;
    this.act('tutPlay', () => { this.over.innerHTML = ''; done(true); });
    this.act('tutSkip', () => { this.over.innerHTML = ''; done(false); });
  }
  yourTurn(done) {
    SFX.lord();
    this.over.innerHTML = `<div class="lord your-turn" data-act="ytNext"><div class="yt-k">That was a story</div><div class="yt-t">NOW IT'S YOUR TURN</div><div class="yt-s">You start as a small worm in a weak body. Grow into that.</div><div class="lord-hint">${TAP}</div></div>`;
    clearTimeout(this.autoT); this.autoT = setTimeout(() => this.actions.ytNext?.(), 6000);
    this.act('ytNext', () => { clearTimeout(this.autoT); if (!this.over.querySelector('.your-turn')) return; this.over.innerHTML = ''; done && done(); });
  }
  // a big "you got something new" card: what it is and what it does for you, in a line or two
  powerPopup(o, done) {
    SFX.lord(); SFX.jackpot?.(1);
    const list = Array.isArray(o) ? o : [o];
    let i = 0;
    const show = () => {
      const p = list[i];
      this.over.innerHTML = `<div class="lord power-pop" data-act="ppNext"><div class="pp-k">${esc(p.kicker || 'NEW POWER UNLOCKED')}</div>
        <div class="pp-ic">${p.icon || ''}</div><div class="pp-t">${esc(p.title)}</div>
        ${(p.lines || []).map(l => `<div class="pp-l">${l}</div>`).join('')}<div class="lord-hint">${TAP}</div></div>`;
    };
    this.act('ppNext', () => { i++; if (i >= list.length) { this.over.innerHTML = ''; done && done(); } else show(); });
    show();
  }

  // ---------- the Tower ----------
  // the Tower's door: the rules as a picture, then climb
  panelTower() {
    const g = this.game;
    this.panel(`<h2>${GLYPH.tower} The Tower</h2>
      <div class="tw-panel">${lessonScene('tower')}
        <div class="tw-rules">
          <div><span>${GLYPH.up}</span><b>Climb</b></div>
          <div><span>${GLYPH.hourglass}</span><b>+1</b><small>year a floor</small></div>
          <div class="rel"><span>${GLYPH.relic}</span><b>×5</b><small>relic each 5</small></div>
          <div class="bad"><span>${GLYPH.skull}</span><b>✕</b><small>die = lose all</small><small>shut 5 years</small></div>
        </div>
        <button class="btn red big nudge" data-act="tower">${GLYPH.up} Climb</button>
      </div>`, false);
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
  }

  towerDoor() {
    const g = this.game;
    return g.towerOpen() ? `<div class="tower-door frame" data-act="tower" title="Climb floor after floor. Each floor ages the host 1 year. Cash out between floors. If the host dies in the Tower, the pot is lost.">
          <span class="td-ic">${GLYPH.tower}</span><div class="td-t">The Tower</div>
          <div class="td-i"><span>${GLYPH.hourglass}<b>1</b><small>per floor</small></span><span>${GLYPH.skull}${GLYPH.up}<small>harder</small></span><span class="rel">${GLYPH.relic}<small>every 5</small></span><span class="bad">${GLYPH.skull}<b>=</b>${GLYPH.essence}<b>✕</b><small>die: lose pot</small></span></div>
        </div>` : '';
  }
  relicChip(k) { const d = RELICS[k]; return `<span class="relic-chip" title="${esc(d.name)}: ${esc(d.desc)}">${GLYPH[d.icon] || GLYPH.relic}<b>${esc(d.name)}</b></span>`; }
  towerFloors(done, next) {
    return `<div class="t-floors">${Array.from({ length: TOWER.floors }, (_, i) => { const n = i + 1; return `<i class="${n <= done ? 'done' : n === next ? 'next' : ''} ${n % TOWER.relicEvery === 0 ? 'rel' : ''}">${n % TOWER.relicEvery === 0 ? GLYPH.relic : n}</i>`; }).join('')}</div>`;
  }
  towerBreak(rep, onClimb, onCash) {
    const g = this.game, t = g.run.tower, h = g.host, next = t.floor + 1, p = g.towerPrize(next);
    const life = h.lifespan, left = Math.max(0, life - h.age);
    const pot = `<div class="t-pot"><div class="tp-i ess">${GLYPH.essence}<b>${t.le}</b></div><div class="tp-i xp">${GLYPH.xp}<b>${t.xp}</b></div>${t.relics.map(k => this.relicChip(k)).join('')}</div>`;
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame tower-panel">
      <h2>${GLYPH.tower} Floor ${t.floor} cleared</h2>
      ${rep?.relic ? `<div class="t-new">${GLYPH.relic} ${this.relicChip(rep.relic)}</div>` : ''}
      ${this.towerFloors(t.floor, next)}
      <div class="t-cols">
        <div class="t-col"><div class="t-lab">The pot</div>${pot}<div class="t-warn">${GLYPH.skull} host dies → pot lost</div></div>
        <div class="t-col"><div class="t-lab">${esc(h.name)}</div>
          <div class="t-hp"><span>${GLYPH.vigor}</span><div class="bar"><i style="width:${Math.round(t.hpFrac * 100)}%"></i></div></div>
          <div class="t-hp"><span>${GLYPH.hourglass}</span><b>${h.age}</b><small>of ~${life}</small></div>
        </div>
      </div>
      <div class="t-btns">
        <button class="btn big" data-act="tCash">${GLYPH.essence} Cash out</button>
        <button class="btn red big" data-act="tClimb">${GLYPH.up} Floor ${next} <small>${GLYPH.hourglass}+1 · ${GLYPH.essence}+${p.le}${p.relic ? ' · ' + GLYPH.relic : ''}</small></button>
      </div>
    </div></div>`;
    this.act('tClimb', () => { this.over.innerHTML = ''; onClimb(); });
    this.act('tCash', () => { this.over.innerHTML = ''; onCash(); });
  }
  towerEnd(won, t, done) {
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="tEnd"><div class="tcard">
      <div class="tc-t">${won ? 'YOU CARRY IT DOWN' : 'THE TOWER KEEPS IT ALL'}</div>
      <div class="tc-row ${won ? '' : 'lost'}"><div class="tc-i">${GLYPH.tower}<b>${t.floor}</b><span>floors</span></div><div class="tc-i ess">${GLYPH.essence}<b>${won ? '+' : '✕ '}${t.le}</b><span>essence</span></div><div class="tc-i">${GLYPH.xp}<b>${won ? '+' : '✕ '}${t.xp}</b><span>XP</span></div>${t.relics.map(k => `<div class="tc-i fav">${GLYPH[RELICS[k].icon] || GLYPH.relic}<b>${won ? '' : '✕ '}${esc(RELICS[k].name)}</b><span>${esc(RELICS[k].desc)}</span></div>`).join('')}</div>
    ${won ? '' : `<div class="tw-shut">${GLYPH.lock}${GLYPH.tower}<b>5</b>${GLYPH.hourglass}</div>`}</div><div class="lord-hint">${TAP}</div></div>`;
    this.act('tEnd', () => { this.over.innerHTML = ''; done(); });
  }

  // right after a gift is learned: the gesture played big over a foe, one word, then back to town
  spellDemo(s, done) {
    const WORD = { grasp: 'HOLD', hurl: 'HOLD, FLICK', ground: 'SWIPE DOWN', vortex: 'CIRCLE', rend: 'HOLD + SHAKE', leech: 'SWIPE UP', sever: 'SLASH', boil: 'CLICK ×5', smite: 'ZIGZAG', puppet: 'SPIRAL' };
    const foe = `<svg class="sd-foe" viewBox="0 0 40 80"><circle cx="20" cy="12" r="9" fill="#3a2a22"/><path d="M8 26 Q20 20 32 26 L30 56 L26 78 H22 L20 60 L18 78 H14 L10 56 Z" fill="#3a2a22"/></svg>`;
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="sdNext"><div class="tcard sdemo">
      <div class="tc-t"><span class="sd-ic">${SPELL_ICON[s] || ''}</span>${esc(SPELLS[s].name)}</div>
      <div class="sd-stage">${foe}<div class="sd-ghost">${gestureSVG(s, true)}</div></div>
      <div class="sd-word">${WORD[s] || ''}</div>
    </div><div class="lord-hint">${TAP}</div></div>`;
    SFX.lord();
    clearTimeout(this.autoT); this.autoT = setTimeout(() => this.actions.sdNext?.(), 6000);
    this.act('sdNext', () => { clearTimeout(this.autoT); this.actions.sdNext = null; this.over.innerHTML = ''; done && done(); });
  }

  // ---------- top plaques ----------
  plaques(extra = '') {
    const r = this.game.run;
    return `<div class="stat-plaques">
      <div class="sp plaque" title="Life essence: your money and your life"><span class="flame"></span><b>${Math.round(r.le)}</b></div>
      <div class="sp plaque" title="Years left in the run. Every job spends years (easy few, hard many) and your body ages with them. At 0 the Lord ends the run: kill the 3 great ones first.">${GLYPH.hourglass}<b>${Math.max(0, RULES.runYears - Math.floor(r.year))}</b><span style="color:var(--bone2)">years left</span></div>
      ${extra}</div>`;
  }

  // ---------- star chart ----------
  chart(offers) {
    this.clear();
    const g = this.game;
    this.act('world', (i) => this.app.chooseWorld(+i));
    this.act('ledger', () => this.panelLedger());
    this.act('worm', () => this.panelWorm());
    const lies = g.gate('lies');
    // a world is its picture, its name and what its people are like: icons, not sentences
    const cards = offers.map((o, i) => {
      const w = WORLDS.find(x => x.id === o.id);
      return `<div class="world-card frame ${i === 0 && this.game.run?.tutorial ? 'nudge' : ''}" data-act="world" data-arg="${i}" title="${esc(w.lore)}">
        <div class="planet">${planetSVG(w)}</div>
        <div class="world-name">${w.name}</div><div class="world-epithet">${w.epithet}</div>
        <div class="gtiles wt">${o.whispers.map(wh => whisperTile(wh.attr, wh.text + (lies ? ' (whispers can lie)' : ''))).join('')}${tile(beard((w.life[0] + w.life[1]) / 2), lifeLevel((w.life[0] + w.life[1]) / 2), { key: "life", tip: `They live ${w.life[0]} to ${w.life[1]} years`, num: `${w.life[0]}–${w.life[1]}`, cls: 'k-life' })}</div>
        <div class="world-meta"><span class="gcost" title="Rough price of a body here">${GLYPH.essence}~${o.cost}</span></div>
      </div>`;
    }).join('');
    this.root.innerHTML = `<div class="screen">
      <div class="topbar"><div class="brand">PARAXITICAL</div>${this.plaques()}</div>
      <div class="screen-title" style="top:80px"><span class="t parchment" style="font-size:44px">Pick a world</span></div>
      <div class="chart" style="top:160px">${cards}</div>
      <div class="keyhints"><span class="legend">${lies ? `<span class="lg">${GLYPH.lie} Some whispers lie</span>` : ''}<span class="lg"><span class="arw good"><svg viewBox="0 0 12 8"><path d="M1 7 L6 1 L11 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> good</span><span class="lg"><span class="arw bad"><svg viewBox="0 0 12 8"><path d="M1 1 L6 7 L11 1" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> bad</span></span><span><button class="btn" data-act="worm">Worm</button>&nbsp;<button class="btn" data-act="ledger">Goal</button></span></div>
    </div>`;
  }

  // ---------- vessel selection ----------
  vessel(offer, cands) {
    this.clear();
    const g = this.game, w = WORLDS.find(x => x.id === offer.id);
    let sel = 0;
    let speech = { who: null, text: '' };
    // picking a card only moves the highlight; the screen itself stays put
    const select = (i) => {
      sel = i;
      this.root.querySelectorAll('.vcard').forEach((c, k) => c.classList.toggle('sel', k === sel));
      const pb = this.root.querySelector('[data-act=possess] .pn'); if (pb) pb.textContent = cands[sel].title;
      const gl = this.root.querySelector('[data-act=possess] .gl'); if (gl) gl.innerHTML = goLabel();
    };
    // nothing affordable: the Go button offers the last chance (all the essence for a body at least half paid for)
    const goLabel = () => { const c = cands[sel], le = g.run.le;
      return g.lastChance(c, cands) ? `▶ Last chance: give all <span class="flame"></span> ${le}` : le < c.cost ? '✕ Too dear' : '▶ Go'; };
    this.act('selc', (i) => { if (+i !== sel) { select(+i); } });
    this.act('consult', (arg) => {
      const [ci, id] = arg.split(':');
      const text = g.consult(cands[+ci], id);
      if (!text) { this.toast('Not enough life essence'); SFX.deny(); return; }
      SFX.whisper(); SFX.coin();
      speech = { who: id, text: `${cands[+ci].title}: ${text}` };
      // refresh only the consulted card and the advisors' words, then highlight it
      const card = this.root.querySelectorAll('.vcard')[+ci];
      if (card) { const t = document.createElement('div'); t.innerHTML = cardHtml(cands[+ci], +ci); const n = t.firstElementChild; n.classList.add('noanim', 'revealed'); card.replaceWith(n); }
      const strip = this.root.querySelector('.advisors-strip'); if (strip) strip.innerHTML = advStripHtml();
      this.refreshPlaques?.();
      select(+ci);
    });
    this.act('possess', () => this.app.possess(cands[sel]));
    this.act('backChart', () => this.app.backToChart());
    const lifeMid = (w.life[0] + w.life[1]) / 2;
    const advBtns = (i) => !g.isOpen('advisors') ? '' : Object.keys(ADVISORS).map(id => {
      const un = g.advisorUnlocked(id);
      return un ? `<button class="btn advb" data-act="consult" data-arg="${i}:${id}" title="${esc(ADVISORS[id].name + ': ' + ADVISORS[id].desc)}"><span class="af">${advisorFace(id)}</span><span>${GLYPH.essence}${g.advisorCost(id)}</span></button>` : '';
    }).join('');
    const cardHtml = (h, i) => {
        const img = portrait(h, w);
        const C = CLASSES[h.archetype];
        // each stat is an icon with arrows; a hidden one is a guess, drawn faint with a question mark
        // only what stands out: a stat near the average is left off to keep the card simple
        const stats = STAT_KEYS.map(k => {
          const known = h.revealed[k];
          const [lo, hi] = known ? [h.stats[k], h.stats[k]] : statEstimate(h, k);
          if (level((lo + hi) / 2) === 0) return '';
          return tile(GLYPH[k], level((lo + hi) / 2), { good: k !== 'will', guess: !known, num: known ? h.stats[k] : '', tip: known ? "" : `a guess: ${lo}–${hi}`, cls: "k-" + k, key: k });
        }).join('');
        const fateAge = h.fate.cause === 'age' ? h.lifespan : h.fate.age;
        const lifeEst = h.knowsFate ? fateAge : lifeMid;
        const life = lifeLevel(lifeEst) === 0 ? '' : tile(beard(lifeEst), lifeLevel(lifeEst), { guess: !h.knowsFate, num: h.knowsFate ? '†' + fateAge : '', tip: h.knowsFate ? `dies at ${fateAge}` : 'lifespan unknown', cls: 'k-life', key: 'life' });
        // the life line: how much of their life is already spent
        const spent = Math.min(100, h.age / lifeEst * 100);
        const chips = [
          ...h.revealedTraits.map(t => `<span class="chip ${TRAITS[t].good ? 'good' : 'bad'}" title="${esc(TRAITS[t].desc)}">${TRAITS[t].name}</span>`),
          ...(h.knowsAffinity ? [`<span class="chip good" title="Best mission">▲ ${MISSION_TYPES[h.affinity.best].label}</span>`, `<span class="chip bad" title="Worst mission">▼ ${MISSION_TYPES[h.affinity.worst].label}</span>`] : []),
        ].join('');
        return `<div class="vcard ${sel === i ? 'sel' : ''}" data-act="selc" data-arg="${i}">
          <div class="vportrait"><div class="halo"></div><div class="spires">${spiresSVG()}</div><img src="${img}" alt=""><div class="vclass" title="${C.name}: ${C.desc}">${GLYPH[C.icon]}<span>${C.name}</span></div></div>
          <div class="vinfo parchment">
            <div class="vhead"><div class="vt" title="${esc(h.title)}">${esc(h.name)}</div><div class="vcost" title="Essence to possess this body">${GLYPH.essence}${h.cost}</div></div>
            <div class="gtiles">${stats || life ? stats + life : '<span class="g-avg">An ordinary body</span>'}</div>
            <div class="lifeline ${h.knowsFate ? '' : 'est'}" title="Age ${h.age}${h.knowsFate ? `, dies at ${fateAge}` : ''}"><span class="la">${GLYPH.hourglass}${h.age}</span><div class="lb"><i style="width:${spent}%"></i></div><span class="ld">${h.knowsFate ? '†' + fateAge : '†?'}</span></div>
            ${chips ? `<div class="chips">${chips}</div>` : ''}
            <div class="vadv">${advBtns(i)}</div>
          </div>
        </div>`;
    };
    // the advisors say what they reveal with pictures; their answer replaces it once paid
    const REVEALS = { boneReader: [GLYPH.might, GLYPH.vigor, GLYPH.wits], chronicler: [GLYPH.lock], mourner: [GLYPH.life(1.6), GLYPH.skull], augur: [GLYPH.boss] };
    const SHORT = { boneReader: 'True stats', chronicler: 'A hidden trait', mourner: 'When they die', augur: 'Best and worst mission' };
    const advStripHtml = () => Object.keys(ADVISORS).map(id => {
        const un = g.advisorUnlocked(id);
        const said = speech.who === id ? `<div class="aq">${esc(speech.text)}</div>` : un ? `<div class="arev">${REVEALS[id].join('')}<span>${SHORT[id]}</span></div>` : `<div class="arev">${GLYPH.lock}<span>${ADVISORS[id].unlockAt} missions</span></div>`;
        return `<div class="adv ${un ? '' : 'locked'} ${id === 'mourner' ? 'mourner' : ''}"><div class="face">${advisorFace(id)}</div><div><div class="an">${ADVISORS[id].name}</div>${said}</div></div>`;
      }).join("");
    const draw = () => {
      const cardsHtml = cands.map((h, i) => cardHtml(h, i)).join("");
      const advStrip = advStripHtml();
      this.root.innerHTML = `<div class="vessel">
        <div class="vines">${vinesSVG()}</div>
        <div class="topbar"><div class="brand">PARAXITICAL</div><div id="v-plaques">${this.plaques()}</div></div>
        <div class="screen-title"><span class="t parchment" style="font-size:44px">Pick a body</span></div>
        <div class="world-panel">
          <div class="wp-head frame"><div><div class="small">SELECTED WORLD</div><div class="name">${w.name}</div><div class="meta">${w.epithet}</div></div><div class="seal">${w.name[0]}</div></div>
          <div class="planet wp-planet">${planetSVG(w)}</div>
          <div class="wp-list frame"><div class="gtiles wt">${offer.whispers.map(wh => whisperTile(wh.attr, wh.text)).join('')}${tile(beard(lifeMid), lifeLevel(lifeMid), { key: "life", num: `${w.life[0]}–${w.life[1]}`, tip: `They live ${w.life[0]} to ${w.life[1]} years`, cls: 'k-life' })}</div></div>
        </div>
        <div class="cards">${cardsHtml}</div>
        <div class="advisors-strip frame" ${g.isOpen("advisors") ? "" : "style=\"display:none\""}><div class="adv-label plaque">Advisors</div>${advStrip}</div>
        <div class="keyhints"><span><button class="btn" data-act="backChart">← World</button></span><span><button class="btn green big ${g.run.tutorial ? "nudge" : ""}" data-act="possess"><span class="gl">${goLabel()}</span> <span class="pn" style="display:none">${esc(cands[sel].title)}</span></button></span></div>
      </div>`;
    };
    this.refreshPlaques = () => { const p = this.root.querySelector('#v-plaques'); if (p) p.innerHTML = this.plaques(); };
    this.vesselKeys = (k) => { if (k === 'enter') this.actions.possess(); if (k === 'q' || k === 'escape') this.actions.backChart(); if (k === 'arrowleft') select((sel + 2) % 3); if (k === 'arrowright') select((sel + 1) % 3); };
    draw();
  }

  possessText(h, portrait = false) {
    this.clear();
    const pic = portrait && ART.has('portrait_' + h.archetype) ? `<div class="possess-pic"><img src="${ART.get('portrait_' + h.archetype)}" alt=""><div class="pp-glow"></div></div>` : '';
    this.root.innerHTML = `<div class="screen pass">${pic}<div class="wave-text show" style="top:22%;font-size:34px">YOU ARE ${esc(h.name.toUpperCase())}</div></div>`;
  }

  // ---------- age, drawn ----------
  // the life the host has (always known since December 18; older saves may still hold a guess from its world)
  lifeOf(h) {
    const w = WORLDS.find(x => x.id === h.worldId) || this.game.world;
    if (h.knowsFate) return { age: h.fate.cause === 'age' ? h.lifespan : h.fate.age, known: true };
    return { age: Math.round((w.life[0] + w.life[1]) / 2), known: false };
  }
  // a body greys and yellows as it nears its end
  ageFilter(h) { const k = Math.min(1, Math.max(0, (h.age / this.lifeOf(h).age - 0.45) / 0.55)); return `grayscale(${(k * 0.85).toFixed(2)}) sepia(${(k * 0.45).toFixed(2)}) brightness(${(1 - k * 0.15).toFixed(2)})`; }
  ageBar(h) {
    const L = this.lifeOf(h), spent = Math.min(100, h.age / L.age * 100);
    return `<div class="lifeline dark ${L.known ? '' : 'est'} ${spent > 80 ? 'late' : ''}" title="${L.known ? `Age ${h.age}. Dies at ${L.age}.` : `Age ${h.age}. A guess from their world.`}"><span class="la">${beard(L.age)}${h.age}</span><div class="lb"><i style="width:${spent}%"></i></div><span class="ld">${L.known ? '†' + L.age : '†?'}</span></div>`;
  }

  // ---------- town ----------
  // The hamlet: one painted place, every building visible, click to enter.
  town() {
    this.clear();
    const g = this.game, h = g.host, w = g.world;
    this.act('tab', (t) => this.openTab(t));
    this.act('leave', () => this.confirmLeave());
    // the painting and where its places are come from assets/town/*-layout.json (see docs/town-art-spec.md);
    // the words are the game's own. Without a layout file the built-in one for the first painting is used.
    const LAY = ART.townLayout || DEFAULT_TOWN;
    const art = LAY.image || ART.get('hamlet') || 'assets/bg/hamlet.png';
    const TXT = {
      leave: ['The Black Well', 'Leave this body'], missions: ['Mission Board', 'Fight'], worm: ['Cathedral of the Lord', 'Grow the worm: spells and passives'],
      weaponsmith: [SELLERS.weaponsmith.name, SELLERS.weaponsmith.verb], armourer: [SELLERS.armourer.name, SELLERS.armourer.verb], apothecary: [SELLERS.apothecary.name, SELLERS.apothecary.verb],
      advisors: ['Advisor Shrine', 'Pay the dead for truths'], ledger: ['The Scriptorium', 'Your goal'],
    };
    // the 3D hamlet (scenes.js buildTown3D): the places are where its buildings fall on screen, back ones first
    const T3 = SCENE.kind === 'town3d' ? townRects() : null;
    const SPOTS = T3 ? ['worm', 'apothecary', 'weaponsmith', 'armourer', 'missions', 'leave'].filter(id => T3[id] && !g.constructor.HIDDEN?.has(id)).map(id => ({ id, ...T3[id], name: TXT[id][0], verb: TXT[id][1] }))
      : Object.entries(LAY.spots).filter(([id]) => TXT[id] && !g.constructor.HIDDEN?.has(id)).map(([id, p]) => ({ id, l: p.rect[0], t: p.rect[1], w: p.rect[2], h: p.rect[3], lx: p.label[0], ly: p.label[1], name: TXT[id][0], verb: TXT[id][1] }));
    const TW = T3?.tower ? { rect: [T3.tower.l, T3.tower.t, T3.tower.w, T3.tower.h], label: [T3.tower.lx, T3.tower.ly], drawn: false } : LAY.tower || DEFAULT_TOWN.tower;
    const crop = (s) => T3 ? '' : `background-image:url('${art}');background-size:${10000 / s.w}% ${10000 / s.h}%;background-position:${s.l / (100 - s.w || 1) * 100}% ${s.t / (100 - s.h || 1) * 100}%`;
    // tutorial: places the worm doesn't need yet stay shut in fog; newly opened ones pulse until used
    const TAG = { missions: 'Fight', worm: 'Learn', weaponsmith: 'Weapons', armourer: 'Armour', apothecary: 'Potions', advisors: 'Ask', ledger: 'Goal', leave: 'Leave', host: 'Body' };
    // the one place to go next, on the first run: a big bouncing arrow
    const open = (id) => g.isOpen(id), coach = (id) => g.needsCoach(id);
    const spots = SPOTS.map(s => open(s.id)
      ? `<div class="hspot ${coach(s.id) ? 'coach' : ''}" data-act="tab" data-arg="${s.id}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%;${crop(s)}"></div>
      <div class="hlabel ${coach(s.id) ? 'coach' : ''}" id="hl-${s.id}" style="left:${s.lx}%;top:${s.ly}%"><div class="hn plaque">${g.run.tutorial ? TAG[s.id] : s.name}</div><div class="hv" ${g.run.tutorial ? "style=\"display:none\"" : ""}>${coach(s.id) ? TAG[s.id] : s.verb}</div></div>`
      : `<div class="hshut" data-id="${s.id}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%"></div>`).join('');
    // the Tower: its own building, open from year 10, shut for a while after a death inside
    const tWait = g.towerWait(), tOpen = tWait === 0;
    const towerSpot = `<div class="tower-spot ${tOpen ? 'open' : 'shut'}" data-act="towerSpot" data-tip="${tOpen ? 'Climb for big prizes' : `Opens in ${tWait} years`}" style="left:${TW.rect[0]}%;top:${TW.rect[1]}%;width:${TW.rect[2]}%;height:${TW.rect[3]}%">${TW.drawn === false ? '' : towerArt(tOpen)}${tOpen ? '' : `<div class="tw-wait">${GLYPH.lock}<b>${tWait}</b>${GLYPH.hourglass}</div>`}</div>
      <div class="hlabel tower-label" style="left:${TW.label[0]}%;top:${TW.label[1]}%"><div class="hn plaque">${g.run.tutorial ? 'Tower' : 'The Tower'}</div></div>`;
    requestAnimationFrame(() => this.fitLabels()); document.fonts?.ready.then(() => this.fitLabels()); setTimeout(() => this.fitLabels(), 1300); // again once the title font has loaded and the painting has settled
    this.act('towerSpot', () => { if (g.towerWait() > 0) { SFX.fizzle?.(); const el = this.root.querySelector('.tower-spot'); el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake'); return; } this.panelTower(); });
    const navBtn = (id, label) => open(id) ? `<button class="${coach(id) ? 'coach' : ''}" data-act="tab" data-arg="${id}">${label}</button>` : '';
    const img = portrait(h, w, g.run.parasite);
    this.root.innerHTML = `<div class="hamlet-wrap ${T3 ? 'h3d-wrap' : ''}"><div class="hamlet ${T3 ? 'h3d' : ''} ${SPOTS_DEBUG ? 'spots-debug' : ''}" style="${T3 ? '' : `background-image:url('${art}');aspect-ratio:${LAY.width || 1672} / ${LAY.height || 941}`}">
        <div class="h-eye"></div><div class="h-fog"></div><div class="h-fog b"></div>
        ${T3 ? towerSpot : ''}
        ${spots}
        ${T3 ? '' : Object.entries(LAY.signs || {}).filter(([id]) => open(id)).map(([id, [x, y]]) => `<div class="shop-sign" style="left:${x}%;top:${y}%"><svg viewBox="0 0 54 54">${SHOP_SIGN[id] || ''}</svg></div>`).join('')}
        ${T3 ? '' : towerSpot}
      </div></div>
      <div class="screen pass">
      <div class="topbar"><div class="brand">PARAXITICAL</div><div class="stat-plaques" id="town-plaques"></div></div>
      <div class="place-name">${w.name.toUpperCase()} — ${w.epithet.toUpperCase()}</div>
      ${open("host") ? "" : "<!--"}<div class="host-card frame ${coach("host") ? "coach" : ""}" data-act="tab" data-arg="host" style="pointer-events:auto"><div class="hc-img"><img src="${img}" alt="" style="filter:${this.ageFilter(h)}"></div><div><div class="hc-n">${esc(h.name)} <span class="hc-cls" title="${CLASSES[h.archetype].name}: ${CLASSES[h.archetype].desc}">${GLYPH[CLASSES[h.archetype].icon]}</span></div><div id="hc-age">${this.ageBar(h)}</div></div></div>${open("host") ? "" : "-->"}
      <div class="town-nav" style="pointer-events:auto">
        ${navBtn("host", "☩ Host")}
        ${navBtn("missions", "✠ Missions")}
        ${Object.keys(SELLERS).map(k => navBtn(k, `${SELLERS[k].icon} ${SELLERS[k].short}`)).join('')}
        ${navBtn("advisors", "☉ Advisors")}
        ${navBtn("worm", "〰 Cathedral")}
        ${tOpen ? `<button data-act="towerSpot">▲ Tower</button>` : ""}
        ${navBtn("ledger", "✠ Goal")}
      </div>
      ${open("leave") ? `<button class="leave-btn ${coach("leave") ? "coach" : ""}" style="pointer-events:auto" data-act="leave">Leave this body</button>` : ""}
    </div>`;
    this.refreshTown();
    if (T3) { // hovering a place lights its building
      this.root.querySelectorAll('.hspot').forEach(el => { el.addEventListener('mouseenter', () => townHover(el.dataset.arg, true)); el.addEventListener('mouseleave', () => townHover(el.dataset.arg, false)); });
      const ts = this.root.querySelector('.tower-spot');
      ts?.addEventListener('mouseenter', () => townHover('tower', tOpen)); ts?.addEventListener('mouseleave', () => townHover('tower', false));
      this.town3dSpots = SPOTS;
    }
    this.placeNudge = () => this.nudge(SPOTS);
    this.placeNudge();
    if (SPOTS_DEBUG) {
      const H = this.root.querySelector('.hamlet'), out = document.createElement('div'); out.className = 'spots-readout'; this.root.appendChild(out);
      for (const sp of [...SPOTS, { id: 'tower', l: TW.rect[0], t: TW.rect[1], w: TW.rect[2], h: TW.rect[3], lx: TW.label[0], ly: TW.label[1] }]) {
        H.insertAdjacentHTML('beforeend', `<div class="spot-box" style="left:${sp.l}%;top:${sp.t}%;width:${sp.w}%;height:${sp.h}%"><b>${sp.id}</b></div><div class="spot-dot" style="left:${sp.lx}%;top:${sp.ly}%"></div>`);
      }
      H.addEventListener('mousemove', (e) => { const r = H.getBoundingClientRect(); out.textContent = `x ${((e.clientX - r.left) / r.width * 100).toFixed(1)}%  y ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`; });
    }
  }
  // First run: one big arrow over the place to go next, with a line saying why. Moved (not rebuilt) when a panel closes.
  nudge(SPOTS) {
    const g = this.game, H = this.root.querySelector('.hamlet');
    if (!H) return;
    H.querySelectorAll('.nudge-arrow, .nudge-tip').forEach(e => e.remove());
    if (!g.run.tutorial) return;
    const coach = (id) => g.needsCoach(id), open = (id) => g.isOpen(id);
    const shop = ['weaponsmith', 'armourer', 'apothecary'].find(coach);
    const learn = open('worm') && Object.keys(SKILL_TREE).some(k => g.skillState(k) === 'ready');
    const id = shop || (learn ? 'worm' : 'missions');
    const s = SPOTS.find(x => x.id === id); if (!s) return;
    const tip = shop ? `New: ${SELLERS[shop].name}. Buy the piece marked BEST BUY.`
      : learn ? 'You have enough XP: learn a new gift.' : 'Ready. Pick your next fight.';
    H.insertAdjacentHTML('beforeend', `<div class="nudge-arrow" style="left:${s.lx}%;top:${s.ly}%"></div><div class="nudge-tip plaque" style="left:${s.lx}%;top:${s.ly}%">${tip}</div>`);
  }
  refreshTown() {
    const el = $('#town-plaques');
    if (!el) return;
    const g = this.game, h = g.host, r = g.run, d = g.decree, st = d.steps[Math.min(r.decreeStep, d.steps.length - 1)];
    el.innerHTML = `<div class="sp plaque" title="Life essence"><span class="flame"></span><b>${Math.round(r.le)}</b></div>
      <div class="sp plaque" title="Years left in the run. Every job spends years (easy few, hard many) and your body ages with them. At 0 the Lord ends the run: kill the 3 great ones first.">${GLYPH.hourglass}<b>${Math.max(0, RULES.runYears - Math.floor(r.year))}</b><span style="color:var(--bone2)">years left</span></div>
      <div class="sp plaque gp" title="Favour toward the next great one (your goal)" data-act="tab" data-arg="ledger">${GLYPH.favour}<b>${Math.round(r.sat)}</b><span style="color:var(--bone2)">/ ${st.sat}</span>${GLYPH.boss}</div>`;
    const a = $('#hc-age'); if (a) a.innerHTML = this.ageBar(h);
  }
  stationLabels(stations) {
    const L = $('#labels');
    L.innerHTML = stations.map(s => `<div class="st-label" id="st-${s.id}" data-act="station" data-arg="${s.id}"><div class="sn plaque">${s.label}</div><div class="sv"><span class="keycap">E</span>${s.verb}</div></div>`).join('');
    L.style.pointerEvents = 'none';
    for (const el of L.children) el.style.pointerEvents = 'auto';
    this.act('station', (id) => this.app.walkTo(id));
  }
  updateLabels(positions, nearId) {
    for (const p of positions) {
      const el = document.getElementById('st-' + p.id);
      if (!el) continue;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.classList.toggle('near', p.id === nearId);
    }
  }

  // the 3D hamlet after a resize: its buildings moved on screen, so move the places and labels with them
  relayoutTown3D() {
    if (!this.root.querySelector('.hamlet.h3d')) return;
    const T = townRects(), pct = (v) => v.toFixed(2) + '%';
    const sig = Object.values(T).map(r => `${r.l.toFixed(1)},${r.t.toFixed(1)},${r.lx.toFixed(1)},${r.ly.toFixed(1)}`).join('|');
    if (sig === this._townSig && this.root.querySelector('.hamlet.h3d')?.dataset.laid) return; // nothing moved
    this._townSig = sig; const H = this.root.querySelector('.hamlet.h3d'); if (H) H.dataset.laid = '1';
    for (const [id, r] of Object.entries(T)) {
      const box = id === 'tower' ? this.root.querySelector('.tower-spot') : this.root.querySelector(`.hspot[data-arg="${id}"], .hshut[data-id="${id}"]`);
      const lab = id === 'tower' ? this.root.querySelector('.tower-label') : document.getElementById('hl-' + id);
      if (box) Object.assign(box.style, { left: pct(r.l), top: pct(r.t), width: pct(r.w), height: pct(r.h) });
      if (lab) Object.assign(lab.style, { left: pct(r.lx), top: pct(r.ly) });
      const s = this.town3dSpots?.find(x => x.id === id); if (s) Object.assign(s, r);
    }
    this.placeNudge?.();
    this.fitLabels?.();
  }
  // town labels sit on the painting, whose edges are cropped on narrow screens: slide any label back inside
  fitLabels() {
    // measured from layout (offsetLeft/offsetWidth), never from the screen box: while the town zooms in, the screen box is
    // scaled, and every label looked off-screen and was pushed toward the middle (December 18 playtest)
    const m = 10;
    document.querySelectorAll('.hlabel').forEach(el => {
      const W = el.offsetParent?.clientWidth || innerWidth, w = el.offsetWidth;
      const left = el.offsetLeft - w / 2; let dx = 0; // the label is centred on its anchor
      if (left < m) dx = m - left; else if (left + w > W - m) dx = W - m - (left + w);
      el.style.setProperty('--dx', dx.toFixed(1) + 'px');
    });
  }
  openTab(t) {
    if (!SELLERS[t]) this.game.touch(t); // the tutorial stops pointing at a place once it has been visited (a shop: once something is bought there)
    document.querySelectorAll(`[data-arg="${t}"].coach, #hl-${t}.coach`).forEach(e => e.classList.remove('coach'));
    if (t === 'missions') this.panelMissions();
    else if (SELLERS[t]) this.panelMarket(t);
    else if (t === 'advisors') this.panelAdvisors();
    else if (t === 'host') this.panelHost();
    else if (t === 'worm') this.panelWorm();
    else if (t === 'ledger') this.panelLedger();
    else if (t === 'leave') this.confirmLeave();
  }
  panel(html, wide = true) {
    this.act('closeOver', () => { this.over.innerHTML = ''; this.app.panelClosed?.(); this.placeNudge?.(); });
    this.over.innerHTML = `<div class="panel-wrap" data-close="1"><div class="panel frame" ${wide ? '' : 'style="width:760px"'}><button class="btn close" data-act="closeOver">✕</button>${html}</div></div>`;
    this.over.firstChild.addEventListener('mousedown', (e) => { if (e.target.dataset.close) this.actions.closeOver(); });
  }
  get panelOpen() { return this.over.innerHTML !== ''; }

  panelMissions() {
    const g = this.game;
    if (!this.missions) this.missions = g.makeMissions();
    const ms = this.missions;
    let sel = 0, pick = -1; // pick: which contract card (−1 = none)
    const offers = ms.map(m => g.makeContracts(m)); // fixed per mission while the board is up
    const wagerOpen = g.isOpen('wager') && offers.some(o => o.length);
    const skulls = (m, extra = 0) => { const n = Math.max(1, Math.round(m.difficulty)); return Array.from({ length: Math.max(6, n + extra) }, (_, i) => `<i class="${i < n ? 'on' : i < n + extra ? 'wag' : ''}">${GLYPH.skull}</i>`).join(''); };
    const fit = (m) => g.host.knowsAffinity ? (g.host.affinity.best === m.type ? '<span class="chip good">▲</span>' : g.host.affinity.worst === m.type ? '<span class="chip bad">▼</span>' : '') : '';
    const CICON = { elite: GLYPH.boss, grasp: SPELL_ICON.grasp, hurl: SPELL_ICON.hurl, ground: SPELL_ICON.ground, rend: SPELL_ICON.rend, sever: SPELL_ICON.sever, vortex: SPELL_ICON.vortex, boil: SPELL_ICON.boil, leech: SPELL_ICON.leech, smite: SPELL_ICON.smite, puppet: SPELL_ICON.puppet };
    const contracts = () => {
      const list = offers[sel] || [];
      const none = `<div class="ccard none ${pick < 0 ? 'on' : ''}" data-act="cpick" data-arg="-1"><div class="cc-k">No contract</div><div class="cc-t">Just win the fight.</div><div class="cc-p">Free</div></div>`;
      return none + list.map((c, i) => {
        const poor = g.run.le < c.stake;
        return `<div class="ccard k-${c.kind} ${pick === i ? 'on' : ''} ${poor ? 'poor' : ''}" data-act="cpick" data-arg="${i}">
          <div class="cc-k">${esc(c.name)}</div><div class="cc-ic">${CICON[c.icon] || GLYPH.stake}</div><div class="cc-t">${esc(c.text)}</div>
          <div class="cc-p"><span title="Stake: paid now, lost if the contract is broken"><span class="flame"></span>${c.stake}</span> <span class="cc-arr">→</span> <span class="cc-win" title="Paid back if met">${c.stake + c.profit}</span> <span class="cc-fav" title="Favour multiplier">${GLYPH.favour}×${c.fav}</span></div>
          ${poor ? '<div class="sneed">Not enough essence</div>' : ''}</div>`;
      }).join('');
    };
    // danger for THIS host: green / amber / red, recomputed when an elite contract adds a foe
    const RD = { safe: ['You\'ll manage', 'rd-safe'], fight: ['A real fight', 'rd-fight'], deadly: ['Likely death', 'rd-deadly'] };
    const ready = (i) => { const c = i === sel ? offers[i]?.[pick] : null; return g.readiness(c?.elite ? { ...ms[i], elite: c.elite } : ms[i]); };
    const rdHtml = (i) => { const k = ready(i); return `<div class="pready ${RD[k.level][1]}" title="Danger for ${esc(g.host.name)}: gear, spells and body counted">${RD[k.level][0]}</div>`; };
    const advice = () => {
      const lv = ms.map((m, i) => ({ m, l: ready(i).level }));
      const dec = lv.find(x => x.m.decree), hard = lv.find(x => x.m.tier === 'hard');
      if (dec) return dec.l === 'deadly' ? `<b>Not ready for the Great One.</b> Buy better gear (armour first) and learn spells, then come back.`
        : dec.l === 'fight' ? `<b>The Great One would be a close fight.</b> More armour would make it safer.` : `<b>You are ready for the Great One.</b>`;
      if (hard && hard.l !== 'deadly') return `<b>${esc(g.host.name)} is strong enough for harder work.</b> Hard jobs pay far more.`;
      if (hard) return `Hard jobs would likely kill ${esc(g.host.name)}. Grow stronger first: gear, spells.`;
      if (!g.run.tutorial && !g.hardOpen()) { const N = g.constructor.HARD_NEEDS, mw = Math.min(N.medium, g.run.mediumWins || 0), ub = Math.min(N.upgrades, g.run.upgradesBought || 0);
        return `${GLYPH.lock} <b>Hard jobs</b> (much bigger pay) open when you have won ${N.medium} medium jobs <b>${mw}/${N.medium}</b> and bought ${N.upgrades} upgrades <b>${ub}/${N.upgrades}</b>.`; }
      return '';
    };
    const refreshReady = () => this.over.querySelectorAll('.poster').forEach((p, k) => { const el = p.querySelector('.pready'); if (el) el.outerHTML = rdHtml(k); });
    const refreshContracts = () => { const el = this.over.querySelector('.contracts'); if (el) el.innerHTML = contracts(); refreshReady(); };
    const draw = () => {
      const posters = ms.map((m, i) => `<div class="poster parchment tier-${m.tier || 'medium'} ${sel === i ? 'sel' : ''}" data-act="msel" data-arg="${i}" title="${esc(m.text)}">
        ${m.decree ? '<div class="seal gold top">✠</div>' : ''}
        <div class="ptier">${m.tierLabel || 'Medium'} ${fit(m)}</div>
        <div class="pt">${esc(m.title)}</div>
        <div class="pic">${this.posterArt(m)}${m.boss ? `<div class="pboss">${GLYPH.boss}${m.decree ? esc(BOSSES[m.boss].name) : '?'}</div>` : ''}</div>
        <div class="pskulls" title="Danger">${skulls(m)}</div>${rdHtml(i)}
        <div class="picons">
          <div title="Years the host ages"><span class="ic age">${GLYPH.hourglass}</span><b>${m.years}</b><small>years pass</small></div>
          <div title="Life essence reward"><span class="ic ess">${GLYPH.essence}</span><b>${Math.round(m.reward ?? m.plunder * 1.5)}</b><small>essence</small></div>
          <div title="The Lord's favour (towards the Decree)"><span class="ic fav">${GLYPH.favour}</span><b>+${m.satBase}</b><small>favour</small></div>
          <div title="Worm XP (plus kills)"><span class="ic xp">${GLYPH.xp}</span><b>+${m.xpBonus ?? '?'}</b><small>XP</small></div>
        </div>
        ${m.boss ? '<div class="seal">☠</div>' : ''}
      </div>`).join('');
      this.panel(`<h2>The Mission Board</h2>
        <div class="posters ${g.needsCoach('tier') && ms.length > 1 ? 'coach' : ''}" data-tag="Pick one">${posters}</div>
        ${advice() ? `<div class="ready-advice">${advice()}</div>` : ''}
        <div class="wager frame ${g.needsCoach('wager') && wagerOpen ? 'coach' : ''}" data-tag="Bet on how you win">
          ${wagerOpen ? `<div><div class="wt"><span class="ic">${GLYPH.stake}</span>The Lord's contracts <small>Bet on how you win. Break it, lose the stake.</small><button class="cc-help" data-act="contractHelp" data-tip="What are contracts?">?</button></div><div class="contracts">${contracts()}</div></div>` : '<div class="wt"></div>'}
          <button class="btn red big go-btn ${g.run.tutorial ? "nudge" : ""}" data-act="embark">⚔ Fight</button>
        </div>`);
    };
    this.act('cpick', (i) => { i = +i; const c = offers[sel]?.[i]; if (c && g.run.le < c.stake) { SFX.deny(); return; } g.touch('wager'); this.over.querySelector('.wager')?.classList.remove('coach'); pick = i; refreshContracts(); });
    this.act('msel', (i) => { g.touch('tier'); this.over.querySelector('.posters')?.classList.remove('coach'); if (+i === sel) return; sel = +i; this.over.querySelectorAll('.poster').forEach((p, k) => p.classList.toggle('sel', k === sel)); pick = -1; refreshContracts(); });
    this.act('embark', () => { this.over.innerHTML = ''; this.app.embark(ms[sel], offers[sel]?.[pick] || null); });
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
    const example = () => offers[sel]?.find(c => c.kind !== 'elite') || offers.flat().find(c => c.kind !== 'elite') || offers.flat()[0];
    this.act('contractHelp', () => this.explainContracts(example()));
    draw();
    // the first time contracts are on the board, explain them in words, with a real card from the board as the example
    const seen = g.meta.seenTips = g.meta.seenTips || {};
    if (wagerOpen && !seen.contractHow) { seen.contractHow = true; g.saveMeta(); setTimeout(() => this.explainContracts(example()), 350); }
  }
  // The Lord's contracts, explained (December 18 playtest: "not explained at all"). c: a contract card to use as the example.
  explainContracts(c) {
    document.querySelector('.contract-how')?.remove();
    const F = `<span class="flame"></span>`;
    const ex = c && c.kind !== 'elite' ? c : null;
    const el = document.createElement('div'); el.className = 'tut-skip-ask contract-how';
    el.innerHTML = `<div class="tsa frame">
      <div class="tsa-t">The Lord's contracts</div>
      <div class="ch-sub">An optional bet on <b>how</b> you win the mission.</div>
      <div class="ch-steps">
        <div class="ch-step"><i>1</i><div>Pick a card under the missions. It asks for one thing in the fight${ex ? `, for example <b>"${esc(ex.text)}"</b>` : ''}.</div></div>
        <div class="ch-step"><i>2</i><div>You pay its <b>stake</b> now${ex ? `: ${F} ${ex.stake}` : ''}.</div></div>
        <div class="ch-step good"><i>3</i><div><b>Do it</b> and win: the stake comes back with profit${ex ? ` (${F} ${ex.stake + ex.profit})` : ''}, and the mission's favour is multiplied${ex ? ` (×${ex.fav})` : ''}.</div></div>
        <div class="ch-step bad"><i>✕</i><div><b>Don't do it</b>, or lose the fight: the stake is gone. Winning still pays the mission's own reward.</div></div>
      </div>
      <div class="ch-note"><b>No contract</b> is always free: just win the fight. <b>Elite</b> cards are different: they add one big red-eyed foe to the last wave. Kill it to be paid.</div>
      <div class="tc-btns"><button class="btn green" data-k="y">Got it</button></div></div>`;
    document.body.appendChild(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => { if (e.target.closest('button') || e.target === el) el.remove(); });
  }

  // The market: three swords-and-sandals sellers (weapons, armour, potions). An armourer keeps a tab per body part;
  // the host stands at the counter wearing whatever is picked. Numbers stay hidden: a picture, a line of words, up/down marks.
  panelMarket(seller = 'weaponsmith') {
    const g = this.game, h = g.host, r = g.run, w = g.world, S = SELLERS[seller];
    const slots = GEAR_SLOTS.filter(([s]) => S.slots.includes(s));
    this.marketSlot = this.marketSlot || {};
    let slot = slots.some(([s]) => s === this.marketSlot[seller]) ? this.marketSlot[seller] : slots[0][0];
    const goods = (s) => Object.keys(GEAR).filter(id => GEAR[id].slot === s && (!GEAR[id].starter || g.gearOf(h)[s] === id));
    let sel = null;
    // First run: point at a sensible buy, not the dearest: of the upgrades this body can afford here, the one in the
    // middle of the price range (playtest: the most expensive piece as BEST BUY felt wrong)
    const tut = g.run.tutorial;
    const recs = !tut ? [] : Object.keys(GEAR).filter(id => S.slots.includes(GEAR[id].slot) && !GEAR[id].starter && GEAR[id].cost <= r.le
      && g.gearOf(h)[GEAR[id].slot] !== id && !(GEAR[id].slot === 'potion' && (h.potion || (GEAR[id].stats.cure && h.cured)))
      && (GEAR[id].slot === 'potion' || (GEAR[g.gearOf(h)[GEAR[id].slot]]?.cost || 0) < GEAR[id].cost))
      .sort((a, b) => GEAR[a].cost - GEAR[b].cost);
    // December 18 playtest: a host died with no armour on. So on the first run the Armourer opens first and points at the
    // piece that protects most for its price (Armour, then Health), and the Weaponsmith points at the cheapest blade,
    // so some essence is left for armour.
    const prot = (id) => { const st = GEAR[id].stats; return ((st.guard || 0) * 2 + (st.hp || 0)) / Math.max(30, GEAR[id].cost); };
    const pr = (id) => (GEAR[id].stats.guard || 0) * 2 + (GEAR[id].stats.hp || 0);
    const armourPick = seller !== 'armourer' ? null : recs.filter(id => pr(id) > 0 && GEAR[id].cost <= r.le * 0.6).sort((a, b) => pr(b) - pr(a) || GEAR[a].cost - GEAR[b].cost)[0]
      || recs.filter(id => prot(id) > 0).sort((a, b) => prot(b) - prot(a))[0]; // the most protection for at most 60% of the purse
    const rec = seller === 'weaponsmith' ? recs[0] || null : armourPick || recs[Math.floor((recs.length - 1) / 2)] || null;
    if (tut && !rec) g.touch(seller); // nothing affordable: don't keep pointing here
    if (rec) { slot = GEAR[rec].slot; sel = rec; } // first run: the shop opens on the best buy, the rest is locked
    let bought = false, picked = false;
    const locked = (id) => tut && rec && !bought && id !== rec;
    const marks = (it) => Object.entries(it.stats).map(([k, v]) => `<span class="mk-mark ${v > 0 ? 'up' : 'down'}">${v > 0 ? '▲' : '▼'} ${GEAR_WORDS[k] || k}</span>`).join('') || '<span class="mk-mark">Nothing special</span>';
    const state = (id) => {
      const it = GEAR[id], worn = g.gearOf(h)[it.slot] === id;
      if (it.slot === 'potion') return it.stats.cure && h.cured ? 'cured' : h.potion === id ? 'drunk' : null;
      return worn ? 'worn' : null;
    };
    const draw = () => {
      const list = goods(slot);
      if (!sel || GEAR[sel].slot !== slot) sel = list.find(id => state(id)) || list[0];
      const it = GEAR[sel];
      const wear = { ...g.gearOf(h) }; if (it && it.slot !== 'potion') wear[it.slot] = sel;
      const st = it && state(sel);
      const btn = !it ? '' : st === 'worn' ? '<div class="mk-own">Worn</div>' : st === 'drunk' ? '<div class="mk-own">Drunk · lasts one mission</div>' : st === 'cured' ? '<div class="mk-own">Cured</div>'
        : `<button class="btn green mk-buy" data-act="mbuy" data-arg="${sel}" ${r.le < it.cost ? 'disabled' : ''}>${it.slot === 'potion' ? 'Buy & drink' : 'Buy & wear'} · <span class="flame"></span> ${it.cost}</button>${r.le < it.cost ? '<div class="sneed">Not enough essence</div>' : ''}`;
      const tabs = slots.length < 2 ? '' : slots.map(([s, name]) => `<button class="mk-tab ${s === slot ? 'on' : ''} ${rec && !bought && GEAR[rec].slot === s ? 'rec' : ''} ${rec && !bought && GEAR[rec].slot !== s ? 'locked' : ''}" data-act="mslot" data-arg="${s}">${name}</button>`).join('');
      // first run: one line telling the player what to do here
      const guide = !tut ? '' : bought ? `<div class="mk-guide done">✓ Worn</div>` : rec ? '' : `<div class="mk-guide">Not enough essence yet.</div>`;
      const cards = list.map(id => { const x = GEAR[id], s2 = state(id); return `<div class="mk-card ${id === sel ? 'sel' : ''} ${s2 ? 'own' : ''} ${id === rec && !bought ? 'rec' : ''} ${locked(id) ? 'locked' : ''}" data-act="mpick" data-arg="${id}">${id === rec && !bought ? '<div class="mk-rec">Best buy</div>' : ''}${itemSVG(id)}<div class="mk-n">${esc(x.name)}</div><div class="mk-c">${s2 ? (s2 === 'worn' ? 'worn' : s2) : x.cost ? `<span class="flame"></span> ${x.cost}` : 'free'}</div></div>`; }).join('');
      this.panel(`<h2>${S.name}</h2><div class="sub">${S.sub} <b>${esc(h.name)}</b>. ${seller === 'apothecary' ? 'One draught lasts one mission.' : 'It rots with this body.'} <span class="gcost"><span class="flame"></span> ${Math.round(r.le)}</span></div>
        ${guide}<div class="market ${tabs ? '' : 'one'}">${tabs ? `<div class="mk-tabs">${tabs}</div>` : ''}
          <div class="mk-goods">${cards}</div>
          <div class="mk-counter frame"><div class="mk-doll">${it?.slot === 'potion' ? `<div class="mk-bottle">${itemSVG(sel)}</div>` : ''}</div>
            ${it ? `<div class="mk-name">${esc(it.name)}</div><div class="mk-desc">${esc(it.desc)}</div><div class="mk-marks">${marks(it)}</div>${btn}` : ''}</div></div>`);
      // the host itself, alive at the counter, in the picked piece (the same body as in battle)
      showHost(document.querySelector('.mk-doll'), h, w, r.parasite, wear, { slot: it?.slot });
      // first run: a glowing arrow on the best buy, then on the buy button, and the purse lights up
      if (tut && rec && !bought) {
        const tgt = picked ? document.querySelector('.mk-buy') : document.querySelector(`.mk-card[data-arg="${rec}"]`);
        tgt?.insertAdjacentHTML('beforeend', '<i class="tut-arrow"></i>');
        if (picked) { document.querySelector('.panel .gcost')?.classList.add('purse-hl'); document.querySelector('.mk-buy')?.classList.add('buy-hl'); }
      }
      if (tut && bought) document.querySelector('.panel .btn.close')?.classList.add('nudge');
    };
    const no = (q) => { SFX.deny(); const el = document.querySelector(q); el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake'); };
    this.act('mslot', (s) => { if (tut && rec && !bought && GEAR[rec].slot !== s) return no(`.mk-tab[data-arg="${s}"]`); slot = this.marketSlot[seller] = s; sel = null; draw(); });
    this.act('mpick', (id) => { if (locked(id)) return no(`.mk-card[data-arg="${id}"]`); if (id === rec) picked = true; sel = id; draw(); });
    this.act('mbuy', (id) => { if (g.buyGear(id)) { SFX.coin(); SFX.thunk?.(); g.touch(seller); bought = true; this.app.rebuildHost(); draw(); this.refreshTown(); this.shine(`[data-act=mpick][data-arg="${id}"]`); } else SFX.deny(); });
    draw();
  }

  panelSmith() {
    const g = this.game, h = g.host;
    // every item shows what it does to this body, in numbers: now → after
    const ICON = { blade: 'dmg', mail: 'vigor', scar: 'armour', draught: 'speed', splint: 'hourglass', leech: 'skull', thorns: 'shield', cup: 'heartUp', banner: 'glory' };
    const effect = (id) => {
      const rank = h.upgrades[id] || 0, U = UPGRADES[id];
      const a = g.hostEffective();
      if (rank >= U.max) return { now: '', next: '' };
      h.upgrades[id] = rank + 1; const b = g.hostEffective(); h.upgrades[id] = rank;
      if (id === 'blade') return { now: Math.round(a.dmg), next: Math.round(b.dmg), unit: 'damage', pct: '+15%' };
      if (id === 'mail') return { now: a.hpMax, next: b.hpMax, unit: 'health', pct: '+15%' };
      if (id === 'scar') return { now: Math.round(a.dmgTaken * 100) + '%', next: Math.round(b.dmgTaken * 100) + '%', unit: 'damage taken', pct: '-10%' };
      if (id === 'draught') return { now: a.atkSpeed.toFixed(2), next: b.atkSpeed.toFixed(2), unit: 'blows a second', pct: '+15%' };
      if (id === 'splint') return { now: '', next: '', unit: 'weakness of old age', pct: '-50%' };
      if (id === 'thorns') return { now: Math.round(a.thorns * 100) + '%', next: Math.round(b.thorns * 100) + '%', unit: 'damage returned', pct: '+25%' };
      if (id === 'cup') return { now: Math.round(a.lifesteal * 100) + '%', next: Math.round(b.lifesteal * 100) + '%', unit: 'of hits healed', pct: '+5%' };
      if (id === 'banner') return { now: a.cleave, next: b.cleave, unit: 'foes per swing', pct: '+1' };
      if (id === 'leech') return { now: '', next: '', unit: 'plague death', pct: h.knowsFate && h.fate.cause === 'plague' ? 'cured' : 'cured (if any)' };
    };
    const draw = () => {
      const items = Object.keys(UPGRADES).filter(id => !(g.run.tutorial && g.run.missionsDone < 5) || id === 'blade' || id === 'mail').map(id => {
        const u = UPGRADES[id], rank = h.upgrades[id] || 0, cost = g.upgradeCost(id), fx = effect(id);
        const nums = fx.now !== '' ? `<span class="sm-now">${fx.now}</span><span class="sm-arr">→</span><span class="sm-next">${fx.next}</span>` : '';
        return `<div class="item smith-item"><div class="sm-ic">${GLYPH[ICON[id]]}</div><div class="in">${u.name}</div>
          <div class="sm-fx">${cost == null ? '<span class="sm-max">Mastered</span>' : `${nums}<span class="sm-pct">${fx.pct}</span><span class="sm-unit">${fx.unit}</span>`}</div>
          <div class="ir"><span class="rank">${Array.from({ length: u.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
          ${cost == null ? '' : `<button class="btn" data-act="buy" data-arg="${id}" ${g.run.le < cost ? "disabled" : ""}><span class="flame"></span> ${cost}</button>`}</div></div>`;
      }).join('');
      this.panel(`<h2>The Smith</h2><div class="sub">For <b>${esc(h.name)}</b> only: it all rots with this body. ${GLYPH.essence ? `<span class="gcost">${GLYPH.essence}${Math.round(g.run.le)}</span>` : ''}</div><div class="shop">${items}</div>`);
    };
    this.act('buy', (id) => { if (g.buyUpgrade(id)) { SFX.coin(); this.app.rebuildHost(); draw(); this.refreshTown(); this.shine(`[data-act=buy][data-arg="${id}"]`); } });
    draw();
  }

  panelAdvisors() {
    const g = this.game, h = g.host;
    let said = '';
    const draw = () => {
      const cards = Object.keys(ADVISORS).map(id => {
        const a = ADVISORS[id], un = g.advisorUnlocked(id);
        return `<div class="adv-card ${un ? '' : 'locked'}"><div class="face">${advisorFace(id)}</div><div class="an">${a.name}</div><div class="ad">${un ? a.desc : 'Arrives after ' + a.unlockAt + ' missions.'}</div>
          ${un ? `<button class="btn" data-act="ask" data-arg="${id}"><span class="flame"></span> ${g.advisorCost(id)} LE</button>` : ''}</div>`;
      }).join('');
      this.panel(`<h2>The Advisor Shrine</h2><div class="sub">The dead see truly. They are not free. Ask about ${esc(h.name)}.</div><div class="adv-grid">${cards}</div><div class="speech frame">${said ? esc(said) : '<span style="color:var(--dim)">Candles gutter. The dead wait.</span>'}</div>`);
    };
    this.act('ask', (id) => { const t = g.consult(h, id); if (!t) { this.toast('Not enough life essence'); SFX.deny(); return; } SFX.whisper(); said = t; draw(); this.refreshTown(); });
    draw();
  }

  panelHost() {
    const g = this.game, h = g.host, w = g.world;
    const eff = g.hostEffective();
    const img = portrait(h, w, g.run.parasite, true);
    const stats = STAT_KEYS.map(k => {
      const kn = h.revealed[k];
      return `<div class="stat-line" title="${STAT_DESC[k]}"><span class="sn">${STAT_NAMES[k]}</span><span class="meter"><i class="${kn ? '' : 'unk'}" style="width:${kn ? Math.min(100, h.stats[k] / 20 * 100) : 100}%"></i></span><span class="sv">${kn ? h.stats[k] : '?'}</span></div>`;
    }).join('');
    const traits = h.traits.map(t => h.revealedTraits.includes(t) ? `<span class="trait ${TRAITS[t].good ? 'good' : 'bad'}" title="${esc(TRAITS[t].desc)}">${TRAITS[t].name}</span>` : `<span class="trait unk">hidden</span>`).join('');
    const lifeKnown = h.knowsFate;
    const fateAge = h.fate.cause === 'age' ? h.lifespan : h.fate.age;
    const ageFrac = Math.min(1, h.age / (lifeKnown ? fateAge : Math.max(h.age + 10, 80)));
    const ups = [...Object.values(g.gearOf(h)).filter(id => GEAR[id] && !GEAR[id].starter).map(id => GEAR[id].name), ...Object.keys(h.upgrades).filter(k => h.upgrades[k]).map(k => `${UPGRADES[k].name} ${'◆'.repeat(h.upgrades[k])}`)].join(', ') || 'None';
    const mins = Math.floor(h.realTime / 60);
    this.panel(`<div class="cols"><div><div class="big-portrait"><img src="${img}" style="filter:${this.ageFilter(h)}"></div></div><div>
      <h2>${esc(h.name)}</h2><div class="sub">${h.title} of ${w.name} · ridden since year ${Math.floor(h.possessedYear)}</div>
      <div class="kv">
        <div class="k">Age</div><div>${h.age} · ${g.agePhase()} ${lifeKnown ? `· dies of ${h.fate.cause === 'age' ? 'old age' : h.fate.cause} near ${fateAge}` : '· lifespan unknown'}<div class="age-bar"><i style="width:${ageFrac * 100}%"></i></div></div>
        <div class="k">Body time</div><div>${mins} of 15 minutes before the body withers</div>
        <div class="k">In battle</div><div>${Math.round(eff.hpMax)} health · ${Math.round(eff.dmg)} damage · ${eff.atkSpeed.toFixed(2)} blows a second · ${Math.round(eff.crit * 100)}% critical</div>
        <div class="k">Upkeep</div><div>${g.upkeepPerYear().toFixed(1)} LE a year</div>
        <div class="k">Past</div><div>${h.knowsPast ? esc(h.past) : '<i style="color:var(--dim)">Unknown (ask the Chronicler)</i>'}</div>
        <div class="k">Omen</div><div><i>“${esc(h.omen)}”</i></div>
        <div class="k">Missions</div><div>${h.knowsAffinity ? `Favoured: ${MISSION_TYPES[h.affinity.best].label} · Ill-suited: ${MISSION_TYPES[h.affinity.worst].label}` : '<i style="color:var(--dim)">Unknown (ask the Augur)</i>'}</div>
        <div class="k">Upgrades</div><div>${ups}</div>
        <div class="k">Slain</div><div>${h.kills} across ${h.missions} missions</div>
      </div>
      <div class="section-h">Body</div>${stats}
      <div class="section-h">Traits</div><div>${traits || '<i style="color:var(--dim)">None</i>'}</div>
    </div></div>`);
  }

  // The Cathedral: the worm's skill tree. Every gift is bought with XP, each needs the gifts above it.
  panelWorm() {
    const g = this.game, r = g.run;
    const ids = Object.keys(SKILL_TREE);
    let pick = ids.find(s => g.skillState(s) === 'ready') || ids.find(s => g.skillState(s) !== 'owned') || 'grasp';
    const X = (c) => 16 + c * 34, Y = (rw) => 10 + rw * 20; // node centres in % of the tree box
    const treeHtml = () => {
      const lines = ids.flatMap(s => SKILL_TREE[s].req.map(q => {
        const a = SKILL_TREE[q].pos, b = SKILL_TREE[s].pos, lit = r.spells[q] > 0 && r.spells[s] > 0, open = r.spells[q] > 0;
        return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" class="${lit ? 'lit' : open ? 'open' : ''}"/>`;
      })).join('');
      const nodes = ids.map(s => {
        const n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0;
        return `<div class="snode ${st} ${pick === s ? 'sel' : ''}" data-act="spick" data-arg="${s}" style="left:${X(n.pos[0])}%;top:${Y(n.pos[1])}%">
          <div class="sic">${SPELL_ICON[s]}</div><div class="snm">${SPELLS[s].name}</div>
          <div class="sco">${st === 'owned' ? '◆'.repeat(t) + '◇'.repeat(3 - t) : n.cost + ' XP'}</div></div>`;
      }).join('');
      return `<svg class="slines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}`;
    };
    const detailHtml = () => {
      const s = pick, S = SPELLS[s], n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0, cost = g.tierCost(s);
      const need = n.req.filter(q => !(r.spells[q] > 0)).map(q => SPELLS[q].name);
      let act = '';
      if (st === "ready") act = `<button class="btn green big ${r.tutorial ? "nudge" : ""}" data-act="learn" data-arg="${s}">Learn · ${n.cost} XP</button>`;
      else if (st === 'poor') act = `<div class="sneed">Needs ${n.cost} XP · you have ${r.xp}</div>`;
      else if (st === 'locked') act = `<div class="sneed">First learn ${need.join(' and ')}</div>`;
      else if (cost != null) act = `<button class="btn" data-act="tier" data-arg="${s}" ${r.xp < cost ? 'disabled' : ''}>Deepen to tier ${t + 1} · ${cost} XP</button>`;
      else act = `<div class="sneed">Mastered</div>`;
      return `<div class="sdh">${SPELL_ICON[s]} ${S.name}</div>${spellScene(s)}<div class="sdg">${S.gesture}</div><div class="sdd">${S.desc}</div>
        <div class="sdt">${S.tiers.map((x, i) => `<div class="${i < t ? 'on' : ''}">${i < t ? '◆' : '◇'} ${x}</div>`).join('')}</div>
        ${S.cd ? `<div class="sdc">Recharge ${S.cd}s</div>` : ''}${act}
        ${st === 'owned' && TRAINING[s] && g.host ? `<button class="btn" data-act="practice" data-arg="${s}">${g.meta.trained?.[s] ? 'Practice' : 'Practice ✦ not yet trained'}</button>` : ''}
        ${st === 'owned' && g.host ? Object.keys(TRAINING).filter(k => TRAINING[k].needs?.includes(s) && TRAINING[k].needs.every(q => r.spells[q] > 0)).map(k => `<button class="btn" data-act="practice" data-arg="${k}">Practice: ${esc(TRAINING[k].name)}${g.meta.trained?.[k] ? '' : ' ✦'}</button>`).join('') : ''}`;
    };
    const pasHtml = () => Object.keys(PASSIVES).map(id => {
      const p = PASSIVES[id], rank = r.passives[id] || 0, cost = g.passiveCost(id);
      return `<div class="pas-row ${cost != null && r.xp >= cost ? 'can' : ''}"><div class="pas-top"><b>${p.name}</b><span class="rank">${Array.from({ length: p.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
        ${cost == null ? '<span class="pas-max">Max</span>' : `<button class="btn small" data-act="pas" data-arg="${id}" ${r.xp < cost ? 'disabled' : ''}>${cost} XP</button>`}</div><div class="pas-d">${p.desc}</div></div>`;
    }).join('');
    // only the parts that change are redrawn, so the panel never jumps
    const refresh = () => {
      const q = (c) => this.over.querySelector(c);
      if (!q('.stree')) return;
      q('.stree').innerHTML = treeHtml(); q('.sdetail').innerHTML = detailHtml(); const ps = q('.pas-list'); if (ps) ps.innerHTML = pasHtml();
      q('.wxp').textContent = r.xp;
    };
    this.panel(`<h2>The Cathedral</h2><div class="sub">${GLYPH.xp} <b class="wxp" style="color:var(--glow)">${r.xp}</b></div>
      <div class="skillwrap ${r.tutorial && r.missionsDone < 4 ? '' : 'with-pas'}"><div class="stree">${treeHtml()}</div><div class="sdetail frame">${detailHtml()}</div>
      ${r.tutorial && r.missionsDone < 4 ? '' : `<div class="pas-col frame"><div class="pas-h">Passives <small>last the whole run</small></div><div class="pas-list">${pasHtml()}</div></div>`}</div>`);
    this.act('spick', (s) => { if (s === pick) return; pick = s; refresh(); });
    // (a gift is chosen by clicking it, never by passing the mouse over it)
    this.act('learn', (s) => { if (g.learnSpell(s)) { SFX.tithe(); SFX.coin(); this.toast(`${SPELLS[s].name}: ${SPELLS[s].gesture}`, 3000); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); this.app.tutorialTouch?.('learn'); setTimeout(() => { this.over.innerHTML = ''; const demo = () => this.spellDemo(s, () => { this.app.queuePractice(s); if (Object.keys(SKILL_TREE).some(k => g.skillState(k) === 'ready')) { this.panelWorm(); this.toast('Learn more if you like. Practice comes when you close the Cathedral', 3500); } else if (!this.app.askPending()) this.panelWorm(); }); if (s === 'ground') this.powerPopup({ icon: SPELL_ICON.ground, title: 'GROUND IT', lines: ['<b>Now you can lift heavy enemies.</b>', 'Swipe down on a heavy foe to smash it into the earth. While it is down, grab it and throw it like any other.'] }, demo); else demo(); }, 600); } });
    this.act('practice', (s) => { this.over.innerHTML = ''; this.app.startPractice([s], () => this.app.town()); });
    this.act('tier', (s) => { if (g.upgradeSpell(s)) { SFX.coin(); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); } });
    this.act('pas', (id) => { if (g.buyPassive(id)) { SFX.coin(); refresh(); this.shine(document.querySelector(`[data-act=pas][data-arg="${id}"]`)?.closest('.pas') || `[data-act=pas][data-arg="${id}"]`); } });
  }

  // The goal, drawn: the Lord's three great ones on a track, the favour bar to the next, and the years left.
  goalTrack() {
    const g = this.game, r = g.run, d = g.decree;
    const left = Math.max(0, RULES.runYears - Math.floor(r.year));
    const nodes = d.steps.map((s, i) => {
      const done = i < r.decreeStep, next = i === r.decreeStep;
      const art = ART.has('boss_' + s.boss) ? `<img src="${ART.get('boss_' + s.boss)}" alt="">` : GLYPH.boss;
      const frac = done ? 1 : next ? Math.min(1, r.sat / s.sat) : 0;
      return `<div class="gnode ${done ? 'done' : next ? 'next' : 'far'}" title="${esc(s.name)}: ${esc(s.text)}">
        <div class="gport">${art}${done ? '<div class="gx">✓</div>' : ''}</div>
        <div class="gname">${esc(s.name)}</div>
        <div class="gbar"><i style="width:${frac * 100}%"></i></div>
        <div class="gneed">${GLYPH.favour}${done ? '✓' : `${Math.min(Math.round(r.sat), s.sat)} / ${s.sat}`}</div>
      </div>`;
    }).join('<div class="glink"></div>');
    return `<div class="goal">
      <div class="gtime" title="Years left before the Lord loses patience"><div class="gt-ic">${GLYPH.hourglass}</div><b>${left}</b><small>years left</small></div>
      <div class="gtrack">${nodes}</div>
      <div class="ghow">${GLYPH.favour}<span>Win missions to earn favour. Enough favour calls out the next great one. Kill all three before the sand runs out.</span></div>
    </div>`;
  }

  panelLedger() {
    const g = this.game, r = g.run, d = g.decree;
    const hosts = r.stats.hosts.map(h => `<div><span class="y">Y${h.from}–${h.to}</span>${esc(h.name)}, ${h.title.toLowerCase()} · ${h.kills} slain · ${{ battle: 'died in battle', age: 'died of old age', wither: 'withered', plague: 'plague', heart: 'heart burst', left: 'abandoned' }[h.cause] || h.cause} at ${h.age}</div>`).join('') || '<div style="color:var(--dim)">None yet.</div>';
    this.panel(`<h2>Your Goal: ${esc(d.name)}</h2>
      ${this.goalTrack()}
      <div class="section-h">Hosts</div><div class="log">${hosts}</div>
      <div class="section-h">Chronicle</div><div class="log">${r.log.map(l => `<div><span class="y">Y${l.year}</span>${esc(l.text)}</div>`).join('')}</div>`);
  }

  confirmLeave() {
    const g = this.game, h = g.host;
    const refund = Math.round(h.cost * RULES.refundRate);
    this.act('doLeave', () => { this.over.innerHTML = ''; this.app.leaveHost(); });
    this.panel(`<h2>Leave this body?</h2><div class="sub">You crawl out through the ear and into the Black Well. ${esc(h.name)} drops dead behind you.</div>
      <div class="kv"><div class="k">Refund</div><div><span class="flame"></span> +${refund} LE (40% of the possession cost)</div><div class="k">Lost</div><div>Every upgrade bought for this body</div></div>
      <div style="display:flex;gap:14px;justify-content:center;margin-top:22px"><button class="btn red big" data-act="doLeave">Leave the body</button><button class="btn" data-act="closeOver">Stay</button></div>`, false);
  }

  // ---------- battle HUD ----------
  battleHUD(battle) {
    this.clear();
    const g = this.game;
    const img = portrait(g.host, g.world, g.run.parasite);
    const spells = SPELL_ORDER.filter(s => g.run.spells[s] || g.devAllSpells).map(s => `<div class="spell" id="sp-${s}"><div class="dia">${SPELL_ICON[s]}<div class="cdv"></div></div><div class="cdn"></div><div class="sl">${SPELLS[s].name}</div></div>`).join('');
    const stake = battle.stake;
    this.root.innerHTML = `<div class="screen pass" id="hud">
      <div class="hud-host"><div class="hud-portrait"><img src="${img}" style="filter:${this.ageFilter(g.host)}"></div>
        <div class="bars">
          <div class="bar-row"><span class="hv">${GLYPH.vigor}</span><span id="h-hp">0 / 0</span></div><div class="bar hp"><i class="lag" id="h-lag"></i><i id="h-hpb"></i></div>${this.ageBar(g.host)}</div></div>
      <div class="hud-center"><div id="wpips" class="wpips"></div><div class="hud-year" title="Every job spends years. At 0 the Lord ends the run.">${GLYPH.hourglass}${Math.max(0, RULES.runYears - Math.floor(g.run.year))} YEARS LEFT<small>to kill the 3 great ones</small></div><div class="hud-le"><span class="flame"></span><b id="h-le">0</b></div></div>
      <div class="hud-sat"><div class="eye-icon">${eyeSVG(1)}</div><div class="sat-wrap"><div class="sat-label"><span>FAVOUR</span><small id="h-satn"></small></div><div class="segbar" id="h-seg">${'<i></i>'.repeat(12)}</div></div></div>
      <div class="boss-bar hidden" id="bossbar"><img class="bb-img" id="bb-img" alt=""><div class="bn" id="bb-n"></div><div class="bt" id="bb-t"></div><div class="bar"><i id="bb-b" style="width:100%"></i></div></div>
      <div class="wave-text" id="wave"></div>
      <div class="lord-say" id="lordsay"></div>
      <div class="combo" id="combo"><div class="n" id="combo-n">3</div><div class="w">CARNAGE</div></div>
      <div class="hint frame" id="hint"></div>
      <div class="spellbar">${spells}</div>
      <div class="hud-brand">PARAXITICAL</div>
      <div class="hud-wager">${esc(battle.mission.title)}<br><span id="h-contract">${battle.contract ? this.contractLine(battle.contract) : 'No contract'}</span></div>
    </div>`;
    this.hudEl = { hp: $('#h-hp'), hpb: $('#h-hpb'), lag: $('#h-lag'), le: $('#h-le'), seg: $('#h-seg'), satn: $('#h-satn') };
    this.hudSpells = SPELL_ORDER.map(s => [s, document.getElementById('sp-' + s)]).filter(x => x[1]);
    this._cdEls = null;
  }

  contractLine(c) {
    const met = c.elite ? c.eliteDead : c.got >= c.n;
    return `<span class="hc-c ${met ? 'met' : ''}">${GLYPH.stake} ${esc(c.text)} ${c.elite ? (met ? '✓' : '') : `<b>${c.got} / ${c.n}</b>`} · <span class="flame"></span>${c.stake}</span>`;
  }
  contractHUD(c) { const el = $('#h-contract'); if (el) el.innerHTML = this.contractLine(c); }

  hud(b) {
    const H = this.hudEl;
    if (!H) return;
    const h = b.host, g = this.game;
    const hp = Math.max(0, h.hp);
    H.hp.textContent = `${Math.ceil(hp)} / ${h.hpMax}`;
    H.hpb.style.width = `calc(${hp / h.hpMax * 100}% - 2px)`;
    H.lag.style.width = `calc(${hp / h.hpMax * 100}% - 2px)`;
    H.le.textContent = Math.round(g.run.le);
    const d = g.decree, step = d.steps[Math.min(g.run.decreeStep, d.steps.length - 1)];
    const frac = Math.min(1, g.run.sat / step.sat);
    if (this._lastFrac !== frac) {
      this._lastFrac = frac;
      const segs = H.seg.children, n = segs.length;
      for (let i = 0; i < n; i++) { const k = frac * n - i; segs[i].className = k >= 1 ? 'on' : k > 0 ? 'part' : ''; if (k > 0 && k < 1) segs[i].style.setProperty('--p', (k * 100) + '%'); }
      H.satn.textContent = `${Math.round(g.run.sat)} / ${step.sat}`;
    }
    // each icon carries its own recharge dial; Grasp's dial drains while you hold
    if (!this._cdEls) this._cdEls = new Map();
    for (const [s, el] of this.hudSpells) {
      let c = this._cdEls.get(el);
      if (!c) { c = { v: el.querySelector('.cdv'), n: el.querySelector('.cdn'), last: '' }; this._cdEls.set(el, c); }
      const key = s === 'hurl' ? 'grasp' : s;
      let frac = b.cdFrac(key), left = b.cds[key] || 0, held = false, ready;
      if (s === 'grasp' && b.grab) { held = true; frac = Math.min(1, b.grab.t / b.holdMax()); left = 0; ready = true; }
      else if (s === 'hurl' || s === 'rend') ready = !!b.grab && (s === 'hurl' || frac <= 0);
      else ready = frac <= 0;
      const sig = `${ready}|${held}|${Math.round(frac * 60)}|${left > 0 ? Math.ceil(left) : ''}`;
      if (sig === c.last) continue;
      c.last = sig;
      el.classList.toggle('ready', ready);
      el.classList.toggle('low', !ready);
      el.classList.toggle('held', held);
      const cool = frac > 0 && !held;
      if (c.cool && !cool && s !== 'rend') { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      c.cool = cool;
      el.classList.toggle('cooling', cool);
      c.v.style.setProperty('--p', (frac * 100).toFixed(1) + '%');
      c.n.textContent = left > 0.05 && s !== 'rend' ? Math.ceil(left) : '';
    }
  }
  waveText(t) { const el = $('#wave'); if (!el) return; el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  wavePips(i, n, boss) { const el = $('#wpips'); if (!el) return; el.innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''} ${boss && k === n - 1 ? 'boss' : ''}">${boss && k === n - 1 ? GLYPH.skull : ''}</i>`).join(''); }
  bossBar(name, title, frac) {
    const el = $('#bossbar'); if (!el) return;
    el.classList.remove('hidden');
    if (name) {
      $('#bb-n').textContent = name.toUpperCase(); $('#bb-t').textContent = title;
      const id = Object.keys(BOSSES).find(k => BOSSES[k].name === name);
      const img = $('#bb-img');
      if (id && ART.has('boss_' + id)) { img.src = ART.get('boss_' + id); img.style.display = ''; } else img.style.display = 'none';
      if (id) this.bossIntro(id);
    }
    $('#bb-b').style.width = `calc(${Math.max(0, frac) * 100}% - 2px)`;
    if (frac <= 0) setTimeout(() => el.classList.add('hidden'), 1500);
  }
  // A painted card slides in from the side when a great one arrives.
  bossIntro(id) {
    const B = BOSSES[id], hud = $('#hud'); if (!hud) return;
    const m = this.game.meta;
    if (!m.bossesSeen.includes(id)) { m.bossesSeen.push(id); this.game.saveMeta(); }
    hud.querySelector('.boss-intro')?.remove();
    const card = document.createElement('div');
    card.className = 'boss-intro';
    card.innerHTML = `${ART.has('boss_' + id) ? `<div class="bi-art"><img src="${ART.get('boss_' + id)}" alt=""></div>` : ''}
      <div class="bi-text"><div class="bi-kicker">A GREAT ONE STIRS</div><div class="bi-name">${esc(B.name)}</div><div class="bi-title">${esc(B.title)}</div><div class="bi-desc">${esc(B.desc)}</div></div>`;
    hud.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
    setTimeout(() => { card.classList.remove('show'); setTimeout(() => card.remove(), 700); }, 4200);
  }
  // Poster picture: the boss (shadowed if never met) or the mission's most common foe.
  posterArt(m) {
    if (m.boss && ART.has('boss_' + m.boss)) {
      const known = m.decree || this.game.meta.bossesSeen.includes(m.boss);
      return `<img src="${ART.get('boss_' + m.boss)}" class="${known ? '' : 'unknown'}" alt="">`;
    }
    const count = {};
    for (const t of (m.waves || []).flat()) count[t] = (count[t] || 0) + 1;
    const main = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    if (main && ART.has('enemy_' + main)) return `<img src="${ART.get('enemy_' + main)}" alt="">`;
    return posterPic(m.type, !!m.boss);
  }
  bestiaryHTML() {
    const seen = this.game.meta.bossesSeen;
    const foes = Object.keys(ENEMIES).map(k => { const E = ENEMIES[k]; return `<div class="beast">${ART.has('enemy_' + k) ? `<img src="${ART.get('enemy_' + k)}" alt="">` : ''}<div class="bn">${E.name}</div><div class="bd">${E.lore ? E.lore + ' ' : ''}${E.weight === 'heavy' ? (this.game.run?.spells?.ground ? 'Heavy: ground it before you lift it.' : 'Heavy: too big to lift.') : E.ranged ? 'Shoots from afar.' : 'Light: lift and throw.'} ${E.hp} health.</div></div>`; }).join('');
    const bosses = Object.keys(BOSSES).map(k => { const B = BOSSES[k], s = seen.includes(k); return `<div class="beast boss">${ART.has('boss_' + k) ? `<img src="${ART.get('boss_' + k)}" class="${s ? '' : 'unknown'}" alt="">` : ''}<div class="bn">${s ? B.name : 'Unknown Great One'}</div><div class="bd">${s ? esc(B.desc) : 'Not yet met.'}</div></div>`; }).join('');
    return `<div class="section-h">Bestiary</div><div class="bestiary">${foes}</div><div class="bestiary bosses">${bosses}</div>`;
  }
  banner(name, sub) { this.waveText(name.toUpperCase()); }
  hint(html, secs = 5, svg = '') {
    const el = $('#hint'); if (!el) return;
    el.innerHTML = `${svg}<div class="ht">${html}</div>`;
    el.classList.add('show');
    clearTimeout(this.hintT);
    if (secs < 900) this.hintT = setTimeout(() => el.classList.remove('show'), secs * 1000);
    this.hintFor = null;
  }
  // Battle teaching: a few words, the gesture drawn as a ghost over a real enemy, and the spell icon pulsing.
  tutorialHint(id) {
    // one or two words; the hand over the enemy shows the rest
    const H = { watch: 'WATCH', grasp: 'HOLD', hurl: 'HOLD, FLICK, LET GO', ground: 'SWIPE DOWN', vortex: 'DRAW A CIRCLE', rend: 'HOLD + SHAKE', sever: 'SLASH', leech: 'SWIPE UP', smite: 'ZIGZAG', boil: 'CLICK ×5', puppet: 'SPIRAL' }[id];
    if (!H) return;
    if (id === 'watch') { this.hint(`<b>${H}</b>`, 5, `<div class="hwatch">${GLYPH.might}</div>`); this.hintFor = id; return; }
    // the shape to trace, drawn in gold on the foe itself (js/tutorial/teach.js); nothing slows here
    const T = this.app.teach; if (!T) return;
    T.clear(); T.hintId = id; T.show(id, T.targetFor(id)); T.words(`<b>${H}</b>`);
    this.hintFor = id;
  }
  updateGhost() {} // the trace path follows its foe in Teacher.update
  clearGhost() { this.app.teach?.clearGhost(); document.querySelectorAll('.spell.coach').forEach(e => e.classList.remove('coach')); }
  clearHint() { const el = $('#hint'); if (el) el.classList.remove('show'); this.hintFor = null; this.clearGhost(); document.querySelectorAll('.spell.coach').forEach(s => s.classList.remove('coach')); }
  tutorialDone(id) {
    const meta = this.game.meta, training = !!this.app.training;
    if (SPELLS[id]) this.castN = (this.castN || 0) + 1; // lets a stroke know whether it did anything
    if (!this.app.intro) this.app.teach?.cast(id);
    this.app.trainingCast?.(id);
    // in real fights a gift's tip keeps coming back until it has worked three times (training casts don't count)
    const need = 1; // one real cast and the tip is learned for this profile
    const tc = meta.tipCasts = meta.tipCasts || {};
    if (!training && SPELLS[id] && (tc[id] || 0) < need) { tc[id] = (tc[id] || 0) + 1; this.game.saveMeta(); }
    if (this.hintFor === id || (id === 'hurl' && this.hintFor === 'grasp' && !this.game.run.spells.hurl)) {
      const el = $('#hint'); if (el) el.classList.remove('show');
      if (!training && (!SPELLS[id] || (tc[id] || 0) >= need)) meta.seenTips[id] = true;
      this.game.saveMeta();
      this.hintFor = null;
      this.clearGhost();
    }
  }
  combo(n) {
    const el = $('#combo'); if (!el) return;
    $('#combo-n').textContent = 'x' + n;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    el.dataset.tier = n >= 12 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;
    el.style.opacity = 1;
    el.querySelector('.w').textContent = n >= 12 ? 'SLAUGHTER' : n >= 8 ? 'MASSACRE' : n >= 5 ? 'BUTCHERY' : 'CARNAGE';
    clearTimeout(this.comboT);
    this.comboT = setTimeout(() => el.style.opacity = 0, 1800);
  }
  lordSay(kind) {
    const el = $('#lordsay'); if (!el) return;
    const line = Array.isArray(kind) ? pick(kind) : (LORD[kind] ? pick(LORD[kind]) : kind);
    el.textContent = line;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    SFX.lord();
  }
  // a heavy blow: the edges of sight flash dark red and the view jolts
  bigHurt(k = 1) {
    const el = $('#hurt-big'); if (!el) return;
    el.classList.remove('on'); void el.offsetWidth; el.style.setProperty('--k', k.toFixed(2)); el.classList.add('on');
  }
  // something new was just gained: a band of light sweeps across it
  shine(sel) {
    requestAnimationFrame(() => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.classList.remove('shine'); void el.offsetWidth; el.classList.add('shine'); setTimeout(() => el.classList.remove('shine'), 3200); });
  }
  hurtFlash(k) { const el = $('#hurt'); el.style.transition = 'none'; el.style.opacity = k; requestAnimationFrame(() => { el.style.transition = 'opacity 0.6s'; el.style.opacity = 0; }); }
  // too early: a draining clock under the cursor and a shaking icon say "wait" without words
  onCooldown(id, left) {
    const b = this.app.battle, P = b?.pointer, frac = b ? b.cdFrac(id) : 0;
    const el = document.createElement('div'); el.className = 'cdclock';
    el.style.left = (P ? P.x : innerWidth / 2) + 'px'; el.style.top = (P ? P.y : innerHeight / 2) + 'px';
    el.style.setProperty('--f', frac); el.style.setProperty('--t', left + 's');
    el.innerHTML = `<div class="cdi">${SPELL_ICON[id] || ''}</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 900);
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('shake'); void sp.offsetWidth; sp.classList.add('shake'); }
    this.app.trainingFizzle?.(id);
  }
  // the cooldown lesson: the world stops, the screen flashes red, the gift's icon burns: ON COOLDOWN
  cooldownLesson(id) {
    SFX.fizzle(); SFX.deny();
    const el = document.createElement('div'); el.className = 'cd-lesson';
    el.innerHTML = `<div class="cdl-ic">${SPELL_ICON[id] || ''}</div><div class="cdl-t">ON COOLDOWN</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('cd-red'); void sp.offsetWidth; sp.classList.add('cd-red'); setTimeout(() => sp.classList.remove('cd-red'), 3200); }
  }
  // the tutorial badge: in a corner for the whole tutorial run, one pip per mission, and a way out
  tutBadge(on) {
    const r = this.game.run, want = on && !!r?.tutorial;
    let el = document.getElementById('tut-badge');
    if (!want) { el?.remove(); return; }
    const N = Game.TUT_END, key = String(r.missionsDone);
    if (el && el.dataset.k === key) return;
    if (!el) {
      el = document.createElement('div'); el.id = 'tut-badge'; document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target.closest('.tb-skip')) this.confirmSkipTutorial(); });
    }
    el.dataset.k = key;
    el.innerHTML = `<b>TUTORIAL</b><span class="tbp">${Array.from({ length: N }, (_, i) => `<i class="${i < r.missionsDone ? 'on' : ''}"></i>`).join('')}</span><button class="tb-skip">Skip ▸</button>`;
  }
  // after a new gift: practise it now in the safe yard, or not. "Not now" is fine: the Cathedral has a Practice button
  // spell: one gift, or a list of gifts practised together, one yard after another
  askPractice(spell, yes, no, title) {
    document.querySelector('.practice-ask')?.remove();
    const list = Array.isArray(spell) ? spell : [spell];
    const names = list.map(s => TRAINING[s]?.name || SPELLS[s]?.name || 'this gift');
    const said = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    const icons = list.map(s => SPELL_ICON[TRAINING[s]?.icon || s]).filter(Boolean).map(ic => `<div class="pa-ic">${ic}</div>`).join('');
    const el = document.createElement('div'); el.className = 'tut-skip-ask practice-ask';
    el.innerHTML = `<div class="tsa frame">${icons ? `<div class="pa-ics">${icons}</div>` : ''}
      <div class="tsa-t">${esc(title || `Practise ${said}?`)}</div>${list.length > 1 ? `<div class="pa-s">One after another. Skip any time.</div>` : ''}
      <div class="pa-s">A safe yard: nothing can hurt you, and no years pass.</div>
      <div class="tc-btns"><button class="btn green" data-k="y">▶ Practise</button><button class="btn" data-k="n">Not now</button></div></div>`;
    document.body.appendChild(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return;
      el.remove();
      if (k === 'y') yes && yes();
      else { this.toast('Practise it any time in the Cathedral', 3000); no && no(); }
    });
  }
  confirmSkipTutorial() {
    if (document.querySelector('.tut-skip-ask')) return;
    const el = document.createElement('div'); el.className = 'tut-skip-ask';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Skip the tutorial?</div><div class="tc-btns"><button class="btn green" data-k="y">Skip</button><button class="btn" data-k="n">Keep learning</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k && e.target !== el) return; el.remove(); if (k === 'y') this.app.skipTutorial(); });
  }
  // the tutorial is over: a full-screen beat, then the run simply goes on
  tutorialComplete(done) {
    SFX.lord();
    this.over.innerHTML = `<div class="lord your-turn tut-done" data-act="tdNext"><div class="yt-k">Tutorial</div><div class="yt-t">COMPLETE</div><div class="yt-s">Everything is open. Your run goes on.</div><div class="lord-hint">${TAP}</div></div>`;
    this.act('tdNext', () => { this.over.innerHTML = ''; done && done(); });
  }
  // the practice yard's progress: the gift, one pip per clean cast, and (after a while) a quiet way out
  trainingBar(spell, n, goal, later = false, pos = '') {
    let el = $('#train-bar');
    if (!el) { el = document.createElement('div'); el.id = 'train-bar'; $('#ui').appendChild(el); }
    const pips = Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `<div class="tb-t">${SPELL_ICON[TRAINING[spell]?.icon || spell] || ''}<span>PRACTICE${pos ? ' ' + pos : ''} · ${esc((TRAINING[spell]?.name || SPELLS[spell].name).toUpperCase())}</span></div>
      <div class="tb-p">${pips}</div>${later ? '<button class="btn tb-later" data-act="trainLater">Skip ▸</button>' : ''}`;
  }
  trainingBarRemove() { $('#train-bar')?.remove(); }

  // ---------- gesture trail ----------
  resizeTrail() { this.trailCanvas.width = innerWidth * devicePixelRatio; this.trailCanvas.height = innerHeight * devicePixelRatio; }
  trail(stroke) { this.liveStroke = stroke; }
  trailEnd(stroke) { this.liveStroke = null; this.trails.push({ pts: stroke.slice(), t: 0 }); }
  // the last stroke cast nothing: it fizzles grey, with a dry hiss
  trailFizzle() { const t = this.trails[this.trails.length - 1]; if (t) { t.grey = true; t.t = 0; } SFX.fizzle(); }
  drawTrails(dt) {
    const c = this.tctx, d = devicePixelRatio;
    c.clearRect(0, 0, this.trailCanvas.width, this.trailCanvas.height);
    const drawPts = (pts, alpha, grey = false) => {
      if (pts.length < 2) return;
      c.lineCap = 'round'; c.lineJoin = 'round';
      const cols = grey // a stroke that did nothing: grey, thin, and breaking up as it fades
        ? [[8, `rgba(120,120,120,${0.12 * alpha})`], [3, `rgba(150,150,150,${0.45 * alpha})`], [1.5, `rgba(190,190,190,${0.7 * alpha})`]]
        : [[14, `rgba(80,255,130,${0.12 * alpha})`], [6, `rgba(150,255,170,${0.5 * alpha})`], [2, `rgba(230,255,235,${0.9 * alpha})`]];
      c.setLineDash(grey ? [10 * d * alpha + 2 * d, (1 - alpha) * 14 * d + 4 * d] : []);
      for (const [w, col] of cols) {
        c.strokeStyle = col; c.lineWidth = w * d;
        c.beginPath(); c.moveTo(pts[0].x * d, pts[0].y * d);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x * d, pts[i].y * d);
        c.stroke();
      }
      c.setLineDash([]);
    };
    if (this.liveStroke) drawPts(this.liveStroke, 1);
    this.drawWorm(dt);
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i]; t.t += dt;
      const life = t.grey ? 0.7 : 0.4;
      drawPts(t.pts, Math.max(0, 1 - t.t / life), t.grey);
      if (t.t > life) this.trails.splice(i, 1);
    }
  }

  // the cursor in a fight is the worm: a small glowing green thing that wriggles after the pointer
  drawWorm(dt) {
    const app = this.app, demo = app.state === 'title' && app.menuFight?.battle, b = demo || app.battle;
    if ((app.state !== 'battle' && !demo) || !b || app.intro) { this.worm = null; return; }
    const P = b.pointer; if (P.x == null) return;
    const W = this.worm = this.worm || { segs: Array.from({ length: 9 }, () => ({ x: P.x, y: P.y })), t: 0 };
    W.t += dt;
    W.segs[0].x = P.x; W.segs[0].y = P.y;
    for (let i = 1; i < W.segs.length; i++) { // each segment trails the one before at a fixed gap
      const a = W.segs[i - 1], s = W.segs[i], dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy) || 1, gap = 5;
      if (d > gap) { s.x = a.x + dx / d * gap; s.y = a.y + dy / d * gap; }
      s.x += Math.sin(W.t * 9 + i * 0.9) * 0.35; s.y += Math.cos(W.t * 7 + i * 0.7) * 0.25; // wriggle
    }
    const c = this.tctx, k = devicePixelRatio, down = P.down;
    c.save(); c.globalCompositeOperation = 'lighter';
    // drawing a gift: the worm gathers light as the stroke grows
    const n = down && P.mode === 'stroke' && P.stroke ? P.stroke.length : 0;
    W.charge = n ? Math.min(1, (W.charge || 0) + dt * 0.8 + 0.004 * n * dt * 30) : Math.max(0, (W.charge || 0) - dt * 4);
    if (W.charge > 0.02) {
      const h = W.segs[0], q = W.charge, R0 = (14 + 26 * q) * k;
      const gr = c.createRadialGradient(h.x * k, h.y * k, 0, h.x * k, h.y * k, R0);
      gr.addColorStop(0, `rgba(200,255,215,${0.35 * q})`); gr.addColorStop(0.45, `rgba(90,255,140,${0.22 * q})`); gr.addColorStop(1, 'rgba(60,255,120,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(h.x * k, h.y * k, R0, 0, 7); c.fill();
      for (let j = 0; j < 3; j++) { // motes circling the head, faster as it charges
        const a = W.t * (4 + 6 * q) + j * 2.094, rr = (10 + 10 * q) * k;
        c.fillStyle = `rgba(220,255,230,${0.5 + 0.5 * q})`; c.beginPath(); c.arc(h.x * k + Math.cos(a) * rr, h.y * k + Math.sin(a) * rr, (1.5 + 1.5 * q) * k, 0, 7); c.fill();
      }
    }
    for (let i = W.segs.length - 1; i >= 0; i--) {
      const s = W.segs[i], r = (6.5 - i * 0.55) * (down ? 1.25 : 1);
      c.fillStyle = `rgba(80,255,130,${0.10 + (1 - i / W.segs.length) * 0.12})`; c.beginPath(); c.arc(s.x * k, s.y * k, r * 2.4 * k, 0, 7); c.fill();
      c.fillStyle = i === 0 ? '#eaffef' : `rgba(150,255,175,${0.9 - i * 0.08})`; c.beginPath(); c.arc(s.x * k, s.y * k, r * k, 0, 7); c.fill();
    }
    c.restore();
  }

  // ---------- results ----------
  // The end of a mission is played like the house settling a bet: the stake on the table,
  // the reel spins to the Lord's multiplier, then the essence pours in. Click to skip ahead.
  results(rep, cont) {
    this.clear();
    const m = rep.mission, won = !!rep.won;
    const stake = Math.round(rep.stake || 0), tier = rep.tier;
    const coin = Math.round(rep.coin ?? rep.leDelta ?? 0);
    const xp = Math.round(rep.xp || 0), fav = Math.round(rep.satGain || 0);
    const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
    const fmtM = (v) => '×' + (Math.round(v * 10) / 10);
    const broken = won && !!rep.broken;
    const head = won ? (tier ? 'The Contract Pays' : broken ? 'Contract Broken' : 'Victory') : (stake ? 'The House Takes All' : 'Body Lost');
    const sub = won ? (tier ? `"${rep.contract.text}": honoured.` : broken ? `"${rep.contract.text}": not done. ${stake} essence kept by the Lord.` : '') : (stake ? `${stake} essence, swallowed by the dark.` : '');
    // the reel: a strip of tempting multipliers that settles on the true one
    const pool = ['×0', '×1.5', '×2', '×2.5', '☠', '×1.5', '×2', '×0', '☠', '×2.5'];
    const strip = [];
    for (let i = 0; i < 26; i++) strip.push(pool[Math.floor(Math.random() * pool.length)]);
    strip.push(won ? (broken ? '×0' : fmtM(tier ? tier.mult : 1)) : '☠');
    const chips = Math.min(12, Math.max(stake ? 2 : 0, Math.round(Math.sqrt(stake) / 1.6)));
    const btnTxt = rep.runEnd ? 'The end' : rep.hostDied ? '✚ New body' : '⌂ Home';
    // the first run teaches one reward at a time, each when the place to use it opens, and says where it goes
    const r0 = this.game.run, n = r0?.missionsDone || 0, tut = !!r0?.tutorial;
    const INTRO = { xp: 1, ess: 2, fav: 4 };
    const WHERE = { xp: 'Spend it in the Cathedral: learn a new gift', ess: 'Your life, and your money: spend it at the sellers', fav: 'Please the Lord: fill this to face the next Great One' };
    const shows = (k) => !tut || n >= INTRO[k];
    const cell = (k, html) => !shows(k) ? '' : tut && n === INTRO[k] ? html.replace('class="rcell', 'class="rcell new') + `<div class="rnew">NEW · ${WHERE[k]}</div></div>` : html + '</div>';
    this.act('cont', () => { stop(); cont(); });
    // the favour bar (December 18): fills from before to after, then names what comes next
    const g0 = this.game, D0 = g0.decree, sameStep = (rep.stepBefore ?? r0?.decreeStep) === r0?.decreeStep;
    const st0 = r0 && D0 ? D0.steps[Math.min(r0.decreeStep, D0.steps.length - 1)] : null;
    const favFrom = sameStep ? Math.max(0, rep.satBefore ?? r0?.sat ?? 0) : 0, favTo = Math.max(0, r0?.sat ?? 0), goal = st0?.sat || 1;
    const bossName = st0 ? st0.name : '';
    const favNext = !st0 || (r0.decreeStep >= D0.steps.length) ? '' : favTo >= goal
      ? `<b>GREAT ONE UNLOCKED:</b> ${esc(bossName)}${g0.gate('decree') ? '. Its mission is on the board.' : `. Its mission comes after mission ${5}.`}`
      : `Next unlock: <b>${esc(bossName)}</b> at ${goal} favour (${Math.ceil(goal - favTo)} more)`;
    const favBar = !st0 || !r0 ? '' : `<div class="po-fav ${favTo >= goal ? 'full' : ''}"><div class="pf-h"><span>${eyeSVG(1)} FAVOUR</span><b class="pf-n">${Math.round(favFrom)} / ${goal}</b></div>
      <div class="pf-bar"><i class="pf-new" style="width:${Math.min(100, favFrom / goal * 100)}%"></i><i class="pf-old" style="width:${Math.min(100, favFrom / goal * 100)}%"></i></div>
      <div class="pf-next">${favNext}</div></div>`;
    this.root.innerHTML = `<div class="panel-wrap payout-wrap ${won ? 'won' : 'lost'}"><div class="coinrain"></div>
      <div class="results simple payout parchment ${won ? 'won' : 'lost'} tier-${tier ? rep.contract.kind : 'none'}">
      <div class="po-eye">${eyeSVG(1, won ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${head}</h1>
      <div class="rs">${esc(m.title)} — <i>${sub}</i></div>
      ${rep.hostDied ? `<div class="r-died">☠ ${esc(rep.hostName || 'Your host')} ${{ battle: 'fell in battle', age: 'died of old age', wither: 'withered away', plague: 'died of the plague', heart: 'died: the heart burst' }[rep.cause] || 'died'}</div>` : ''}
      ${stake ? `<div class="po-table">
        <div class="po-stake"><div class="chips">${Array.from({ length: chips }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="po-lbl">Staked</div><div class="po-num">${stake}</div></div>
        <div class="po-reel"><div class="po-win"><div class="po-strip">${strip.map(s => `<div>${s}</div>`).join('')}</div></div><div class="po-lbl">The Lord's ${won ? 'favour' : 'judgement'}</div></div>
        <div class="po-ret"><div class="po-lbl">${won && !broken ? 'Returned' : 'Lost'}</div><div class="po-num">${won && !broken ? (rep.wagerReturn ?? stake) : '0'}</div></div>
      </div>` : ''}
      <div class="rgrid">
        ${cell('xp', `<div class="rcell xp"><div class="rv" data-to="${xp}">0</div><div class="rk">XP</div>`)}
        ${cell('ess', `<div class="rcell ess ${coin < 0 ? 'neg' : ''}"><div class="rv" data-to="${coin}">0</div><div class="rk">Essence</div>`)}
        ${cell('fav', `<div class="rcell fav"><div class="rv" data-to="${fav}">0</div><div class="rk">Favour${won && tier ? ` <b>${fmtM(tier.mult)}</b>` : ''}</div>`)}
      </div>
      ${favBar}
      ${shows('ess') ? `<div class="po-total">Life essence <b class="po-le">${Math.round(rep.leBefore ?? 0)}</b></div>` : '<b class="po-le" hidden></b>'}
      <div class="po-stamp">${won ? (tier ? 'PAID' : broken ? 'BROKEN' : 'SPARED') : 'TAKEN'}</div>
      <div class="acts"><button class="btn big ${won ? 'green' : ''} ${this.game.run?.tutorial ? 'nudge' : ''}" data-act="cont">${btnTxt}</button></div>
      <div class="po-skip">${TAP}</div>
    </div></div>`;
    const el = this.root.querySelector('.payout'), wrap = this.root.querySelector('.payout-wrap');
    const timers = [], raf = new Set();
    let done = false;
    const at = (ms, f) => timers.push(setTimeout(() => { if (!done) f(); }, ms));
    const stop = () => { done = true; timers.forEach(clearTimeout); raf.forEach(cancelAnimationFrame); };
    const count = (node, from, to, ms, onStep) => new Promise(res => {
      const t0 = performance.now();
      let last = from;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        const v = Math.round(from + (to - from) * e);
        if (v !== last) { onStep?.(v, last); last = v; }
        node.textContent = node.classList.contains('po-le') ? String(v) : sign(v);
        if (k < 1 && !done) raf.add(requestAnimationFrame(step)); else res();
      };
      raf.add(requestAnimationFrame(step));
    });
    const rain = (n, gold) => {
      const box = wrap.querySelector('.coinrain');
      for (let i = 0; i < n; i++) {
        const c = document.createElement('i');
        c.className = gold ? 'gold' : '';
        c.style.cssText = `left:${Math.random() * 100}%;--d:${(0.9 + Math.random() * 1.3).toFixed(2)}s;--dl:${(Math.random() * 0.9).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(0.6 + Math.random() * 0.8).toFixed(2)}`;
        box.appendChild(c);
        setTimeout(() => c.remove(), 3400);
      }
    };
    const cells = [...el.querySelectorAll('.rcell')];
    const settle = () => {
      if (done) return;
      stop();
      el.classList.add('spun', 'stamped', 'counted');
      const st = el.querySelector('.po-strip');
      if (st) { st.style.transition = 'none'; st.style.transform = `translateY(${-(strip.length - 1)}em)`; }
      for (const c of cells) { c.classList.add('in'); const v = c.querySelector('.rv'); v.textContent = sign(+v.dataset.to); }
      el.querySelector('.po-le').textContent = Math.round(rep.leAfter ?? 0);
      favEnd();
    };
    const favEnd = () => { const f = el.querySelector('.po-fav'); if (!f) return; f.querySelector('.pf-new').style.width = Math.min(100, favTo / goal * 100) + '%'; f.querySelector('.pf-n').textContent = `${Math.round(favTo)} / ${goal}`; f.classList.add('grown', 'told'); };
    wrap.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) settle(); });
    this.settleResults = settle;
    // ---- the sequence ----
    SFX.thunk();
    let tReel = 350;
    if (stake) {
      at(250, () => el.classList.add('show-stake'));
      at(tReel, () => {
        const st = el.querySelector('.po-strip');
        el.classList.add('spinning');
        st.style.transform = `translateY(${-(strip.length - 1)}em)`;
        // decelerating ticks that follow the strip
        const n = strip.length - 1, dur = 2100;
        for (let i = 1; i <= n; i++) { const k = i / n; const t = dur * (1 - Math.pow(1 - k, 1 / 3.2)); at(tReel + t, () => SFX.tick(0.6 + k)); }
      });
      tReel += 2200;
    }
    at(tReel, () => {
      el.classList.remove('spinning'); el.classList.add('spun', 'stamped');
      if (won && !broken) { SFX.jackpot(tier ? (tier.mult >= 5 ? 3 : tier.mult >= 2.5 ? 2 : 1) : 1); rain(tier ? 30 + tier.mult * 14 : 18, !!tier); wrap.classList.add('flash'); }
      else { SFX.houseWins(); wrap.classList.add('shake'); }
    });
    // the three numbers roll in one after another
    cells.forEach((c, i) => at(tReel + 450 + i * 520, () => {
      c.classList.add('in');
      const v = c.querySelector('.rv'), to = +v.dataset.to;
      count(v, 0, to, 700 + Math.min(700, Math.abs(to) * 2), (nv, ov) => {
        if (c.classList.contains('ess') && to > 0 && Math.floor(nv / 8) !== Math.floor(ov / 8)) { SFX.pour(0.6); if (Math.random() < 0.35) rain(1, true); }
        else if (Math.abs(nv - ov) && Math.random() < 0.25) SFX.tick(0.5);
      });
    }));
    // the favour bar grows, then says what is next
    at(tReel + 450 + cells.length * 520 + 200, () => {
      const f = el.querySelector('.po-fav'); if (!f) return;
      f.classList.add('grown'); f.querySelector('.pf-new').style.width = Math.min(100, favTo / goal * 100) + '%';
      const n = f.querySelector('.pf-n'), t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 1100), v = Math.round(favFrom + (favTo - favFrom) * (1 - Math.pow(1 - k, 3)));
        n.textContent = `${v} / ${goal}`;
        if (k < 1 && !done) return raf.add(requestAnimationFrame(step));
        n.textContent = `${Math.round(favTo)} / ${goal}`; f.classList.add('told');
        if (favTo >= goal) { SFX.lord?.(); rain(12, true); } else SFX.tick?.(0.8);
      };
      raf.add(requestAnimationFrame(step));
    });
    at(tReel + 450 + cells.length * 520 + 300, () => {
      const le = el.querySelector('.po-le');
      count(le, Math.round(rep.leBefore ?? 0), Math.round(rep.leAfter ?? 0), 900).then(() => { if (!done) { el.classList.add('counted'); if (won) SFX.coin(); done = true; } });
    });
  }

  // ---------- end of run ----------
  runEnd(summary, again) {
    this.clear();
    const { result, unlocks, decrees, run } = summary;
    // a new parasite gets its own big moment first: what it is, and what it does for you
    if (unlocks.length && !summary.popped) {
      summary.popped = true;
      this.powerPopup(unlocks.map(u => ({ kicker: 'NEW PARASITE UNLOCKED', icon: parasiteSVG(u), title: PARASITES[u].name.toUpperCase(),
        lines: [`Lives in: ${esc(PARASITES[u].where.toLowerCase())}`, `<b>${esc(PARASITES[u].style)}</b>`, 'Pick it when you start your next run: it changes how the whole run plays.'] })), () => this.runEnd(summary, again));
      return;
    }
    const win = result.win;
    const why = { decree: 'The Decree is fulfilled. The Lord is sated, for now. You are permitted to sleep in its gut.', starved: 'Your life essence ran dry. The Lord reels you back, and you will feel every year of eternity.', time: 'Two hundred and fifty years have passed. The Decree is unfulfilled. The Lord opens its mouth.', host: 'No body would have you. The Lord reels you home to burn.' }[result.cause];
    this.act('again', () => again());
    this.root.innerHTML = `<div class="runend ${win ? 'win' : ''}">
      <div class="lord-eye" style="width:300px;height:140px">${eyeSVG(1, win ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${win ? 'THE LORD IS PLEASED' : 'ETERNAL TORMENT'}</h1>
      <div class="rsub">${why}</div>
      <div class="rsub" style="font-size:16px">Year ${Math.min(RULES.runYears, Math.floor(run.year))} · ${run.hostsUsed} ${run.hostsUsed === 1 ? "host" : "hosts"} · ${run.stats.kills} slain · satisfaction ${Math.round(run.satPeak)} at its peak</div>
      ${unlocks.length ? `<div class="section-h" style="width:600px">New parasites</div><div class="unlock-list">${unlocks.map(u => `<div class="unlock frame">${parasiteSVG(u)}<div class="un">${PARASITES[u].name}</div><div class="ud">${PARASITES[u].style}</div></div>`).join('')}</div>` : '<div class="rsub" style="font-size:15px">No new parasite stirs. Try other paths: old age, rending, puppets, wagers, many bodies, speed.</div>'}
      ${decrees.length ? `<div class="rsub" style="color:var(--gold)">A new Decree is unsealed: ${decrees.map(d => DECREES.find(x => x.id === d).name).join(', ')}</div>` : ''}
      <button class="btn big green" data-act="again">Return to the dark</button>
    </div>`;
  }
}

// The Tower on the town painting: a dark spire in the mist behind the smithy. Lit windows when open, chains when shut.
// the built-in layout for assets/bg/hamlet.png; the same numbers live in assets/town/hamlet-layout.json
const DEFAULT_TOWN = {
  image: 'assets/bg/hamlet.png', width: 1672, height: 941,
  spots: {
    leave: { rect: [0, 55, 14, 25], label: [7, 54] }, missions: { rect: [13.5, 41, 16.5, 34], label: [21.5, 40] },
    worm: { rect: [31, 12, 19, 50], label: [40, 24] }, weaponsmith: { rect: [49, 38, 13.5, 35], label: [55.5, 37] },
    armourer: { rect: [62.5, 38, 10.5, 35], label: [67.5, 47] }, advisors: { rect: [73, 42, 11, 33], label: [78.5, 41] },
    ledger: { rect: [84.5, 2, 15.5, 46], label: [91.5, 22] }, apothecary: { rect: [84.5, 48, 15.5, 27], label: [92, 52] },
  },
  tower: { rect: [17.5, 7, 11, 30], label: [23, 2.5], drawn: true },
  signs: { weaponsmith: [54.5, 46], armourer: [70.5, 52], apothecary: [96, 60] },
};
// hanging shop signs, for a painting that doesn't show which seller is which
const SHOP_SIGN = {
  weaponsmith: '<path d="M14 40 L40 14 M40 40 L14 14" stroke="#d6d4cc" stroke-width="4" stroke-linecap="round"/><path d="M12 36 L18 42 M36 42 L42 36" stroke="#b89a52" stroke-width="4" stroke-linecap="round"/>',
  armourer: '<path d="M15 34 C15 18 39 18 39 34 L39 42 L15 42 Z" fill="#a9a59a" stroke="#2a1a14" stroke-width="2"/><rect x="15" y="29" width="24" height="4" fill="#2a1a14"/><rect x="25.5" y="29" width="3" height="13" fill="#b89a52"/>',
  apothecary: '<path d="M22 12 H32 V22 L40 38 C42 43 38 45 34 45 H20 C16 45 12 43 14 38 L22 22 Z" fill="#2c5a3a" stroke="#2a1a14" stroke-width="2"/><path d="M16 36 H38 L40 40 C41 43 38 44 34 44 H20 C16 44 13 43 14 40 Z" fill="#7dff8f" opacity="0.8"/><rect x="21" y="9" width="12" height="4" fill="#6b4a2a"/>',
};
// open the game with ?townspots to see every clickable place outlined, and the pointer's position in % (for lining up a new painting)
const SPOTS_DEBUG = typeof location !== 'undefined' && /[?&]townspots/.test(location.search);

function towerArt(open) {
  const win = (x, y) => `<rect x="${x}" y="${y}" width="6" height="11" rx="3" fill="${open ? '#ff5a2a' : '#1a1414'}" ${open ? 'filter="url(#twGlow)"' : ''}/>`;
  const rows = [52, 82, 112, 142, 172, 202, 232];
  return `<svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="twFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="twMask"><rect width="100" height="300" fill="url(#twFade)"/></mask>
      <filter id="twGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g mask="url(#twMask)">
      <path d="M50 0 L64 34 H36 Z" fill="#2a262a" stroke="#0c0a0c" stroke-width="2"/>
      <path d="M30 34 H70 V42 H66 V38 H60 V42 H54 V38 H46 V42 H40 V38 H34 V42 H30 Z" fill="#3a3438" stroke="#0c0a0c" stroke-width="1.5"/>
      <path d="M32 42 H68 L74 300 H26 Z" fill="#3a3438" stroke="#0c0a0c" stroke-width="2"/>
      <path d="M40 60 H46 M56 90 H62 M38 120 H44 M58 150 H64 M42 180 H48 M54 210 H60 M40 250 H46" stroke="#252024" stroke-width="2"/>
      ${rows.map((y, i) => win(i % 2 ? 54 : 40, y)).join('')}
      <path d="M62 60 L72 64 L70 100 L64 96 Z" fill="#8e1b1b" stroke="#0c0a0c" stroke-width="1"/>
      ${open ? '' : `<path d="M24 90 L76 150 M76 90 L24 150 M24 170 L76 230 M76 170 L24 230" stroke="#6a6a6a" stroke-width="4" stroke-dasharray="6 3"/>`}
    </g></svg>`;
}
// little animated gesture diagrams for the tutorial hints
// little animated gesture diagrams: the trail draws itself and, in demo mode, a cursor performs it over the enemy
function gestureSVG(kind, demo = false) {
  const g = '#9dffb0';
  const G = {
    grasp: { d: 'M45 38 L45 10 L45 56', dur: 2.2, hold: true },
    hurl: { d: 'M22 48 Q40 10 82 20', dur: 1.4, hold: true },
    ground: { d: 'M45 4 L45 58', dur: 1.0 },
    vortex: { d: 'M67 35 A22 22 0 1 1 66.9 34.2', dur: 1.6 },
    rend: { d: 'M45 36 L26 36 L64 36 L26 36 L64 36 L45 36', dur: 1.6, hold: true },
    sever: { d: 'M8 60 L82 10', dur: 0.9 },
    leech: { d: 'M45 62 L45 6', dur: 1.0 },
    smite: { d: 'M18 12 L72 12 L18 58 L72 58', dur: 1.4 },
    boil: { d: 'M45 36 L45.1 36', dur: 1.5, taps: 5 },
    puppet: { d: 'M45 35 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0', dur: 2.0 },
  }[kind];
  if (!G) return '<svg viewBox="0 0 90 70"></svg>';
  const len = 260, rep = 'repeatCount="indefinite"';
  const trail = G.taps ? '' : `<path d="${G.d}" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" values="${len};0;0" keyTimes="0;0.75;1" dur="${G.dur}s" ${rep}/></path>`;
  const tail = kind === 'leech' ? `<path d="M38 16 L45 6 L52 16" stroke="${g}" stroke-width="3" fill="none"/>` : kind === 'ground' ? `<path d="M38 50 L45 60 L52 50" stroke="${g}" stroke-width="3" fill="none"/>` : kind === 'hurl' ? `<path d="M74 14 L84 20 L74 27" stroke="${g}" stroke-width="3" fill="none"/>` : '';
  if (!demo) return `<svg viewBox="0 0 90 70">${trail}${tail}</svg>`;
  // the cursor: a white arrow; a green ring under it means the button is held down
  const ring = G.taps
    ? `<circle r="7" fill="none" stroke="${g}" stroke-width="2.5"><animate attributeName="r" values="3;10;3" dur="${G.dur / G.taps}s" ${rep}/><animate attributeName="opacity" values="1;0;1" dur="${G.dur / G.taps}s" ${rep}/></circle>`
    : G.hold ? `<circle r="6" fill="${g}" opacity=".45"><animate attributeName="r" values="4;8;4" dur="0.6s" ${rep}/></circle>` : `<circle r="4" fill="${g}" opacity=".6"/>`;
  const cursor = `<g>${ring}<path d="M0 0 L0 15 L4 11 L7 18 L10 16.5 L7 10 L12 10 Z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>
    <animateMotion path="${G.d}" dur="${G.dur}s" ${rep} keyPoints="0;1;1" keyTimes="0;0.75;1" calcMode="linear"/></g>`;
  return `<svg viewBox="0 0 90 70">${trail}${tail}${cursor}</svg>`;
}
