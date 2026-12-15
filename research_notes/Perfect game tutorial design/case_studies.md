# Case Studies: Excellent and Poor Video Game Tutorials (focus: roguelikes/roguelites, action games)

Research caveat: this session's network let web search work but blocked page fetches from gamedeveloper.com, amara.org (Game Maker's Toolkit transcripts), automaton-media.com and huggingface. Most findings below come from search-result summaries of those pages, not full reads. Items marked "[general knowledge, unverified]" are well-known descriptions of the games that I could not tie to a fetched source in this session; the report writer should treat them as background, not citations.

## 1. How acclaimed games onboard players

### Takeaway
The acclaimed examples teach through level layout and safe demonstrations rather than text. They introduce one idea at a time in a low-risk space, then combine ideas later. The Great Plateau and World 1-1 are the canonical "the level is the tutorial" cases; Into the Breach shows that for tactics games, clarity of displayed information is itself the tutorial.

### Cited Findings
**Super Mario Bros. World 1-1**
- Miyamoto and Tezuka described 1-1 to Eurogamer (Sept 2015, ahead of Super Mario Maker) as a level containing what players need to grasp the game "gradually and naturally" — [Game Developer summary](https://gamedeveloper.com/design/how-miyamoto-built-i-super-mario-bros-i-legendary-world-1-1); [Eurogamer coverage via SoraNews24](https://soranews24.com/2015/09/09/super-mario-bros-creator-explains-how-and-why-he-designed-world-1-1-of-the-8-bit-classic-%e3%80%90video%e3%80%91/amp/)
- The first enemy was chosen to be the Goomba because a Koopa Troopa's shell mechanic was judged too complex for a first encounter — [Toy People summary](https://www.toy-people.com/en/?p=103730); [Creative Bloq](https://www.creativebloq.com/3d/video-game-design/why-super-mario-bros-is-still-a-fantastic-lesson-in-game-design)
- Mario starts small and gets the mushroom very early in the level, giving immediate payoff — [HotHardware](https://hothardware.com/news/gaming-legend-shigeru-miyamoto-explains-design-philosophy-behind-super-mario-bros-world-1-1)
- Almost every later mechanic in the game is a variation of something introduced in 1-1 — [Wikipedia: World 1-1](https://wikipedia.com/wiki/World_1-1)

**Half-Life 2**
- Game Maker's Toolkit's "Half-Life 2's Invisible Tutorial" argues Valve teaches rules without stating them; the only on-screen text is button prompts for move/jump/shoot — [Amara listing of GMTK video](https://amara.org/v/C3BGB); [TheGamer](https://www.thegamer.com/half-life-does-tutorials-right/)
- The first barnacle eats a crow instead of the player, safely demonstrating the threat — [Game Developer: methods of creating invisible tutorials](https://gamedeveloper.com/design/methods-of-creating-invisible-tutorials)
- Ravenholm visually demonstrates that the Gravity Gun plus sawblades slices zombies, prompting the combo without words — [Game Developer: methods of creating invisible tutorials](https://gamedeveloper.com/design/methods-of-creating-invisible-tutorials)
- GMTK's broader point: if each step is small enough, you can sometimes teach without a tutorial at all — [Game Developer: playful teaching](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials)

**Portal / Portal 2**
- Portal starts the player without the portal gun, teaching movement, travelling through pre-placed portals and putting boxes on buttons before granting the tool — [Game Informer opinion, 2025](https://www.gameinformer.com/opinion/2025/04/22/super-mario-64-and-portal-mastered-the-tutorial-and-modern-games-should-study)
- Portal 2 is praised for tying its tutorial confinement to the story instead of an arbitrary "tutorial level" — [Game Developer: interactive tutorials](https://gamedeveloper.com/design/interactive-tutorials-for-an-interactive-medium)

**Celeste**
- The Prologue teaches jump and climb; the dash is given at the end of the Prologue (seemingly by the bird), during a crumbling-bridge escape — [Celeste wiki](https://celestegame.fandom.com/wiki/Celeste); [Scaling Celeste Mountain II](https://othorizedshogun.github.io/life/2020/08/15/celeste-part-2)
- Chapters teach a mechanic, ramp it up, then end with a "climactic combination" of what was learned — [Primed Pixel: Lessons from Celeste's level design](https://primedpixel.github.io/posts/lessons-ive-learnt-from-celestes-level-design/)
- The music of the Prologue's dash escape is the opening motif of Chapter 7's "Reach for the Summit", so the first lesson foreshadows the final test — [Scaling Celeste Mountain II](https://othorizedshogun.github.io/life/2020/08/15/celeste-part-2)

**Breath of the Wild — Great Plateau**
- Critics widely name it among the best tutorial areas — [Wikipedia: Great Plateau](https://en.wikipedia.org/wiki/Great_Plateau); [GameRant](https://gamerant.com/zelda-breath-of-the-wild-great-plateau-tutorial-introduction-design-effective/)
- GDC 2017 talk "Change and Constant: Breaking Conventions..." described "multiplicative" design (objects react to the player and to each other) — [Engadget](https://www.engadget.com/2017/03/12/breath-of-the-wild-gdc-talk/)
- CEDEC 2017 "Field Level Design" talk (Fujibayashi, Yonezu) explained "triangle" terrain that hides and reveals landmarks to pull curiosity — [Nintendo Life](https://www.nintendolife.com/news/2017/10/zelda_breath_of_the_wilds_ingenious_design_is_all_about_triangles_apparently)
- The Great Plateau was built first, as the culmination of what the team wanted in the game — [Nintendo Everything](https://nintendoeverything.com/zelda-breath-of-the-wild-devs-on-starting-out-with-10-people-showing-miyamoto-the-2d-prototype-great-plateau-made-first-more/)
- Fan analysis puts the plateau at roughly 90 minutes before the whole world opens (unofficial figure) — [saschb2b design tensions](https://saschb2b.github.io/game-mechanics/games/zelda-botw/design-tensions)
- Aonuma said after Skyward Sword he would be "careful" about including too many tutorials — [GameSpot](https://www.gamespot.com/articles/zelda-boss-will-be-careful-about-including-too-many-tutorials/1100-6420542/); [Kotaku](https://kotaku.com/zelda-boss-promises-to-stop-overdoing-tutorials-1591975741)

**Into the Breach**
- Enemies telegraph their moves, so each battle reads as a puzzle; telegraphing also sped up play — [Wikipedia](https://Www.Wikipedia.org/wiki/Into_the_Breach)
- Justin Ma: the team would "sacrifice cool ideas for the sake of clarity every time" — [Game Developer](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
- Matthew Davis's GDC 2019 "Into the Breach Design Postmortem" covers the design process (originally included city building and tech trees, later cut) — [GDC Vault](https://www.gdcvault.com/play/1026333/contactUs); [PC Gamer](https://www.pcgamer.com/into-the-breach-originally-had-city-building-and-tech-trees-creators-reveal)

**Return of the Obra Dinn**
- "A few lean tutorials aside" it refuses to hold your hand; the opening tells the player "decisive information is rare" and that some answers rest on assumptions from partial information — [PC Gamer review](https://www.pcgamer.com/au/return-of-the-obra-dinn-review); [TechRaptor review](https://techraptor.net/content/return-of-the-obra-dinn-review)
- Fates are confirmed in batches of three ("rule of three"), which stops brute-force guessing and acts as delayed feedback — [Film Stories](https://filmstories.co.uk/features/exploring-return-of-the-obra-dinns-rule-of-three/)

**Dead Cells**
- The opening area always starts runs and is not strictly a tutorial, but its first spawns teach attack-dodge-attack patterns — [Digital Trends hands-on](https://digitaltrends.com/gaming/dead-cells-hands-on-review)
- Runes are permanent upgrades that open paths that were blocked earlier (Metroidvania gating across runs) — [Wikipedia](https://en.wikipedia.com/wiki/Dead_Cells)

### Inferences
- Common pattern across Mario, HL2, Portal, Celeste: safe space, then one mechanic, then a low-stakes test, then a combination. Text is limited to raw controls.
- Holding back the signature tool (Portal gun, Celeste dash) and granting it at a dramatic beat makes the tool itself the tutorial's payoff.
- Into the Breach and Obra Dinn show that in systems-heavy games the tutorial burden shifts to readable UI/feedback (telegraphs, batched confirmation) rather than instruction.

### Gaps
- Not verified in this session [general knowledge, unverified]: Hollow Knight's opening has near-zero instruction (control prompts on wall carvings/signs, Elderbug in Dirtmouth, map must be bought from Cornifer); Shadow of the Colossus points the player with a sword light beam and teaches climbing on the first colossus; Vampire Survivors needs only movement input with auto-attacks and layers unlocks via achievement-style "unlock" conditions; Slay the Spire's Neow offers a choice of starting bonus (with more options after reaching the first boss on a prior run) and keyword tooltips on hover; Into the Breach's tutorial is a short optional scripted battle. No primary design-talk sources were found for these.
- Full Game Maker's Toolkit transcripts (e.g., "Can We Make Better Tutorials for Complex Games", "How Nintendo Solved Zelda's Open World Problem") were blocked; their arguments are second-hand here.
- No Mega Crit source on Slay the Spire onboarding; its GDC 2019 talk is about metrics-driven balance — [GDC news](https://gdconf.com/news/learn-slay-spires-successful-metrics-driven-approach-game-balancing-gdc-2019).

## 2. How roguelites teach across runs

### Takeaway
Roguelites spread teaching over many runs: death returns the player to a hub where new systems, NPC dialogue and unlocks arrive a few at a time. Hades is the reference case because each death advances the story and gives an excuse to introduce a new system.

### Cited Findings
- Hades ties narrative hooks to the death-and-rebirth loop; Greg Kasavin says reactivity was a goal so players feel the game is "paying attention" — [Game Developer](https://gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death); [Inlander interview](https://inlander.com/culture/hades-writer-greg-kasavin-on-how-he-made-video-game-deaths-drive-a-feel-good-story-22725237)
- Hades works hard to give the fail state value, where many games treat death as a given — [AV Club](https://www.avclub.com/hades-and-failure)
- Each death returns you to the House of Hades where NPCs have new dialogue — [saschb2b: death as narrative](https://saschb2b.github.io/game-mechanics/games/hades/death-as-narrative)
- Kasavin's GDC 2021 narrative review material — [GDC PDF](https://media.gdcvault.com/GDC+2021/Scott+Parker+GDC+Narrative+Review+2021.pdf)
- Hades made the roguelike genre more accessible — [Vice](https://www.vice.com/en/article/how-hades-made-a-genre-known-for-being-impossibly-hard-accessible)
- Skelly is a training dummy (900 HP, reforms after each "kill") who appears once you buy your first weapon with a Chthonic Key: a practice space introduced at the moment you have something new to practice — [Fextralife wiki](https://hades.wiki.fextralife.com/Skelly)
- House Contractor's project list starts small and grows as you buy projects and progress — [Prima Games](https://primagames.com/gaming/hades-guide-house-of-hades-house-contractor-upgrades/2)
- Counter-example: Hades II (early access) was criticized for little onboarding of new systems such as Hexes — [Digital Trends](https://www.digitaltrends.com/?p=3592802)
- Dead Cells: Runes are permanent and reopen blocked routes, so later runs show new paths — [Wikipedia](https://en.wikipedia.com/wiki/Dead_Cells)

### Inferences
- Pattern: run 1 teaches only combat; each return to the hub adds one system (weapon, mirror, contractor, keepsakes), each fronted by a character who explains it in dialogue. This avoids front-loading and makes explanation part of the reward for dying.
- The Hades II criticism suggests that a sequel or update adding systems still needs per-system introductions.

### Gaps
- Exact Hades unlock order by escape attempt was not found in a primary source.
- No Motion Twin primary source on Dead Cells first-run teaching or blueprint drops (blocked/not found).

## 3. Explaining new unlocks, powers and long-term systems

### Takeaway
Little primary material was retrieved specifically on timers and resources. The strongest supported pattern is to introduce a system at the moment it becomes usable, often through a character (Hades: Skelly, Contractor) or a constrained safe space, and to make information readable at a glance (Into the Breach).

### Cited Findings
- Hades introduces Skelly at the first weapon unlock; the Contractor's options grow over time — [Fextralife](https://hades.wiki.fextralife.com/Skelly); [Prima](https://primagames.com/gaming/hades-guide-house-of-hades-house-contractor-upgrades/2)
- Into the Breach: clarity over cleverness, and the full enemy intent is on screen — [Game Developer](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
- Metroid Prime's upgrades are lost early and regained during exploration, so each re-acquisition reintroduces one power at a time — [Hardcore Gaming 101](https://www.hardcoregaming101.net/metroid-prime/)

### Inferences
- When a mechanic has a clock or resource (timed doors, currency), the clean pattern is: show it once in a safe context, let it run out without severe punishment, then expose it under pressure.

### Gaps
- No sourced case studies found on teaching timers/long-term resource systems specifically (e.g., Dead Cells timed doors, FTL fuel). Suggest a targeted follow-up.

## 4. Recognized anti-patterns

### Takeaway
The most-cited failures are over-explaining and forcing teaching: slow, unskippable openings (Skyward Sword, Twilight Princess), companions repeating advice (Navi, Fi), text-wall popups (Kingdom Hearts III), and long separate tutorials per character (Lunar Knights). Even Nintendo's Zelda producer publicly accepted the criticism.

### Cited Findings
- Skyward Sword is often called the most hand-holding mainline Zelda: "excruciating until you could actually play it" — [Zelda Dungeon: Analyzing handholding](https://www.zeldadungeon.net/?p=10744); [WhatCulture](https://whatculture.com/gaming/10-video-games-that-hold-your-hand-way-too-much)
- Aonuma: with Skyward Sword he "really felt the need to make sure that everyone playing the game understood it", and promised to be careful about too many tutorials — [My Nintendo News](https://mynintendonews.com/2014/06/17/aonuma-promises-to-stop-overdoing-tutorials-in-the-zelda-series/); [GameSpot](https://www.gamespot.com/articles/zelda-boss-will-be-careful-about-including-too-many-tutorials/1100-6420542/)
- Navi repeats the same advice on multiple occasions; Fi prompts dowsing — [WhatCulture](https://whatculture.com/amp/gaming/10-video-games-that-hold-your-hand-way-too-much)
- Twilight Princess is often cited as starting the series' slow openings — [Zelda Dungeon: On Introductions](https://zeldadungeon.net/?p=53615)
- Kingdom Hearts III: tutorial windows with walls of text; Lunar Knights: two long unskippable tutorials, one per character; Final Fantasy XIII: the opposite failure, dropping players in with no explanation — [WhatCulture: 10 worst tutorials](https://whatculture.com/gaming/10-worst-video-game-tutorials-everyone-hated); [CBR](https://www.cbr.com/worst-video-game-tutorial-levels/)
- Japanese developers said players hate tutorials and won't look for them until they absolutely have to — [Automaton (headline)](https://automaton-media.com/en/news/players-hate-them-and-they-wont-even-try-to-look-for-them-until-they-absolutely-have-to-japanese-game-developers-discuss-the-pitfalls-of-tutorials/)
- TV Tropes catalogs "Forced Tutorial" (unskippable tutorials, even for returning players) and "Tutorial Failure" — [Forced Tutorial](https://www.tvtropes.org/pmwiki/pmwiki.php/Main/ForcedTutorial); [Tutorial Failure](https://www.tvtropes.org/pmwiki/pmwiki.php/Main/TutorialFailure)
- PC Gamer opinion: "Tutorials are becoming the bane of my existence" — [PC Gamer](https://pcgamer.com/tutorials-are-becoming-the-bane-of-my-existence)
- Metroid: Other M is criticized for being "too wordy" — [AV Club](https://www.avclub.com/when-metroid-got-too-wordy-for-its-own-good-1798248518)
- Hades II early access: the opposite failure, under-explaining new systems — [Digital Trends](https://www.digitaltrends.com/?p=3592802)

### Inferences
Anti-pattern list (synthesis): (1) unskippable teaching for returning players or on new saves; (2) repeated reminders after the player has shown competence; (3) modal text walls that pause action; (4) teaching a mechanic long before it is needed, so it's forgotten; (5) separate tutorial per character/mode; (6) the opposite failure of zero explanation for non-obvious systems. Most sources are opinion lists, so treat rankings as subjective; the underlying complaints are consistent.

### Gaps
- Could not read the Automaton article body. No sourced example found specifically about tooltips obscuring the action.

## 5. "Overpowered demo" prologues that strip powers

### Takeaway
Metroidvanias often open with full or near-full power and then remove it. This shows what the player is working towards and teaches the controls with a full kit. Symphony of the Night is credited as the first Metroidvania to do it; Metroid Prime justifies the loss in its story. Framing devices that mark the opening as a prologue include a different playable character, a different time period, and an explicit diegetic loss event.

### Cited Findings
- Symphony of the Night opens with a recreation of Rondo of Blood's final boss as Richter (cannot be lost; framed as a past event), then Alucard starts fully equipped before his powers are stripped — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/CastlevaniaSymphonyOFTheNight); [Scanlines: "first Metroidvania to start the player off fully upgraded before stripping them"](https://scanlines.substack.com/p/the-vampire-metroidvania-that-birthed?open=false)
- SotN adds dialogue to the reconstructed fight that the original lacked — [GameRevolution FAQ](https://www.gamerevolution.com/guides/39169-castlevania-symphony-of-the-night-faq-walkthrough)
- Metroid Prime: the frigate Orpheon is a tutorial with upgrades; an explosion during the escape strips Varia, Missiles, Grapple Beam and more, giving in-story justification; powers are regained while exploring — [Hardcore Gaming 101](https://www.hardcoregaming101.net/metroid-prime/); [Wikipedia](https://Wikipedia.com/wiki/Metroid_Prime)
- Across the Metroid series the loss mechanism varies (explosion, parasite, unexplained); a developer said having a parasite take over her suit worked well — [GoNintendo](https://gonintendo.com/comments/13562)
- Prototype (2009) opens with a brief, gory power-fantasy cold open, then jumps back "18 days earlier" to Alex Mercer waking in a morgue — [Cheat CC](https://www.cheatcc.com/?p=56721); [Wikipedia](https://en.wikipedia.com/wiki/Prototype_(series))

### Inferences
- Clear prologue signals: (a) a different character or era (Richter, "18 days earlier"); (b) a scripted, unlosable or cinematic event that removes powers on screen (Death, explosion); (c) title card or chapter number after the loss. The visible loss event is what prevents players from thinking powers will persist.

### Gaps
- God of War II (Kratos drained into mortal form by Zeus' trick around the Colossus of Rhodes) and Prototype's full-power opening: no search results confirmed details [general knowledge, unverified]. SotN's Death taking Alucard's gear is also general knowledge not confirmed in a fetched source.
