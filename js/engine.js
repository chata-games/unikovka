(function () {
  "use strict";
  const D = window.GameData,
    M = window.GameModel,
    A = window.AudioFX;
  const app = document.querySelector("#app");
  const $ = (s) => document.querySelector(s);
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const images = {},
    storeKey = "unikovka-save";
  const spots = ["Stůl", "Bunda", "Taška", "Šuplík"];
  const itemNames = [
    "Ty",
    "Auto",
    "Baterka",
    "Klíč",
    "Oblečení",
    "Telefon",
    "Batoh",
    "Tenisky",
    "Mléko",
    "Rohlíky",
    "Sýr",
    "Jablko",
    "Máslo",
    "Čokoláda",
    "Kužel",
    "Kočka",
  ];
  const sourceRows = [0, 365, 650, 942, 1254];
  let settings = readSave(),
    run,
    checkpoint,
    state = {},
    mode = "title",
    overlay = false;
  let difficulty = D.difficulties[settings.difficulty]
    ? settings.difficulty
    : "easy";
  let frameTime = 0,
    activeTime = 0,
    levelTime = 0,
    toastUntil = 0,
    rng = Math.random;
  let hold = null,
    braking = false,
    inputKeys = new Set(),
    previousFocus = null;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readSave() {
    try {
      const value = JSON.parse(localStorage.getItem(storeKey) || "{}");
      if (!value || typeof value !== "object") return {};
      const best = {};
      for (const id of Object.keys(D.difficulties)) {
        const n = value.best?.[id];
        best[id] = Number.isFinite(n) ? M.clamp(n, 0, 5) : 0;
      }
      return {
        best,
        muted: value.muted === true,
        difficulty: value.difficulty || value.lastDifficulty,
        checkpoint: M.validRun(value.checkpoint) ? value.checkpoint : null,
      };
    } catch (_) {
      return {};
    }
  }
  function save() {
    settings.difficulty = difficulty;
    try {
      localStorage.setItem(storeKey, JSON.stringify(settings));
    } catch (_) {
      /* Private browsing can disable storage. */
    }
  }
  function sound(name) {
    try {
      A[name]?.();
    } catch (_) {
      /* Play remains available without audio. */
    }
  }
  function announce(text) {
    $("#announcer").textContent = text;
  }
  function icon(index, size = 48) {
    return `<canvas class="sprite" data-sprite="${index}" width="128" height="128" style="width:${size}px;height:${size}px" aria-hidden="true"></canvas>`;
  }
  function sprite(ctx, index, x, y, width, height = width) {
    const atlas = images["night-atlas"];
    if (!atlas) return;
    const row = Math.floor(index / 4),
      col = index % 4;
    const sx = col * 313.5,
      sy = sourceRows[row],
      sw = 313.5,
      sh = sourceRows[row + 1] - sy;
    const scale = Math.min(width / sw, height / sh),
      w = sw * scale,
      h = sh * scale;
    ctx.drawImage(
      atlas,
      sx,
      sy,
      sw,
      sh,
      x + (width - w) / 2,
      y + (height - h) / 2,
      w,
      h,
    );
  }
  function paintIcons() {
    document.querySelectorAll("[data-sprite]").forEach((el) => {
      const c = el.getContext("2d");
      c.clearRect(0, 0, 128, 128);
      sprite(c, Number(el.dataset.sprite), 0, 0, 128);
    });
  }
  function button(label, action, classes = "", extra = "") {
    return `<button type="button" class="${classes}" data-action="${action}" ${extra}>${label}</button>`;
  }
  function topbar(game = false) {
    return `<header class="topbar"><div class="brand"><span class="moon" aria-hidden="true"></span> Únikovka</div>
      ${game ? `<div class="chapter-track" aria-label="Kapitola ${run.level + 1} z 10">${D.levels.map((_, i) => `<span class="chapter-dot ${i < run.level ? "done" : i === run.level ? "current" : ""}"></span>`).join("")}</div>` : ""}
      <div class="top-right">${game ? button("Ⅱ", "pause", "secondary", 'aria-label="Pozastavit hru"') : '<span class="top-note">MALÉ VELKÉ NOČNÍ DOBRODRUŽSTVÍ</span>'}
      ${button(settings.muted ? "♪̸" : "♪", "sound", "sound-button", `aria-label="${settings.muted ? "Zapnout" : "Vypnout"} zvuk" aria-pressed="${!settings.muted}"`)}</div></header>`;
  }
  function title() {
    mode = "title";
    overlay = false;
    hold = null;
    braking = false;
    inputKeys.clear();
    A.heartbeat(false);
    const resume = M.validRun(settings.checkpoint);
    app.innerHTML = `<main class="landing">${topbar()}<section class="hero" aria-labelledby="title">
      <div class="hero-copy"><span class="pill">ČESKÁ HRA · VELMI TICHÁ MISE</span><h1 id="title">Únikovka</h1>
      <h2>Pro nákup.<br>A zpátky potichu.</h2><p>Celá chata spí. Ty jsi ale zapomněl nakoupit. Propliž se do Rožnova a vrať se do postele dřív, než zazvoní budík.</p>
      <div class="hero-actions">${resume ? button("Pokračovat v noci <span>→</span>", "resume-save", "primary") : button("Vyrazit do noci <span>→</span>", "choose", "primary")}
      ${button(resume ? "Nové dobrodružství" : "Jak se hraje", resume ? "choose" : "help", "secondary")}</div>
      <div class="hero-meta"><span>10 kapitol</span><span>8–12 minut</span><span>Dotyk i klávesnice</span></div></div>
      <div class="mission-note"><span class="eyebrow">TVŮJ PLÁN NA DNEŠEK</span><strong>00:00 → 06:00</strong>Ven. Nakoupit. Zpátky.<br>A hlavně nikoho nevzbudit.</div>
      </section><section class="feature-row" aria-label="O hře"><div class="feature"><span class="feature-num">01</span><div><h3>Každý krok se počítá</h3><p>Vrzající schody, spící kočka a tvoje nervy.</p></div></div>
      <div class="feature"><span class="feature-num">02</span><div><h3>Město ještě nespí</h3><p>Noční silnice a jeden zapomenutý nákup.</p></div></div>
      <div class="feature"><span class="feature-num">03</span><div><h3>Do šesti pod peřinou</h3><p>Vrať všechno na místo. Nikdo nic nepozná.</p></div></div></section>
      <footer class="footer"><span>CHATA GAMES · VYTVOŘENO PRO MALÉ ÚTĚKY</span><span>${settings.best && Math.max(...Object.values(settings.best)) > 0 ? `Tvůj nejlepší útěk <span class="stars">${"★".repeat(Math.max(...Object.values(settings.best)))}</span>` : "Sluchátka doporučena. Ticho povinné."}</span></footer></main>`;
  }
  function modal(content, { closable = false, focus = true } = {}) {
    clearModal();
    previousFocus = document.activeElement;
    overlay = true;
    hold = null;
    braking = false;
    inputKeys.clear();
    A.heartbeat(false);
    const el = document.createElement("div");
    el.className = "modal-backdrop";
    el.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title">${closable ? button("×", "close", "close", 'aria-label="Zavřít"') : ""}${content}</section>`;
    app.append(el);
    paintIcons();
    if (focus) el.querySelector("button")?.focus();
  }
  function clearModal() {
    $(".modal-backdrop")?.remove();
    overlay = false;
  }
  function closeModal() {
    clearModal();
    previousFocus?.isConnected && previousFocus.focus();
  }
  function choose() {
    modal(
      `<span class="eyebrow">NEŽ VŠICHNI USNOU</span><h2 id="dialog-title">Jak tichý budeš?</h2><p>Vyber si obtížnost. Každá noc má vlastní nejlepší výsledek.</p>
      <div class="difficulty-list">${Object.entries(D.difficulties)
        .map(([id, d]) =>
          button(
            `<span>${d.label}<small>${d.detail}</small></span><span class="stars">${"★".repeat(settings.best?.[id] || 0)}</span>`,
            `difficulty:${id}`,
            `difficulty ${difficulty === id ? "selected" : ""}`,
            `aria-pressed="${difficulty === id}"`,
          ),
        )
        .join("")}</div>
      ${M.validRun(settings.checkpoint) ? "<p>Nová noc nahradí uložený postup.</p>" : ""}<div class="modal-actions">${button("Začít dobrodružství →", "new", "primary")}</div>`,
      { closable: true },
    );
  }
  function help() {
    modal(
      `<span class="eyebrow">RYCHLÝ PLÁN</span><h2 id="dialog-title">Hlavně potichu.</h2><p>Deset krátkých kapitol tě provede celou nocí. Před každou dostaneš jasný úkol.</p><ul class="help-list"><li>Ťukej na věci. V pokoji můžeš také chodit šipkami nebo WASD.</li><li>Na schodech stiskni Krok v zeleném poli.</li><li>Při prohledávání drž tlačítko. U dveří ho pouštěj, aby tlak klesl.</li><li>Auto řiď šipkami, A/D nebo dotykem na pruh. Drž mezerník či Brzdu pro zpomalení.</li><li>Hluk pomalu klesá. Při 100 % někoho vzbudíš.</li><li>Pauza zastaví čas. Hra se ukládá mezi kapitolami.</li></ul><div class="modal-actions">${button("Rozumím", "close", "primary")}</div>`,
      { closable: true },
    );
  }
  function startRun(resume = false) {
    run = resume ? clone(settings.checkpoint) : M.createRun(difficulty);
    difficulty = run.difficulty;
    checkpoint = clone(run);
    settings.checkpoint = clone(run);
    save();
    mode = "game";
    clearModal();
    beginLevel();
  }
  function sceneBase() {
    const l = D.levels[run.level];
    app.innerHTML = `<main class="game-shell">${topbar(true)}<section class="hud" aria-label="Stav hry">
      <div class="hud-title"><span class="chapter-number">${String(run.level + 1).padStart(2, "0")}</span><div><div class="eyebrow">${l.place}</div><h1>${l.title}</h1></div></div>
      <div class="noise-meter"><div class="meter-label"><span>HLUK V CHATĚ</span><span id="noise-label">0 %</span></div><div class="meter" role="meter" aria-label="Hluk" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="noise-fill" class="meter-fill"></div></div></div>
      <div class="clock"><span id="clock">${M.clock(run.minutes)}</span> <small>/ 06:00</small></div></section>
      <div class="game-layout"><section class="play-panel" aria-label="Herní plocha"><div class="scene ${run.level === 7 ? "dawn" : ""}" id="scene"><div class="scene-bg" style="background-image:url('assets/night/${l.image}.webp')"></div>
      <span class="scene-badge">${l.kind === "drive" ? "NOČNÍ JÍZDA" : "NIKOHO NEVZBUDIT"}</span><span class="scene-goal" id="goal"></span><div id="play"></div></div>
      <div id="controls" class="controls"></div><div id="status" class="status-line" role="status"></div></section>
      <aside class="sidebar"><section class="side-card"><span class="eyebrow">MALÝ PLÁN, VELKÁ NOC</span><h2 id="objective-title">Tvůj úkol</h2><div id="objectives"></div><p id="hint">${l.hint}</p></section>
      <section class="side-card"><span class="eyebrow">TVŮJ BATOH</span><div class="inventory" id="inventory"></div><div class="quiet-tip"><span aria-hidden="true">☾</span><span><strong>Nespěchej zbytečně.</strong><br>Chvíle ticha sníží hluk.</span></div></section></aside></div></main>`;
    inventory();
    hud();
  }
  function beginLevel(skipIntro = false) {
    clearModal();
    mode = "game";
    hold = null;
    braking = false;
    activeTime = 0;
    levelTime = 0;
    rng = M.random(run.seed + run.level * 1009);
    state = { kind: D.levels[run.level].kind, completed: false };
    sceneBase();
    const setup = {
      search: searchSetup,
      stairs: stairsSetup,
      shoes: shoesSetup,
      keys: keysSetup,
      yard: yardSetup,
      drive: driveSetup,
      shop: shopSetup,
      return: returnSetup,
      finale: finaleSetup,
    };
    setup[state.kind]();
    paintIcons();
    if (!skipIntro) {
      const l = D.levels[run.level];
      modal(
        `<span class="eyebrow">KAPITOLA ${String(run.level + 1).padStart(2, "0")} / 10 · ${l.place}</span><h2 id="dialog-title">${l.title}</h2><p>${l.intro}</p><div class="modal-actions">${button("Jdeme na to →", "play", "primary")}</div>`,
      );
    }
  }
  function objective(texts, done = []) {
    $("#objectives").innerHTML = texts
      .map(
        (t, i) =>
          `<div class="objective ${done.includes(i) ? "done" : ""}"><span class="check">${done.includes(i) ? "✓" : ""}</span><span>${t}</span></div>`,
      )
      .join("");
  }
  function inventory() {
    $("#inventory").innerHTML = run.inventory.length
      ? run.inventory.map((n) => icon(n, 34)).join("")
      : '<span class="muted" style="font-size:12px">Zatím prázdný</span>';
    paintIcons();
  }
  function status(text, warn = false) {
    const el = $("#status");
    if (el) {
      if (el.textContent !== text) el.textContent = text;
      el.classList.toggle("warn", warn);
    }
  }
  function toast(text) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      $("#scene").append(el);
    }
    el.textContent = text;
    toastUntil = activeTime + 2;
    announce(text);
  }
  function noise(amount, text = "Vrrrz… někdo se zavrtěl.") {
    if (overlay || mode !== "game") return;
    sound(amount > 25 ? "crash" : "creak");
    toast(text);
    const woke = M.addNoise(run, amount);
    hud();
    if (woke)
      fail(
        "Někdo se probudil!",
        "Tenhle zvuk bylo slyšet až v podkroví. Zkus kapitolu znovu a dej si mezi hlučnými kroky pauzu.",
      );
  }
  function hud() {
    if (!$("#clock")) return;
    $("#clock").textContent = M.clock(run.minutes);
    $("#noise-label").textContent = `${Math.round(run.noise)} %`;
    $("#noise-fill").style.width = `${run.noise}%`;
    $(".noise-meter").classList.toggle("noise-high", run.noise >= 70);
    $(".noise-meter [role=meter]").setAttribute(
      "aria-valuenow",
      Math.round(run.noise),
    );
  }
  function finish() {
    if (overlay || state.completed) return;
    state.completed = true;
    hold = null;
    braking = false;
    // Each chapter has a minimum journey time; slow play can take longer.
    run.minutes = Math.max(
      run.minutes,
      checkpoint.minutes + D.levels[run.level].duration,
    );
    if (run.minutes >= 360) {
      state.completed = false;
      fail(
        "Budík byl rychlejší.",
        "Je šest. Na další pokus máš novou šanci projít tuto kapitolu rychleji.",
      );
      return;
    }
    sound("jingle");
    hud();
    if (run.level === 9) {
      victory();
      return;
    }
    modal(
      `<span class="eyebrow">KAPITOLA ${run.level + 1} DOKONČENA</span><h2 id="dialog-title">O kousek blíž peřině.</h2><p>${run.level === 3 ? `Klíče byly tady: ${spots[run.keySpot]}. Zapamatuj si to na cestu zpátky.` : run.level === 6 ? "Nákup je v autě. Teď ještě bezpečně domů." : "Dobrá práce. Chata zatím spí a tvoje noční mise pokračuje."}</p><div class="summary-grid"><div><strong>${M.clock(run.minutes)}</strong><span>čas v příběhu</span></div><div><strong>${Math.round(run.noise)} %</strong><span>aktuální hluk</span></div></div><div class="modal-actions">${button("Další kapitola →", "next", "primary")}</div>`,
    );
  }
  function next() {
    run.level++;
    checkpoint = clone(run);
    settings.checkpoint = clone(checkpoint);
    save();
    beginLevel();
  }
  function fail(titleText, description) {
    if (overlay) return;
    run.failures++;
    state.failed = true;
    A.heartbeat(false);
    checkpoint.failures = run.failures;
    checkpoint.totalNoise = run.totalNoise;
    settings.checkpoint = clone(checkpoint);
    save();
    modal(
      `<span class="eyebrow">TOHLE NEBYLO V PLÁNU</span><h2 id="dialog-title">${titleText}</h2><p>${description}</p><p>Zopakuješ jen tuto kapitolu. Předchozí postup zůstane. Další pokus přidá dvě minuty.</p><div class="modal-actions">${button("Zkusit kapitolu znovu", "retry", "primary")}${button("Hlavní nabídka", "menu", "secondary")}</div>`,
    );
  }
  function retry() {
    const failures = run.failures + (state.failed ? 0 : 1),
      total = run.totalNoise;
    run = clone(checkpoint);
    run.failures = failures;
    run.totalNoise = total;
    run.noise = Math.min(run.noise, 25);
    // Retry remains possible even after the deadline; it cannot trap a save at 06:00.
    run.minutes = Math.min(run.minutes + 2, 330 - D.levels[run.level].duration);
    checkpoint = clone(run);
    settings.checkpoint = clone(run);
    save();
    beginLevel();
  }
  function pause() {
    if (mode !== "game" || overlay) return;
    modal(
      `<span class="eyebrow">CHATA CHVÍLI POČKÁ</span><h2 id="dialog-title">Malá noční pauza.</h2><p>Čas i hluk stojí. Uložený postup začíná na začátku této kapitoly.</p><div class="modal-actions">${button("Pokračovat", "close", "primary")}${button("Znovu kapitolu", "retry", "secondary")}${button("Hlavní nabídka", "menu", "secondary")}</div>`,
    );
  }
  function victory() {
    const earned = M.stars(run),
      count = earned.filter(Boolean).length;
    settings.best ||= {};
    settings.best[difficulty] = Math.max(settings.best[difficulty] || 0, count);
    settings.checkpoint = null;
    save();
    modal(`<img class="victory-art" src="assets/night/midnight-cottage.webp" alt="Klidná chata v lese"><span class="eyebrow">06:00 · DOBRÉ RÁNO!</span><h2 id="dialog-title">Ty? Celou noc v posteli.</h2><p>Snídaně je zachráněná. Vrátil ses v ${M.clock(run.minutes)}. Tvoje malá velká noční mise je hotová.</p><div class="big-stars" aria-label="${count} z 5 hvězd">${earned.map((v) => (v ? "★" : "☆")).join("")}</div>
      ${["Tichý jako myška — celkem pod 150 hluku", "Rychlý nákupčí — nákup do 65 sekund", "Nikdo se nevzbudil — bez opakování", "Správný nákup — přesně podle seznamu", "Vše na místě — klíče i boty správně"].map((text, i) => `<div class="achievement"><span>${earned[i] ? "★" : "☆"}</span>${text}</div>`).join("")}
      <p style="margin-top:20px">${D.difficulties[difficulty].label} · Nejlepší výsledek: ${settings.best[difficulty]}/5</p><div class="modal-actions">${button("Ještě jednu noc", "choose", "primary")}${button("Hlavní nabídka", "menu", "secondary")}</div>`);
  }

  function searchSetup() {
    state.player = { x: 50, y: 60 };
    state.target = null;
    state.sneak = true;
    state.flash = false;
    state.collected = [];
    state.items = [
      { icon: 2, x: 20, y: 31 },
      { icon: 3, x: 73, y: 25 },
      { icon: 4, x: 80, y: 62 },
      { icon: 5, x: 17, y: 75 },
      { icon: 6, x: 50, y: 39 },
    ];
    $("#play").innerHTML =
      '<canvas id="world" aria-label="Pokoj. Ťukni na věc nebo se pohybuj šipkami."></canvas>' +
      state.items
        .map(
          (item, i) =>
            `<button class="hotspot" data-action="collect:${i}" style="left:${item.x}%;top:${item.y}%" aria-label="Vzít: ${itemNames[item.icon]}">${icon(item.icon, 40)}<span>${itemNames[item.icon]}</span></button>`,
        )
        .join("") +
      button("Ke schodům →", "search-exit", "primary map-exit", "disabled");
    $("#controls").innerHTML =
      button("✓ Plížit se", "sneak", "active", 'aria-pressed="true"') +
      (difficulty !== "ninja"
        ? button("Baterka", "flash", "", 'aria-pressed="false"')
        : "") +
      '<span class="controls-note">Ťukni na cíl · šipky / WASD pro pohyb</span>';
    objective(["Najít pět věcí", "Dojít ke schodům"]);
    $("#goal").textContent = "0 / 5 věcí";
    status("Zlaté značky jsou věci k sebrání. Pruhy na podlaze vržou.");
  }
  function collect(index) {
    if (state.collected.includes(index)) return;
    const item = state.items[index];
    state.target = { x: item.x, y: item.y, item: index };
    status(`Jdeš pro: ${itemNames[item.icon]}.`);
  }
  function updateSearch(dt) {
    const p = state.player,
      speed = state.sneak ? 22 : 40;
    let dx =
      (inputKeys.has("ArrowRight") || inputKeys.has("d") ? 1 : 0) -
      (inputKeys.has("ArrowLeft") || inputKeys.has("a") ? 1 : 0);
    let dy =
      (inputKeys.has("ArrowDown") || inputKeys.has("s") ? 1 : 0) -
      (inputKeys.has("ArrowUp") || inputKeys.has("w") ? 1 : 0);
    let moving = !!(dx || dy);
    if (moving) state.target = null;
    else if (state.target) {
      dx = state.target.x - p.x;
      dy = state.target.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 1.3) {
        const index = state.target.item;
        state.target = null;
        if (index !== undefined && !state.collected.includes(index)) {
          state.collected.push(index);
          const item = state.items[index];
          run.inventory.push(item.icon);
          const el = $(`[data-action="collect:${index}"]`);
          el.disabled = true;
          el.classList.add("collected");
          $("#goal").textContent = `${state.collected.length} / 5 věcí`;
          inventory();
          sound("blip");
          toast(`${itemNames[item.icon]} v batohu.`);
          if (state.collected.length === 5) {
            $('[data-action="search-exit"]').disabled = false;
            objective(["Najít pět věcí", "Dojít ke schodům"], [0]);
            status("Všechno máš. Můžeš ke schodům.");
          }
        }
      } else moving = true;
    }
    if (moving) {
      const len = Math.hypot(dx, dy);
      p.x = M.clamp(p.x + (dx / len) * speed * dt, 8, 92);
      p.y = M.clamp(p.y + (dy / len) * speed * dt, 18, 85);
      if (p.y > 48 && p.y < 54 && activeTime > (state.creakAt || 0)) {
        state.creakAt = activeTime + 1.5;
        noise(
          state.sneak ? 5 : 22,
          state.sneak ? "Opatrně přes stará prkna." : "VRRZ! Radši se pliž.",
        );
      }
    }
    drawSearch();
  }
  function canvas() {
    const el = $("#world");
    if (!el) return null;
    const rect = el.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr),
      h = Math.round(rect.height * dpr);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    const ctx = el.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    return { ctx, w: rect.width, h: rect.height };
  }
  function drawSearch() {
    const c = canvas();
    if (!c) return;
    const { ctx, w, h } = c,
      p = state.player;
    ctx.fillStyle = "rgba(218,157,90,.25)";
    ctx.fillRect(w * 0.08, h * 0.49, w * 0.84, h * 0.03);
    ctx.strokeStyle = "#e9bb7270";
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h * 0.5);
    ctx.lineTo(w * 0.92, h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.target) {
      ctx.strokeStyle = "#e9bb72";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        (state.target.x / 100) * w,
        (state.target.y / 100) * h,
        15,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    if (state.flash) {
      const g = ctx.createRadialGradient(
        (p.x / 100) * w,
        (p.y / 100) * h,
        5,
        (p.x / 100) * w,
        (p.y / 100) * h,
        130,
      );
      g.addColorStop(0, "#fff3b555");
      g.addColorStop(1, "#fff3b500");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (difficulty === "ninja") {
      ctx.fillStyle = "#00151b66";
      ctx.fillRect(0, 0, w, h);
    }
    const bob =
      state.target && !reducedMotion ? Math.sin(activeTime * 12) * 2 : 0;
    ctx.fillStyle = "#041b2299";
    ctx.beginPath();
    ctx.ellipse(
      (p.x / 100) * w,
      (p.y / 100) * h + 26,
      18,
      6,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    sprite(ctx, 0, (p.x / 100) * w - 32, (p.y / 100) * h - 35 + bob, 64, 68);
  }

  function timingMarkup() {
    const width = D.difficulties[difficulty].window * 100;
    return `<div class="timing-panel"><div class="timing-bar" role="img" aria-label="Ručička se pohybuje. Krok je tichý uprostřed zeleného pole."><span class="timing-safe" style="left:${50 - width / 2}%;width:${width}%"></span><span class="timing-needle" id="needle"></span></div><div class="timing-labels"><span>VRŽE</span><span>TEĎ POTICHU</span><span>VRŽE</span></div></div>`;
  }
  function stairsSetup(total = 10) {
    state.steps = 0;
    state.stepTotal = total;
    state.lastStep = -1;
    state.phase = 0;
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Stačí správný okamžik.</h2><div class="stairs-visual">${Array.from({ length: total }, (_, i) => `<span class="stair-plank ${i === 0 ? "next" : ""}" style="width:${65 + (i / total) * 35}%;margin:auto"></span>`).join("")}</div>${timingMarkup()}<p id="step-feedback">Sleduj ručičku. V zeleném poli je krok tichý.</p></div>`;
    $("#controls").innerHTML =
      button("Krok potichu", "step", "primary") +
      '<span class="controls-note">Ťukni na Krok · nebo mezerník</span>';
    $("#goal").textContent = `0 / ${total} schodů`;
    objective([`Projít ${total} schodů`, "Nevzbudit rodinu"]);
  }
  function step() {
    if (activeTime - state.lastStep < 0.45) return;
    state.lastStep = activeTime;
    const safe =
      Math.abs(state.phase - 0.5) <= D.difficulties[difficulty].window / 2;
    if (!safe) {
      noise(28, "VRRZ! Příště počkej na zelenou.");
      if (overlay) return;
      $("#step-feedback").textContent =
        "Schod zavrzal. Dej hluku chvíli na zklidnění.";
    } else {
      sound("tap");
      $("#step-feedback").textContent = "Ani prkno neceklo. Ještě jeden…";
    }
    state.steps++;
    const planks = document.querySelectorAll(".stair-plank");
    planks.forEach((p, i) => {
      p.classList.toggle("passed", i < state.steps);
      p.classList.toggle("next", i === state.steps);
    });
    $("#goal").textContent = `${state.steps} / ${state.stepTotal} schodů`;
    if (state.steps === state.stepTotal) finish();
  }
  function updateTiming() {
    state.phase =
      (Math.sin(
        activeTime * (difficulty === "ninja" ? 3.8 : 2.8) - Math.PI / 2,
      ) +
        1) /
      2;
    const el = $("#needle");
    if (el) el.style.left = `${state.phase * 99}%`;
  }

  function shoesSetup() {
    state.cards = M.shuffle([7, 7, 15, 15, 6, 6, 4, 4], rng);
    state.open = [];
    state.preview = true;
    state.flipUntil = 0;
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Zapamatuj si svoje boty.</h2><div class="memory-grid">${state.cards.map((n, i) => button(`${icon(n, 62)}<small>${itemNames[n]}</small>`, `shoe:${i}`, "memory-card revealed", `aria-label="Karta ${i + 1}: ${itemNames[n]}"`)).join("")}</div><p id="memory-hint">Máš 3 sekundy na zapamatování.</p></div>`;
    $("#controls").innerHTML = button(
      "Už si pamatuju",
      "hide-shoes",
      "primary",
    );
    objective(["Najít obě modré tenisky", "Ostatní věci nechat v botníku"]);
    $("#goal").textContent = "NAJDI SVŮJ PÁR";
  }
  function hideShoes() {
    if (!state.preview) return;
    state.preview = false;
    renderShoes();
    $("#memory-hint").textContent = "Otoč dvě karty s modrými teniskami.";
    $("#controls").innerHTML =
      '<span class="controls-note">Vyber dvě karty. Špatná dvojice se zase otočí.</span>';
  }
  function renderShoes() {
    document.querySelectorAll(".memory-card").forEach((el, i) => {
      const visible = state.preview || state.open.includes(i);
      el.classList.toggle("revealed", visible);
      el.innerHTML = visible
        ? `${icon(state.cards[i], 62)}<small>${itemNames[state.cards[i]]}</small>`
        : '<span aria-hidden="true">☾</span>';
      el.setAttribute(
        "aria-label",
        visible
          ? `Karta ${i + 1}: ${itemNames[state.cards[i]]}`
          : `Otočit kartu ${i + 1}`,
      );
    });
    paintIcons();
  }
  function shoe(index) {
    if (state.preview || state.open.includes(index) || state.open.length === 2)
      return;
    sound("tap");
    state.open.push(index);
    renderShoes();
    if (state.open.length === 2) {
      if (state.open.every((i) => state.cards[i] === 7)) {
        run.inventory.push(7);
        inventory();
        finish();
      } else {
        state.flipUntil = activeTime + 1.2;
        noise(15, "Tohle nejsou tvoje dvě tenisky.");
      }
    }
  }

  function keysSetup() {
    state.keySpot = Math.floor(rng() * 4);
    state.searched = [];
    state.sub = "search";
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Někde tu musí být.</h2><div class="hold-grid">${spots.map((s, i) => `<button class="hold-button" data-hold="key:${i}" aria-label="Prohledat: ${s}. Drž 1,2 sekundy.">${icon([5, 4, 6, 3][i], 42)}<span>${s}</span><small>Podrž pro hledání</small></button>`).join("")}</div><p>Drž prst nebo mezerník. V klidu, až do konce.</p></div>`;
    $("#controls").innerHTML = "";
    $("#goal").textContent = "NAJDI KLÍČE";
    objective([
      "Najít klíče od auta",
      "Zapamatovat si místo",
      "Tiše otevřít dveře",
    ]);
  }
  function foundKey(index) {
    state.searched.push(index);
    const el = $(`[data-hold="key:${index}"]`);
    el.disabled = true;
    el.classList.add("complete");
    if (index === state.keySpot) {
      run.keySpot = index;
      if (!run.inventory.includes(1)) run.inventory.push(1);
      inventory();
      sound("blip");
      state.sub = "found";
      $("#goal").textContent = `KLÍČE: ${spots[index].toUpperCase()}`;
      objective(
        [
          "Najít klíče od auta",
          `Zapamatovat si: ${spots[index]}`,
          "Tiše otevřít dveře",
        ],
        [0, 1],
      );
      $("#controls").innerHTML = button(
        "Mám klíče. Ke dveřím →",
        "door",
        "primary",
      );
      status(`Klíče byly tady: ${spots[index]}. Při návratu je sem vrať.`);
      announce(`Klíče: ${spots[index]}`);
    } else {
      sound("tap");
      el.innerHTML = `<span>${spots[index]}</span><small>Tady nejsou.</small>`;
      status(`${spots[index]}: jen stará účtenka. Hledej dál.`);
    }
  }
  function doorSetup(returning = false) {
    state.sub = "door";
    state.returnDoor = returning;
    state.pressure = 0;
    state.door = 0;
    state.creakAt = 0;
    $("#play").innerHTML =
      `<div class="scene-content"><h2>${returning ? "Zavřít. Opatrně." : "Dveře mají lehký spánek."}</h2>${icon(3, 70)}<div class="door-panel"><div class="meter-label"><span>TLAK NA KLIKU</span><span id="pressure-label">0 %</span></div><div class="door-pressure" id="pressure"></div><p>Drž pro pohyb. Pusť před červenou a nech tlak klesnout.</p><div class="door-progress"><span id="door-progress"></span></div><div class="meter-label"><span>${returning ? "ZAVŘENO" : "OTEVŘENO"}</span><span id="door-label">0 %</span></div></div></div>`;
    $("#controls").innerHTML =
      '<button class="primary hold-button" data-hold="door">Podržet kliku</button><span class="controls-note">Drž a pouštěj · mezerník na tlačítku funguje stejně</span>';
    paintIcons();
  }
  function updateDoor(dt) {
    const pressing = hold?.action === "door";
    state.pressure = M.clamp(
      state.pressure + (pressing ? 0.48 : -0.72) * dt,
      0,
      1,
    );
    if (pressing) state.door += dt * 0.18;
    if (state.pressure > 0.8 && activeTime > state.creakAt) {
      state.creakAt = activeTime + 0.8;
      noise(22, "Dveře vržou! Pusť kliku.");
      if (overlay) return;
    }
    $("#pressure").style.setProperty(
      "--pressure",
      Math.min(state.pressure, 0.99),
    );
    $("#pressure-label").textContent = `${Math.round(state.pressure * 100)} %`;
    $("#door-progress").style.width = `${Math.min(state.door * 100, 100)}%`;
    $("#door-label").textContent =
      `${Math.min(Math.round(state.door * 100), 100)} %`;
    if (state.door >= 1) {
      hold = null;
      if (state.returnDoor) {
        state.returnStep++;
        returnChoices();
      } else finish();
    }
  }
  function yardSetup() {
    state.row = 0;
    state.path = Array.from({ length: 5 }, () => Math.floor(rng() * 3));
    state.picks = [];
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Auto už čeká.</h2><div class="yard-grid">${state.path.map((safe, row) => `<div class="yard-row ${row === 0 ? "current" : ""}">${[0, 1, 2].map((col) => button(row === 0 ? yardLabel(safe, col) : "· · ·", `yard:${row}:${col}`, "yard-tile", row > 0 ? "disabled" : "")).join("")}</div>`).join("")}</div><p>Odspodu nahoru. V každé řadě vyber jeden krok.</p></div>`;
    $("#controls").innerHTML = "";
    $("#goal").textContent = "0 / 5 KROKŮ";
    objective(["Projít zahradou", "Nerušit spící kočku"]);
  }
  function yardLabel(safe, col) {
    return col === safe
      ? "◈ Kámen"
      : col === (safe + 1) % 3
        ? "╱ Větev"
        : `${icon(15, 26)} Kočka`;
  }
  function yardStep(row, col) {
    if (row !== state.row) return;
    const safe = state.path[row] === col;
    if (!safe) {
      noise(
        col === (state.path[row] + 1) % 3 ? 29 : 40,
        col === (state.path[row] + 1) % 3
          ? "KRAK! To byla větev."
          : "Mňau! Kočka se ozvala.",
      );
      if (overlay) return;
    } else sound("tap");
    state.picks.push(col);
    state.row++;
    document.querySelectorAll(".yard-row").forEach((el, r) => {
      el.classList.toggle("current", r === state.row);
      el.querySelectorAll("button").forEach((b, c) => {
        b.disabled = r !== state.row;
        if (r === state.row) b.innerHTML = yardLabel(state.path[r], c);
        b.classList.toggle("picked", state.picks[r] === c);
      });
    });
    paintIcons();
    $("#goal").textContent = `${state.row} / 5 KROKŮ`;
    if (state.row === 5) finish();
  }

  function driveSetup() {
    state.lane = 1;
    state.carX = 0.5;
    state.distance = 0;
    state.obstacles = [];
    state.spawn = 1.5;
    state.health = 3;
    state.invincible = 0;
    state.refueled = false;
    state.dawn = run.level === 7;
    $("#play").innerHTML =
      '<canvas id="world" aria-label="Silnice se třemi pruhy. Ťukni na pruh nebo použij šipky."></canvas><div class="drive-dashboard"><span><strong id="speed">70</strong> km/h</span><span id="health">AUTO ● ● ●</span><span>PALIVO <strong id="fuel">100</strong>%</span></div>' +
      button("Doplnit palivo", "refuel", "primary refuel", "hidden");
    $("#controls").innerHTML =
      button("← Vlevo", "left", "", 'aria-label="Přejet doleva"') +
      '<button class="brake" data-hold="brake">Brzda</button>' +
      button("Vpravo →", "right", "", 'aria-label="Přejet doprava"') +
      '<span class="controls-note">← → / A D · mezerník = brzda · nebo ťukni na pruh</span>';
    $("#goal").textContent = state.dawn ? "CHATA · 0 %" : "ROŽNOV · 0 %";
    objective(["Dojet bez nehody", "U benzínky doplnit palivo"]);
    status("Auto jede samo. Měň pruhy a vyhýbej se kuželům.");
  }
  function updateDrive(dt) {
    const factor = braking ? 0.38 : 1,
      duration = D.difficulties[difficulty].drive;
    state.distance += (dt / duration) * factor;
    run.fuel = Math.max(0, run.fuel - dt * 0.92 * factor);
    state.carX += (0.2 + state.lane * 0.3 - state.carX) * Math.min(1, dt * 14);
    state.spawn -= dt * factor;
    if (state.spawn <= 0) {
      state.obstacles.push({
        lane: Math.floor(rng() * 3),
        y: -0.13,
        passed: false,
      });
      state.spawn = (state.dawn ? 1.4 : 1.85) + rng() * 0.7;
    }
    for (const o of state.obstacles) {
      o.y += dt * factor * (state.dawn ? 0.28 : 0.25);
      if (
        !o.passed &&
        o.y > 0.71 &&
        o.y < 0.87 &&
        Math.abs(state.carX - (0.2 + o.lane * 0.3)) < 0.16 &&
        activeTime > state.invincible
      ) {
        o.passed = true;
        state.invincible = activeTime + 1.1;
        state.health--;
        noise(18, "ŤUK! Pozor na kužely.");
        if (overlay) return;
        if (state.health <= 0) {
          fail(
            "Takhle domů nedojedeš.",
            "Auto dostalo tři rány. Sleduj kužely nahoře a měň pruh včas. Brzda ti dá více času.",
          );
          return;
        }
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.y < 1.15);
    const nearest = state.obstacles
      .filter((o) => !o.passed && o.y > -0.02 && o.y < 0.87)
      .sort((a, b) => b.y - a.y)[0];
    status(
      nearest
        ? `Pozor: ${["levý", "prostřední", "pravý"][nearest.lane]} pruh. Přejeď vedle.`
        : "Silnice je volná. Drž se svého pruhu.",
    );
    const fuelStop =
      state.distance > 0.35 && state.distance < 0.68 && !state.refueled;
    $("[data-action=refuel]").hidden = !fuelStop;
    $("#speed").textContent = braking ? "27" : state.dawn ? "75" : "70";
    $("#fuel").textContent = Math.round(run.fuel);
    $("#health").textContent =
      `AUTO ${"● ".repeat(state.health)}${"○ ".repeat(3 - state.health)}`;
    $("#goal").textContent =
      `${state.dawn ? "CHATA" : "ROŽNOV"} · ${Math.min(100, Math.floor(state.distance * 100))} %`;
    if (run.fuel <= 0) {
      fail(
        "Nádrž je prázdná.",
        "Na další pokus doplň palivo. Tlačítko benzínky se objeví uprostřed cesty.",
      );
      return;
    }
    drawDrive();
    if (state.distance >= 1) finish();
  }
  function drawDrive() {
    const c = canvas();
    if (!c) return;
    const { ctx, w, h } = c;
    ctx.drawImage(images["night-road"], 0, 0, w, h);
    if (state.dawn) {
      const dawn = ctx.createLinearGradient(0, 0, 0, h);
      dawn.addColorStop(0, "#e5b97538");
      dawn.addColorStop(1, "#8fb4a214");
      ctx.fillStyle = dawn;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = "#c8c5a399";
    ctx.fillRect(w * 0.14, 0, 2, h);
    ctx.fillRect(w * 0.86, 0, 2, h);
    ctx.strokeStyle = "#9bb6b056";
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 25]);
    ctx.lineDashOffset = -((state.distance * 3500) % 53);
    [0.35, 0.65].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(w * x, 0);
      ctx.lineTo(w * x, h);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // Headlights are a live light cone, while the car and obstacles are painted sprites.
    const carX = state.carX * w,
      carY = h * 0.79;
    const light = ctx.createLinearGradient(0, carY - h * 0.55, 0, carY);
    light.addColorStop(0, "#e4ecca00");
    light.addColorStop(1, "#e4ecca24");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(carX - 20, carY);
    ctx.lineTo(carX - w * 0.23, carY - h * 0.55);
    ctx.lineTo(carX + w * 0.23, carY - h * 0.55);
    ctx.lineTo(carX + 20, carY);
    ctx.fill();
    for (const o of state.obstacles)
      sprite(ctx, 14, (0.2 + o.lane * 0.3) * w - 25, o.y * h - 30, 50, 60);
    ctx.globalAlpha =
      activeTime < state.invincible && Math.floor(activeTime * 10) % 2
        ? 0.35
        : 1;
    sprite(ctx, 1, carX - 34, carY - 43, 68, 86);
    ctx.globalAlpha = 1;
    if (state.distance > 0.35 && state.distance < 0.68) {
      ctx.fillStyle = "#e9bb72";
      ctx.font = "bold 12px Arial";
      ctx.fillText("P", w * 0.95, h * 0.35);
    }
  }

  function shopSetup() {
    state.basket = {};
    state.remaining = D.difficulties[difficulty].shop;
    state.sub = "shop";
    state.order = M.shuffle(D.products, rng);
    $("#goal").textContent = `POKLADNA · ${state.remaining} s`;
    $("#scene").classList.add("shop-scene");
    $("#play").innerHTML =
      `<div class="shop-content"><div class="product-grid">${state.order.map((p) => button(`${icon(p.icon, 55)}<span>${p.name}</span><small>+ 1 kus do košíku</small>`, `buy:${p.id}`, "product", `data-product="${p.id}" aria-label="Přidat: ${p.name}"`)).join("")}</div></div>`;
    $("#controls").innerHTML = button(
      "K pokladně →",
      "checkout",
      "primary",
      "disabled",
    );
    $("#objective-title").textContent = "Nákupní seznam";
    $("#objectives").innerHTML = `<ul class="shopping-list">${D.products
      .filter((p) => p.need)
      .map(
        (p) =>
          `<li data-list="${p.id}"><span>${p.name}</span><span class="count" id="count-${p.id}">0 / ${p.need}</span></li>`,
      )
      .join("")}</ul><div id="cart" class="cart-list"></div>`;
    updateBasket();
    status("Rohlík přidává jeden kus. Potřebuješ jich pět.");
  }
  function buy(id) {
    const p = D.products.find((p) => p.id === id);
    if (!p || state.sub !== "shop") return;
    state.basket[id] = Math.min(20, (state.basket[id] || 0) + 1);
    sound("blip");
    updateBasket();
    status(`${p.name}: ${state.basket[id]} v košíku.`);
  }
  function updateBasket() {
    D.products
      .filter((p) => p.need)
      .forEach((p) => {
        const n = state.basket[p.id] || 0;
        $(`#count-${p.id}`).textContent = `${n} / ${p.need}`;
        $(`[data-list="${p.id}"]`).classList.toggle("done", n === p.need);
      });
    D.products.forEach((p) => {
      const el = $(`[data-product="${p.id}"]`);
      const n = state.basket[p.id] || 0;
      el.querySelector("small").textContent = p.need
        ? `${n} / ${p.need} v seznamu · +1`
        : "+ 1 kus do košíku";
      el.classList.toggle("in-basket", p.need > 0 && n === p.need);
    });
    $("#cart").innerHTML = D.products
      .filter((p) => state.basket[p.id] > 0)
      .map(
        (p) =>
          `<div class="cart-item"><span>${p.name} × ${state.basket[p.id]}</span>${button("−", `remove:${p.id}`, "", `aria-label="Vrátit: ${p.name}"`)}</div>`,
      )
      .join("");
    const basket = M.basketStatus(state.basket);
    $("[data-action=checkout]").disabled = !basket.ready;
    $("#hint").textContent = basket.ready
      ? basket.exact
        ? "Seznam sedí. Můžeš k pokladně."
        : "Máš něco navíc. Vrať to pro hvězdu za přesný nákup."
      : D.levels[6].hint;
  }
  function checkout() {
    if (!M.basketStatus(state.basket).ready) return;
    run.correct &&= M.basketStatus(state.basket).exact;
    state.sub = "checkout";
    state.scan = 0;
    $("#scene").classList.remove("shop-scene");
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Ještě přes pokladnu.</h2><p id="scan-hint">Ťukni na zvýrazněné zboží.</p><div class="scan-grid">${D.products
        .filter((p) => p.need)
        .map((p, i) =>
          button(
            `${icon(p.icon, 46)}<span>${p.name}</span>`,
            `scan:${i}`,
            i === 0 ? "target" : "",
          ),
        )
        .join("")}</div></div>`;
    $("#controls").innerHTML =
      '<span class="controls-note">Markuj zboží podle zlatého rámečku.</span>';
    paintIcons();
  }
  function scan(index) {
    if (index !== state.scan) {
      state.remaining -= 3;
      status("Pokladna čeká na jiné zboží. −3 sekundy.", true);
      sound("creak");
      return;
    }
    sound("cash");
    const current = $(`[data-action="scan:${index}"]`);
    current.disabled = true;
    current.classList.remove("target");
    state.scan++;
    if (state.scan === 6) {
      state.sub = "paid";
      run.shopTime = levelTime;
      run.inventory = [1, 3, 6, 8, 9, 10, 11, 12, 13];
      inventory();
      $("#scan-hint").textContent = "Všechno namarkováno. Zaplať a vyraz domů.";
      $("#controls").innerHTML = button(
        "Zaplatit a vyrazit →",
        "paid",
        "primary",
      );
    } else {
      $(`[data-action="scan:${state.scan}"]`).classList.add("target");
      $("#scan-hint").textContent = `Teď: ${D.products[state.scan].name}.`;
    }
  }
  function returnSetup() {
    state.returnStep = 0;
    returnChoices();
  }
  function returnChoices() {
    hold = null;
    state.sub = "choices";
    const questions = [
      {
        title: "Kam patří klíče?",
        desc: "Vrať je přesně tam, kde jsi je našel.",
        choices: spots,
        answer: run.keySpot,
      },
      {
        title: "Zavřít dveře za sebou.",
        desc: "Ani poslední pant nesmí zavrzat.",
        choices: ["Opatrně na kliku"],
        answer: 0,
      },
      {
        title: "A co tvoje boty?",
        desc: "Sundej nejdřív pravou. Ať si nepřevrhneš botník.",
        choices: [
          "Pravá, pak levá. Do botníku.",
          "Levá, pak pravá. Nechat u dveří.",
        ],
        answer: 0,
      },
      {
        title: "Ještě čtyři schody.",
        desc: "Už znáš ten správný okamžik.",
        choices: ["Po špičkách nahoru →"],
        answer: 0,
      },
    ];
    const q = questions[state.returnStep];
    $("#play").innerHTML =
      `<div class="scene-content">${icon(state.returnStep === 2 ? 7 : 3, 75)}<h2>${q.title}</h2><p>${q.desc}</p><div class="return-options">${q.choices.map((t, i) => button(t, `return:${i}`)).join("")}</div></div>`;
    $("#controls").innerHTML = "";
    $("#goal").textContent = `${state.returnStep} / 4 ÚKOLŮ`;
    objective(
      ["Vrátit klíče", "Zavřít dveře", "Uklidit boty", "Vyjít schody"],
      Array.from({ length: state.returnStep }, (_, i) => i),
    );
    paintIcons();
    state.answer = q.answer;
  }
  function returnAnswer(index) {
    if (state.returnStep === 1) {
      doorSetup(true);
      return;
    }
    if (state.returnStep === 3) {
      state.sub = "stairs";
      stairsSetup(4);
      return;
    }
    if (index !== state.answer) {
      run.restored = false;
      noise(18, "Tohle nebylo původní místo.");
      if (overlay) return;
      status("Mise pokračuje, ale hvězda za vrácení věcí je pryč.", true);
    } else sound("blip");
    state.returnStep++;
    returnChoices();
  }
  function finaleSetup() {
    state.tasks = 0;
    const tasks = [
      { name: "Nákup do kuchyně", icon: 8 },
      { name: "Baterku do zásuvky", icon: 2 },
      { name: "Oblečení na židli", icon: 4 },
      { name: "Batoh na své místo", icon: 6 },
      { name: "Zalézt pod peřinu", icon: 0 },
    ];
    $("#play").innerHTML =
      `<div class="scene-content"><h2>Skoro jako bys nikde nebyl.</h2><div class="final-list">${tasks.map((t, i) => `<button class="hold-button" data-hold="final:${i}" ${i > 0 ? "disabled" : ""}>${icon(t.icon, 37)}<span>${t.name}</span></button>`).join("")}</div></div>`;
    $("#controls").innerHTML =
      '<span class="controls-note">Drž tlačítko 1,2 sekundy. Postupuj odshora.</span>';
    $("#goal").textContent = "0 / 5 HOTOVO";
    objective(["Uklidit nákup a věci", "Být v posteli před 06:00"]);
  }
  function completeHold(action) {
    if (action.startsWith("key:")) {
      foundKey(Number(action.split(":")[1]));
      return;
    }
    if (action.startsWith("final:")) {
      const index = Number(action.split(":")[1]);
      if (index !== state.tasks) return;
      const el = $(`[data-hold="${action}"]`);
      el.disabled = true;
      el.classList.add("complete");
      state.tasks++;
      sound("blip");
      $("#goal").textContent = `${state.tasks} / 5 HOTOVO`;
      if (state.tasks === 5) finish();
      else $(`[data-hold="final:${state.tasks}"]`).disabled = false;
    }
  }
  function startHold(el, source) {
    if (overlay || mode !== "game" || el.disabled || hold) return;
    sound("unlock");
    hold = { el, action: el.dataset.hold, elapsed: 0, source };
    el.style.setProperty("--hold", 0);
    if (hold.action === "brake") {
      braking = true;
      el.classList.add("active");
    }
  }
  function endHold(cancelled = false) {
    if (!hold) return;
    const ended = hold;
    hold = null;
    ended.el.style.setProperty("--hold", 0);
    ended.el.classList.remove("active");
    if (ended.action === "brake") braking = false;
    else if (
      ended.action !== "door" &&
      ended.elapsed > 0.08 &&
      ended.elapsed < 1.2 &&
      !cancelled
    )
      noise(9, "Klid. Podrž tlačítko až do konce.");
  }
  function updateHold(dt) {
    if (!hold || ["door", "brake"].includes(hold.action)) return;
    hold.elapsed += dt;
    hold.el.style.setProperty("--hold", Math.min(1, hold.elapsed / 1.2));
    if (hold.elapsed >= 1.2) {
      const action = hold.action;
      hold = null;
      completeHold(action);
    }
  }

  const actions = {
    choose,
    help,
    close: closeModal,
    new: () => startRun(false),
    "resume-save": () => startRun(true),
    play: closeModal,
    next,
    retry,
    pause,
    menu: () => {
      clearModal();
      title();
    },
    sound: () => {
      settings.muted = !settings.muted;
      A.setMuted(settings.muted);
      save();
      document.querySelectorAll("[data-action=sound]").forEach((el) => {
        el.textContent = settings.muted ? "♪̸" : "♪";
        el.setAttribute(
          "aria-label",
          `${settings.muted ? "Zapnout" : "Vypnout"} zvuk`,
        );
        el.setAttribute("aria-pressed", String(!settings.muted));
      });
      if (!settings.muted) sound("blip");
    },
    difficulty: (id) => {
      difficulty = id;
      choose();
    },
    collect: (i) => collect(Number(i)),
    "search-exit": () => {
      if (state.collected.length === 5) finish();
    },
    sneak: () => {
      state.sneak = !state.sneak;
      const b = $("[data-action=sneak]");
      b.classList.toggle("active", state.sneak);
      b.textContent = state.sneak ? "✓ Plížit se" : "Běžet";
      b.setAttribute("aria-pressed", state.sneak);
    },
    flash: () => {
      state.flash = !state.flash;
      $("[data-action=flash]").classList.toggle("active", state.flash);
      $("[data-action=flash]").setAttribute("aria-pressed", state.flash);
    },
    step,
    shoe: (i) => shoe(Number(i)),
    "hide-shoes": hideShoes,
    door: () => doorSetup(),
    yard: (r, c) => yardStep(Number(r), Number(c)),
    left: () => {
      state.lane = Math.max(0, state.lane - 1);
    },
    right: () => {
      state.lane = Math.min(2, state.lane + 1);
    },
    refuel: () => {
      if (state.distance > 0.35 && state.distance < 0.68 && !state.refueled) {
        state.refueled = true;
        run.fuel = 100;
        sound("cash");
        toast("Plná nádrž. Můžeš dál.");
        objective(["Dojet bez nehody", "U benzínky doplnit palivo"], [1]);
      }
    },
    buy,
    remove: (id) => {
      if (state.sub === "shop" && state.basket[id] > 0) {
        state.basket[id]--;
        state.remaining = Math.max(0, state.remaining - 1);
        updateBasket();
        sound("tap");
      }
    },
    checkout,
    scan: (i) => scan(Number(i)),
    paid: finish,
    return: (i) => returnAnswer(Number(i)),
  };
  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el || el.disabled) return;
    if (overlay && !el.closest(".modal")) return;
    const [action, ...args] = el.dataset.action.split(":");
    sound("unlock");
    actions[action]?.(...args);
  });
  document.addEventListener("pointerdown", (event) => {
    const el = event.target.closest("[data-hold]");
    if (el) {
      if (event.button !== 0) return;
      event.preventDefault();
      el.focus({ preventScroll: true });
      try {
        el.setPointerCapture(event.pointerId);
      } catch (_) {
        /* Pointer capture is optional. */
      }
      startHold(el, "pointer");
      return;
    }
    if (event.target.id === "world" && !overlay && mode === "game") {
      event.preventDefault();
      const r = event.target.getBoundingClientRect(),
        x = (event.clientX - r.left) / r.width,
        y = (event.clientY - r.top) / r.height;
      if (state.kind === "drive") state.lane = M.clamp(Math.floor(x * 3), 0, 2);
      if (state.kind === "search")
        state.target = {
          x: M.clamp(x * 100, 8, 92),
          y: M.clamp(y * 100, 18, 85),
        };
    }
  });
  document.addEventListener("pointerup", () => {
    if (hold?.source === "pointer") endHold();
  });
  document.addEventListener("pointercancel", () => endHold(true));
  document.addEventListener("lostpointercapture", () => {
    if (hold?.source === "pointer") endHold(true);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && overlay) {
      const buttons = [
        ...document.querySelectorAll(".modal button:not(:disabled)"),
      ];
      const first = buttons[0],
        last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
      return;
    }
    if (event.key === "Escape") {
      if (!overlay) pause();
      else if ($("[data-action=close]")) closeModal();
      return;
    }
    if (mode !== "game" || overlay) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (
      document.activeElement?.matches("[data-hold]") &&
      [" ", "Enter"].includes(key)
    ) {
      event.preventDefault();
      if (!event.repeat) startHold(document.activeElement, "keyboard");
      return;
    }
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        " ",
        "w",
        "a",
        "s",
        "d",
      ].includes(key)
    ) {
      // Space still activates a focused ordinary button through its native click event.
      if (
        key === " " &&
        document.activeElement?.tagName === "BUTTON" &&
        state.kind !== "drive"
      )
        return;
      event.preventDefault();
      inputKeys.add(key);
    }
    if (state.kind === "drive") {
      if (key === " ") braking = true;
      if (!event.repeat && ["ArrowLeft", "a"].includes(key)) actions.left();
      if (!event.repeat && ["ArrowRight", "d"].includes(key)) actions.right();
    } else if (
      (state.kind === "stairs" || state.sub === "stairs") &&
      key === " " &&
      !event.repeat
    )
      step();
  });
  document.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    inputKeys.delete(key);
    if (key === " ") braking = false;
    if ([" ", "Enter"].includes(key) && hold?.source === "keyboard") {
      event.preventDefault();
      endHold();
    }
  });
  function loseFocus() {
    endHold(true);
    braking = false;
    inputKeys.clear();
    if (mode === "game" && !overlay) pause();
  }
  window.addEventListener("blur", loseFocus);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) loseFocus();
  });
  function tick(time) {
    const dt = Math.min((time - (frameTime || time)) / 1000, 0.05);
    frameTime = time;
    if (mode === "game" && !overlay) {
      activeTime += dt;
      levelTime += dt;
      run.minutes += dt * 0.2;
      run.noise = Math.max(
        0,
        run.noise - D.difficulties[difficulty].decay * dt,
      );
      if (run.minutes >= 360)
        fail(
          "Budík byl rychlejší.",
          "Na další pokus zkus tuto kapitolu projít rychleji.",
        );
      if (!overlay) updateHold(dt);
      if (!overlay) {
        if (state.kind === "search") updateSearch(dt);
        if (state.kind === "stairs" || state.sub === "stairs") updateTiming();
        if (state.kind === "shoes") {
          if (state.preview && activeTime >= 3) hideShoes();
          if (state.flipUntil && activeTime >= state.flipUntil) {
            state.open = [];
            state.flipUntil = 0;
            renderShoes();
          }
        }
        if (state.sub === "door") updateDoor(dt);
        if (state.kind === "drive") updateDrive(dt);
        if (state.kind === "shop" && state.sub !== "paid") {
          state.remaining -= dt;
          $("#goal").textContent =
            `POKLADNA · ${Math.max(0, Math.ceil(state.remaining))} s`;
          if (state.remaining <= 0)
            fail(
              "Pokladna už zavírá.",
              "Zkus to znovu. Vezmi přesně seznam a nezapomeň na pět rohlíků.",
            );
        }
      }
      hud();
      A.heartbeat(run.noise >= 70 && !overlay);
      if (activeTime > toastUntil) $(".toast")?.remove();
    } else if (mode === "game" && state.kind === "search") drawSearch();
    else if (mode === "game" && state.kind === "drive") drawDrive();
    requestAnimationFrame(tick);
  }
  async function load() {
    A.setMuted(!!settings.muted);
    app.innerHTML =
      '<div class="loading"><span class="eyebrow">CHATA UŽ USÍNÁ</span><h1>Únikovka</h1><p>Připravujeme noční dobrodružství…</p></div>';
    try {
      await Promise.all(
        [
          "midnight-cottage",
          "cottage-floor",
          "night-shop",
          "night-atlas",
          "night-road",
        ].map(
          (name) =>
            new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => {
                images[name] = img;
                resolve();
              };
              img.onerror = () => reject(new Error(name));
              img.src = `assets/night/${name}.webp`;
            }),
        ),
      );
      title();
      requestAnimationFrame(tick);
    } catch (_) {
      app.innerHTML =
        '<div class="loading"><h1>Noc se nenačetla.</h1><p>Zkontroluj připojení a obnov stránku.</p><button onclick="location.reload()">Zkusit znovu</button></div>';
    }
  }
  load();
})();
