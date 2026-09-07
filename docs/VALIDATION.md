# Validation — 2026-09-07

## Passed

- JavaScript syntax checks for the engine, data, model and audio.
- Six model tests: journey deadline, scaled noise and wake threshold, exact shopping quantities, five independent star rules, corrupt saves, seeded layouts.
- Complete Chromium playthrough through all ten chapters, using the visible controls. Final result: **5/5 stars**. No chapter skips or runtime test hooks.
- Checkpoint save and reload, continued play, mute persistence and a paused clock.
- Chromium phone layout at 393 × 851 with touch input.
- WebKit phone layout at 390 × 844 with touch input.
- Firefox tablet layout at 820 × 1180 with touch input.
- Landscape at 844 × 390 in all three engines. Driving controls remain inside the viewport.
- Each device test covers memory preview, keyboard holds, braking, pause, shopping timeout, noise failure, retry, incorrect restoration and malformed saved JSON.
- A separate Chromium check at 320 × 568 covers direct `file://` opening, real touch-and-hold, cancelled touch input, and blocked local storage. No horizontal overflow; room controls remain visible.
- No page errors or failed asset requests in the device tests. No page errors in the complete desktop and local-file checks.
- Visual inspection of desktop, phone and landscape screenshots.

## Commands

```sh
npm run check
npm test
npm run test:browser
npm run test:edges
```

The browser suite was run as a full desktop/Android pass and targeted iPhone/tablet passes after fixing a timing assumption in the test runner. The runner now pauses its virtual clock before interactions so that an intended wrong step cannot become a correct step while the browser waits to click.

This Fedora machine needed a temporary WebKit launcher that adds already installed ICU 74 and JPEG 8 compatibility libraries to the browser's library path. It does not change the game or system installation. Standard supported Playwright systems can run the default command. A custom launcher can be passed through `UNIKOVKA_WEBKIT_EXECUTABLE`.

Generated screenshots are in `test-results/` (ignored by Git). They include the title, every chapter, the five-star result, phone scenes, tablet scenes, landscape driving and the small-phone room.

## Scope

The tests use real Chromium, WebKit and Firefox engines with emulated viewport and touch settings. Physical iPhone, Android and tablet hardware was not available. Hardware performance, browser chrome safe-area behavior and device-specific audio output were not measured. The game includes safe-area insets, capped Canvas pixel density, a reduced-motion rule and an audio mute control.

The runtime needs no build step or external library. Five generated WebP files total about 1.2 MB. Original PNG files and exact built-in imagegen prompts are retained in the repository.
