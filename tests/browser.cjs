/* Runs against real browser engines. The test clock speeds up play; no game state hooks exist. */
const { chromium, firefox, webkit } = require("playwright");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "test-results");
fs.mkdirSync(output, { recursive: true });
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".png": "image/png",
};
const server = http.createServer((req, res) => {
  const route = decodeURIComponent(req.url.split("?")[0]);
  const file = path.resolve(
    root,
    "." + route.replace(/^\/unikovka/, "").replace(/\/$/, "/index.html"),
  );
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) res.writeHead(404).end();
    else {
      res.setHeader(
        "Content-Type",
        mime[path.extname(file)] || "application/octet-stream",
      );
      res.end(data);
    }
  });
});
let base, activeBrowser;
const errors = [],
  checkpoints = [];
const click = (p, action) => p.locator(`[data-action="${action}"]`).click();
const advance = (p, n) => p.clock.runFor(n);
async function screenshot(p, name) {
  await p.screenshot({
    path: path.join(output, `${name}.png`),
    fullPage: true,
  });
}
async function hold(p, selector, duration = 1300) {
  const el = p.locator(selector);
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down();
  await advance(p, duration);
  await p.mouse.up();
}
async function assertLayout(p) {
  const sizes = await p.evaluate(() => ({
    w: innerWidth,
    doc: document.documentElement.scrollWidth,
  }));
  assert.ok(
    sizes.doc <= sizes.w + 1,
    `horizontal overflow ${JSON.stringify(sizes)}`,
  );
  const buttons = await p.locator("button:visible").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), w: r.width, h: r.height };
    }),
  );
  for (const b of buttons)
    assert.ok(
      b.h >= 44 && b.w >= 44,
      `small touch target ${JSON.stringify(b)}`,
    );
}
async function next(p, expected) {
  assert.match(await p.locator("#dialog-title").textContent(), /O kousek/);
  await click(p, "next");
  const save = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("unikovka-save")),
  );
  assert.equal(save.checkpoint.level, expected);
  checkpoints[expected] = save.checkpoint;
  await click(p, "play");
  await advance(p, 32);
}
async function stairs(p, steps) {
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < 80; j++) {
      const left = await p
        .locator("#needle")
        .evaluate((el) => parseFloat(el.style.left));
      if (left > 44 && left < 55) break;
      await advance(p, 40);
    }
    await click(p, "step");
    await advance(p, 470);
  }
}
async function door(p) {
  for (
    let i = 0;
    i < 10 && (await p.locator("[data-hold=door]").count());
    i++
  ) {
    await hold(p, "[data-hold=door]", 1100);
    await advance(p, 850);
    if (await p.locator(".modal-backdrop").count()) break;
  }
}
async function drive(p) {
  for (
    let i = 0;
    i < 350 && !(await p.locator(".modal-backdrop").count());
    i++
  ) {
    const warning = await p.locator("#status").textContent();
    if (warning.includes("Pozor:")) {
      const box = await p.locator("#world").boundingBox();
      const x = warning.includes("levý") ? 0.8 : 0.2;
      await p.mouse.click(box.x + box.width * x, box.y + box.height * 0.5);
    }
    if (await p.locator("[data-action=refuel]").isVisible())
      await click(p, "refuel");
    await advance(p, 180);
  }
  assert.match(
    await p.locator("#dialog-title").textContent(),
    /O kousek/,
    "drive should finish without a crash",
  );
}
async function makePage(type, options = {}) {
  activeBrowser = await type.launch({
    headless: true,
    ...(type.name() === "webkit" && process.env.UNIKOVKA_WEBKIT_EXECUTABLE
      ? { executablePath: process.env.UNIKOVKA_WEBKIT_EXECUTABLE }
      : {}),
  });
  const p = await activeBrowser.newPage({
    viewport: { width: 1440, height: 1000 },
    ...options,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  await p.clock.install({ time: new Date("2026-09-07T00:00:00Z") });
  await p.goto(base);
  await p.getByRole("button", { name: "Vyrazit do noci" }).waitFor();
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 100));
  return p;
}
async function fullRun() {
  const p = await makePage(chromium);
  await screenshot(p, "desktop-title");
  await assertLayout(p);
  await click(p, "choose");
  await click(p, "new");
  await click(p, "play");
  await advance(p, 50);
  await screenshot(p, "desktop-room");
  await click(p, "pause");
  const before = await p.locator("#clock").textContent();
  await advance(p, 10000);
  assert.equal(await p.locator("#clock").textContent(), before);
  await click(p, "close");
  for (let i = 0; i < 5; i++) {
    await click(p, `collect:${i}`);
    await advance(p, 4500);
    assert.equal(
      await p.locator(`[data-action="collect:${i}"]`).isDisabled(),
      true,
    );
  }
  await click(p, "search-exit");
  await next(p, 1);
  // Checkpoint, mute persistence and resume use the same controls as the player.
  await click(p, "sound");
  await p.reload();
  await click(p, "resume-save");
  await click(p, "play");
  assert.equal(
    await p.locator("[data-action=sound]").getAttribute("aria-pressed"),
    "false",
  );
  await screenshot(p, "desktop-stairs");
  await stairs(p, 10);
  await next(p, 2);
  const correct = await p
    .locator(".memory-card")
    .evaluateAll((els) =>
      els
        .map((e, i) => (e.textContent.includes("Tenisky") ? i : -1))
        .filter((i) => i >= 0),
    );
  assert.equal(correct.length, 2);
  await screenshot(p, "desktop-memory");
  await click(p, "hide-shoes");
  for (const i of correct) await click(p, `shoe:${i}`);
  await next(p, 3);
  let keySpot;
  for (let i = 0; i < 4; i++) {
    await hold(p, `[data-hold="key:${i}"]`);
    if (await p.locator("[data-action=door]").count()) {
      keySpot = i;
      break;
    }
  }
  assert.ok(Number.isInteger(keySpot));
  await click(p, "door");
  await screenshot(p, "desktop-door");
  await door(p);
  await next(p, 4);
  await screenshot(p, "desktop-yard");
  for (let row = 0; row < 5; row++)
    await p
      .locator(".yard-row.current")
      .getByRole("button", { name: "Kámen" })
      .click();
  await next(p, 5);
  await screenshot(p, "desktop-drive");
  await drive(p);
  await next(p, 6);
  await screenshot(p, "desktop-shop");
  // Decoy removal must restore the perfect basket.
  await click(p, "buy:kefir");
  await click(p, "remove:kefir");
  for (const [id, amount] of [
    ["milk", 1],
    ["roll", 5],
    ["cheese", 1],
    ["apple", 1],
    ["butter", 1],
    ["chocolate", 1],
  ])
    for (let i = 0; i < amount; i++) await click(p, `buy:${id}`);
  assert.equal(await p.locator("#count-roll").textContent(), "5 / 5");
  await click(p, "checkout");
  for (let i = 0; i < 6; i++) await click(p, `scan:${i}`);
  await click(p, "paid");
  await next(p, 7);
  await drive(p);
  await next(p, 8);
  await screenshot(p, "desktop-return");
  await click(p, `return:${keySpot}`);
  await click(p, "return:0");
  await door(p);
  await click(p, "return:0");
  await click(p, "return:0");
  await stairs(p, 4);
  await next(p, 9);
  await screenshot(p, "desktop-finale");
  for (let i = 0; i < 5; i++) await hold(p, `[data-hold="final:${i}"]`);
  assert.match(
    await p.locator("#dialog-title").textContent(),
    /Celou noc v posteli/,
  );
  await screenshot(p, "desktop-victory");
  const saved = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("unikovka-save")),
  );
  assert.equal(saved.checkpoint, null);
  assert.equal(saved.best.easy, 5);
  console.log(
    "PASS: all ten chapters, five stars, pause, mute, checkpoint and resume",
  );
  await activeBrowser.close();
  activeBrowser = null;
}
async function loadCheckpoint(p, level, overrides = {}) {
  const checkpoint = { ...checkpoints[level], ...overrides };
  await p.evaluate(
    (checkpoint) =>
      localStorage.setItem(
        "unikovka-save",
        JSON.stringify({ checkpoint, muted: true }),
      ),
    checkpoint,
  );
  await p.reload();
  await click(p, "resume-save");
  await click(p, "play");
  await advance(p, 32);
}
async function mobileAndFailures(type, label, options) {
  const p = await makePage(type, options);
  await assertLayout(p);
  await screenshot(p, `${label}-title`);
  await click(p, "choose");
  await click(p, "difficulty:ninja");
  await click(p, "new");
  await click(p, "play");
  assert.equal(await p.locator("[data-action=flash]").count(), 0);
  await assertLayout(p);
  await screenshot(p, `${label}-room`);
  // Touch uses browser touch input, not a synthetic DOM click.
  await p.locator('[data-action="collect:0"]').tap();
  await advance(p, 4500);
  assert.equal(await p.locator('[data-action="collect:0"]').isDisabled(), true);
  await loadCheckpoint(p, 2);
  await advance(p, 3050);
  assert.equal(await p.locator(".memory-card.revealed").count(), 0);
  await assertLayout(p);
  await screenshot(p, `${label}-memory`);
  await loadCheckpoint(p, 3);
  const keyButton = p.locator('[data-hold="key:0"]');
  await keyButton.focus();
  await p.keyboard.down(" ");
  await advance(p, 1300);
  await p.keyboard.up(" ");
  assert.equal(await keyButton.isDisabled(), true);
  await assertLayout(p);
  await loadCheckpoint(p, 4);
  await assertLayout(p);
  await screenshot(p, `${label}-yard`);
  await loadCheckpoint(p, 5);
  const progress = await p.locator("#goal").textContent();
  await click(p, "pause");
  await advance(p, 20000);
  assert.equal(await p.locator("#goal").textContent(), progress);
  await click(p, "close");
  await p.keyboard.down(" ");
  await advance(p, 500);
  assert.equal(await p.locator("#speed").textContent(), "27");
  await p.keyboard.up(" ");
  await p.setViewportSize({ width: 844, height: 390 });
  await advance(p, 50);
  await assertLayout(p);
  await p.evaluate(() => window.scrollTo(0, 0));
  const controlBottom = await p
    .locator("#controls button")
    .last()
    .evaluate((el) => el.getBoundingClientRect().bottom);
  assert.ok(
    controlBottom <= 390,
    `landscape driving controls below screen: ${controlBottom}`,
  );
  await screenshot(p, `${label}-landscape`);
  await p.setViewportSize(options.viewport);
  await loadCheckpoint(p, 6);
  await assertLayout(p);
  await screenshot(p, `${label}-shop`);
  await advance(p, 121000);
  assert.match(await p.locator("#dialog-title").textContent(), /Pokladna už/);
  await click(p, "retry");
  await click(p, "play");
  assert.match(await p.locator("#goal").textContent(), /POKLADNA/);
  await loadCheckpoint(p, 1, { noise: 99 });
  await click(p, "step");
  assert.match(
    await p.locator("#dialog-title").textContent(),
    /Někdo se probudil/,
  );
  await click(p, "retry");
  await click(p, "play");
  assert.match(await p.locator("#goal").textContent(), /0 \/ 10/);
  await loadCheckpoint(p, 8);
  await click(p, `return:${(checkpoints[8].keySpot + 1) % 4}`);
  assert.match(await p.locator("#status").textContent(), /hvězda/);
  // A malformed checkpoint must not crash or produce a resume button.
  await p.evaluate(() => localStorage.setItem("unikovka-save", "{bad json"));
  await p.reload();
  await p.locator("[data-action=choose]").waitFor();
  console.log(
    `PASS: ${label}: touch, portrait/landscape, hold, brake, pause, shop timeout, noise failure, retry, corrupt save`,
  );
  await activeBrowser.close();
  activeBrowser = null;
}
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}/unikovka/`;
  const only = process.env.UNIKOVKA_TEST_ONLY;
  if (!only) await fullRun();
  else {
    // Isolated device reruns use valid checkpoint fixtures; the normal suite earns them through play.
    const M = require("../js/model.js"),
      D = require("../js/levels.js");
    D.levels.forEach((_, level) => {
      checkpoints[level] = {
        ...M.createRun("easy", 23),
        level,
        minutes: D.levels
          .slice(0, level)
          .reduce((sum, l) => sum + l.duration, 0),
        keySpot: 1,
        inventory: [2, 3, 4, 5, 6, 7, 1],
      };
    });
  }
  if (!only || only === "android")
    await mobileAndFailures(chromium, "android", {
      viewport: { width: 393, height: 851 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
  if (!only || only === "iphone")
    await mobileAndFailures(webkit, "iphone", {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
  if (!only || only === "tablet")
    await mobileAndFailures(firefox, "tablet", {
      viewport: { width: 820, height: 1180 },
      hasTouch: true,
      deviceScaleFactor: 1,
    });
  assert.deepEqual(errors, []);
  console.log(
    `PASS: no page errors or failed asset requests (${only || "all three engines"})`,
  );
})()
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (activeBrowser) await activeBrowser.close();
    server.close();
  });
