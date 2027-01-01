// Isolated browser sessions. Only Supabase email verification and Groq are simulated.
import { chromium } from "playwright-core";
import postgres from "postgres";
import { readFileSync } from "node:fs";
import { execute } from "../api-store.js";
import { member } from "../src/model.js";
import assert from "node:assert/strict";
if (!process.env.TEST_ONLY_FRESH_POSTGRES)
  throw Error("Use a fresh disposable database.");
const db = postgres(process.env.TEST_ONLY_FRESH_POSTGRES);
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox", "--disable-gpu"],
});
const circle = crypto.randomUUID(),
  admin = crypto.randomUUID();
const api = (user, a) =>
  db.begin((s) => execute((sql, v) => s.unsafe(sql, v), user, a));
const click = (p, s) => p.locator(s).first().click();
const tap = (p, k) => click(p, '[data-do="' + k + '"]');
const fill = (p, n, x) =>
  p
    .locator('[name="' + n + '"]')
    .first()
    .fill(x);
const submit = (p) => click(p, "button[type=submit]");
const route = async (p, r) => {
  await p.evaluate((r) => (location.hash = r), r);
  await p.waitForTimeout(200);
};
async function account(user, invitation) {
  const p = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width: 390, height: 850 },
  });
  p.setDefaultTimeout(6000);
  await p.route("**/api/board", async (req) => {
    const a = req.request().postDataJSON();
    let json;
    if (a.op === "otp") json = { sent: true };
    else if (a.op === "verify") json = { access: user };
    else {
      assert.equal(req.request().headers()["authorization"], "Bearer " + user);
      json =
        a.op === "assist"
          ? {
              questions: ["Which course?"],
              lines: [
                {
                  cat: "education",
                  label: "Practice session",
                  unit: "sessions",
                  qty: 1,
                  minutes: 15,
                },
              ],
            }
          : await api(user, a);
    }
    await req.fulfill({ json });
  });
  await p.goto(process.env.APP_TEST_URL);
  await tap(p, "language:en");
  await route(p, invitation ? "join" : "login");
  await fill(p, "email", "pilot@example.invalid");
  if (invitation) await fill(p, "invite", invitation);
  await submit(p);
  await fill(p, "token", "000001");
  await submit(p);
  await p.locator("#query").waitFor();
  return p;
}
try {
  await db.unsafe(readFileSync("db/001.sql", "utf8"));
  await db.begin(async (s) => {
    await s`insert into haq.circles(id,name) values(${circle},'A')`;
    await s`select set_config('haq.circle',${circle},true)`;
    await s`insert into haq.accounts(id,circle) values(${admin},${circle})`;
    await s`insert into haq.members(circle,body) values(${circle},${s.json(member(admin, "admin"))})`;
  });
  const staff = await account(admin);
  async function join() {
    const key = crypto.randomUUID();
    return account(key, (await api(admin, { op: "invite", key })).invitation);
  }
  const poster = await join(),
    helper = await join();
  await route(poster, "post");
  await tap(poster, "begin:give");
  await fill(poster, "title", "Practice English");
  await fill(poster, "body", "I can give one session");
  await click(poster, "#compose summary");
  await tap(poster, "assist");
  await click(poster, "#popup button[type=submit]");
  await tap(poster, "suggest:0");
  await submit(poster);
  await submit(poster);
  await poster.locator("[type=checkbox]").check();
  await submit(poster);
  await poster.getByText("Practice English", { exact: true }).first().waitFor();
  await route(staff, "review");
  await tap(staff, "refresh");
  await staff.getByText("Practice English", { exact: true }).click();
  await click(staff, '[data-do^="approved:"]');
  await fill(staff, "reason", "Reviewed");
  await submit(staff);
  await staff.locator("dialog").waitFor({ state: "hidden" });
  await route(helper, "activity");
  await tap(helper, "refresh");
  await helper.waitForTimeout(500);
  await route(helper, "explore");
  await helper.getByText("Practice English", { exact: true }).click();
  await click(helper, '[data-do^="reserve:"]');
  await submit(helper);
  await fill(helper, "text", "Sunday works");
  await submit(helper);
  await helper.getByText("Sunday works").waitFor();
  await click(helper, '[data-do^="arranged:"]');
  await click(helper, "#popup button[type=submit]");
  await helper.locator("dialog").waitFor({ state: "hidden" });
  await tap(poster, "refresh");
  await click(poster, 'a[href^="#thread"]');
  await poster.getByText("Sunday works").waitFor();
  await click(poster, '[data-do^="delivered:"]');
  await click(poster, "#popup button[type=submit]");
  await poster.locator("dialog").waitFor({ state: "hidden" });
  await tap(helper, "refresh");
  await click(helper, '[data-do^="confirmed:"]');
  await click(helper, "#popup button[type=submit]");
  await helper.getByText("Confirmed", { exact: true }).waitFor();
  assert.equal((await api(admin, { op: "read" })).holds.length, 0);
  console.log("Three browser sessions and PostgreSQL passed");
} finally {
  await browser.close();
  await db.end();
}
