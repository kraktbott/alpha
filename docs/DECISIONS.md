# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-30 | Working title **Crookwick** | A crooked castle full of wicks. Searches found no game with the name. "Tallowmere" is taken; "Gloamwick" is too close to *Songs of Glimmerwick*. |
| 2026-12-30 | The canvas is drawn at art resolution (about 156 px wide) and scaled by the browser | One pixel density everywhere is guaranteed instead of policed, and it is cheap on mid-range phones. |
| 2026-12-30 | Hand-written service worker, network first for the page | 40 lines instead of a dependency. A new release is always picked up on the next visit; offline still works. |
| 2026-12-30 | The deploy pipeline replays the smoke test against the live site | This build machine cannot reach github.io, so GitHub's machines check it instead. |
| 2026-12-30 | WebKit tests run on CI only | The browser cannot be downloaded here. It approximates Safari; it is not a real iPhone. |
| 2026-12-30 | **Redesign around one personal wizard, one bonded wand, one pet** | Owner's redirection. Teams of three and collecting wizards are gone; the six drawn wizards became rivals who move in when beaten. |
| 2026-12-30 | Wands and pets are generated from a stored seed | Endless one-of-a-kind finds in a tiny save. Changing the generator changes existing wands, so after launch it must be versioned. |
| 2026-12-30 | Fights are worked out first, then played back | Skip, speed, results and balance tools all read the same log. |
| 2026-12-30 | Long duels speed up as they go | Keeps every rival within 15 to 35 seconds without shortening the rules. |
| 2026-12-30 | A rival's gift is recorded before it is opened | Closing the game at the wrong moment never costs a wand. |
| 2026-12-30 | **Duels are played by hand, in turns, with magic to spend** | Owner's redirection after M1. The self-playing three-spell book is gone; you bring three schools and choose from nine spells. |
| 2026-12-30 | Hidden guards instead of reacting during the foe's turn | Owner's choice. Keeps bluffing without waiting on each other, which matters for live duels. |
| 2026-12-30 | **Endless climbs replace the six rivals** | Owner's redirection. Strangers are generated; the six drawn characters became random bosses. |
| 2026-12-30 | Strangers get 10% stronger per floor, and all strength is a percentage | A duel between equals feels the same on floor 3 and floor 300, so there is no top. |
| 2026-12-30 | A duel is stored as a seed and a list of moves | Close and reopen anywhere, no re-rolling a bad turn, and the same thing a server needs for live duels. |
| 2026-12-30 | Hex and Ward halve each turn | Piling either up decided duels by itself. |
| 2026-12-30 | Version 1 saves are carried over | Wizard, wands and pets stay; beaten rivals have already moved in. |
