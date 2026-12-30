# Progress

**Now:** M0 is done and deployed. M1 is paused: on 2026-12-30 the owner redirected the game.

**The redirection (owner's words):** "alter the game structure so that it's based on uniqueness and customization of a player's individual personal wizard, and that's what they take to duel. The main artifacts to chase after should be unique individual player wands (should be a big deal and differentiator), and rare and unique pets."
Where this conflicts with `docs/PROMPT.md` (teams of three, collecting wizards), the redirection wins. Clarifying questions come before any redesign.

**Built so far, on the branch and not merged**
- Duel simulator (`src/sim`), tests, and a balance search (`npm run balance`). Written for teams of three; the statuses, triggers and chain rules do not depend on team size.
- Pixel-art engine (`src/art/paint.ts`), palette, 6 wizards, 14 icons, 2 pets, 6 status marks.

**Known issues:** the pet Soot is too dark; the thorns mark looks too much like frost.
