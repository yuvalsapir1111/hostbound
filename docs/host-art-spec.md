# Host art spec: frame-by-frame sheets

How to paint the player's host so the game can play it. Until a sheet exists, the game falls back to the
current cut-out puppet (and the possession close-up shows the host's portrait), so sheets can be added one at a time.
Code: `js/hostart.js`.

## What to paint

Hosts share **3 body builds**, each in **3 armour looks**: 9 sheets in total.

| Build | Host types |
| --- | --- |
| `broad` | Guard, Butcher, Bell-Ringer |
| `lean` | Hunter, Squire, Widow |
| `robed` | Monk, Pilgrim, Gravedigger, Hedge-Witch |

| Look | When it shows |
| --- | --- |
| `rags` | no armour |
| `mail` | some armour (today: Chain and Plate rank 1–2) |
| `plate` | full armour (today: Chain and Plate rank 3) |

If a look is missing, the next lower one is used (plate → mail → rags), so `rags` for each build is enough to start.

Paint the host **without a weapon**. Weapons are separate images (see below).

## Sheet layout

One PNG per build and look, named `{build}_{look}.png`, for example `broad_rags.png`.

- **Transparent background** (no magenta keying for these).
- **Cells of 256 × 384 px**, 6 columns × 6 rows: 1536 × 2304 px. Unused cells stay empty.
- The character **faces right**. The game mirrors it to face left.
- **Feet on pixel row 372** of the cell, centred horizontally (x = 128). A standing host is about **300 px** tall
  from feet to the top of the head. Keep that scale in every frame so the figure doesn't grow or shrink.

| Row | Animation | Frames | Speed | Notes |
| --- | --- | --- | --- | --- |
| 1 | idle | 4 | 6 fps, loops | breathing, weight shift |
| 2 | walk | 6 | 10 fps, loops | one full stride |
| 3 | attack | 4 | follows the swing | wind-up, swing, hit, recover; the empty weapon hand does the swing |
| 4 | cast | 3 | 8 fps, loops | off hand reaching forward, straining; the worm working through the body |
| 5 | hurt | 2 | 6 fps, loops | stunned or knocked down |
| 6 | death | 4 | 8 fps, holds the last frame | collapse to the ground |

23 frames per sheet, about 207 in total for all 9 sheets.

## Weapons

One image per weapon kind, pointing **straight up**, grip near the bottom: `weapon_sword.png`, `weapon_axe.png`,
`weapon_spear.png`, `weapon_maul.png`. The game places the grip in the host's hand and rotates it per frame.

## Hand points (for the weapon)

One small JSON per build, `{build}.json`: the weapon hand's position in every frame, row by row (23 entries).
Each entry is `[x, y, angle]`: pixel position inside the cell and the weapon's tilt in degrees, clockwise from
straight up. A frame with no entry (or `null`) hides the weapon.

```json
{ "hand": [[178, 172, 10], [178, 174, 10], "..."] }
```

## Manifest

`assets/hosts/manifest.json` lists what exists:

```json
{
  "sheets": ["broad_rags", "broad_mail", "lean_rags"],
  "weapons": { "sword": { "file": "weapon_sword.png", "grip": [20, 140] } },
  "anchors": ["broad", "lean"]
}
```

`grip` is the pixel on the weapon image that sits in the hand.
