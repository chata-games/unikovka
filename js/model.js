(function (root) {
  "use strict";
  const data = root.GameData || require("./levels.js");
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const clock = (n) =>
    `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
  function createRun(difficulty = "easy", seed = Date.now()) {
    return {
      version: 2,
      difficulty: data.difficulties[difficulty] ? difficulty : "easy",
      seed,
      level: 0,
      minutes: 0,
      noise: 0,
      totalNoise: 0,
      failures: 0,
      fuel: 100,
      inventory: [],
      keySpot: -1,
      correct: true,
      restored: true,
      shopTime: 0,
    };
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function shuffle(items, rng = Math.random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function addNoise(run, amount) {
    const applied = amount * data.difficulties[run.difficulty].noise;
    run.noise = clamp(run.noise + applied, 0, 100);
    run.totalNoise += applied;
    return run.noise >= 100;
  }
  function basketStatus(basket) {
    return {
      ready: data.products
        .filter((p) => p.need)
        .every((p) => (basket[p.id] || 0) >= p.need),
      exact: data.products.every((p) => (basket[p.id] || 0) === p.need),
    };
  }
  function stars(run) {
    return [
      run.totalNoise < 150,
      run.shopTime <= 65,
      run.failures === 0,
      run.correct,
      run.restored,
    ];
  }
  function validRun(run) {
    if (
      !run ||
      run.version !== 2 ||
      !data.difficulties[run.difficulty] ||
      !Number.isInteger(run.level) ||
      run.level < 0 ||
      run.level > 9
    )
      return false;
    if (
      ![
        "seed",
        "minutes",
        "noise",
        "totalNoise",
        "failures",
        "fuel",
        "shopTime",
      ].every((k) => Number.isFinite(run[k]) && run[k] >= 0)
    )
      return false;
    return (
      run.minutes < 360 &&
      run.noise <= 100 &&
      run.fuel <= 100 &&
      Number.isInteger(run.keySpot) &&
      run.keySpot >= -1 &&
      run.keySpot <= 3 &&
      typeof run.correct === "boolean" &&
      typeof run.restored === "boolean" &&
      Array.isArray(run.inventory) &&
      run.inventory.every((n) => Number.isInteger(n) && n >= 0 && n < 16)
    );
  }
  root.GameModel = {
    clamp,
    clock,
    createRun,
    random,
    shuffle,
    addNoise,
    basketStatus,
    stars,
    validRun,
  };
  if (typeof module !== "undefined") module.exports = root.GameModel;
})(typeof window !== "undefined" ? window : globalThis);
