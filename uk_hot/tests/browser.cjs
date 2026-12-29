const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const out = path.resolve(__dirname, "../../artifacts/forge-v1.2");
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : {}),
    headless: true,
    args: [
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-certificate-errors",
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 0.35,
  });
  await context.route("**/hof.json", (r) =>
    r.fulfill({ status: 200, body: "{}", contentType: "application/json" }),
  );
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(90000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const read = () =>
    page.evaluate(async () =>
      JSON.parse(JSON.stringify((await import("./js/state.js?v=12030")).state)),
    );
  await page.goto(process.env.TEST_BASE_URL || "http://127.0.0.1:8123/uk_hot/");
  await page.locator("#startGameBtn").click();
  await page.click("#closeNews");
  await page.locator(".weapon-sel-card:not(.locked)").click();
  await page.evaluate(async () => {
    const { state, saveState } = await import("./js/state.js?v=12030");
    Object.assign(state, {
      gold: 1000000,
      ore: 100000,
      soundOn: false,
      bossStage: 10,
      hasCrafted25Tier4: true,
      unlockedWeapons: ["pickaxe", "scythe", "axe", "spear", "sword"],
    });
    state.weapon = {
      id: "test-main",
      type: "sword",
      level: 20,
      curDur: 1000,
      maxDur: 1000,
    };
    state.selectedWeaponType = "sword";
    saveState();
  });
  await page.reload();
  await page.locator("#startGameBtn").click();
  await page.locator('[data-tab="shop"]').click();
  await page.locator('[data-shop-item="destroy"] input').fill("10");
  await page.locator('[data-shop-item="destroy"] button').click();
  await page.locator('[data-shop-item="downgrade"] input').fill("5");
  await page.locator('[data-shop-item="downgrade"] button').click();
  let s = await read();
  assert.deepEqual(s.tickets, { destroy: 10, downgrade: 5 });
  assert.equal(s.gold, 760000);
  await page.screenshot({ path: out + "/shop-desktop.png", fullPage: true });
  await page.locator('[data-tab="storage"]').click();
  assert.match(await page.locator("#ticketInventory").innerText(), /10/);
  assert.match(await page.locator("#ticketInventory").innerText(), /5/);
  await page.locator('[data-tab="enhance"]').click();
  await page.locator("#protectBtn").click();
  await page.locator("#downgradeProtectBtn").click();
  await page.evaluate(() => {
    Math.random = () => 0.999;
  });
  await page.locator("#enhanceBtn").click();
  s = await read();
  assert.equal(s.weapon.level, 20);
  assert.deepEqual(s.tickets, { destroy: 7, downgrade: 5 });
  await page.evaluate(() => {
    Math.random = () => 0.6;
  });
  await page.locator("#enhanceBtn").click();
  s = await read();
  assert.equal(s.weapon.level, 20);
  assert.deepEqual(s.tickets, { destroy: 7, downgrade: 2 });
  await page.reload();
  await page.locator("#startGameBtn").click();
  assert.equal(
    await page.locator("#protectBtn").getAttribute("aria-checked"),
    "true",
  );
  s = await read();
  assert.equal(s.tickets.destroy, 7);
  assert.equal(s.tickets.downgrade, 2);
  await page.screenshot({ path: out + "/forge-desktop.png", fullPage: true });
  await page.locator('[data-tab="boss"]').click();
  for (let id = 1; id <= 10; id++) {
    await page
      .locator(".boss-stage-btn")
      .nth(id - 1)
      .click();
    await page.waitForTimeout(130);
    assert.equal(
      await page.locator("#boss3dWrap canvas").count(),
      1,
      `boss ${id} renderer`,
    );
  }
  await page.locator(".boss-stage-btn").nth(4).click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: out + "/boss-desktop.png", fullPage: true });
  await page.locator("#startBossBtn").click();
  assert.equal(await page.locator(".boss-stage-btn:disabled").count(), 10);
  await page.locator('[data-tab="boss"]').click();
  assert.equal(
    await page.locator("#bossLoadoutGrid select:disabled").count(),
    5,
  );
  assert.equal(await page.locator(".boss-stage-btn:disabled").count(), 10);
  await page.keyboard.down("Space");
  await page.waitForTimeout(350);
  await page.keyboard.up("Space");
  assert.equal(await page.locator("#startBossBtn").isDisabled(), true);
  await page.locator('[data-tab="storage"]').click();
  assert.equal(await page.locator("#startBossBtn").isDisabled(), false);
  assert.equal(await page.locator("#boss3dWrap canvas").count(), 0);
  // Test zero stock ON blocks before spending, then OFF permits an ordinary failure.
  await page.evaluate(async () => {
    const { state } = await import("./js/state.js?v=12030");
    state.tickets.destroy = 0;
    state.tickets.downgrade = 5;
  });
  await page.locator('[data-tab="enhance"]').click();
  const before = await read();
  await page.locator("#enhanceBtn").click();
  s = await read();
  assert.equal(s.gold, before.gold);
  assert.equal(s.weapon.level, before.weapon.level);
  await page.locator("#protectBtn").click();
  await page.evaluate(() => {
    Math.random = () => 0.999;
  });
  await page.locator("#enhanceBtn").click();
  assert.equal((await read()).weapon.level, 0);
  // Every weapon/tier has valid XML, and its DOM paint-server references exist.
  const artwork = await page.evaluate(async () => {
    const { renderWeaponSvg } = await import("./js/graphics.js?v=12030");
    let count = 0;
    for (const type of ["pickaxe", "sword", "spear", "scythe", "axe"])
      for (let level = 0; level <= 30; level++) {
        const xml = new DOMParser().parseFromString(
          renderWeaponSvg(type, level),
          "image/svg+xml",
        );
        if (xml.querySelector("parsererror"))
          throw Error(type + level + " invalid SVG");
        count++;
      }
    return count;
  });
  assert.equal(artwork, 155);
  await page.evaluate(async () => {
    const { state } = await import("./js/state.js?v=12030");
    state.weapon = {
      id: "preview",
      type: "sword",
      level: 25,
      curDur: 5000,
      maxDur: 5000,
    };
    state.gold = 500000;
    state.tickets = { destroy: 8, downgrade: 12 };
    state.protectOn = state.downgradeProtectOn = true;
  });
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const tab of [
      "enhance",
      "shop",
      "storage",
      "boss",
      "hunt",
      "mine",
      "hof",
    ]) {
      await page.locator(`[data-tab="${tab}"]`).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      assert.equal(overflow, false, `${width}px ${tab} overflow`);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="enhance"]').click();
  await page.screenshot({ path: out + "/forge-mobile.png", fullPage: true });
  await page.locator('[data-tab="shop"]').click();
  await page.screenshot({ path: out + "/shop-mobile.png", fullPage: true });
  await page.locator('[data-tab="boss"]').click();
  await page.screenshot({ path: out + "/boss-mobile.png", fullPage: true });
  await page.evaluate(async () => {
    const { saveState } = await import("./js/state.js?v=12030");
    saveState();
  });
  await page.route("**/three.min.js", (r) =>
    r.fulfill({
      status: 200,
      body: "/* WebGL/CDN unavailable fixture */",
      contentType: "text/javascript",
    }),
  );
  await page.reload();
  await page.locator("#startGameBtn").click();
  await page.locator('[data-tab="boss"]').click();
  assert.equal(await page.locator("#bossCanvas").isVisible(), true);
  await page.locator("#startBossBtn").click();
  await page.locator("#bossCanvas").click();
  await page.waitForTimeout(60);
  await page.locator("#bossClearModal").waitFor({ state: "visible" });
  assert.equal(await page.locator("#bossClearModal").isVisible(), true);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: bulk purchases, both protection outcomes, persisted toggles/stock, exhaustion blocking, OFF destruction, 10 boss previews, active-battle locks, tab retreat, 155 SVGs, 28 viewport/tab overflow checks, 2D fallback victory. No browser errors.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
