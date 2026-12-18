# Working on PARAXITICAL together

`main` is the live game: every push to `main` goes to https://yuvalsapir1111.github.io/paraxitical/ within a few
minutes. So nobody works on `main` directly. Each task gets its own short branch, and it reaches `main` through a
pull request.

## One-time setup (each person)

1. Get invited: Yuval adds you under the repo's Settings → Collaborators. Accept the email invite.
2. Install [Git](https://git-scm.com/downloads) and [Python 3](https://www.python.org/downloads/) (tick "Add to PATH").
3. Clone the game and turn on the shared commit hook:

```bash
git clone https://github.com/yuvalsapir1111/paraxitical.git
```

```bash
cd paraxitical
```

```bash
git config core.hooksPath .githooks
```

The hook re-stamps `index.html` on every commit that touches `js/` or `style.css` (see "The version stamp" below).

Run the game with `Play PARAXITICAL.bat`, or `python3 -m http.server 8765` and open http://localhost:8765/.

## Every task

1. Start from the newest `main`:

```bash
git switch main
```

```bash
git pull
```

2. Make a branch named after the task (short, lowercase, dashes), for example `boss-hp-tuning` or `town-signs`:

```bash
git switch -c boss-hp-tuning
```

3. Work, commit often, and push the branch (the first push needs `-u`):

```bash
git add -A
```

```bash
git commit -m "Lower the Bell Abbot's HP in the ambush"
```

```bash
git push -u origin boss-hp-tuning
```

4. On GitHub, open a **pull request** from your branch into `main`. Fill in the template: what changed and how to test it.
5. Another person plays it, or at least reads it, then presses **Squash and merge**. It goes live.
6. Delete the branch (GitHub offers a button) and start the next task from step 1.

Keep branches small: one feature or fix, merged within a day or two. Long branches are what cause painful conflicts.

## Staying in sync

Pull `main` into your branch at least once a day, and always before opening a pull request:

```bash
git pull origin main
```

If Git reports a **conflict**, open the listed files, keep the right lines between the `<<<<<<<` / `>>>>>>>`
markers, delete the markers, then `git add` the files and `git commit`.

## The version stamp (index.html)

`tools/stamp_version.py` writes a fingerprint of every script into `index.html`, so players' browsers never mix old
and new files. The hook runs it for you. Because every branch changes those lines, `index.html` often conflicts.
That conflict is always safe to fix the same way:

```bash
git checkout --theirs index.html
```

```bash
python3 tools/stamp_version.py
```

```bash
git add index.html
```

Then finish the merge with `git commit`. (On Windows, use `python` or `py` if `python3` is not found.)

## Who works where

The big files (`js/battle/combat.js`, `js/ui/ui.js`, `js/main.js`, `style.css`) are touched by almost everything. Two people
editing the same part of one of them at the same time is the main source of conflicts, so split the work by area and
say on Trello what you are on:

| Area | Main files |
| --- | --- |
| Fights, spells, enemies, bosses | `js/battle/combat.js`, `js/battle/actors.js`, `js/battle/bugs.js`, `js/engine/fx.js` |
| Town, shops, menus, HUD | `js/ui/ui.js`, `js/world/scenes.js`, `js/ui/shopview.js`, `style.css` |
| Run rules, economy, missions, data | `js/game/game.js`, `js/game/data.js` |
| Tutorial and opening | `js/tutorial/teach.js`, `js/tutorial/rescue.js`, `js/main.js` |
| 3D models and art | `js/sculpt/`, `tools/art3d/`, `assets/` |

## The automatic check

Every pull request runs a check on GitHub (the `check` workflow): every script must parse, and `index.html` must be
stamped. A red ✗ on the pull request means one of those failed; the log says which file.

## Also keep up to date

- `docs/game-design.md`: when a rule, system or number players feel changes.
- Trello (board "OYO Studios"): one card per task, with your name on it.
