// PARAXITICAL — the App, the scripted first fight of a new player (docs/tutorial-plan.md, Part C step 2).
// These methods are part of the App class (js/main.js joins them in with mixin).
import { log } from './teach.js';
import { rescueDue, startRescue } from './rescue.js';

export class AppFirstFight {
  // ---------- the first fight (docs/tutorial-plan.md, Part C step 2) ----------
  // One small fight that waits for the player at each beat: watch the body fight, move the worm, hold a foe,
  // let it go, wait for the gift to rest, then use it alone. The host can't fall below 30% here.
  startFirstFight() {
    const b = this.battle, g = this.game;
    const F = this.firstFight = { beat: '', t: 0, moved: 0, lastP: null, hostDmg: b.host.dmg };
    const next0 = b.nextWave.bind(b);
    b.nextWave = () => { if (F.beat === 'use') next0(); };
    const hurt = b.hurtHost.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, Math.max(0, b.host.hp - b.host.hpMax * 0.3)), src);
    b.inputLock = true;
    this.firstBeat('watch');
  }
  firstBeat(beat) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    F.beat = beat; F.t = 0;
    log('first_fight', { beat });
    const say = (big, small = '') => T.words(`<b>${big}</b>${small ? `<small>${small}</small>` : ''}`);
    if (beat === 'watch') {
      const e = b.spawnEnemy('grunt', 1); e.hp = e.hpMax = 14; F.watchFoe = e;
      say('YOUR BODY FIGHTS ON ITS OWN', 'just watch it');
    } else if (beat === 'move') {
      b.inputLock = false; F.moved = 0; F.lastP = null;
      say('YOU ARE THE WORM', 'move your mouse (or finger): that green worm is you');
    } else if (beat === 'hold') {
      T.words(null);
      b.host.dmg = F.hostDmg * 0.04; // the body holds back: these two are for the worm
      for (const side of [1, 1]) b.spawnEnemy('grunt', side);
    } else if (beat === 'drop') {
      say('LIFT IT HIGH · LET GO', 'drag up, then release');
    } else if (beat === 'rest') {
      say('NOW IT MUST REST', 'watch the hand at the bottom fill up');
    } else if (beat === 'use') {
      b.host.dmg = F.hostDmg;
      say('CLEAR THEM', 'the body fights, you grab');
      setTimeout(() => { if (this.firstFight === F) T.words(null); }, 4000);
      b.nextWave();
    }
  }
  updateFirstFight(dt) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    if (b.result) { this.firstFight = null; b.inputLock = false; return; }
    F.t += dt;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    if (F.beat === 'watch') { if (F.watchFoe.dead && (F.done = (F.done || 0) + dt) > 2.2 && F.t > 4) this.firstBeat('move'); return; } // December 18: the words stay up longer
    if (F.beat === 'move') {
      const P = b.pointer, p = { x: P.x, y: P.y };
      if (F.lastP) F.moved += Math.hypot(p.x - F.lastP.x, p.y - F.lastP.y);
      F.lastP = p;
      if (F.moved > 380 && F.t > 3.5) this.firstBeat('hold');
      return;
    }
    // keep two grabbable foes on the field while the lessons run
    if (['hold', 'drop', 'rest'].includes(F.beat)) {
      const free = foes.filter(e => e.grabbable() && !e.grabbed);
      if (free.length + b.spawnQueue.length < (b.grab ? 1 : 2)) b.spawnQueue.push({ t: 0.3, type: 'grunt', side: 1 });
    }
    if (F.beat === 'hold') {
      if (!T.lessonNow && !b.grab && foes.some(e => e.grabbable() && Math.abs(e.pos.x - b.host.pos.x) < 8))
        T.lesson('grasp', { words: 'HOLD IT', again: false, onDone: () => this.firstBeat('drop') });
      if (b.grab && !T.lessonNow) this.firstBeat('drop');
      return;
    }
    if (F.beat === 'drop') { if (!b.grab) this.firstBeat('rest'); return; }
    if (F.beat === 'use' && rescueDue(this)) { startRescue(this); return; } // the fight is nearly won: the ambush
    if (F.beat === 'rest') {
      if (b.ready('grasp', true) && !F.nowSaid && F.t > 2.5) { F.nowSaid = true; T.words('<b>NOW — AGAIN</b><small>on your own</small>'); }
      if (b.grab && F.nowSaid) { T.words(null); this.firstBeat('use'); }
    }
  }
}
