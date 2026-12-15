# Host art spec: frame-by-frame, piece by piece

This spec is for painting the player's host so it plays frame by frame, with **every bought armour piece and weapon
showing on the body in every pose**. Everything here is optional and can be added a sheet at a time. What happens
while art is missing:
- With no painted body for a build, the game uses the cut-out puppet. The puppet draws the bought armour itself: the
  chestpiece and leggings recolour the body with their own pattern, and pauldrons and boots are drawn on.
- A painted body with a missing piece shows the body without that piece.

Code: `js/hostart.js` (painted sheets), `js/gearlook.js` (the puppet fallback). Tool: `tools/host-sheet-tool.html`.

## Status: painted art is in the game

The sheets generated with Gemini are converted and live in `assets/hosts/` (webp, listed in `manifest.json`).
`tools/art/import_sheets.py` converted them:
- the black background is made transparent;
- they are scaled to the 1536 × 2304 grid;
- each build is lined up on the feet row.

`tools/art/clean_cells.py` removed bits of the frame above or below that leaked into a cell.

| | broad | lean | robed |
|---|---|---|---|
| body (both arms painted in) | ✔ | ✔ | ✔ |
| head: leatherCap, sallet, greatHelm, thornCrown | ✔ all | ✔ all | ✔ all |
| shoulders: padded, iron, spiked, banner | ✔ all | ✔ all | iron, banner (others borrow lean's) |
| chest: gambeson, hauberk, barbedMail, templarPlate | ✔ all | ✔ all | hauberk, templarPlate (others borrow lean's) |
| legs: breeches, chausses, splintGreaves | ✔ all | ✔ all | none: borrows lean's (mostly hidden by the robe) |
| feet: sandals, hobnails, runners, sabatons | sabatons borrows lean's | ✔ all | runners, sabatons (others borrow lean's) |

**Weapons are painted per frame** rather than as one image at a hand point. There is one `wsheet_{weaponId}` per
weapon on the same 23-frame grid, painted for the broad build and used by all three. A weapon is drawn behind the body
in idle, walk, hurt and death, and in front when it swings or casts.

The **`_arm` sheets are not used**, because the bodies already have both arms painted in.

The **hand-point files are not needed** while weapon sheets exist.

**Still worth painting:**
- the robed pieces listed above as borrowed;
- `broad_sabatons`;
- weapon sheets fitted to the lean and robed hands, where the borrowed broad sheet sits slightly off.

## Start here: what I need from you

I can't paint finished art. **I write the code, the specs and the guides; the paintings come from you or your image
tool.** The figure you may have seen in the sheet tool (round head, grey box, brown legs) was only my test sheet for the
tool's code. It is not meant for the game.

**Files to paint over** (in `assets/hosts/templates/`):
- **`pose_guide.png`**: the full 1536 × 2304 sheet with a stick figure in the exact pose for each of the 23 frames.
  - Orange is the **near** arm and leg, blue the **far** ones, grey the spine and head. The green dot is the eye and
    the side the host faces.
  - Red is the weapon.
  - Green lines: the feet row and the centre line. Orange line: the top of the head.
  - Put it on a layer under your painting and paint the body over each stick figure. Hide it when exporting.
- **`grid_guides.png`**: the same grid with only the guide lines.
- **Style reference**: `assets/puppets/host_helm.png` and `host_hood.png`. This is the look already in the game:
  - thick black ink outlines;
  - gritty painted metal;
  - torn blood-red cloth;
  - grey-green skin and glowing green eyes.

  Painted frames should match it so the host fits with the enemies.

To redraw the guide after changing the poses: `python3 tools/art/make_pose_guide.py`.

**The smallest useful first delivery.** With these three files the cut-out host is replaced by a real, frame-by-frame
painted one (it starts in plain clothes, and the armour pieces come later):
1. `broad_body.png`: the body without the near arm, all 23 frames.
2. `broad_arm.png`: the near arm, all 23 frames, on its own sheet.
3. `weapon_sword.png`: one sword, pointing up.

Send them, or drop them in `assets/hosts/`, and I'll list them in the manifest, set the hand points and check them in
the game. If your image tool can be connected to this session, I can write the exact prompt for each frame and check
the results myself.

**Tips for an image tool.** Consistency between frames is the hard part.
- Generate **one** strong idle frame first and use it as the reference image for every other frame.
- Give the tool the stick pose from `pose_guide.png` (a pose / ControlNet input, if it has one).
- Ask for one frame at a time, with the same lighting, size and framing.
- Then line each frame up on the grid in the sheet tool. Onion skin shows if a frame jumps.

## How it fits together

The host is drawn as a **stack of transparent sheets** that all share one grid, so frame 3 of the walk is in the same
cell on every sheet. Each frame, the game shows that cell of every layer, bottom to top:

1. `{build}_body`: the bare host, without the near arm.
2. Worn pieces, in this order: **feet, legs, chest, shoulders, head**. Each is `{build}_{pieceId}`.
3. `{build}_arm`: the near arm (the one facing the viewer).
4. The pieces' front parts, which sit over the near arm, in the same slot order. Each is `{build}_{pieceId}_front`,
   for example the near pauldron, or the sleeve of a mail coat.
5. The weapon: one image, placed in the hand at each frame's hand point.

So each piece is painted **once per build, in all 23 frames**, on its own layer, lined up exactly over the body.

## Builds

There are three bodies, and every host type uses one of them:

| Build | Host types | Body |
|---|---|---|
| `broad` | Guard, Butcher, Bell-Ringer | heavy-set, thick neck, wide stance |
| `lean` | Hunter, Squire, Widow | wiry, narrow shoulders, light on the feet |
| `robed` | Monk, Pilgrim, Gravedigger, Hedge-Witch | a long robe to the shins, hood down, thin arms |

Every build is a gaunt, worm-ridden person. Grey-green skin, **green-glowing eyes**, and a dark stain where the worm
went in at the nape. Paint the body in **plain under-clothes**: a dirty linen shirt, rough trousers and bare feet (the
robed build wears its robe). Armour goes on top, from the piece layers.

## The grid (every sheet)

| | |
|---|---|
| Sheet | **1536 × 2304 px** PNG, transparent background |
| Cells | **256 × 384 px**, 6 columns × 6 rows, read left to right |
| Facing | **right** (the game mirrors it to face left) |
| Feet | soles on pixel row **372** of each cell, body centred on **x = 128** |
| Height | a standing host is **300 px** from soles to the top of the head, in every frame (no growing or shrinking) |
| Light | from the upper left, warm-neutral, with dark ink outlines 3–4 px wide like the enemies and the town |

| Row | Animation | Frames | Speed | What each frame shows |
|---|---|---|---|---|
| 1 | idle | 4 | 6 fps, loops | 1 standing; 2 chest rises; 3 chest high, weight to the back foot; 4 settling back |
| 2 | walk | 6 | 10 fps, loops | 1 near foot forward and planted; 2 passing; 3 far foot reaching; 4 far foot planted; 5 passing; 6 near foot reaching. Arms swing against the legs. |
| 3 | attack | 4 | follows the swing | 1 wind-up, weapon hand high behind the head; 2 swing, arm level; 3 hit, arm down and forward, body leaning in; 4 recover |
| 4 | cast | 3 | 8 fps, loops | the off hand thrust forward with fingers clawed, the head tipped back, a green glow at the mouth and eyes; 1→3 straining harder |
| 5 | hurt | 2 | 6 fps, loops | 1 hunched, a hand to the gut; 2 staggered back, head thrown back |
| 6 | death | 4 | 8 fps, holds the last frame | 1 knees buckle; 2 on the knees; 3 falling forward; 4 face-down on the ground (the soles' line becomes the body's resting line) |

That's 23 frames on every sheet. The cells to the right of each row's last frame stay **empty**.

**The near arm** (`{build}_arm`): the host faces right, so the viewer sees its left side, and the left arm is the near
arm. Paint it on its own sheet in the same 23 frames. The near arm holds the weapon. In the cast row it's the off hand
that reaches forward, so paint the far arm reaching and keep the near arm (with the weapon) low.

## The pieces

Paint each piece **only**, with no body under it. The easy way is to paint on a new layer over a copy of the body
sheet, then hide the body before exporting. The piece must follow the body exactly in every frame. The colours below
match the shop pictures, so the player recognises what they bought.

**Front parts:** if part of a piece belongs over the near arm, paint that part on its own `_front` sheet. Examples
are the near pauldron, a mail sleeve over the near arm, and a banner pole held in front.

### Head (sheet `{build}_{id}`, front part rarely needed)
| id | Piece | Look |
|---|---|---|
| `leatherCap` | Leather Cap | snug brown leather cap (#6b4a2a, stitching #4a3020), ears out |
| `sallet` | Sallet | a swept steel helm with a long tail at the back and a narrow eye-slit (#8f969c, shadow #5d6368) |
| `greatHelm` | Great Helm | a flat-topped bucket helm covering the whole head, eye-slit, brass cross on the face (#7d848a, brass #b89a52) |
| `thornCrown` | Crown of Thorns | a ring of black thorns (#3a2a1a) on the bare head, with drops of blood (#7a1e1e) on the brow |

### Shoulders (`{build}_{id}` for the far shoulder, `{build}_{id}_front` for the near one)
| id | Piece | Look |
|---|---|---|
| `paddedPauldrons` | Padded Pauldrons | quilted wool caps over both shoulders, sewn in vertical channels (#7a6a52 / #5a4a38) |
| `ironPauldrons` | Iron Pauldrons | three overlapping steel plates over each shoulder, rivets (#8a9198 / #5d6368) |
| `spikedPauldrons` | Spiked Pauldrons | dark iron domes (#4e5358) with three bone-white spikes each (#c9c4b8) |
| `bannerPauldron` | War-Banner Pauldron | a steel pauldron (#7d848a) with a short pole rising behind the shoulder, and a torn red banner (#7a1e1e) with a white cross that sways in the walk |

### Chest (`{build}_{id}`, plus `_front` for the near sleeve)
| id | Piece | Look |
|---|---|---|
| `gambeson` | Gambeson | thick quilted coat to mid-thigh, diamond stitching (#8a7a5e / #6a5a42) |
| `hauberk` | Chain Hauberk | a mail shirt to the thigh with short sleeves, fine ring texture (#8a9198, dark rings #4e5358) |
| `barbedMail` | Barbed Mail | darker mail (#6e757b) with small hooked barbs woven in and rust-red stains (#7a1e1e) |
| `templarPlate` | Templar Plate | a bright steel breastplate (#b4b9bd) with a **red cross** (#8e1b1b) on the chest, plates over the belly, a white surcoat skirt below |

### Legs (`{build}_{id}`)
| id | Piece | Look |
|---|---|---|
| `breeches` | Wool Breeches | dark grey wool trousers (#4a4f4c / #343a37), tied at the knee |
| `chausses` | Chain Chausses | mail leggings (#8a9198 / #4e5358) with leather knee-cups |
| `splintGreaves` | Bone-Splint Greaves | splints of bone (#d8cdb4) bound with leather straps (#4a3020) down the shins |

### Feet (`{build}_{id}`)
| id | Piece | Look |
|---|---|---|
| `sandals` | Gladiator Sandals | leather soles with straps criss-crossing up the calf (#7a5232 / #4a3020), toes bare |
| `hobnails` | Hobnail Boots | heavy ankle boots (#4a3020) with iron studs on the soles |
| `runners` | Courier's Boots | tall soft boots to the knee (#5a3a22) with a brass buckle at the top (#b89a52) |
| `sabatons` | Iron Sabatons | segmented steel foot plates (#8a9198 / #5d6368), pointed toes |

## Weapons

Make one image per weapon, **pointing straight up** with the grip near the bottom. Use a transparent PNG, painted
at the same scale as the body: a one-handed sword is about 150 px long. File: `weapon_{id}.png`.

| id | Weapon | Look |
|---|---|---|
| `rustSword` | Rusted Sword | a short, pitted blade (#8a8478), wooden grip (#5a4632) |
| `woodAxe` | Woodsman's Axe | a notched axe head on a long haft (#7d7a72 / #6b4a2a) |
| `oldSpear` | Old Spear | a plain pole with a leaf blade, about 260 px |
| `cleaver` | Butcher's Cleaver | a wide square blade (#a9a59a), short dark handle |
| `pike` | Pilgrim's Pike | a long pike (about 300 px) with a red tassel under the head (#7a1e1e) |
| `longsword` | Templar Longsword | a long bright blade (#d6d4cc), gold cross-guard (#b89a52) |
| `bloodDrinker` | The Blood-Drinker | a blood-dark blade (#5a0d10) with glowing red veins (#c43a3a) |
| `maul` | Gravel Maul | a stone-headed hammer (#5e5a52) on a long haft |

The game uses the most specific image it finds: `weapon_longsword.png` first, then the weapon's kind
(`weapon_sword.png`, `weapon_axe.png`, `weapon_spear.png` or `weapon_maul.png`).

## Hand points

The weapon is placed by **one small JSON per build**: `{build}.json`, 23 entries, frame by frame. Each entry is
`[x, y, tilt]`:
- `x` and `y` are the pixel inside the cell where the grip sits.
- `tilt` is the weapon's angle in degrees, clockwise from straight up.
- `null` hides the weapon in that frame.

Make it with the tool. Open the frame, click the hand, scroll to tilt, then press "Save".

## Listing the art

`assets/hosts/manifest.json` lists everything that exists. The files sit next to it.

```json
{
  "layers": ["broad_body", "broad_arm", "broad_hauberk", "broad_hauberk_front", "broad_sallet", "broad_sandals"],
  "weapons": {
    "longsword": { "file": "weapon_longsword.png", "grip": [20, 140] },
    "sword": { "file": "weapon_sword.png", "grip": [20, 120] }
  },
  "anchors": ["broad"]
}
```

`grip` is the pixel on the weapon image that sits in the hand.

The older, simpler way still works: whole-body sheets `{build}_{rags|mail|plate}` listed under `"sheets"`, where the
chestpiece picks the look. Layers win when a build has a `_body` sheet.

## How much there is

- **Per build:** the body, the near arm, 19 pieces and about 8 front parts. That's 29 sheets of 23 frames.
- **For all three builds:** about 87 sheets.
- **Weapons:** 8 images.

Start with:
1. `broad_body`, `broad_arm` and `broad.json`.
2. One piece per slot (for example `broad_hauberk`, `broad_sallet`, `broad_ironPauldrons`, `broad_chausses` and
   `broad_hobnails`).
3. Then the other builds.

## Making the frames (with an image tool)

1. **Body first.** Make the idle frame 1 of each build at exactly 300 px tall with feet on row 372, and check it in the
   tool. Then make the other frames from it, keeping the same character. Ask for one row at a time, with the
   previous frame as the reference.
2. **Put the frames on the grid.** Copy each frame into its cell on the 1536 × 2304 sheet. In the tool, the green dashed
   lines show the feet row and centre line, and the orange line shows head height. Onion skin shows the previous frame,
   to check the motion.
3. **Paint pieces over the body.** For each piece, put the body sheet underneath, paint the piece on a new layer in all
   23 cells, then export only that layer. The tool's checklist flags:
   - a wrong sheet size;
   - feet off the line;
   - empty frames;
   - paint in cells that should be empty.
4. **Check in the tool.** Tick pieces on and off, play each animation, and set the hand points.
5. Add the names to `assets/hosts/manifest.json`. The game uses them on the next load.

### Prompt seed for an image tool (body, one frame)

> Full-body side view of a gaunt medieval peasant possessed by a parasite worm, facing right, grey-green skin,
> glowing green eyes, dirty linen shirt and rough trousers, barefoot, standing idle. Dark-ages gothic comic style, thick
> ink outlines, painted shading, light from the upper left. Plain transparent background, no shadow on the ground. Whole
> figure visible, feet at the bottom.

For a piece, add something like: "same figure and pose, wearing [piece look from the tables above]". Then cut out
only the piece.
