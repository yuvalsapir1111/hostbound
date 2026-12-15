# HOSTBOUND — Game Design Document

**Phase:** Prototype
**Last meaningful update:** 2026-12-15 (design interview, session 1)

A dark-ages roguelike for the browser. You are a parasitic worm: possess a host, take missions for
an eldritch Lord, wager your life essence on hunts, and learn gesture spells. When your host dies of
age or wounds, find a new one. See the [README](../README.md) for controls and how to run it.

## Player experience

Young players are in the target audience: the tutorial has been tuned from child-persona playtests
(commits `74e6d99`, `cfeecad`). A player should feel that they *command* their spells, and
that they can repeat a gesture on purpose rather than land it once by luck.

## Mechanics and progression

### Learning a spell

**Design (agreed)** - When the player unlocks a spell, a short training scene follows right
away. The scene is built for that spell and shows what it can do. It makes sure the player
can cast it **several times** (not just once) and shows how it **affects different enemy types**
(for example light foes that can be lifted vs. heavy Templars and Brutes that can't).

**Current behaviour** - The spell is bought in the Cathedral, which shows a small looping scene and a
one-line gesture description (`js/ui.js` spell details, `js/spellscenes.js`). Teaching happens in the
next live battle: a one-or-two-word hint, a ghost gesture over the nearest enemy, the spell icon
pulsing and the world slowed to 40% (`js/ui.js` `tutorialHint`, `js/combat.js` update loop).

## Implementation gaps

### Spell teaching ends after one success
- **Intended:** the player can reliably cast a new spell and knows its effect on different foes.
- **Actual:** the first successful cast of any kind, even an accidental one, ends the lesson for
  good (`tutorialDone` in `js/ui.js` marks `seenTips[id]`). There is no practice space, and teaching
  happens mid-fight with enemies attacking.
- **Player impact (creator's observation):** players manage a spell once, then can't
  pull it off a second time.
- **Status:** open. The training scene above replaces this.

## Open questions and playtests

- **Training scene details** - what counts as passing, what happens on repeated failure, and
  what each spell's scene contains. *(Under discussion.)*
- **The wager should change the mechanics of the game**, not just the payout. Today, a won wager
  returns 10% / 25% / 50% essence profit, and the big ×1.5 / ×2.5 / ×5 multiplier applies to the Lord's
  satisfaction. Each tier also adds 1–3 extra foes per wave and makes enemies stronger (`js/game.js` `wagerTier`,
  `js/main.js` `embark`). *(Not yet discussed.)*
- **Hamlet upgrades feel too complex once every ability is unlocked.** *(Not yet discussed.)*
- **Progression doesn't feel guided enough.** *(Not yet discussed.)*
