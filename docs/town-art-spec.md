# HOSTBOUND: town painting spec

This spec is for the new hamlet painting. The town is a single painted image. The game puts invisible click areas
over it. Hovering an area brightens that part of the painting and shows its name plaque, and places that are still
shut are covered with fog. **Nothing is drawn on top of the buildings**, so each building must read clearly by itself.

The layout for this painting already exists: `assets/town/hamlet2-layout.json`. If the buildings land where this spec
puts them, you only need to drop the image in and switch one line (see "Putting it in the game" below).

## File

| | |
|---|---|
| File | `assets/town/hamlet2.png` (or `.webp`, then change `"image"` in the layout file) |
| Size | **1920 × 1080** px, exactly 16:9 |
| Format | PNG or WebP, no transparency needed, under 3 MB |
| View | Straight-on, eye level slightly above the street, like a stage. No strong perspective: the buildings sit side by side along one muddy square, and the path winds from the bottom centre up to the cathedral steps. |

## Look

Match the current hamlet (`assets/bg/hamlet.png`) and the battle backgrounds:
- Dark-ages gothic, hand-inked outlines, painted comic style.
- Colours:
  - Night sky in teal and green.
  - Mud browns.
  - Sickly green light from lanterns and windows.
  - Warm orange only at the forge.
  - Blood-red banners with a white cross.
- **The Lord's eye in the sky:** a huge green eye inside a swirl of cloud. Top centre, about x 38–62%, y 1–14%. It is
  the Lord watching. Keep it, it's part of the story.
- Each building gets its own light source, so it stands out when hovered: the forge glow, the apothecary's green bottles,
  the shrine candles and the scriptorium windows.
- Leave a little dark space between neighbouring buildings. The hover glow brightens everything inside a building's box,
  so a neighbour that pokes into the box will light up too.

## Layout

Boxes are in % of the image and in pixels at 1920 × 1080. Keep each building **inside its box**, filling most of it.
"Plaque" is where its name label floats. Keep that point clear sky or roof.

| Place (game id) | Box: left, top, width, height (%) | Pixels x, y | Plaque at (%) |
|---|---|---|---|
| Black Well (`leave`) | 0, 58, 11, 26 | 0–211, 626–907 | 5.5, 56 |
| Mission Board (`missions`) | 11, 40, 13, 38 | 211–461, 432–842 | 17.5, 38 |
| Apothecary (`apothecary`) | 24, 34, 10, 42 | 461–653, 367–821 | 29, 32 |
| The Tower, far behind (`tower`) | 24, 4, 9, 28 | 461–634, 43–346 | 28.5, 2 |
| Cathedral of the Lord (`worm`) | 34, 6, 18, 56 | 653–998, 65–670 | 43, 20 |
| Weaponsmith (`weaponsmith`) | 52, 38, 13, 38 | 998–1248, 410–821 | 58.5, 36 |
| Armourer (`armourer`) | 65, 40, 12, 37 | 1248–1478, 432–832 | 71, 38 |
| Advisor Shrine (`advisors`) | 77, 42, 9, 35 | 1478–1651, 454–832 | 81.5, 40 |
| Scriptorium (`ledger`) | 86, 2, 14, 74 | 1651–1920, 22–821 | 93, 20 |

```
 0%      11%     24%    34%                52%      65%     77%   86%     100%
 |  sky ...........  [Tower]   . . . .  THE LORD'S EYE  . . . .      [Scrip-  |
 |                   spire     [ C A T H E D R A L ]                 torium   |
 |                   far back  [  rose window, steps]                tower]   |
 |        [Mission] [Apothe-]  [                    ] [Weapon-] [Armou-][Shr-] |
 | [Well] [ Board  ] [ cary  ]  path to the steps      [ smith ] [ rer  ][ine ] |
 |  mud, puddles, rocks, the winding path ...................................  |
 0%                                                                            100%
```

### Keep these areas plain (the game's UI covers them)

- **Top band, y 0–8% (0–86 px):** the title, place name and three counters sit here. Sky only. Tops of spires may
  reach into it, but nothing important.
- **Bottom band, y 84–100% (907–1080 px):** foreground mud, rocks, roots and puddles only. No buildings.
- **Bottom-left, x 0–23% and y 80–100%:** the host's card.
- **Bottom-right, x 74–100% and y 88–100%:** the "Leave this body" button.
- **Edges:** narrow screens crop the left and right sides, up to about 12% each on a 4:3 screen. Keep the well's
  opening and the scriptorium's door and windows inside x 4–96%.
- **The Tower's middle** (the centre of its box): when the Tower is shut, the game puts a lock and a years-left counter
  there. Paint plain stone there, no windows.

## What each place must show

The player has to know what each building is **without its label**.

1. **Black Well** (leave a body): a round, old stone well with green smoke curling up out of it. Moss, a broken bucket.
   It's where the worm crawls out of a body, so make it eerie.
2. **Mission Board**: a wooden notice board with a small roof and a hanging green lantern. Parchment notices with red wax
   seals. A few nails and torn papers.
3. **Apothecary** (new): a narrow, crooked two-storey shop, leaning a little. Shelves of glowing bottles in four colours
   that match the potions sold: **black**, **iron grey**, **blood red** and **leech green**. Dried herbs hang from the
   eaves, and there's a mortar and pestle. A small cauldron by the door gives off green steam. The hanging sign is a
   **flask**.
4. **The Tower** (a far-off challenge): a dark, thin spire far behind the town, on a hill. Chains around its base,
   two or three small windows near the top. It's opened later in a run, so it should look forbidding, not inviting.
5. **Cathedral of the Lord** (spells): the biggest building, at the back in the middle. Gothic spires, a **green-glowing
   rose window** and a tall arched door, with wide steps that the path leads to. Red banners with white crosses.
6. **Weaponsmith** (new, weapons only): an open-fronted forge under a timber roof, with a chimney smoking. A blazing hearth,
   an anvil and a grindstone. Racks of **swords, axes, spears and a heavy maul**. The hanging sign shows **crossed swords**.
   Warm orange light is used here only.
7. **Armourer** (new, all armour): a stall or workshop of its own, next to the forge but clearly separate (a gap, a different
   roof). Two wooden **mannequins**, one in a chainmail coat and one in white plate with a red cross. **Helmets on pegs**: a
   leather cap, an open sallet and a bucket-shaped great helm. **Pauldrons** hang from a beam, with **leg greaves and boots**
   lined up below. The hanging sign is a **helmet**.
8. **Advisor Shrine** (pay the dead): a stone archway around a hooded, praying statue. A pale halo, melted candles, skulls
   at its feet.
9. **Scriptorium** (the goal): a tall, round stone tower with a pointed roof. Lit green windows and a red banner. Its open
   ground floor shows an open book on a lectern and shelves of books.

## Prompt for an image tool

> Wide 16:9 painting of a grim dark-ages hamlet square at night, hand-inked comic style with heavy outlines, teal-green sky
> with a huge glowing green eye in swirling clouds at the top centre. Seen straight on like a stage, buildings side by side
> along a muddy square with puddles and a winding path to the centre. From left to right: an old round stone well with
> green smoke; a small roofed wooden notice board with parchment notices, red wax seals and a green lantern; a narrow
> crooked two-storey apothecary shop with shelves of glowing black, grey, red and green bottles, hanging herbs, a flask sign
> and a steaming cauldron; far behind it on a hill a thin dark chained tower; in the centre back a huge gothic cathedral with
> a glowing green rose window, red cross banners and wide steps; an open-fronted blacksmith forge with a blazing orange hearth,
> anvil, racks of swords, axes and spears and a crossed-swords sign; next to it a separate armourer's stall with two
> mannequins in chainmail and white plate armour, helmets on pegs, pauldrons, greaves and boots and a helmet sign; a stone
> shrine arch with a hooded praying statue, candles and skulls; at the far right a tall round stone scriptorium tower with
> lit green windows and books on its ground floor. Empty sky at the top edge and empty mud along the bottom edge. No text,
> no people.

The tool won't hit the boxes exactly. That's fine: move the numbers in the layout file to fit the picture (see below).

## Putting it in the game

1. Save the image as `assets/town/hamlet2.png`.
2. In `assets/manifest.json`, change `"town_layout": "assets/town/hamlet-layout.json"` to
   `"town_layout": "assets/town/hamlet2-layout.json"`.
3. Open the game with `?townspots` at the end of the address (for example `http://localhost:8765/?townspots`) and go to
   town. Every click area is drawn as a pink dashed box with its id, each plaque point is a pink dot, and the pointer's
   position is shown in % at the top.
4. Wherever a box doesn't sit on its building, hover over the building's corners, read the %, and edit the `rect`
   (left, top, width, height) and `label` (x, y) in `assets/town/hamlet2-layout.json`. Reload to check.
5. If the painting's size isn't 1920 × 1080, put its real size in `"width"` and `"height"`.
6. `"drawn": false` on the tower means the painting has its own tower. Set it to `true` if the painting leaves the Tower
   out, and the game draws its small spire there.
