import { createHash, randomBytes } from "node:crypto";
import { make, member, expire, change, project, check } from "./src/model.js";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export async function execute(q, user, a) {
  let [account] = await q("select circle from haq.accounts where id=$1", [
    user,
  ]);
  if (!account && a.op === "join") {
    const [inv] = await q(
      "delete from haq.invites where digest=$1 and expires>now() returning circle",
      [digest(a.invite || "")],
    );
    check(inv, "invite");
    account = inv;
    const [c] = await q(
      "select accepting from haq.circles where id=$1 for update",
      [inv.circle],
    );
    check(c.accepting);
    await q("select set_config('haq.circle',$1,true)", [inv.circle]);
    await q("insert into haq.accounts(id,circle) values($1,$2)", [
      user,
      inv.circle,
    ]);
    await q("insert into haq.members(circle,body) values($1,$2::text::jsonb)", [
      inv.circle,
      JSON.stringify(member(user)),
    ]);
  }
  check(account, "invite");
  const cid = account.circle;
  const [circle] = await q(
    "select accepting from haq.circles where id=$1 for update",
    [cid],
  );
  await q("select set_config('haq.circle',$1,true)", [cid]);
  const d = make(),
    old = {};
  // Table names come only from the fixed domain model.
  for (let t of Object.keys(d)) {
    const rows = await q(
      "select body from haq." +
        t +
        " where circle=$1 order by (body->>'time')::bigint nulls last",
      [cid],
    );
    d[t] = rows.map((x) =>
      typeof x.body === "string" ? JSON.parse(x.body) : x.body,
    );
    old[t] = new Map(d[t].map((x) => [x.id, JSON.stringify(x)]));
  }
  const m = d.members.find((x) => x.id === user);
  check(m && !m.suspended);
  expire(d);
  let invitation;
  if (["invite", "policy"].includes(a.op)) {
    check(
      m.role !== "member" &&
        a.key &&
        typeof a.key === "string" &&
        a.key.length <= 80,
    );
    check(
      !d.receipts.some((r) => r.key === a.key && r.user === user),
      "duplicate",
    );
    if (a.op === "invite") {
      check(circle.accepting);
      invitation = randomBytes(20).toString("hex");
      await q("insert into haq.invites(digest,circle) values($1,$2)", [
        digest(invitation),
        cid,
      ]);
    } else {
      check(m.role === "admin");
      circle.accepting = !circle.accepting;
      await q("update haq.circles set accepting=$1 where id=$2", [
        circle.accepting,
        cid,
      ]);
    }
    d.receipts.push({
      id: crypto.randomUUID(),
      key: a.key,
      user,
      time: Date.now(),
    });
  } else if (!["read", "join"].includes(a.op)) change(d, user, a);
  if (m.role !== "member" || ["join", "invite"].includes(a.op))
    d.events.push({
      id: crypto.randomUUID(),
      actor: user,
      op: "access:" + a.op,
      time: Date.now(),
    });
  for (let t of Object.keys(d)) {
    if (t === "lines")
      for (let id of old[t].keys())
        if (!d.lines.some((x) => x.id === id))
          await q("delete from haq.lines where circle=$1 and id=$2", [cid, id]);
    for (const x of d[t]) {
      const body = JSON.stringify(x);
      if (old[t].get(x.id) === body) continue;
      if (old[t].has(x.id))
        await q(
          "update haq." +
            t +
            " set body=$1::text::jsonb where circle=$2 and id=$3",
          [body, cid, x.id],
        );
      else
        await q(
          "insert into haq." + t + "(circle,body) values($1,$2::text::jsonb)",
          [cid, body],
        );
    }
  }
  return { ...project(d, user), invitation, accepting: circle.accepting };
}
