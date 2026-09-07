const { test } = require("node:test");
const assert = require("node:assert/strict");
const M = require("../js/model.js");
const D = require("../js/levels.js");

test("a new night has enough time for all ten chapters", () => {
  const run = M.createRun();
  assert.equal(run.level, 0);
  assert.ok(D.levels.reduce((sum, l) => sum + l.duration, 0) < 360);
  assert.equal(M.clock(360), "06:00");
});
test("noise is scaled by difficulty and fails at 100", () => {
  const easy = M.createRun("easy"),
    ninja = M.createRun("ninja");
  assert.equal(M.addNoise(easy, 80), false);
  assert.equal(M.addNoise(ninja, 80), true);
  assert.equal(ninja.noise, 100);
  assert.equal(ninja.totalNoise, 108);
  assert.equal(easy.noise, 64);
});
test("shopping needs five individual rolls and all six products", () => {
  const basket = Object.fromEntries(
    D.products.filter((p) => p.need).map((p) => [p.id, p.need]),
  );
  assert.deepEqual(M.basketStatus(basket), { ready: true, exact: true });
  basket.roll = 4;
  assert.deepEqual(M.basketStatus(basket), { ready: false, exact: false });
  basket.roll = 5;
  basket.kefir = 1;
  assert.deepEqual(M.basketStatus(basket), { ready: true, exact: false });
  basket.kefir = 0;
  basket.milk = 2;
  assert.equal(M.basketStatus(basket).exact, false);
});
test("all five stars have distinct failure conditions", () => {
  const r = M.createRun();
  assert.deepEqual(M.stars(r), [true, true, true, true, true]);
  r.totalNoise = 150;
  r.shopTime = 66;
  r.failures = 1;
  r.correct = false;
  r.restored = false;
  assert.deepEqual(M.stars(r), [false, false, false, false, false]);
});
test("corrupt or obsolete checkpoint data cannot reach the engine", () => {
  const r = M.createRun();
  assert.equal(M.validRun(r), true);
  for (const bad of [
    null,
    {},
    { ...r, level: 10 },
    { ...r, noise: Infinity },
    { ...r, difficulty: "unknown" },
    { ...r, inventory: ["<img>"] },
    { ...r, keySpot: 9 },
    { ...r, minutes: 360 },
    { ...r, restored: "yes" },
  ])
    assert.equal(M.validRun(bad), false);
});
test("seeded chapter layouts survive restart and keep every memory card", () => {
  const cards = [7, 7, 15, 15, 6, 6, 4, 4];
  const a = M.shuffle(cards, M.random(23)),
    b = M.shuffle(cards, M.random(23));
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), [...cards].sort());
  assert.notDeepEqual(a, M.shuffle(cards, M.random(24)));
});
