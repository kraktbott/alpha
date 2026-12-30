# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-30 | Working title **Crookwick** | A crooked castle full of wicks. Searches found no game with the name. "Tallowmere" is taken; "Gloamwick" is too close to *Songs of Glimmerwick*. |
| 2026-12-30 | The canvas is drawn at art resolution (about 195 px wide) and scaled by the browser | One pixel density everywhere is guaranteed instead of policed, and it is cheap on mid-range phones. |
| 2026-12-30 | Hand-written service worker, network first for the page | 40 lines instead of a dependency. A new release is always picked up on the next visit; offline still works. |
| 2026-12-30 | The deploy pipeline replays the smoke test against the live site | This build machine cannot reach github.io, so GitHub's machines check it instead. |
| 2026-12-30 | WebKit tests run on CI only | The browser cannot be downloaded here. It approximates Safari; it is not a real iPhone. |
