import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { execute } from "../api-store.js";
import { member } from "../src/model.js";
const uuid = () => crypto.randomUUID();
test("fresh migration, one-use invites, circle isolation, competing reservations, private messages and RLS", async () => {
  const real = process.env.TEST_ONLY_FRESH_POSTGRES;
  const db = real ? postgres(real, { max: 6 }) : new PGlite();
  const tx = real
    ? (fn) => db.begin((s) => fn((q, v) => s.unsafe(q, v)))
    : (fn) =>
        db.transaction((s) => fn(async (q, v) => (await s.query(q, v)).rows));
  try {
    const ddl = readFileSync("db/001.sql", "utf8");
    if (real) await db.unsafe(ddl);
    else await db.exec(ddl);
    const init = async (name) => {
      const id = uuid(),
        user = uuid();
      await tx(async (q) => {
        await q("insert into haq.circles(id,name) values($1,$2)", [id, name]);
        await q("select set_config('haq.circle',$1,true)", [id]);
        await q("insert into haq.accounts(id,circle) values($1,$2)", [
          user,
          id,
        ]);
        await q(
          "insert into haq.members(circle,body) values($1,$2::text::jsonb)",
          [id, JSON.stringify(member(user, "admin"))],
        );
      });
      return { user, id };
    };
    const { user: admin, id } = await init("A"),
      { user: outsider, id: second } = await init("B");
    const run = (u, op, x = {}) =>
      tx((q) => execute(q, u, { op, key: uuid(), ...x }));
    const join = async () => {
      const invite = (await run(admin, "invite")).invitation;
      const user = uuid();
      await run(user, "join", { invite });
      await assert.rejects(run(uuid(), "join", { invite }));
      return user;
    };
    const u = await join(),
      v = await join(),
      w = await join();
    const a = {
      kind: "ask",
      title: "Books",
      body: "One book",
      town: "Khushab",
      consent: true,
      lines: [
        { label: "Maths", cat: "education", qty: 1, unit: "books", minutes: 0 },
      ],
    };
    let {
      posts: [p],
    } = await run(u, "create", a);
    await assert.rejects(
      run(outsider, "approved", { post: p.id, reason: "outside" }),
    );
    await assert.rejects(run(v, "approved", { post: p.id, reason: "fail" }));
    await run(admin, "approved", { post: p.id, reason: "checked" });
    const reserve = { line: p.lines[0].id, qty: 1 };
    const results = await Promise.allSettled([
      run(v, "reserve", reserve),
      run(w, "reserve", reserve),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    const [winner, loser] = results[0].status === "fulfilled" ? [v, w] : [w, v];
    const hold = (await run(winner, "read")).holds[0].id;
    await run(winner, "message", { hold, text: "کتاب" });
    assert.equal((await run(loser, "read")).holds.length, 0);
    assert.equal((await run(admin, "read")).holds.length, 0);
    await assert.rejects(run(loser, "message", { hold, text: "no" }));
    assert.equal((await run(u, "read")).holds[0].messages[0].text, "کتاب");
    assert.equal((await run(outsider, "read")).posts.length, 0);
    await run(admin, "suspend", { target: loser, reason: "test" });
    await assert.rejects(run(loser, "read"));
    await tx(async (q) => {
      await q("create role haq_policy_test nologin");
      await q("grant usage on schema haq to haq_policy_test");
      await q("grant select on haq.posts to haq_policy_test");
      await q("set local role haq_policy_test");
      await q("select set_config('haq.circle',$1,true)", [second]);
      assert.equal((await q("select * from haq.posts")).length, 0);
      await q("select set_config('haq.circle',$1,true)", [id]);
      assert.equal((await q("select * from haq.posts")).length, 1);
    });
  } finally {
    if (real) await db.end();
    else await db.close();
  }
});
