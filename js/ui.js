// HOSTBOUND — all screens and the battle HUD (DOM over the WebGL canvas).
import { statEstimate } from "./game.js";
import { TUNE, RULES, WORLDS, STAT_KEYS, STAT_NAMES, STAT_DESC, TRAITS, SPELLS, SPELL_ORDER, PASSIVES, UPGRADES, ADVISORS, PARASITES, PARASITE_ORDER, DECREES, LORD, MISSION_TYPES, BOSSES, ATTRS, SKILL_TREE } from './data.js';
import { SPELL_ICON, eyeSVG, planetSVG, posterPic, advisorFace, vinesSVG, spiresSVG, parasiteSVG, WHISPER_ICON } from './icons.js';
import { portrait } from './portraits.js';
import { worldToScreen } from './render.js';
import { SFX, AUDIO, setVolumes } from './audio.js';
import { ART } from './art.js';
import { ENEMIES } from './data.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEYS = { grasp: 'Q', hurl: 'W', ground: 'E', vortex: 'R', rend: 'A', sever: 'S', boil: 'D', puppet: 'F' };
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
    window.addEventListener('resize', () => this.resizeTrail());
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = this.actions[el.dataset.act];
      if (fn) { SFX.ui(); fn(el.dataset.arg, el, e); }
    });
    // a soft tick when the cursor finds something clickable
    let lastHover = null;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest?.('[data-act]:not(:disabled), .btn:not(:disabled)');
      if (el && el !== lastHover && performance.now() - (this.hoverT || 0) > 60) { this.hoverT = performance.now(); SFX.hover(); }
      lastHover = el;
    });
  }
  get game() { return this.app.game; }
  act(name, fn) { this.actions[name] = fn; return name; }
  clear() { this.root.innerHTML = ''; this.over.innerHTML = ''; this.hudEl = null; this.clearGhost(); this.hintFor = null; $('#labels').innerHTML = ''; this.veil(); this.settleResults = null; }
  // every screen change dips through black like a candle guttering
  veil() { const v = $('#veil'); if (!v) return; v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); this.root.classList.remove('enter'); void this.root.offsetWidth; this.root.classList.add('enter'); }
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
      <div class="title-screen">
        <div class="logo-sub">a parasite's gamble</div>
        <div class="logo">HOSTBOUND</div>
        <div class="orn" style="width:520px"><span class="diamond"></span></div>
        <div class="title-menu">
          ${cont ? `<button class="btn big green" data-act="continue">Continue the Run</button>` : ''}
          <button class="btn big ${cont ? '' : 'green'}" data-act="new">${cont ? 'Abandon and Begin Anew' : 'Begin'}</button>
          <button class="btn" data-act="how">How to Play</button>
          <button class="btn" data-act="settings">Settings</button>
        </div>
        <div class="title-foot">Runs finished: ${g.meta.runs} · Decrees fulfilled: ${g.meta.wins} · Parasites known: ${g.meta.parasites.length} / ${PARASITE_ORDER.length}</div>
      </div>`;
  }

  settings() {
    this.act('closeOver', () => this.over.innerHTML = '');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame" style="width:520px">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>Settings</h2><div class="sub">Sound and gore</div>
      <div class="kv" style="grid-template-columns:160px 1fr">
        <div class="k">Master volume</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.volume}" id="s-vol">
        <div class="k">Music</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.music}" id="s-mus">
        <div class="k">Effects</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.sfx}" id="s-sfx">
        <div class="k">Gore</div><select id="s-gore" class="btn" style="padding:6px"><option value="1">Full</option><option value="0.4">Reduced</option><option value="0">Off</option></select>
      </div>
      <p style="color:var(--dim);font-style:italic;margin-top:18px">HOSTBOUND contains explicit dismemberment. Recommended for ages 18 and over.</p>
    </div></div>`;
    const bind = (id, k) => $('#' + id).addEventListener('input', (e) => { AUDIO[k] = +e.target.value; setVolumes(); });
    bind('s-vol', 'volume'); bind('s-mus', 'music'); bind('s-sfx', 'sfx');
    const gs = $('#s-gore'); gs.value = TUNE.gore >= 1 ? '1' : TUNE.gore > 0 ? '0.4' : '0';
    gs.addEventListener('change', (e) => { TUNE.gore = +e.target.value; });
  }

  howToPlay() {
    this.act('closeOver', () => this.over.innerHTML = '');
    const sp = SPELL_ORDER.map(s => `<div class="tnode"><div class="tn">${SPELL_ICON[s]}${SPELLS[s].name}</div><div class="tg">${SPELLS[s].gesture}</div><div class="tt">${SPELLS[s].desc}</div></div>`).join('');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>The Worm's Catechism</h2><div class="sub">You are a parasite in service of a god. You have 250 years.</div>
      <div class="kv">
        <div class="k">The gamble</div><div>Pick a world by its whispers, then a body by its omen. You only see faint truths. Whispers can lie; paid advisors never do.</div>
        <div class="k">Life essence</div><div>Your only currency. Possessing costs essence, riding a host costs essence every year, and you can wager essence on missions. At zero, you are dragged to eternal torment.</div>
        <div class="k">Missions</div><div>Your host fights on its own. You fight with your mind: the mouse is telekinesis. Win, and the Lord's satisfaction grows, multiplied by your wager.</div>
        <div class="k">Aging</div><div>Every mission costs years. Hosts grow, peak and decline, then die of age. No host lasts more than about 15 minutes of play. Leave a host in town, at the Black Well, for a partial refund.</div>
        <div class="k">The Decree</div><div>Reach the Lord's satisfaction thresholds to unlock Decree missions. Fulfil all three before year 250.</div>
        <div class="k">Growth</div><div>Upgrades from the Smith die with the host. Worm XP buys spell tiers and passives that last the whole run. Finished runs unlock new parasites.</div>
      </div>
      <div class="section-h">Spells</div><div class="tree">${sp}</div>
      <p style="color:var(--dim);font-style:italic">C: Cocoon (once unlocked). Backtick (\`): developer tuning panel.</p>
    </div></div>`;
  }

  // ---------- run setup: parasite and decree ----------
  runSetup() {
    this.clear();
    const g = this.game;
    let para = g.meta.parasites.includes('vermis') ? 'vermis' : g.meta.parasites[0];
    let dec = 'bells';
    const draw = () => {
      const pc = PARASITE_ORDER.map(id => {
        const P = PARASITES[id], un = g.meta.parasites.includes(id);
        return `<div class="para ${un ? '' : 'locked'} ${para === id ? 'sel' : ''}" ${un ? `data-act="para" data-arg="${id}"` : ''}>
          ${parasiteSVG(id)}<div class="pn">${un ? P.name : 'Unknown Parasite'}</div><div class="pw">${un ? P.where : '???'}</div>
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
        <div style="display:flex;justify-content:center;margin-top:22px"><button class="btn big green" data-act="begin">Wake the Worm</button></div>
      </div></div>`;
    };
    this.act('para', (id) => { para = id; draw(); });
    this.act('dec', (id) => { dec = id; draw(); });
    this.act('back', () => this.title());
    this.act('begin', () => this.app.startRun(para, dec));
    draw();
  }

  // ---------- the Lord speaks ----------
  lordSpeech(lines, done) {
    let i = 0;
    SFX.lord();
    const show = () => {
      this.over.innerHTML = `<div class="lord" data-act="lordNext"><div class="lord-eye">${eyeSVG(1)}</div><div class="lord-line">${[...lines[i]].map((c, k) => `<span class="ch" style="animation-delay:${k * 0.035}s">${esc(c)}</span>`).join('')}</div><div class="lord-hint">click to continue</div></div>`;
    };
    this.act('lordNext', () => {
      i++;
      if (i >= lines.length) { this.over.innerHTML = ''; done && done(); }
      else { show(); if (Math.random() < 0.5) SFX.whisper(); }
    });
    show();
  }

  // ---------- top plaques ----------
  plaques(extra = '') {
    const r = this.game.run;
    return `<div class="stat-plaques">
      <div class="sp plaque"><span class="flame"></span>Life Essence<b>${Math.round(r.le)}</b></div>
      <div class="sp plaque">⧗ Year<b>${Math.floor(r.year)}</b><span style="color:var(--bone2)">/ ${RULES.runYears}</span></div>
      ${extra}</div>`;
  }

  // ---------- star chart ----------
  chart(offers) {
    this.clear();
    const g = this.game;
    this.act('world', (i) => this.app.chooseWorld(+i));
    this.act('ledger', () => this.panelLedger());
    this.act('worm', () => this.panelWorm());
    const cards = offers.map((o, i) => {
      const w = WORLDS.find(x => x.id === o.id);
      return `<div class="world-card frame" data-act="world" data-arg="${i}">
        <div class="planet">${planetSVG(w)}</div>
        <div class="world-name">${w.name}</div><div class="world-epithet">${w.epithet}</div>
        <ul class="whispers">${o.whispers.map(wh => `<li><span class="wi">${WHISPER_ICON[wh.attr] || '✦'}</span>“${esc(wh.text)}”</li>`).join('')}</ul>
        <div class="world-lore">${esc(w.lore)}</div>
        <div class="world-meta"><span><span class="flame"></span> ~${o.cost} LE a body</span></div>
      </div>`;
    }).join('');
    this.root.innerHTML = `<div class="screen">
      <div class="topbar"><div class="brand">HOSTBOUND</div>${this.plaques()}</div>
      <div class="screen-title" style="top:80px"><span class="dropcap">W</span><span class="t parchment" style="font-size:24px">here will you crawl?</span></div>
      <div class="chart" style="top:160px">${cards}</div>
      <div class="keyhints"><span>The whispers are faint. ${g.gate('lies') ? 'Some of them lie.' : ''}</span><span><button class="btn" data-act="worm">Worm</button>&nbsp;<button class="btn" data-act="ledger">Ledger</button></span></div>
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
    };
    this.act('selc', (i) => { if (+i !== sel) { SFX.hover(); select(+i); } });
    this.act('consult', (arg) => {
      const [ci, id] = arg.split(':');
      const text = g.consult(cands[+ci], id);
      if (!text) { this.toast('Not enough life essence'); SFX.deny(); return; }
      SFX.whisper(); SFX.coin();
      speech = { who: id, text: `${cands[+ci].title}: ${text}` };
      // refresh only the consulted card and the advisors' words, then highlight it
      const card = this.root.querySelectorAll('.vcard')[+ci];
      if (card) { const t = document.createElement('div'); t.innerHTML = cardHtml(cands[+ci], +ci); const n = t.firstElementChild; n.classList.add('noanim'); card.replaceWith(n); }
      const strip = this.root.querySelector('.advisors-strip'); if (strip) strip.innerHTML = advStripHtml();
      select(+ci);
    });
    this.act('possess', () => this.app.possess(cands[sel]));
    this.act('backChart', () => this.app.backToChart());
    const statRows = (h) => STAT_KEYS.map(k => {
      const known = h.revealed[k];
      const v = h.stats[k];
      const pip = (x) => Math.max(1, Math.round(Math.min(20, x) / 20 * 7));
      // a known stat is solid; a hidden one shows the rough read: likely up to lo, maybe up to hi
      if (known) {
        const n = pip(v);
        return `<div class="srow known"><span>${STAT_NAMES[k]}</span><span class="pips">${Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span><span class="v">${v}</span></div>`;
      }
      const [lo, hi] = statEstimate(h, k), a = pip(lo), b = Math.max(a + 1, pip(hi));
      return `<div class="srow" title="Hidden. The worm guesses ${lo} to ${hi}."><span>${STAT_NAMES[k]}</span><span class="pips">${Array.from({ length: 7 }, (_, i) => `<i class="${i < a ? 'guess' : i < b ? 'maybe' : ''}"></i>`).join('')}</span><span class="v est">${lo}–${hi}</span></div>`;
    }).join('');
    const advBtns = (i) => Object.keys(ADVISORS).map(id => {
      const un = g.advisorUnlocked(id);
      return un ? `<button class="btn" data-act="consult" data-arg="${i}:${id}" title="${esc(ADVISORS[id].desc)}">${ADVISORS[id].name.replace('The ', '')} ${g.advisorCost(id)}</button>` : '';
    }).join('');
    const cardHtml = (h, i) => {
        const img = portrait(h, w);
        const facts = [];
        if (h.knowsFate) facts.push(`Dies of ${h.fate.cause === 'age' ? 'old age' : h.fate.cause} near ${h.fate.age}`);
        if (h.knowsAffinity) facts.push(`Best: ${MISSION_TYPES[h.affinity.best].label}, worst: ${MISSION_TYPES[h.affinity.worst].label}`);
        if (h.revealedTraits.length) facts.push(h.revealedTraits.map(t => TRAITS[t].name).join(', '));
        return `<div class="vcard ${sel === i ? 'sel' : ''}" data-act="selc" data-arg="${i}">
          <div class="vportrait"><div class="halo"></div><div class="spires">${spiresSVG()}</div><img src="${img}" alt=""></div>
          <div class="vinfo parchment">
            <div class="vhead"><div class="vt">${h.title}</div><div class="age">Age ${h.age}</div></div>
            <div class="vname">${esc(h.name)}</div>
            <div class="omen"><span class="o-ic">✠</span><span>Omen: “${esc(h.omen)}”</span></div>
            <div class="cost-banner">Possession cost <b><span class="flame"></span>${h.cost}</b></div>
            <div class="statgrid"><div class="q">${Object.keys(h.revealed).length >= 5 ? '✓' : '?'}</div>${statRows(h)}</div>
            ${facts.length ? `<div style="font-size:13px;margin-top:6px;font-style:italic">${facts.map(esc).join(' · ')}</div>` : ''}
            <div class="vadv">${advBtns(i)}</div>
          </div>
        </div>`;
    };
    const advStripHtml = () => Object.keys(ADVISORS).map(id => {
        const un = g.advisorUnlocked(id);
        const said = speech.who === id ? speech.text : (un ? ADVISORS[id].desc : `Arrives after ${ADVISORS[id].unlockAt} missions.`);
        return `<div class="adv ${un ? '' : 'locked'}"><div class="face">${advisorFace(id)}</div><div><div class="an">${ADVISORS[id].name}</div><div class="aq">${esc(said)}</div></div></div>`;
      }).join("");
    const draw = () => {
      const cardsHtml = cands.map((h, i) => cardHtml(h, i)).join("");
      const advStrip = advStripHtml();
      this.root.innerHTML = `<div class="vessel">
        <div class="vines">${vinesSVG()}</div>
        <div class="topbar"><div class="brand">HOSTBOUND</div>${this.plaques()}</div>
        <div class="screen-title"><span class="dropcap">C</span><span class="t parchment">hoose your vessel</span></div>
        <div class="vessel-sub parchment">${offer.whispers.map(x => esc(x.text)).join(' ')}</div>
        <div class="world-panel">
          <div class="wp-head frame"><div><div class="small">SELECTED WORLD</div><div class="name">${w.name}</div><div class="meta">${w.epithet}</div></div><div class="seal">${w.name[0]}</div></div>
          <div class="planet wp-planet">${planetSVG(w)}</div>
          <div class="wp-list frame"><ul class="whispers">${offer.whispers.map(wh => `<li><span class="wi">${WHISPER_ICON[wh.attr] || '✦'}</span>${esc(wh.text)}</li>`).join('')}<li><span class="wi">⧗</span>Lifespans ${w.life[0]}–${w.life[1]}, if the whispers hold</li></ul></div>
        </div>
        <div class="cards">${cardsHtml}</div>
        <div class="advisors-strip frame"><div class="adv-label plaque">Advisors</div>${advStrip}</div>
        <div class="keyhints"><span><button class="btn" data-act="backChart">← World</button></span><span><button class="btn green big" data-act="possess">Possess <span class="pn">${esc(cands[sel].title)}</span></button></span></div>
      </div>`;
    };
    this.vesselKeys = (k) => { if (k === 'enter') this.actions.possess(); if (k === 'q' || k === 'escape') this.actions.backChart(); if (k === 'arrowleft') select((sel + 2) % 3); if (k === 'arrowright') select((sel + 1) % 3); };
    draw();
  }

  possessText(h) {
    this.clear();
    this.root.innerHTML = `<div class="screen pass"><div class="wave-text show" style="top:22%;font-size:34px">YOU ARE ${esc(h.name.toUpperCase())}</div></div>`;
  }

  // ---------- town ----------
  // The hamlet: one painted place, every building visible, click to enter.
  town() {
    this.clear();
    const g = this.game, h = g.host, w = g.world;
    this.act('tab', (t) => this.openTab(t));
    this.act('leave', () => this.confirmLeave());
    const art = ART.get('hamlet') || 'assets/bg/hamlet.png';
    // hotspots in % of the painting (1672 x 941)
    const SPOTS = [
      { id: 'leave', l: 0, t: 55, w: 14, h: 25, name: 'The Black Well', verb: 'Leave this body', lx: 7, ly: 54 },
      { id: 'missions', l: 13.5, t: 41, w: 16.5, h: 34, name: 'Mission Board', verb: 'Choose a mission and wager', lx: 21.5, ly: 40 },
      { id: 'worm', l: 31, t: 12, w: 19, h: 50, name: 'Cathedral of the Lord', verb: 'Grow the worm: spells and passives', lx: 40, ly: 24 },
      { id: 'smith', l: 50, t: 38, w: 23, h: 35, name: 'The Smith', verb: 'Arm the host', lx: 61, ly: 37 },
      { id: 'advisors', l: 73, t: 42, w: 11, h: 33, name: 'Advisor Shrine', verb: 'Pay the dead for truths', lx: 78.5, ly: 41 },
      { id: 'ledger', l: 84.5, t: 2, w: 15.5, h: 73, name: 'The Scriptorium', verb: 'Ledger, decree and bestiary', lx: 91.5, ly: 9 },
    ];
    // tutorial: places the worm doesn't need yet stay shut in fog; newly opened ones pulse until used
    const TAG = { missions: 'Choose a mission', worm: 'Learn a gift', smith: 'Arm your host', advisors: 'Ask the dead', ledger: 'Your goal', leave: 'Leave this body', host: 'Your host' };
    const open = (id) => g.isOpen(id), coach = (id) => g.needsCoach(id);
    const spots = SPOTS.map(s => open(s.id)
      ? `<div class="hspot ${coach(s.id) ? 'coach' : ''}" data-act="tab" data-arg="${s.id}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%;background-image:url('${art}');background-size:${10000 / s.w}% ${10000 / s.h}%;background-position:${s.l / (100 - s.w || 1) * 100}% ${s.t / (100 - s.h || 1) * 100}%"></div>
      <div class="hlabel ${coach(s.id) ? 'coach' : ''}" id="hl-${s.id}" style="left:${s.lx}%;top:${s.ly}%"><div class="hn plaque">${s.name}</div><div class="hv">${coach(s.id) ? TAG[s.id] : s.verb}</div></div>`
      : `<div class="hshut" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%"></div>`).join('');
    const navBtn = (id, label) => open(id) ? `<button class="${coach(id) ? 'coach' : ''}" data-act="tab" data-arg="${id}">${label}</button>` : '';
    const img = portrait(h, w, g.run.parasite);
    this.root.innerHTML = `<div class="hamlet-wrap"><div class="hamlet" style="background-image:url('${art}')">
        <div class="h-eye"></div><div class="h-fog"></div><div class="h-fog b"></div>
        ${spots}
      </div></div>
      <div class="screen pass">
      <div class="topbar"><div class="brand">HOSTBOUND</div><div class="stat-plaques" id="town-plaques"></div></div>
      <div class="place-name">${w.name.toUpperCase()} — ${w.epithet.toUpperCase()}</div>
      ${open("host") ? "" : "<!--"}<div class="host-card frame ${coach("host") ? "coach" : ""}" data-act="tab" data-arg="host" style="pointer-events:auto"><div class="hc-img"><img src="${img}" alt=""></div><div><div class="hc-n">${esc(h.name)}</div><div class="hc-s">${h.title} · age ${h.age} · ${g.agePhase()}</div><div class="hc-s">Click to inspect your host</div></div></div>${open("host") ? "" : "-->"}
      <div class="town-nav" style="pointer-events:auto">
        ${navBtn("host", "☩ Host")}
        ${navBtn("missions", "✠ Missions")}
        ${navBtn("smith", "⚒ Smith")}
        ${navBtn("advisors", "☉ Advisors")}
        ${navBtn("worm", "〰 Cathedral")}
        ${navBtn("ledger", "☰ Ledger")}
      </div>
      ${open("leave") ? `<button class="leave-btn ${coach("leave") ? "coach" : ""}" style="pointer-events:auto" data-act="leave">Leave this body</button>` : ""}
    </div>`;
    this.refreshTown();
  }
  refreshTown() {
    const el = $('#town-plaques');
    if (!el) return;
    const g = this.game, h = g.host;
    el.innerHTML = `<div class="sp plaque"><span class="flame"></span>Life Essence<b>${Math.round(g.run.le)}</b></div>
      <div class="sp plaque">⧗ Year<b>${Math.floor(g.run.year)}</b><span style="color:var(--bone2)">/ ${RULES.runYears}</span></div>
      <div class="sp plaque">☩ Host Age<b>${h.age}</b></div>`;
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

  openTab(t) {
    this.game.touch(t); // the tutorial stops pointing at a place once it has been visited
    document.querySelectorAll(`[data-arg="${t}"].coach, #hl-${t}.coach`).forEach(e => e.classList.remove('coach'));
    if (t === 'missions') this.panelMissions();
    else if (t === 'smith') this.panelSmith();
    else if (t === 'advisors') this.panelAdvisors();
    else if (t === 'host') this.panelHost();
    else if (t === 'worm') this.panelWorm();
    else if (t === 'ledger') this.panelLedger();
    else if (t === 'leave') this.confirmLeave();
  }
  panel(html, wide = true) {
    this.act('closeOver', () => { this.over.innerHTML = ''; this.app.panelClosed?.(); });
    this.over.innerHTML = `<div class="panel-wrap" data-close="1"><div class="panel frame" ${wide ? '' : 'style="width:760px"'}><button class="btn close" data-act="closeOver">✕</button>${html}</div></div>`;
    this.over.firstChild.addEventListener('mousedown', (e) => { if (e.target.dataset.close) this.actions.closeOver(); });
  }
  get panelOpen() { return this.over.innerHTML !== ''; }

  panelMissions() {
    const g = this.game;
    if (!this.missions) this.missions = g.makeMissions();
    const ms = this.missions;
    let sel = 0, stake = 0;
    const maxStake = Math.floor(g.maxStake());
    const draw = () => {
      const m = ms[sel];
      const tier = g.wagerTier(stake);
      const posters = ms.map((m, i) => `<div class="poster parchment tier-${m.tier || 'medium'} ${sel === i ? 'sel' : ''}" data-act="msel" data-arg="${i}">
        ${m.decree ? '<div class="seal gold top">✠</div>' : ''}
        <div class="ptier">${m.tierLabel || 'Medium'}</div>
        <div class="ptype">${m.decree ? 'By Decree' : m.typeLabel}${g.host.knowsAffinity && g.host.affinity.best === m.type ? ' · favoured' : ''}${g.host.knowsAffinity && g.host.affinity.worst === m.type ? ' · ill-suited' : ''}</div>
        <div class="pt">${esc(m.title)}</div>
        <div class="pic">${this.posterArt(m)}</div>
        <div class="ptext">“${esc(m.text)}”</div>
        <div class="prow"><span>Danger</span><span class="skulls">${'☠'.repeat(Math.max(1, Math.round(m.difficulty)))}<span style="opacity:.25">${'☠'.repeat(Math.max(0, 6 - Math.max(1, Math.round(m.difficulty))))}</span></span></div>
        <div class="prow"><span>Years of the host's life</span><span>${m.years}</span></div>
        <div class="prow rew"><span>Reward</span><span><span class="flame"></span>${Math.round(m.reward ?? m.plunder * 1.5)} LE</span></div>
        <div class="prow"><span>Lord's favour</span><span>+${m.satBase}</span></div>
        <div class="prow"><span>Worm XP</span><span>+${m.xpBonus ?? '?'} and kills</span></div>
        ${m.boss ? `<div class="prow" style="color:#7a1414"><span>A great one waits</span><span>${m.decree ? BOSSES[m.boss].name : '???'}</span></div>` : ''}
        ${m.boss ? '<div class="seal">☠</div>' : ''}
      </div>`).join('');
      const tiers = [['Offering', '≤50', 'x1.5'], ['Sacrifice', '≤200', 'x2.5'], ['Covenant', '201+', 'x5']];
      this.panel(`<h2>The Mission Board</h2><div class="sub">Faint notices nailed up by the desperate. Choose one, and wager if you dare.</div>
        <div class="posters ${g.needsCoach('tier') && ms.length > 1 ? 'coach' : ''}" data-tag="Harder jobs pay more, but cost the host more years">${posters}</div>
        <div class="wager frame ${g.needsCoach('wager') && maxStake > 0 ? 'coach' : ''}" data-tag="Stake essence: win and it multiplies, lose and it is gone">
          ${g.isOpen("wager") ? "" : "<div class=\"wt\">Your first hunt. No wager yet.</div><!--"}<div>
            <div class="wt">Wager life essence: <b id="stake-v">${stake}</b> LE ${tier ? `· <span style="color:var(--glow)">${tier.name}: the Lord's favour x${tier.mult}</span>` : '· no wager'}</div>
            ${maxStake > 0 ? `<input type="range" id="stake" min="0" max="${maxStake}" step="5" value="${stake}">` : `<div class="locked">The Lord will accept wagers after your first mission.</div>`}
            <div class="tiers">${tiers.map(t => `<span class="${tier && tier.name === t[0] ? 'on' : ''}">${t[0]} ${t[1]} ${t[2]}</span>`).join('')} <span>· Lost if the host dies.</span></div>
          </div>${g.isOpen("wager") ? "" : "-->"}
          <button class="btn red big" data-act="embark">Embark</button>
        </div>`);
      const s = $('#stake');
      if (s) s.addEventListener('input', (e) => { g.touch('wager'); $('.wager')?.classList.remove('coach'); stake = +e.target.value; const t = g.wagerTier(stake); $('#stake-v').textContent = stake; const wt = $('.wager .wt'); wt.innerHTML = `Wager life essence: <b id="stake-v">${stake}</b> LE ${t ? `· <span style="color:var(--glow)">${t.name}: the Lord's favour x${t.mult}</span>` : '· no wager'}`; document.querySelectorAll('.tiers span').forEach((sp, i) => sp.classList.toggle('on', t && i === ['Offering', 'Sacrifice', 'Covenant'].indexOf(t.name))); });
    };
    this.act('msel', (i) => { g.touch('tier'); this.over.querySelector('.posters')?.classList.remove('coach'); if (+i === sel) return; sel = +i; SFX.hover(); this.over.querySelectorAll('.poster').forEach((p, k) => p.classList.toggle('sel', k === sel)); });
    this.act('embark', () => { this.over.innerHTML = ''; this.app.embark(ms[sel], stake); });
    draw();
  }

  panelSmith() {
    const g = this.game, h = g.host;
    const draw = () => {
      const items = Object.keys(UPGRADES).map(id => {
        const u = UPGRADES[id], rank = h.upgrades[id] || 0, cost = g.upgradeCost(id);
        return `<div class="item"><div class="in">${u.name}</div><div class="id">${u.desc}</div>
          <div class="ir"><span class="rank">${Array.from({ length: u.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
          ${cost == null ? '<span style="color:var(--dim)">Mastered</span>' : `<button class="btn" data-act="buy" data-arg="${id}" ${g.run.le < cost ? "disabled" : ""}><span class="flame"></span> ${cost}</button>`}</div></div>`;
      }).join('');
      this.panel(`<h2>The Smith</h2><div class="sub">Life essence buys iron, scars and draughts for <b>${esc(h.name)}</b>. It all rots with them. You have <b>${Math.round(g.run.le)} LE</b>.</div><div class="shop">${items}</div>`);
    };
    this.act('buy', (id) => { if (g.buyUpgrade(id)) { SFX.coin(); this.app.rebuildHost(); draw(); this.refreshTown(); } });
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
    const ups = Object.keys(h.upgrades).filter(k => h.upgrades[k]).map(k => `${UPGRADES[k].name} ${'◆'.repeat(h.upgrades[k])}`).join(', ') || 'None';
    const mins = Math.floor(h.realTime / 60);
    this.panel(`<div class="cols"><div><div class="big-portrait"><img src="${img}"></div></div><div>
      <h2>${esc(h.name)}</h2><div class="sub">${h.title} of ${w.name} · ridden since year ${Math.floor(h.possessedYear)}</div>
      <div class="kv">
        <div class="k">Age</div><div>${h.age} · ${g.agePhase()} ${lifeKnown ? `· dies of ${h.fate.cause === 'age' ? 'old age' : h.fate.cause} near ${fateAge}` : '· lifespan unknown (ask the Mourner)'}<div class="age-bar"><i style="width:${ageFrac * 100}%"></i></div></div>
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
      if (st === 'ready') act = `<button class="btn green big" data-act="learn" data-arg="${s}">Learn · ${n.cost} XP</button>`;
      else if (st === 'poor') act = `<div class="sneed">Needs ${n.cost} XP · you have ${r.xp}</div>`;
      else if (st === 'locked') act = `<div class="sneed">First learn ${need.join(' and ')}</div>`;
      else if (cost != null) act = `<button class="btn" data-act="tier" data-arg="${s}" ${r.xp < cost ? 'disabled' : ''}>Deepen to tier ${t + 1} · ${cost} XP</button>`;
      else act = `<div class="sneed">Mastered</div>`;
      return `<div class="sdh">${SPELL_ICON[s]} ${S.name}</div><div class="sdg">${S.gesture}</div><div class="sdd">${S.desc}</div>
        <div class="sdt">${S.tiers.map((x, i) => `<div class="${i < t ? 'on' : ''}">${i < t ? '◆' : '◇'} ${x}</div>`).join('')}</div>
        ${S.cd ? `<div class="sdc">Recharge ${S.cd}s</div>` : ''}${act}`;
    };
    const pasHtml = () => Object.keys(PASSIVES).map(id => {
      const p = PASSIVES[id], rank = r.passives[id] || 0, cost = g.passiveCost(id);
      return `<div class="item"><div class="in">${p.name}</div><div class="id">${p.desc}</div><div class="ir"><span class="rank">${Array.from({ length: p.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
        ${cost == null ? '<span style="color:var(--dim)">Mastered</span>' : `<button class="btn" data-act="pas" data-arg="${id}" ${r.xp < cost ? 'disabled' : ''}>${cost} XP</button>`}</div></div>`;
    }).join('');
    // only the parts that change are redrawn, so the panel never jumps
    const refresh = () => {
      const q = (c) => this.over.querySelector(c);
      if (!q('.stree')) return;
      q('.stree').innerHTML = treeHtml(); q('.sdetail').innerHTML = detailHtml(); q('.shop.pas').innerHTML = pasHtml();
      q('.wxp').textContent = r.xp;
    };
    this.panel(`<h2>The Cathedral</h2><div class="sub">${PARASITES[r.parasite].name}. What the worm learns, it keeps for the whole run. XP: <b class="wxp" style="color:var(--glow)">${r.xp}</b></div>
      <div class="skillwrap"><div class="stree">${treeHtml()}</div><div class="sdetail frame">${detailHtml()}</div></div>
      <div class="section-h">Passives</div><div class="shop pas">${pasHtml()}</div>`);
    this.act('spick', (s) => { if (s === pick) return; pick = s; SFX.hover(); refresh(); });
    this.act('learn', (s) => { if (g.learnSpell(s)) { SFX.tithe(); SFX.coin(); this.toast(`${SPELLS[s].name}: ${SPELLS[s].gesture}`, 3000); refresh(); this.app.tutorialTouch?.('learn'); } });
    this.act('tier', (s) => { if (g.upgradeSpell(s)) { SFX.coin(); refresh(); } });
    this.act('pas', (id) => { if (g.buyPassive(id)) { SFX.coin(); refresh(); } });
  }

  panelLedger() {
    const g = this.game, r = g.run, d = g.decree;
    const steps = d.steps.map((s, i) => `<div class="dstep ${i < r.decreeStep ? 'done' : i === r.decreeStep ? 'next' : ''}"><div class="dn">${i < r.decreeStep ? '✓ ' : ''}${s.name}</div><div class="dd">${esc(s.text)}</div><div class="ds">${i < r.decreeStep ? 'FULFILLED' : `Needs ${s.sat} satisfaction`}</div></div>`).join('');
    const hosts = r.stats.hosts.map(h => `<div><span class="y">Y${h.from}–${h.to}</span>${esc(h.name)}, ${h.title.toLowerCase()} · ${h.kills} slain · ${{ battle: 'died in battle', age: 'died of old age', wither: 'withered', plague: 'plague', heart: 'heart burst', left: 'abandoned' }[h.cause] || h.cause} at ${h.age}</div>`).join('') || '<div style="color:var(--dim)">None yet.</div>';
    this.panel(`<h2>The Ledger</h2><div class="sub">Decree: <b>${d.name}</b> · Satisfaction <b style="color:var(--glow)">${Math.round(r.sat)}</b> · Year ${Math.floor(r.year)} of ${RULES.runYears}</div>
      <div class="decree-steps">${steps}</div>
      <div class="section-h">Hosts</div><div class="log">${hosts}</div>
      ${this.bestiaryHTML()}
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
      <div class="hud-host"><div class="hud-portrait"><img src="${img}"></div>
        <div class="bars">
          <div class="bar-row"><span>Host</span><span id="h-hp">0 / 0</span></div><div class="bar hp"><i class="lag" id="h-lag"></i><i id="h-hpb"></i></div>        </div></div>
      <div class="hud-center"><div class="hud-year">YEAR ${Math.floor(g.run.year)} / ${RULES.runYears}</div><div class="hud-le"><span class="flame"></span>LIFE ESSENCE <b id="h-le">0</b></div></div>
      <div class="hud-sat"><div class="eye-icon">${eyeSVG(1)}</div><div class="sat-wrap"><div class="sat-label"><span>SATISFACTION</span><small id="h-satn"></small></div><div class="segbar" id="h-seg">${'<i></i>'.repeat(12)}</div></div></div>
      <div class="boss-bar hidden" id="bossbar"><img class="bb-img" id="bb-img" alt=""><div class="bn" id="bb-n"></div><div class="bt" id="bb-t"></div><div class="bar"><i id="bb-b" style="width:100%"></i></div></div>
      <div class="wave-text" id="wave"></div>
      <div class="lord-say" id="lordsay"></div>
      <div class="combo" id="combo"><div class="n" id="combo-n">3</div><div class="w">CARNAGE</div></div>
      <div class="hint frame" id="hint"></div>
      <div class="spellbar">${spells}</div>
      <div class="hud-brand">HOSTBOUND</div>
      <div class="hud-wager">${esc(battle.mission.title)}<br>${stake ? `Wager <b>${stake} LE</b> · ${g.wagerTier(stake).name}` : 'No wager'}</div>
    </div>`;
    this.hudEl = { hp: $('#h-hp'), hpb: $('#h-hpb'), lag: $('#h-lag'), le: $('#h-le'), seg: $('#h-seg'), satn: $('#h-satn') };
    this.hudSpells = SPELL_ORDER.map(s => [s, document.getElementById('sp-' + s)]).filter(x => x[1]);
    this._cdEls = null;
  }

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
    const foes = Object.keys(ENEMIES).map(k => { const E = ENEMIES[k]; return `<div class="beast">${ART.has('enemy_' + k) ? `<img src="${ART.get('enemy_' + k)}" alt="">` : ''}<div class="bn">${E.name}</div><div class="bd">${E.weight === 'heavy' ? 'Heavy: ground it before you lift it.' : E.ranged ? 'Shoots from afar.' : 'Light: lift and throw.'} ${E.hp} health.</div></div>`; }).join('');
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
    const H = {
      watch: ['Your host fights alone. <b>Watch.</b>', ''],
      grasp: ['<b>Hold</b> an enemy to lift it. Drive it <b>down</b> to slam.', gestureSVG('grasp')],
      hurl: ['Lift, then <b>flick</b> and let go.', gestureSVG('hurl')],
      ground: ['<b>Swipe down</b> fast on an enemy.', gestureSVG('ground')],
      vortex: ['<b>Draw a circle.</b> Press inside to stir.', gestureSVG('vortex')],
      rend: ['Holding one? <b>Shake</b> side to side.', gestureSVG('rend')],
      sever: ['<b>Slash</b> fast across them.', gestureSVG('sever')],
      boil: ['<b>Click</b> one enemy, fast, five times.', gestureSVG('boil')],
      puppet: ['<b>Draw a spiral</b> on an enemy.', gestureSVG('puppet')],
    }[id];
    if (!H) return;
    this.hint(H[0], id === 'watch' ? 6 : 999, H[1]);
    this.hintFor = id;
    this.clearGhost();
    if (id !== 'watch') {
      const gh = document.createElement('div');
      gh.className = 'ghost'; gh.innerHTML = gestureSVG(id === 'hurl' ? 'hurl' : id);
      document.body.appendChild(gh); this.ghost = gh;
      $('#sp-' + id)?.classList.add('coach');
    }
  }
  // keep the ghost gesture floating over the enemy nearest the host
  updateGhost(battle) {
    const gh = this.ghost; if (!gh || !battle) return;
    let best = null, bd = 1e9;
    for (const e of battle.enemies) { if (e.dead || e.boss || e.ally > 0) continue; const d = Math.abs(e.pos.x - battle.host.pos.x); if (d < bd) { bd = d; best = e; } }
    if (!best) { gh.style.opacity = 0; return; }
    const p = worldToScreen(best.center);
    gh.style.opacity = 1; gh.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
  }
  clearGhost() { this.ghost?.remove(); this.ghost = null; document.querySelectorAll('.spell.coach').forEach(e => e.classList.remove('coach')); }
  tutorialDone(id) {
    if (this.hintFor === id || (id === 'hurl' && this.hintFor === 'grasp' && !this.game.run.spells.hurl)) {
      const el = $('#hint'); if (el) el.classList.remove('show');
      this.game.meta.seenTips[id] = true; this.game.saveMeta();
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
  hurtFlash(k) { const el = $('#hurt'); el.style.transition = 'none'; el.style.opacity = k; requestAnimationFrame(() => { el.style.transition = 'opacity 0.6s'; el.style.opacity = 0; }); }
  onCooldown(id, left) { this.toast(`${SPELLS[id].name} returns in ${left.toFixed(1)}s`, 700); }

  // ---------- gesture trail ----------
  resizeTrail() { this.trailCanvas.width = innerWidth * devicePixelRatio; this.trailCanvas.height = innerHeight * devicePixelRatio; }
  trail(stroke) { this.liveStroke = stroke; }
  trailEnd(stroke) { this.liveStroke = null; this.trails.push({ pts: stroke.slice(), t: 0 }); }
  drawTrails(dt) {
    const c = this.tctx, d = devicePixelRatio;
    c.clearRect(0, 0, this.trailCanvas.width, this.trailCanvas.height);
    const drawPts = (pts, alpha) => {
      if (pts.length < 2) return;
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [w, col] of [[14, `rgba(80,255,130,${0.12 * alpha})`], [6, `rgba(150,255,170,${0.5 * alpha})`], [2, `rgba(230,255,235,${0.9 * alpha})`]]) {
        c.strokeStyle = col; c.lineWidth = w * d;
        c.beginPath(); c.moveTo(pts[0].x * d, pts[0].y * d);
        for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x * d, pts[i].y * d);
        c.stroke();
      }
    };
    if (this.liveStroke) drawPts(this.liveStroke, 1);
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i]; t.t += dt;
      drawPts(t.pts, Math.max(0, 1 - t.t / 0.4));
      if (t.t > 0.4) this.trails.splice(i, 1);
    }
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
    const head = won ? (tier ? (tier.mult >= 5 ? 'The Covenant Pays' : 'The Wager Pays') : 'The Dead Pay Out') : (stake ? 'The House Takes All' : 'Your Host Is Lost');
    const sub = won ? (tier ? `${tier.name} of ${stake} essence, honoured.` : 'No wager laid. The fallen still bleed essence.') : (stake ? `${stake} essence, swallowed by the dark.` : 'Nothing was wagered. Only a body was lost.');
    // the reel: a strip of tempting multipliers that settles on the true one
    const pool = ['×0', '×1.5', '×2.5', '×5', '☠', '×1.5', '×2.5', '×0', '☠', '×5'];
    const strip = [];
    for (let i = 0; i < 26; i++) strip.push(pool[Math.floor(Math.random() * pool.length)]);
    strip.push(won ? fmtM(tier ? tier.mult : 1) : '☠');
    const chips = Math.min(12, Math.max(stake ? 2 : 0, Math.round(Math.sqrt(stake) / 1.6)));
    const btnTxt = rep.runEnd ? 'Face the Lord' : rep.hostDied ? 'Find a new host' : 'Return to the hamlet';
    this.act('cont', () => { stop(); cont(); });
    this.root.innerHTML = `<div class="panel-wrap payout-wrap ${won ? 'won' : 'lost'}"><div class="coinrain"></div>
      <div class="results simple payout parchment ${won ? 'won' : 'lost'} tier-${tier ? tier.name.toLowerCase() : 'none'}">
      <div class="po-eye">${eyeSVG(1, won ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${head}</h1>
      <div class="rs">${esc(m.title)} — <i>${sub}</i></div>
      ${stake ? `<div class="po-table">
        <div class="po-stake"><div class="chips">${Array.from({ length: chips }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="po-lbl">Staked</div><div class="po-num">${stake}</div></div>
        <div class="po-reel"><div class="po-win"><div class="po-strip">${strip.map(s => `<div>${s}</div>`).join('')}</div></div><div class="po-lbl">The Lord's ${won ? 'favour' : 'judgement'}</div></div>
        <div class="po-ret"><div class="po-lbl">${won ? 'Returned' : 'Lost'}</div><div class="po-num">${won ? (rep.wagerReturn ?? stake) : '0'}</div></div>
      </div>` : ''}
      <div class="rgrid">
        <div class="rcell ess ${coin < 0 ? 'neg' : ''}"><div class="rv" data-to="${coin}">0</div><div class="rk">Essence</div></div>
        <div class="rcell xp"><div class="rv" data-to="${xp}">0</div><div class="rk">XP</div></div>
        <div class="rcell fav"><div class="rv" data-to="${fav}">0</div><div class="rk">Favor${won && tier ? ` <b>${fmtM(tier.mult)}</b>` : ''}</div></div>
      </div>
      <div class="po-total">Life essence <b class="po-le">${Math.round(rep.leBefore ?? 0)}</b></div>
      <div class="po-stamp">${won ? (tier ? 'PAID' : 'SPARED') : 'TAKEN'}</div>
      <div class="acts"><button class="btn big ${won ? 'green' : ''}" data-act="cont">${btnTxt}</button></div>
      <div class="po-skip">click to settle the bet</div>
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
    };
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
      if (won) { SFX.jackpot(tier ? (tier.mult >= 5 ? 3 : tier.mult >= 2.5 ? 2 : 1) : 1); rain(tier ? 30 + tier.mult * 14 : 18, !!tier); wrap.classList.add('flash'); }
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
    at(tReel + 450 + cells.length * 520 + 300, () => {
      const le = el.querySelector('.po-le');
      count(le, Math.round(rep.leBefore ?? 0), Math.round(rep.leAfter ?? 0), 900).then(() => { if (!done) { el.classList.add('counted'); if (won) SFX.coin(); done = true; } });
    });
  }

  // ---------- end of run ----------
  runEnd(summary, again) {
    this.clear();
    const { result, unlocks, decrees, run } = summary;
    const win = result.win;
    const why = { decree: 'The Decree is fulfilled. The Lord is sated, for now. You are permitted to sleep in its gut.', starved: 'Your life essence ran dry. The Lord reels you back, and you will feel every year of eternity.', time: 'Two hundred and fifty years have passed. The Decree is unfulfilled. The Lord opens its mouth.', host: 'No body would have you. The Lord reels you home to burn.' }[result.cause];
    this.act('again', () => again());
    this.root.innerHTML = `<div class="runend ${win ? 'win' : ''}">
      <div class="lord-eye" style="width:300px;height:140px">${eyeSVG(1, win ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${win ? 'THE LORD IS PLEASED' : 'ETERNAL TORMENT'}</h1>
      <div class="rsub">${why}</div>
      <div class="rsub" style="font-size:16px">Year ${Math.min(RULES.runYears, Math.floor(run.year))} · ${run.hostsUsed} ${run.hostsUsed === 1 ? "host" : "hosts"} · ${run.stats.kills} slain · satisfaction ${Math.round(run.satPeak)} at its peak</div>
      ${unlocks.length ? `<div class="section-h" style="width:600px">New parasites</div><div class="unlock-list">${unlocks.map(u => `<div class="unlock frame">${parasiteSVG(u)}<div class="un">${PARASITES[u].name}</div><div class="ud">${PARASITES[u].style}</div></div>`).join('')}</div>` : '<div class="rsub" style="font-size:15px">No new parasite stirs. Try other paths: old age, rending, puppets, wagers, advisors, speed.</div>'}
      ${decrees.length ? `<div class="rsub" style="color:var(--gold)">A new Decree is unsealed: ${decrees.map(d => DECREES.find(x => x.id === d).name).join(', ')}</div>` : ''}
      <button class="btn big green" data-act="again">Return to the dark</button>
    </div>`;
  }
}

// little animated gesture diagrams for the tutorial hints
function gestureSVG(kind) {
  const g = '#9dffb0';
  const P = {
    grasp: `<circle cx="30" cy="42" r="9" fill="none" stroke="#d4ccb6" stroke-width="2"/><path d="M30 42 Q50 20 80 14" stroke="${g}" stroke-width="3" fill="none" stroke-dasharray="80" stroke-dashoffset="80"><animate attributeName="stroke-dashoffset" values="80;0;0" dur="1.6s" repeatCount="indefinite"/></path><circle r="4" fill="${g}"><animateMotion path="M30 42 Q50 20 80 14" dur="1.6s" repeatCount="indefinite"/></circle>`,
    ground: `<path d="M45 6 L45 50" stroke="${g}" stroke-width="3" stroke-dasharray="50" stroke-dashoffset="50"><animate attributeName="stroke-dashoffset" values="50;0;0" dur="1.2s" repeatCount="indefinite"/></path><path d="M38 44 L45 54 L52 44" stroke="${g}" stroke-width="3" fill="none"/><path d="M15 62 H75" stroke="#d4ccb6" stroke-width="2"/>`,
    vortex: `<circle cx="45" cy="35" r="22" fill="none" stroke="${g}" stroke-width="3" stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" values="140;0;0" dur="1.4s" repeatCount="indefinite"/></circle>`,
    rend: `<circle cx="45" cy="35" r="9" fill="none" stroke="#d4ccb6" stroke-width="2"><animateTransform attributeName="transform" type="translate" values="-14 0;14 0;-14 0" dur="0.4s" repeatCount="indefinite"/></circle><path d="M20 60 L70 60" stroke="${g}" stroke-width="2" stroke-dasharray="4 4"/>`,
    hurl: `<circle cx="22" cy="48" r="8" fill="none" stroke="#d4ccb6" stroke-width="2"/><path d="M22 48 Q40 10 82 20" stroke="${g}" stroke-width="3" fill="none" stroke-dasharray="90" stroke-dashoffset="90"><animate attributeName="stroke-dashoffset" values="90;0;0" dur="0.9s" repeatCount="indefinite"/></path><path d="M74 14 L84 20 L74 27" stroke="${g}" stroke-width="3" fill="none"/>`,
    sever: `<path d="M8 60 L82 10" stroke="${g}" stroke-width="3" stroke-dasharray="90" stroke-dashoffset="90"><animate attributeName="stroke-dashoffset" values="90;0;0" dur="0.9s" repeatCount="indefinite"/></path>`,
    boil: `<circle cx="45" cy="35" r="12" fill="none" stroke="#d4ccb6" stroke-width="2"/><circle cx="45" cy="35" r="5" fill="${g}"><animate attributeName="r" values="3;9;3" dur="0.25s" repeatCount="indefinite"/></circle>`,
    puppet: `<path d="M45 35 m0 0 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0 a12 12 0 0 1 -24 0 a15 15 0 0 1 30 0" fill="none" stroke="${g}" stroke-width="3" stroke-dasharray="200" stroke-dashoffset="200"><animate attributeName="stroke-dashoffset" values="200;0;0" dur="1.6s" repeatCount="indefinite"/></path>`,
  };
  return `<svg viewBox="0 0 90 70">${P[kind] || ''}</svg>`;
}
