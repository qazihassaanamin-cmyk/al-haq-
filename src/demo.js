import { make, member, change, expire, project } from "./model.js";
const k = "alhaq.demo.v2";
export function seed() {
  const d = make();
  d.members = ["a", "b", "staff"].map((x) =>
    member(x, x === "staff" ? "coordinator" : "member"),
  );
  const add = (who, op, args = {}) =>
    change(d, who, { ...args, op, key: crypto.randomUUID() });
  const fixtures = [
    [
      "a",
      "ask",
      "Jauharabad",
      "Maths books and a study partner",
      "An adult learner is preparing for an entry test. A used book or a short evening session would help.",
      [
        ["education", "books", 2, "Used maths books", 0],
        ["education", "sessions", 3, "Evening revision", 30],
        ["money", "PKR", 2000, "Exam fee", 0],
      ],
    ],
    [
      "a",
      "ask",
      "Khushab",
      "Pack ration bags on Saturday",
      "Join the packing table at the staffed collection point. One short shift is enough.",
      [["time", "shifts", 6, "Packing shifts", 15]],
    ],
    [
      "b",
      "give",
      "Jauharabad",
      "Wheelchair available to borrow",
      "A folding wheelchair is available for collection through the coordinator.",
      [["goods", "items", 1, "Folding wheelchair", 0]],
    ],
    [
      "a",
      "give",
      "Online",
      "A second pair of eyes on your CV",
      "I can review a short CV online. Please remove your name and contact details first.",
      [["skills", "reviews", 4, "CV review", 15]],
    ],
    [
      "b",
      "ask",
      "Khushab",
      "Deliver books to a collection desk",
      "Carry a sealed parcel between two staffed desks after coordinator checks.",
      [["ride", "trips", 2, "Delivery trips", 30]],
    ],
    [
      "b",
      "give",
      "Jauharabad",
      "Two entry test books to pass on",
      "Used maths books are ready for pickup at a staffed desk.",
      [["education", "books", 2, "Maths books", 0]],
    ],
    [
      "b",
      "ask",
      "Online",
      "Practise an interview",
      "Looking for a volunteer to practise interview questions this weekend.",
      [["skills", "sessions", 1, "Practice call", 30]],
    ],
  ];
  for (const [i, [who, kind, town, title, body, lines]] of fixtures.entries()) {
    add(who, "create", {
      kind,
      town,
      title,
      body,
      consent: true,
      lines: lines.map(([cat, unit, qty, label, minutes]) => ({
        cat,
        unit,
        qty,
        label,
        minutes,
      })),
    });
    if (i < 6)
      add("staff", "approved", {
        post: d.posts.at(-1).id,
        reason: "Fictional sample",
      });
  }
  add("b", "reserve", { line: d.lines[3].id, qty: 2 });
  add("b", "reserve", { line: d.lines[5].id, qty: 1 });
  let hold = d.holds.at(-1).id;
  add("b", "arranged", { hold });
  add("a", "delivered", { hold });
  add("b", "confirmed", { hold, qty: 1 });
  d.notifications = [];
  return d;
}
export function demo(who, action) {
  const d = JSON.parse(localStorage.getItem(k) || "null") || seed();
  expire(d);
  if (action) change(d, who, action);
  localStorage.setItem(k, JSON.stringify(d));
  return project(d, who);
}
export function reset() {
  localStorage.removeItem(k);
}
