# Game design

The brief is in `PROMPT.md`; the owner's redirection at its end wins where they conflict.

## One sentence
Make one odd wizard, bond with a wand nobody else will ever have, bring a strange pet, and arrange three spells so everything sets everything else off.

## What you own
| Thing | What it is | Where |
|---|---|---|
| **Your wizard** | Looks (about 170 million) plus a **nature**: one rule about how your magic behaves. Both can be changed. | `art/you.ts`, `content/spells.ts` |
| **Your wand** | The big chase. Generated from a seed: stem (health, speed), flame (theme), habits (rules), name, story. Hunt many, bond with one. | `content/wands.ts` |
| **Your pet** | Hand-designed species with one-off coat, marking, temperament, habit and sometimes a mutation. | `content/pets.ts` |
| **Your book** | Three different spells, cast in order, forever. | `content/spells.ts` |

Rarity: plain, strange (about 1 in 5), singular (about 1 in 25; guaranteed by the 20th find). Rarer is stranger first and only slightly stronger. Singular wands carry a **twist**, a rule nothing else has.

## The duel
- My wizard and pet against theirs. Faster speed means more turns. It plays by itself; the skill is in the build.
- Nearly every rule reads "when X, do Y". Rules set each other off; every step is a combo step.
- Six statuses. Burn: damage each turn, ignores Ward, fades by 1. Frost: 5 freezes. Hex: each hit hurts more, fades by 1. Ward: soaks. Power: spent on the next hitting spell, every hit. Thorns: hurts whoever strikes.
- Limits: a line can answer 3 times per turn. From turn 36 the Dark damages everyone, so every duel ends.
- Same loadouts and same seed give the same duel. A rematch rolls a new seed.

## Rivals
Tam, Pim, Ottoline, Loam, Vesper, Isolde, in that order. They follow the player's rules with no hidden bonuses, and can be inspected fully. Beating one: they move in, teach a spell, and leave a wand or a pet.

## Targets (check with the tools)
| Target | Tool | Last measured (M1) |
|---|---|---|
| A duel lasts 15 to 35 s at normal speed | `npm run duels` | 20 to 30 s |
| First rival nearly always falls; later ones usually need a rebuild | `npm run ladder` | first try 100, 41, 11, 30, 10, 11% |
| Every rival can be solved with what you own (any nature) | `npm run ladder` | 93 to 100% |
| Many good builds, each with a counter | `npm run balance` | 97 builds, all countered |

Watch: Encore and Two-Fingered Whistle are in too many strong builds; Dripping Tallow and Briar Manners in too few.

## Planned
- **M2:** the castle. Rivals become residents who run rooms. The bonded wand grows from how you duel.
- **M3:** expeditions: where wands and pets really come from. About one wand a day.
