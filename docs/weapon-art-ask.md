# Art request: weapons held in the host's own hand

## Status (December 16)

22 of the 24 sheets arrived (Gemini chat "Hostbound Art Overhaul") and are in the game. Gemini's painted hands looked
bad on the bodies (oversized pale fists with forearms cut off at the elbow, sleeve cuffs on robed), so they are
**removed**: each weapon now sits in the body's own painted hand. The clean-up (`tools/art/dehand.py`) finds the hand
by colour, grows it into the sleeve cuff and the ink outline, and drops weapon bits left floating on the far side of
the fist. Then `HAND=keep python3 tools/art/import_sheets.py` imports as usual (it also wipes "Idle"/"Walk" labels).

Known flaws: where a hand held a shaft (spear, pike, maul), the shaft has a gap. Still missing:
`lean_wsheet_longsword` and `robed_wsheet_longsword` (the old sheets with no hand are used).

**Yuval plans to recreate the player graphics completely later**, so no more patching is planned on these sheets.

---|---|---|
| broad | all 8 (`broad_wsheet_*`) | none |
| lean | 7 | `lean_wsheet_longsword` (the old sheet with no hand is still used) |
| robed | 7 | `robed_wsheet_longsword` (the old sheet with no hand is still used) |

**Worth a redo if there is time:** on the broad build's one-handed weapons (rustSword, woodAxe, cleaver, longsword,
bloodDrinker) Gemini painted the hand as a big pale fist with a forearm cut off at the elbow. It sits on the body's
own hand and moves with it, but it reads as an oversized gauntlet. Ask again for "only the closed fist, no forearm,
the same size as the body's own hand". The lean and robed sheets, and the two-handed broad weapons (oldSpear, pike,
maul), fit well.

---

**What this replaces:** the 24 weapon sheets in the game now (8 shared ones for broad, 8 each for lean and robed).

**Why:** those sheets were painted apart from the bodies. The weapon sits in one fixed spot while the body's arm
swings, and the hands Gemini added were pink human hands in the wrong place. I tried repainting them grey and trimming
them to a fist, but the result looked pasted on. Until the new sheets arrive, the game shows the weapons with no hand
at all. See `assets/hosts/reference/weapon_problems.png`.

**What we need:** for every host build, each weapon painted **in that build's own hand, frame by frame**. Each sheet
traces the body sheet, so the grip is exactly where the body's hand is in every frame and moves with it.

---

## The three builds

Each build is its own body sheet, and each needs its own set of weapon sheets. Don't reuse one build's sheets for
another.

| Build | Host types | Body sheet to upload | How it holds a weapon | Skin colour of the hand |
|---|---|---|---|---|
| **broad** | guard, butcher, bell-ringer | `broad_body_ref.png` | Thick wrist and a big fist. Heavy weapons look natural, held low and steady. | `#887D68` |
| **lean** | hunter, squire, widow | `lean_body_ref.png` | Thin, bony fingers. Weapons look a little too big for it and are held close to the body. | `#908573` |
| **robed** | monk, pilgrim, gravedigger, witch | `robed_body_ref.png` | The hand comes out of the sleeve; the sleeve stays as painted on the body, only the hand is new. | `#817866` |

The hand is the host's dead, grey-green skin, in the same ink and shading as the body. It is **never** pink.

## The 8 weapons

| File id | Name | Size (cell is 256 × 384 px) | Notes |
|---|---|---|---|
| `rustSword` | Rusted Sword | blade about 150 px | starter; notched, brown rust |
| `woodAxe` | Woodsman's Axe | about 130 px | starter; short handle, notched head |
| `oldSpear` | Old Spear | about 300 px | starter; plain shaft, iron point |
| `cleaver` | Butcher's Cleaver | about 120 px | wide square blade |
| `pike` | Pilgrim's Pike | about 330 px | tall, with a red tassel under the head |
| `longsword` | Templar Longsword | about 200 px | bright steel, gold cross-guard |
| `bloodDrinker` | The Blood-Drinker | about 190 px | dark red curved blade with glowing veins |
| `maul` | Gravel Maul | about 190 px | long handle, a heavy stone-and-iron head |

**Order to make them in** (the game uses them most in this order):
1. The 3 starter weapons (`rustSword`, `woodAxe`, `oldSpear`) for all 3 builds: 9 sheets.
2. `cleaver` and `pike` for all 3 builds: 6 sheets.
3. `longsword`, `bloodDrinker` and `maul` for all 3 builds: 9 sheets.

## Frame by frame (the same 6 × 6 grid as the body sheet)

| Row | Animation | Frames | Where the weapon is |
|---|---|---|---|
| 1 | idle | 4 | Held low in the near hand, point down and a little forward. It rises and falls with the breathing. |
| 2 | walk | 6 | Swings forward and back **with the arm** in every frame. |
| 3 | attack | 4 | 1: wind-up, raised behind the shoulder. 2: the swing, level. 3: the hit, down and forward. 4: recover. |
| 4 | cast | 3 | The near hand keeps the weapon low at the side while the other hand casts. |
| 5 | hurt | 2 | Jerks back with the hand. Still held. |
| 6 | death | 4 | Slips out of the hand: falling in frames 2–3, lying on the ground by the body in frame 4. |

Cells that the body sheet leaves empty stay empty.

## Rules for every sheet

1. **Trace the body sheet.** The grip sits in the body's own near hand, in exactly the place that hand is drawn in
   that frame. If the hand moves, the weapon moves.
2. **Paint the closed hand round the grip, in the host's grey-green skin.** Only the hand up to the wrist. No forearm,
   no body, no armour.
3. **Two-handed weapons** (`maul`, `pike`, `oldSpear`): where the far hand is on the shaft in the body sheet, paint that
   hand on the shaft too. Same skin, same rule.
4. **The weapon never covers the face.** In front of the body is right; across the eyes is wrong.
5. **Pure black background**, the same 6 × 6 grid and size as the uploaded body sheet, nothing outside the cells.
6. **One sheet per image, and name it** in the chat right above the image: `{build}_wsheet_{id}`, for example
   `lean_wsheet_pike`.

## Prompt to paste (once per sheet)

Upload the build's body sheet with it. Fill in the build, the weapon and the hand notes from the tables above.

> I uploaded the BODY SHEET of my game character (a 6×6 grid of animation frames). Make a matching WEAPON SHEET for the
> **[build]** body: the **[weapon name]** ([size and look]) held in the character's own near hand.
> Trace the uploaded sheet: same grid, same size, same frames. In every frame, put the grip exactly where the body's
> hand is drawn in that frame, and move the weapon with the hand: idle low at the side, walk swinging with the arm,
> attack wind-up / swing / hit / recover, cast held low, hurt jerked back, death dropped to the ground.
> Paint the closed hand around the grip in the character's grey-green dead skin ([skin colour]), only the hand up to
> the wrist: no arm, no body, no armour, never a pink hand. The weapon never covers the face.
> Pure black background, nothing else in the image. Name: **[build]_wsheet_[id]**.

## When you send them

Share the Gemini chat link as before. I import them keeping the painted hands (`HAND=keep`), line them up on the body,
and show each build holding each weapon in the shop and in a fight before they go in.
