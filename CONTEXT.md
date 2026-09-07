# Únikovka — Context

- **Night / noc:** One complete ten-chapter trip from the cottage to the shop and back.
- **Chapter / kapitola:** A playable part of the trip, with an introduction, objective, completion and retry point.
- **Story clock:** The in-game time from midnight to the 06:00 deadline. It advances only during active play and on chapter completion.
- **Noise / hluk:** The current 0–100 disturbance level. It decays during play. At 100 the chapter fails.
- **Total noise:** Accumulated noise across the night, including failed attempts. It determines the quiet star.
- **Checkpoint:** State at the start of the current chapter. Reload and retry return here.
- **Exact basket:** All six required products in their exact quantities, with no decoys. Includes five individual rolls.
- **Restoration:** Returning the keys to their original location and putting the shoes back correctly.
- **Safe interval:** The green part of the moving stair gauge. A step in this interval adds no noise.

The engine uses Canvas 2D for room movement and driving. HTML buttons provide interactions and keyboard support. Pure rules and save validation are in `js/model.js`. Chapter data is in `js/levels.js`. Art prompts are in `docs/ART.md`.
