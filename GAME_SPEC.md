# Únikovka v2 — shipped game design

## Concept

A young man forgot the groceries. He must leave a sleeping Czech cottage at midnight, drive to Rožnov, shop, and return before 06:00. The tone is warm and playful. The player protects the family's sleep throughout the trip. All player text is Czech.

This design replaces the original prototype specification. The rebuilding request permits a new engine, but the final implementation retains a self-contained static site with a small Canvas 2D engine and accessible HTML controls. There are no runtime packages, CDN requests, generated placeholder assets, or required build step.

## One complete night

| Chapter | Play | Completion |
| --- | --- | --- |
| 1. Než vyrazíš | Move to five objects with touch, mouse or keyboard. Quiet mode reduces noise on old floorboards. Optional flashlight; unavailable on Ninja. | Collect flashlight, key, clothes, phone and backpack; choose exit. |
| 2. Každý schod slyší | Time ten steps inside a visible safe interval. Bad timing adds noise but still advances one step. | Reach the bottom. |
| 3. Kde mám druhou? | Preview eight cards for three active seconds, then turn two at a time. | Find both blue sneaker cards. |
| 4. Klíče. A žádný rámus. | Hold to search four places. The seed fixes the key location. Remember it. Then operate a door with rising pressure that falls on release. | Find keys and fully open the door. |
| 5. Po špičkách zahradou | Choose one of three paths in five rows. Each revealed row contains a safe stone, noisy branch and sleeping cat. | Reach the car. |
| 6. Rožnov nespí | Live three-lane driving. Avoid cones, use brake, refill at the middle service stop. The car can take two hits; the third fails. | Drive the full distance. |
| 7. Snídaně se sama nekoupí | Timed shop with six needed products and three decoys. Each roll button adds one roll. Return items with minus buttons. Scan six categories in order. | Have at least the required items, scan and pay. An inexact basket loses a star. |
| 8. Domů před svítáním | Return drive with dawn colors and a higher obstacle rate. Fuel carries over. | Arrive at the cottage. |
| 9. Jako bys tu nebyl | Remember the original key location, close the door with pressure control, put shoes back correctly, then time four stair steps. | Reach the bedroom. Wrong memory choices lose the restoration star. |
| 10. Ještě pět minut… | Five ordered hold actions: food, flashlight, clothes, backpack, bed. | Finish the night and show the morning results. |

## Shared rules

- The story clock starts at 00:00. Active play adds 0.2 story minutes per real second. Each chapter has a minimum journey time, applied on completion. The ten minimum times sum to 260 minutes. Reaching 360 minutes fails the current chapter.
- Noise ranges from 0 to 100. Actions add noise scaled by difficulty. Noise falls only during active play. At 70 the meter changes color and audio adds a heartbeat; at 100 the chapter fails. Total accumulated noise is tracked separately for stars.
- Difficulty: Pohodář (0.8× noise, 3 points/s decay, 32% step window, 120 s shop), Noční host (1×, 1.6/s, 24%, 95 s), Ninja (1.35×, 0.8/s, 18%, 75 s, no flashlight). The drive takes 34/38/42 seconds at full speed.
- Driving: brake reduces speed to 38%. Cones have a visible approach, lane movement is continuous, and collision grants a short invulnerability period. Fuel drains by distance. A refill is available from 35% to 68% of each route.
- Five independent stars: total noise below 150; shopping and scanning within 65 active seconds; no retries; exact shopping basket; correct key and shoe return.
- Save at each chapter start. Retry resets the chapter inventory, fuel and layout to its checkpoint, retains failure count and accumulated noise, and adds two story minutes. A deadline retry clamps time below an unwinnable state.
- A new run replaces the saved checkpoint. Victory clears it and stores the best result per difficulty. Malformed saves are rejected. Storage failure must not block play.

## Input and presentation

Use large HTML buttons around live Canvas scenes. Support pointer capture for hold controls, pointer cancellation, keyboard navigation, and an accessible dialog focus loop. Escape opens pause. Window blur and document hiding cancel held input and pause play. No game time passes while a dialog is open. The game supports portrait and landscape without forcing device orientation.

The visual language is painted cottage art, deep teal shadows, cream text, mint safe states, and amber action states. The atlas contains the player, car, tools, clothes, groceries, cone and cat. WebP versions keep all runtime art near 1.2 MB. Original images and prompts are retained. Reduced-motion mode removes optional movement effects. Audio starts after user input and can be muted persistently.

## Validation

`npm test` checks the deterministic model. `npm run test:browser` plays all ten chapters to a five-star result, then checks mobile and tablet layouts, touch input, keyboard holds, landscape, pause, timeout, noise failure, retry and corrupted saves across three browser engines. No test-only runtime API is exposed by the game.
