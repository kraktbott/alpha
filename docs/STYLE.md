# Style

**Feeling:** a candle-lit storybook at midnight. Cozy first, then odd, then slightly worrying. Dry humour, short sentences.

## Art rules
- All art is painted by code in `src/art` and is reproducible: no image files to lose. `Paint`/`Mask` in `paint.ts`.
- One pixel size on screen (about 2.5 CSS px, snapped to the display). Never scale by a fraction, never mix densities.
- Only colours from `palette.ts`. Twelve ramps, cool shadows, warm light. Outlines are ink, never black.
- Moonlight from the upper left. Warm light only from things that would really glow.
- Sizes: wizards 48x64, pets 36x32, icons 20x20, status marks 9x9, wands 44x116.
- Every character reads by silhouette alone: a candle hat, a mushroom cap, moth wings. If two hats look alike, redraw one.
- Colour is never the only cue: statuses have a shape and a word, rarity has gems and a word.

## Type
- Jacquard 12 for big titles only, never for names, numbers or rules. Jersey 20 for everything else: the owner asked for easier reading with no other change to the look. Damage numbers are hand-drawn in `numbers.ts`.
- Smallest text is 17px on a phone. Quiet text is lilac, never dark grey.

## Words
- Rules are plain and exact. Every number a rule uses appears in its text, scaled to the caster (tested). Jokes live in names, stories and flavour text, never inside a rule.
- Original world only. No houses, school years, chosen ones, wood-and-core wands, or round glasses.

## Motion
- Hits: white flash, small knock, specks. Big hits (10+) shake. Combos get larger, higher and faster.
- "Less motion" and the phone's own setting remove shake, bobbing and most particles.
