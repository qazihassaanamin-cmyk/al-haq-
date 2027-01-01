export const categories = [
  "education",
  "time",
  "money",
  "goods",
  "ride",
  "skills",
  "food",
  "other",
];
export const units = [
  "books",
  "sessions",
  "PKR",
  "hours",
  "trips",
  "meals",
  "bags",
  "items",
  "reviews",
  "shifts",
];
export const towns = ["Jauharabad", "Khushab", "Sargodha", "Online"];
export const states = [
  "submitted",
  "clarify",
  "approved",
  "hidden",
  "closed",
  "fulfilled",
];
export const active = (r) =>
  ["held", "arranged", "delivered", "disputed"].includes(r.state);
export const open = (p) => p.state === "approved";
export const make = () => ({
  members: [],
  posts: [],
  lines: [],
  holds: [],
  messages: [],
  reports: [],
  events: [],
  notifications: [],
  receipts: [],
});
export function member(id, role = "member") {
  return {
    id,
    role,
    suspended: false,
    saved: [],
    blocks: [],
    prefs: { town: "", cat: "", slot: "", minutes: 0 },
  };
}
export function check(ok, code = "denied") {
  if (!ok) throw Error(code);
}
export const risky = (s) =>
  /(?:[\d۰-۹٠-٩][\s().+-]*){8}|@|https?:|www\.|\b(?:street|flat|house|plot|gali|road|sector|cnic|iban|account no|phone number)\b|گلی نمبر|مکان نمبر|شناختی کارڈ|اکاؤنٹ نمبر/i.test(
    s,
  );
export function clean(s, max = 120) {
  check(typeof s === "string" && s.trim() && s.length <= max, "invalid");
  check(!risky(s), "privacy");
  return s.trim();
}
function num(n) {
  check(Number.isSafeInteger(n) && n > 0 && n <= 10000000, "amount");
  return n;
}
export function totals(d, l) {
  let pledged = 0,
    delivered = 0,
    confirmed = 0;
  for (const r of d.holds.filter((r) => r.line === l.id)) {
    if (r.state === "confirmed") confirmed += r.qty;
    else if (r.state === "delivered") delivered += r.qty;
    else if (active(r)) pledged += r.qty;
  }
  return {
    pledged,
    confirmed,
    delivered,
    left: l.qty - pledged - confirmed - delivered,
  };
}
export const datePK = (t) => new Date(t + 18000000).toISOString().slice(0, 10);
export function expire(d, now = Date.now()) {
  for (const r of d.holds)
    if (["held", "arranged"].includes(r.state) && now >= r.until) {
      r.state = "expired";
      record(d, "system", "expired", r.post, r.id, "", now);
      notify(d, [r.sender, r.receiver], "expired", r.post, r.id, now);
    }
  for (const p of d.posts)
    if (open(p) && p.deadline && p.deadline < datePK(now)) {
      p.state = "hidden";
      record(d, "system", "deadline", p.id, null, "", now);
      notify(d, [p.owner], "deadline", p.id, null, now);
    }
}
const uuid = () => crypto.randomUUID();
function record(d, actor, op, post, hold, reason, time) {
  d.events.push({ id: uuid(), actor, op, post, hold, reason, time });
}
function notify(d, users, op, post, hold, time) {
  for (const user of new Set(users))
    d.notifications.push({
      id: uuid(),
      user,
      op,
      post,
      hold,
      time,
      read: false,
    });
}
const by = (rows, id) => rows.find((x) => x.id === id);
export function change(d, user, a, now = Date.now()) {
  const m = by(d.members, user);
  check(m && !m.suspended);
  check(typeof a.key === "string" && /^[\w-]{1,80}$/.test(a.key), "invalid");
  if (d.receipts.some((x) => x.user === user && x.key === a.key)) return;
  check(
    d.receipts.filter((x) => x.user === user && x.time > now - 60000).length <
      50,
    "limit",
  );
  check(
    !a.hold ||
      [
        "message",
        "arranged",
        "delivered",
        "confirmed",
        "released",
        "disputed",
        "mediate",
        "report",
        "block",
      ].includes(a.op),
  );
  check(!a.line || a.op === "reserve");
  const staff = m.role !== "member",
    r = by(d.holds, a.hold),
    l = by(d.lines, a.line);
  let p = by(d.posts, r?.post || l?.post || a.post),
    reason = "",
    hid = r?.id,
    op = a.op;
  const owner = p?.owner === user,
    part = r && [r.sender, r.receiver].includes(user);
  const other = part ? (r.sender === user ? r.receiver : r.sender) : p?.owner;
  const blocked = (id) =>
    m.blocks.includes(id) ||
    by(d.members, id)?.blocks.includes(user) ||
    by(d.members, id)?.suspended;
  const staffIds = d.members
    .filter((x) => x.role !== "member" && !x.suspended)
    .map((x) => x.id);
  let people = [];
  switch (op) {
    case "create":
    case "revise": {
      check(
        ["ask", "give"].includes(a.kind) &&
          towns.includes(a.town) &&
          Array.isArray(a.lines) &&
          a.lines.length > 0 &&
          a.lines.length <= 6,
        "invalid",
      );
      if (op === "revise")
        check(
          owner &&
            p.state === "clarify" &&
            !d.holds.some((x) => x.post === p.id),
        );
      let deadline = a.deadline || "";
      check(
        !deadline ||
          (typeof deadline === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(deadline) &&
            deadline >= datePK(now) &&
            Number.isFinite(Date.parse(deadline)) &&
            new Date(deadline).toISOString().startsWith(deadline)),
        "invalid",
      );
      check(a.consent === true, "invalid");
      const next = {
        id: op === "create" ? uuid() : p.id,
        owner: user,
        kind: a.kind,
        title: clean(a.title, 90),
        body: clean(a.body, 650),
        town: a.town,
        deadline,
        time: now,
        state: "submitted",
        reason: "",
      };
      const lines = a.lines.map((x) => {
        check(
          categories.includes(x.cat) &&
            units.includes(x.unit) &&
            (x.cat === "money") === (x.unit === "PKR") &&
            [0, 15, 30, 60, 120].includes(x.minutes),
          "invalid",
        );
        return {
          id: uuid(),
          post: next.id,
          cat: x.cat,
          unit: x.unit,
          label: clean(x.label, 55),
          qty: num(x.qty),
          minutes: x.minutes,
        };
      });
      if (op === "create") d.posts.push(next);
      else {
        Object.assign(p, next);
        d.lines = d.lines.filter((x) => x.post !== next.id);
      }
      p = next;
      d.lines.push(...lines);
      people = staffIds;
      break;
    }
    case "approved":
    case "clarify":
    case "hidden":
    case "closed": {
      check(p && !["closed", "fulfilled"].includes(p.state));
      if (op === "closed") check(owner || staff);
      else check(staff && !owner);
      if (op === "clarify")
        check(p.state === "submitted" && !d.holds.some((x) => x.post === p.id));
      if (op === "approved")
        check(
          ["submitted", "hidden"].includes(p.state) &&
            (!p.deadline || p.deadline >= datePK(now)),
        );
      reason = clean(a.reason, 240);
      if (op === "approved") p.listed = true;
      p.state = op;
      p.reason = reason;
      people = [p.owner];
      for (const h of d.holds.filter((x) => x.post === p.id && active(x))) {
        people.push(h.receiver, h.sender);
        if (op === "closed") {
          h.state = "released";
          record(d, user, "released", p.id, h.id, reason, now);
        }
      }
      break;
    }
    case "reserve": {
      check(p && l && l.post === p.id && open(p) && !owner && !blocked(other));
      check(num(a.qty) <= totals(d, l).left, "amount");
      check(
        !d.holds.some((x) => x.line === l.id && x.member === user && active(x)),
        "duplicate",
      );
      hid = uuid();
      const ask = p.kind === "ask";
      d.holds.push({
        id: hid,
        member: user,
        post: p.id,
        line: l.id,
        sender: ask ? user : p.owner,
        receiver: ask ? p.owner : user,
        qty: a.qty,
        state: "held",
        time: now,
        until: now + 72 * 3600000,
      });
      people = [p.owner];
      break;
    }
    case "message":
    case "arranged":
    case "delivered":
    case "confirmed":
    case "released":
    case "disputed":
    case "mediate": {
      check(p && r && active(r) && (part || (op === "mediate" && staff)));
      people = [r.sender, r.receiver];
      if (op === "message") {
        check(!blocked(other) && open(p) && r.state !== "disputed");
        d.messages.push({
          id: uuid(),
          hold: r.id,
          from: user,
          time: now,
          text: clean(a.text, 450),
        });
        break;
      }
      if (op === "mediate") {
        check(staff && !part && r.state === "disputed");
        reason = clean(a.reason, 240);
        r.state = "released";
        break;
      }
      if (op === "released") {
        check(["held", "arranged"].includes(r.state));
        reason = clean(a.reason, 240);
      } else if (op === "disputed") {
        check(r.state !== "disputed");
        reason = clean(a.reason, 240);
        people.push(...staffIds);
      } else {
        check(open(p) && !blocked(other));
        if (op === "arranged") check(r.state === "held");
        if (op === "delivered")
          check(r.sender === user && r.state === "arranged");
        if (op === "confirmed") {
          check(r.receiver === user && r.state === "delivered");
          check(num(a.qty) <= r.qty, "amount");
          r.remainder = r.qty - a.qty;
          r.qty = a.qty;
        }
      }
      r.state = op;
      r.updated = now;
      if (
        op === "confirmed" &&
        d.lines
          .filter((x) => x.post === p.id)
          .every((x) => totals(d, x).confirmed === x.qty)
      )
        p.state = "fulfilled";
      break;
    }
    case "report": {
      check(p && ((open(p) && !owner) || part));
      check(
        !d.reports.some(
          (x) => x.post === p.id && x.user === user && !x.resolved,
        ),
        "duplicate",
      );
      d.reports.push({
        id: uuid(),
        user,
        post: p.id,
        hold: part ? r.id : null,
        time: now,
        reason: clean(a.reason, 240),
        resolved: false,
      });
      people = staffIds;
      break;
    }
    case "resolve": {
      const report = by(d.reports, a.report);
      check(
        staff &&
          report &&
          !report.resolved &&
          report.user !== user &&
          by(d.posts, report.post).owner !== user,
      );
      p = by(d.posts, report.post);
      report.resolved = true;
      reason = clean(a.reason, 240);
      people = [report.user];
      break;
    }
    case "block":
      check(part);
      if (!m.blocks.includes(other)) m.blocks.push(other);
      break;
    case "save":
      check(p && (open(p) || m.saved.includes(p.id)));
      m.saved = m.saved.includes(p.id)
        ? m.saved.filter((v) => v !== p.id)
        : [...m.saved, p.id];
      break;
    case "seen":
      for (let n of d.notifications) if (n.user === user) n.read = true;
      break;
    case "prefs":
      check(
        (!a.town || towns.includes(a.town)) &&
          (!a.cat || categories.includes(a.cat)) &&
          ["", "weekday", "weekend"].includes(a.slot) &&
          [0, 15, 30, 60, 120].includes(a.minutes),
      );
      m.prefs = {
        town: a.town || "",
        cat: a.cat || "",
        minutes: a.minutes,
        slot: a.slot,
      };
      break;
    case "staff":
    case "suspend": {
      let target = by(d.members, a.target);
      check(
        m.role === "admin" &&
          target &&
          target.id !== user &&
          target.role !== "admin",
      );
      reason = clean(a.reason, 240);
      if (op === "staff")
        target.role = target.role === "member" ? "coordinator" : "member";
      else target.suspended = !target.suspended;
      reason = target.id + " " + reason;
      break;
    }
    default:
      check(false);
  }
  if (!["message", "prefs", "seen", "save", "block"].includes(op))
    record(d, user, op, p?.id, hid, reason, now);
  notify(
    d,
    people.filter((id) => id !== user),
    op,
    p?.id,
    hid,
    now,
  );
  d.receipts.push({ id: uuid(), user, key: a.key, time: now });
}
export function project(d, user) {
  const me = by(d.members, user);
  check(me && !me.suspended);
  const staff = me.role !== "member";
  const involved = (r) => r.sender === user || r.receiver === user;
  const posts = d.posts
    .filter(
      (p) =>
        staff ||
        p.owner === user ||
        (p.listed &&
          ["approved", "fulfilled", "closed"].includes(p.state) &&
          !me.blocks.includes(p.owner) &&
          !by(d.members, p.owner).blocks.includes(user) &&
          !by(d.members, p.owner).suspended) ||
        d.holds.some((r) => involved(r) && r.post === p.id),
    )
    .map(({ owner, reason, ...p }) => ({
      ...p,
      mine: owner === user,
      reason: staff || owner === user ? reason : "",
      lines: d.lines
        .filter((l) => l.post === p.id)
        .map((l) => ({ ...l, ...totals(d, l) })),
    }));
  const holds = d.holds
    .filter(involved)
    .map(({ member, sender, receiver, ...r }) => ({
      ...r,
      receiving: receiver === user,
      blocked:
        me.blocks.includes(sender) ||
        me.blocks.includes(receiver) ||
        by(d.members, sender).blocks.includes(user) ||
        by(d.members, receiver).blocks.includes(user),
      messages: d.messages
        .filter((x) => x.hold === r.id)
        .map(({ from, ...x }) => ({ ...x, mine: from === user })),
    }));
  const notices = d.notifications
    .filter((x) => x.user === user)
    .map(({ user, ...x }) => x);
  return {
    role: me.role,
    prefs: me.prefs,
    saved: me.saved,
    posts,
    holds,
    notices,
    reports: staff
      ? d.reports
          .filter((x) => !x.resolved && by(d.posts, x.post).owner !== user)
          .map(({ user, ...x }) => x)
      : [],
    disputes: staff
      ? d.holds
          .filter((x) => x.state === "disputed" && !involved(x))
          .map((x) => ({ id: x.id, post: x.post }))
      : [],
    events: staff
      ? d.events
          .filter((e) => e.op !== "report" && e.op !== "resolve")
          .map(({ actor, ...x }) => x)
      : [],
    stats: staff
      ? [
          d.holds.filter((r) => r.state === "delivered").length,
          posts.reduce(
            (n, p) => n + (open(p) ? p.lines.filter((l) => l.left).length : 0),
            0,
          ),
        ]
      : [],
    members:
      me.role === "admin"
        ? d.members
            .filter((x) => x.id !== user)
            .map(({ id, role, suspended }) => ({ id, role, suspended }))
        : [],
  };
}
export function related(posts, p) {
  return posts
    .filter(
      (o) =>
        o.kind !== p.kind &&
        !o.mine &&
        open(o) &&
        o.lines.some(
          (l) =>
            l.left &&
            p.lines.some((x) => x.left && l.cat === x.cat && l.unit === x.unit),
        ),
    )
    .sort((a, b) => Number(b.town === p.town) - Number(a.town === p.town));
}
export function format(n, unit, ur) {
  return (
    (unit === "PKR" ? "PKR " : "") + n.toLocaleString(ur ? "ur-PK" : "en-PK")
  );
}
