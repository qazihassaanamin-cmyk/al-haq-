import { draftParts } from "../groq.js";
import postgres from "postgres";
import { execute, digest } from "../api-store.js";
let pool;
export default async function handler(req, res) {
  const { DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, APP_ORIGIN } =
    process.env;
  res.setHeader("Cache-Control", "private, no-store");
  if (
    !DATABASE_URL ||
    !SUPABASE_URL ||
    !SUPABASE_PUBLISHABLE_KEY ||
    !APP_ORIGIN
  )
    return res.status(503).json({ error: "setup" });
  const origin = req.headers.origin;
  if (![APP_ORIGIN, "https://appassets.androidplatform.net"].includes(origin))
    return res.status(403).json({ error: "denied" });
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json") ||
    JSON.stringify(req.body || {}).length > 9500
  )
    return res.status(400).json({ error: "invalid" });
  const a = req.body;
  try {
    pool ??= postgres(DATABASE_URL, {
      ssl: "verify-full",
      prepare: false,
      max: 2,
      idle_timeout: 15,
      connect_timeout: 8,
    });
    const auth = async (path, body) =>
      fetch(SUPABASE_URL + "/auth/v1/" + path, {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
          ...(body ? {} : { Authorization: req.headers.authorization || "" }),
        },
        method: body ? "POST" : "GET",
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10000),
      });
    const limit = async (id, n) => {
      const [r] =
        await pool`insert into haq.throttle(bucket,n) values(${digest(id)},1) on conflict(bucket) do update set n=case when haq.throttle.started<now()-interval '1 minute' then 1 else haq.throttle.n+1 end,started=case when haq.throttle.started<now()-interval '1 minute' then now() else haq.throttle.started end returning n`;
      if (r.n > n) throw Error("limit");
    };
    if (a.op === "otp" || a.op === "verify") {
      await limit(
        "login" +
          (req.headers["x-vercel-forwarded-for"] || req.socket.remoteAddress),
        12,
      );
      if (
        typeof a.email !== "string" ||
        a.email.length > 254 ||
        !a.email.includes("@")
      )
        throw Error("invalid");
      await limit(a.email.trim().toLowerCase(), 8);
      const send = a.op === "otp";
      let join = false;
      if (send && a.invite)
        join =
          (
            await pool`select 1 from haq.invites where digest=${digest(a.invite)} and expires>now()`
          ).length > 0;
      const result = await auth(
        send ? "otp" : "verify",
        send
          ? { email: a.email, create_user: join }
          : { email: a.email, type: "email", token: a.token },
      );
      if (!result.ok) throw Error("login");
      return res.json(
        send ? { sent: true } : { access: (await result.json()).access_token },
      );
    }
    if (!req.headers.authorization?.startsWith("Bearer ")) throw Error("login");
    const r = await auth("user");
    if (!r.ok) throw Error("login");
    const u = await r.json();
    if (!u.id || !u.email_confirmed_at) throw Error("login");
    await limit("user" + u.id, 90);
    if (a.op === "assist") {
      await limit("ai" + u.id, 4);
      await pool.begin((sql) =>
        execute((s, v) => sql.unsafe(s, v), u.id, { op: "read" }),
      );
      return res.json(await draftParts(a));
    }
    const data = await pool.begin((sql) =>
      execute((s, v) => sql.unsafe(s, v), u.id, a),
    );
    res.json(data);
  } catch (e) {
    const error = [
      "aiOff",
      "aiFailed",
      "amount",
      "login",
      "invite",
      "limit",
      "duplicate",
      "invalid",
      "privacy",
      "denied",
    ].includes(e.message)
      ? e.message
      : "retry";
    res
      .status(error === "login" ? 401 : error === "limit" ? 429 : 400)
      .json({ error });
  }
}
