const { chromium } = require("playwright");
const M = require("../js/model.js");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "..");
fs.mkdirSync(path.join(root, "test-results"), { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.clock.install();
    await p.goto(pathToFileURL(path.join(root, "index.html")).href);
    await p.locator("[data-action=choose]").click();
    await p.locator("[data-action=new]").click();
    await p.locator("[data-action=play]").click();
    await p.clock.runFor(50);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    assert.ok(
      (await p
        .locator("#controls button")
        .last()
        .evaluate((e) => e.getBoundingClientRect().bottom)) <= 568,
    );
    await p.screenshot({
      path: path.join(root, "test-results/small-phone.png"),
      fullPage: true,
    });
    const checkpoint = { ...M.createRun("easy", 123), level: 3, minutes: 46 };
    await p.evaluate(
      (checkpoint) =>
        localStorage.setItem(
          "unikovka-save",
          JSON.stringify({ checkpoint, muted: true }),
        ),
      checkpoint,
    );
    await p.reload();
    await p.locator("[data-action=resume-save]").click();
    await p.locator("[data-action=play]").click();
    const el = p.locator('[data-hold="key:0"]');
    const box = await el.boundingBox();
    const cdp = await p.context().newCDPSession(p);
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point],
    });
    await p.clock.runFor(400);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await p.clock.runFor(1600);
    assert.equal(await el.isDisabled(), false);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point],
    });
    await p.clock.runFor(1300);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    assert.equal(await el.isDisabled(), true);
    await p.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("storage blocked");
        },
      });
    });
    await p.reload();
    await p.locator("[data-action=choose]").click();
    await p.locator("[data-action=new]").click();
    await p.locator("[data-action=play]").click();
    assert.equal(await p.locator("#world").count(), 1);
    assert.deepEqual(errs, []);
    console.log(
      "PASS: file:// launch, 320x568 layout, real touch hold, pointer cancellation, blocked storage, no console errors",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
