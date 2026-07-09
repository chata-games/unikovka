# 🎮 Únikovka z chaty pro nákup

Česká mobilní webová hra: je půlnoc, zapomněla jsi nakoupit — proplíž se z chaty,
dojeď do Rožnova, nakup ve dvě ráno a vrať se do postele před budíkem v 06:00.
Nikdo se nesmí probudit!

## Spuštění

Čistě statická stránka bez build kroku — stačí otevřít `index.html` v prohlížeči,
nebo spustit libovolný statický server:

```
npx http-server -p 8611 .
```

Hra je navržena mobile-first (na výšku), funguje i myší na desktopu.

## Obsah

- **10 levelů**: probuzení v pokoji, vrzající schody, boty potmě, hledání klíčů,
  útěk zahradou, noční jízda do Rožnova, nákup na čas, jízda za svítání,
  tajný návrat (quick-time) a finále v posteli.
- **3 obtížnosti**: LEHKÁ 🌤 · TĚŽKÁ 🌙 · NINJA 🥷 (bez baterky!)
- **HLUK metr** — vzbudíš někoho, prohráváš. Hluk pomalu klesá, srdce buší od 70 %.
- **5 hvězdiček** za tichost, rychlost nákupu, žádné probuzení, správný nákup
  a vrácení věcí na místo. Nejlepší výsledky se ukládají (localStorage).
- Zvuky generované WebAudio (vrzání, prásk, klakson, budík…), tlačítko ztlumení.

## Vývoj

- `js/levels.js` — definice levelů a obtížností, `js/engine.js` — herní logika,
  `js/audio.js` — WebAudio efekty.
- Dev skok na level: otevři `index.html#level=7` (1–10).
- `tools/gen_assets.sh` — batch generování grafiky (Codex imagegen); pozadí
  komprimovaná na JPEG, sprite chroma-key přes ImageMagick.
