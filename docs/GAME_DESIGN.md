# Game design

The brief is in `PROMPT.md`; the owner's redirections at its end win where they conflict. The newest one wins over all.

## One sentence
Make one odd wizard, bond with a wand nobody else will ever have, bring a strange pet, and climb a hill of ever stronger strangers, choosing every spell yourself.

## The loop
1. **Climb.** Duel a random stranger, choose one of three rewards, meet the next one a floor higher. Wounds carry over.
2. **Boss** every 5th duel: one of the six drawn characters. Beaten, they guard a choice of wand or pet, and move into the castle.
3. **Fall.** The climb ends and its boons are gone. Wands, pets, levels and candle ends are kept.
4. **Spend** candle ends on castle rooms, which make you stronger for good. Later climbs start higher, never past your strength.

There is no last floor. Strangers get 10% stronger per floor, and play better too.

## What you own
| Thing | What it is | Where |
|---|---|---|
| **Your wizard** | Looks plus a **nature**: one rule about how your magic behaves. Both can be changed. | `art/you.ts`, `content/spells.ts` |
| **Your wand** | The big chase. Generated from a seed: health, how much magic it holds, how much flows in each turn, habits (rules), name, story. The bonded wand learns a new line every 4 levels, themed by what you cast most. | `content/wands.ts`, `state/climb.ts` |
| **Your pet** | A species with a one-off coat, temperament and habits. Acts at the end of your turn, and has a free trick that needs a rest. | `content/pets.ts` |
| **Your schools** | Seven kinds of magic, each with a cheap, a medium and an expensive spell. Bring three. | `content/spells.ts` |
| **Your castle** | Six rooms with levels that never run out. A resident is worth 2 extra levels. | `content/rooms.ts` |

Rarity: plain, strange, singular (guaranteed by the 20th find). Rarer is stranger first and only slightly stronger. Singular wands carry a **twist**, a rule nothing else has.

## The duel
- Turns. On yours, cast any of your nine spells you can pay for, each once a turn, then end it.
- **Magic** flows in at the start of your turn and is kept up to what the wand holds. Some spells, pets and wands give or steal it.
- You see the foe's schools, health and magic. You do not see what they will pick.
- **Hidden guard:** leftover magic can set one for their next turn. They know it is there, not which. *Shut the Door* halves spell damage. *Hold Up a Mirror* returns one expensive spell. *Tie Their Laces* stops the second spell and takes the magic spent on it.
- Six statuses. Burn: damage each turn, ignores Ward, fades by 1. Frost: 5 freezes (half the magic, one spell). Hex: spell hits hurt more, halves each turn. Ward: soaks, halves each turn. Power: spent on the next hitting spell. Thorns: hurts whoever strikes with a spell.
- Late in a duel the Dark damages both, so every duel ends.
- All the numbers for these rules are in `RULES` in `sim/duel.ts`.

## Ready for live duels (not built yet)
A duel is only a seed and a list of moves, and a player's view (`seenBy`) already hides the other's guard. A server can hold the true state and send each side its own view. Match players by strength.

## Targets (check with the tools)
| Target | Tool | Last measured |
|---|---|---|
| Going first is worth almost nothing | `npm run balance` | 48.7% |
| Every school wins 45 to 55% | `npm run balance` | 45 to 59%: Ink is too strong |
| A duel takes 7 to 23 turns | `npm run balance` | middle 11 |
| A first climb wins about 4 duels, and later climbs start higher | `npm run climb` | 4 wins; starts at floor 25 by climb 25 |
| Thinking beats not thinking | `npm test` | well over 55% |

Watch: Ink and the doubled twist are strong; Encore is hardly ever cast by bots; mirrors rarely spring.

## Planned
- The castle as a place, with rooms and residents you can see and visit.
- More pet species, schools and boons, once the owner likes the duel.
- Live duels against real players.
