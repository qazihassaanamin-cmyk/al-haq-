import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/tmp/chromium",
  args: [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--disable-software-rasterizer",
  ],
});
const p = await browser.newPage({
  viewport: { width: 375, height: 820 },
  reducedMotion: "reduce",
});
const base = process.env.APP_TEST_URL || "http://localhost:4173/";
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(4500);
const click = async (s) => p.locator(s).first().click();
const doIt = (key) => click('[data-do="' + key + '"]');
const go = async (route) => {
  await p.evaluate((r) => (location.hash = r), route);
  await p.waitForTimeout(140);
};
const input = (n, v) =>
  p
    .locator('[name="' + n + '"]')
    .first()
    .fill(v);
const submit = () => click('form button[type="submit"]');
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
async function shot(name) {
  await p.evaluate(() => document.fonts.ready);
  const w = p.viewportSize().width;
  const overflow = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert(overflow <= 1, name + " overflow " + overflow + " at " + w);
  if (shots && (w === 375 || w === 1440))
    await p.screenshot({
      path: shots + "/" + name + "-" + w + ".jpg",
      quality: 76,
      fullPage: true,
    });
}
try {
  await p.goto(base);
  await doIt("language:en");
  for (let w of [320, 375, 430, 768, 1024, 1440]) {
    await p.setViewportSize({ width: w, height: 880 });
    await shot("home");
    await doIt("lang");
    await shot("urdu");
    await doIt("lang");
  }
  await p.setViewportSize({ width: 375, height: 812 });
  await doIt("demo");
  await doIt("skip");
  await shot("explore");
  await go("post");
  await doIt("begin:ask");
  await input("title", "Community books");
  await input("body", "Books for the next course");
  await submit();
  await input("label0", "One book");
  await input("qty0", "2");
  await submit();
  await p.locator("[type=checkbox]").check();
  await submit();
  await p.getByText("Community books").first().waitFor();
  async function role(x) {
    await doIt("switch");
    await doIt("as:" + x);
    await p.waitForTimeout(180);
  }
  await role("staff");
  const post = () =>
    p.getByText("Community books", { exact: true }).first().click();
  await post();
  await click('[data-do^="approved:"]');
  await input("reason", "OK for listing");
  await click("#popup [type=submit]");
  await role("a");
  await post();
  await click('[data-do^="reserve:"]');
  await click("#popup [type=submit]");
  await input("text", "Ready at the desk");
  await submit();
  await p.getByText("Ready at the desk", { exact: true }).waitFor();
  for (const op of ["arranged", "delivered"]) {
    await click('[data-do^="' + op + ':"]');
    await click("#popup [type=submit]");
  }
  await role("b");
  await go("inbox");
  await click('.entry a[href^="#thread"]');
  await click('[data-do^="confirmed:"]');
  await click("#popup [type=submit]");
  await p.getByText("Confirmed", { exact: false }).first().waitFor();
  await go("activity");
  await post();
  await click('[data-do^="closed:"]');
  await input("reason", "No more needed");
  await click("#popup [type=submit]");
  await p.reload();
  await p.getByText("Community books", { exact: true }).first().waitFor();
  for (let w of [375, 1440, 320]) {
    await p.setViewportSize({ width: w, height: 840 });
    for (let lang of ["en", "ur"]) {
      for (let route of [
        "explore",
        "activity",
        "post",
        "profile",
        "inbox",
        "readings",
        "safety",
        "how",
        "privacy",
        "about",
        "saved",
        "matches",
      ]) {
        await go(route);
        await shot(lang + "-" + route);
      }
      await doIt("lang");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Browser journey and viewport checks passed");
} catch (err) {
  console.error(err);
  console.error(
    errors,
    await p
      .locator("body")
      .innerText()
      .then((x) => x.slice(-420)),
  );
  throw err;
} finally {
  await browser.close();
}
