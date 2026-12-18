// PARAXITICAL — the autobattle: host and enemy AI, telekinesis gestures, gore physics, bosses.
import { nearMiss } from '../tutorial/teach.js';
import * as THREE from 'three';
import { R, R as R_, screenToWorld, worldToScreen, pxPerUnit, addShake, toon, inked } from '../engine/render.js';
import { LOOK25 } from '../sculpt/flag.js';
import { propMesh } from '../sculpt/dress25.js';
import { FX, blood, decal, guts, organs, ring, line, spikes, timed, floatText, activeSpikesNear, hitFx, hurtFx, dustFx, boltFx, magicFx, swirlFx, kegFx, fuseFx, bloodSpray, bloodMist, bloodPool, metalSparkFx, graspFx, hurlTrailFx, leechDropFx, leechSipFx, boilFx, stepDustFx, groundShockFx, bossAuraFx, bossDeathFx, ambientFx, castSigilFx, graspStartFx, graspHoldFx, hurlReleaseFx, hurlImpactFx, rendFx, groundFx, stompFx, vortexOpenFx, vortexTickFx, leechMarkFx, leechDrinkFx, smiteMarkFx, smiteStrikeFx, severFx, boilGlowFx, boilBurstFx, puppetFx, puppetMarkFx } from '../engine/fx.js';
import { Body, makeEnemyBody, makeHostBody, makeBossBody } from './actors.js';
import { TUNE, RULES, ENEMIES, BOSSES, SPELLS, CONTRACT_KINDS } from '../game/data.js';
const hasRelic = (run, k) => !!run.relics?.includes(k);
import { SFX } from '../engine/audio.js';
import { glow, lordEye } from '../engine/textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ARENA = 18.2;

// ---------- Glowing ribbon (telekinesis tendrils, chains) ----------
class Ribbon {
  constructor(n = 24, width = 0.08, color = 0x8cff9c, additive = true) {
    this.n = n; this.width = width;
    const pos = new Float32Array(n * 2 * 3);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
    this.mesh.frustumCulled = false;
    R.fx.add(this.mesh);
  }
  set(points, widthFn) {
    const p = this.mesh.geometry.attributes.position.array;
    for (let i = 0; i < this.n; i++) {
      const a = points[i], b = points[Math.min(this.n - 1, i + 1)], c = points[Math.max(0, i - 1)];
      let dx = b.x - c.x, dy = b.y - c.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = this.width * (widthFn ? widthFn(i / (this.n - 1)) : 1);
      p[i * 6] = a.x - dy * w; p[i * 6 + 1] = a.y + dx * w; p[i * 6 + 2] = a.z;
      p[i * 6 + 3] = a.x + dy * w; p[i * 6 + 4] = a.y - dx * w; p[i * 6 + 5] = a.z;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

// ---------- Actor ----------
let ACTOR_ID = 1;
class Actor {
  constructor(body, opts) {
    this.id = ACTOR_ID++;
    this.body = body;
    this.pos = V(opts.x ?? 0, 0, opts.z ?? 0);
    this.vel = V();
    this.facing = opts.facing ?? -1;
    this.team = opts.team;           // 'host' | 'enemy'
    this.kind = opts.kind;           // enemy type id, 'host' or boss id
    this.def = opts.def;
    this.hpMax = this.hp = opts.hp;
    this.dmg = opts.dmg; this.speed = opts.speed; this.range = opts.range; this.cd = opts.cd;
    this.weight = opts.weight;       // light | heavy | colossal
    this.armor = opts.armor || 0;
    this.scale = body.scale;
    this.mode = 'walk'; this.modeT = 0;
    this.attackT = -1; this.attackCd = Math.random() * 0.8;
    this.stun = 0; this.down = 0;
    this.airborne = false; this.grabbed = false;
    this.dead = false; this.corpse = false; this.corpseT = 0;
    this.ally = 0;                  // puppet timer
    this.boil = 0;
    this.fall = 0;
    this.spin = 0;
    this.lastHit = 0;
    this.rendCount = 0;
    R.actors.add(body.root);
    R.actors.add(body.shadow);
    this.sync();
  }
  get center() { return V(this.pos.x, this.pos.y + 1.05 * this.scale, this.pos.z); }
  get light() { return this.weight === 'light'; }
  grabbable() {
    if (this.weight === 'colossal') return false;
    if (this.dead) return this.corpse;
    if (this.weight === 'heavy') return this.stun > 0 || this.down > 0 || this.hp < this.hpMax * 0.35 || this.airborne;
    return true;
  }
  sync() {
    const r = this.body.root;
    r.position.copy(this.pos);
    r.position.z += this.body.zOff || 0; // props stand a step toward the camera, so fighters pass behind them, not through
    r.rotation.z = this.spin + (this.fall * (this.facing > 0 ? 1 : -1) * 1.5);
    if (this.fall > 0) r.position.y += this.fall * 0.22 * this.scale;
    const sh = this.body.shadow;
    sh.position.set(this.pos.x, 0.03, this.pos.z + (this.body.zOff || 0));
    const k = clamp(1 - this.pos.y / 8, 0.25, 1);
    sh.scale.setScalar(k * this.scale * (1 + this.fall * 0.8));
    sh.material.opacity = 0.35 * k;
  }
  remove() {
    this.body.root.parent?.remove(this.body.root);
    this.body.shadow.parent?.remove(this.body.shadow);
  }
}


// ---------- Arena objects: things the worm can lift and throw ----------
class PropBody {
  constructor(kind) {
    this.kind = kind; this.scale = 0.65; this.attached = {}; this.zOff = 1.1;
    this.root = new THREE.Group();
    let mesh;
    if (LOOK25) { // the sculpted keg and boulders, centred so they tumble about their middle when thrown
      const k = kind === 'keg' ? 'keg' : 'rock' + Math.floor(Math.random() * 4);
      mesh = new THREE.Group();
      const m = propMesh(k); mesh.add(m);
      if (kind === 'keg') {
        m.scale.setScalar(2.0); m.position.y = -0.68; mesh.position.y = 0.68;
        // the red band glows: it will go off
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 6, 28), new THREE.MeshBasicMaterial({ color: 0xff4a1a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
        band.rotation.x = Math.PI / 2; band.position.y = 0.0; mesh.add(band);
      } else {
        m.scale.setScalar(1.25); m.position.y = -0.45; mesh.position.y = 0.6; mesh.rotation.y = Math.random() * 6;
      }
    } else if (kind === 'keg') {
      mesh = inked(new THREE.CylinderGeometry(0.62, 0.55, 1.35, 14), toon(0x6a3a1a));
      for (const y of [-0.42, 0.42]) { const b2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 20), toon(0x2a2a2a)); b2.rotation.x = Math.PI / 2; b2.position.y = y; mesh.add(b2); }
      const skull = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), toon(0xffd27a, { emissive: 0xff7a1a, emissiveIntensity: 1.2 })); skull.position.set(0, 0.05, 0.63); mesh.add(skull);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 6, 20), toon(0xc0301a, { emissive: 0xff3010, emissiveIntensity: 1.4 }));
      band.rotation.x = Math.PI / 2; mesh.add(band);
      mesh.position.y = 0.68;
    } else {
      mesh = inked(new THREE.DodecahedronGeometry(0.7, 0), toon(0x6a6a60, { emissive: 0x1a3a22, emissiveIntensity: 0.6 }));
      mesh.position.y = 0.62; mesh.rotation.set(Math.random(), Math.random(), 0);
    }
    this.mesh = mesh; this.root.add(mesh);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
  }
  animate() {} setFlash() {} nextLimb() { return null; } sever() { return false; } splitTorso() { return false; } explode() {}
}
// ---------- Battle ----------
export class Battle {
  constructor(game, mission) {
    this.game = game;
    this.run = game.run;
    this.hostData = game.host;
    this.cls = game.host.archetype; // the body's own gift (see CLASSES)
    this.world = game.world;
    this.mission = mission;
    // the air of the place: embers and ash where something burns, low mist everywhere else
    this.ambient = /Burning|Siege|Fall of|Storming/.test(mission?.title || '') || mission?.type === 'siege' ? 'fire' : 'mist';
    this.t = 0;
    this.enemies = [];
    this.corpses = [];
    this.arrows = [];
    this.vortexes = [];
    this.burnLines = [];
    this.chains = [];
    this.tethers = [];    // Leech: blood lines from foes to the host, draining over time
    this.cds = {};        // seconds left before each spell answers again
    this.cdMax = {};      // the full length of the current cooldown (for the HUD dial)
    this.waveIdx = -1;
    this.spawnQueue = [];
    this.waveDelay = 1.2;
    this.result = null;
    this.endT = 0;
    this.timeScale = 1;
    this.slowmo = 0;
    this.stats = { kills: 0, creative: 0, rends: 0, puppets: 0, combo: 0, maxCombo: 0, xp: 0, le: 0, plunder: 0, style: 0, bossKilled: false, tome: false };
    this.comboT = 0;
    this.grab = null;     // { actors: [], offsets: [], tendrils: [] }
    this.pointer = { x: 0, y: 0, down: false, world: V(), hist: [], stroke: [], downT: 0, shakeDir: 0, shakeX: 0, rev: [] };
    this.clicks = [];
    this.cocoonUsed = false;
    this.cocoon = 0;
    this.hostCast = 0;
    this.bossActor = null;
    this.rocks = [];
    this.mods = game.parasiteMods();
    this.buildHost();
    this.buildWaves();
    this.spawnProps();
    this.tendrilFx = [];
  }

  spellTier(id) { return this.run.spells[id] || 0; }
  has(id) { return this.spellTier(id) > 0 || this.game.devAllSpells; }

  // ---------- setup ----------
  buildHost() {
    const h = this.hostData;
    const eff = this.game.hostEffective();
    this.eff = eff;
    const body = makeHostBody(h, this.world, this.run.parasite);
    const a = new Actor(body, { x: -9, z: 0, facing: 1, team: 'host', kind: 'host', hp: eff.hpMax, dmg: eff.dmg, speed: eff.move, range: eff.range, cd: 1 / eff.atkSpeed, weight: 'heavy' });
    a.hp = clamp(h.hp ?? eff.hpMax, 1, eff.hpMax);
    a.hp = eff.hpMax; // full heal between missions
    this.host = a;
  }

  enemyStats(type, mulHp = 1) {
    const d = ENEMIES[type];
    const m = this.mission;
    const yearF = 1 + (this.run.year / RULES.runYears) * 1.3;
    const diffF = 0.9 + m.difficulty * 0.15;
    const k = TUNE.difficulty * TUNE.enemyStats * yearF * diffF * (m.wagerK || 1); // a bigger wager brings stronger foes
    return { hp: d.hp * k * mulHp * (m.hpMul || 1), dmg: d.dmg * (0.8 + 0.35 * k), speed: d.speed, range: d.range, cd: d.cd };
  }

  buildWaves() {
    this.waves = this.mission.waves; // [[type, type, ...], ...]
  }

  spawnEnemy(type, side = 1, extra = {}) {
    const d = ENEMIES[type];
    const st = this.enemyStats(type, extra.hpMul || 1);
    const body = makeEnemyBody(type, this.world, extra.body || {});
    const x = side * (ARENA - 0.5 - Math.random() * 1.5);
    if (extra.elite) { body.inner.scale.multiplyScalar(1.22); body.scale *= 1.22; st.dmg *= CONTRACT_KINDS.elite.dmgMul; }
    const a = new Actor(body, { x, z: (Math.random() - 0.5) * 3, facing: -side, team: 'enemy', kind: type, def: d, ...st, weight: d.weight, armor: d.armor });
    a.entering = 0.6;
    if (extra.elite) {
      // the contract's elite: bigger, much tougher, red-eyed, with a blood-red halo so it can't be missed
      a.elite = true; body.setEyes('red');
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xff3030, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(3.2, 3.6, 1); halo.position.set(0, 1.2, -0.2); body.root.add(halo); a.eliteHalo = halo;
      this.game.ui.waveText('ELITE ' + (d.name || type).toUpperCase());
    }
    if (d.bug && !this.noFoeIntro && this.game.ui.app?.battle === this && !this.game.run?.metBugs?.[type]) { // first meeting in a real fight: name it
      const r = this.game.run; r.metBugs = { ...(r.metBugs || {}), [type]: true };
      setTimeout(() => { this.game.ui.waveText('NEW FOE: ' + d.name.toUpperCase()); if (d.lore) this.game.ui.toast(d.lore, 4500); }, 900);
    }
    this.enemies.push(a);
    return a;
  }

  // the opening's rescuer: a robed human caster (not an enemy model), with the Lord's eye floating over his head.
  // Fights as an ally of the worm.
  spawnChampion(x = -13) {
    const d = ENEMIES.knight;
    const look = { stats: { might: 13, vigor: 12, wits: 12, grace: 12, will: 16 }, look: 2, weapon: 'staff', upgrades: {},
      gear: LOOK25 ? { head: 'thornCrown', chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' } : {} }; // the sculpted saviour wears the finest the Lord can give
    const body = makeHostBody(look, this.world, this.run.parasite);
    body.inner.scale.multiplyScalar(1.3); body.scale = 1.3;
    const a = new Actor(body, { x, z: 0, facing: 1, team: 'enemy', kind: 'knight', def: d, hp: 5000, dmg: d.dmg * 3, speed: d.speed * 1.8, range: d.range, cd: d.cd, weight: 'heavy', armor: 0.4 });
    a.ally = 999; a.champion = true;
    body.setEyes?.('green');
    const eye = new THREE.Sprite(new THREE.SpriteMaterial({ map: lordEye(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    eye.scale.set(2.5, 1.56, 1); eye.position.set(0, 4.1, 0.2); eye.renderOrder = 20;
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x6aff8a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.scale.set(0.5, 2.6, 1); beam.position.set(0, 2.7, 0.1);
    body.root.add(beam); body.root.add(eye); a.lordEye = eye;
    this.enemies.push(a);
    return a;
  }

  spawnBoss(id) {
    const d = BOSSES[id];
    const body = makeBossBody(id, this.world);
    body.inner.scale.setScalar(d.scale);
    body.scale = d.scale;
    const k = TUNE.difficulty * TUNE.enemyStats * (1 + this.run.year / RULES.runYears * 0.9) * (0.85 + this.mission.difficulty * 0.08); 
    const kw = this.mission.wagerK || 1;
    const a = new Actor(body, { x: 14, z: -0.5, facing: -1, team: 'enemy', kind: id, def: d, hp: d.hp * k * kw, dmg: d.dmg * (0.6 + 0.4 * k) * Math.sqrt(kw), speed: d.speed, range: d.range, cd: d.cd, weight: 'colossal' });
    a.scale = d.scale;
    a.boss = { id, t: 0, abilityT: 5, summonT: 10, phase2: false, cracks: 0 };
    this.enemies.push(a);
    this.bossActor = a;
    this.game.ui.bossBar(d.name, d.title, 1);
    this.game.ui.banner(d.name, d.title);
    this.game.ui.hint(d.hint, 6);
    SFX.bossRoar();
    if (id === 'motherHooks') this.motherBrood(a);
    return a;
  }

  nextWave() {
    this.waveIdx++;
    this.shieldUsed = false; // the guard raises the shield again
    const isBossWave = this.mission.boss && this.waveIdx === this.waves.length;
    { const n = this.waves.length + (this.mission.boss ? 1 : 0); if (!this.game.ui.app?.intro) this.game.ui.wavePips(Math.min(this.waveIdx, n), n, !!this.mission.boss); }
    if (this.waveIdx >= this.waves.length + (this.mission.boss ? 1 : 0)) { this.win(); return; }
    if (isBossWave) {
      this.game.ui.waveText('THE ' + (this.mission.decree ? 'DECREE' : 'GREAT ONE'));
      this.spawnQueue.push({ t: 1.2, boss: this.mission.boss });
      return;
    }
    const list = this.waves[this.waveIdx];
    this.game.ui.waveText(`WAVE ${this.waveIdx + 1} / ${this.waves.length + (this.mission.boss ? 1 : 0)}`);
    let t = 0.6;
    const r = this.run, gentle = r.tutorial && r.missionsDone < 2;
    const bothSides = !gentle && (this.waveIdx > 0 || Math.random() < 0.6) && Math.random() < 0.75;
    list.forEach((type, i) => {
      const side = bothSides && i % 2 === 1 ? -1 : 1;
      this.spawnQueue.push({ t, type, side });
      t += gentle ? 0.45 + Math.random() * 0.35 : 0.28 + Math.random() * 0.3;
    });
    if (this.mission.elite && this.waveIdx === this.waves.length - 1) this.spawnQueue.push({ t: t + 0.8, type: this.mission.elite, side: 1, elite: true }); // the contract's elite joins the last wave
  }

  // ---------- main update ----------
  update(rawDt) {
    if (this.result && this.endT > 2.4) return;
    let dt = rawDt * TUNE.gameSpeed;
    if (this.slowmo > 0) { this.slowmo -= rawDt; dt *= 0.25; }
    // while a new gift is being taught the world slows, so the gesture can be tried calmly (js/tutorial/teach.js decides when)
    if (this.lessonSlow) dt *= this.lessonSlow;
    if (this.hitstop > 0) { this.hitstop -= rawDt; dt *= 0.05; }
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.result) this.endT += rawDt;
    ambientFx(this.ambient, rawDt, R_.camX || 0);
    // low health: a heartbeat and a red pulse at the edges of sight
    if (!this.result && this.host && !this.host.dead) {
      const k = this.host.hp / this.host.hpMax;
      if (k < 0.35 && (this.dripT = (this.dripT || 0) - dt) <= 0) { // a badly hurt body drips as it fights
        this.dripT = 0.12 + k * 0.8 + Math.random() * 0.2;
        blood(this.host.center.clone().add(V((Math.random() - 0.5) * 0.5, (Math.random() - 0.3) * 0.8, 0)), 2, V(0, -0.5, 0), 1.2, 0.3);
      }
      if (k < 0.3) {
        this.beatT = (this.beatT || 0) - rawDt;
        if (this.beatT <= 0) { this.beatT = 0.55 + k * 2; SFX.heartbeat(1 - k); this.game.ui.hurtFlash(0.25 + (0.3 - k) * 1.2); }
      }
    }

    // waves
    if (!this.result) {
      const alive = this.enemies.filter(e => !e.dead && !(e.ally > 0)).length;
      if (alive === 0 && this.spawnQueue.length === 0) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0) {
          if (this.waveIdx >= 0 && !this.host.dead) this.host.hp = Math.min(this.host.hpMax, this.host.hp + this.host.hpMax * 0.1);
          this.nextWave();
          this.waveDelay = 1.6;
        }
      }
      for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
        const s = this.spawnQueue[i];
        s.t -= dt;
        if (s.t <= 0) {
          this.spawnQueue.splice(i, 1);
          if (s.boss) this.spawnBoss(s.boss);
          else this.spawnEnemy(s.type, s.side, s.elite ? { elite: true, hpMul: CONTRACT_KINDS.elite.hpMul } : {});
        }
      }
    }

    // spell cooldowns (Grasp's clock waits until the grip ends)
    for (const k in this.cds) if (this.cds[k] > 0 && !(k === 'grasp' && this.grab)) this.cds[k] = Math.max(0, this.cds[k] - dt);
    if (this.grab && this.grab.t > this.holdMax()) {
      floatText(this.grab.actors[0].center.add(V(0, 1.4, 0)), 'YOUR GRIP SLIPS', 'grey');
      this.releaseGrab(true);
      this.pointer.mode = 'none';
    }

    this.updateSteer(dt);
    this.updateHost(dt);
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.updateGrab(dt);
    this.updateArrows(dt);
    this.updateVortexes(dt);
    this.updateBurnLines(dt);
    this.updateChains(dt);
    this.updateTethers(dt);
    this.separate();
    this.updateCorpses(dt);
    this.updateRocks(dt);
    this.updateProps(dt);

    // combo decay
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.stats.combo = 0; }
    if (this.cocoon > 0) {
      this.cocoon -= dt;
      if (this.cocoonMesh) { this.cocoonMesh.position.copy(this.host.center); this.cocoonMesh.rotation.y += dt * 2; this.cocoonMesh.material.opacity = 0.35 + Math.sin(this.t * 10) * 0.1; }
      if (this.cocoon <= 0 && this.cocoonMesh) { this.cocoonMesh.parent?.remove(this.cocoonMesh); this.cocoonMesh = null; }
    }
    // spell light decay
    R.spellLight.intensity = Math.max(0, R.spellLight.intensity - dt * 60);

    // camera follows the action loosely
    const focusX = this.host.dead ? this.host.pos.x : this.host.pos.x * 0.45 + (this.grab ? this.grab.actors[0].pos.x * 0.25 : 0);
    R.camTargetX = LOOK25 ? clamp(this.host.dead ? focusX : focusX * 1.35, -7, 7) : clamp(focusX, -4, 4); // the closer 2.5D camera follows further

    // animate all bodies and sync roots
    this.animateActor(this.host, dt);
    for (const e of this.enemies) this.animateActor(e, dt);

    // lord's eye follows the action
    this.game.ui.hud(this);
  }

  // ---------- host ----------
  updateHost(dt) {
    const h = this.host;
    if (h.dead) { this.updateFall(h, dt); return; }
    if (this.hostCast > 0) this.hostCast -= dt;
    if (this.cls === "pilgrim" && h.hp < h.hpMax) h.hp = Math.min(h.hpMax, h.hp + h.hpMax * 0.008 * dt);
    if (h.stun > 0) { h.stun -= dt; h.mode = 'stun'; return; }
    if (this.hostPassive) { h.mode = this.grab || this.hostCast > 0 ? 'grip' : 'idle'; h.facing = 1; h.target = null; return; } // the practice yard: only the worm works
    if (h.pull) { // dragged by a hook
      h.pull.t -= dt;
      h.pos.x += (h.pull.x - h.pos.x) * Math.min(1, dt * 6);
      h.mode = 'flail';
      if (h.pull.t <= 0) h.pull = null;
      return;
    }
    // a foe the host has chased for seconds without closing in is out of its reach (thrown past the wall, left hanging
    // after a grab...): skip it for a while, so the host never walks on the spot at the edge of the field
    const now = this.t;
    const foes = this.enemies.filter(e => !e.dead && !(e.ally > 0) && !e.grabbed && !(e.entering > 0.3) && !(e.skipUntil > now));
    let target = null, best = 1e9;
    for (const e of foes) {
      const d = Math.abs(e.pos.x - h.pos.x) + Math.abs(e.pos.z - h.pos.z) * 0.5 + (e.airborne ? 6 : 0) + (e.def?.flying && e.pos.y > 2.4 ? 8 : 0);
      if (d < best) { best = d; target = e; }
    }
    h.target = target;
    if (h.attackT >= 0) {
      const glory = this.cls === "squire" ? 1 + Math.min(0.4, this.stats.combo * 0.04) : 1;
      h.attackT += dt * glory / Math.max(0.25, h.cd * 0.8);
      h.mode = 'attack';
      if (!h.hitDone && h.attackT > 0.55) {
        h.hitDone = true;
        this.hostStrike();
      }
      if (h.attackT >= 1) { h.attackT = -1; h.attackCd = h.cd * 0.25; }
      return;
    }
    h.attackCd -= dt;
    // coward retreat
    if (this.hostData.traits.includes('coward') && h.hp < h.hpMax * 0.3 && target && Math.abs(target.pos.x - h.pos.x) < 3) {
      h.facing = Math.sign(h.pos.x - target.pos.x) || -1;
      h.pos.x = clamp(h.pos.x + h.facing * h.speed * 0.8 * dt, -ARENA + 1, ARENA - 1);
      h.mode = 'walk';
      return;
    }
    if (!target) {
      // idle: return toward the left-centre
      const dx = -5 - h.pos.x;
      if (Math.abs(dx) > 0.5) { h.facing = Math.sign(dx); h.pos.x += h.facing * h.speed * 0.6 * dt; h.mode = 'walk'; }
      else { h.mode = this.grab || this.hostCast > 0 ? 'grip' : 'idle'; h.facing = 1; }
      h.pos.z += (0 - h.pos.z) * dt;
      return;
    }
    const dx = target.pos.x - h.pos.x;
    h.facing = Math.sign(dx) || 1;
    h.pos.z += clamp(target.pos.z - h.pos.z, -1, 1) * dt * 2.5; // always drift onto the target's depth lane
    const reach = h.range * (this.hostData.traits.includes('longArm') ? 1.35 : 1) + (target.weight === 'colossal' ? target.scale * 0.45 : 0);
    if (target.def?.flying && target.pos.y > 2.4) { h.mode = (this.grab || this.hostCast > 0) ? 'grip' : 'idle'; return; } // out of reach: wait for it to swoop, or pull it down
    if (Math.abs(dx) > reach) {
      const C = h.chase && h.chase.e === target ? h.chase : (h.chase = { e: target, best: Math.abs(dx), t: 0 });
      if (Math.abs(dx) < C.best - 0.3) { C.best = Math.abs(dx); C.t = 0; } else if ((C.t += dt) > 2.5) { target.skipUntil = now + 4; h.chase = null; this.unstick(target); }
      h.pos.x = clamp(h.pos.x + h.facing * h.speed * dt, -ARENA + 0.5, ARENA - 0.5);
      h.pos.z += clamp(target.pos.z - h.pos.z, -1, 1) * dt * 1.5;
      h.mode = 'walk';
    } else if (h.attackCd <= 0) {
      h.attackT = 0; h.hitDone = false;
      SFX.swing();
    } else h.mode = (this.grab || this.hostCast > 0) ? 'grip' : 'idle';
  }

  // a living foe out of place: pull it back inside the field and let it fall to the ground
  unstick(e) {
    if (e.dead || e.grabbed) return;
    e.pos.x = clamp(e.pos.x, -ARENA + 1, ARENA - 1);
    e.pos.z = clamp(e.pos.z, -2, 2);
    if (!e.def?.flying && e.pos.y > 0.05 && !e.airborne) { e.airborne = true; e.vel.set(0, 0, 0); }
  }

  hostStrike() {
    const h = this.host, eff = this.eff;
    const reach = h.range * (this.hostData.traits.includes('longArm') ? 1.35 : 1) + 0.6;
    const targets = this.enemies.filter(e => !e.dead && !(e.ally > 0) && !e.grabbed && Math.sign(e.pos.x - h.pos.x) === h.facing && Math.abs(e.pos.x - h.pos.x) < reach + (e.weight === 'colossal' ? e.scale * 0.5 : 0) && Math.abs(e.pos.z - h.pos.z) < 2.6 && e.pos.y < 2.5);
    targets.sort((a, b) => Math.abs(a.pos.x - h.pos.x) - Math.abs(b.pos.x - h.pos.x));
    const cleave = targets.slice(0, eff.cleave);
    for (let i = 0; i < cleave.length; i++) {
      const e = cleave[i];
      let dmg = h.dmg * (i === 0 ? 1 : 0.5);
      if (this.hostData.traits.includes('painDrunk')) dmg *= 1 + (1 - h.hp / h.hpMax) * 0.8;
      if (this.cls === "butcher" && h.hp < h.hpMax * 0.3) dmg *= 1.5;
      const crit = Math.random() < eff.crit;
      if (crit) dmg *= 2;
      dmg *= 1 - e.armor;
      this.damage(e, dmg, { cause: 'melee', dir: V(h.facing, 0.3, 0), crit, source: 'host' });
      // how hard this body hits shows on every blow: upgrades and weapons make the flash bigger, hotter and sparkier
      const b = eff.dmgBoost || 1;
      hitFx(e.center.clone().add(V(-h.facing * 0.2, 0.2, 0.6)), V(h.facing, 0, 0), i > 0 ? 1 : b >= 1.9 ? 4 : b >= 1.5 ? 3 : b >= 1.2 ? 2 : 1, crit);
      if (e.armor > 0.2) metalSparkFx(e.center.clone().add(V(-h.facing * 0.35, 0.3, 0.7)), V(h.facing, 0, 0), Math.min(1.5, e.armor * 2)); // steel rings and sparks
      if (eff.lifesteal && !h.dead) h.hp = Math.min(h.hpMax, h.hp + dmg * eff.lifesteal);
    }
    if (cleave.length) { SFX.hit(cleave[0].armor > 0.2); }
    // widow: finish the weak; bell-ringer: every 6th blow tolls
    if (this.cls === 'widow') for (const e of cleave) if (!e.dead && !e.boss && e.hp < e.hpMax * 0.15) { floatText(e.center.add(V(0, 1, 0)), 'MERCY', 'crit'); this.damage(e, e.hp + 1, { cause: 'melee', dir: V(h.facing, 0.3, 0), source: 'host' }); }
    if (this.cls === 'ringer' && cleave.length && (this.tolls = (this.tolls || 0) + 1) % 6 === 0) {
      SFX.bell(0.6); ring(V(h.pos.x, 0.1, h.pos.z), 0xc9a24a, 8, 0.6);
      for (const e of this.enemies) if (!e.dead && !e.boss && Math.abs(e.pos.x - h.pos.x) < 4.5) e.stun = Math.max(e.stun || 0, 1.4);
      floatText(h.center.add(V(0, 1.2, 0)), 'TOLL', 'green');
    }
  }

  // ---------- enemies ----------
  updateEnemy(e, dt) {
    if (e.entering > 0) e.entering -= dt;
    if (e.pinT > 0) { e.pinT -= dt; if (Math.random() < dt * 3) ring(V(e.pos.x, 0.08, e.pos.z), 0x9dffb0, 1.4, 0.25); }
    if (e.dead) { this.updateFall(e, dt); if (e.airborne) this.updateAirborne(e, dt); return; }
    // only the very heaviest shake the ground as they walk
    if ((e.boss || (e.scale || 1) >= 1.3) && e.mode === 'walk' && !e.airborne && !e.grabbed && (e.stepT = (e.stepT || 0) - dt * (e.speed || 1)) <= 0) {
      e.stepT = 0.9 * (e.scale || 1); stepDustFx(e.pos, e.scale || 1); if (e.boss) addShake(0.06);
    }
    if (!(e.boil > 0) && e.pump > 0) { e.pump -= dt * 0.35; e.body.swell = Math.max(0, e.pump); }
    if (e.boil > 0) {
      e.boil -= dt;
      e.body.swell = clamp(1 - e.boil / 1.6, 0, 1);
      if (Math.random() < 0.3) blood(e.center, 1, V(0, 1, 0), 3, 0.5);
      boilFx(e.center, clamp(1 - e.boil / 1.6, 0, 1)); // steam and bubbles, thicker as it nears bursting
      boilGlowFx(e.center.clone().setZ(e.pos.z + 0.7), clamp(1 - e.boil / 1.6, 0, 1));
      if (e.boil <= 0) this.boilBurst(e);
      if (e.dead) return;
    }
    if (e.ally > 0) {
      e.ally -= dt;
      if (!e.champion) puppetMarkFx(e.center.clone().add(V(0, 1.3 * e.scale, 0.9)));
      if (e.ally <= 0) this.unpuppet(e);
    }
    if (e.grabbed) { e.mode = 'flail'; return; }
    if (e.airborne) { this.updateAirborne(e, dt); return; }
    if (!e.def?.flying && e.pos.y > 0.05) { e.airborne = true; e.vel.set(0, 0, 0); return; } // never left hanging in the air
    if (e.def?.flying && (e.down > 0 || e.getup > 0 || e.stun > 0) && e.pos.y > 0) e.pos.y = Math.max(0, e.pos.y - 6 * dt); // stunned wings: it drops
    if (e.down > 0) { e.down -= dt; e.mode = 'down'; e.fall = Math.min(1, e.fall + dt * 6); if (e.down <= 0) { e.getup = 0.45; } return; }
    if (e.getup > 0) { e.getup -= dt; e.fall = Math.max(0, e.fall - dt * 3); e.mode = 'stun'; return; }
    e.fall = Math.max(0, e.fall - dt * 4);
    if (e.stun > 0) { e.stun -= dt; e.mode = 'stun'; return; }
    if (e.dummy && !(e.ally > 0)) { e.mode = 'idle'; e.facing = Math.sign(this.host.pos.x - e.pos.x) || -1; return; } // a practice target: it just stands there
    if (e.boss) { this.updateBoss(e, dt); if (e.dead || e.bossBusy || e.eating || e.skipAI) { e.skipAI = false; return; } }

    // spikes field damages walkers
    if (this.spikeField > 0) {
      const s = activeSpikesNear(e.pos.x, e.pos.z, 0.9);
      if (s && this.t - (e.spikeHit || -9) > 1) { e.spikeHit = this.t; this.damage(e, 30 * this.spellMul(), { cause: 'spikes', dir: V(0, 1, 0), source: 'spell' }); if (e.dead) return; }
    }

    // pick target
    let target;
    if (e.ally > 0) {
      let best = 1e9;
      // hold the mouse down to steer your puppets onto whoever is under the cursor
      const P = this.pointer, steer = this.steerTarget;
      if (steer && !steer.dead && P.down && P.mode !== 'grab' && P.mode !== 'stir') target = steer;
      else for (const o of this.enemies) if (o !== e && !o.dead && !(o.ally > 0) && !o.grabbed) { const d = Math.abs(o.pos.x - e.pos.x); if (d < best) { best = d; target = o; } }
      if (!target) { e.mode = 'idle'; return; }
    } else {
      target = this.host;
      let best = Math.abs(this.host.pos.x - e.pos.x);
      for (const o of this.enemies) if (o.ally > 0 && !o.dead) { const d = Math.abs(o.pos.x - e.pos.x); if (d < best - 1) { best = d; target = o; } }
      if (this.host.dead) { e.mode = 'idle'; return; }
    }
    const dx = target.pos.x - e.pos.x;
    e.facing = Math.sign(dx) || e.facing;
    const reach = e.range * e.scale ** 0.5 + (target.weight === 'colossal' ? target.scale * 0.4 : 0);
    const def = e.def || {};
    if (def.flying) { // hover height and the swoop clock run all the time, spitting or not
      e.swoopT = (e.swoopT ?? 3 + Math.random() * 3) - dt;
      if (e.swoopT < 0 && !e.swoop && e.attackT < 0) { e.swoop = true; e.swoopT = 2.2; }
      else if (e.swoopT < 0 && e.swoop) { e.swoop = false; e.swoopT = 5 + Math.random() * 3; }
      const want = e.swoop ? 1.1 : 3.6 + Math.sin(this.t * 2.3 + e.id) * 0.35;
      e.pos.y += (want - e.pos.y) * Math.min(1, dt * (e.swoop ? 4 : 2));
    }
    if (e.attackT >= 0) {
      e.attackT += dt / Math.max(0.3, e.cd * 0.7);
      const shoots = def.ranged && !e.swoop;
      e.mode = shoots ? 'shoot' : 'attack';
      if (!e.hitDone && e.attackT > (shoots ? 0.75 : 0.55)) {
        e.hitDone = true;
        if (shoots) this.fireArrow(e, target);
        else if (Math.abs(target.pos.x - e.pos.x) < reach + 0.7 && Math.abs(target.pos.z - e.pos.z) < 2.2) this.enemyHit(e, target);
      }
      if (e.attackT >= 1) { e.attackT = -1; e.attackCd = e.cd * (0.6 + Math.random() * 0.6); }
      return;
    }
    e.attackCd -= dt;
    // flyers hover out of reach and spit; now and then they swoop low to sting, and can be hit
    if (def.flying) {
      const ad = Math.abs(dx);
      e.mode = 'idle';
      if (e.swoop) {
        if (ad > reach) e.pos.x += e.facing * e.speed * 2.2 * dt;
        else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; }
      } else {
        if (ad < 5) e.pos.x -= e.facing * e.speed * dt;
        else if (ad > 10) e.pos.x += e.facing * e.speed * dt;
        if (ad >= 2 && ad <= 12 && e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; } // spits even while backing off
      }
      e.pos.x = clamp(e.pos.x, -ARENA + 0.6, ARENA - 0.6);
      return;
    }
    if (def.ranged) {
      const ad = Math.abs(dx);
      if (ad < 6) { e.pos.x -= e.facing * e.speed * 0.8 * dt; e.mode = 'walk'; e.facing = Math.sign(dx); }
      else if (ad > 11.5) { e.pos.x += e.facing * e.speed * dt; e.mode = 'walk'; }
      else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; }
      else e.mode = 'idle';
      e.pos.x = clamp(e.pos.x, -ARENA + 0.6, ARENA - 0.6);
      return;
    }
    if (def.lunge) { e.lungeCd = (e.lungeCd ?? 1.5) - dt; if (e.lungeT > 0) e.lungeT -= dt; }
    if (def.lunge && e.lungeCd <= 0 && Math.abs(dx) > reach && Math.abs(dx) < 5 && !(e.ally > 0)) {
      e.lungeT = 0.32; e.lungeCd = 3 + Math.random() * 1.5; // it waits, then crosses the gap in one leap
      line(e.center, e.center.add(V(e.facing * 3, 0, 0)), 0xc8e0a0, 0.06, 0.2);
    }
    if (Math.abs(dx) > reach) {
      const sp = e.speed * (e.ally > 0 ? 1.2 : 1) * (e.lungeT > 0 ? 4 : 1);
      e.pos.x += e.facing * sp * dt;
      e.mode = 'walk';
    } else if (e.attackCd <= 0) { e.attackT = 0; e.hitDone = false; }
    else e.mode = 'idle';
  }

  enemyHit(e, target) {
    let dmg = e.dmg;
    if (e.boss || (e.scale || 1) >= 1.3) { groundShockFx(V(e.pos.x + e.facing * (e.range || 1.6) * 0.8, 0, e.pos.z), e.scale || 1); addShake(0.18); } // the maul meets the earth
    if (target === this.host) {
      this.hurtHost(dmg, e);
    } else {
      this.damage(target, dmg * 1.4, { cause: 'melee', dir: V(e.facing, 0.3, 0), source: 'enemy' });
    }
    SFX.hit(false);
  }

  hurtHost(dmg, src) {
    const h = this.host;
    if (h.dead || this.result) return;
    if (this.cocoon > 0) { floatText(h.center, 'WARDED', 'green'); return; }
    if (this.cls === "hunter" && Math.random() < 0.25) { floatText(h.center.add(V(0, 0.8, 0)), "DODGED", "green"); return; }
    if (this.cls === "guard" && !this.shieldUsed) { this.shieldUsed = true; floatText(h.center.add(V(0, 0.8, 0)), "BLOCKED", "green"); SFX.clink(); return; }
    dmg *= this.eff.dmgTaken;
    h.hp -= dmg;
    if (this.eff.thorns && src && src.team === 'enemy' && !src.dead && src !== h) { this.damage(src, dmg * this.eff.thorns, { cause: 'melee', dir: V(Math.sign(src.pos.x - h.pos.x) || 1, 0.3, 0), source: 'host' }); }
    h.body.setFlash(0.8, 0xff3030);
    hurtFx(h.center.clone().add(V(0, 0.2, 0.6)), src ? Math.sign(h.pos.x - src.pos.x) : 1);
    blood(h.center, 8, V(src ? Math.sign(h.pos.x - src.pos.x) : 0, 0.4, 0), 5, 0.6);
    floatText(h.center.add(V(0, 0.6, 0)), Math.round(dmg).toString(), 'red');
    this.game.ui.hurtFlash(clamp(dmg / h.hpMax * 4, 0.2, 1));
    if (dmg >= h.hpMax * 0.1) this.game.ui.bigHurt?.(clamp(dmg / h.hpMax * 3, 0.5, 1)); // a heavy blow: the edges of sight flash red
    addShake(0.15 + dmg / h.hpMax);
    if (src && src.weight !== 'light') { h.pos.x -= Math.sign(src.pos.x - h.pos.x) * 0.5; }
    if (h.hp <= 0) {
      if (this.hostData.traits.includes('twinSoul') && !this.twinUsed) {
        this.twinUsed = true; h.hp = h.hpMax * 0.3;
        floatText(h.center, 'THE TWIN SOUL ANSWERS', 'green big');
        ring(h.center, 0x9dffb0, 6, 0.6, false);
        return;
      }
      this.hostDies(src);
    }
  }

  hostDies(src) {
    const h = this.host;
    h.dead = true; h.hp = 0;
    h.mode = 'dead';
    this.releaseGrab(true);
    // a brutal end
    if (src && src.weight !== 'light' || Math.random() < 0.5) {
      if (Math.random() < 0.5) h.body.sever('head', V(-h.facing * 3, 7, 1), 14);
      else h.body.splitTorso(V(-h.facing * 3, 6, 0));
    }
    blood(h.center, 50, V(0, 1, 0), 8, 1.4);
    this.slowmo = 1.6;
    addShake(1);
    SFX.hostDeath();
    this.lose();
  }

  // ---------- damage and death ----------
  spellMul() { return (this.mods.spellDmg || 1) * (this.cls === "witch" ? 1.25 : 1) * (hasRelic(this.run, "bellShard") ? 1.15 : 1); }

  damage(e, dmg, o = {}) {
    if (e.prop) return;
    if (e.dead && !e.corpse) return;
    if (e.dead) { // corpses just splatter
      blood(e.center, 6, o.dir, 4, 0.8);
      return;
    }
    // Mother of Hooks is immune while chained
    if (e.boss && e.boss.id === 'motherHooks' && this.chains.some(c => c.alive)) {
      if (this.t - (e.immuneMsg || 0) > 0.8) { floatText(e.center.add(V(0, e.scale * 0.6, 0)), 'CHAINED: IMMUNE', 'grey'); e.immuneMsg = this.t; }
      SFX.clink();
      return;
    }
    if (e.boss && e.boss.id === 'bellAbbot' && o.cause !== 'impact') dmg *= 0.3;
    if (e.boss && e.boss.vulnerable > 0) dmg *= 1.5;
    if (e.def?.shell && o.cause === 'melee' && !(e.down > 0) && !e.airborne && Math.sign(o.dir?.x || 0) === -e.facing) {
      dmg *= 0.3; // the carapace turns blows from the front
      metalSparkFx(e.center.clone().add(V(-(o.dir?.x || 1) * 0.4, 0.2, 0.7)), o.dir, 0.7); // the blow glances off the carapace
      if (this.t - (e.shellMsg || 0) > 1.2) { floatText(e.center.add(V(0, e.scale * 0.8, 0)), 'SHELL', 'grey'); e.shellMsg = this.t; SFX.clink(); }
    }
    e.hp -= dmg;
    e.body.setFlash(o.crit ? 1 : 0.7, o.source === 'spell' || o.cause === 'impact' ? 0xc8ffd0 : 0xffffff);
    const dir = o.dir || V(0, 1, 0);
    blood(e.center, Math.min(40, 4 + dmg * 0.25), dir, 4 + Math.min(8, dmg * 0.05), 0.8);
    if (!e.def?.bloodless) bloodSpray(e.center, dir, Math.min(1, dmg / 45));
    if (dmg >= 6) floatText(e.center.add(V(0, 0.7 * e.scale, 0)), Math.round(dmg).toString(), o.crit ? 'crit' : (o.source === 'spell' || o.cause === 'impact' ? 'green' : ''));
    if (o.cause === 'melee' && e.light && !e.airborne && dmg > e.hpMax * 0.25) { e.pos.x += dir.x * 0.4; }
    if (e.boss) this.game.ui.bossBar(null, null, Math.max(0, e.hp / e.hpMax));
    if (e.hp <= 0) this.kill(e, o.cause || 'melee', dir, dmg, o);
    else if (o.cause === 'melee' && o.crit && e.light && Math.random() < 0.5 * TUNE.gore) {
      const limb = Math.random() < 0.6 ? 'armR' : 'armL';
      e.body.sever(limb, V(dir.x * 4, 5, 1));
    }
  }

  kill(e, cause, dir = V(0, 1, 0), dmg = 0, o = {}) {
    if (e.dead) return;
    e.dead = true; e.hp = 0;
    e.attackT = -1;
    if (e.ally > 0) e.body.setEyes(null);
    if (this.grab && this.grab.actors.includes(e) && cause !== 'rend') { /* keep holding the corpse */ }
    const b = e.body;
    const goreRoll = Math.random() < 0.85 * Math.min(1, TUNE.gore + 0.3);
    const creative = ['impact', 'vortex', 'rend', 'sever', 'spikes', 'boil', 'crash', 'puppet', 'burn', 'leech', 'smite'].includes(cause);
    let corpse = true;
    if (e.boss) {
      this.bossDeath(e);
      corpse = false;
    } else if (cause === 'vortex' || cause === 'boil' || (cause === 'impact' && dmg > 70)) {
      b.explode(dir, cause === 'boil' ? 11 : 9);
      bloodMist(e.center, 1.1);
      corpse = false;
      SFX.splatter(1);
    } else if (cause === 'smite') {
      b.explode(V(dir.x * 0.5, 1, 0), 15);
      bloodMist(e.center, 1.2);
      organs(e.center, 3, V(dir.x * 0.3, 1, 0), 13);
      blood(e.center, 32, V(0, 1, 0), 14, 2);
      corpse = false;
      SFX.splatter(1);
    } else if (cause === 'impact' || cause === 'crash') {
      if (goreRoll) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const l = b.nextLimb(); if (l) b.sever(l, dir.clone().multiplyScalar(6).add(V(0, 5, 0))); } }
      if (dmg > 45) { b.splitTorso(dir.clone().multiplyScalar(5).add(V(0, 6, 0))); bloodMist(e.center, 0.8); corpse = false; }
      SFX.splatter(0.7);
    } else if (cause === 'melee') {
      if (goreRoll) {
        const r = Math.random();
        if (r < 0.4) b.sever('head', V(dir.x * 5, 7, (Math.random() - 0.5) * 3), 16);
        else if (r < 0.65) b.splitTorso(V(dir.x * 3, 5, 0));
        else if (r < 0.85) b.sever(Math.random() < 0.5 ? 'armL' : 'armR', V(dir.x * 4, 6, 1));
      }
      SFX.splatter(0.5);
    } else if (cause === 'spikes') {
      b.sever(b.nextLimb() || 'head', V(0, 8, 0));
      guts(e.center, V(0, 1, 0), 5);
    }
    e.corpse = corpse && b.attached.torso;
    if (e.corpse && !e.def?.bloodless) setTimeout(() => { if (this.corpses.includes(e) && !e.airborne && !e.grabbed) bloodPool(e.pos.x, e.pos.z, 1.2 + (e.scale || 1) * 0.6); }, 700); // it bleeds out where it lies
    e.mode = 'dead';
    e.grabbed = false;
    if (e.corpse) { this.corpses.push(e); e.corpseT = 0; }
    // rewards
    if (e.team === 'enemy' && !e.isPuppetOrigin) {
      const d = e.def || {};
      const xp = (d.xp || 3) * (creative ? 1.5 : 1);
      this.stats.kills++;
      this.stats.xp += xp;
      this.stats.le += Math.round((d.plunder || 1) * 1.5 * (this.cls === "gravedigger" ? 1.5 : 1)); // plunder is now life essence
      this.stats.le += RULES.lePerKill + (this.mods.killLE || 0);
      if (creative) { this.stats.creative++; this.stats.style += 1; }
      this.contractKill(e, cause);
      if (this.mods.killHeal && !this.host.dead) this.host.hp = Math.min(this.host.hpMax, this.host.hp + this.mods.killHeal);
      if (this.hostData.traits.includes('glutton') && !this.host.dead) this.host.hp = Math.min(this.host.hpMax, this.host.hp + 3);
      this.stats.combo++; this.comboT = 2.2;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
      if (this.stats.combo >= 3) this.game.ui.combo(this.stats.combo);
      if (this.stats.combo === 6 || this.stats.combo === 12) this.game.ui.lordSay('pleased');
    }
    addShake(creative ? 0.35 : 0.15);
    if (creative && dmg > 30) this.hitstop = 0.06;
  }

  bossDeath(e) {
    const b = e.body;
    this.stats.bossKilled = true;
    this.stats.xp += e.def.xp;
    this.slowmo = 2.0;
    addShake(1.6);
    SFX.bossDeath();
    for (let i = 0; i < 4; i++) setTimeout(() => { const c = e.center.add(V((Math.random() - 0.5) * 2, Math.random() * 2, 0)); blood(c, 80, V((Math.random() - 0.5) * 2, 1, 0), 12, 2); organs(c, 6, null, 10); }, i * 180);
    b.explode(V(0, 1, 0), 14);
    bossDeathFx(e.center.clone().setZ(e.pos.z + 0.6), Math.min(1.6, (e.scale || 1) * 0.7));
    ring(e.center, 0x9dffb0, 14, 1.2, false);
    this.game.ui.bossBar(null, null, 0);
    this.game.ui.banner('DEVOURED', e.def.name);
    // its chains and summons die with it
    for (const c of this.chains) c.alive = false;
  }

  updateFall(e, dt) {
    if (e.dead) {
      e.fall = Math.min(1, e.fall + dt * 3.5);
      e.mode = 'dead';
      if (!e.airborne && e.pos.y > 0) { e.pos.y = Math.max(0, e.pos.y - dt * 8); }
    }
  }

  updateCorpses(dt) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.corpseT += dt;
      if (c.corpseT > 30 || !c.corpse) {
        if (c.corpseT > 30) { c.pos.y -= dt * 0.3; if (c.corpseT > 33) { c.remove(); c.corpse = false; } }
        if (!c.corpse) { this.corpses.splice(i, 1); }
      }
    }
    while (this.corpses.length > 26) { const c = this.corpses.shift(); c.remove(); c.corpse = false; }
    // forget fully removed dead enemies
    this.enemies = this.enemies.filter(e => !e.dead || e.corpse || e.fall < 1 || e.airborne || (e.removeT = (e.removeT || 0) + dt) < 18 || (e.remove(), false));
  }

  // ---------- arena objects ----------
  spawnProps() {
    this.props = [];
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const kind = Math.random() < 0.4 ? 'keg' : 'stone';
      const x = -8 + i * (16 / n) + Math.random() * 3;
      const a = new Actor(new PropBody(kind), { x, z: (Math.random() - 0.5) * 2.6, team: 'prop', kind, hp: 1, weight: 'light' });
      a.prop = kind; a.mode = 'idle';
      this.props.push(a);
    }
  }
  updateProps(dt) {
    for (const p of this.props) {
      if (p.airborne && !p.grabbed) this.updateAirborne(p, dt);
      // once lifted it flies in the fighters' own plane, so what it seems to hit is what it hits
      const zt = p.grabbed || p.airborne ? 0 : 1.1;
      p.body.zOff += (zt - p.body.zOff) * Math.min(1, dt * 8);
      p.sync();
    }
    for (const p of this.props) if (p.gone) p.remove();
    this.props = this.props.filter(p => !p.gone);
    // until the worm has blown one up, the kegs call out to it
    const meta = this.game.meta;
    if (!meta.seenTips?.prop && this.has('hurl') && !this.grab && !this.game.devAllSpells && (this.propCueT = (this.propCueT ?? 2) - dt) <= 0) {
      this.propCueT = 4;
      for (const p of this.props) if (p.prop === 'keg' && !p.airborne) { floatText(p.center.add(V(0, 1.1, 0)), 'GRAB · THROW', 'green'); ring(V(p.pos.x, 0.1, p.pos.z), 0xff7a2a, 1.4, 0.5); }
    }
  }
  // a powder keg bursts on any hard landing
  kegBlast(p) {
    if (p.gone) return;
    p.gone = true; p.airborne = false;
    if (this.grab && this.grab.actors.includes(p)) this.dropFromGrip(p);
    const c = p.center;
    ring(V(c.x, 0.1, c.z), 0xff7a2a, 6, 0.5); ring(c, 0xffb050, 5, 0.4, false);
    kegFx(c);
    decal(c.x, c.z, 2.2);
    addShake(0.9); this.hitstop = 0.08;
    SFX.thud(1); SFX.crunch(1);
    floatText(c.add(V(0, 1, 0)), 'BOOM', 'crit big');
    for (const o of this.enemies) {
      if (o.dead || o.grabbed) continue;
      const d = Math.hypot(o.pos.x - c.x, (o.pos.z - c.z) * 0.6);
      if (d > 4.2) continue;
      const dir = V(Math.sign(o.pos.x - c.x) || 1, 0.8, 0);
      this.damage(o, (60 - d * 8) * this.spellMul(), { cause: 'impact', dir, source: 'spell' });
      if (!o.dead && o.light) this.launch(o, V(dir.x * 9, 8, 0));
      else if (!o.dead && o.weight === 'heavy') { o.stun = Math.max(o.stun || 0, 1.5); }
    }
    if (this.game.meta.seenTips && !this.game.meta.seenTips.prop) { this.game.meta.seenTips.prop = true; this.game.saveMeta(); }
  }

  // ---------- physics of thrown bodies ----------
  updateAirborne(e, dt) {
    e.vel.y -= 26 * dt;
    // never stuck in the air (December 18: two bodies knocked each other up again and again in the practice yard, and hung
    // there out of reach): a body aloft for over 4 seconds simply drops
    if (this.t - (e.whirlT ?? -9) < 0.3) e.airT = 0; // held up by a Vortex on purpose
    if ((e.airT = (e.airT || 0) + dt) > 4 && !e.grabbed) { e.pos.y = Math.min(e.pos.y, 0); e.vel.set(0, Math.min(0, e.vel.y), 0); }
    if (!e.prop && Math.hypot(e.vel.x, e.vel.y) > 10) hurlTrailFx(e.center.clone().setZ(e.pos.z + 0.6), e.vel); // a streak behind a hurled body
    if (e.prop === 'keg' && !e.gone && (e.fuseT = (e.fuseT || 0) - dt) <= 0) { e.fuseT = 0.045; fuseFx(e.center); } // lit in flight
    e.pos.addScaledVector(e.vel, dt);
    e.spin += e.vel.x * dt * -0.35;
    e.mode = 'flail';
    const sp = e.vel.length();
    // collide with other actors (bonecrash)
    // (bodies spinning in a Vortex only jostle: they don't crash into each other, or it becomes a blender)
    // a stone or keg let go without Hurl still hurts whoever it lands on (a falling rock is a rock), it just knocks no one down
    if (e.prop && e.weakToss && !e.spent && sp > 2.5) {
      for (const o of this.enemies) {
        if (o === e || o.grabbed || o.dead || o.champion || (o.ally > 0)) continue;
        const r = 0.75 * (e.scale + o.scale), dx = o.pos.x - e.pos.x, dy = (o.pos.y + 1 * o.scale) - (e.pos.y + 1 * e.scale);
        if (Math.abs(o.pos.z - e.pos.z) > 1.8 + o.scale || dx * dx + dy * dy >= r * r) continue;
        if (e.prop === 'keg') { this.kegBlast(e); return; }
        this.damage(o, Math.max(14, sp * 2.2) * this.spellMul(), { cause: 'crash', dir: V(Math.sign(e.vel.x) || 1, 0.3, 0), source: 'spell' });
        o.body.setFlash?.(0.6, 0xffffff); SFX.thud(0.6); dustFx(o.center, 3, 1);
        e.spent = true; e.vel.x *= -0.3; break;
      }
    }
    if (sp > 7 && !e.weakToss && !e.spent && !(this.t - (e.whirlT ?? -9) < 0.3)) {
      const eHeavy = e.weight === 'heavy';
      for (const o of this.enemies) {
        if (o === e || o.grabbed || (o.dead && !o.corpse) || o.lastCrash === e.id && this.t - o.lastCrashT < 0.4) continue;
        if (e.lastCrash === o.id && this.t - e.lastCrashT < 0.6) continue; // the body that just knocked this one can't be knocked straight back
        const r = 0.75 * (e.scale + o.scale) * (o.weight === 'colossal' ? 0.9 : 1);
        const dx = o.pos.x - e.pos.x, dy = (o.pos.y + 1 * o.scale) - (e.pos.y + 1 * e.scale);
        if (Math.abs(o.pos.z - e.pos.z) > 1.8 + o.scale) continue;
        if (dx * dx + dy * dy < r * r) {
          o.lastCrash = e.id; o.lastCrashT = this.t; e.lastCrash = o.id; e.lastCrashT = this.t;
          const reLaunch = !(o.airborne && (o.knockN || 0) >= 2); // a body already knocked twice in this flight is hurt, not thrown again
          const hurlK = [1, 1, 1.5, 1.5][this.spellTier('hurl')] || 1;
          let dmg = sp * 1.5 * hurlK * this.spellMul() * (e.prop === "stone" ? 1.8 : 1);
          const dir = V(Math.sign(e.vel.x) || 1, 0.3, 0);
          let stop = false; // a wall: the flying body ends its run here
          if (o.boss && o.boss.id === 'bellAbbot') {
            dmg *= 4; o.boss.cracks++;
            SFX.bell(0.6);
            floatText(o.center.add(V(0, o.scale * 0.6, 0)), 'THE BELL CRACKS', 'green big');
            if (o.body.bellMat) o.body.bellMat.color.lerp(new THREE.Color(0x7a1a1a), 0.15);
            ring(o.center, 0xc9a24a, 6, 0.5, false);
            this.damage(o, dmg, { cause: 'impact', dir, source: 'spell' });
            stop = true;
          } else if (o.weight === 'colossal') {
            this.damage(o, dmg, { cause: 'impact', dir, source: 'spell' });
            stop = true;
          } else if (!o.dead) {
            this.damage(o, dmg * 0.8, { cause: 'crash', dir, source: 'spell' });
            const oHeavy = o.weight === 'heavy';
            if (!o.dead && (!oHeavy || eHeavy) && !reLaunch) { /* hurt only */ }
            else if (!o.dead && (!oHeavy || eHeavy)) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, Math.abs(e.vel.y) * 0.4 + 5, 0)); if (oHeavy) { floatText(o.center.add(V(0, o.scale * 1.2, 0)), 'HEAVY DOWN', 'green big'); if (e.heavyScored === false) { e.heavyScored = true; this.game.ui.app?.trainingCast?.('heavyHurl'); } } } // knocked down
            else if (!o.dead) { // only a heavy can drop a heavy: this one staggers and stands
              o.pos.x += Math.sign(e.vel.x) * 0.5; o.body.setFlash?.(0.6, 0xffffff);
              floatText(o.center.add(V(0, o.scale * 1.2, 0)), 'TOO HEAVY', 'grey');
              stop = true;
            }
            else if (o.dead && o.corpse && reLaunch) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, 5, 0)); }
          } else if (reLaunch) { o.knockN = (o.knockN || 0) + 1; this.launch(o, V(e.vel.x * 0.6, 4, 0)); }
          this.damage(e, sp * 1.2 * hurlK * this.spellMul(), { cause: 'crash', dir: dir.clone().negate(), source: 'spell' });
          if (e.prop === 'keg') { this.kegBlast(e); break; }
          // a hurled body bowls on through light foes, losing a little speed each time
          e.vel.multiplyScalar(stop ? 0.3 : 0.8);
          SFX.crunch(Math.min(1, sp / 30));
          addShake(0.25);
          blood(e.center.lerp(o.center, 0.5), 25, dir, 8, 1.2);
          this.hitstop = 0.05;
          if (this.spellTier('hurl') >= 3 && sp > 15) this.meteor(e.center);
          if (stop) { e.spent = true; break; } // stopped by a wall: it hits nothing more until it lands
          if (e.vel.length() <= 7) break;
        }
      }
    }
    // walls
    if (Math.abs(e.pos.x) > ARENA) {
      const imp = Math.abs(e.vel.x);
      e.pos.x = Math.sign(e.pos.x) * ARENA;
      if (imp > 8) this.impact(e, imp * 1.1, V(-Math.sign(e.pos.x), 0.2, 0));
      e.vel.x *= -0.25;
    }
    e.pos.z = clamp(e.pos.z, -2.4, 2.4);
    // ground
    if (e.pos.y <= 0) {
      const imp = Math.hypot(e.vel.y, e.vel.x * 0.5);
      e.pos.y = 0;
      // impaled on a spike field
      if (this.spikeField > 0 && activeSpikesNear(e.pos.x, e.pos.z, 1.0) && !e.dead) {
        this.damage(e, 60 * this.spellMul(), { cause: 'spikes', dir: V(0, 1, 0), source: 'spell' });
      }
      if (imp > 9) this.impact(e, imp, V(Math.sign(e.vel.x) * 0.5, 1, 0));
      if (Math.abs(e.vel.y) > 5) { e.vel.y = -e.vel.y * 0.22; e.vel.x *= 0.5; }
      else {
        e.airborne = false; e.weakToss = false; e.spent = false; e.vel.set(0, 0, 0); e.spin = 0; e.knockN = 0; e.airT = 0;
        if (!e.dead && !e.prop) { e.down = 0.9; e.fall = 1; }
      }
    }
  }

  impact(e, speed, dir) {
    if (e.prop) { if (e.prop === "keg") this.kegBlast(e); else { SFX.thud(Math.min(1, speed / 30)); addShake(0.2); dustFx(e.pos, 4, 1.3); } return; }
    const hurlK = [1, 1, 1.5, 1.5][this.spellTier('hurl')] || 1;
    const dmg = Math.pow(Math.max(0, speed - 7), 1.35) * 2.4 * hurlK * this.spellMul() * (e.weight === 'heavy' ? 0.8 : 1);
    blood(e.center, 20 + dmg * 0.4, dir, 6 + dmg * 0.04, 1.2);
    decal(e.pos.x, e.pos.z, 0.8 + Math.min(2, dmg / 40));
    if (dmg > 3) { hitFx(e.center.clone().add(V(0, 0, 0.6)), dir, dmg > 40 ? 4 : dmg > 20 ? 3 : 2, false); dustFx(e.pos, dmg > 25 ? 5 : 3, 1.2 + Math.min(1, dmg / 60)); }
    addShake(Math.min(0.8, dmg / 80));
    SFX.thud(Math.min(1, speed / 30));
    if (dmg > 3) this.damage(e, dmg, { cause: 'impact', dir, source: 'spell' });
    if (!e.dead && speed > 18 && Math.random() < 0.6 * TUNE.gore) { const l = e.body.nextLimb(); if (l && l !== 'head') e.body.sever(l, dir.clone().multiplyScalar(5).add(V(0, 4, 0))); }
    if (dmg > 25) this.hitstop = 0.07;
    if (dmg > 12) hurlImpactFx(V(e.pos.x, 0.4, e.pos.z), Math.min(1.6, 0.7 + dmg / 60));
    if (this.spellTier('hurl') >= 3 && speed > 16) this.meteor(e.center);
  }

  meteor(p) {
    ring(V(p.x, 0.1, p.z), 0x9dffb0, 5, 0.4);
    for (const o of this.enemies) if (!o.dead && !o.grabbed && Math.abs(o.pos.x - p.x) < 2.6 && o !== this.host && !o.champion) this.damage(o, 20 * this.spellMul(), { cause: 'impact', dir: V(Math.sign(o.pos.x - p.x), 1, 0), source: 'spell' });
  }

  launch(e, v) {
    if (e.weight === 'colossal') return;
    if (!e.airborne) e.airT = 0;
    e.airborne = true; e.down = 0; e.stun = Math.max(e.stun, 0);
    e.vel.copy(v);
    if (e.pos.y < 0.05) e.pos.y = 0.05;
  }

  // a Wasp-Cantor's acid: a glowing glob that arcs down at the target and splashes
  spitAcid(e, target) {
    const from = e.center.add(V(e.facing * 0.5, -0.2, 0)), to = target.center;
    const t = clamp(Math.abs(to.x - from.x) / 11, 0.45, 1.1);
    const vx = (to.x - from.x) / t, vy = (to.y - from.y + 0.5 * 12 * t * t) / t;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc8f04a }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xb8ff40, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(0.9); m.add(halo);
    m.position.copy(from); R.fx.add(m);
    this.arrows.push({ m, vel: V(vx, vy, (to.z - from.z) / t), life: 4, stuck: false, team: e.ally > 0 ? 'host' : 'enemy', dmg: e.dmg, glob: true });
    SFX.squelch?.(0.6);
  }

  // ---------- arrows ----------
  fireArrow(e, target) {
    if (e.def?.flying) return this.spitAcid(e, target);
    const from = e.center.add(V(e.facing * 0.4, 0.3, 0));
    const to = target.center;
    const dx = to.x - from.x;
    const t = clamp(Math.abs(dx) / 16, 0.4, 1.2);
    const vx = dx / t, vy = (to.y - from.y + 0.5 * 12 * t * t) / t;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), toon(0x2a2018));
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), toon(0xaaaaaa)); tip.position.x = 0.38; m.add(tip);
    m.position.copy(from);
    R.fx.add(m);
    this.arrows.push({ m, vel: V(vx, vy, (to.z - from.z) / t), life: 4, stuck: false, team: e.ally > 0 ? 'host' : 'enemy', dmg: e.dmg });
    SFX.bow();
  }
  updateArrows(dt) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      if (!a.stuck) {
        a.vel.y -= 12 * dt;
        a.m.position.addScaledVector(a.vel, dt);
        a.m.rotation.z = Math.atan2(a.vel.y, a.vel.x);
        if (a.team === 'enemy' && !this.host.dead) {
          const c = this.host.center;
          if (Math.abs(a.m.position.x - c.x) < 0.5 && Math.abs(a.m.position.y - c.y) < 1.0) {
            this.hurtHost(a.dmg, null); a.life = 0;
          }
        } else if (a.team === 'host') {
          for (const o of this.enemies) if (!o.dead && !(o.ally > 0) && Math.abs(a.m.position.x - o.pos.x) < 0.5 && Math.abs(a.m.position.y - o.center.y) < 1) { this.damage(o, a.dmg * 1.4, { cause: 'melee', dir: V(Math.sign(a.vel.x), 0, 0) }); a.life = 0; break; }
        }
        if (a.glob && a.life > 0) a.m.rotation.set(0, 0, 0);
        if (a.m.position.y <= 0.05) { a.stuck = true; a.m.position.y = 0.1; if (a.glob) a.life = 0; }
        if (a.glob && a.life <= 0) { ring(V(a.m.position.x, 0.1, a.m.position.z), 0xb8ff40, 1.2, 0.3); decal(a.m.position.x, a.m.position.z, 0.5); }
      }
      if (a.life <= 0) { a.m.parent?.remove(a.m); this.arrows.splice(i, 1); }
    }
  }

  separate() {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (a.dead || a.airborne || a.grabbed) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (b.dead || b.airborne || b.grabbed) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
        const r = 0.55 * (a.scale + b.scale);
        if (Math.abs(dx) < r && Math.abs(dz) < 0.8) {
          const push = (r - Math.abs(dx)) * 0.5;
          const s = Math.sign(dx) || (Math.random() - 0.5);
          if (a.weight !== 'colossal') a.pos.x -= s * push * 0.5;
          if (b.weight !== 'colossal') b.pos.x += s * push * 0.5;
          a.pos.z -= Math.sign(dz || 0.1) * 0.01; b.pos.z += Math.sign(dz || 0.1) * 0.01;
        }
      }
      a.pos.x = clamp(a.pos.x, -ARENA, ARENA);
      a.pos.z = clamp(a.pos.z, -2, 2);
    }
    // host does not walk through enemies
    const h = this.host;
    for (const e of list) {
      if (e.dead || e.airborne || e.grabbed || e.ally > 0) continue;
      const dx = e.pos.x - h.pos.x, r = 0.45 * (1 + e.scale);
      if (Math.abs(dx) < r && Math.abs(e.pos.z - h.pos.z) < 1) h.pos.x -= (Math.sign(dx) || 1) * (r - Math.abs(dx)) * 0.5;
    }
    h.pos.x = clamp(h.pos.x, -ARENA + 0.5, ARENA - 0.5);
  }

  // ---------- animation ----------
  animateActor(a, dt) {
    const st = { mode: a.mode, t: Math.max(0, a.attackT), speed: a.mode === 'walk' ? a.speed / 2.2 : 1, facing: a.facing };
    // one-handed casting: the off hand reaches for the spell while the sword hand keeps fighting
    if (a === this.host && (a.mode === 'grip' || this.grab || this.hostCast > 0) && !a.dead && a.stun <= 0 && !a.pull) {
      const tgt = this.grab ? this.grab.actors[0].center : this.castAt || a.center;
      st.reach = true;
      st.aimX = tgt.x - a.pos.x; st.aimY = tgt.y - (a.pos.y + 1.6);
      st.strain = this.grab ? Math.min(1, this.grab.t / this.holdMax()) : 0;
      if (a.mode !== 'attack' && a.mode !== 'walk') {
        st.mode = 'grip';
        a.facing = Math.sign(st.aimX) || a.facing; st.facing = a.facing;
      }
    }
    if (a.boss && a.bossBusy) st.mode = 'cast';
    a.body.animate(dt, st);
    a.sync();
  }

  // ---------- grab, hurl, rend ----------
  pickActor(sx, sy, pred) {
    const ppu = pxPerUnit();
    let best = null, bd = 1e9;
    const out = { x: 0, y: 0 };
    for (const e of [...this.enemies, ...(this.props || [])]) {
      if (e.grabbed || (pred && !pred(e))) continue;
      // a prop is drawn a step toward the camera (zOff) and low to the ground: aim at where it is seen
      const at = e.prop ? V(e.pos.x, e.pos.y + 0.6 * e.scale, e.pos.z + (e.body.zOff || 0)) : e.dead ? V(e.pos.x, e.pos.y + 0.35, e.pos.z) : e.center;
      worldToScreen(at, out);
      const r = (e.prop ? 1.1 : e.dead ? 0.8 : 0.85 * e.scale) * ppu + 18;
      const dx = out.x - sx, dy = (out.y - sy) * (e.dead ? 1.6 : 0.75);
      const d = Math.hypot(dx, dy) * (e.prop ? 0.5 : 1); // a prop is drawn in front of the fighters: a click on it means it
      if (d < r && d < bd) { bd = d; best = e; }
    }
    return best;
  }

  startGrab(e) {
    if (!this.has('grasp') || !this.ready('grasp', true)) return false;
    const tier = this.spellTier('grasp') || 1;
    const actors = [e];
    if (tier >= 2) {
      const extra = tier >= 3 ? 5 : 2;
      const near = this.enemies.filter(o => o !== e && !o.grabbed && o.grabbable() && !o.boss && Math.abs(o.pos.x - e.pos.x) < 3).slice(0, extra);
      actors.push(...near);
    }
    const offsets = actors.map(a => V(a.pos.x - e.pos.x, 0, a.pos.z - e.pos.z).multiplyScalar(0.6));
    for (const a of actors) { a.grabbed = true; a.weakToss = false; a.spent = false; a.slamArm = false; a.airborne = false; a.attackT = -1; a.down = 0; a.vel.set(0, 0, 0); a.fall = 0; }
    const tendrils = actors.map(() => [new Ribbon(22, 0.07), new Ribbon(22, 0.04), new Ribbon(22, 0.03)]).flat();
    this.grab = { actors, offsets, tendrils, t: 0 };
    this.spawnRocks(e.center);
    for (const a of actors) graspStartFx(a.center.clone().setZ(a.pos.z + 0.8), a.pos);
    SFX.grab();
    R.spellLight.intensity = 30;
    this.game.ui.tutorialDone('grasp');
    return true;
  }

  updateGrab(dt) {
    const g = this.grab;
    if (!g) return;
    g.t += dt;
    const target = this.pointer.world.clone();
    target.y = Math.max(target.y, 0.6);
    for (let i = 0; i < g.actors.length; i++) {
      const a = g.actors[i];
      if (!a.grabbed) continue;
      const tp = target.clone().add(g.offsets[i]); tp.y -= 1.0 * a.scale;
      const k = a.weight === 'heavy' ? 7 : 12;
      a.vel.set((tp.x - a.pos.x) * k, (tp.y - a.pos.y) * k, (g.offsets[i].z * 0 + (a.pos.z * 0.9) - a.pos.z) * k);
      a.pos.addScaledVector(a.vel, dt);
      a.pos.x = clamp(a.pos.x, -ARENA, ARENA);
      // lift them high enough and the next hit of the floor is a slam
      if (a.pos.y > 1.3) a.slamArm = true;
      if (a.pos.y <= 0.2 && a.slamArm && a.vel.y < -7) { a.slamArm = false; this.gripSlam(a, -a.vel.y); }
      a.pos.y = Math.max(0.2, a.pos.y);
      a.spin += (-a.vel.x * 0.02 - a.spin) * dt * 4;
      if (Math.random() < 0.08) blood(a.center, 1, V(0, -1, 0), 1, 0.3);
    }
    if (this.grab !== g) return; // a slam may have torn the last body free
    // tendrils from the host's hand to each held body
    const hand = this.host.dead ? this.pointer.world.clone() : this.host.body.handPos ? this.host.body.handPos() : this.host.center;
    for (const a of g.actors) if (a.grabbed) { graspFx(a.center.clone().setZ(a.pos.z + 0.8), hand.clone().setZ(1)); graspHoldFx(a.center.clone().setZ(a.pos.z + 0.9)); }
    let ti = 0;
    for (const a of g.actors) {
      const end = a.center;
      for (let k = 0; k < 3; k++) {
        const rb = g.tendrils[ti++];
        if (!rb) continue;
        const pts = [];
        for (let i = 0; i < rb.n; i++) {
          const u = i / (rb.n - 1);
          const p = hand.clone().lerp(end, u);
          const amp = Math.sin(u * Math.PI) * (0.35 + k * 0.25);
          p.y += Math.sin(u * 9 + this.t * (6 + k * 3) + k * 2) * amp;
          p.x += Math.cos(u * 7 + this.t * (5 + k) + k) * amp * 0.4;
          p.z = 1.0;
          pts.push(p);
        }
        // a few coils around the victim
        rb.set(pts, (u) => 0.4 + Math.sin(u * Math.PI) * 0.8);
        rb.mesh.material.opacity = 0.6 + Math.sin(this.t * 12 + k) * 0.25;
      }
    }
    R.spellLight.position.copy(g.actors[0].center).add(V(0, 0, 3));
    R.spellLight.intensity = Math.max(R.spellLight.intensity, 14 + Math.sin(this.t * 14) * 4);
    // rival steals your grip
    const boss = this.bossActor;
    if (boss && !boss.dead && boss.boss.id === 'rivalParasite') {
      boss.boss.stealT = (boss.boss.stealT ?? 4) - dt;
      if (boss.boss.stealT <= 0) {
        boss.boss.stealT = 4;
        if (Math.random() < 0.45) {
          const victim = g.actors[0];
          this.releaseGrab(true);
          floatText(boss.center.add(V(0, 2, 0)), 'IT TAKES YOUR GRIP', 'red big');
          this.rivalHurl(boss, victim);
        }
      }
    }
  }

  // Slamming a held body into the floor, again and again.
  gripSlam(a, speed) {
    if (a.prop === 'keg') { this.kegBlast(a); return; }
    const g = this.grab;
    const k = clamp(speed / 30, 0.4, 1.6);
    const tierHurl = this.spellTier('hurl') || 1;
    const n = (g.slams = (g.slams || 0) + 1);
    const dmg = (10 + 18 * k) * (1 + Math.min(4, n - 1) * 0.12) * (tierHurl >= 2 ? 1.3 : 1) * this.spellMul();
    const at = V(a.pos.x, 0.1, a.pos.z);
    const dir = V((Math.random() - 0.5) * 0.6, 1, 0);
    if (a.dead) {
      // corpses come apart under the abuse
      const l = a.body.nextLimb();
      if (l) a.body.sever(l, V((Math.random() - 0.5) * 8, 7, 1), 16);
      else { a.body.explode(V(0, 1, 0), 8); a.corpse = false; this.dropFromGrip(a); }
      SFX.splatter(0.8);
    } else {
      this.damage(a, dmg, { cause: 'impact', dir, source: 'spell' });
      if (!a.dead && k > 0.9 && Math.random() < 0.35 * TUNE.gore) { const l = a.body.nextLimb(); if (l && l !== 'head') a.body.sever(l, V((Math.random() - 0.5) * 9, 6, 1), 14); }
      if (a.dead) floatText(a.center.add(V(0, 1.2, 0)), n > 2 ? `PULPED ×${n}` : 'SLAMMED', 'green big');
    }
    // what's under them gets crushed too
    for (const o of this.enemies) if (o !== a && !o.dead && !o.grabbed && !o.boss && Math.abs(o.pos.x - a.pos.x) < 1.4 && Math.abs(o.pos.z - a.pos.z) < 1.6) {
      this.damage(o, dmg * 0.5, { cause: 'impact', dir: V(Math.sign(o.pos.x - a.pos.x), 0.6, 0), source: 'spell' });
      if (!o.dead && o.light) { o.down = 0.8; o.fall = 1; o.attackT = -1; }
    }
    blood(at.clone().add(V(0, 0.3, 0)), 26 + 14 * k, V(0, 1, 0), 6 + 4 * k, 1.5);
    decal(a.pos.x, a.pos.z, 0.8 + 0.5 * k);
    ring(at, 0x9dffb0, 1.6 + k * 1.4, 0.3);
    hitFx(at.clone().add(V(0, 0.4, 0.6)), V(1, 0, 0), 3 + (k > 0.5 ? 1 : 0), false); dustFx(at, 5 + Math.round(3 * k), 1.6 + k);
    addShake(0.25 + 0.3 * k);
    this.hitstop = Math.max(this.hitstop || 0, 0.04 + 0.03 * k);
    SFX.slam(); SFX.crunch(0.6 + 0.4 * k);
    a.vel.y = 4; a.pos.y = 0.35; // a little bounce
    this.game.ui.tutorialDone('slam');
  }

  dropFromGrip(a) {
    const g = this.grab;
    if (!g) return;
    const i = g.actors.indexOf(a);
    if (i >= 0) { g.actors.splice(i, 1); g.offsets.splice(i, 1); }
    a.grabbed = false;
    if (a.pos.y > 0.05 && !a.gone) { a.airborne = true; a.vel.set(0, 0, 0); } // let go mid-air: it falls, never hangs there
    if (!g.actors.length) { for (const t of g.tendrils) t.dispose(); this.grab = null; this.startCd('grasp'); this.dropRocks(V()); this.pointer.mode = 'none'; }
  }

  releaseGrab(drop = false) {
    const g = this.grab;
    if (!g) return;
    const v = drop ? V(0, 0, 0) : this.pointerVelocity();
    // without Hurl the worm can only let go: the body tumbles out with a weak toss that knocks no one down
    const weak = !drop && !this.has('hurl');
    if (weak) v.multiplyScalar(0.25);
    const speed = v.length();
    const maxS = 48;
    if (speed > maxS) v.multiplyScalar(maxS / speed);
    for (const a of g.actors) {
      if (!a.grabbed) continue;
      a.grabbed = false;
      this.launch(a, v.clone().add(V((Math.random() - 0.5) * 2, 0, 0)));
      if (!weak && !drop) hurlReleaseFx(a.center.clone().setZ(a.pos.z + 0.9), v);
      a.thrownT = this.t; a.weakToss = weak; a.heavyScored = false;
    }
    for (const t of g.tendrils) t.dispose();
    this.grab = null;
    if (drop || g.t > 0.22 || speed > 8) this.startCd('grasp'); // a bare tap costs nothing
    this.dropRocks(v);
    if (!drop && speed > 10 && this.has('hurl')) { SFX.hurl(); this.game.ui.tutorialDone('hurl'); }
  }

  pointerVelocity() {
    const h = this.pointer.hist;
    if (h.length < 2) return V();
    const now = performance.now();
    let i = h.length - 1;
    while (i > 0 && now - h[i - 1].t < 90) i--;
    const a = h[i === h.length - 1 ? Math.max(0, i - 1) : i], b = h[h.length - 1];
    const dt = Math.max(0.016, (b.t - a.t) / 1000);
    return V((b.w.x - a.w.x) / dt, (b.w.y - a.w.y) / dt, 0).multiplyScalar(0.9);
  }

  rendTear(e) {
    if (e?.prop) return;
    if (!this.has('rend') || !e || e.dead) return;
    if (!this.ready('rend', true)) return;
    this.startCd('rend');
    const tier = this.spellTier('rend') || 1;
    const b = e.body;
    const dir = V((Math.random() - 0.5) * 2, 1, 0);
    if (tier >= 3 || (!b.nextLimb() || ['legL', 'legR', 'armL', 'armR'].filter(n => b.attached[n]).length === 0)) {
      b.splitTorso(V(this.pointerVelocity().x * 0.1, 7, 0));
      this.stats.rends++; this.run.stats.rends++;
      this.damage(e, 9999, { cause: 'rend', dir, source: 'spell' });
      this.kill(e, 'rend', dir, 99);
    } else {
      const limb = ['armL', 'armR', 'legL', 'legR'].find(n => b.attached[n]);
      b.sever(limb, V((Math.random() - 0.5) * 12, 8, 2), 18);
      // each tear takes a big bite: a light body comes apart in two or three shakes
      const bite = Math.max(18, e.hpMax * 0.45) * this.spellMul();
      this.stats.rends++; this.run.stats.rends++;
      floatText(e.center.add(V(0, 1.2, 0)), 'REND', 'green');
      if (e.hp - bite <= 0) { b.splitTorso(V(0, 7, 0)); this.damage(e, 9999, { cause: 'rend', dir, source: 'spell' }); if (!e.dead) this.kill(e, 'rend', dir, 99); }
      else this.damage(e, bite, { cause: 'rend', dir, source: 'spell' });
    }
    SFX.rip();
    addShake(0.3);
    this.hitstop = 0.05;
    rendFx(e.center.clone().setZ(e.pos.z + 0.9));
    blood(e.center, 30, dir, 9, 1.4);
    if (tier >= 2) for (const o of this.enemies) if (o !== e && !o.dead && !o.grabbed && o.center.distanceTo(e.center) < 2.5) this.damage(o, 15 * this.spellMul(), { cause: 'rend', dir: V(Math.sign(o.pos.x - e.pos.x), 0.5, 0), source: 'spell' });
    this.game.ui.tutorialDone('rend');
  }

  // floating rubble around a held body (from the reference look)
  spawnRocks(c) {
    const geo = new THREE.DodecahedronGeometry(0.18, 0);
    const mat = toon(0x4a504c, { rimStr: 0.9 });
    for (let i = 0; i < 7; i++) {
      let m;
      if (LOOK25) { m = new THREE.Group(); const r = propMesh('rock' + (i % 4)); r.scale.setScalar(0.32); r.position.y = -0.12; m.add(r); }
      else m = inked(geo, mat, true, 0.02);
      m.scale.setScalar(0.6 + Math.random() * 1.2);
      m.position.copy(c).add(V((Math.random() - 0.5) * 2, -1 + Math.random(), (Math.random() - 0.5) * 1.5));
      R.fx.add(m);
      this.rocks.push({ m, a: Math.random() * 6, r: 0.9 + Math.random() * 1.2, h: (Math.random() - 0.5) * 2, vel: null });
    }
  }
  dropRocks(v) {
    for (const r of this.rocks) if (!r.vel) r.vel = v.clone().multiplyScalar(0.3).add(V((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 2));
  }
  updateRocks(dt) {
    const c = this.grab ? this.grab.actors[0].center : null;
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      if (!r.vel && c) {
        r.a += dt * 1.6;
        const tgt = V(c.x + Math.cos(r.a) * r.r, c.y + r.h + Math.sin(r.a * 2) * 0.2, c.z + Math.sin(r.a) * r.r * 0.6);
        r.m.position.lerp(tgt, Math.min(1, dt * 4));
        r.m.rotation.x += dt * 2; r.m.rotation.y += dt * 1.5;
      } else {
        if (!r.vel) r.vel = V(0, 0, 0);
        r.vel.y -= 20 * dt;
        r.m.position.addScaledVector(r.vel, dt);
        if (r.m.position.y < 0.1) { r.m.position.y = 0.1; r.vel.multiplyScalar(0.3); r.vel.y = Math.abs(r.vel.y); r.rest = (r.rest || 0) + dt; }
        if ((r.rest || 0) > 0.6) { r.m.parent?.remove(r.m); this.rocks.splice(i, 1); }
      }
    }
  }

  // ---------- cooldowns ----------
  ready(id, quiet = false) {
    if (this.game.devNoCd || !(this.cds[id] > 0)) return true;
    if (!quiet && performance.now() - (this._fizzleT || 0) > 450) {
      this._fizzleT = performance.now();
      this.game.ui.onCooldown(id, this.cds[id]);
      SFX.fizzle();
    }
    return false;
  }
  cdMul(id) {
    const m = this.mods;
    const own = id === 'grasp' ? m.graspCost : id === 'rend' ? m.rendCost : id === 'puppet' ? m.puppetCost : 1;
    return (TUNE.cooldowns ?? 1) * (this.eff.cdMul || 1) * (own || 1);
  }
  startCd(id, sec = SPELLS[id].cd) {
    if (this.game.devNoCd) return;
    const t = sec * this.cdMul(id);
    this.cds[id] = t; this.cdMax[id] = Math.max(t, 0.01);
  }
  holdMax() { return SPELLS.grasp.hold + ((this.spellTier('grasp') || 1) - 1) * 1.5 + (hasRelic(this.run, 'hookChain') ? 3 : 0); }
  cdFrac(id) { return this.cds[id] > 0 ? this.cds[id] / this.cdMax[id] : 0; }

  castFlourish(at) {
    this.hostCast = 0.6;
    this.castAt = at.clone();
    R.spellLight.position.copy(at).add(V(0, 1, 3));
    R.spellLight.intensity = 40;
    castSigilFx(at.clone().add(V(0, 0, 0.6)), 0x9dffb0, 1.4); // the worm's turning sigil wherever a gift takes hold
  }

  // ---------- Ground ----------
  castGround(targets) {
    if (!this.has('ground')) return;
    targets = targets.filter(t => !t.dead || t.corpse).slice(0, 3);
    if (!targets.length) return;
    // a body still pinned by your last Ground can be stomped again for free
    const pinned = targets.filter(t => t.pinT > 0 && !t.dead);
    if (pinned.length) { for (const e of pinned) this.stomp(e); return; }
    if (!this.ready('ground')) return;
    this.startCd('ground');
    const tier = this.spellTier('ground') || 1;
    for (const e of targets) {
      this.castFlourish(e.center);
      const wasAir = e.airborne || e.pos.y > 0.5;
      if (e.boss) {
        if (e.boss.id === 'rivalParasite' && e.bossBusy) {
          e.bossBusy = false; e.boss.castT = 0; e.stun = 3; e.boss.vulnerable = 3;
          this.damage(e, 120 * this.spellMul(), { cause: 'impact', dir: V(0, -1, 0), source: 'spell' });
          floatText(e.center.add(V(0, 2.5, 0)), 'INTERRUPTED', 'green big');
        } else {
          this.damage(e, 30 * this.spellMul(), { cause: 'impact', dir: V(0, -1, 0), source: 'spell' });
          e.stun = Math.max(e.stun, 0.6);
        }
      } else if (wasAir) {
        e.airborne = true;
        e.vel.set(e.vel.x * 0.3, -45, 0);
      } else {
        this.damage(e, 18 * this.spellMul(), { cause: 'impact', dir: V(0, -1, 0), source: 'spell' });
        if (!e.dead) { e.pinT = 2.6; e.stomps = 0; e.stun = e.weight === 'heavy' ? 2.6 : 1.8; e.down = e.light ? 2.6 : 0; if (e.down) e.fall = 1; e.attackT = -1; floatText(e.center.add(V(0, 1.2, 0)), 'PINNED: STOMP AGAIN', 'green'); }
      }
      ring(V(e.pos.x, 0.1, e.pos.z), 0x9dffb0, 3.5, 0.45);
      dustFx(e.pos, 7, 2); groundFx(e.pos);
      decal(e.pos.x, e.pos.z, 1.2);
      blood(V(e.pos.x, 0.2, e.pos.z), 14, V(0, 1, 0), 5, 1.4);
      if (tier >= 2) {
        spikes(V(e.pos.x, 0, e.pos.z), tier >= 3 ? 9 : 6, 2.2, tier >= 3 ? 6 : 1.1);
        for (const o of this.enemies) if (o !== e && !o.dead && !o.grabbed && Math.abs(o.pos.x - e.pos.x) < 2.4) this.damage(o, 25 * this.spellMul(), { cause: 'spikes', dir: V(0, 1, 0), source: 'spell' });
        if (tier >= 3) this.spikeField = 6;
      }
    }
    addShake(0.5);
    SFX.slam();
    this.hitstop = 0.06;
    this.game.ui.tutorialDone('ground');
  }

  // Stomp a pinned body again (free while the pin holds); each stomp hits harder.
  stomp(e) {
    const n = (e.stomps = (e.stomps || 0) + 1);
    const tier = this.spellTier('ground') || 1;
    const dmg = (12 + n * 4) * (tier >= 2 ? 1.25 : 1) * this.spellMul();
    this.castFlourish(e.center);
    this.damage(e, dmg, { cause: 'impact', dir: V(0, -1, 0), source: 'spell' });
    if (!e.dead) {
      e.down = Math.max(e.down, e.light ? Math.min(e.pinT, 1.2) : 0); e.stun = Math.max(e.stun, Math.min(e.pinT, 1.2)); e.attackT = -1;
      if (n >= 3 && Math.random() < 0.5 * TUNE.gore) { const l = e.body.nextLimb(); if (l) e.body.sever(l, V((Math.random() - 0.5) * 8, 6, 1), 14); }
    } else floatText(e.center.add(V(0, 1.2, 0)), `STOMPED ×${n}`, 'green big');
    ring(V(e.pos.x, 0.1, e.pos.z), 0x9dffb0, 2 + n * 0.3, 0.35);
    stompFx(e.pos, n);
    dustFx(e.pos, 3 + n, 1.4 + n * 0.15);
    decal(e.pos.x, e.pos.z, 0.9 + n * 0.15);
    blood(V(e.pos.x, 0.3, e.pos.z), 16 + n * 4, V(0, 1, 0), 5, 1.4);
    if (tier >= 2) spikes(V(e.pos.x, 0, e.pos.z), 3, 1.4, 0.8);
    addShake(0.3 + n * 0.05);
    this.hitstop = Math.max(this.hitstop || 0, 0.05);
    SFX.slam(); SFX.crunch(0.7);
  }

  // ---------- Vortex ----------
  castVortex(at) {
    if (!this.has('vortex')) return;
    if (!this.ready('vortex')) return;
    this.startCd('vortex');
    const tier = this.spellTier('vortex') || 1;
    const pos = V(clamp(at.x, -ARENA + 2, ARENA - 2), clamp(at.y, 1.2, 6), 0);
    const radius = tier >= 2 ? 5 : 3.6, dur = tier >= 2 ? 4.4 : 3;
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x020403, transparent: true, opacity: 0.85, depthWrite: false }));
    g.add(disc);
    const ringsArr = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1 + i * 0.35, 0.03 + i * 0.01, 4, 48, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9dffb0 : 0x3a8a4a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.add(r); ringsArr.push(r);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x6aff8a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(halo);
    g.position.copy(pos); g.position.z = 0.8;
    const v = { pos, radius, dur, baseDur: dur, t: 0, tier, g, rings: ringsArr, halo, shredT: 0, stir: 0, spinDir: 1 };
    this.vortexes.push(v);
    R.fx.add(g);
    this.castFlourish(pos);
    swirlFx(V(pos.x, pos.y, 1.2), radius, dur); vortexOpenFx(pos, radius);
    SFX.vortex(dur);
    addShake(0.4);
    this.game.ui.tutorialDone('vortex');
  }

  updateVortexes(dt) {
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i];
      v.t += dt;
      const grow = Math.min(1, v.t / 0.3) * (v.t > v.dur - 0.3 ? Math.max(0, (v.dur - v.t) / 0.3) : 1);
      v.g.scale.setScalar(v.radius * 0.55 * grow);
      v.stir = Math.max(0, v.stir - dt * 0.7);
      if (this.pointer.mode === 'stir' && this.pointer.stirV === v) { v.pos.x = clamp(v.pos.x + (this.pointer.world.x - v.pos.x) * dt * 1.2, -ARENA + 2, ARENA - 2); v.pos.y = clamp(v.pos.y + (this.pointer.world.y - v.pos.y) * dt * 1.2, 1.2, 6); }
      v.g.position.x = v.pos.x; v.g.position.y = v.pos.y;
      const fury = 1 + v.stir;
      v.rings.forEach((r, k) => { r.rotation.z += dt * (6 + k * 3) * (k % 2 ? -1 : 1) * fury * v.spinDir; });
      v.halo.scale.setScalar(4 * grow);
      if (grow > 0.5) vortexTickFx(v.pos, v.radius * 0.8, fury);
      R.spellLight.position.copy(v.pos).add(V(0, 0, 3));
      R.spellLight.intensity = Math.max(R.spellLight.intensity, 30 * grow);
      const dmgK = (this.mods.vortexDmg || 1) * this.spellMul() * fury;
      v.shredT -= dt;
      for (const e of this.enemies) {
        if (e.grabbed || e === this.host || e.champion) continue; // the rescuer in the opening story is never caught in his own spell
        if (e.dead && !e.corpse) continue;
        const c = e.center;
        const d = c.distanceTo(v.pos);
        if (d > v.radius * 1.6) continue;
        if (e.weight === 'colossal') {
          if (d < v.radius * 1.2) { this.damage(e, 4 * dmgK * dt, { cause: 'vortex', dir: V(0, 1, 0), source: 'spell' }); e.vel.x *= 0.9; }
          continue;
        }
        // drag in and spin around
        if (!e.airborne) this.launch(e, V(0, 3, 0));
        const toC = v.pos.clone().sub(c);
        const tang = V(-toC.y, toC.x, 0).normalize().multiplyScalar(v.spinDir);
        const pull = (e.weight === 'heavy' ? 10 : 20) * grow * (1 + v.stir * 0.5);
        e.vel.lerp(toC.normalize().multiplyScalar(pull * 0.6).add(tang.multiplyScalar(pull)), Math.min(1, dt * 5));
        e.vel.y += 26 * dt; // cancel gravity
        e.spin += dt * 12;
        // a control spell: it holds them helpless and grinds a little; the real harm is what you do to them meanwhile
        e.whirlT = this.t;
        if (!e.dead && !e.vortexed && this.contract?.cause === 'vortex') { e.vortexed = true; this.contractKill(e, 'vortex', true); }
        if (!e.dead) { this.damage(e, (e.weight === 'heavy' ? 4 : 6) * dmgK * dt, { cause: 'vortex', dir: tang, source: 'spell' }); e.stun = Math.max(e.stun || 0, 0.6); e.attackT = -1; }
        // only the dead are shredded near the core
        if (e.dead && d < v.radius * 0.55 && v.shredT <= 0) {
          const l = e.body.nextLimb();
          if (l) { e.body.sever(l, tang.clone().multiplyScalar(14).add(V(0, 4, 0)), 22); SFX.rip(); }
          else if (e.corpse) { e.body.explode(tang, 10); e.corpse = false; }
          blood(c, 25, tang, 12, 1.5);
          if (Math.random() < 0.4) guts(c, tang, 10);
        }
      }
      if (v.shredT <= 0) v.shredT = 0.28 / fury;
      // blood spirals out of the vortex
      if (Math.random() < 0.5) blood(v.pos.clone().add(V((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0)), 3, V((Math.random() - 0.5) * 2, 1, 0), 9, 1.5);
      if (v.t >= v.dur) {
        if (v.tier >= 3) {
          ring(v.pos, 0x9dffb0, v.radius * 2.5, 0.6, false);
          for (const e of this.enemies) if (!e.dead && e !== this.host && !e.champion && e.center.distanceTo(v.pos) < v.radius * 1.8) {
            if (e.weight !== 'colossal') { this.launch(e, e.center.sub(v.pos).normalize().multiplyScalar(26)); }
            this.damage(e, 20 * dmgK, { cause: 'vortex', dir: V(0, 1, 0), source: 'spell' });
            e.stun = Math.max(e.stun || 0, 2.5);
          }
          blood(v.pos, 120, null, 14, 2.5);
          organs(v.pos, 6, null, 12);
          addShake(1);
          SFX.splatter(1);
        } else {
          // let go: dizzy foes drop out of it and stay stunned a while
          for (const e of this.enemies) if (e.airborne && e.center.distanceTo(v.pos) < v.radius * 1.6) { e.vel.add(e.center.sub(v.pos).normalize().multiplyScalar(10)); if (!e.dead) e.stun = Math.max(e.stun || 0, v.tier >= 2 ? 2 : 1.4); }
        }
        v.g.parent?.remove(v.g);
        this.vortexes.splice(i, 1);
      }
    }
  }

  // ---------- Sever ----------
  // Leech: an upward swipe hooks a blood line into every enemy on the line. Each line drinks for several seconds and
  // the host regenerates from it. A line breaks when its foe dies or gets too far away.
  castLeech(targets) {
    if (!this.has('leech')) return;
    const live = targets.filter(e => !e.dead && !e.prop && !(e.ally > 0));
    if (!live.length || !this.ready('leech')) return;
    this.startCd('leech');
    const tier = this.spellTier('leech') || 1, h = this.host;
    const dur = tier >= 2 ? 9 : 7;
    for (const e of live.slice(0, tier >= 2 ? 5 : 3)) {
      const old = this.tethers.find(t => t.e === e);
      if (old) { old.t = dur; continue; }
      e.body.setFlash(0.8, 0xff3030);
      leechMarkFx(e.center.clone().setZ(e.pos.z + 0.9));
      blood(e.center, 10, V(Math.sign(h.pos.x - e.pos.x), 1, 0), 5, 0.7);
      this.tethers.push({ e, t: dur, dur, acc: 0, tick: 0, healAcc: 0, rb: new Ribbon(20, 0.15, 0x8a0c14, false), core: new Ribbon(20, 0.05, 0xff3a3a, true), ph: Math.random() * 6 });
    }
    floatText(h.center.add(V(0, 1.6, 0)), 'BLOOD LINE', 'red');
    SFX.squelch(1.1); addShake(0.12);
    this.castFlourish(live[0].center);
    this.game.ui.tutorialDone('leech');
  }
  updateTethers(dt) {
    const h = this.host, tier = this.spellTier('leech') || 1;
    let healed = 0;
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const L = this.tethers[i], e = L.e;
      L.t -= dt;
      const broken = e.dead || e.gone || h.dead || this.result || Math.abs(e.pos.x - h.pos.x) > 16;
      if (broken || L.t <= 0) {
        if (e.dead && tier >= 3 && !L.paid) { L.paid = true; this.stats.le += 5; floatText(e.center.add(V(0, 1.4, 0)), '+5', 'green'); }
        for (const D of L.drops || []) D.sp.t = D.sp.life;
        L.rb.dispose(); L.core.dispose(); this.tethers.splice(i, 1); continue;
      }
      // drain: a share of the foe's health per second, felt in half-second gulps
      const dps = (3 + e.hpMax * (e.boss ? 0.006 : 0.035)) * this.spellMul();
      L.acc += dps * dt; L.tick += dt;
      if (L.tick >= 0.5) {
        L.tick = 0;
        const d = Math.min(e.hp, L.acc); L.acc = 0;
        this.damage(e, d, { cause: 'leech', dir: V(0, 1, 0), source: 'spell' });
        // the host regenerates a share of its own health per line, so the heal is steady whatever it drinks from
        healed += h.hpMax * (tier >= 2 ? 0.014 : 0.01) * 0.5;
        blood(e.center, 3, V(Math.sign(h.pos.x - e.pos.x), 0.6, 0), 3, 0.4);
      }
      // the line: sags between them, with pulses of blood running toward the host
      const a = e.center, b = h.center, pts = [], fade = Math.min(1, L.t / 0.6, (L.dur - L.t) / 0.25);
      for (let k = 0; k < 20; k++) {
        const u = k / 19, p = a.clone().lerp(b, u);
        p.y += -Math.sin(u * Math.PI) * 0.5 + Math.sin(u * 9 + this.t * 5 + L.ph) * 0.06;
        p.z = 0.8; pts.push(p);
      }
      L.rb.set(pts, (u) => (0.55 + 0.6 * Math.max(0, Math.sin((u - this.t * 1.6) * Math.PI * 4)) ** 4) * fade);
      L.rb.mesh.material.opacity = 0.9 * fade;
      L.core.set(pts.map(p => p.clone().setZ(0.82)), (u) => (0.4 + 1.4 * Math.max(0, Math.sin((u - this.t * 1.6) * Math.PI * 4)) ** 6) * fade);
      // drops of blood carried down the line into the host
      L.drops = L.drops || [];
      if ((L.dropT = (L.dropT || 0) - dt) <= 0 && fade > 0.5) { L.dropT = 0.22 + Math.random() * 0.12; const d = leechDropFx(pts[0].clone().setZ(0.85)); if (d) L.drops.push({ u: 0, sp: d }); }
      for (let j = L.drops.length - 1; j >= 0; j--) {
        const D = L.drops[j]; D.u += dt * 1.1;
        if (D.u >= 1) { D.sp.t = D.sp.life; leechSipFx(b.clone().setZ(0.9)); if (Math.random() < 0.3) leechDrinkFx(b.clone().setZ(0.95)); L.drops.splice(j, 1); continue; }
        const f = D.u * 19, k0 = Math.floor(f), q = pts[k0].clone().lerp(pts[Math.min(19, k0 + 1)], f - k0);
        D.sp.obj.position.set(q.x, q.y, 0.86);
      }
      L.core.mesh.material.opacity = 0.8 * fade;
    }
    if (healed > 0 && !h.dead) {
      h.hp = Math.min(h.hpMax, h.hp + healed);
      this.leechShown = (this.leechShown || 0) + healed;
      if (this.t - (this.leechShownT || 0) > 1) {
        floatText(h.center.add(V(0, 1.6, 0)), '+' + Math.round(this.leechShown), 'green');
        this.leechShown = 0; this.leechShownT = this.t;
      }
    }
  }

  // Smite: a zigzag calls green fire down from the Eye
  castSmite(at) {
    if (!this.has('smite') || !this.ready('smite')) return;
    this.startCd('smite');
    const tier = this.spellTier('smite') || 1;
    const R = tier >= 2 ? 3.8 : 2.8;
    // a jagged bolt from the sky to the ground, redrawn each flicker
    const bolt = (x, w, color, dur) => {
      let p = V(x + (Math.random() - 0.5) * 3, 18, 0);
      for (let k = 1; k <= 9; k++) {
        const q = k === 9 ? V(x, 0.1, 0) : V(x + (Math.random() - 0.5) * (2.4 - k * 0.2), 18 - k * 2, 0);
        line(p, q, color, w, dur); p = q;
        if (Math.random() < 0.35 && k < 8) { const f = q.clone().add(V((Math.random() - 0.5) * 4, -1.5 - Math.random() * 2, 0)); line(q, f, color, w * 0.45, dur * 0.8); }
      }
    };
    const strike = (x) => {
      if (this.result && !this.result.win) return;
      // 1. the warning: the Eye looks down, a column of light narrows on the spot
      ring(V(x, 0.1, 0), 0x9dffb0, R * 0.6, 0.38); smiteMarkFx(x, R);
      line(V(x, 18, 0), V(x, 0.1, 0), 0x9dffb0, 0.06, 0.38);
      R_.spellLight.position.set(x, 8, 3); R_.spellLight.intensity = 25;
      SFX.vortex?.(0.4);
      setTimeout(() => {
        if (this.result && !this.result.win) return;
        // 2. the strike
        const top = V(x, 18, 0), foot = V(x, 0.1, 0);
        line(top, foot, 0xffffff, 0.5, 0.25); line(top, foot, 0x9dffb0, 1.5, 0.45); line(top, foot, 0x2f8a46, 3, 0.3);
        boltFx(x, 0); smiteStrikeFx(x, R);
        for (let f = 0; f < 4; f++) setTimeout(() => { bolt(x, 0.16, f % 2 ? 0xe8ffe8 : 0x9dffb0, 0.12); R_.spellLight.intensity = 90 - f * 15; }, f * 70);
        ring(foot, 0xe8ffe8, R * 2.2, 0.55); ring(foot, 0x9dffb0, R * 1.4, 0.4); ring(V(x, 1.4, 0), 0x9dffb0, R * 1.2, 0.35, false);
        decal(x, 0, 2.2); decal(x - 1, 0.4, 1.2); decal(x + 1, -0.3, 1.2);
        R_.spellLight.position.set(x, 4, 3); R_.spellLight.intensity = 110;
        addShake(1.1); this.hitstop = Math.max(this.hitstop || 0, 0.13);
        R_.punchTarget = 0.12; setTimeout(() => { if (!this.result) R_.punchTarget = 0; }, 260);
        SFX.thud(1.4); SFX.bell(0.6); SFX.splatter(0.8);
        blood(V(x, 0.4, 0), 16, V(0, 1, 0), 12, 2.2);
        for (const o of this.enemies) {
          if (o.dead || o.grabbed || o.ally > 0 || Math.abs(o.pos.x - x) > R * (o.boss ? 1.4 : 1)) continue;
          const side = Math.sign(o.pos.x - x) || 1, near = 1 - Math.min(1, Math.abs(o.pos.x - x) / R);
          this.damage(o, (o.boss ? 40 : 55 + 30 * near) * this.spellMul(), { cause: 'smite', dir: V(side * 0.4, 1, 0), source: 'spell' });
          if (o.dead || o.boss) { if (!o.dead) { o.stun = Math.max(o.stun || 0, 0.8); o.body.setFlash(1, 0x9dffb0); } continue; }
          // the survivors are thrown into the air, burning, and lose a piece of themselves
          o.body.setFlash(1, 0x9dffb0);
          o.stun = Math.max(o.stun || 0, tier >= 2 ? 2.8 : 1.8);
          if (o.weight !== 'colossal') this.launch(o, V(side * (5 + 6 * near), (o.weight === 'heavy' ? 9 : 15) + 6 * near, 0));
          o.spin = (o.spin || 0) + side * 6;
          if (o.weight !== 'heavy' || Math.random() < 0.5) { const l = o.body.nextLimb(); if (l && l !== 'torso') { o.body.sever(l, V(side * 4 + (Math.random() - 0.5) * 6, 14 + Math.random() * 6, (Math.random() - 0.5) * 3), 24); SFX.rip?.(); } }
          blood(o.center, 30, V(side, 1.4, 0), 10, 1.6);
        }
        for (const p of this.props || []) if (p.prop === 'keg' && Math.abs(p.pos.x - x) < R) this.kegBlast(p);
        // 3. green fire licks the ground for a moment
        timed(null, 0.9, (ev) => {
          if (Math.random() < 0.7) { const fx = x + (Math.random() - 0.5) * R * 1.8, h = (1 - ev.t / 0.9) * (1 + Math.random() * 2); line(V(fx, 0.1, 0.4), V(fx + (Math.random() - 0.5) * 0.4, 0.1 + h, 0.4), Math.random() < 0.5 ? 0x9dffb0 : 0x4adf6a, 0.12, 0.18); }
        });
      }, 380);
    };
    const x0 = clamp(at.x, -ARENA, ARENA);
    strike(x0);
    if (tier >= 3) { setTimeout(() => strike(clamp(x0 - 4, -ARENA, ARENA)), 300); setTimeout(() => strike(clamp(x0 + 4, -ARENA, ARENA)), 600); }
    this.castFlourish(V(x0, 2, 0));
    this.game.ui.tutorialDone('smite');
  }

  castSever(a, b, free = false) {
    if (!this.has('sever')) return;
    if (!free && !this.ready('sever')) return;
    if (!free) this.startCd('sever');
    const tier = this.spellTier('sever') || 1;
    // extend the line across the arena
    const dir = b.clone().sub(a).normalize();
    const A = a.clone().addScaledVector(dir, -30), B = a.clone().addScaledVector(dir, 30);
    line(A, B, 0xe8ffe8, 0.22, 0.4);
    line(A, B, 0x8e1b1b, 0.5, 0.6);
    severFx(a.clone().addScaledVector(dir, -8), a.clone().addScaledVector(dir, 8));
    SFX.sever();
    addShake(0.35);
    this.castFlourish(a.clone().lerp(b, 0.5));
    const hits = [];
    for (const e of this.enemies) {
      if (e.grabbed && false) continue;
      if (e === this.host || e.champion || (e.dead && !e.corpse)) continue;
      // line height at the actor's x
      if (Math.abs(dir.x) < 0.05) { if (Math.abs(e.pos.x - a.x) > 0.6 * e.scale) continue; }
      const yAt = Math.abs(dir.x) < 0.05 ? e.pos.y + 1.2 * e.scale : a.y + (e.pos.x - a.x) * dir.y / dir.x;
      const h = (yAt - e.pos.y) / e.scale;
      if (h < 0 || h > 2.2) continue;
      hits.push([e, h]);
    }
    for (const [e, h] of hits) this.severActor(e, h, dir);
    // chains
    for (const c of this.chains) {
      if (!c.alive) continue;
      const p1 = c.from.center, p2 = c.to.center;
      if (segIntersect(A, B, p1, p2)) { c.alive = false; floatText(p1.clone().lerp(p2, 0.5), 'CHAIN SEVERED', 'green big'); SFX.clink(); ring(p1.clone().lerp(p2, 0.5), 0x9dffb0, 3, 0.4, false); }
    }
    if (tier >= 2 && !free) setTimeout(() => { if (!this.result) this.castSever(a.clone().add(V(0, -0.5, 0)), b.clone().add(V(0, -0.5, 0)), true); }, 220);
    if (tier >= 3 && !free) this.burnLines.push({ A, B, dir, t: 1.4, hit: new Set() });
    this.hitstop = 0.08;
    this.game.ui.tutorialDone('sever');
  }

  // Sever, slowly: drag back and forth across one body and saw through it.
  sawMove(sx, sy, now) {
    const P = this.pointer;
    if (!this.has('sever') || !this.ready('sever', true)) return;
    const e = (P.sawE && !P.sawE.dead && this.pickActor(sx, sy, (o) => o === P.sawE)) || this.pickActor(sx, sy, (o) => !o.dead && !o.grabbed && o.weight !== 'colossal');
    if (!e) return;
    if (P.sawE !== e) { P.sawE = e; P.sawLastX = sx; P.sawDir = 0; P.sawN = 0; P.sawRevY = sy; return; }
    const dx = sx - P.sawLastX, dir = Math.sign(dx);
    if (Math.abs(dx) < 14 || !dir) return;
    P.sawLastX = sx;
    if (dir === P.sawDir) return;
    const first = P.sawDir === 0 || Math.abs(sy - P.sawRevY) > 45; // circles and spirals are not sawing
    P.sawRevY = sy;
    P.sawDir = dir;
    if (first) return;
    // one stroke of the saw
    P.sawN++; P.sawed = true;
    const h = clamp((P.world.y - e.pos.y) / e.scale, 0.3, 2.0);
    const dmg = (7 + P.sawN * 3) * (e.weight === 'heavy' ? 0.8 : 1) * this.spellMul();
    const cut = V(dir, 0, 0);
    this.castFlourish(P.world.clone());
    if (e.hp - dmg <= 0 || P.sawN >= (e.weight === 'heavy' ? 7 : 4)) {
      e.hp = Math.min(e.hp, 1);
      this.severActor(e, h, cut);
      if (!e.dead) this.kill(e, 'sever', cut, 80);
      floatText(P.world.clone().add(V(0, 0.8, 0)), 'SAWN IN HALF', 'green big');
      SFX.sever(); addShake(0.4); this.hitstop = 0.08;
      this.startCd('sever');
      P.sawE = null;
      this.game.ui.tutorialDone('sever');
    } else {
      this.damage(e, dmg, { cause: 'sever', dir: cut, source: 'spell' });
      e.stun = Math.max(e.stun, 0.35); e.attackT = -1;
      blood(P.world.clone(), 10 + P.sawN * 3, V(-dir, 0.4, 0), 6, 0.8);
      line(P.world.clone().add(V(-0.5, 0, 0)), P.world.clone().add(V(0.5, 0, 0)), 0x8e1b1b, 0.18, 0.25);
      SFX.saw(); addShake(0.12);
    }
  }

  severActor(e, h, dir) {
    const b = e.body;
    const push = V(dir.y * 3, 6, 0);
    if (e.dead) { // corpses get cut too
      if (h < 1) { b.sever('legL', push); b.sever('legR', push); } else b.splitTorso(push);
      return;
    }
    if (e.weight === 'colossal') { this.damage(e, 110 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); return; }
    const heavy = e.weight === 'heavy';
    const lethal = !heavy || e.hp < 90 * this.spellMul();
    if (h < 0.95) { // legs
      b.sever('legL', push.clone().add(V(-2, 0, 0))); b.sever('legR', push.clone().add(V(2, 0, 0)));
      if (lethal) this.kill(e, 'sever', push, 80); else { this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); e.down = 2; e.fall = 1; }
    } else if (h < 1.7) { // torso
      if (lethal) { b.splitTorso(push); this.kill(e, 'sever', push, 80); }
      else { b.sever(Math.random() < 0.5 ? 'armL' : 'armR', push); this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' }); }
    } else { // head
      if (lethal) { b.sever('head', push.clone().multiplyScalar(1.4)); this.kill(e, 'sever', push, 80); }
      else this.damage(e, 70 * this.spellMul(), { cause: 'sever', dir: push, source: 'spell' });
    }
    blood(e.center, 40, dir, 10, 1.6);
  }

  updateBurnLines(dt) {
    for (let i = this.burnLines.length - 1; i >= 0; i--) {
      const l = this.burnLines[i];
      l.t -= dt;
      if (Math.random() < 0.6) line(l.A, l.B, 0x9dffb0, 0.08, 0.12);
      for (const e of this.enemies) {
        if (e.dead || e.grabbed || l.hit.has(e.id)) continue;
        const yAt = Math.abs(l.dir.x) < 0.05 ? 0 : l.A.y + (e.pos.x - l.A.x) * l.dir.y / l.dir.x;
        const h = (yAt - e.pos.y) / e.scale;
        if (h > 0 && h < 2.2 && (Math.abs(l.dir.x) >= 0.05 || Math.abs(e.pos.x - l.A.x) < 0.6)) { l.hit.add(e.id); this.severActor(e, h, l.dir); }
      }
      if (l.t <= 0) this.burnLines.splice(i, 1);
    }
  }

  // ---------- Boil ----------
  castBoil(e) {
    if (!this.has('boil') || !e || e.dead || e.boil > 0) return;
    if (!this.ready('boil')) return;
    this.startCd('boil');
    if (e.boss) { this.damage(e, 70 * this.spellMul(), { cause: 'boil', dir: V(0, 1, 0), source: 'spell' }); SFX.boil(); return; }
    e.boil = 1.6;
    e.body.setFlash(0.6, 0xff4040);
    this.castFlourish(e.center);
    SFX.boil();
    this.game.ui.tutorialDone('boil');
  }
  boilBurst(e) {
    const tier = this.spellTier('boil') || 1;
    e.body.swell = 0;
    if (e.weight === 'heavy' && e.hp > 90 * this.spellMul()) {
      this.damage(e, 90 * this.spellMul(), { cause: 'boil', dir: V(0, 1, 0), source: 'spell' });
      blood(e.center, 60, V(0, 1, 0), 10, 2);
      return;
    }
    const c = e.center;
    this.kill(e, 'boil', V(0, 1, 0), 99);
    boilBurstFx(c.clone().setZ(e.pos.z + 0.8));
    blood(c, 120, V(0, 1, 0), 13, 2.4);
    addShake(0.6);
    if (tier >= 2) {
      const near = this.enemies.filter(o => !o.dead && o !== e && !o.boss && o.boil <= 0 && o.center.distanceTo(c) < 4).slice(0, 2);
      for (const o of near) { o.boil = 1.6; o.body.setFlash(0.6, 0xff4040); }
    }
    if (tier >= 3) for (const o of this.enemies) if (!o.dead && o !== e && o.center.distanceTo(c) < 3.5) this.damage(o, 45 * this.spellMul(), { cause: 'boil', dir: V(Math.sign(o.pos.x - c.x), 1, 0), source: 'spell' });
  }

  // ---------- Puppet ----------
  castPuppet(e) {
    if (!this.has('puppet') || !e || e.dead || e.boss || e.ally > 0) return;
    if (!this.ready('puppet')) return;
    this.startCd('puppet');
    const tier = this.spellTier('puppet') || 1;
    const targets = [e];
    if (tier >= 2) targets.push(...this.enemies.filter(o => o !== e && !o.dead && !o.boss && !(o.ally > 0) && Math.abs(o.pos.x - e.pos.x) < 4).slice(0, 2));
    for (const t of targets) {
      t.ally = 10 * (this.mods.puppetDur || 1);
      t.attackT = -1;
      t.body.setEyes('green');
      t.body.setFlash(0.8, 0x9dffb0);
      ring(t.center, 0x9dffb0, 2.5, 0.5, false); puppetFx(t.center.clone().setZ(t.pos.z + 0.9));
      floatText(t.center.add(V(0, 1, 0)), 'PUPPET', 'green');
      this.stats.puppets++; this.run.stats.puppets++;
    }
    this.castFlourish(e.center);
    SFX.puppet();
    this.game.ui.tutorialDone('puppet');
  }
  updateSteer(dt) {
    const P = this.pointer;
    this.steerTarget = null;
    if (!P.down || P.mode === 'grab' || P.mode === 'stir') return;
    if (!this.enemies.some(o => o.ally > 0 && !o.dead)) return;
    let best = 6;
    for (const o of this.enemies) {
      if (o.dead || o.ally > 0 || o.grabbed) continue;
      const d = Math.hypot(o.center.x - P.world.x, o.center.y - P.world.y);
      if (d < best) { best = d; this.steerTarget = o; }
    }
    const t = this.steerTarget;
    if (t) {
      this.steerFx = (this.steerFx || 0) - dt;
      if (this.steerFx <= 0) { this.steerFx = 0.3; ring(V(t.pos.x, 0.08, t.pos.z), 0x9dffb0, 1.8, 0.3); }
      if (t !== this._lastSteer) { floatText(t.center.add(V(0, 1.3, 0)), 'KILL HIM', 'green'); this._lastSteer = t; }
    }
  }

  unpuppet(e) {
    e.ally = 0;
    e.body.setEyes(null);
    if ((this.spellTier('puppet') || 1) >= 3 && !e.dead) {
      const c = e.center;
      this.kill(e, 'boil', V(0, 1, 0), 99);
      for (const o of this.enemies) if (!o.dead && o.center.distanceTo(c) < 3.5) this.damage(o, 40 * this.spellMul(), { cause: 'puppet', dir: V(Math.sign(o.pos.x - c.x), 1, 0), source: 'spell' });
      ring(c, 0x9dffb0, 4, 0.5, false);
    }
  }

  // ---------- Cocoon ----------
  castCocoon() {
    const rank = this.run.passives.cocoon || 0;
    if (!rank || this.cocoonUsed || this.host.dead) return;
    const cost = rank >= 2 ? 40 : 80;
    if (this.run.le < cost) { this.game.ui.toast('Not enough life essence for Cocoon'); return; }
    this.run.le -= cost;
    this.cocoonUsed = true;
    this.cocoon = 3;
    this.host.hp = Math.min(this.host.hpMax, this.host.hp + this.host.hpMax * 0.5);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.4, wireframe: true, blending: THREE.AdditiveBlending }));
    R.fx.add(m); this.cocoonMesh = m;
    floatText(this.host.center, `COCOON  -${cost} LE`, 'green big');
    SFX.puppet();
  }

  // ---------- Bosses ----------
  updateBoss(e, dt) {
    const B = e.boss;
    B.t += dt;
    if (B.vulnerable > 0) B.vulnerable -= dt;
    const h = this.host;
    if (!B.phase2 && e.hp < e.hpMax * 0.5) { B.phase2 = true; this.bossPhase2(e); }
    // casting windup
    if (e.bossBusy) {
      B.castT -= dt;
      e.mode = 'cast';
      bossAuraFx(e.center.clone().setZ(e.pos.z + 0.5), (e.scale || 1) * 0.7, B.id === 'rivalParasite' ? 0x2a0808 : 0x14080e);
      if (B.id === 'rivalParasite') { R.spellLight.position.copy(e.center); R.spellLight.color.setHex(0xff4040); R.spellLight.intensity = 30; }
      if (B.castT <= 0) { e.bossBusy = false; R.spellLight.color.setHex(0x7fbf8a); this.bossAbility(e); }
      return;
    }
    B.abilityT -= dt;
    B.summonT -= dt;
    if (B.abilityT <= 0) {
      e.bossBusy = true;
      B.castT = { bellAbbot: 1.1, motherHooks: 0.7, choirColossus: 1.3, rivalParasite: 1.1 }[B.id];
      B.abilityT = { bellAbbot: 8, motherHooks: 6.5, choirColossus: 9, rivalParasite: 6 }[B.id] * (B.phase2 ? 0.75 : 1);
      if (B.id === 'bellAbbot') floatText(e.center.add(V(0, 3, 0)), 'THE BELL RISES', 'grey');
      if (B.id === 'rivalParasite') floatText(e.center.add(V(0, 2.5, 0)), this.has('ground') ? 'IT GATHERS POWER: GROUND IT' : 'IT GATHERS POWER', 'red');
      return;
    }
    if (B.summonT <= 0) {
      B.summonT = 12;
      const t = { bellAbbot: 'grunt', motherHooks: 'ghoul', choirColossus: 'zealot', rivalParasite: 'grunt' }[B.id];
      for (let i = 0; i < 2; i++) this.spawnEnemy(t, Math.random() < 0.5 ? 1 : -1);
    }
    // Colossus seeks corpses when hurt
    if (B.id === 'choirColossus' && e.hp < e.hpMax * 0.92) {
      let best = null, bd = 9;
      for (const c of this.corpses) { if (!c.corpse || c.airborne || c.grabbed) continue; const d = Math.abs(c.pos.x - e.pos.x); if (d < bd) { bd = d; best = c; } }
      if (best) {
        e.facing = Math.sign(best.pos.x - e.pos.x) || e.facing;
        if (bd > 2.6) { e.pos.x += e.facing * e.speed * 1.3 * dt; e.mode = 'walk'; e.bossBusy = false; e.skipAI = true; return this.skip(e); }
        // feed
        e.eating = true;
        e.mode = 'cast';
        floatText(e.center.add(V(0, 3, 0)), 'IT FEEDS', 'red big');
        SFX.chomp();
        setTimeout(() => {
          e.eating = false;
          if (e.dead || !best.corpse) return;
          best.body.explode(V(-e.facing, 1, 0), 6); best.corpse = false; best.remove();
          const heal = 80 * TUNE.difficulty;
          e.hp = Math.min(e.hpMax, e.hp + heal);
          floatText(e.center.add(V(0, 2, 0)), '+' + Math.round(heal), 'green');
          this.game.ui.bossBar(null, null, e.hp / e.hpMax);
        }, 1200);
        return;
      }
    }
  }
  skip() { return; }

  bossAbility(e) {
    const B = e.boss, h = this.host;
    if (B.id === 'bellAbbot') {
      SFX.bell(1);
      ring(e.center, 0xc9a24a, 16, 1.0, false);
      ring(V(e.pos.x, 0.1, e.pos.z), 0xc9a24a, 14, 0.9);
      addShake(0.8);
      if (!h.dead && Math.abs(h.pos.x - e.pos.x) < 13) { h.stun = 1.3; this.hurtHost(8, e); floatText(h.center.add(V(0, 1, 0)), 'STUNNED', 'grey'); }
      if (this.grab) { this.releaseGrab(true); floatText(e.center.add(V(0, 3, 0)), 'YOUR GRIP BREAKS', 'red'); }
      for (const v of this.vortexes) v.t = Math.max(v.t, v.dur - 0.3);
    } else if (B.id === 'motherHooks') {
      // hook throw: pull the host in
      const from = e.center.add(V(e.facing * 0.8, 0.8, 0));
      const rb = new Ribbon(16, 0.05, 0x5d6a6a, false);
      let t = 0;
      const startX = h.pos.x;
      timed(null, 0.9, (ev, dt) => {
        t += dt;
        const end = t < 0.35 ? from.clone().lerp(h.center, t / 0.35) : h.center;
        const pts = []; for (let i = 0; i < 16; i++) { const p = from.clone().lerp(end, i / 15); p.y += Math.sin(i / 15 * Math.PI) * 0.6; p.z = 0.9; pts.push(p); }
        rb.set(pts);
        if (ev.t >= 0.88) rb.dispose();
      });
      setTimeout(() => {
        if (h.dead || this.result) return;
        if (this.cocoon > 0) return;
        h.pull = { x: e.pos.x - e.facing * -1 * 2.2 + (h.pos.x < e.pos.x ? -2.2 : 2.2) * 0, t: 0.5 };
        h.pull.x = e.pos.x + (h.pos.x < e.pos.x ? -2.4 : 2.4);
        this.hurtHost(12, e);
        blood(h.center, 20, V(Math.sign(e.pos.x - h.pos.x), 0.5, 0), 6, 1);
        SFX.clink();
      }, 330);
    } else if (B.id === 'choirColossus') {
      SFX.hymn();
      ring(e.center, 0xd89a9a, 18, 1.2, false);
      addShake(0.6);
      if (!h.dead && Math.abs(h.pos.x - e.pos.x) < 10) this.hurtHost(14, e);
    } else if (B.id === 'rivalParasite') {
      // hurl a minion or corpse at the host
      let victim = null, bd = 1e9;
      for (const o of this.enemies) { if (o === e || o.boss || o.grabbed || (o.dead && !o.corpse) || o.ally > 0) continue; const d = Math.abs(o.pos.x - e.pos.x); if (d < bd) { bd = d; victim = o; } }
      if (victim) this.rivalHurl(e, victim);
      else this.spawnEnemy('grunt', 1);
    }
  }

  rivalHurl(boss, victim) {
    const h = this.host;
    const dx = h.pos.x - victim.pos.x;
    this.launch(victim, V(Math.sign(dx) * 24, 7 + Math.abs(dx) * 0.2, 0));
    victim.hostile = true;
    const rb = new Ribbon(18, 0.06, 0xff4040, true);
    timed(null, 0.5, (ev) => {
      const pts = []; for (let i = 0; i < 18; i++) { const p = boss.center.lerp(victim.center, i / 17); p.y += Math.sin(i / 17 * Math.PI + ev.t * 20) * 0.4; p.z = 0.9; pts.push(p); }
      rb.set(pts);
      if (ev.t >= 0.48) rb.dispose();
    });
    // damage the host if the body passes near it
    const check = () => {
      if (this.result || !victim.airborne) return;
      if (!h.dead && Math.abs(victim.pos.x - h.pos.x) < 1.1 && victim.pos.y < 2.5) {
        this.hurtHost(18, boss);
        this.damage(victim, 40, { cause: 'crash', dir: V(Math.sign(victim.vel.x), 0.5, 0) });
        victim.vel.x *= -0.3;
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
    SFX.hurl();
  }

  bossPhase2(e) {
    const id = e.boss.id;
    this.game.ui.lordSay('displeased');
    floatText(e.center.add(V(0, 3, 0)), 'ENRAGED', 'red big');
    e.speed *= 1.25;
    if (id === 'motherHooks') this.motherBrood(e);
    if (id === 'bellAbbot') for (let i = 0; i < 4; i++) this.spawnEnemy('grunt', i % 2 ? 1 : -1);
    if (id === 'choirColossus') for (let i = 0; i < 3; i++) this.spawnEnemy('zealot', 1);
  }

  motherBrood(boss) {
    for (let i = 0; i < 3; i++) {
      const m = this.spawnEnemy('ghoul', i === 1 ? -1 : 1);
      m.pos.x = boss.pos.x + (i - 1) * 3; m.entering = 0;
      const rb = new Ribbon(14, 0.05, 0x7a8484, false);
      this.chains.push({ from: boss, to: m, rb, alive: true });
    }
    floatText(boss.center.add(V(0, 3, 0)), 'CHAINED TO HER BROOD', 'grey big');
  }

  updateChains(dt) {
    for (let i = this.chains.length - 1; i >= 0; i--) {
      const c = this.chains[i];
      if (c.to.dead && c.alive) { c.alive = false; floatText(c.to.center, 'CHAIN BREAKS', 'green'); }
      if (!c.alive) { c.rb.dispose(); this.chains.splice(i, 1); continue; }
      const a = c.from.center, b = c.to.center;
      const pts = [];
      for (let k = 0; k < 14; k++) { const u = k / 13; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 0.8; p.z = 0.7; pts.push(p); }
      c.rb.set(pts);
    }
  }

  // ---------- input ----------
  pointerDown(sx, sy, button) {
    if (this.result) return;
    const P = this.pointer;
    P.x = sx; P.y = sy;
    if (this.inputLock) return; // the first fight's opening beat: only watch
    this.game.ui.app?.teach?.strokeStart();
    P.down = true; P.x = sx; P.y = sy;
    screenToWorld(sx, sy, P.world);
    P.hist = [{ t: performance.now(), w: P.world.clone() }];
    P.stroke = [{ x: sx, y: sy, t: performance.now() }];
    P.downT = performance.now();
    P.rev = []; P.lastDirX = 0; P.extremeX = sx; P.graspDenied = false; P.sawE = null; P.sawed = false;
    // grab hold of your own vortex and stir it
    const wv = P.world;
    const vx = this.vortexes.find(v => Math.hypot(wv.x - v.pos.x, wv.y - v.pos.y) < v.radius * 0.8);
    if (vx) { P.mode = 'stir'; P.stirV = vx; P.stirA = Math.atan2(wv.y - vx.pos.y, wv.x - vx.pos.x); P.stirAcc = 0; this.hostCast = 0.6; this.castAt = vx.pos.clone(); return; }
    const e = this.pickActor(sx, sy, (o) => !o.boss && !(o.ally > 100));
    // pumping a body that is already boiling makes it burst sooner
    if (e && !e.dead && e.boil > 0) {
      e.boil = Math.max(0.05, e.boil - 0.3);
      e.body.setFlash(0.7, 0xff4040);
      blood(e.center, 6, V(0, 1, 0), 4, 0.6);
      SFX.squelch(1.2);
      P.down = false; return;
    }
    // rapid clicks → Boil
    if (e && !e.dead) {
      const now = performance.now();
      this.clicks = this.clicks.filter(c => now - c.t < 1300 && c.id === e.id);
      this.clicks.push({ t: now, id: e.id });
      if (this.clicks.length >= 5 && this.has('boil') && !e.prop) { this.clicks = []; this.castBoil(e); P.down = false; return; }
      if (this.has('boil') && this.ready('boil', true) && this.clicks.length >= 2 && !e.boss) { e.pump = this.clicks.length * 0.09; e.body.setFlash(0.35, 0xff5050); SFX.squelch(0.4 + this.clicks.length * 0.12); }
    }
    P.downOn = e && !e.dead && !e.prop ? e : null;
    if (e && e.grabbable() && this.has('grasp')) {
      P.mode = this.startGrab(e) ? 'grab' : 'stroke';
      P.graspDenied = P.mode === 'stroke';
    } else if (e && !e.grabbable() && this.has('grasp') && !e.dead) {
      floatText(e.center.add(V(0, 1.5, 0)), e.weight === 'colossal' ? 'TOO VAST' : this.has('ground') ? 'TOO HEAVY: GROUND IT' : 'TOO HEAVY', 'grey');
      P.mode = 'stroke';
    } else P.mode = 'stroke';
  }

  pointerMove(sx, sy) {
    const P = this.pointer;
    P.x = sx; P.y = sy;
    screenToWorld(sx, sy, P.world);
    const now = performance.now();
    P.hist.push({ t: now, w: P.world.clone() });
    if (P.hist.length > 20) P.hist.shift();
    if (!P.down) return;
    if (P.mode === 'stroke') {
      P.stroke.push({ x: sx, y: sy, t: now });
      this.game.ui.trail(P.stroke);
      this.sawMove(sx, sy, now);
    } else if (P.mode === 'stir') {
      const v = P.stirV;
      if (!this.vortexes.includes(v)) { P.mode = 'none'; return; }
      const a = Math.atan2(P.world.y - v.pos.y, P.world.x - v.pos.x);
      let dA = a - P.stirA; P.stirA = a;
      if (dA > Math.PI) dA -= Math.PI * 2; else if (dA < -Math.PI) dA += Math.PI * 2;
      const ad = Math.abs(dA);
      if (ad > 0.01) v.spinDir = Math.sign(dA);
      v.stir = Math.min(2.5, v.stir + ad * 0.3);
      v.dur = Math.min(v.baseDur + 4, v.dur + ad * 0.15);
      P.stirAcc += ad;
      if (P.stirAcc > Math.PI * 2) { P.stirAcc = 0; addShake(0.2); SFX.hurl(); blood(v.pos, 20, null, 10, 1.4); }
      this.castAt = v.pos.clone(); this.hostCast = 0.4;
    } else if (P.mode === 'grab' && this.grab) {
      // shake detection for Rend
      const dx = sx - P.extremeX;
      const dir = Math.sign(dx);
      if (Math.abs(dx) > 28 && dir !== 0) {
        if (P.lastDirX !== 0 && dir !== P.lastDirX) { P.rev.push(now); }
        P.lastDirX = dir; P.extremeX = sx;
      } else if (dir === P.lastDirX && Math.abs(sx - P.extremeX) > 0) P.extremeX = dir > 0 ? Math.max(P.extremeX, sx) : Math.min(P.extremeX, sx);
      P.rev = P.rev.filter(t => now - t < 750);
      if (P.rev.length >= 2 && this.has("rend")) {
        P.rev = [];
        const victim = this.grab.actors.find(a => !a.dead) || this.grab.actors[0];
        this.rendTear(victim);
        if (victim.dead && !victim.corpse) {
          // the body is gone: drop the grip on it
          this.grab.actors = this.grab.actors.filter(a => a !== victim);
          victim.grabbed = false;
          if (!this.grab.actors.length) { for (const t of this.grab.tendrils) t.dispose(); this.grab = null; this.startCd('grasp'); this.dropRocks(V()); P.mode = 'none'; }
        }
      }
    }
  }

  pointerUp(sx, sy) {
    const P = this.pointer;
    if (!P.down) return;
    P.down = false;
    if (P.mode === 'grab') { this.releaseGrab(false); P.mode = 'none'; return; }
    if (P.mode === 'stir') { P.mode = 'none'; P.stirV = null; return; }
    if (P.sawed) { P.sawed = false; this.game.ui.trailEnd(P.stroke); P.mode = 'none'; return; }
    const stroke = P.stroke;
    this.game.ui.trailEnd(stroke);
    P.mode = 'none';
    const T = this.game.ui.app?.teach;
    if (stroke.length < 4) {
      if (P.graspDenied) this.ready('grasp');
      else if (P.downOn && !(this.clicks?.length > 1)) T?.emptyClick(P.downOn); // a click on a foe: the body attacks, not you
      P.graspDenied = false; return;
    }
    P.graspDenied = false;
    const ui = this.game.ui, castBefore = ui.castN || 0, fizzBefore = this._fizzleT || 0;
    this.castStroke(stroke);
    // dragging that does nothing must look like it did nothing (a cooldown already shows its own clock), and say why when it can
    if ((ui.castN || 0) === castBefore && (this._fizzleT || 0) === fizzBefore) {
      ui.trailFizzle();
      T?.fizzle(stroke, nearMiss(stroke, Object.keys(this.run.spells).filter(k => this.run.spells[k] > 0)));
    }
  }
  castStroke(stroke) {
    const g = classifyStroke(stroke);
    if (!g) return;
    if (g.type === 'swipeDown') {
      const ts = this.enemiesAlong(stroke, 70);
      if (ts.length) this.castGround(ts);
    } else if (g.type === 'slash') {
      if (this.has('sever')) this.castSever(screenToWorld(g.a.x, g.a.y), screenToWorld(g.b.x, g.b.y));
      else { const ts = this.enemiesAlong(stroke, 60); if (ts.length && g.down) this.castGround(ts); }
    } else if (g.type === 'swipeUp') {
      if (this.has('leech')) this.castLeech(this.enemiesAlong(stroke, 70));
      else if (this.has('sever')) this.castSever(screenToWorld(g.a.x, g.a.y), screenToWorld(g.b.x, g.b.y));
    } else if (g.type === 'zigzag') {
      this.castSmite(screenToWorld(g.cx, g.cy));
    } else if (g.type === 'circle') {
      this.castVortex(screenToWorld(g.cx, g.cy));
    } else if (g.type === 'spiral') {
      const e = this.pickActor(g.cx, g.cy, (o) => !o.dead && !o.boss) || this.nearestTo(screenToWorld(g.cx, g.cy));
      if (e) this.castPuppet(e);
    }
  }

  enemiesAlong(stroke, px) {
    const out = [];
    const sc = { x: 0, y: 0 };
    for (const e of this.enemies) {
      if ((e.dead && !e.corpse) || e.grabbed) continue;
      worldToScreen(e.center, sc);
      let best = 1e9;
      for (let i = 1; i < stroke.length; i++) best = Math.min(best, distSeg(sc, stroke[i - 1], stroke[i]));
      if (best < px * Math.max(1, e.scale * 0.8)) out.push([best, e]);
    }
    out.sort((a, b) => a[0] - b[0]);
    return out.map(o => o[1]);
  }

  nearestTo(w) {
    let best = null, bd = 4;
    for (const e of this.enemies) { if (e.dead || e.boss) continue; const d = e.center.distanceTo(w); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  key(k, down) {
    if (this.result) return;
    const P = this.pointer;
    const hover = () => this.pickActor(P.x, P.y, (o) => !o.boss) ;
    if (!down) {
      if (k === 'q' && this.grab && P.keyGrab) { P.keyGrab = false; this.releaseGrab(false); }
      return;
    }
    if (k !== 'c' && !this.game.devAllSpells) return; // spells are gestures; key casting is a dev shortcut only
    if (k === 'q') { const e = hover(); if (e && e.grabbable() && !this.grab) { this.startGrab(e); P.keyGrab = true; } }
    else if (k === 'w') { // Hurl: throw the held body at the nearest foe
      if (this.grab) {
        const a = this.grab.actors[0];
        const foe = this.enemies.filter(o => !o.dead && !o.grabbed && o !== a).sort((x, y) => Math.abs(x.pos.x - a.pos.x) - Math.abs(y.pos.x - a.pos.x))[0];
        const dir = foe ? Math.sign(foe.pos.x - a.pos.x) : 1;
        P.hist = [{ t: performance.now() - 50, w: a.center }, { t: performance.now(), w: a.center.add(V(dir * 2.2, 0.3, 0)) }];
        P.keyGrab = false;
        this.releaseGrab(false);
      }
    }
    else if (k === 'e') { const e = this.pickActor(P.x, P.y); if (e) this.castGround([e]); }
    else if (k === 'r') this.castVortex(P.world.clone());
    else if (k === 'a') { if (this.grab) this.rendTear(this.grab.actors[0]); }
    else if (k === 's') this.castSever(P.world.clone().add(V(-1, 0, 0)), P.world.clone().add(V(1, 0, 0)));
    else if (k === 'd') { const e = hover(); if (e) this.castBoil(e); }
    else if (k === 'f') { const e = hover(); if (e) this.castPuppet(e); }
    else if (k === 'g') this.castLeech(this.enemies.filter(e => !e.dead).slice(0, 3));
    else if (k === 'h') this.castSmite(P.world.clone());
    else if (k === 'c') this.castCocoon();
  }

  // a kill that the wager contract asked for: count it and say so over the body
  contractKill(e, cause, caught = false) {
    const c = this.contract; if (!c) return;
    if (cause === 'vortex' && !caught) return; // the Vortex contract counts foes caught, not killed
    if (e.eliteHalo) e.eliteHalo.visible = false;
    if (c.elite && e.elite && !caught) { c.eliteDead = true; floatText(e.center.add(V(0, 1.6, 0)), 'CONTRACT MET', 'green'); SFX.coin?.(); }
    else if (c.cause && c.cause === cause && c.got < c.n) {
      c.got++;
      floatText(e.center.add(V(0, 1.6, 0)), c.got >= c.n ? 'CONTRACT MET' : `${c.got} / ${c.n}`, 'green');
      if (c.got >= c.n) SFX.coin?.();
    } else return;
    this.game.ui.contractHUD?.(c);
  }

  // ---------- end ----------
  win() {
    if (this.result) return;
    this.result = { win: true };
    this.slowmo = Math.max(this.slowmo, 0.8);
    this.game.ui.waveText('VICTORY');
    R.punchTarget = 0.14; addShake(0.5);
    document.getElementById('hint')?.classList.remove('show'); this.game.ui.clearGhost?.();
    document.body.classList.add('victory');
    SFX.victory();
  }
  lose() {
    if (this.result) return;
    this.result = { win: false };
    this.game.ui.waveText('YOUR HOST IS DEAD');
    this.slowmo = Math.max(this.slowmo, 1.2); R.punchTarget = 0.2;
    document.getElementById('hint')?.classList.remove('show'); this.game.ui.clearGhost?.();
    document.body.classList.add('dying');
  }
  get finished() { return this.result && this.endT > 2.4; }

  dispose() {
    R.punchTarget = 0; R.punch = 0; document.body.classList.remove('dying', 'victory');
    this.releaseGrab(true);
    for (const e of this.enemies) e.remove();
    for (const p of this.props || []) p.remove();
    this.host.remove();
    for (const a of this.arrows) a.m.parent?.remove(a.m);
    for (const v of this.vortexes) v.g.parent?.remove(v.g);
    for (const c of this.chains) c.rb.dispose();
    for (const t of this.tethers) { t.rb.dispose(); t.core.dispose(); }
    for (const r of this.rocks) r.m.parent?.remove(r.m);
    if (this.cocoonMesh) this.cocoonMesh.parent?.remove(this.cocoonMesh);
    R.spellLight.intensity = 0;
  }
}

// ---------- gesture classification ----------
export function classifyStroke(pts) {
  // resample by distance
  const rs = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    acc += d;
    if (acc >= 10) { rs.push(pts[i]); acc = 0; }
  }
  if (rs.length < 3) return null;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const a = pts[0], b = pts[pts.length - 1];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const dur = (b.t - a.t);
  const straight = chord / (len || 1);
  // turning
  let turn = 0;
  for (let i = 2; i < rs.length; i++) {
    const a1 = Math.atan2(rs[i - 1].y - rs[i - 2].y, rs[i - 1].x - rs[i - 2].x);
    const a2 = Math.atan2(rs[i].y - rs[i - 1].y, rs[i].x - rs[i - 1].x);
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    turn += d;
  }
  const absTurn = Math.abs(turn) * 180 / Math.PI;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, cx = 0, cy = 0;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); cx += p.x; cy += p.y; }
  cx /= pts.length; cy /= pts.length;
  const diag = Math.hypot(maxX - minX, maxY - minY);
  if (absTurn >= 560 && diag > 50) return { type: 'spiral', cx, cy };
  if (absTurn >= 270 && chord < diag * 0.45 && diag > 60) return { type: 'circle', cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  // zigzag: the stroke doubles back on itself sideways at least twice, without winding round like a circle
  {
    let rev = 0, lastS = 0, run = 0;
    for (let i = 1; i < rs.length; i++) {
      const dx = rs[i].x - rs[i - 1].x; const s = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
      if (!s) continue;
      if (s !== lastS) { if (lastS && run > 30) rev++; lastS = s; run = 0; }
      run += Math.abs(dx);
    }
    if (run > 30 && rev >= 2 && straight < 0.6 && diag > 70 && absTurn < 270) return { type: 'zigzag', cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }
  if (straight > 0.82 && chord > 80 && dur < 520) {
    const dy = b.y - a.y, dx = b.x - a.x;
    const down = dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.6;
    if (down) return { type: 'swipeDown', a, b };
    if (dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.6) return { type: 'swipeUp', a, b };
    return { type: 'slash', a, b, down: dy > 0 && Math.abs(dy) > Math.abs(dx) };
  }
  return null;
}

function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
function segIntersect(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-6) return false;
  const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
