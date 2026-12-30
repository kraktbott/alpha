# Crookwick (working title)

A dark, cozy, pixel-art castle and wizard-duel game for phones. Full brief: `docs/PROMPT.md`.
When the owner says "continue": read `docs/PROGRESS.md`, then keep going with the next step.

## Commands
- `npm run dev` / `npm run build` (type check + build) / `npm run typecheck`
- `npm test`: logic tests (Vitest)
- `npm run e2e`: phone-size play-throughs (Playwright; needs `npm run build` first). WebKit runs on CI only.

- Tools: `npm run balance` (schools, natures, twists), `climb` (how strength grows over many climbs), `icons`. With `npm run preview` running: `screens` and `node tools/shots.mjs [w h]` (pictures in `.shots/`, or the folder named in `SHOTS`).

## Where things are
- `src/sim` pure duel logic, no browser. `src/content` spells, wands, pets, strangers, bosses, rooms, boons. `src/art` pictures painted by code. `src/state/save.ts` the save, `climb.ts` the loop. `src/audio` sound.
- `src/game` Phaser scenes (castle, arena). `src/ui/kit.ts` HTML pieces, `battle.ts` the duel controls. `src/app.ts` every screen and how they connect.
- Design and targets: `docs/GAME_DESIGN.md`. Look and voice: `docs/STYLE.md`.
- The owner's redirection (end of `docs/PROMPT.md`): one personal wizard, unique wands, rare pets; then turn-based duels with magic and endless climbs. The newest wins.

## Standing rules (from the owner's brief)
- The owner is a busy executive who plays on a phone. Never ask them about code, commands or merging.
- Check in only at the end of each milestone, in the format under "Checkpoints" in the brief. At M1, wait for the verdict on art style and duel feel before mass-producing content.
- Work on a branch, open a PR, merge it when every check passes, then confirm the deployment (the `live` job plays the real site).
- Never merge a red build, weaken a test to get green, force-push `main` or rewrite its history. A broken deployment gets fixed first.
- Look at real screenshots at phone size before calling anything done. Fun beats feature count. Working but not fun is a bug.
- Original world only. No emoji or stock icons as art. No tracking, ads, purchases, secrets or paid services.
- Log third-party assets in `docs/CREDITS.md`, important choices in `docs/DECISIONS.md`.
