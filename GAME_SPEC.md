# Únikovka z chaty pro nákup — Game Specification

A Czech-language, mobile-first stealth/escape web game. The player (a girl) wakes at
midnight in a family cabin (chata), realizes she forgot to buy groceries, and must
sneak out, drive to Rožnov, shop at 2 AM, and sneak back to bed before the 6:00 alarm —
without waking anyone.

## Tech constraints (hard requirements)

- **Pure static site, no build step.** Vanilla HTML + CSS + JS. Classic `<script>` tags
  (NO ES modules — must work from `file://`). No external CDNs, no frameworks, no fetch
  of JSON at runtime (inline all data in JS).
- Files: `index.html`, `css/style.css`, `js/audio.js`, `js/engine.js`, `js/levels.js`
  (split levels into more files if cleaner, e.g. `js/levels1.js` / `js/levels2.js`).
- **Mobile/tablet first, portrait primary.** Touch controls with big thumb-friendly
  buttons (min 56px tall), `touch-action: manipulation`, no 300ms delay, no text
  selection on buttons, `viewport-fit=cover`, safe-area insets. Must also be fully
  playable with mouse on desktop. Landscape must not break (center the game column,
  max-width ~560px).
- All UI text in **Czech** (informal, playful, feminine grammatical forms for the
  player — e.g. "Zapomněla jsi nakoupit!"). Emoji used generously as in the design doc.
- All sound effects generated with **WebAudio** (no audio files): creak (vrz), crash
  (prásk), footstep tap, car engine hum, horn, item pickup blip, cash register,
  heartbeat when noise is high, alarm clock at the end, victory jingle. Audio context
  unlocked on first user gesture. Mute toggle 🔊/🔇 in the HUD, persisted.
- **localStorage** key `unikovka-save`: best stars per difficulty, mute, last difficulty.

## Assets (already in `assets/`, PNG, portrait ~1024×1536 unless noted)

| file | use |
|---|---|
| `bg_title.png` | title screen + victory backdrop |
| `bg_bedroom.png` | Level 1 & Level 10 |
| `bg_stairs.png` | Level 2 & stairs part of Level 9 |
| `bg_hall.png` | Level 3 & hall part of Level 9 |
| `bg_living.png` | Level 4 |
| `bg_yard.png` | Level 5 & yard part of Level 9 |
| `bg_road.png` | Level 6 (night drive) |
| `bg_shop.png` | Level 7 |
| `bg_dawn.png` | Level 8 (dawn drive) |
| `sprite_girl.png` | player character, transparent background (~1024×1536, mostly empty margins) |

Backgrounds are used as scene backdrops via CSS `background-size: cover`. Apply a dark
overlay/vignette so UI stays readable. If an asset file is missing, the game must still
work (fallback to a dark gradient) — check via `onerror` or just let CSS gradient sit
under the image.

## Global systems

### Screens / flow
Title screen → difficulty select → intro story card → Levels 1..10 → victory screen.
Each level starts with a short story card (title + 1–2 sentences + "ZAČÍT" button) and
ends with a level-complete card showing noise made, time, and stars earned for that
level. Failing a level shows a fail card ("😱 Někdo se probudil!") with "ZKUSIT ZNOVU"
(restarts that level only, small time penalty on the game clock).

### HUD (persistent during levels)
- Game clock (starts 00:00, advances per level — scripted; reaching 06:00 before
  finishing = fail the run back to that level's retry).
- Noise meter: `HLUK 🤫 ▰▰▱▱▱` — a 10-segment bar. Noise decays slowly over time.
  When full → wake-up fail. At ≥70% play heartbeat sound and pulse the bar red.
- Inventory strip (emoji icons of carried items).
- Mute button, and a "restart level" button.

### Difficulty (chosen on title screen)
- **LEHKÁ 🌤** — flashlight available, noise decays fast, 25% steps creak, generous timers.
- **TĚŽKÁ 🌙** — smaller flashlight radius, noise decays slowly, 45% steps creak, tighter timers.
- **NINJA 🥷** — no flashlight at all (very dark scenes), 60% creak, every noise ×1.5, tightest timers.

### Stars (victory screen, 5 categories, each ⭐ or ☆)
⭐ tichá myška (total noise < threshold) · ⭐ rychlá nákupčí (shopping time) ·
⭐ nikdo se nevzbudil (no fails whole run) · ⭐ správný nákup (no wrong items bought) ·
⭐ vše na místě (Level 9/10 items returned correctly). Show best per difficulty from save.

## Levels

### Level 1 — 🌙 Probuzení v pokoji (bedroom search)
Dark bedroom scene with ~8 tappable hotspots (postel, skříň, stůl, židle s oblečením,
okno, poličky…). Scene is nearly black; player has a "POUŽÍT BATERKU" toggle (except
NINJA) that reveals a radial light circle following touch/drag; alternatively
"ROZSVÍTIT VELKÉ SVĚTLO" reveals everything but adds big noise risk (chance someone
stirs = noise spike). Hotspots hide the 5 needed items: 🔦 baterka, 🔑 klíč od dveří,
👕 oblečení, 📱 telefon, 🎒 batoh. Some hotspots are noisy traps (vrzavá skříň).
Buttons: VZÍT VĚC (on found item), POUŽÍT BATERKU, OTEVŘÍT DVEŘE (needs 🔑 + 👕 dressed
+ 🎒). Taking clothes triggers a tiny "oblékání" moment (hold button 2s quietly).
Exit door → Level 2.

### Level 2 — 🥷 Ninja na schodech
Staircase of 10 steps rendered as tappable planks going down the screen. Each step is
secretly creaky or safe (random per run, per difficulty %). Player moves one step at a
time via two buttons: **JÍT POTICHU** (slow, creaky step gives small noise + "VRRRZ!"
toast) and **BĚŽET** (advances 2 steps, but creaky steps give big noise). Before
stepping, the player can "PODÍVAT SE" (costs 1 in-game minute) to get a hint: the next
step wiggles slightly if creaky. Random obstacle events on some steps (spící kočka 🐈,
vrzající zábradlí) with a 2-choice prompt (e.g. PŘEKROČIT / POHLADIT). Reach bottom →
Level 3.

### Level 3 — 👟 Boty potichu
A shoe pile: grid of ~12 shoe cards face-down-ish in the dark (emoji shoes 👟🥾👞🩴👠🥿
etc.). Player must find her matching pair (levá + pravá 👟 same color). Buttons per
selected shoe: POSUNOUT (small noise, reveals shoes underneath/neighbors), VZÍT.
Moving too many shoes quickly (3 moves within 2s) → "PRÁSK!" big noise. After both
found: OBOUT LEVOU / OBOUT PRAVOU buttons (must do both). Then → Level 4.

### Level 4 — 🚗 Klíče od auta
Living room with 4 search spots: stůl, bunda, taška, šuplík. Keys are in a random one.
Each spot needs a hold-to-search (press & hold ~1.5s; releasing early = fumble noise).
Wrong spots give funny finds (žvýkačka 🍬, stará účtenka 🧾). Šuplík is extra creaky.
After finding 🔑🚗: door minigame — a vertical "OTEVÍRÁNÍ DVEŘÍ" gauge with a moving
needle; player holds OTEVÍRAT to fill it, but if fill speed exceeds the "vrz zone"
marker (needle into red), creak noise. Fill to 100% quietly → outside → Level 5.

### Level 5 — 🌲 Útěk od chaty
Vertical path from porch (bottom) to car (top) drawn over the yard art: a lane with
5–7 obstacles at fixed rows (větev 🪵, popelnice 🗑, kořen, kaluž). Player advances with
KROK button; before each row, obstacle is silhouetted; buttons PŘEKROČIT / OBEJÍT /
KROK — the correct one depends on obstacle type (shown in a hint the first time; wrong
choice = noise: ŠLÁPNUTÍ NA VĚTEV = krak!, popelnice = PRÁSK!). BATERKA toggle helps
see obstacle type but every 3rd flashlight use risks "svítí to do oken!" noise spike.
At car: ODEMKNOUT AUTO (hold quietly, beep-beep small noise unavoidable → jump into
car) → Level 6.

### Level 6 — 🚙 Cesta do Rožnova (canvas driving)
Canvas (full scene area) pseudo-3D or top-down scrolling 3-lane night road over
`bg_road.png` ambience. Controls: big ⬅️ ➡️ lane buttons, ⬆️ PLYN (hold to speed),
⬇️ BRZDA, 💡 SVĚTLA toggle, 📯 KLAKSON. Hazards spawn ahead: 🦌 srnka (honk 📯 in time
or brake to scare it off — hitting = crash/fail), 🕳 díra (change lane), 🌫 mlha bank
(slow down + lights on or vision shrinks), 🚧 uzavírka (forced lane), 👮 policie
(radar zone: must be under speed limit shown, else caught = fail card "Co děláš venku
ve dvě ráno?!"), ⛽ fuel gauge drains; one čerpací stanice appears mid-route — tap
NATANKOVAT while passing or risk running dry. Distance bar to Rožnov (~90s drive).
Lights off = darker canvas & shorter hazard warning. Arrive → Level 7.

### Level 7 — 🛒 Nákup ve dvě ráno
Timed shopping (e.g. 120s LEHKÁ / 90 / 75). Shop rendered as 4 horizontally scrollable
regály (shelf rows), each with a snap-scroll of product tiles (emoji + Czech name).
Shopping list panel: 🥛 mléko, 🥖 rohlíky (×5!), 🧀 sýr, 🍎 jablka, 🧈 máslo, 🍫 čokoláda.
Decoy items look similar (kefír vs mléko, margarín vs máslo, bílá čokoláda vs čokoláda…).
Tap item → goes to košík. Wrong item can be returned (VRÁTIT, costs 3s). At the end,
pokladna: quick tap-the-beeping-items sequence, then pay. Wrong items left in basket
lose the "správný nákup" star. Timer out = 24h obchod zavírá pokladnu → retry. → Level 8.

### Level 8 — 🚗 Rychle zpátky (dawn driving)
Same driving engine as L6 with `bg_dawn.png` palette, slightly faster hazard rate, and
a visible countdown clock 04:37 → must arrive before 05:30. Fuel carried over. Fog is
replaced by ranní mlha patches; add 🚜 pomalý traktor to overtake. Arrive → Level 9.

### Level 9 — 🥷 Tajný návrat (reverse gauntlet)
A polished quick-time sequence over yard → hall → stairs backdrops: ~10 sequential
prompt cards, each with 2–3 action buttons and a shrinking time ring (tap the right
action before ring closes; wrong/late = noise). Steps mirror the description: potichu
vystoupit z auta, zamknout auto (beep noise dilemma: zamknout tiše dlouhým podržením),
vzít nákup, otevřít dveře pomalu (reuse door gauge), zout boty (levá/pravá in correct
reverse order!), položit boty mezi ostatní, položit klíče přesně kam patří (3-choice
memory: where were they found in L4 — correct spot needed for "vše na místě" star),
projít vrzající schody nahoru (mini stairs, 5 steps, hints remembered from L2 run).

### Level 10 — 🛏️ Zpátky do postele (finale)
Bedroom checklist, each a single quiet hold-button task: schovat baterku, uklidit
oblečení, položit nákup do kuchyně (kitchen inset), svléknout se, lehnout si. Then a
cinematic: screen dims… `06:00 – BUDÍK! ⏰` alarm blares (loud WebAudio), lights up,
victory sequence.

### Victory screen 🏆
"Dokončila jsi Únikovku z chaty pro nákup!" over bg_title, sunrise tint. Star breakdown
(5 stars with labels, animated one by one with jingle), total noise stat, total time,
difficulty played, HRÁT ZNOVU + ZMĚNIT OBTÍŽNOST buttons. Save best result.

## Feel & polish requirements
- Smooth CSS transitions between screens (fade/slide). Scene backgrounds cross-fade.
- Noise events shake the screen slightly and show onomatopoeia toasts (VRRRZ!, PRÁSK!, KRAK!).
- The girl sprite appears in scene corners/positions where it makes sense (walking on
  stairs, standing at the car) — simple bob/step CSS animation, flip with `scaleX(-1)`.
- Dark UI theme: deep indigo background, amber accent (#ffb347-ish), rounded 16px cards,
  soft glows. Buttons: chunky, gradient, active-state scale-down.
- No lorem/placeholder text anywhere. No console errors. 60fps on mobile (throttle
  canvas work, use requestAnimationFrame, avoid layout thrash).
