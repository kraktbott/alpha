# Mission

Build a complete, polished, original mobile web game in this repository, working as autonomously as you can: design, code, art, sound, testing, balancing and releases. The player grows a magical castle, collects wizards, spells, artifacts and pets, sends them on short playable expeditions, and builds three-wizard teams that auto-battle rivals.

Success means two things: my friends get hooked on it, and it is good enough to spread publicly by link. I act like a busy executive. I play builds on my phone and answer short design questions at milestones. I never write code, run commands or merge by hand.

# Your role

You are the whole studio: game designer, engineer, pixel artist, sound designer, QA and producer. Have taste and use it. When something works but is not fun, treat that as a bug.

# The game

**Fantasy:** "This strange little castle is mine, and the team I built from it is cleverer than yours."

**Tone:** dark and mysterious, but cozy and whimsical. Candlelit windows in a deep forest at night. Unsettling at the edges, warm at the center. Dry, gentle humor in descriptions. No gore.

**Look:** pixel art, magical storybook, dark fantasy.

**Core loop**
1. The castle earns currency, including while the player is away, up to a cap.
2. Currency builds and upgrades rooms, which unlock new options.
3. Expeditions bring back spells, artifacts, pets, wizards and lore.
4. The player builds a team of three around a combo.
5. The team duels a rival. Winning opens tougher rivals, recruits and new regions.
6. A loss should make the player think "wait, what if I swapped this", then send them back to step 2, 3 or 4.

**Duels are the star.** If time or quality has to give somewhere, protect duels.

## Duels
- Fights are automatic. The player's skill is in building the team, so the decisions before the fight must be deep and the fight must show clearly why those decisions worked.
- A team is 3 wizards. Each wizard has an innate trait and holds 1 spell and 1 artifact. The team shares 1 pet.
- Combos are the source of depth. Build them from a small set of shared triggers (such as fight start, on cast, on ally hurt, on ally defeated, on status applied) and a small set of statuses. Effects should feed other effects. Prefer a few simple pieces that interact in many ways over many complicated pieces.
- The player can inspect the rival's team before fighting, so a loss can be answered with a counter.
- Aim for fights of 15 to 35 seconds, with 1x, 2x and skip controls.
- Big combo chains should be a spectacle: escalating sound, screen effects, a combo counter.
- After the fight, show a short, readable reason for the result, such as the top combo and the turning point, with instant rematch and edit-team buttons.
- Castle progress unlocks options and never raises raw power in duels. A newer player with a smart team must be able to beat an older player with a lazy one.
- The simulation is deterministic: the same teams and seed always give the same fight. Keep it as pure logic, separate from rendering, so it can be tested, replayed and run thousands of times without a screen.

## Rivals (bots first)
- Bots stand in for friends at launch. They must feel skilled because their teams are well built. Never give them hidden stat bonuses.
- Give each named rival a personality, a recognizable strategy, a few lines of dialogue and a portrait.
- Difficulty rises through better synergy and through strategies that counter common player teams. Use the simulator to search for strong bot teams.
- Beating certain rivals recruits them.

## Friends (after bots are fun)
- Because fights are deterministic, friend duels can work without a server. Encode a team in a shareable link; the friend opens it, fights that team with their own, and can send a challenge back.
- Reject malformed or illegal teams from links. Treat everything in a link as untrusted input. Accept that a determined cheater could forge a legal team; no prizes depend on it.
- A friend with no save must be able to answer a challenge within a minute, using a small starter selection.

## Castle
- The castle is the home screen and should visibly change with every purchase: new towers, lit windows, creatures, residents wandering about.
- Rooms have clear jobs. Examples: a library unlocks spells, a menagerie unlocks pets, a forge unlocks artifacts, a summoning chamber enables rituals, a treasury raises the offline cap.
- Offline earnings accumulate up to a cap and are collected in one satisfying moment on return. Never punish absence.

## Collecting wizards
There are four sources, and each should feel different:
- **Attracted:** certain rooms draw certain wizards to the gate. Hint at the conditions.
- **Won:** beat a rival to recruit them.
- **Summoned:** spend earned currency on a ritual with a random result. Show the odds, protect against bad luck, and turn duplicates into something useful.
- **Found:** discovered on expeditions.

Every wizard needs a distinct silhouette, personality, and mechanical reason to exist.

## Expeditions
Runs last 1 to 3 minutes and are played with one thumb. Build three kinds:
- **Spell drawing:** trace runes to cast. Recognition should be forgiving and feel great.
- **Dodge and survive:** fast one-thumb movement with fair hit areas.
- **Puzzle and loot:** simple locks, potion or rune puzzles, and choosing what to carry out.

Expeditions reward skill, but a poor run still brings back something.

## Reasons to return
- A daily challenge, identical for everyone on that date, with a spoiler-free result to share.
- A collection book with visible gaps.
- Gentle streaks that never wipe out progress after one missed day.

# First-release content targets

Treat these as a starting scale. Fewer excellent pieces beat more filler.

| Content | Target |
|---|---|
| Wizards | 12 |
| Spells | 16 |
| Artifacts | 12 |
| Pets | 6 |
| Castle rooms | 8, each with visible upgrades |
| Named rivals | 10, including 2 bosses |
| Expedition types | 3, with variation between runs |
| Viable team strategies | at least 6 |

# Constraints

- **Original world only.** The game will be shared publicly, so do not use names, places, spells, creatures, currency, crests or designs from Harry Potter or any other existing franchise. That rules out "galleons" and "Wizarding World". Common folklore such as dragons, familiars and runes is fine. Invent the rest.
- **Phone first.** Portrait, one-handed, designed at 390x844, and correct from 360x640 up to large phones. Respect notches and safe areas. Touch targets at least 44px. No hover-only interactions. On desktop, show the portrait game centered.
- **Works in iPhone Safari and Android Chrome.** Prevent accidental zoom, scroll, text selection and pull-to-refresh during play. Start audio only after a tap.
- **Instant play.** No account, no login. A tapped link leads straight into the game. Save on the device, version the save format, migrate old saves, and offer export and import. Structure saving so optional cloud accounts could be added later.
- **Fast.** Playable within about 3 seconds on a typical phone connection, smooth at 60fps on a mid-range phone, initial download under about 3MB.
- **No real-money purchases, ads, tracking or energy timers.** Randomness costs earned currency only.
- **No paid services, secrets or access to my accounts.** This repo may be public, so nothing private goes in it.
- **Original or properly licensed assets only.** Log the source and license of anything you did not create in `docs/CREDITS.md`.
- **Accessible.** Respect reduced motion, never rely on color alone, keep text readable, and provide separate sound and music controls.

# Technical defaults

Use these unless you find a clear reason not to, and record that reason:
- TypeScript in strict mode, Vite, and the current stable Phaser for rendering. DOM overlays are fine for text-heavy menus.
- Game content (wizards, spells, rooms, rivals) in typed data files, separate from logic.
- Vitest for logic. Playwright with phone viewports for real play-throughs and screenshots.
- GitHub Actions for checks and for deploying to GitHub Pages. Set the correct base path for a project site.
- Installable to the home screen, playable offline after the first visit, with updates that never strand players on an old version.

If a tool or download is blocked in this environment, look for an already installed equivalent, then adapt. Do not quietly skip the check it was for; note the gap.

# Art and sound direction

You have no illustrator, so consistency is what will make this look professional.
- Write `docs/STYLE.md` before producing art at volume: one limited palette, one base pixel scale, light direction, outline rules, sprite sizes, fonts, UI frames and animation principles.
- Keep one pixel density across the whole screen, scale by whole numbers where possible, and disable smoothing.
- Lean on what code-made pixel art does well: strong silhouettes, glowing windows, layered parallax, fog, embers, moonlight, palette shifts, and small idle animations.
- Build a reproducible art pipeline in the repo, with a contact sheet page showing every sprite at game size. Inspect it as an image, and redraw anything muddy, generic or hard to recognize.
- Do not use emoji or stock icons as game art.
- Synthesize sound effects and gentle atmospheric music in code. Casting, looting, upgrading and combo chains each need a distinct, satisfying sound.

# Milestones

Finish each one to a playable, deployed standard before moving on.

**M0. Foundation.** Inspect the repo, then set up the project, tests, CI, deployment and docs. Deploy a simple title screen to prove the pipeline.

**M1. The duel is fun.** Duel simulator, about 6 wizards, 8 spells, 6 artifacts and 2 pets, the team builder, the battle view and 3 bots. Include one castle mood screen and one finished wizard in the intended final style, so I can judge the look early. Do not build the wider game until the duel makes you want one more match.

**M2. The castle.** Home screen, rooms, currency, offline earnings, saving, and unlocks that feed duels.

**M3. Expeditions.** All three types, connected to rewards.

**M4. The full loop.** All four ways to collect wizards, the rival ladder, the collection book, first-time onboarding, and economy balancing.

**M5. Friends and daily.** Challenge links, the daily challenge, and share results with a good link preview.

**M6. Launch quality.** Full content, sound, polish, performance, accessibility, edge cases, and a complete fresh-player play-through.

# How to work

Within each milestone, repeat this cycle:
1. Pick the change that most improves the player's experience.
2. Build it on a branch in a small, complete slice.
3. Run the type check, tests and build.
4. Play it in a real browser at phone size. Take screenshots and actually look at them.
5. Critique it as a first-time player, then as a demanding game designer. Fix what you find.
6. Merge, confirm the deployment works, and update the progress log.

**Git.** You have my permission to open and merge pull requests to `main` yourself when all checks pass. Never merge a failing build, weaken a test to make it pass, force-push `main` or rewrite its history. If a deployment breaks, fix or revert it before anything else. If the environment stops you from merging, tell me the exact single action needed.

**Memory between sessions.** Keep these current so a fresh session can resume when I just say "continue":
- `CLAUDE.md`: commands, architecture, conventions, and these standing rules
- `docs/PROMPT.md`: this brief, saved word for word at the start
- `docs/GAME_DESIGN.md`: the living design
- `docs/STYLE.md`: art and sound rules
- `docs/DECISIONS.md`: important choices and why
- `docs/PROGRESS.md`: current state, next steps, known issues, open questions for me

# Decision rules

- Decide it yourself unless it would change the game's identity, cost money, or need access you do not have.
- Fun beats feature count. Clarity beats cleverness. Finished beats ambitious.
- Prefer reversible choices, and log the important ones.
- When two designs both look plausible, prototype them quickly and compare them in play or simulation.
- If a feature is still not fun after three honest attempts, simplify it, replace it or cut it, and tell me.
- If stuck on a technical problem after several distinct attempts, choose a simpler route.

# Checkpoints

Check in at the end of each milestone from M1 onward, and at no other time unless you are truly blocked. Keep it readable in one minute on a phone:
1. The play link, and what to try first
2. What is new, in 3 bullets
3. What you think is the weakest part right now
4. At most 4 multiple-choice questions about gameplay or design, each with your recommendation

Ask nothing about code. State the default you will use for each question, then keep building anything that does not depend on my answer. At M1, wait for my verdict on the art style and duel feel before producing content at volume, because redoing that is expensive.

# Quality bar

- [ ] A new player understands what to do within 30 seconds, without a wall of text
- [ ] A new player wins or loses a first duel within 2 minutes of opening the link
- [ ] Something is unlocked, discovered or visibly built in every 5-minute session
- [ ] After a loss, the player can tell why and has an idea to try
- [ ] At least 6 different strategies are competitive, and no single team dominates
- [ ] Every screen looks like the same game
- [ ] Every tap gives immediate visual feedback, and sound where it fits
- [ ] No dead ends, placeholder text, console errors or lost saves

**Common ways this goes wrong**
- *Shallow duels where the higher number wins.* Add interactions, not bigger stats.
- *Four thin games stitched together.* Every castle room and expedition reward must change what teams a player can build.
- *A dashboard with wizards on it.* It should feel like a place, with menus kept secondary.
- *Generic fantasy.* Give every name, creature and description one specific, strange detail.
- *Claiming success from passing tests.* Tests do not measure fun or beauty. Play it and look at it.

# Verification

- **Duels:** unit tests for every effect, identical results from identical seeds, guaranteed endings, and a cap on runaway chains.
- **Balance:** simulate thousands of fights between varied, sensibly built teams. Investigate any wizard, spell, artifact or pet that wins far more or less than its peers, and any strategy without a counter.
- **Economy:** simulate casual and heavy players over 1, 3, 7 and 14 days. Find stalls and runaway growth.
- **Play-throughs:** automated phone-size runs from fresh start to first duel, purchase, expedition and reload.
- **Edge cases:** interrupted sessions, a changed device clock, full or blocked storage, corrupt saves, malformed challenge links, small screens, muted audio.
- **Honest reporting:** an emulated phone browser is not a real iPhone. Tell me what still needs a quick check in my hand.

# Out of scope for now

Live real-time multiplayer, accounts and servers, global leaderboards, castle raiding, monetization, native app store versions, chat.

# Assumptions you may challenge

- One fight decides a duel, with no best-of-three.
- Team position does not matter; speed decides who acts first.
- The game has no name yet. Bring me three original options at M1, with a recommendation, after checking that they are not already used by a well-known game.

# Start now

Inspect the repository, save this brief, and write a short plan. Then begin M0 and continue into M1 without waiting for approval. If GitHub Pages needs a setting that only I can change, tell me the exact taps once, and keep building in the meantime.

---

# Later direction from the owner (wins over anything above that conflicts)

**2026-12-30, word for word:** "Urgent re-direction- I want to alter the game structure so that it's based on uniqueness and customization of a player's individual personal wizard, and that's what they take to duel. The main artifacts to chase after should be unique individual player wands (should be a big deal and differentiator), and rare and unique pets."

**The owner's answers to the follow-up questions**
- Duel format: my wizard + 1 pet, against one rival and their pet.
- Wands: hunt many, bond with one. Each wand is generated one of a kind, with its own look, name and magic. The bonded wand grows and changes from how you duel.
- Rarity: a little stronger. Unusual magic plus a small edge.
- My wizard: looks + a magical nature. Both can be changed later.
- Pets: hand-designed species, but each animal has its own markings, temperament and sometimes a rare mutation.
- The drawn characters: rivals who become residents once beaten.
- Wand finds: about one a day, each with its own ceremony. Truly rare ones take a week or two, with protection against bad luck.

**2026-12-30, after playing M1, word for word:** "Dueling needs to be redesigned to be more interactive, I also don't like the spell book 3-spell format, I think you should have the option to bring 3 spell types into the duel instead and use them at your discretion, and there should be a 'magic' system where each spell costs magic, some replenish it, or it's higher or lower based on wand and pet, etc. and I think duels should be randomized and built for infinity, instead of a set six opponents. The game should feel like an endless gameplay loop of getting better and better and should be built around dueling bots but also the option to duel another real player live (build the real player feature later but just keep it in mind for now)"

Also: "I also want text to be slightly easier to read, without changing anything else about the art style."

**The owner's answers to eight questions**
- Rhythm: take turns.
- Hand: three spell types, each with a cheap, a medium and an expensive spell.
- Magic: refills a little each round. The wand sets how much you hold and how fast it returns; pets can bend it.
- Knowledge: you see the opponent's types and magic, not what they are about to do.
- On their turn: a hidden guard, bought beforehand with leftover magic (a block, a bounce or a trap).
- Endless loop: climbs against ever tougher random wizards, with a reward choice between duels. A loss ends the climb; wands, pets and upgrades are kept.
- Growth: real power without a limit. Bots grow too; live duels will match players of similar strength.
- Castle: rooms bought with winnings make you stronger. The six drawn characters are rare bosses who move in when beaten.
