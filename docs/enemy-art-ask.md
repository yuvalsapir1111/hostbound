# Art request: the bug-human enemies (late game)

Four new enemies appear in the late game. Until their own art exists, each borrows a human enemy sheet, tinted like
chitin, with insect parts drawn in code (wings, mandibles, compound eyes, antennae, scythes, a shell, a striped
abdomen). They read well enough to play, but painted sheets would match the rest of the game.

## The four enemies

| id | Name | Borrows now | Look | How it fights |
|---|---|---|---|---|
| `locust` | Locust-Child | `zealot` | small, starved human with locust legs bent backwards at the knee, folded brown wings on the back, a long locust face with mandibles | comes in swarms, very fast, fragile |
| `mantis` | Mantis-Penitent | `ghoul` | tall, thin, hunched monk in a torn green habit; a mantis head with big compound eyes; both forearms are serrated scythes | waits, then lunges across the ground |
| `wasp` | Wasp-Cantor | `ghoul` | a choir-boy torso with a wasp head, two pairs of glassy wings, and a striped amber-and-black wasp abdomen with a stinger instead of legs | flies out of reach, spits acid, swoops low to sting |
| `beetle` | Carapace Brother | `brute` | a huge monk whose back has become a glossy blue-black beetle shell, a horn growing from the forehead, armoured forearms | slow; the shell turns blows from the front |

## The format (the same as every other enemy)

One PNG per enemy in `assets/puppets/{id}.png`, about 2172 × 724 px, on **flat magenta** (#FF00FF). Seven parts
painted apart, left to right, with clear magenta gaps between them, in the same style as `assets/puppets/ghoul.png`:

1. head (with neck), facing right
2. torso (hips to shoulders; the wasp's abdomen hangs from the bottom of the torso)
3. far arm
4. near arm (the mantis's scythes are its arms)
5. far leg
6. near leg (the wasp: draw two short dangling insect legs, it barely uses them)
7. extra: the wings (locust and wasp), the shell (beetle), nothing for the mantis (paint a spare scythe)

## Prompt to paste

Upload `assets/puppets/ghoul.png` as the style reference.

> I uploaded a character parts sheet from my game. Make a new sheet in exactly the same style, size and layout:
> seven separate body parts on a flat magenta background, left to right: head, torso, arm, arm, leg, leg, extra.
> Dark-ages horror, inked and painted, side view facing right. The character: **[look from the table]**.
> The extra part is: **[extra]**. Keep clear magenta gaps between the parts. No text.

## When they're in

Add the id to `OPTIONAL` in `js/art/puppet.js` and the painted sheet replaces the borrowed body. The code-drawn insect
parts are then left off, except the wasp's wings, which keep flapping.
