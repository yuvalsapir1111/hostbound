# PARAXITICAL: the 3-minute tutorial (plan)

**Status: plan approved, decisions made (section 9). Not built yet.** Written 16.12, after Nadine's playtest.

**Goal:** a new player goes from "Play" to "TUTORIAL COMPLETE" in **2 to 3 minutes**. They then know the 3 things that matter, and the game teaches the rest in small moments later. If a mechanic is too hard to teach in that time, we simplify the mechanic, not the teaching.

This replaces the first-run parts of [tutorial-plan.md](tutorial-plan.md). That plan's rule still holds: **a lesson ends only when the player has done the thing themselves.**

---

## 1. Where we are now

What a first-time player goes through today, with times estimated from the code (step 1 below measures them properly):

| # | Step | Estimated time |
|---|---|---|
| 1 | Title → parasite and decree screen (skipped when only one parasite exists) → "Play with tutorial?" | 15 s |
| 2 | Lord speech → choose a body (the chart) | 30 s |
| 3 | First fight, 6 beats: watch, move the worm, hold, let go, rest, clear the wave | 1.5–2 min |
| 4 | Saviour cutscene: ambush, the Lord's caster, 8 gifts, 2 speeches, walk to town | about 1 min |
| 5 | Town: Cathedral → learn Hurl → Hurl practice yard (3 casts plus the cooldown lesson) | 1.5 min |
| 6 | Missions 2–8: buildings open one at a time (Weaponsmith at 2, Armourer at 3, ledger at 4, wager at 5, Apothecary at 6). There's a shop lesson, a Ground yard, a heavy-into-heavy yard, and the TUTORIAL badge until mission 8. | 15–25 min |

**Total: about 20–30 minutes**, with about 12 separate lessons, about 25 lines of text and 3 practice yards. The goal is under 3 minutes, with 3 lessons and under 10 short lines.

## 2. The 3 things a new player must know

Everything else can wait.

1. **You are the worm, not the body.** The body fights on its own; you move the green worm.
2. **Grab a foe and throw it.** This is the core verb, and it already looks and feels great.
3. **Win → get paid → get stronger → it costs your body years.** This is the loop, shown in one payout screen.

The following are **not taught in the tutorial**. They are taught when they first appear (section 5):
- the other 9 gifts;
- cooldowns as a rule, which the icons already show;
- heavy foes and Ground;
- the wager, contracts and favour;
- leaving a body;
- each shop, apart from one;
- the potions, the ledger and the decree.

## 3. Simplify the mechanics ("dumb it down") 

These are the levers, from small to big. **Chosen: A + B + C.** D is a bigger change to the game; decide on it after the first playtest.

| Lever | Change | Why |
|---|---|---|
| **A. Grab and throw become one gesture** | Hold a foe, then fling it, and it flies. Today Grasp, letting go and Hurl are taught as 3 separate ideas, with Hurl as a separate gift. Hurl would become what Grasp always does when you fling; the Hurl gift could become an upgrade to throw power. | One verb instead of three. Players already try to fling. |
| **B. Forgiving gestures** | Accept slower and sloppier swipes (the swipe limit is 520 ms now), and accept the nearest matching shape instead of failing. In the tutorial, any downward stroke counts. | Most "it didn't work" moments are recognition, not understanding. |
| **C. Cooldown taught by the icon only** | No freeze lesson. The icon greys and fills; casting too early gives a soft "not ready" shake and a sound. | Removes a whole lesson. Nadine's red-flash fix stays, as a one-time cue in normal play. |
| **D. Click-to-cast as a second way** (optional) | Click a gift icon, then click a foe. Gestures stay as the faster and stronger way. | Lets anyone play with no gesture skill at all, but it changes the game's identity. Decide after the playtest. |

Also simplified **during the tutorial only**:
- no body choice (the game picks a good body);
- no parasite or decree screen;
- no wager screen;
- one shop with one item.

## 4. The new tutorial, second by second (target 2:30)

| Time | Beat | What the player does | On screen (max 3 words) |
|---|---|---|---|
| 0:00 | **Play** | Clicks Play. On the very first launch the tutorial is automatic, with a small "Skip tutorial" link instead of the choice popup. | — |
| 0:05 | **The worm** (5 s, can be skipped with a click) | Watches a quick shot: the green worm crawls into a body, and its eyes glow. Replaces the body choice and the long story. | "YOU ARE THE WORM" |
| 0:12 | **Move** | Moves the mouse; the worm follows. The body walks and fights by itself. | "MOVE THE WORM" |
| 0:20 | **Grab** | One foe walks in, and time slows. A ghost traces "hold on the foe". The player holds the foe and lifts it. | "HOLD IT" |
| 0:35 | **Throw** | Flings it; the foe flies, hits the wall and bursts. | "FLING IT" |
| 0:45 | **Do it alone** | 3 foes, in 2 small waves. No prompts unless the player is stuck for 6 s. The body can't die. | — |
| 1:30 | **Saviour (short)** | Keeps the best part: a green beam, the Lord's caster kills the last foes with 3 big gifts, and says one line. Players see what they could become. About 15 s, skippable. | "YOU WILL BE AS STRONG AS ME" |
| 1:45 | **Payout** | One screen: gold coins fly in, the body's portrait ages (+3 years), and the Lord's track shows 3 Great Ones to kill. | "+GOLD · +3 YEARS" |
| 2:05 | **Get stronger** | Arrives in town with only one building lit (the Cathedral) and an arrow. Clicks the one lit gift; the purchase is free. No practice yard: the next fight has its own lesson for it (section 5). | "LEARN A GIFT" |
| 2:25 | **Done** | The mission board lights up. | "TUTORIAL COMPLETE · HUNT" |

**After 2:30, the whole town is open.** Places the player hasn't used yet glow with a "NEW" tag, instead of being locked for 8 missions. The TUTORIAL badge and the 8-mission count go away.

## 5. Teach the rest when it first appears (in any run, not counted in the 3 minutes)

The same toolkit for everything: slow time, a ghost trace on the right target, 2 words, then continue when the player does it.
- At most **one** new lesson per fight.
- Each lesson shows **once**, and again only if the player struggles.
- A **"Tips: on/off"** setting turns them all off.

| When | Lesson |
|---|---|
| First fight after learning a gift | That gift's trace lesson on the first suitable foe (replaces the practice yards) |
| First heavy foe | "TOO HEAVY" when grabbed → the Ground trace → grab it again |
| First keg near a group | "FLING THE KEG" |
| First time the player opens a shop | The arrow on the Best Buy (as now, but without locking the other items) |
| First body over 70% of its lifespan | "THIS BODY IS OLD" plus "LEAVE IT?" |
| First wager screen | One line: "STAKE MORE, WIN MORE" |

## 6. What gets cut or moved

| Today | New plan |
|---|---|
| The tutorial choice popup on every new run | Only the first ever run is a tutorial. After that, the tutorial can be replayed from the menu (Settings → "Play tutorial"). |
| The body choice in the first run | Removed. The game picks a body. |
| The long saviour scene (about 1 min) | Cut to about 15 s. The full version moves to the menu: "The story". |
| First-fight beats "watch", "let go" and "rest" | Merged into Move → Grab → Throw. |
| Practice yards (Hurl, Ground, heavy into heavy) | Removed from the first run. They stay available in the Cathedral as optional "Practise". |
| Cooldown freeze lesson | Removed (lever C). |
| Buildings opening over 8 missions, and the TUTORIAL badge | Everything opens at 2:30 with "NEW" glows. |
| Shop lock and arrow (Nadine fix 6) | Kept, but only the first time a shop opens, and without locking the other items. |

**Nadine's fixes in this plan:**
- 1 and 8 (practice not clear): no yards in the tutorial at all.
- 2 (skip button): kept as the "Skip tutorial" link.
- 3, 4 and 5 (am I still in the tutorial, is it the real game): fixed by length. It's over in about 2.5 minutes, inside the real first mission.
- 6 (Best Buy confusion): the shop isn't in the tutorial; the first-shop arrow stays.
- 7 (cooldown): lever C.
- 9 (old-age death): the results line stays.

## 7. Build order (when we start)

1. **Measure first (half a day).** Add timing to the local telemetry (`log`): tutorial start, each beat, tutorial end. Run the current tutorial once headlessly and once with a real player to get the real "before" number.
2. **Mechanics levers A, B and C.** Grab-and-fling, forgiving gestures, cooldown by icon only. Check that the normal game still plays well, using the battle regression tests.
3. **The new first run** in its own module (`js/tutorial.js`). It replaces `startFirstFight`, `firstBeat` and the yard calls for the first run. It keeps the toolkit we already have: `teach.lesson` trace ghosts and the worm cursor.
4. **The short saviour cut** (reuse `rescue.js` with fewer gifts and lines) and the one-screen payout.
5. **The town at 2:30**: everything open, "NEW" glows, the free first gift.
6. **First-appearance lessons** (section 5) and the Tips on/off setting. Remove the old `TUT_OPEN` / `TUT_END` gating.
7. **Saves:** a player who is in the middle of the old tutorial is moved straight to "tutorial complete".
8. **Playtest** with 3–5 people who have never played (film it). Change, then test again with new people.

## 8. How we know it worked

| Check | Target |
|---|---|
| Time from Play to TUTORIAL COMPLETE | Median under 3:00, no one over 4:00 |
| "What do you control?" after the tutorial | Everyone answers "the worm" |
| First successful grab-and-throw | Under 20 s after the prompt |
| Players who finish the tutorial without help | All of them |
| Players who win their 2nd mission | 80% or more |
| "Would you play again tomorrow?" | As good as or better than now |

## 9. Decisions (made by Yuval, 16.12)

1. **How far to simplify:** A + B + C. Grab-and-fling becomes one verb, gestures are more forgiving, and cooldowns are shown by the icon only. D (click-to-cast) is left until after the first playtest.
2. **The saviour scene:** cut to about 15 s inside the tutorial; the full version goes to the menu as "The story".
3. **After the tutorial:** the whole town opens at once, with "NEW" glows on places not yet used.
4. **Hurl:** folded into Grasp (fling to throw). The Hurl gift becomes "throw power".
