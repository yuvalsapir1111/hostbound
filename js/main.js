// HOSTBOUND — boot, state machine, frame loop, input routing, town walking.
import * as THREE from 'three';
import { R, initRenderer, updateCamera, tick, render, screenToWorld, worldToScreen } from './render.js';
import { SCENE, buildArena, buildTown, buildVoid, clearWorld } from './scenes.js';
import { initFX, clearFX, updateFX, ring, blood } from './fx.js';
import { makeHostBody } from './actors.js';
import { Battle } from './combat.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { ART } from './art.js';
import { PUPPET } from './puppet.js';
import { initAudio, playMusic, SFX } from './audio.js';
import { WORLDS, LORD, SPELL_ORDER, DEV_BUILD, RULES, SPELLS, TRAITS, STAT_NAMES } from './data.js';
import { initDev } from './dev.js';

const MENU_PALETTE = WORLDS[0].palette;


class App {
  constructor() {
    this.state = 'boot';
    this.game = new Game();
    this.ui = new UI(this);
    this.game.ui = this.ui;
    this.battle = null;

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
  }

  startRun(parasite, decree) {
    this.game.clearRun();
    this.game.newRun(parasite, decree);
    this.ui.missions = null;
    const lines = this.game.run.tutorial ? [...LORD.intro, 'FIND ME A BODY. THE WHISPERS WILL GUIDE YOU. THEY ARE NOT ALWAYS KIND.'] : ['AGAIN, WORM.', 'TWO HUNDRED AND FIFTY YEARS. NOT ONE MORE.'];
    this.ui.clear();
    this.ui.lordSpeech(lines, () => this.chart());
  }

  continueRun() {
    if (!this.game.loadRun()) return this.title();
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
    if (!g.canAffordAny(this.offers) && g.run.le < 100) return this.endRun({ win: false, cause: 'host' });
    this.ui.chart(this.offers);
    if (g.run.tutorial && g.run.missionsDone === 6 && !g.meta.seenTips.lies) { g.meta.seenTips.lies = true; g.saveMeta(); this.ui.lordSpeech([LORD.teach.lies], () => {}); }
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
    if (!g.possess(cand)) { this.ui.toast('Not enough life essence to possess this body'); SFX.deny(); return; }
    this.state = 'possess';
    this.ui.missions = null;
    // cutscene: the body stands in the void, the worm burrows in, its eyes turn green
    buildVoid(g.world.palette);
    const b = makeHostBody(g.host, g.world, null);
    b.root.position.set(0, 0, 0); b.shadow.position.set(0, 0.03, 0);
    R.actors.add(b.root); R.actors.add(b.shadow);
    R.camTargetX = R.camX = 0; R.camZoom = 2.4; R.camY = -4;
    this.cut = { b, t: 0, done: false };
    SFX.possess();
    this.ui.possessText(g.host);
  }
  updatePossess(dt) {
    const c = this.cut; if (!c) return;
    c.t += dt;
    const b = c.b;
    const fl = c.t < 1.1 ? 'stun' : c.t < 1.6 ? 'flail' : 'idle';
    b.animate(dt, { mode: fl, facing: 1 }); b.yaw.rotation.y = -0.35;
    if (c.t > 1.1 && !c.eyes) { c.eyes = true; b.setEyes('green'); ring(new THREE.Vector3(0, 1.8, 0.5), 0x9dffb0, 3, 0.6, false); blood(new THREE.Vector3(0, 1.8, 0.4), 20); R.shake = 0.5; }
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
    buildVoid(g.world.palette); // cheap scene behind the painting
    R.camX = R.camTargetX = 0; R.camZoom = 1; R.camY = 0;
    this.setMusic('town');
    this.ui.town();
    this.showNews();
  }
  // things that used to crowd the results screen are told in town instead
  showNews() {
    const g = this.game, r = g.run, seen = g.meta.seenTips, news = this.news || [];
    this.news = [];
    const lines = [];
    for (const n of news) if (n.lord) lines.push(n.lord);
    if (r.tutorial) {
      const k = r.missionsDone === 1 ? 'wager' : r.missionsDone === 2 ? 'aging' : r.missionsDone === 3 ? 'advisors' : r.missionsDone === 8 ? 'boss' : null;
      if (k && !seen['town_' + k]) { seen['town_' + k] = true; g.saveMeta(); lines.push(LORD.teach[k]); }
    }
    const toasts = news.filter(n => n.toast).map(n => n.toast);
    if (toasts.length) setTimeout(() => this.ui.toast(toasts.join(' · '), 4200), 600);
    if (lines.length) this.ui.lordSpeech(lines, () => {});
  }
  teardownTown() { document.getElementById('labels').innerHTML = ''; }
  rebuildHost() { if (this.state === 'town') this.ui.refreshTown(); }
  updateTown(dt) {
    const g = this.game;
    g.host.realTime += dt; // the body wears out in town too
    this.refreshT = (this.refreshT || 0) + dt;
    if (this.refreshT > 0.5) { this.refreshT = 0; this.ui.refreshTown(); }
  }

  leaveHost() {
    const g = this.game;
    const refund = g.leaveHost();
    this.ui.toast(`You crawl out. +${refund} LE`);
    SFX.possess();
    this.chart();
  }

  embark(mission, stake) {
    const g = this.game;
    stake = Math.min(stake, Math.floor(g.run.le));
    this.leBefore = g.run.le;
    if (stake > 0) { SFX.thunk(); SFX.pour(1.2); } // the stake hits the table
    g.run.le -= stake;
    this.state = 'battle';
    this.teardownTown();
    clearFX();
    buildArena(g.world);
    R.camX = R.camTargetX = 0; R.camZoom = 1.12; R.camY = -0.5;
    this.battle = new Battle(g, mission);
    this.battle.stake = stake;
    this.mission = mission; this.stake = stake;
    this.ui.battleHUD(this.battle);
    this.setMusic(mission.boss ? 'boss' : 'battle');
    this.battleTips();
  }
  battleTips() {
    const g = this.game, r = g.run, seen = g.meta.seenTips;
    const owned = (s) => (r.spells[s] || 0) > 0;
    if (r.tutorial && r.missionsDone === 0) { setTimeout(() => this.ui.tutorialHint('watch'), 1500); return; }
    const next = SPELL_ORDER.find(s => owned(s) && !seen[s]);
    if (next) setTimeout(() => { if (this.battle) this.ui.tutorialHint(next); }, 1800);
  }
  updateBattle(dt) {
    const b = this.battle;
    b.update(dt);
    SCENE.lookAt = new THREE.Vector2(b.host.pos.x / 20, 0);
    this.ui.updateGhost(b);
    if (b.finished) this.finishBattle();
  }
  finishBattle() {
    const g = this.game, b = this.battle;
    this.battle = null;
    const hostName = g.host.name;
    const hostStats = g.host.stats;
    const rep = g.finishMission(this.mission, this.stake, b);
    rep.kills = b.stats.kills; rep.creative = b.stats.creative; rep.hostName = hostName; rep.hostStats = hostStats;
    rep.coin = Math.round(g.run.le - (this.leBefore ?? g.run.le));
    rep.leBefore = this.leBefore; rep.leAfter = g.run.le;
    // everything beyond the three numbers is told in the hamlet instead
    const news = this.news = this.news || [];
    for (const u of rep.unlocks) news.push({ lord: LORD.teach[u] || `I TEACH YOU ${SPELLS[u].name.toUpperCase()}.` }, { toast: `${SPELLS[u].name}: ${SPELLS[u].gesture}` });
    if (rep.tome) news.push({ lord: `${LORD.teach.tome} ${SPELLS[rep.tome].name.toUpperCase()}.` }, { toast: `${SPELLS[rep.tome].name}: ${SPELLS[rep.tome].gesture}` });
    if (!rep.hostDied) {
      if (rep.years) news.push({ toast: `${rep.years} years pass. ${hostName} is now ${g.host.age}` });
      if (rep.revealStat) news.push({ toast: `The worm learns its body: ${STAT_NAMES[rep.revealStat]} ${hostStats?.[rep.revealStat] ?? ''}` });
      if (rep.revealTrait) news.push({ toast: `Hidden trait: ${TRAITS[rep.revealTrait].name}` });
    }
    b.dispose();
    this.ui.missions = null;
    this.state = 'results';
    if (rep.hostDied) this.setMusic('menu');
    this.ui.results(rep, () => {
      if (rep.runEnd) return this.endRun(rep.runEnd);
      if (rep.hostDied) {
        const cause = { battle: 'FELL IN BATTLE', age: 'DIED OF OLD AGE', wither: 'WITHERED AROUND YOU', plague: 'DIED OF THE PLAGUE', heart: 'DIED WHEN ITS HEART BURST' }[rep.cause] || 'DIED';
        this.ui.clear(); this.ui.lordSpeech([`${hostName.toUpperCase()} ${cause}.`, pick(LORD.hostDied)], () => this.chart());
      }
      else this.town();
    });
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
    if (this.state === 'battle' && this.battle) this.updateBattle(dt);
    else if (this.state === 'town') this.updateTown(dt);
    else if (this.state === 'possess') this.updatePossess(dt);
    else if (SCENE.kind === 'void') { R.camTargetX = Math.sin(this.t * 0.05) * 6; }
    updateFX(dt);
    tick(this.t, dt);
    updateCamera(dt);
    render();
    this.ui.drawTrails(dt);
  }

  // ---------- input ----------
  bindInput() {
    const canvasTarget = (e) => !e.target.closest('[data-act], .panel, .btn, button, input, select, #dev, .lord, .hint');
    window.addEventListener('pointerdown', (e) => {
      this.wakeAudio();
      if (!canvasTarget(e)) return;
      if (this.state === 'battle' && this.battle) { this.battle.pointerDown(e.clientX, e.clientY, e.button); e.preventDefault(); }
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
      if (this.state === 'battle' && this.battle) this.battle.key(k, true);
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
  initRenderer(document.getElementById('gl'));
  initFX();
  await ART.load();
  PUPPET.load(); // painted cut-out bodies; battles fall back to 3D until they are ready
  const app = new App();
  window.HB = app; // handy for the console
  app.bindInput();
  if (DEV_BUILD) initDev(app);
  app.title();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try { app.frame(dt); } catch (err) { console.error(err); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const bootEl = document.getElementById('boot');
  bootEl.classList.add('gone');
  setTimeout(() => bootEl.remove(), 1200);
}

boot().catch((e) => {
  console.error(e);
  const b = document.querySelector('#boot .boot-sub');
  if (b) b.textContent = 'The worm could not wake: ' + e.message;
});
