# Host art: what's missing and what to fix

This is a list of the art to ask Gemini for next. Everything listed here already works in the game: a missing piece
borrows another build's sheet, so nothing is broken while you work on it. Each item comes with a prompt to paste.

## Round 2 results (December 15): 4 sheets left, plus the holding-arm weapon sheets

**In the game now (26 sheets):**
- The 9 robed pieces and `broad_sabatons`. All fit their bodies well.
- All 16 lean and robed weapon sheets. Gemini painted big pink human hands and forearms on most of them. The importer
  now repaints the hand in the host's grey-green skin and cuts the forearm away, leaving only the fist on the grip.
- Weapons are now always drawn **in front** of the body, held in the hand. In the few frames where a weapon would cover
  the face (a maul resting on the shoulder), the game puts it behind the body for that frame only.

**Rejected, so the old versions stay in the game (please ask again):**

| Asset | What went wrong | Add to the prompt |
|---|---|---|
| `broad_runners`, `lean_runners` | Drawn about twice the body's size and not lined up with the feet. Instead of 2 sheets there were 4 boot images, none of them named. | "Trace over the feet in the body sheet I uploaded. The boots must be exactly the size of those feet, in the same place in every frame. One image per name." |
| `lean_thornCrown` | Gemini drew a black line drawing of a head under the crown, and the crown is far too big. | "Only the crown, no head outline or guide lines. It must fit tightly on the head in the uploaded lean body sheet, the same size as that head." |
| `lean_spikedPauldrons` | A white body silhouette is painted under the pauldrons. | "Only the two pauldrons, on black. No body, no silhouette, no skin." |

These four aren't urgent: the game uses the older versions in the meantime.

### Still needed: weapons held by the host's own grey hand (new animations, 24 sheets)

The weapon sheets were painted on their own, so they don't follow the body. In every idle and walk frame the weapon
sits in the same spot while the body's arm swings, so the fist floats next to the arm instead of being its end. Some
sheets still show a long detached arm (robed rusty sword, lean maul), and the broad maul and the robed longsword are
painted across the face, so the game hides them behind the body.

The fix is one sheet per build and weapon that includes the **holding arm**: the host's own grey-green forearm and
hand, wrapped round the grip, moving with the body in every frame.

**Prompt for each sheet** (upload the build's body sheet from `assets/hosts/reference/` with it):
> "Trace over the uploaded body sheet. Paint ONLY the weapon-holding arm and the [weapon], nothing else, on pure black.
> Keep the same 6×6 grid and the same frames. The arm is the host's right arm, in its exact place in each frame:
> grey-green dead skin, same shading as the body, the hand closed round the grip. The weapon is held in front of the
> body and never crosses the face. Idle: weapon held low at the side. Walk: it swings with the arm. Attack: the
> swing. Cast: lowered. Hurt and death: it drops with the hand."

Order of importance: `broad`, `lean` and `robed` for the 8 weapons (`rustSword`, `woodAxe`, `oldSpear`, `cleaver`,
`pike`, `longsword`, `bloodDrinker`, `maul`). Name them `{build}_warm_{weapon}`. The game's body sheets then need no
right arm of their own in those frames; I will handle that in the importer.

**Reference files to upload to Gemini** (in `assets/hosts/reference/`, at the size and on the black background
Gemini uses):
- `broad_body_ref.png`, `lean_body_ref.png`, `robed_body_ref.png`: each body sheet. Upload the right one with
  **every** request, and ask Gemini to trace over it.
- `broad_with_sword_ref.png`: the broad body holding the sword, which shows how weapons should sit in the hand.
- `problems.png`: pictures of the problems listed below.

---

## How to send the art back (read first; this saves the most time)

1. **Name every image.** Put the asset name (for example `robed_gambeson`) in the text **right above each image**.
   In the last batches about 20 images had no name, and I had to guess which build each belonged to.
2. **One asset per image:** one piece, for one build, in all 23 frames.
3. **Same layout as before.** These are already right, so keep them:
   - The 6 × 6 grid with rows of 4, 6, 4, 3, 2 and 4 frames: idle, walk, attack, cast, hurt, death.
   - Facing right.
   - Feet on the same line as the body.
   - **Pure black background** (#000000) is fine. 832 × 1248 is also fine, since I convert it.
4. **Only the piece.** No skin, no body, no other clothes. Empty cells stay pure black.
5. **Trace the body sheet.** Each frame of a piece must sit exactly where that frame of the body is.
6. Then send me the share link again, as before.

---

## 1. Missing pieces (12 sheets)

The robed build is missing nine pieces. It borrows the lean build's, which mostly fit, but they're too narrow for the
robe.

| Asset name | What it is |
|---|---|
| `robed_paddedPauldrons` | quilted wool caps over both shoulders, vertical stitched channels, tan/brown |
| `robed_spikedPauldrons` | dark iron shoulder domes, three bone-white spikes each |
| `robed_gambeson` | thick quilted coat over the robe down to mid-thigh, diamond stitching, tan |
| `robed_barbedMail` | dark mail shirt with small hooked barbs and rust-red stains, over the robe |
| `robed_breeches` | only the parts of dark grey wool trousers that show below the robe's hem (shins) |
| `robed_chausses` | only the mail leggings that show below the robe's hem, with steel knee-cups if visible |
| `robed_splintGreaves` | bleached bone splints strapped to the shins, below the robe |
| `robed_sandals` | leather sandals with straps criss-crossing up the calf, bare toes |
| `robed_hobnails` | heavy dark leather ankle boots with iron studs |
| `broad_sabatons` | segmented steel foot armour, pointed toes, for the broad body (it borrows the lean build's) |
| `broad_runners` | **redo:** tall soft brown boots to the knee with a brass buckle at the top. **Boots only, no trousers.** |
| `lean_runners` | **redo:** same as above, for the lean body. **Boots only, no trousers.** |

**Prompt** (upload the right `*_body_ref.png` with it):

> This is the robed host body sprite sheet: 6 × 6 grid, rows of 4, 6, 4, 3, 2 and 4 frames (idle, walk, attack,
> cast, hurt, death), facing right, on black. Make a new sheet with the same grid and size, on pure black, showing
> ONLY [piece description from the table], traced exactly over the body in every one of the 23 frames, in the same
> gothic ink style. No body, no skin, no other clothing; cells with no frame stay black. Name it `[asset name]`.

---

## 2. Sheets to redo

| Asset name | Problem (see `problems.png`) | Ask for |
|---|---|---|
| `lean_thornCrown` | Slides off the head in most walk frames, and in idle and death. | Redraw with the crown tight on the scalp in every frame. It must move with the head. |
| `lean_spikedPauldrons` | Too wide. It floats out from the shoulders in idle, walk, attack, cast and hurt. | Redraw the domes sitting **on** the thin lean shoulders, no wider than the arm. |
| `broad_runners` / `lean_runners` | These came with brown trousers, which cover any leggings bought. They're also ankle boots, not knee boots. | Boots only (see table above). |
| `robed_hauberk` | A stray mark in an empty cell (row 4, column 4). | Minor: I can clean it myself, so only redo it if you're redoing other robed sheets. |

Single frames that are a little off (fine to leave; only fix them if you're already redoing that sheet):
- `broad_spikedPauldrons`: idle 4 and attack 1.
- `broad_ironPauldrons`: idle 4.
- `lean_paddedPauldrons`: hurt 2.
- `lean_barbedMail`: cast 1.
- `lean_templarPlate`: attack 2 and cast 3.
- `robed_templarPlate`: cast 1.

The banner pauldrons (`*_bannerPauldron`) are fine: the flag is meant to stick out past the body.

---

## 3. Weapons for the lean and robed builds (16 sheets)

All 8 weapon sheets were drawn in the **broad** body's hand, so on the thinner lean and robed bodies the weapon floats
a little away from the hand. One sheet per weapon per build:

`lean_wsheet_rustSword`, `lean_wsheet_woodAxe`, `lean_wsheet_oldSpear`, `lean_wsheet_cleaver`, `lean_wsheet_pike`,
`lean_wsheet_longsword`, `lean_wsheet_bloodDrinker`, `lean_wsheet_maul`, and the same eight starting `robed_wsheet_`.

**Prompt** (upload the lean or robed body sheet **and** the broad weapon sheet for the same weapon):

> The first image is the [lean/robed] host body sprite sheet. The second is the [weapon] animation sheet made for a
> different, wider body. Make a new sheet with the same grid, on pure black, showing ONLY the [weapon] and the near
> hand gripping it, moved so it sits in THIS body's hand in each of the 23 frames. Keep the same weapon design, the
> same swing in the attack row and the same glow in the cast row. Name it `[lean/robed]_wsheet_[weapon]`.

Tips for the weapon sheets:
- Keep each weapon **inside its own cell**. In the blood-drinker sheet the blade and its red trail reached into the
  frames above and below, so I had to cut bits out.
- The near hand can be painted on the weapon sheet. It is drawn over the body.

---

## 4. Not needed (skip these)

- The `*_arm` sheets: the bodies already have both arms painted in.
- The hand-point lists (`broad.json` etc.): weapon sheets replace them.
- `_front` sheets: the pieces work without them.

---

## When you send them

Give me the link, and I'll:
1. download and convert everything;
2. check each new sheet against its body frame by frame, with the same measurement that found the problems above;
3. add the sheets to the game, and send you screenshots.

The game is already set up to use a build's own weapon sheet (for example `lean_wsheet_maul`) whenever it exists, and
the shared one otherwise.
