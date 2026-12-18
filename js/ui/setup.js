// PARAXITICAL — UI, the start of a run: choosing the parasite and decree, the Lord speaking, the Lord's boons.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, PARASITES, PARASITE_ORDER, DECREES } from '../game/data.js';
import { eyeSVG, parasiteSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { RELICS, BOONS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';

export class UISetup {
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
}
