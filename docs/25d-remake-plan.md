# PARAXITICAL: the 2.5D remake of the in-game graphics

**Status:** the sample is built and waiting for your verdict. Nothing in the game has changed yet.
The sample is in `proto/25d/` (open `proto/25d/?view=battle`, `?view=boss` or `?view=lineup`).

![Battle sample](img/25d/sample-battle.jpg)
![Boss sample](img/25d/sample-boss.jpg)
![Lineup sample](img/25d/sample-lineup.jpg)

## 1. What changes and what stays

**Remade (everything drawn in a fight):**
- the hosts (all 10 classes)
- the 10 enemies and 4 bosses
- the opening-story champion
- the 8 weapons and every armour piece
- stones, kegs, lantern posts and other battle props
- the gibs and cut-off parts

**Kept:**
- the painted battle backdrops (the 3D fight is staged in front of them, as in the sample)
- the town painting, the UI, every portrait card and icon
- all the game rules

**Effects stay, retuned to the new bodies** (section 7).

**Dropped:** the painted cut-out puppets (`assets/puppets/`) and the per-host frame sheets (`assets/hosts/`). Their
loaders (`puppet.js`, `hostart.js`, `doll.js`) go once the new bodies cover everything.

## 2. The look

"2.5D" here means real 3D models, fighting on a flat strip and seen from the side, in front of the painted world.

| Element | Rule |
|---|---|
| Shapes | Sculpted, smooth and chunky, a little exaggerated: big hands, heavy brows, clear silhouettes. No pixel art and no flat sprites. |
| Shading | A 5-step cel ramp: hard bands, no soft gradients. |
| Ink | Black ink outlines on every part; ink hatching in the deepest shadows, like the painted art. |
| Surfaces | Drawn by the shader, not by textures: mail rings, quilted cloth, wood grain, brushed and dented metal, mottled skin, stone cracks, rope and leather wraps. Grime everywhere. |
| Light | A cold moon key from the camera side (so faces read whichever way a fighter faces), a teal sky fill, a green back rim. Real shadows on the ground. Green lanterns and orange candles are real lights. |
| Post | Bloom on glows only (eyes, lanterns, the worm's green, fuses); a grade toward the painted palette (slightly desaturated, teal shadows, contrast); grain; vignette. |
| Palette | Mud browns, steel greys, blood red and dark red cloth, gold only on holy things, sickly green magic, orange only for fire. |
| Each enemy | Keeps its current design: the painted portraits in `assets/enemies/` and `assets/bosses/` are the model sheets. |

## 3. How the models are made

I can't paint pixel art well, but I can sculpt in code, and the sample shows that this holds up.

- **Sculpting:** each body part is a list of simple shapes (spheres, tapered capsules, boxes, rings, custom
  profiles) blended smoothly and carved (eye sockets, mouths, helm slits, the bell's mouth).
  - A cloth or armour layer is wrapped over the body (`cover`), so clothes always cover the skin under them.
  - Paint comes per shape: a colour, or a pattern drawn from position, such as the Templar's cross.
  - A tag per shape tells the shader which surface pattern to draw.
- **Meshing:** Surface Nets turns each part into a smooth mesh, about 1 cm detail on a person.
  - Code: `proto/25d/sdf.js`, about 250 lines, no libraries.
- **Baking (new tool):** building every model takes 30–40 s in the browser, which is too slow at load time.
  - A build step, `tools/art3d/bake.mjs`, will run the sculpt code once in headless Chromium and save each model as a
    compressed `.glb` file in `assets/models/`.
  - The game only loads the `.glb` files: about 1–3 MB for the whole cast. Sculpt code stays the source, so changing a
    model means editing numbers and re-baking.
- **Budgets:**
  - Per body: about 20–30k triangles, in 11 parts plus weapon and offhand.
  - A lower-detail version for crowds and far waves: about 8k triangles.
  - Under 300 draw calls in the busiest fight.
- **Skills used:** free skills only.
  - [three-agent-skills / three-best-practices](https://github.com/emalorenzo/three-agent-skills): dispose,
    reuse materials, under 100–300 draw calls, shadow camera kept tight, glTF/meshopt.
  - The 3D-modeling skill from the claude-skill-registry: clean closed meshes, consistent scale, apply transforms
    before export, LODs.
  - web3d-integration-patterns (the link you sent).
  - The "3d-games" skill page: simple colliders, LOD by distance, few real-time shadows.

## 4. The rig and animation

Every body uses one plan: a rig of **rigid parts**:
- pelvis and torso;
- head;
- per arm: upper arm, then forearm with the hand;
- per leg: thigh, then shin with the foot.

The weapon sits in the hand and a shield straps to the forearm. Bigger and smaller foes (brute, ghoul, abbot) change
the proportions, not the plan.

Animation stays procedural, as now. `Body.animate(dt, st)` in `actors.js` already poses rigid parts from the fight
state (facing, mode, speed). The new body has the same joints, so the existing poses carry over, then get retuned:
- idle (breathing)
- walk and run
- attack wind-up, strike and recover
- hit flinch and stagger
- held in the grasp (limp, legs kicking; shown in the sample)
- thrown (spinning), landing, downed and getting up
- dying and dead
- special moves: the mantis lunge, wasp flight, abbot bell swing, mother's hooks, colossus feeding, rival casting

## 5. Dismemberment

Rigid parts make this natural, and it's in the sample: the dead militia man's arm is cut at the elbow and lies apart.
- **Cut caps:** each cut gets a meat-and-bone cap on both sides (`Rig.sever` in the sample).
- **Severing:** any joint can be cut: head, upper arm, forearm, thigh, shin. Weapons fall with the hand that held them.
- **Torso split:** the torso gets a second, pre-cut version (chest and belly) for Sever's "cut in two".
- **Explode:** every part flies as a real gib, plus the existing organ and blood chunks.
- **Same interface:** the new body keeps the API that `combat.js` already calls, so the fight code doesn't change:
  `sever(name, vel, spin)`, `splitTorso(vel)`, `explode(dir, power)`, `nextLimb()`, `partPos(name)`, `handPos()`,
  `setFlash(v, color)`, `setEyes(mat)`, `animate(dt, st)`, `addParasite(kind)`.

As you asked, the look comes first: if a cut ever looks bad, the cap gets more work, not the model less.

## 6. The full list to build

**Hosts (the player): 3 body builds × 10 classes.** Each class keeps its silhouette cue:
- broad: guard (mail and surcoat; in the sample), butcher (apron, cleaver arms), ringer (bell-ringer's rope and hood)
- lean: hunter (hood, quiver), squire (padded coat), widow (veil)
- robed: monk (tonsure, habit), pilgrim (hat, staff), gravedigger (spade, hat), witch (hood, charms)

Possessed hosts get green eyes, and the parasite shows where it lives: the existing `addParasite` spots.

**Enemies (10)**, one model each, plus colour variants for crowds:

| Enemy | Model | State |
|---|---|---|
| Militia | kettle hat, quilted gambeson, red tabard, short sword | in the sample |
| Bowman | hood, cloak, bow and quiver | to do |
| Flagellant | sack hood, bare scarred back, flail | to do |
| Ghoul | starved grey-green body, ribs, teeth, claws | in the sample |
| Templar | great helm, mail, red surcoat with a gold cross, shield | in the sample |
| Brute | black hood, stitched skin, chains, maul | in the sample |
| Locust-Child | small hunched bug-human, wings | to do |
| Mantis-Penitent | two scythe arms, thin body | to do |
| Wasp-Cantor | flying, striped, wings | to do |
| Carapace Brother | huge beetle shell on its back | to do |

**Bosses (4) plus the champion:**

| Boss | Model | State |
|---|---|---|
| Bell Abbot | mitre, red robe with folds, bronze bell on its back, candles, censer-mace | in the sample |
| Mother of Hooks | many arms, hooks, chains to her brood | to do |
| Choir Colossus | a giant of fused monks, faces in the robe | to do |
| The Rival | horned black armour, red cloak, another worm | to do |
| Opening champion | the rescuer from the story | to do |

**Weapons (8 gear items, 5 kinds, plus enemy weapons):**
- sword and longsword: in the sample
- Blood-Drinker, axe, cleaver, spear, pike: to do
- maul: in the sample
- bow, flail and claws for enemies: to do
- censer-mace: in the sample

**Armour (every piece shows on the host, as now):**
- helmets: leather cap, sallet, great helm (in the sample, for the Templar), crown of thorns
- pauldrons: padded, iron, spiked, war-banner
- chest: gambeson (pattern in the sample), hauberk (pattern in the sample), barbed mail, Templar plate
- legs: breeches, chausses, bone-splint greaves
- feet: sandals, hobnails, runners, sabatons

Each piece is a cover layer or a separate part on the same rig, so any mix of pieces works.

**Props:**
- done in the sample: stone (mossy), keg with fuse, lantern post with a green lantern
- to do: hanging banners, gibbets and cages, a weapon rack for the practice yard, corpse piles for the Colossus,
  spikes for Ground's bone spikes

**Shop and screens:** the Weaponsmith and Armourer show the host as a live 3D model, turning slowly and wearing the
piece. This replaces the 2D paper-doll in `shopview.js`.

## 7. Effects, retuned

Effects stay; what changes is how they attach to the new bodies.

| Effect | Change |
|---|---|
| Hit flash, red big-hit flash | A shader uniform on the body's own material (`uFlash`), as before. |
| Worm grasp / held glow | A green glow in the body shader (`uGlow`): rim plus tint. Shown in the sample on the held militia man. |
| Metal sparks | Spawn where the blow meets a metal-tagged part (helm, plate, shield), not at a fixed height. |
| Blood, sprays, mist, pools | Pools become flat meshes on the 3D ground (the sample has two). Sprays come from the real cut point (`partPos`). |
| Gibs, organs, guts | Real body parts with caps, plus the existing organ chunks. |
| Hurl trail, keg fire and smoke, fuse | Unchanged; the fuse spark sits on the new keg's fuse. |
| Vortex, ground shock, spikes, Leech, Boil, Smite | Unchanged positions and colours. Bone spikes get sculpted models. |
| Possession | The worm crawls between real heads (`neck` joint). |
| Boss aura, boss death | Unchanged, sized to the new boss models. |
| Lantern lights, embers, mist | Kept, and now light the models for real. |

## 8. Camera and arena

- **Camera:** in the sample, characters are about twice as tall on screen as now, so the models read. The camera
  follows the host, framing about 9–10 m of the 38 m arena instead of all of it.
- **Off-screen foes:** marked with an arrow at the screen edge.
- **Boss fights:** pull back automatically to fit the boss.
- **Phones:** keep the current wider view; a test pass checks readability.

## 9. Performance and fallbacks

- Shadows and bloom stay on by default.
- A **Low graphics** option turns off shadows and bloom and uses the low-detail models.
- If the browser is slow for its first 5 s of fighting, the game switches to Low on its own.
- Every fight ends by disposing its meshes and materials; only shared geometry stays.

## 10. Steps

Each step is playable and pushed. Since the 3D update (December 16) the new look is the default; the old one
stays available with `?look=classic` until step 6 removes it.

| # | Step | Done when |
|---|---|---|
| 0 | **Sample** (this) | You approve the look, or say what to change. |
| 1 | **Pipeline:** the bake tool, `.glb` loading, a new `Body25` class with the same interface, the look shader in the game's renderer, the camera change behind `?look=25d`. | One militia man fights in a real mission with the new look, and sever, explode and grasp all work. |
| 2 | **Host and first enemies:** the guard host, militia, bowman, flagellant, ghoul, Templar, brute. Retuned poses. | The first world plays fully in the new look. |
| 3 | **Effects retune** (section 7) and **dismemberment parity** (torso split, every joint). | Every spell, cut and death looks right on the new bodies. |
| 4 | **All 10 host classes** and **every armour and weapon piece**; the 3D shop view. | Every buyable piece shows on every build. |
| 5 | **Bug-humans** and **bosses** (and the champion). | Every enemy and boss is in. |
| 5b | **The 3D town:** the new town painting (`assets/town/hamlet3.jpg`) rebuilt as a sculpted 3D scene in the same look: the same buildings in the same places, clickable the same way. Built after the battle models. | The town reads like the painting and every place opens. |
| 6 | **Props, polish, performance:** Low graphics, mobile check, removing the old puppet and frame-sheet art and code. | The old art is gone, and a full run plays at 60 fps on a mid laptop. |

### Progress

- **Step 0, December 16:** approved ("this direction is great. keep going with this").
- **Step 1, December 16 (in progress):** in the game behind `?look=25d`.
  - The sculpt code lives in `js/sculpt/` (`sdf.js`, `look.js`, `models.js`); `proto/25d` now imports it from there.
  - Instead of a new `Body25` class, `js/sculpt/dress25.js` dresses the existing `Body`: it hides the old block
    meshes and hangs a sculpted part on every joint, adding elbow and knee joints and moving the joints to the
    sculpt's proportions. Animation, sever, explode, flashes and grasp keep working unchanged; cuts show the
    meat-and-bone caps. A `fit` group under `inner` sizes the sculpts to the game, so elite and boss scaling still works.
  - Dressed so far: the host (guard), militia, Templar, ghoul, brute and the Bell Abbot. Other kinds fall back to the
    painted puppets. Weapons: sword, longsword, axe, spear, maul, flail, staff, censer and the heater shield.
  - Renderer (`js/sculpt/post.js`, `js/engine/render.js`): PCF soft shadows from the key light, bloom, and the grade
    (less colour, teal shadows, contrast, vignette, grain). Camera: battle zoom 1.55 instead of 1.12 (characters
    about 40% taller on screen), and it follows the host further (±7 m).
  - **Bake tool** (`tools/art3d/bake.mjs`; `npm install` then `npm run bake` in that folder): runs the same sculpt
    code in Node, simplifies every part with meshoptimizer (about 70% fewer vertices, colour and pattern edges kept),
    packs it (`js/sculpt/pack.js`: int16 positions, int8 normals, uint8 colours) and gzips it into
    `assets/models/<kind>.bin`, with `index.json` holding a fingerprint per file. The game loads them in the
    background and unzips with `DecompressionStream`; a fight waits for them. Six bodies plus all weapons: 2 MB,
    and a fight with four kinds builds in 2.5 s instead of about 30 s. A kind with no baked file is sculpted live.
    Re-run the bake after changing anything in `js/sculpt/models.js`. (Not `.glb` as first planned: a custom
    packed file keeps the pattern attribute and is smaller.)
  - **Gear on the host (step 4 pulled forward, as you asked):** the host is now a plain commoner (linen shirt,
    braies, foot wraps; `CAST.hostBase`), and every buyable armour piece (`js/sculpt/gear25.js`) is a separate
    sculpted shell over the body's own surface, baked once into `assets/models/gear.bin` and hung on the same joint
    as the part it covers. So any mix of helmet, pauldrons, chestpiece, leggings and footwear shows together,
    moves with the body and flies off with a cut limb. Every buyable weapon has its own model (rusted sword,
    woodsman's axe, old spear, cleaver, pike with tassel, Templar longsword with gold hilt, the Blood-Drinker's
    red-veined blade, maul). The host's skin tone and build (broader with might and vigour) carry over.
  - (Was) next: the other host builds and hair/face variety, the rest of the enemies and bosses, then props.
- **The 3D update, December 16 ("Paraxitical the 3D update"): the sculpted look is now the game's look.**
  `js/sculpt/flag.js` turns it on by default; `?look=classic` brings back the old puppets, the painted town and the
  flat renderer as a fallback.
  - **Every enemy and boss is sculpted** (`js/sculpt/cast2.js`): the hooded archer with a war bow in the left hand
    and a quiver; the flagellant zealot (scourged back, sackcloth, tonsure, chain round the wrist, flail); the four
    bug-men (the locust with wings folded down its back, spurs and talons; the mantis with a wedge head and toothed
    scythe forearms; the black-and-gold wasp with a striped sting and clear wings that beat in flight; the blue-black
    beetle with a split carapace, a horn and a maul); the Mother of Hooks (tall, hooded, a second pair of arms out of
    her back, hooks on chains, a meat hook on a pole); the Choir Colossus (a vast singer grown over with the open-mouthed
    heads of his choir); the Rival (plate over mail, torn red cloak, a crown of iron spikes, the red worm, an axe).
    The Bell Abbot's candles burn. New weapons: the bow and the hook. Parts that move on their own (wings) are their
    own sculpts on a pivot (`opts.attach`), flapped by `dress25`. The old painted bug parts are skipped on sculpted bodies.
  - **Props:** the powder keg (with a painted skull and a red band that glows) and four mossy boulders are sculpted
    and baked (`assets/models/props.bin`); the rubble that circles a grasped body uses the same boulders.
  - **The 3D town** (`buildTown3D` in `js/world/scenes.js`): the town painting rebuilt as a scene, left to right as painted:
    the Black Well with green vapour, the Mission Board with its notices, the half-timbered Apothecary with its flask
    sign and a bubbling cauldron, the Cathedral with the green rose window, spires, steps and banners under the Lord's
    eye, the Weaponsmith's open forge (fire light, smoke, anvil, rack of blades), the Armourer's stall with a sculpted
    Templar standing in it as the display, and the round Scriptorium tower with its books under the arch; the chained
    Tower on its crag behind. The clickable places (`ui.town`) are now where each building falls on screen
    (`townRects` projects each building's box; labels hang over the doors) and follow it when the window resizes;
    hovering a place lights its building. The painted hamlet stays for `?look=classic`.
  - **The saviour scene** plays on the sculpted bodies (the ambush, the fall, the beam, every cast, the heal), and the
    possession close-up shows the 3D host instead of a portrait.
  - Model data now: about 5.5 MB in 18 gzipped files, loaded in the background on the title screen.

## 11. Risks

- **Faces up close.** They hold at game size but are plain in close-ups. If the shop or story needs close faces,
  those heads get extra sculpting, or keep using the painted portraits.
- **Mixing 3D models with painted backdrops.** In the sample the ink outlines, grade and mist band tie them
  together. If a world's backdrop clashes, its light and fog colours get tuned per world.
- **Procedural animation stiffness.** It is the current system, so it is not worse, but bigger models show more.
  Step 2 spends time on poses and on weight shifts and follow-through.
- **Build time.** Solved by baking (section 3); the game never sculpts at load time.

## 12. Questions for you

1. ~~Is this the direction?~~ **Yes** (December 16).
2. ~~Is the closer camera OK?~~ **Yes, it can be closer than the original.**
3. ~~Should the painted portraits stay for menus and cards?~~ **Yes, keep the painted art for cards and menus.**
4. Added by you: **every piece of character customisation (weapons, armour and so on) must show on the 3D
   character** (step 4). And the new town painting should become a 3D town in this look (step 5b).

![The 3D town](img/3d/town.png)
![The new enemies](img/3d/enemies.png)
![The bosses](img/3d/bosses.png)
