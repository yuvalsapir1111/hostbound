# Core Principles and Theory of Video Game Tutorial / Onboarding Design

Research note: in this session, WebFetch could not reach any host (grail.cs.washington.edu, engadget.com and acagamic.com all failed DNS resolution under the session's network policy). Everything below comes from search-result text: abstracts, snippets and secondary summaries of primary sources. Where a claim rests only on a secondary write-up, the note says so. Primary documents are linked so the writer can check them.

## 1. Widely cited principles (learn by doing, one concept at a time, show don't tell, safe practice, just-in-time, scaffolding, kishōtenketsu / World 1-1)

### Takeaway
Experts and research agree on a small set of rules:
- Teach by having players act, toward a goal they care about right now.
- Introduce one mechanic or pattern at a time, and spread new mechanics across the whole game rather than front-loading them.
- Demonstrate threats and mechanics in a safe space before testing them.
- Use level structure (Nintendo's four-beat kishōtenketsu) to introduce, develop, twist and conclude each mechanic.

### Cited Findings
**Learn by doing, in a meaningful context (Hodent)**
- Hodent writes that retention is stronger when players learn by doing in a meaningful context than when they read tutorial text first. She suggests placing players in a situation where they must perform the new action to reach an immediate goal. — [Celia Hodent, "Cognitive Psychology Applied to UX in Video Games"](https://celiahodent.com/cognitive-psychology-applied-to-user-experience-in-video-games/)
- In her GDC16 slides, "learning by doing" means deeper processing when it happens in context, and "meaning" adds motivation. Meaning is defined as something that matters to the player right now, for their own goal. Her example is an early Fortnite tutorial (door / crafting) where the player must perform the task. — [Hodent GDC 2016 slides, "The Gamer's Brain Part 2: UX of Onboarding"](https://media.gdcvault.com/gdc2016/Presentations/Hodent_Celia_TheGamersBrain.pdf); [celiahodent.com write-up](https://celiahodent.com/gamers-brain-ux-onboarding/)
- Hodent notes that learning by doing is among the most effective approaches, yet developers "still often rely on tutorial text." — [celiahodent.com GDC16 write-up](https://celiahodent.com/gamers-brain-ux-onboarding/)

**One concept at a time; pace new patterns (Koster, Fan)**
- Koster's *A Theory of Fun* frames fun as coming from learning and mastering patterns. Challenge should sit slightly beyond the player's current skill. Patterns introduced too slowly feel "too repetitive," too quickly "it got too hard too fast," and with no discernible pattern the game feels "too hard." — [Koster summary, Bumbling Through Dungeons](https://bumblingthroughdungeons.com/theory-fun-game-design-raph-koster/); [Theory of Fun slides (SlideShare)](https://www.slideshare.net/cbee48/theory-of-fun) (secondary summaries)
- In a Nov 2025 blog post, Koster advises varying intensity and pressure, giving players a chance to practice, and offering moments to be tested. He adds that a game is fun "until it's predictable." — [Raph Koster's blog (via Goodreads mirror)](https://www.goodreads.com/author/show/10980.Raph_Koster/blog?page=1)
- George Fan (Plants vs. Zombies, GDC 2012) presented 10 techniques for teaching mechanics. As summarized by others:
  - make the tutorial part of the game rather than a separate menu item;
  - let players do rather than read (level 1 shows peashooters firing at zombies with no text);
  - hand out new tools and mechanics slowly across many levels;
  - use visuals and few words;
  - make threats readable before making them difficult;
  - teach one useful decision at a time.

  Sources: [GDC Vault listing](https://www.gdcvault.com/play/1015541/How-I-Got-My-Mom); [Game Developer video post](https://www.gamedeveloper.com/design/video-how-i-got-my-mom-to-play-through-i-plants-vs-zombies-i-); [Elena Berman summary](https://elena-berman.medium.com/tutorial-in-games-learning-from-plants-vs-zombies-70c0c53b8bca); [gamedesign.gg summary](https://gamedesign.gg/watch/plants-vs-zombies-onboarding/)
- PopCap found that teaching the basics works much better when stretched over many missions. — [wnhub summary of PopCap tips](https://wnhub.io/news/other/item-5168) (secondary)

**Show, don't tell; safe demonstration (Half-Life 2, GMTK)**
- Game Maker's Toolkit episode "Half-Life 2's Invisible Tutorial" (S01E04, 26 Jan 2015) asks how Half-Life 2 teaches without tutorials. — [TheTVDB episode listing](https://thetvdb.com/series/game-makers-toolkit/allseasons/official)
- The "demonstrative method": the first barnacle in Half-Life 2 eats a crow instead of the player, safely showing how barnacles behave. "To most players, this tutorial will remain completely invisible." — [Game Developer, "Methods of creating invisible tutorials"](https://www.gamedeveloper.com/design/methods-of-creating-invisible-tutorials)
- Per a summary of the GMTK episode, every Half-Life 2 enemy is shown to the player in a safe place on first appearance. One early example is escaping Barney's locker room by moving a box and climbing through a window. — [NamuWiki GMTK episode summary](https://en.namu.wiki/w/Game%20Maker's%20Toolkit/%EC%97%90%ED%94%BC%EC%86%8C%EB%93%9C) (secondary; not verified against the video)
- "Skill gates" are level elements that block progress until a skill is learned, so teaching happens inside the level rather than in a UI overlay. — [Game Developer, "Methods of creating invisible tutorials"](https://www.gamedeveloper.com/design/methods-of-creating-invisible-tutorials)

**Kishōtenketsu (Super Mario 3D Land / 3D World, Koichi Hayashida)**
- Mario 3D World levels follow four beats: introduction, development, twist, conclusion. Director Koichi Hayashida says this is based on kishōtenketsu, the four-act structure of Chinese/Japanese four-line poems and four-panel comics. — [MCV/GMTK coverage](https://www.mcvuk.com/development/video-nintendos-level-design-secrets-in-four-steps); [Engadget](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/); [Nintendo Life](https://www.nintendolife.com/news/2015/03/video_nintendos_four_step_stage_design_is_why_you_love_super_mario_games_so_much)
- Hayashida described the approach in a Gamasutra interview, and it was already in use for Super Mario 3D Land. Mark Brown's analysis credits it with mechanics being introduced, developed, then changed, so each level keeps teaching new problem-solving. — [Kotaku, "What made Super Mario 3D World so great"](https://kotaku.com/what-made-super-mario-3d-world-so-great-1691916400); [Nintendo Life on Hayashida's 3D Land inspirations](https://www.nintendolife.com/news/2012/04/super_mario_3d_land_director_shares_level_design_inspirations)
- Related: "Captain Toad and the core of Nintendo game design." — [Game Developer](https://gamedeveloper.com/design/captain-toad-and-the-core-of-nintendo-game-design)

**World 1-1 (Super Mario Bros., Miyamoto & Tezuka, Eurogamer 2015)**
- **Goomba over Koopa:** the Koopa Troopa was dropped as the first enemy because jumping on it and then kicking it was too hard. The simpler Goomba was created instead.
- **Start small:** the team started the player as small Mario so that becoming big Mario would feel satisfying. A "suspicious mushroom" was chosen because it would be understood worldwide.
- **The first mushroom:** players often try to jump over it because it looks like an enemy, but the overhead blocks and the pipe make them touch it and discover it is a power-up.
- **The hole:** Miyamoto: "We added a hole that you'll need to speed up for and then jump."

Sources (all secondary reports of the Eurogamer video): [GameRevolution](https://www.gamerevolution.com/originals/362525-perfect-level-super-mario-bros-world-1-1-changed-everything); [AV Club](https://www.avclub.com/shigeru-miyamoto-explains-the-making-of-super-mario-bro-1798284041); [SoraNews24](https://soranews24.com/2015/09/09/super-mario-bros-creator-explains-how-and-why-he-designed-world-1-1-of-the-8-bit-classic-%E3%80%90video%E3%80%91/); [Wikipedia: World 1-1](https://en.wikipedia.org/wiki/World_1-1)

**Skill atoms and skill chains (Dan Cook, Lost Garden)**
- A skill atom is a single learning loop: action, simulation, feedback, then an updated mental model. Atoms link into a directed graph called a skill chain. Later skills depend on earlier ones and "mastery flows down the chain": if players are blocked early, they never reach later atoms. — [Dan Cook, "The Chemistry of Game Design" (Lost Garden)](https://lostgarden.com/2007/07/19/the-chemistry-of-game-design/); [Gamasutra/Game Developer reprint](https://www.gamedeveloper.com/design/the-chemistry-of-game-design)
- With skill chains, "you can always hook up logging software and observe where atoms light up and where they burn out." Cook calls the model most useful as an analytic tool during iterative development. — [Lost Garden](https://lostgarden.com/2007/07/19/the-chemistry-of-game-design/); [Project Horseshoe 2007 slides post](https://lostgarden.com/2007/11/17/project-horseshoe-2007-slides-smashing-the-game-design-atom/comment-page-1/)
- A Project Horseshoe 2008 group applied skill atoms to a prototype and found they "brought a large amount of clarity" to critique. — [Project Horseshoe 2008 report, section 5](https://www.projecthorseshoe.com/reports/ph08/ph08r5.htm)

**Playtest-driven tutorials (Valve, Portal)**
- Valve playtested Portal from the first week. Kim Swift and Erik Wolpaw called playtesting "the most important thing" they did, meaning they sat and watched people play.
- The original opening cell used a force field. Players didn't understand why they couldn't leave and got frustrated, so it was replaced with glass walls, which also shaped the clinical art direction.
- About a year in, playtesters said things like "that was a great tutorial, I can't wait to play the actual game." This prompted rethinking the pacing.

Sources: [Valve GDC 2008 Portal post-mortem slides](https://cdn.akamai.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf); [Game Developer, "Best of GDC: The Secrets of Portal's Huge Success"](https://www.gamedeveloper.com/game-platforms/best-of-gdc-the-secrets-of-i-portal-i-s-huge-success); [Valve GDC 2006 HL2 design process](https://cdn.cloudflare.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)

### Inferences
- The sources converge on a single template for each mechanic:
  1. Introduce it in a safe space, ideally by demonstration (barnacle eats crow).
  2. Let the player perform it toward an immediate goal (Hodent).
  3. Develop it with harder variations.
  4. Twist it by combining it with something else.
  5. Conclude with a test.

  This is kishōtenketsu applied to a skill atom.
- The Portal "great tutorial, can't wait to play the actual game" feedback suggests a tutorial that is good but feels separate from the real game is itself a failure mode. Teaching should feel like the game.

### Gaps
- I could not find a primary source confirming the popular claim that Portal used "one new concept per test chamber." It is widely repeated but unverified here.
- I could not find a reliable primary source linking Breath of the Wild's Great Plateau design to a Nintendo statement. Critics praise it, and Polygon's Ryan Gilliam called it "the best tutorial ever made" ([Wikipedia: Great Plateau](https://en.wikipedia.org/wiki/Great_Plateau)). Fujibayashi's stated priority is making the game's fundamental rule set absolutely clear ([Wikipedia](https://en.wikipedia.org/wiki/Hidemaro_Fujibayashi)), but no source shown connects that to the Plateau. His GDC 2017 talk "Change and Constant" ([GDC Vault](https://www.gdcvault.com/play/1024562/Change-and-Constant-Breaking-Conventions)) may cover it, but the listing does not say so.
- Jesse Schell's (*The Art of Game Design*) specific tutorial guidance was not found in search results.

## 2. What GDC talks and well-known designers say

### Takeaway
The best-documented designer guidance comes from five sources:
- Hodent: cognitive load, attention, learning by doing, an onboarding plan from pre-production.
- George Fan / PopCap: 10 techniques, few words, spread teaching out.
- Dan Cook: skill atoms as an analytics and design model.
- Ernest Adams: a list of tutorial anti-patterns.
- Valve: playtest from day one.

Academic work (Andersen et al., CHI 2012) adds the key empirical caveat: tutorials only measurably pay off in complex games.

### Cited Findings
**Hodent (Epic / Fortnite UX director, *The Gamer's Brain*)**
- **Plan early:** many designers start onboarding too late, so it becomes an afterthought. Have an onboarding plan in pre-production or at the start of production. — [Acagamic newsletter summary of Hodent interview](https://acagamic.com/newsletter/2023/04/04/dont-spook-the-newbies-unveiling-5-proven-game-onboarding-techniques/) (secondary)
- **Prioritize:** list everything players must learn, rank it, and assess each feature from the player's point of view before deciding the order of onboarding. — [Hodent GDC 2016 slides](https://media.gdcvault.com/gdc2016/Presentations/Hodent_Celia_TheGamersBrain.pdf); [celiahodent.com](https://celiahodent.com/gamers-brain-ux-onboarding/)
- **Manage load:** all mental processes draw on a shared pool of attention, so manage the load the game puts on players, especially during onboarding.
- **Reduce memory demands:** cut what players must hold in memory (mechanics, controls, objectives) and give frequent reminders. Prioritize what to teach and spread learning over time.

  Sources for both: [Hodent, Cognitive Psychology Applied to UX](https://celiahodent.com/cognitive-psychology-applied-to-user-experience-in-video-games/)
- **Working memory:** learning suffers when a task needs more resources than working memory can supply. — [Hodent GDC16 slides](https://media.gdcvault.com/gdc2016/Presentations/Hodent_Celia_TheGamersBrain.pdf)
- **Spacing:** a third-party book summary says *The Gamer's Brain* describes the spacing effect (information reinforced over time) as something that should shape level design and onboarding. — [SoBrief summary](https://sobrief.com/books/the-gamers-brain) (secondary; not verified against the book)

**George Fan (PopCap), GDC 2012 "How I Got My Mom to Play Through Plants vs. Zombies"**
- 10 techniques for teaching mechanics, using PvZ examples. — [GDC Vault](https://www.gdcvault.com/play/1015541/How-I-Got-My-Mom)
- No more than about eight words on screen at once. Players forget most tutorial information once play begins. — [Game Developer, "Playful Teaching"](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials) (reported attribution to Fan)
- Teach inside the game's systems rather than through a condescending separate tutorial. — [Game Developer video post](https://www.gamedeveloper.com/design/video-how-i-plants-vs-zombies-i-designer-got-his-mom-to-play); [Juha-Matti Santala notes](https://notes.hamatti.org/sources/talks/how-i-got-my-mom-to-play-through-plants-vs.-zombies)

**Soren Johnson (Civilization IV lead)**
- Forced, all-at-once tutorials can rob players of discovery. Civ V's context-dependent tutorials are a good model. — [Game Developer, "The art of the tutorial: When to hold a player's hand, when to let it go"](https://www.gamedeveloper.com/design/the-art-of-the-tutorial-when-to-hold-a-player-s-hand-when-to-let-it-go)

**Ernest Adams, "The Designer's Notebook: Eight Ways To Make a Bad Tutorial" (June 2011)**

A satirical list of anti-patterns. Each one, inverted, is a rule:
- Forcing the tutorial, including on every restart → let players skip it and never repeat it on restart.
- Making the player read a lot → keep text short.
- Naming a button without identifying it clearly → always show the actual control.
- Forcing completion of the whole tutorial, as if a failed player means a failed tutorial → let players leave it, and treat their failures as the tutorial's failures.
- Having no tutorial because "it's obvious" → don't assume obviousness.

Sources: [Game Developer](https://www.gamedeveloper.com/design/the-designer-s-notebook-eight-ways-to-make-a-bad-tutorial); [Designer's Notebook index](https://www.designersnotebook.com/Columns/columns.htm). A third-party review recasts the list as advice: offer a skip option and test with a complete novice. — [Ark of Chronos blog, 2011](http://arkofchronos.blogspot.com/2011/) (secondary)

**Empirical: Andersen, O'Rourke, Liu, Snider, Lowdermilk, Truong, Cooper, Popović, "The Impact of Tutorials on Games of Varying Complexity" (CHI 2012, pp. 59–68, Best Paper Honorable Mention)**
- **Scale:** eight tutorial designs tested via A/B tests across three games (Refraction, Hello Worlds, Foldit), with more than 45,000 players.
- **Complexity matters:** tutorials raised play time by up to 29% in the most complex game (Foldit) but did not meaningfully improve engagement in the two simpler games. The authors conclude tutorials may not be worth the investment for games whose mechanics players can work out by experimenting.
- **Context:** context-sensitive (just-in-time) tutorials beat context-insensitive, manual-style up-front ones in Foldit.
- **On-demand help:**
  - In Foldit it improved engagement; a thesis summary says about a 12% increase in play time.
  - In Hello Worlds it had no effect.
  - In Refraction it hurt: players with on-demand help completed 12% fewer levels and played about 15% less.
  - Caveat: only about 31% of players ever used the help button.

Sources: [UW project page](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/); [paper PDF](https://grail.cs.washington.edu/wp-content/uploads/2015/08/andersen2012tio.pdf); [ResearchGate](https://www.researchgate.net/publication/254005149_The_Impact_of_Tutorials_on_Games_of_Varying_Complexity); [UC Santa Cruz thesis summary](https://escholarship.org/content/qt5g2537gv/qt5g2537gv.pdf?v=lg). The 12% figures come partly from secondary summaries, and "12%" appears for both Foldit and Refraction, so check the PDF before quoting.

**Related academic work**
- Data-driven, multidimensional hint design. — [Wauck & Fu, IUI 2017](https://www.sift.net/sites/default/files/publications/wauck_iui2017hints.pdf)
- Automatic tutorial generation. — ["Press Space to Fire" (arXiv)](https://arxiv.org/pdf/1805.11768); [AtDelfi (arXiv)](https://arxiv.org/pdf/1807.04375)
- Adaptive tutorials for complex mechanics. — [Aalborg University thesis](https://projekter.aau.dk/projekter/files/260122451/Adaptive_Tutorials_for_Complex_Mechanics_in_Video_Games.pdf)

### Inferences
- The Andersen result is the strongest evidence-based rule found. Invest in explicit tutorials in proportion to the game's complexity. For simple or discoverable mechanics, level design and experimentation are enough. Optional "help" buttons can backfire in simple games, possibly by encouraging players to look things up rather than experiment, though this is speculation.

### Gaps
- I could not retrieve Mark Brown's exact wording from GMTK videos, including the Half-Life 2 and kishōtenketsu episodes. Only secondary summaries were available.
- No sourced tutorial-specific statements from Jesse Schell or from Ernest Adams's *Fundamentals of Game Design* were found.
- The full list of Fan's 10 techniques was not retrieved verbatim. The GDC Vault video is free.

## 3. Text, pacing, repetition, skippability, length, and mechanics per step

### Takeaway
Rules of thumb with sources:
- **Text:** about eight words or fewer on screen at a time (Fan, as reported), and show the actual control.
- **Pacing:** teach one decision or mechanic at a time, and spread new mechanics over many levels instead of front-loading them.
- **Repetition:** keep reminders available and reinforce learning over time (Hodent's spacing).
- **Skippability:** never force the tutorial, and never repeat it on restart (Adams).

No authoritative source gives a numeric ideal tutorial length.

### Cited Findings
- About eight words maximum on screen at once. Players forget most tutorial information once play begins. — [Game Developer, "Playful Teaching"](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials)
- Strip the character's abilities down and add them over time so players have room to practice. — [Game Developer, "Playful Teaching"](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials)
- Unless the game is as simple as Tetris, the whole tutorial can't go at the start. Cognitive load fluctuates, so teaching should be distributed. — [UX Collective, "Using video games to learn about product onboarding"](https://uxdesign.cc/using-video-games-to-learn-about-product-onboarding-15e3d431ae79)
- Introducing more than three or four new systems at once exceeds working-memory capacity and causes disengagement. — secondary onboarding article cited in search results ([Medium, "So You Want to Build an MMO 9/18 — FTUE & Onboarding"](https://medium.com/@alexander.bakharev_16063/so-you-want-to-build-an-mmo-9-18-ftue-onboarding-1741a5b27598)); practitioner claim, not primary research
- From non-game UX: each tutorial should focus on one tool or technique, and product tours should stay under 10 steps. — [Adobe Spectrum, "Writing for onboarding"](https://spectrum.adobe.com/page/writing-for-onboarding)
- Contextual cues should stay available for players who skip the tutorial or return after a break. — [Game Developer, "The Perfect Video Game Tutorial: Six Flavors"](https://www.gamedeveloper.com/design/the-perfect-video-game-tutorial-six-flavors-for-the-ideal-appetizer)
- Use funnel analytics: how many finish the tutorial, how many skip it entirely, and how many churn at each step. Pacing that is too fast or too slow causes disengagement. — [devtodev, "Game onboarding: uncover bottlenecks"](https://devtodev.com/education/articles/en/493/game-onboarding-uncover-bottlenecks-with-devtodev)
- Koster: introducing patterns too slowly feels repetitive, too quickly feels "too hard too fast." — [Koster summary](https://bumblingthroughdungeons.com/theory-fun-game-design-raph-koster/)
- A report that trimming a mobile tutorial by 30 seconds improved retention appears only in a low-quality summary. Unverified. — [techinbengali](https://en.techinbengali.com/game-developers-tutorials-players-skip-them/)

### Inferences
- A practical rule set:
  - **Text:** one instruction per prompt, at most about eight words, with the button glyph shown.
  - **Pacing:** one new mechanic per beat, with practice before the next; no more than about three or four new systems in an onboarding stretch.
  - **Repetition:** use the four-beat kishōtenketsu loop so each mechanic gets practice, variation and a test.
  - **Reference:** keep the controls and mechanics reference reachable afterward.
- "Length" is better defined as "time until the player reaches the core loop," while continuing to teach afterward, rather than as a fixed number of minutes.

### Gaps
- No rigorous source gives an optimal tutorial duration in minutes for PC or console games. Mobile FTUE benchmarks exist mostly in vendor blogs.
- The "eight words" figure is a secondary attribution to George Fan. Verify it in the GDC 2012 video.

## 4. Teaching through level design vs explicit instruction vs diegetic tutorials

### Takeaway
Most experts prefer implicit teaching: level design, skill gates, safe demonstrations and affordances, as in World 1-1, Half-Life 2 and PvZ. Explicit, context-sensitive prompts are kept for genuinely complex systems, where data shows they help. Diegetic or blended tutorials ("make the tutorial part of the game") are preferred over separate tutorial modes.

### Cited Findings
- **Level design, World 1-1:** level geometry forces discovery. The overhead blocks and pipe push the player into touching the mushroom, and a gap teaches running jumps. — [GameRevolution](https://www.gamerevolution.com/originals/362525-perfect-level-super-mario-bros-world-1-1-changed-everything); [AV Club](https://www.avclub.com/shigeru-miyamoto-explains-the-making-of-super-mario-bro-1798284041)
- **Invisible / demonstrative teaching, Half-Life 2:** demonstrations and skill gates teach without overlays. — [Game Developer, "Methods of creating invisible tutorials"](https://www.gamedeveloper.com/design/methods-of-creating-invisible-tutorials)
- **Half-Life:** the first level of the original Half-Life is often considered "a tutorial in disguise." — [Wikipedia: Tutorial (video games)](https://en.wikipedia.org/wiki/Tutorial_(video_games))
- **Blended into the game, PvZ:** tutorials were built into the game's systems and rules rather than placed in a separate menu item. — [Game Developer](https://www.gamedeveloper.com/design/video-how-i-plants-vs-zombies-i-designer-got-his-mom-to-play)
- **Open sandbox, BotW Great Plateau:** a fenced "miniature version of the game." Instead of the long explicit instructions of Twilight Princess or Skyward Sword, it lets players experiment with physics and "chemistry" systems at their own pace. — [Wikipedia: Great Plateau](https://en.wikipedia.org/wiki/Great_Plateau); [Elite Rev essay](https://eliterev.wordpress.com/2017/03/16/breath-of-the-wilds-quiet-guidance-and-the-lessons-of-the-great-plateau/)
- **Explicit but in context:** context-sensitive tutorials outperformed up-front manual-style ones in a complex game (Foldit), but explicit tutorials added little in simple games. — [Andersen et al., CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/)
- **Diegetic framing, Portal:** the opening cell's physical design (glass walls instead of a force field) was changed after playtests because players didn't understand the in-world constraint. Diegetic teaching must still be legible. — [Valve Portal post-mortem](https://cdn.akamai.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf)
- **Fun tutorials:** a Game Developer piece argues tutorials should be enjoyable and immersive, part of the experience rather than a chore. — [Game Developer, "Playful Teaching"](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials)

### Inferences
- A sensible hierarchy for each mechanic:
  1. Can level design or an affordance teach it? Use that.
  2. If not, can a safe demonstration or a forced in-context action teach it? Use that.
  3. Only then use a short, explicit, in-context prompt.
  4. Back everything with an optional reference.
- Implicit teaching needs playtesting, as Valve's practice shows, because designers can't tell whether invisible lessons are being learned.

### Gaps
- No controlled study comparing purely implicit (level-design) teaching with explicit prompts in commercial games was found. The Andersen study compared tutorial presence and delivery types, not implicit level design specifically.

## 5. Returning players and genre-experienced players (skip, adaptive tutorials)

### Takeaway
The consensus:
- Make tutorials skippable, in whole or by section, and never force them on restart (Adams).
- Keep contextual cues and a re-viewable reference for players who skip or return after a break.
- Detect struggle and adapt guidance.

Adaptive tutorials are discussed mainly in practitioner blogs and a few academic theses. No strong primary evidence was found.

### Cited Findings
- Adams lists forcing the tutorial, and repeating it on every restart, as anti-patterns. — [Game Developer, "Eight Ways To Make a Bad Tutorial"](https://www.gamedeveloper.com/design/the-designer-s-notebook-eight-ways-to-make-a-bad-tutorial)
- Contextual cues should stay available to players who skipped the tutorial or are returning after a long break. — [Game Developer, "Six Flavors"](https://www.gamedeveloper.com/design/the-perfect-video-game-tutorial-six-flavors-for-the-ideal-appetizer)
- Detect struggle with simple signals. For example, a player standing still for several seconds at the start probably doesn't know how to move, so show the movement prompt only then. — [Game Developer, "Methods of creating invisible tutorials"](https://www.gamedeveloper.com/design/methods-of-creating-invisible-tutorials)
- Let experienced players skip the whole tutorial or individual sections, and test with both veterans and novices. — [game-developers.org](https://game-developers.org/game-tutorial-design-mistakes); [Ammogh, "The UX of Tutorials"](https://www.ammogh.com/articles/the-ux-of-tutorials/) (practitioner blogs)
- Adaptive systems increase guidance for strugglers and reduce it for fast learners. Genre veterans "know what an inventory is." — [tportvent](https://tportvent.com/what-makes-a-perfect-tutorial-advice-from-game-interface-designers/); [agentskills player-onboarding](https://agentskills.so/skills/omer-metin-skills-for-antigravity-player-onboarding) (low-authority sources)
- "The skip button is the most under-funded feature in onboarding." Letting players skip or revisit tutorial content keeps veterans moving while newcomers still get help. — [tportvent](https://tportvent.com/what-makes-a-perfect-tutorial-advice-from-game-interface-designers/) (practitioner opinion)
- Adaptive tutorials for complex mechanics have been explored academically. — [Aalborg University thesis](https://projekter.aau.dk/projekter/files/260122451/Adaptive_Tutorials_for_Complex_Mechanics_in_Video_Games.pdf)
- On-demand help is used by a minority (about 31% in Refraction) and its effect depends on game complexity. A help button is not a substitute for good onboarding. — [UCSC thesis summary of Andersen et al.](https://escholarship.org/content/qt5g2537gv/qt5g2537gv.pdf?v=lg)
- Hodent: give frequent reminders of mechanics, controls and objectives, which also serves returning players. — [Hodent](https://celiahodent.com/cognitive-psychology-applied-to-user-experience-in-video-games/)

### Inferences
- Recommended pattern:
  - Teach with skill gates that experts clear instantly, so there is effectively no tutorial cost for veterans.
  - Make any explicit tutorial segments skippable, per section.
  - Trigger prompts only on detected hesitation or failure.
  - Offer an "experienced with the genre?" option or a separate tutorial mode.
  - Remember tutorial completion across restarts.
  - Provide a codex or reminders for returning players.

### Gaps
- No peer-reviewed comparison of adaptive and fixed tutorials in commercial games was found.
- No primary designer source on "returning player" re-onboarding (for example, recap screens after long breaks) was found, beyond the Game Developer contextual-cues note.
