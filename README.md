# Únikovka — Pro nákup a zpátky potichu

Je půlnoc. Celá chata spí a ty jsi zapomněl nakoupit. Propliž se ven, dojeď do Rožnova, nakup snídani a vrať se před budíkem v 06:00.

**Hrát:** [chata-games.github.io/unikovka/](https://chata-games.github.io/unikovka/)

## Hra

Deset kapitol tvoří jednu noc: hledání věcí, rytmus na schodech, paměťový botník, hledání klíčů a opatrné dveře, zahrada, noční jízda, nákup s pokladnou, jízda domů, návrat věcí a postel. Tři obtížnosti mění hluk, časové limity a přesnost kroků. Pět hvězd odměňuje tichost, rychlý nákup, průchod bez opakování, přesný nákup a správné vrácení věcí.

Nové ručně malované scény a atlas postavy, auta a předmětů vznikly vestavěným nástrojem imagegen. [Prompty a soubory](docs/ART.md).

## Ovládání

| Situace | Dotyk / myš | Klávesnice |
| --- | --- | --- |
| Pokoj | Ťukni na věc nebo místo | Šipky / WASD, Tab a Enter pro věci |
| Schody | Krok v zeleném poli | Mezerník na tlačítku Krok |
| Hledání a úklid | Drž tlačítko 1,2 s | Tab, drž mezerník nebo Enter |
| Dveře | Drž a pouštěj kliku před červenou | Totéž mezerníkem na tlačítku |
| Silnice | Ťukni na pruh, drž Brzdu | ← → / A D, mezerník = brzda |
| Ostatní úkoly | Ťukni na volbu | Tab a Enter |
| Pauza | Tlačítko Ⅱ | Escape |

Hra podporuje telefon na výšku i na šířku, tablet a počítač. Při přepnutí aplikace se zastaví čas. Snížený pohyb respektuje nastavení systému. Zvuk používá Web Audio a spustí se až po prvním vstupu hráče.

Postup se ukládá **na začátku kapitoly** do `localStorage` pod klíčem `unikovka-save`. Ukládá se také zvuk, obtížnost a nejlepší hvězdy. Obnovení stránky zopakuje aktuální kapitolu. V režimu, který blokuje úložiště, lze hrát bez ukládání.

## Spuštění

Hra nemá sestavení ani běhové závislosti. Otevři `index.html` nebo spusť:

```sh
python3 -m http.server 8611
```

Pak otevři `http://localhost:8611`. Všechny cesty jsou relativní; funguje také podadresář `/unikovka/`. Hra nestahuje písmo ani knihovny z cizích serverů. Načítá přibližně 1.2 MB grafiky ve WebP; původní PNG jsou zachovány pro další práci.

## Ověření

Node.js 22 nebo novější je potřeba jen pro testy:

```sh
npm ci
npm run check
npm test
npx playwright install chromium firefox webkit
npm run test:browser
npm run test:edges
```

Test prohlížečů sám spustí server pod `/unikovka/`. Projde všech deset kapitol skutečnými ovládacími prvky a ověří pět hvězd. Dále prověří dotyk, otočení obrazovky, pauzu, zvuk, návrat k uložené kapitole, chybný nákup, konec času, probuzení, opakování a poškozené uložené údaje. Používá Chromium, WebKit a Firefox. Snímky ukládá do `test-results/`.

`test:edges` navíc kontroluje 320 × 568 px, přímé otevření souboru, skutečné držení dotykem, zrušený dotyk a zablokované úložiště.

Rozměry telefonů a tabletů se ověřují v prohlížeči. To není test na fyzickém zařízení. Na Linuxu mohou být potřeba systémové knihovny pro WebKit a Firefox (`npx playwright install-deps`). Pro samostatný test zařízení lze nastavit `UNIKOVKA_TEST_ONLY=android|iphone|tablet`. Vlastní spouštěcí soubor WebKitu lze zadat přes `UNIKOVKA_WEBKIT_EXECUTABLE`.

## Soubory

- `js/engine.js`: obrazovky, vstupy, kapitoly, vykreslení, ukládání.
- `js/model.js`: čisté funkce pro hluk, nákup, hvězdy a kontrolu uložených údajů.
- `js/levels.js`: české texty, obtížnosti a nákupní seznam.
- `js/audio.js`: syntetické zvukové efekty.
- `css/`: rozvržení a ovládací prvky.
- `assets/night/`: nová grafika, originály a soubory pro hru.
- `GAME_SPEC.md`: konečný návrh hry.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` zveřejňuje statickou hru při push do `main`. Jednou nastav **Settings → Pages → Source: GitHub Actions**. Živá adresa: https://chata-games.github.io/unikovka/.

Nadřazený repozitář Chata Games tuto hru také kopíruje jako statický podadresář. Nevyžaduje další sestavení.
