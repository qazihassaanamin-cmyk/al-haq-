import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/demo.js";
import {
  change,
  project,
  totals,
  expire,
  related,
  format,
  clean,
} from "../src/model.js";
import { draftParts } from "../groq.js";
function command(d, u, op, x = {}) {
  change(d, u, { key: crypto.randomUUID(), op, ...x });
}
test("requests require the recipient and partial receipt releases the balance", () => {
  const d = seed(),
    l = d.lines[0];
  const a = { line: l.id, qty: 2, key: "single" };
  command(d, "b", "reserve", a);
  command(d, "b", "reserve", a);
  const hold = d.holds.at(-1).id;
  assert.equal(totals(d, l).pledged, 2);
  assert.throws(() => command(d, "staff", "reserve", { ...a, key: "other" }));
  command(d, "b", "arranged", { hold });
  command(d, "b", "delivered", { hold });
  assert.throws(() => command(d, "b", "confirmed", { hold, qty: 2 }));
  command(d, "a", "confirmed", { hold, qty: 1 });
  assert.deepEqual(totals(d, l), {
    pledged: 0,
    delivered: 0,
    confirmed: 1,
    left: 1,
  });
});
test("offer recipient confirms, nonparticipants cannot access messages", () => {
  const d = seed(),
    l = d.lines[4];
  command(d, "a", "reserve", { line: l.id, qty: 1 });
  const hold = d.holds.at(-1).id;
  command(d, "a", "message", { hold, text: "کتاب" });
  assert.throws(() =>
    command(d, "staff", "message", { hold, text: "private" }),
  );
  assert.equal(project(d, "staff").holds.length, 0);
  command(d, "a", "arranged", { hold });
  command(d, "b", "delivered", { hold });
  assert.throws(() => command(d, "b", "confirmed", { hold, qty: 1 }));
  command(d, "a", "confirmed", { hold, qty: 1 });
  assert.equal(d.posts[2].state, "fulfilled");
});
test("validations, self and review permissions", () => {
  const d = seed(),
    line = d.lines[0].id;
  for (let qty of [0, 4, -1, 1.1, NaN, "2"])
    assert.throws(() => command(d, "b", "reserve", { line, qty }));
  assert.throws(() => command(d, "a", "reserve", { line, qty: 1 }));
  assert.throws(() =>
    command(d, "a", "approved", { post: d.posts.at(-1).id, reason: "ok" }),
  );
  assert.throws(() => command(d, "b", "staff", { target: "a", reason: "no" }));
  for (const s of [
    "0300-1234567",
    "House 123",
    "۱۲۳۴۵۶۷۸۹",
    "12345 1234567 1",
    "IBAN",
  ])
    assert.throws(() => clean(s));
});
test("expired hold, close, pause and report confidentiality", () => {
  const d = seed(),
    p = d.posts[1];
  command(d, "b", "report", { post: p.id, reason: "privacy" });
  assert.equal(project(d, "a").reports.length, 0);
  assert.equal(project(d, "staff").reports[0].user, undefined);
  command(d, "staff", "hidden", { post: p.id, reason: "review" });
  assert.throws(() =>
    command(d, "b", "reserve", { line: d.lines[3].id, qty: 1 }),
  );
  expire(d, Date.now() + 73 * 3600000);
  assert.equal(d.holds[0].state, "expired");
  command(d, "a", "closed", { post: p.id, reason: "closed" });
  assert.equal(p.state, "closed");
});
test("compatible matching and PKR", () => {
  let p = project(seed(), "a").posts;
  assert.equal(related(p, p[0]).length, 1);
  assert.equal(format(2000, "PKR", false), "PKR 2,000");
});
test("Groq explicit consent, sanitized description only, no invented amounts", async () => {
  const env = { GROQ_API_KEY: "test", ENABLE_AI: "true" },
    a = { body: "Need books", private: "secret", kind: "ask", consent: true };
  const lines = [
    { qty: 1, cat: "education", unit: "books", label: "Book", minutes: 0 },
  ];
  const stub = async (url, c) => {
    assert(!c.body.includes("secret"));
    return {
      ok: true,
      json: async () => ({
        choices: [
          { message: { content: JSON.stringify({ lines, questions: [] }) } },
        ],
      }),
    };
  };
  assert.deepEqual((await draftParts(a, env, stub)).lines, lines);
  await assert.rejects(draftParts({ ...a, consent: false }, env, stub));
  await assert.rejects(draftParts(a, {}, stub));
  lines[0] = { qty: 900, cat: "money", unit: "PKR", label: "Fee", minutes: 0 };
  await assert.rejects(draftParts(a, env, stub));
});
test("clarification stays private until resubmission and approval", () => {
  const d = seed(),
    post = d.posts.at(-1).id;
  command(d, "staff", "clarify", { post, reason: "When are you available?" });
  assert(!project(d, "a").posts.some((p) => p.id === post));
  command(d, "b", "revise", {
    post,
    kind: "ask",
    title: "Study partner",
    body: "Sunday",
    consent: true,
    town: "Khushab",
    lines: [
      { qty: 1, cat: "time", unit: "hours", minutes: 60, label: "Study" },
    ],
  });
  assert.equal(d.posts.at(-1).state, "submitted");
  command(d, "staff", "approved", { post, reason: "Reviewed" });
  assert(project(d, "a").posts.some((p) => p.id === post));
});
test("block prevents further contact and dispute mediation never confirms units", () => {
  const d = seed(),
    hold = d.holds[0].id;
  command(d, "a", "block", { hold });
  assert.throws(() => command(d, "b", "message", { hold, text: "Sunday" }));
  command(d, "a", "disputed", { hold, reason: "Missed meeting" });
  assert.throws(() => command(d, "staff", "confirmed", { hold, qty: 1 }));
  command(d, "staff", "mediate", { hold, reason: "Released by agreement" });
  assert.equal(d.holds[0].state, "released");
});
test("Groq rejects bad JSON, missing keys, sensitive input and provider outages", async () => {
  const env = { GROQ_API_KEY: "test", ENABLE_AI: "true" };
  const a = { body: "Books", kind: "ask", consent: true };
  let count = 0;
  const failed = async () => {
    count++;
    return { ok: false };
  };
  await assert.rejects(draftParts(a, { ENABLE_AI: "true" }, failed), /aiOff/);
  await assert.rejects(
    draftParts({ ...a, body: "0300-1234567" }, env, failed),
    /privacy/,
  );
  assert.equal(count, 0);
  await assert.rejects(draftParts(a, env, failed), /aiFailed/);
  await assert.rejects(
    draftParts(a, env, async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "bad" } }] }),
    })),
    /aiFailed/,
  );
});
