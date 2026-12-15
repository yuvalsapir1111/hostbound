# Teaching Gesture-Drawing, Mouse/Touch-Gesture Input and Unusual Control Schemes

Context: HOSTBOUND's host auto-attacks by itself; the player draws gestures over enemies to cast spells (hold to grab, flick to throw, swipe down, circle, zigzag, spiral, rapid clicks). Playtesters did not realize they had to copy the gestures and thought they were controlling the attacks.

Research note: web search worked, but page fetches to nngroup.com, gamedeveloper.com, unrealengine.com, superjumpmagazine.com and blogspot.com were blocked by this session's network settings. Findings below come from search-result summaries of those pages plus reviews, wikis and walkthroughs. Treat quotes as paraphrased summaries unless the source is a primary one.

## 1. How did gesture-casting games teach their gestures?

### Takeaway
The more successful gesture games make the gesture the literal first action: the player has to perform it to move forward (Okami's missing star, Fruit Ninja slicing to play, Arx's demo on demand), and they introduce one gesture at a time. Reviews of almost every gesture-caster (Black & White, Arx Fatalis, Lost Magic, Okami, The Wizards) make the same main complaint: recognition misses inputs or picks the wrong spell. So tolerant recognition, clear feedback and a reference sheet you can open at any time matter as much as the tutorial.

### Cited Findings
**Okami (Celestial Brush)**
- Each new technique is taught in the fiction. The Brush Gods hide in constellations that have missing stars, and the player summons each god by drawing the missing stars with the brush. The constellation is a partial template: the player completes the shape instead of drawing it from memory — [Okami Wiki: Celestial Brush techniques](https://okami.fandom.com/wiki/Celestial_Brush_techniques); [Constellation (wiki mirror)](https://breezewiki.discard.no/okami/wiki/Constellation)
- The first technique (Rejuvenation) needs only one dot: Issun tells you at the top of a hill to draw the missing star, and you "simply dot the left end of the line". Power Slash is taught the same way by filling in a missing dot at Nagi's cave. So the first lesson needs the smallest possible input — [GameRevolution Okami walkthrough](https://www.gamerevolution.com/guides/39198-okami-faq-walkthrough); [River of the Heavens](https://h3ydra1.blogspot.com/2016/02/river-of-heavens.html)
- Okamiden (DS) taught techniques by tracing the whole constellation outline, not just dotting the missing stars (TV Tropes, not an official source) — [TV Tropes: Okamiden](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Okamiden)
- Its spells double as puzzle and traversal tools, so each gesture keeps getting practised outside combat — [Wikipedia: Okami](https://en.wikipedia.org/wiki/%C5%8Ckami); [Pens and Joysticks analysis (via search summary)](https://pensandjoysticks.blogspot.com/2020/04/an-analysis-of-celestial-brush-mechanic.html)
- Criticism: "finicky recognition; one improperly-drawn stroke means redoing an entire sequence" — [Nintendo World Report review](https://nintendoworldreport.com/review/16579)
- On Wii, drawing with the pointer was praised for creating "a tangible connection to the game world" — [University of Arkansas Game Design student post](https://tesseract.uark.edu/?p=13030)

**Arx Fatalis (rune drawing)**
- Each time a new rune is added to the spellbook, the player can open the book and click the rune to watch a demonstration of how to draw it. This is an animated demo you can call up whenever you want, not a single tutorial screen. Players were told to practise until the motion felt natural — [UHS hints: Arx Fatalis](https://www.uhs-hints.com/uhsweb/hints/arxfatal/58)
- Players found that small runes made of short lines were easier to draw, because long lines "are more likely to curve off". That points to tolerance problems on long strokes — [GOG forum: the cosum rune](https://gog.com/forum/arx_fatalis/the_cosum_rune)
- Being hit while casting breaks concentration and forces the player to redraw from scratch. That punishment made the system feel clumsy in combat — [UHS hints](https://www.uhs-hints.com/uhsweb/hints/arxfatal/58)
- Reception was mixed. GameSpot user reviews called it "clumsy when it was most important" and said the innovation was "not exactly successful, due to design oversights", while a retrospective praised the challenge — [GameSpot user review](https://www.gamespot.com/arx-fatalis/user-reviews/2200-81857/); [GameBanshee retrospective](https://gamebanshee.com/k8x4c)
- A hobbyist recreated the system with the $1 gesture recognizer using simple shapes (triangle, square, circle, line) — [Unity discussions: Arx Fatalis casting system](https://discussions.unity.com/t/arx-fatalis-casting-system/432935)

**Black & White (Lionhead)**
- The whole game is played through an on-screen hand, with the goal of a UI "free of icons, buttons, and panels". Miracles are cast by drawing symbols on the ground, for example W-shaped for water, rapid up-and-down for fireball, a heart for heal — [Wikipedia: Black & White](https://wikipedia.com/wiki/Black_%26_White_(game)); [Salon 2001](https://www.salon.com/2001/04/10/black_and_white/)
- Recognition was the main complaint: it "very easily ignores you or selects the wrong spell, unless you time your drawing perfectly", and frame hitches broke gestures. PC Gamer called the interface "a bit cumbersome" — [GameSpot user review](https://www.gamespot.com/black-and-white/user-reviews/2200-238410/); [PC Gamer Reinstall](https://www.pcgamer.com/reinstall-black-and-white/2)
- The sequel was reportedly simplified to be friendlier to users — [HEXUS B&W2 review](https://hexus.net/gaming/reviews/pc/3859-black-white-2/?page=3)

**Lost Magic (DS)**
- Drawing more accurately makes spells stronger or crit: "drawing clear, tight runes earns critical hits", "the more accurate your rune is the more powerful the spell". Accuracy is rewarded, but sloppy drawing still casts — [GameRevolution review](https://www.gamerevolution.com/review/37102-lostmagic-review); [N-Europe review](https://n-europe.com/reviews/lost-magic)
- Learned spells can be shown on the top screen at any time by pressing L. This is a quick-reference card you can call up during play — [GamesRadar review](https://www.gamesradar.com/lost-magic-review/)
- Recognition problems: RPGFan's reviewer had the level-one water rune repeatedly misread as dark or wind. GamesRadar's verdict headline was "Learning curve is too intense" — [RPGFan](https://www.rpgfan.com/review/lostmagic/); [GamesRadar](https://www.gamesradar.com/au/lost-magic-review/)

**The Wizards (VR, Carbon Studio)**
- Six basic spells, each tied to one gesture. Earlier prototypes cast with trigger presses before the studio moved to full gestures. The designer called the casting system one of the hardest parts of the project — [Tom's Hardware](https://www.tomshardware.com/news/the-wizards-vr-carbon-studio,33450.html); [PCGamesN](https://www.pcgamesn.com/the-wizards/the-wizards-unreal-engine-4)
- The tutorial starts automatically and teaches only two spells first (fireball, frozen arrow). Reviewers noted that missed detections are "harmless in training but a real problem in combat" — [Skarredghost review](https://skarredghost.com/2017/08/03/wizards-review-entertaining-vr-spellcaster-game-early-access/)
- Game Developer published "Conjuring a gestural spellcasting system for VR", and Unreal ran "How The Wizards perfected the art of throwing fireballs". Both were blocked from fetch (see Gaps) — [Game Developer](https://gamedeveloper.com/design/conjuring-a-gestural-spellcasting-system-for-vr); [Unreal Engine interview](https://www.unrealengine.com/developer-interviews/how-the-wizards-perfected-the-art-of-throwing-fireballs)

**Magicka**
- The game gives players almost their whole arsenal in the first few minutes of the tutorial dungeon. A Magick found on a bookshelf is required to finish the tutorial. Reviewers called the combinations "staggering" and the controls complicated — [GamingNexus](https://www.gamingnexus.com/Article/Magicka/Item2978.aspx); [GameSpot hands-on](https://www.gamespot.com/articles/magicka-hands-on/1100-6285474/); [PC Gamer Magicka 2 preview](https://www.pcgamer.com/au/magicka-2-preview-its-still-fun-but-hard-to-control-a-wizard)

**Infinity Blade (swipe combat)**
- Parrying is a directional swipe that intercepts the attack (enemy attacks from the left, you swipe left), timed about a second before impact. The first few battles drip-feed a short tutorial: dodge, parry, special attack, combos, magic. Infinity Blade III teaches through a story scene — [Kotaku guide](https://kotaku.com/a-guide-to-delivering-infinity-blade-smack-downs-5714697); [Gamezebo walkthrough](https://www.gamezebo.com/walkthroughs/infinity-blade-walkthrough/)
- Enemies broadcast attacks through body-language "tells" that the player learns to answer, so the enemy itself prompts the gesture — [Infinity Blade III official page](https://www.epicgames.com/infinityblade/en-US/game-info/infinity-blade-iii); [Tom's Guide review](https://www.tomsguide.com/us/review-infinity-blade-iii,review-1907.html)
- Infinity Blade III, like Infinity Blade II with its left/right arrows at the bottom of the screen, moved dodge to on-screen side buttons. Some inputs work better as visible buttons than as hidden gestures — [Kotaku IB2](https://kotaku.com/how-to-succeed-at-infinity-blade-ii-5870398)

**Fruit Ninja**
- The core rule fits in one line: "slice fruit, don't slice bombs". The 2014 redesign added a "new intuitive menu flow that showcases the action" plus that tip — [App Store listing](https://apps.apple.com/app/fruit-ninja/id403858572); [iClarified](https://www.iclarified.com/44348/fruit-ninja-game-gets-completed-redesigned-with-new-characters-powers-menus-more)
- Fruit Ninja Frenzy's quick-start tutorial has you practise swiping fruit first. The menu then lets you "slice on 'Play'" to start, so menu navigation uses the core gesture too — [Gamezebo Frenzy walkthrough](https://www.gamezebo.com/walkthroughs/fruit-ninja-frenzy-walkthrough/)
- Super Fruit Ninja (Vision Pro) kept the classic "flying menu" home screen as a familiar, welcoming way in — [Apple Developer news](https://developer.apple.com/news/?id=455tez3y)

**Harry Potter and the Half-Blood Prince (Wii)**
- The simplest spell is a flick of the Remote, and more powerful spells use directional gestures (up/down/left/right), so the gesture set is ordered from easiest to hardest. Headless Nick gives clues and tips. Reviews ranged from "some of the best Wii gesture-based action" (Empire) to dismissive — [Nintendo Life](https://www.nintendolife.com/reviews/2009/07/harry_potter_and_the_half_blood_prince_wii); [Empire](https://www.empireonline.com/gaming/reviews/harry-potter-half-blood-prince-review-2/); [Nintendo.com listing](https://www.nintendo.com/en-za/Games/Wii/Harry-Potter-and-the-Half-Blood-Prince-281485.html)

### Inferences
- **Start with a partial template the player completes (Okami).** For HOSTBOUND, the first spell lesson could show a dotted, glowing outline of the gesture over a frozen enemy. The player traces it and the spell fires. Okami's first lesson is a single dot; HOSTBOUND's equivalent is "hold on the enemy" (grab), its simplest gesture.
- **One gesture per lesson, simplest first (Okami, The Wizards' 2 of 6, Harry Potter's flick-first).** Magicka's "everything at once" was the thing reviewers called staggering.
- **Keep an always-available reference (Arx spellbook demos, Lost Magic's L-button sheet).** A pause or hover card showing each gesture's animated stroke over a sample enemy.
- **Accuracy should scale power, not decide whether the spell casts (Lost Magic).** That keeps the input forgiving while still rewarding skill.
- **Don't punish interrupted casts in the middle of combat (Arx lesson).** HOSTBOUND's auto-attack combat is fast, so a missed gesture should cost little.
- **The enemy can prompt the gesture (Infinity Blade tells).** For example, a stunned enemy flashes a circle glyph, or a charging enemy shows a "flick" arrow.

### Gaps
- No primary developer postmortems were retrieved for Black & White's gesture tutorial, Okami's recognition tuning or The Wizards' tutorial. The Game Developer and Unreal articles exist but could not be fetched.
- No information was found on Scribblenauts, Drawn to Life or specific mobile "draw to cast" titles (searches were not run because of the budget). Their teaching methods are undocumented here.
- Okamiden's tracing detail comes from TV Tropes only.

## 2. How do games make clear what the player controls versus what is automatic?

### Takeaway
Little documented research covers this. The available sources suggest auto-attack games rely on making automatic actions look clearly automatic (fixed cadence, clear targeting rules) and on keeping the player's one input highly visible and responsive. Auto-battlers that fail on agency are the ones where players can't see how their input affected the result.

### Cited Findings
- Vampire Survivors' sub-genre is built on the premise that players only move, while their characters attack automatically — [Epic Games Store: how Vampire Survivors built the genre](https://store.epicgames.com/news/vampire-survivors-built-genre-autoshooter-bullet-heaven); [Giant Bomb](https://giantbomb.com/wiki/Games/Vampire_Survivors)
- Design guidance for auto-attack games: give each weapon a clear targeting rule, attack cadence, range and effect shape. If players can't tell where to move, improve tells and attack timing. (This is an AI-tools vendor blog, so low authority) — [Seeles design guide](https://www.seeles.ai/resources/blogs/how-to-build-automatic-attacks-for-an-original-game-inspired-by-vampire-survivors-with-ai)
- One Btn Bosses: the weapon auto-fires and the player's single button only switches orbit direction. Reviewers credited clear telegraphs for keeping a heavily limited input readable — [Engadget](https://www.engadget.com/gaming/pc/one-btn-bosses-gets-a-ton-of-mileage-from-single-button-gameplay-140025604.html)
- Gratuitous Space Battles gives the player no control in combat, and the design is built openly around that limit — [Game Developer: When choice is bad](https://gamedeveloper.com/design/when-choice-is-bad-finding-the-sweet-spot-for-player-agency)
- Auto-battler players complain when the options available don't seem to shape the result (anecdotal) — [itch.io comment](https://itch.io/post/12278341); [itch.io comment](https://itch.io/post/3643658)
- Black & White made the hand the only interface, with no icons, buttons or panels. The player always knows the hand is them and the creature/villagers are not, because the cursor is a diegetic avatar — [Wikipedia: Black & White](https://wikipedia.com/wiki/Black_%26_White_(game))

### Inferences
- HOSTBOUND's confusion ("I control the attacks") is predictable. Auto-attacks happen right under the cursor, where the player is drawing, so they look like responses to clicks. Possible fixes:
  - Make the host's auto-attacks visibly unconnected to input. Use a steady cadence that runs even with hands off the mouse. A very early beat could be "take your hand off the mouse and watch the host fight on its own".
  - Give the player's cursor its own diegetic identity, like Black & White's hand (e.g. the "eyed caster" hand or eye), separate from the host. Everything the cursor does should look and sound like spellcasting (glow trail, rune sound), never like a weapon swing.
  - Make casting outputs look completely different from auto-attacks (colour, VFX family, damage numbers) so cause and effect are attributable.
  - Tell the player outright: "Your host fights on its own. You are the caster." Pair that line with a moment where the host is shown fighting with no input.

### Gaps
- No studies or postmortems were found on how players learn that movement or casting is their only input in auto-attack games. The guidance above is inferred.

## 3. Gesture recognition feedback: traced paths, ghost demos, forgiving recognition, failure feedback, practice

### Takeaway
Template-matching recognizers ($1 family) are accurate enough to be forgiving. The bigger risk is opaque failure. Always draw the player's stroke back to them, show the target ghost alongside it, and turn misses into information instead of silence.

### Cited Findings
- The $1 Unistroke Recognizer (Wobbrock et al.) is about 100 lines of code. It picks the stored template with the smallest distance and reaches over 97% accuracy with 1 template per gesture and 99% with 3 or more. Adding several templates per gesture (e.g. different players' versions) improves tolerance cheaply — [Microsoft Research: $1 Recognizer](https://www.microsoft.com/en-us/research/?p=304202)
- Mr. Spiff's Revenge, an early game using $1, won the 2008 Dr. Dobb's Challenge. Judges liked how it used gestures — [UW UIST paper](https://faculty.washington.edu/wobbrock/pubs/uist-24.pdf)
- In games, recognition must not stall or disrupt other game tasks — [UCF paper (Taranta)](https://www.eecs.ucf.edu/~jjl/pubs/195_202_taranta.pdf)
- An overlay trail of the stroke gives "important feedback about how well the user is entering commands" and helps them learn (Blender unistroke prototype) — [Blender bf-committers](https://lists.blender.org/pipermail/bf-committers/2012-November/038176.html)
- Recognition failures were the most common complaint across Black & White, Arx, Lost Magic, Okami and The Wizards (see Q1 citations). Lost Magic's specific failure was confusing two similar runes (water read as dark/wind), which shows the cost of gestures that look alike — [RPGFan](https://www.rpgfan.com/review/lostmagic/)
- Black & White gestures failed when frames hitched. Timing sensitivity is a real failure mode — [GameSpot user review](https://www.gamespot.com/black-and-white/user-reviews/2200-238410/)
- Arx: long strokes drift and short strokes were easier — [GOG forum](https://gog.com/forum/arx_fatalis/the_cosum_rune)

### Inferences
- **Choose the gesture set to minimise confusion.** HOSTBOUND's set (hold, flick, swipe down, circle, zigzag, spiral, rapid clicks) mixes discrete gestures (hold, clicks, flick) with shape gestures (circle, zigzag, spiral). Circle and spiral are the risky pair, similar to Lost Magic's water/dark. Consider separating them by size or turn count, or by rejecting ties between close scores.
- **Feedback stack:**
  1. Live glowing trail under the cursor while drawing.
  2. On release, snap or morph the trail into the recognized glyph (success).
  3. On a near-miss, show the player's trail beside the closest template ghost and say e.g. "Almost a Circle — close the loop".
  4. On a total miss, the trail fizzles with a distinct sound so the player learns the input was registered but not recognized.
- **Practice mode:** a dummy enemy with an onion-skin ghost of the gesture looping over it (Arx-style demo on demand). Grade with Lost Magic-style accuracy tiers.
- **Tolerance knobs:** several templates per gesture, recognition that ignores scale and rotation where sensible, no timing dependence, and a lower acceptance threshold early in the game.

### Gaps
- Fetching game-specific tuning data (thresholds, rates of misrecognized input) was not possible. No source documented A/B results for ghost demos versus static diagrams.

## 4. Mobile UX research on teaching touch gestures

### Takeaway
Gestures can't be seen, so users won't try them unless taught. But front-loaded tutorials and coach marks perform poorly. Teach one gesture at a time, in context, at the moment it is needed. Show hint motion once or twice, and dismiss it when the user performs the gesture. Apple warns that floating hands and bouncing arrows can turn into "follow the pointer" without real learning.

### Cited Findings
- NN/g mobile tutorial study: 70 participants. The group that read tutorials had 91% task success versus 94% for the group that skipped. Tutorial readers rated tasks harder (4.92 vs 5.49 on a 7-point scale), with no meaningful time difference. NN/g suggests tutorials can make apps seem overly complicated — [NN/g: Mobile Tutorials](https://www.nngroup.com/articles/mobile-tutorials/)
- NN/g on instructional overlays/coach marks: focus on one interaction rather than explaining every UI area (stacked tips strain short-term memory and make the app seem daunting). Coach marks should look clearly different from real controls. Styling hidden-gesture features the same as coach marks blurs instruction and feature — [NN/g: Mobile Instructional Overlay](https://www.nngroup.com/articles/mobile-instructional-overlay/)
- Unlike visible controls, gestures are hidden, and users won't try them unless they already know they exist — [UX Planet: Communicating hidden gestures](https://uxplanet.org/how-to-communicate-hidden-gestures-in-mobile-app-e55397f4006b)
- Material Design gesture education: use "hint motion" that previews the result of the gesture. The indicator should pause and then disappear once the gesture is detected. Show most prompts only once. For critical gestures, show them up to twice, in separate sessions — [Material Design: Gesture education](https://m1.material.io/growth-communications/gesture-education.html)
- Pudding Monsters: when a player idles on a new scenario, an animated hand appears and demonstrates the slide. The hint is triggered by inactivity — [UX Planet](https://uxplanet.org/how-to-communicate-hidden-gestures-in-mobile-app-e55397f4006b)
- Apple WWDC 2017 "Onboarding for games" (session 811): one of the least effective ways to teach is a bouncing arrow, because people "play tap the pointing arrow game and not learning". The same applies to a floating hand — [Apple WWDC17 session 811](https://developer.apple.com/videos/play/wwdc2017/811); see also [Apple: Onboarding for Games](https://developer.apple.com/app-store/onboarding-for-games/)
- Apple HIG: onboarding should be fast, fun and optional. When it is quick and entertaining, people are more likely to finish it — [Apple HIG: Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding.md)
- Teach in context instead of through a mandatory multi-step walkthrough. Showcase the primary feature and let secondary features be discovered over time — [UX Planet: Interact, don't tell](https://uxplanet.org/mobile-onboarding-interact-don-t-tell-f0c35da2b2b4); [Smashing Magazine: Rethinking mobile tutorials](https://www.smashingmagazine.com/2014/04/rethinking-mobile-tutorials-which-patterns-really-work/)
- Research: in an AR-gesture study, novices struggled to discover the right gestures, and that caused most errors — [SFU (Khurana et al., IMWUT 2023)](https://hci.cs.sfu.ca/KhuranaIMWUT23.pdf)
- Roblox's onboarding guide and a PocketGamer.biz FTUE article are further practitioner references (not fetched) — [Roblox onboarding techniques](https://create.roblox.com/docs/en-us/production/game-design/onboarding-techniques); [PocketGamer.biz FTUE](https://www.pocketgamer.biz/first-impressions-count-creating-the-ultimate-first-time-user-experience)

### Inferences
- Apple's warning explains HOSTBOUND's playtest failure: if a demo hand just "plays" near the enemy, players may watch it, not realize they must reproduce it, and treat the auto-attack as the result. Fixes:
  - **Gate on the input.** Freeze or slow time until the player performs the gesture. The demo loops as a ghost over the target, and progress happens only when the player's own trail matches. Okami's missing star works this way.
  - **Make the hint visibly different from the player's input.** Use a translucent ghost or dotted path in another colour, per NN/g's "distinct from real controls" rule. The player's own trail should be solid and bright.
  - **Prompt in words that say "copy":** "Trace this rune over the enemy".
  - **Hint motion on inactivity (Pudding Monsters), removed on success (Material).** Bring the hint back only after N failed or idle seconds.
  - **One spell per encounter, introduced when needed.** Avoid a front-loaded 7-gesture tutorial (NN/g 91% vs 94%).

### Gaps
- Full NN/g article text could not be fetched (domain blocked), so the numbers above come from search summaries of the articles. Check them against the originals before quoting.
- No quantitative data was found comparing animated-hand hints with gated tracing.
