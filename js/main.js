// PARAXITICAL — boot, state machine, frame loop, input routing, town walking.
import * as THREE from 'three';
import { R, initRenderer, updateCamera, tick, render, screenToWorld, worldToScreen } from './engine/render.js';
import { BATTLE_ZOOM, LOOK25 } from './sculpt/flag.js';
import { BAKED } from './sculpt/dress25.js';
import { SCENE, buildArena, buildTown, buildVoid, clearWorld, buildTown3D, townDisplay } from './world/scenes.js';
import { initFX, clearFX, updateFX, ring, blood, possessFx } from './engine/fx.js';
import { makeHostBody, makeEnemyBody } from './battle/actors.js';
import { Battle } from './battle/combat.js';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';
import { ART } from './art/art.js';
import { PUPPET } from './art/puppet.js';
import { HOSTART } from './art/hostart.js';
import { initAudio, playMusic, SFX } from './engine/audio.js';
import { WORLDS, LORD, SPELL_ORDER, DEV_BUILD, RULES, SPELLS, TRAITS, STAT_NAMES, TOWER, TRAINING, trainName } from './game/data.js';
import { SPELL_ICON } from './ui/icons.js';
import { initDev } from './dev/dev.js';
import { Teacher, exportLog, log, GESTURE } from './tutorial/teach.js';
import { glow } from './engine/textures.js';
import { rescueDue, startRescue, updateRescue } from './tutorial/rescue.js';
import { MenuFight } from './battle/menufight.js';
import { GFX } from './engine/gfx.js';
// the 3D hamlet's camera: the whole square in view, the eye in the sky over the cathedral
const TOWN_ZOOM = 0.7, TOWN_CAMY = 5.5, TOWN_LOOK = 6.6;

const MENU_PALETTE = WORLDS[0].palette;


class App {
  constructor() {
    this.state = 'boot';
    this.game = new Game();
    this.ui = new UI(this);
    this.game.ui = this.ui;
    this.battle = null;
    this.teach = new Teacher(this); // gesture lessons, struggle hints, the playtest log (js/tutorial/teach.js)

    this.t = 0;
    this.keys = {};
    this.music = 'menu';
  }

  // ---------- flow ----------
  title() {
    this.state = 'title';
    this.teardownTown();
    buildVoid(MENU_PALETTE);
    R.camTargetX = R.camX = 0; R.camZoom = 1; R.camY = 0;
    this.setMusic('menu');
    this.ui.title();
    // behind the menu, a silent fight that never ends (js/battle/menufight.js)
    this.menuFight = this.menuFight || new MenuFight(this);
    if (!this.menuFight.alive) this.menuFight.start();
    document.body.classList.add('menu-fight');
  }

  // every run starts with the tutorial; a popup offers to skip it
  startRun(parasite, decree, tutorial) {
    if (tutorial === undefined) return this.ui.tutorialChoice((play) => this.startRun(parasite, decree, play));
    const g = this.game;
    if (tutorial) g.resetTutorial(); else { g.meta.skipLessons = true; g.saveMeta(); }
    this.game.clearRun();
    this.game.newRun(parasite, decree, tutorial);
    this.ui.missions = null;
    this.ui.clear();
    if (this.game.run.tutorial) {
      // first run: a weak body is overrun, one of the Lord's great casters saves it and shows what you could become.
      // Then the Lord says why: the doom, the grand plan, the gifts. Then the rules in pictures.
      // first the worm picks a body; the rescue story plays at the start of its first mission, in that body (embark)
      this.ui.lordSpeech(this.game.meta.introSeen ? ['AGAIN, WORM. FROM THE BEGINNING.'] : ['A NEW WORM. FIND A BODY.'], () => this.chart());
    } else this.ui.lordSpeech(['AGAIN, WORM.', 'TWO HUNDRED AND FIFTY YEARS. NOT ONE MORE.'], () => this.chart());
  }

  // ---------- the opening ----------
  // The saviour scene now plays at the end of the first fight (js/tutorial/rescue.js): the body is overrun, falls, and one of
  // the Lord's great casters descends in a green beam, kills every foe, heals the body and walks it to the hamlet.

  // ---------- the practice yard: right after a gift is learned, cast it until it sticks ----------
  // Safe: the host can't fall, no years pass, nothing is paid or lost. Foes are kept topped up, light and heavy,
  // so the player sees what the gift does to each. The first yard (Grasp) also teaches that gifts must recharge.
  // Several gifts to practise (December 18): one session runs their yards back to back, and Skip ends it at any time.
  startPractice(list, done) {
    list = [...new Set(list)].filter(s => TRAINING[s]);
    if (!list.length) return done && done();
    this.trainSet = { list, i: 0, done };
    this.startTraining(list[0], null);
  }
  startTraining(spell, done) {
    const g = this.game, T = TRAINING[spell];
    if (!T || !g.host || this.battle) return done && done();
    if (!LOOK25 && !PUPPET.ready) return this.whenArt(() => this.startTraining(spell, done));
    const offered = g.run.trainOffered = g.run.trainOffered || {}; offered[spell] = true; // "Later" is respected: no re-offer on the way back
    const mission = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1 });
    mission.waves = [[]]; mission.title = 'Practice';
    this.state = 'battle';
    this.teardownTown();
    this.ui.clear();
    clearFX(); buildArena(g.world);
    R.camX = R.camTargetX = 0; R.camZoom = BATTLE_ZOOM; R.camY = -0.5;
    const b = this.battle = new Battle(g, mission);
    b.stake = 0;
    b.nextWave = () => {}; // the yard never runs out
    // a yard, not a fight: the body stands still and never swings, the foes are still targets that never strike back
    b.hostPassive = true; b.host.pos.x = -6;
    b.hurtHost = () => {};
    const SLOTS = [-1.5, 1, 3.5, 6, 8.5];
    const spawn0 = b.spawnEnemy.bind(b);
    b.spawnEnemy = (...a) => {
      const e = spawn0(...a), taken = b.enemies.filter(o => o !== e && !o.dead).map(o => o.slot);
      e.slot = SLOTS.find(x => !taken.includes(x)) ?? 6;
      e.pos.x = e.slot; e.pos.z = 0; e.entering = 0; e.dummy = true; e.dmg = 0;
      e.hpMax *= 20; e.hp = e.hpMax;
      return e;
    };
    // only this gift (and what it is built on) works here
    const allow = new Set(T.needs || [spell, ...(spell === 'hurl' || spell === 'rend' ? ['grasp'] : [])]);
    const has0 = b.has.bind(b); b.has = (id) => allow.has(id) && has0(id);
    // the first recharge is met at full length (the cooldown lesson), then cut short, except Grasp's
    const cm = b.cdMul.bind(b); b.cdMul = (id) => cm(id) * (spell !== 'grasp' && this.training?.cdTaught ? 0.35 : 1);
    this.ui.battleHUD(b);
    document.body.classList.add('practice');
    for (const el of document.querySelectorAll('[id^="sp-"]')) if (!allow.has(el.id.slice(3))) el.classList.add('tr-off');
    document.getElementById('wpips')?.replaceChildren();
    this.setMusic('battle');
    this.training = { spell, T, n: 0, t: 0, quietT: 0, spawnT: 0, done, laterShown: true, wait: false, ended: false };
    this.ui.trainingBar(spell, 0, T.goal, true, this.setPos());
    this.ui.act('trainLater', () => this.endTraining(false));
    T.foes.forEach((type, i) => b.spawnQueue.push({ t: 0.2 + i * 0.15, type, side: 1 }));
    this.ui.waveText(this.trainSet?.list.length > 1 ? `PRACTICE ${this.trainSet.i + 1} / ${this.trainSet.list.length}` : 'PRACTICE');
    setTimeout(() => { if (this.training?.spell === spell) this.ui.lordSay(T.say); }, 1200);
  }
  updateTraining(dt) {
    const tr = this.training, b = this.battle; if (!tr || !b || tr.ended) return;
    tr.t += dt; tr.quietT += dt;
    for (const e of b.enemies) if (e.dummy && !e.dead) e.hp = e.hpMax; // targets don't wear down
    // keep the yard stocked: whoever is missing walks back in
    const alive = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    if ((tr.spawnT -= dt) <= 0 && alive.length + b.spawnQueue.length < tr.T.foes.length) {
      tr.spawnT = 1.2;
      const need = tr.T.foes.slice();
      for (const e of alive) { const k = need.indexOf(e.kind); if (k >= 0) need.splice(k, 1); }
      for (const q of b.spawnQueue) { const k = need.indexOf(q.type); if (k >= 0) need.splice(k, 1); }
      if (need.length) b.spawnQueue.push({ t: 0.2, type: need[0], side: 1 });
    }
    // an advanced yard walks through its steps: ground a heavy, hold it, throw it at another heavy
    if (tr.T.needs) {
      const held = b.grab?.actors?.some(a => a.weight === 'heavy');
      const loose = alive.some(e => e.weight === 'heavy' && e.grabbable());
      const step = held ? 'throw' : loose ? 'grab' : 'ground';
      if (step !== tr.step || tr.quietT > 7) {
        tr.step = step; tr.quietT = 0;
        if (step === 'ground') this.ui.tutorialHint('ground');
        else if (step === 'grab') this.ui.hint('<b>HOLD</b> the fallen big one', 999, `<div class="hspell">${SPELL_ICON.grasp}</div>`);
        else this.ui.hint('<b>THROW</b> it at another big one', 999, `<div class="hspell">${SPELL_ICON.hurl}</div>`);
      }
      if (!tr.laterShown && tr.t > 25) { tr.laterShown = true; this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos()); }
      return;
    }
    // the gesture is shown again whenever the player has gone quiet for a few seconds
    const near = alive.some(e => Math.abs(e.pos.x - b.host.pos.x) < 12);
    if (near && !tr.wait && !this.ui.hintFor && tr.quietT > (tr.n ? 6 : 1.2) && b.ready(tr.spell, true)) { tr.quietT = 0; this.ui.tutorialHint(tr.spell); }
    // after a recharge lesson, say clearly when the gift is ready again
    if (tr.wait && b.ready(tr.spell, true)) { tr.wait = false; this.ui.waveText('NOW!'); this.ui.shine('#sp-' + tr.spell); }
    // the way out is offered, never led with
    if (!tr.laterShown && tr.t > 25) { tr.laterShown = true; this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos()); }
  }
  trainingCast(id) {
    const tr = this.training; if (!tr || tr.ended || id !== tr.spell) return;
    tr.n++; tr.quietT = 0;
    SFX.coin();
    this.ui.trainingBar(tr.spell, tr.n, tr.T.goal, true, this.setPos());
    if (tr.n >= tr.T.goal) {
      tr.ended = true;
      this.game.meta.trained = this.game.meta.trained || {};
      this.game.meta.trained[tr.spell] = true; this.game.saveMeta();
      this.ui.clearHint();
      this.ui.waveText('LEARNED');
      SFX.victory();
      setTimeout(() => this.endTraining(true), 2200);
    } else if (tr.n === 1 && !tr.cdTaught) {
      // the recharge lesson: ask for another cast at once, so the wait is met here and not in a real fight
      setTimeout(() => { if (this.training === tr && !tr.ended) this.ui.waveText('AGAIN!'); }, 700);
    }
  }
  trainingFizzle(id) {
    const tr = this.training; if (!tr || tr.ended || id !== tr.spell) return;
    tr.wait = true; tr.quietT = 0;
    this.ui.clearGhost();
    if (!tr.cdTaught) { tr.cdTaught = true; this.freezeT = 1.6; this.ui.cooldownLesson(id); } // the world stops, flashes red: ON COOLDOWN
  }
  endTraining(passed) {
    const tr = this.training, b = this.battle; if (!tr) return;
    this.training = null;
    document.body.classList.remove('practice');
    this.ui.trainingBarRemove();
    this.ui.clearHint();
    if (b) { b.dispose(); this.battle = null; }
    document.body.classList.remove('dying', 'victory');
    clearFX();
    const set = this.trainSet;
    if (!passed) { // Skip: the whole session ends here
      this.trainSet = null;
      this.ui.toast(`Practice skipped. Practise any gift in the Cathedral`, 3500);
      const d = set ? set.done : tr.done; return d ? d() : this.town();
    }
    // a gift that completes a set opens its advanced yard straight away (Ground after Hurl: heavy into heavy)
    const adv = this.nextTraining(true);
    if (set) {
      if (adv && !set.list.includes(adv)) { this.game.run.trainOffered[adv] = true; set.list.push(adv); }
      if (++set.i < set.list.length) { const nx = set.list[set.i]; this.ui.toast(`Next: ${trainName(nx)}`, 1800); setTimeout(() => { if (this.trainSet === set) this.startTraining(nx, null); }, 500); return; }
      this.trainSet = null;
      return set.done ? set.done() : this.town();
    }
    if (adv) { this.game.run.trainOffered[adv] = true; const back = () => (tr.done ? tr.done() : this.town()); this.ui.askPractice(adv, () => this.startTraining(adv, tr.done), back, `A harder lesson: ${trainName(adv)}?`); return; }
    tr.done ? tr.done() : this.town();
  }
  setPos() { const t = this.trainSet; return t && t.list.length > 1 ? `${t.i + 1}/${t.list.length}` : ''; }
  // the Cathedral: gifts learned there are practised together once the player is done learning
  queuePractice(s) { (this.pendingPractice = this.pendingPractice || []).includes(s) || this.pendingPractice.push(s); }
  panelClosed() { this.askPending(); }
  askPending() {
    const list = (this.pendingPractice || []).filter(s => TRAINING[s]); this.pendingPractice = [];
    if (!list.length || this.training) return false;
    const r = this.game.run; r.trainOffered = r.trainOffered || {}; for (const s of list) r.trainOffered[s] = true;
    this.ui.askPractice(list, () => this.startPractice(list, () => this.town()), null);
    return true;
  }
  // the next yard this worm should see: an owned gift never practised, or an advanced yard whose gifts are all owned
  nextTraining(advancedOnly = false) {
    const g = this.game, r = g.run; if (!r) return null;
    const trained = g.meta.trained || {}, offered = r.trainOffered = r.trainOffered || {};
    const owned = (id) => (r.spells[id] || 0) > 0;
    const ids = [...(advancedOnly ? [] : SPELL_ORDER), ...Object.keys(TRAINING).filter(k => TRAINING[k].needs)];
    return ids.find(id => TRAINING[id] && !trained[id] && !offered[id] && (TRAINING[id].needs ? TRAINING[id].needs.every(q => owned(q) && trained[q]) : owned(id))) || null;
  }
  // a gift that was never practised gets its yard on the way into town (once per run; the Cathedral can repeat it)
  maybeTrain() {
    const g = this.game, r = g.run; if (!r || !g.host || this.training) return false;
    if (!r.missionsDone) return false; // nothing before the first fight: that fight teaches the first gift itself
    // a gift already cast a few times in real fights needs no yard (the Cathedral can still run one)
    const T = this.teach, used = (id) => T ? (T.stats(id).prompted + T.stats(id).unprompted) >= 3 : false;
    for (let s0 = this.nextTraining(); s0 && !TRAINING[s0].needs && used(s0); s0 = this.nextTraining()) r.trainOffered[s0] = true;
    // every gift waiting for its yard is offered in one go, practised one after another
    const list = [];
    for (let s = this.nextTraining(); s; s = this.nextTraining()) {
      if (!TRAINING[s].needs && used(s)) { r.trainOffered[s] = true; continue; }
      r.trainOffered[s] = true; list.push(s);
      if (TRAINING[s].needs) break; // an advanced yard comes last
    }
    if (!list.length) return false;
    g.saveRun();
    this.ui.askPractice(list, () => this.startPractice(list, () => this.town()), null);
    return true;
  }

  continueRun() {
    if (!this.game.loadRun()) { this.game.clearRun(); return this.title(); }
    try { this._continueRun(); } catch (e) {
      console.error('saved run could not be resumed', e);
      this.game.clearRun();
      this.title();
      this.ui.toast?.('That saved run was from an older version and could not be loaded. Start a new one.', 5000);
    }
  }
  _continueRun() {
    this.ui.missions = null;
    if (this.game.host) this.town(); else this.chart();
  }

  chart() {
    const g = this.game;
    this.state = 'chart';
    this.teardownTown();
    buildVoid(MENU_PALETTE);
    R.camTargetX = R.camX = 0;
    this.setMusic('menu');
    this.offers = g.offerWorlds();
    if (!g.canAffordAny(this.offers)) return this.endRun({ win: false, cause: 'host' }); // not even half a body's price anywhere
    this.ui.chart(this.offers);
    // (the HINTS LIE card that popped up here was removed on December 18 at the player's request)
  }
  backToChart() { this.state = 'chart'; this.ui.chart(this.offers); buildVoid(MENU_PALETTE); }

  chooseWorld(i) {
    const offer = this.offers[i];
    this.state = 'vessel';
    this.offer = offer;
    this.cands = this.game.makeCandidates(offer);
    const w = WORLDS.find(x => x.id === offer.id);
    buildVoid(w.palette);
    this.ui.vessel(offer, this.cands);
    SFX.whisper();
  }

  possess(cand) {
    const g = this.game;
    const last = g.lastChance(cand, this.cands), le0 = g.run.le;
    if (!g.possess(cand, this.cands)) {
      const half = (this.cands || []).some(c => g.run.le >= Math.ceil(c.cost * 0.5));
      this.ui.toast(half ? 'Not enough life essence. Pick a body you can at least half pay for.' : 'Not even half the price of any body here. Try another world.', 3200); SFX.deny(); return;
    }
    if (last) setTimeout(() => this.ui.toast(`Last chance: the worm gave all ${le0} essence for ${cand.title}`, 4000), 400);
    this.state = 'possess';
    this.ui.missions = null;
    // cutscene: the body stands in the void, the worm burrows in, its eyes turn green
    buildVoid(g.world.palette);
    const b = makeHostBody(g.host, g.world, null);
    b.root.position.set(0, 0, 0); b.shadow.position.set(0, 0.03, 0);
    R.actors.add(b.root); R.actors.add(b.shadow);
    R.camTargetX = R.camX = 0; R.camZoom = 2.4; R.camY = -4; R.camLook = 4;
    // a close-up needs a solid painting: without frame art, show the host's portrait instead of the cut-out pieces
    const painted = !!b.frames || !!b.sculpted; // the 3D host holds up in a close-up
    if (b.sculpted) { R.camZoom = 3.4; R.camY = -4.4; }
    if (!painted) { b.root.visible = false; b.shadow.visible = false; }
    this.cut = { b, t: 0, done: false };
    SFX.possess();
    this.ui.possessText(g.host, !painted);
  }
  updatePossess(dt) {
    const c = this.cut; if (!c) return;
    c.t += dt;
    const b = c.b;
    const fl = c.t < 1.1 ? 'stun' : c.t < 1.6 ? 'flail' : 'idle';
    b.animate(dt, { mode: fl, facing: 1 }); b.yaw.rotation.y = -0.35;
    if (c.t > 1.1 && !c.eyes) { c.eyes = true; b.setEyes('green'); possessFx(new THREE.Vector3(0, 1.8, 0.5)); ring(new THREE.Vector3(0, 1.8, 0.5), 0x9dffb0, 3, 0.6, false); blood(new THREE.Vector3(0, 1.8, 0.4), 20); R.shake = 0.5; }
    b.setFlash(c.t > 1.1 && c.t < 1.5 ? 1 - (c.t - 1.1) / 0.4 : 0, 0x9dffb0);
    if (c.t > 3.0 && !c.done) {
      c.done = true;
      b.root.parent?.remove(b.root); b.shadow.parent?.remove(b.shadow);
      R.camZoom = 1; R.camY = 0;
      this.cut = null;
      this.town(true);
    }
  }

  // The hamlet is a single painted screen: no walking, click a building to enter it.
  town() {
    const g = this.game;
    this.state = 'town';
    this.teardownTown();
    clearFX();
    if (LOOK25) { // the hamlet as a 3D scene; the places to click follow its buildings (ui.town)
      buildTown3D(g.world);
      R.camX = R.camTargetX = 0; R.camZoom = TOWN_ZOOM; R.camY = TOWN_CAMY; R.camLook = TOWN_LOOK; R.shake = 0; R.punch = R.punchTarget = 0;
      updateCamera(1);
      const knight = () => { if (this.state === 'town' && SCENE.kind === 'town3d') townDisplay(makeEnemyBody('knight', g.world, { shield: true })); };
      if (BAKED.ready) knight(); else BAKED.promise?.then(knight);
    } else {
      buildVoid(g.world.palette); // cheap scene behind the painting
      R.camX = R.camTargetX = 0; R.camZoom = 1; R.camY = 0;
    }
    this.setMusic('town');
    this.ui.town();
    if (g.run.tower && g.host) { const t = g.run.tower; this.ui.towerBreak(null, () => this.towerEmbark(g.towerFloor()), () => { g.cashOutTower(); this.ui.towerEnd(true, t, () => this.town()); }); return; } // resume a climb after a reload
    this.showNews();
  }
  // things that used to crowd the results screen are told in town instead; the tutorial shows its rules as pictures
  showNews() {
    const g = this.game, r = g.run, seen = g.meta.seenTips, news = this.news || [];
    this.news = [];
    const lines = [];
    for (const n of news) if (n.lord) lines.push(n.lord);
    const cards = [];
    if (r.tutorial) {
      const at = { 1: ['years'], 2: ['armourer'], 3: ['weaponsmith', 'aging'], 4: ['essence'], 5: ['ready', 'wager'], 6: ['apothecary', 'leave'], 8: ['boss'] }[r.missionsDone] || []; // one picture per return
      for (const k of at) if (!seen['town_' + k]) { seen['town_' + k] = true; cards.push(k); }
      if (cards.length) g.saveMeta();
    }
    if (g.towerOpen() && !seen.town_tower) { seen.town_tower = true; cards.push('tower'); g.saveMeta(); } // the Tower opens: show how it works once
    const toasts = news.filter(n => n.toast).map(n => n.toast);
    if (toasts.length && !r.tutorial) setTimeout(() => this.ui.toast(toasts.join(' · '), 4200), 600); // the first run shows, it doesn't tell
    // the last lesson is behind you: say so, open everything, give the hamlet its full names back
    const after = () => { if (r.tutorial && r.missionsDone >= Game.TUT_END) { g.endTutorial(); this.ui.tutorialComplete(() => { this.ui.town(); this.maybeTrain(); }); } else this.maybeTrain(); };
    const showCards = () => { if (cards.length) this.ui.teachCards(cards, after); else after(); };
    const boons = () => this.ui.boonChoice(showCards); // the Lord's gifts come before any lesson
    if (lines.length) this.ui.lordSpeech(lines, boons); else boons();
  }
  teardownTown() { document.getElementById('labels').innerHTML = ''; R.camLook = 4; } // the 3D hamlet looks higher (town)
  rebuildHost() { if (this.state === 'town') this.ui.refreshTown(); }
  updateTown(dt) {
    const g = this.game;
    // the labels follow the 3D buildings on screen every few frames: worked out once, they were placed for a camera that
    // had not settled yet and sat over the wrong buildings (December 18 playtest)
    if ((this.labelT = (this.labelT || 0) - dt) <= 0) { this.labelT = 0.1; this.ui.relayoutTown3D?.(); }
    if (!g.host) return;
    g.host.realTime += dt; // the body wears out in town too
    this.refreshT = (this.refreshT || 0) + dt;
    if (this.refreshT > 0.5) { this.refreshT = 0; this.ui.refreshTown(); }
  }

  // the badge's Skip: the run goes on as it is, every place opens, no more lessons or practice
  skipTutorial() {
    this.game.endTutorial(true);
    if (this.training) this.endTraining(false);
    else if (this.state === 'town') this.ui.town();
    this.ui.toast('Tutorial skipped. Everything is open.', 3000);
  }
  leaveHost() {
    const g = this.game;
    const refund = g.leaveHost();
    this.ui.toast(`You crawl out. +${refund} LE`);
    SFX.possess();
    this.chart();
  }

  // contract: a wager card from the mission board (or null). It costs its stake up front; the fight itself is not made harder,
  // except that an elite contract adds one elite foe to the last wave.
  // fights wait for the painted enemies: a fight that starts before they load builds the 3D bodies for good
  whenArt(fn) {
    if (LOOK25 || PUPPET.ready || this._artGaveUp) return fn();
    let done = false; const go = () => { if (done) return; done = true; this.ui.loading(false); fn(); };
    this.ui.loading(true, 'Gathering the enemy');
    PUPPET.load().then(go, go);
    setTimeout(() => { if (!done) { this._artGaveUp = true; go(); } }, 15000); // a slow line never blocks the game
  }
  embark(mission, contract = null) {
    if (!LOOK25 && !PUPPET.ready) return this.whenArt(() => this.embark(mission, contract));
    if (!BAKED.ready) { this.ui.loading(true, 'Shaping the flesh'); BAKED.promise.then(() => { this.ui.loading(false); this.embark(mission, contract); }); return; } // the baked 3D models
    const g = this.game;
    const first = g.run.tutorial && g.run.missionsDone === 0 && !g.meta.skipLessons; // the scripted first fight (Part C, step 2)
    // the first mission opens with the story, played in the body the worm just chose: overrun, saved, shown its smallness
    if (first) mission = { ...mission, waves: [['grunt', 'ghoul', 'grunt', 'ghoul']], title: mission.title };
    if (typeof contract === 'number' || (contract && contract.stake > g.run.le)) contract = null;
    const stake = contract?.stake || 0;
    if (contract?.elite) mission = { ...mission, elite: contract.elite };
    this.leBefore = g.run.le;
    if (stake > 0) { SFX.thunk(); SFX.pour(1.2); } // the stake hits the table
    g.run.le -= stake;
    this.state = 'battle';
    this.teardownTown();
    clearFX();
    buildArena(g.world);
    R.camX = R.camTargetX = 0; R.camZoom = BATTLE_ZOOM; R.camY = -0.5;
    this.battle = new Battle(g, mission);
    this.battle.stake = stake;
    this.battle.contract = contract ? { ...contract, got: 0, eliteDead: false } : null;
    this.mission = mission; this.stake = stake; this.contract = contract;
    this.ui.battleHUD(this.battle);
    this.setMusic(mission.boss ? 'boss' : 'battle');
    this.teach.battleStart();
    log('fight_start', { missionsDone: g.run.missionsDone, tier: mission.tier || null, first });
    if (first) this.startFirstFight();
  }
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
  updateBattle(dt) {
    const b = this.battle;
    if (this.freezeT > 0) { this.freezeT -= dt; return; } // a lesson stops the world for a moment
    b.update(dt);
    if (this.firstFight) this.updateFirstFight(dt);
    this.teach.update(dt);

    SCENE.lookAt = new THREE.Vector2(b.host.pos.x / 20, 0);
    this.ui.updateGhost(b);
    if (this.rescue) updateRescue(this, dt);
    else if (this.training) this.updateTraining(dt);
    else if (b.finished) this.finishBattle();
  }
  finishBattle(quiet = false) { // quiet: straight on, no results screen (the saviour scene walks the body home)
    const g = this.game, b = this.battle;
    this.battle = null;
    if (this.mission.tower) return this.finishTower(b);
    const hostName = g.host.name;
    const hostStats = g.host.stats;
    const rep = g.finishMission(this.mission, this.contract, b);
    rep.kills = b.stats.kills; rep.creative = b.stats.creative; rep.hostName = hostName; rep.hostStats = hostStats;
    rep.coin = Math.round(g.run.le - (this.leBefore ?? g.run.le));
    rep.leBefore = this.leBefore; rep.leAfter = g.run.le;
    // everything beyond the three numbers is told in the hamlet instead
    const news = this.news = this.news || [];
    for (const u of rep.unlocks) news.push({ lord: LORD.teach[u] || `I TEACH YOU ${SPELLS[u].name.toUpperCase()}.` }, { toast: `${SPELLS[u].name}: ${SPELLS[u].gesture}` });
    if (rep.tome) news.push({ lord: `${LORD.teach.tome} ${SPELLS[rep.tome].name.toUpperCase()}.` }, { toast: `${SPELLS[rep.tome].name}: ${SPELLS[rep.tome].gesture}` });
    if (!rep.hostDied) {
      if (rep.years) news.push({ toast: `${rep.years} year${rep.years === 1 ? " passes" : "s pass"}. ${hostName} is now ${g.host.age}` });
      if (rep.revealStat) news.push({ toast: `The worm learns its body: ${STAT_NAMES[rep.revealStat]} ${hostStats?.[rep.revealStat] ?? ''}` });
      if (rep.revealTrait) news.push({ toast: `Hidden trait: ${TRAITS[rep.revealTrait].name}` });
    }
    b.dispose();
    this.ui.missions = null;
    this.state = 'results';
    if (rep.hostDied) this.setMusic('menu');
    const after = () => {
      if (rep.runEnd) return this.endRun(rep.runEnd);
      if (rep.hostDied) {
        const cause = { battle: 'FELL IN BATTLE', age: 'DIED OF OLD AGE', wither: 'WITHERED AROUND YOU', plague: 'DIED OF THE PLAGUE', heart: 'DIED WHEN ITS HEART BURST' }[rep.cause] || 'DIED';
        this.ui.clear(); this.ui.lordSpeech([`${hostName.toUpperCase()} ${cause}.`, g.run.tutorial ? 'FIND A NEW BODY.' : pick(LORD.hostDied)], () => this.chart());
      }
      else this.town();
    };
    if (quiet) { this.ui.clear(); after(); } else this.ui.results(rep, after);
  }

  // ---------- the Tower ----------
  startTower() { this.towerEmbark(this.game.startTower()); }
  towerEmbark(m) {
    this.embark(m, 0);
    const b = this.battle, t = this.game.run.tower;
    b.host.hp = Math.max(1, Math.round(b.host.hpMax * t.hpFrac));
  }
  finishTower(b) {
    const g = this.game, hostName = g.host.name;
    const rep = g.finishTowerFloor(this.mission, b);
    b.dispose();
    this.ui.missions = null;
    this.state = 'results';
    this.ui.clear();
    if (rep.hostDied) {
      this.setMusic('menu');
      const cause = { battle: 'FELL IN THE TOWER', age: 'DIED OF OLD AGE ON THE STAIRS', plague: 'DIED OF THE PLAGUE', heart: 'DIED WHEN ITS HEART BURST' }[rep.cause] || 'DIED IN THE TOWER';
      this.ui.towerEnd(false, rep.lost, () => {
        if (rep.runEnd) return this.endRun(rep.runEnd);
        this.ui.lordSpeech([`${hostName.toUpperCase()} ${cause}.`], () => this.chart());
      });
      return;
    }
    if (rep.runEnd) return this.endRun(rep.runEnd);
    const cash = () => { const t = g.cashOutTower(); SFX.pour(1.2); this.ui.towerEnd(true, t, () => this.town()); };
    if (g.run.tower.floor >= TOWER.floors) return cash();
    this.ui.towerBreak(rep, () => this.towerEmbark(g.towerFloor()), cash);
  }

  endRun(result) {
    this.state = 'runend';
    this.teardownTown();
    clearFX();
    buildVoid(result.win ? MENU_PALETTE : { ...MENU_PALETTE, skyTop: 0x120404, skyBot: 0x3a0c0c, fog: 0x2a0a0a, accent: 0xc43a3a });
    this.setMusic(result.win ? 'menu' : 'torment');
    if (!result.win) SFX.torment();
    const summary = this.game.endRun(result);
    this.ui.runEnd(summary, () => this.title());
  }

  setMusic(m) { this.music = m; if (this.audioOn) playMusic(m); }

  // ---------- frame ----------
  frame(dt) {
    this.t += dt;
    if (this.menuFight?.alive && this.state !== 'title') { this.menuFight.stop(); document.body.classList.remove('menu-fight'); }
    document.body.classList.toggle('worm-cursor', this.state === 'battle' && !!this.battle && !this.intro); // the cursor is the worm
    if (this.state === 'battle' && this.battle) this.updateBattle(dt);
    else if (this.state === 'town') this.updateTown(dt);
    else if (this.state === 'possess') this.updatePossess(dt);
    else if (this.state === 'title' && this.menuFight?.battle) this.menuFight.update(dt);
    else if (SCENE.kind === 'void') { R.camTargetX = Math.sin(this.t * 0.05) * 6; }
    updateFX(dt);
    tick(this.t, dt);
    updateCamera(dt);
    render();
    this.ui.drawTrails(dt);
    this.ui.tutBadge(this.state !== 'title' && !this.rescue && !this.firstFight);
  }

  // ---------- input ----------
  bindInput() {
    const canvasTarget = (e) => !e.target.closest('[data-act], .panel, .btn, button, input, select, #dev, .lord, .hint');
    window.addEventListener('pointerdown', (e) => {
      this.wakeAudio();
      if (!canvasTarget(e)) return;
      if (this.state === 'battle' && this.battle && !this.intro) { this.battle.pointerDown(e.clientX, e.clientY, e.button); e.preventDefault(); }
    });
    window.addEventListener('pointermove', (e) => { if (this.state === 'battle' && this.battle) this.battle.pointerMove(e.clientX, e.clientY); });
    window.addEventListener('pointerup', (e) => { if (this.state === 'battle' && this.battle) this.battle.pointerUp(e.clientX, e.clientY); });
    window.addEventListener('contextmenu', (e) => { if (this.state === 'battle') e.preventDefault(); });
    window.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if (e.repeat && this.keys[k]) return;
      this.keys[k] = true;
      this.wakeAudio();
      if (k === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !this.game.devAllSpells) { this.ui.toggleFullscreen(); return; }
      if (this.state === 'battle' && this.battle && !this.intro) this.battle.key(k, true);
      else if (this.state === 'town') {
        if (k === 'escape' && this.ui.panelOpen) this.ui.actions.closeOver?.();
        else if (k === 'enter' && !this.ui.panelOpen) this.ui.openTab('missions');
      } else if (this.state === 'results' && (k === 'enter' || k === ' ')) { const el = document.querySelector('.payout'); if (el?.classList.contains('counted')) el.querySelector('[data-act=cont]')?.click(); else this.ui.settleResults?.();
      } else if (this.state === 'vessel') this.ui.vesselKeys?.(k);
      else if (k === 'escape' && this.ui.panelOpen) this.ui.actions.closeOver?.();
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (this.state === 'battle' && this.battle) this.battle.key(k, false);
    });
    window.addEventListener('blur', () => { this.keys = {}; });
  }
  wakeAudio() {
    if (this.audioOn) return;
    this.audioOn = true;
    initAudio();
    playMusic(this.music);
  }
}

function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

async function boot() {
  try { initRenderer(document.getElementById('gl')); }
  catch (e) { window.HB_GLFAIL?.(); throw e; } // no 3D view: say why and what to do
  // the browser can drop the 3D view mid-game (driver hiccup): say so and offer a reload instead of a frozen screen
  document.getElementById('gl').addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    const d = document.createElement('div'); d.className = 'gl-lost';
    d.innerHTML = 'The browser lost the game’s 3D view.<br><a href="#" onclick="location.reload();return false">Reload</a> (your run is saved from the last time you were in town)';
    document.body.appendChild(d);
  });
  initFX();
  await ART.load();
  if (!LOOK25) { // the 2D paintings only dress the classic look; the 3D look never shows them (about 9 MB not downloaded)
    await HOSTART.load(); // frame-by-frame host sheets, if any have been painted
    PUPPET.load(); // painted cut-out bodies; battles fall back to 3D until they are ready
  }
  const app = new App();
  window.HB = app; // handy for the console
  app.bindInput();
  if (DEV_BUILD) initDev(app);
  app.title();
  let last = performance.now();
  const loop = (now) => {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw);
    last = now;
    try { app.frame(dt); } catch (err) { console.error(err); }
    if (GFX.watch(raw, app.state === 'battle' && !document.hidden)) app.ui.toast('Fights were running slowly: graphics set to Low (Settings to change)', 4500);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const bootEl = document.getElementById('boot');
  bootEl.classList.add('gone');
  setTimeout(() => bootEl.remove(), 1200);
}

boot().catch((e) => {
  console.error(e);
  if (window.HB_FAIL) window.HB_FAIL(e.message);
  else { const b = document.querySelector('#boot .boot-sub'); if (b) b.textContent = 'The worm could not wake: ' + e.message; }
});
