import "./style.css";
import {
  categories,
  units,
  towns,
  open,
  active,
  related,
  format,
  check,
  clean,
  datePK,
} from "./model.js";
import { demo, reset } from "./demo.js";
import { catalog } from "./readings.js";
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  dialog = $("dialog");
const e = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let ur = localStorage.language === "ur",
  mode = sessionStorage.haqMode === "demo" ? "demo" : "",
  who = sessionStorage.haqWho || "b",
  token = "",
  data,
  auth = {},
  draft = {},
  step = 0,
  filters = {},
  historyFilter = "",
  busy = false,
  page = 1,
  walk = 0,
  search = "",
  timer,
  dialogFn,
  focusFrom,
  nowTab = "all";
const t = (a, b) => (ur ? b : a);
const names = {
  home: ["Home", "گھر"],
  explore: ["Explore", "تلاش"],
  post: ["Post", "پوسٹ"],
  activity: ["Activity", "سرگرمی"],
  inbox: ["Messages", "پیغامات"],
  profile: ["Profile", "پروفائل"],
  readings: ["Readings", "دعائیں اور احادیث"],
  how: ["How it works", "طریقہ کار"],
  about: ["About", "تعارف"],
  safety: ["Safety", "حفاظت"],
  privacy: ["Privacy", "رازداری"],
  saved: ["Saved", "محفوظ"],
  review: ["Review", "جائزہ"],
  login: ["Sign in", "سائن ان"],
  join: ["Join with invitation", "دعوت سے شامل ہوں"],
  logout: ["Sign out", "سائن آؤٹ"],
  ask: ["Requests", "درخواستیں"],
  give: ["Offers", "پیشکشیں"],
  education: ["Learning", "تعلیم"],
  time: ["Time", "وقت"],
  money: ["Money", "رقم"],
  goods: ["Goods", "سامان"],
  ride: ["Transport", "سواری"],
  skills: ["Skills", "ہنر"],
  food: ["Meals", "کھانا"],
  other: ["Other", "دیگر"],
  books: ["Books", "کتابیں"],
  sessions: ["Sessions", "نشستیں"],
  hours: ["Hours", "گھنٹے"],
  trips: ["Trips", "سفر"],
  meals: ["Meals", "کھانے"],
  bags: ["Bags", "تھیلے"],
  items: ["Items", "اشیا"],
  reviews: ["Reviews", "جائزے"],
  shifts: ["Shifts", "باریاں"],
  PKR: ["PKR", "روپے"],
  weekday: ["Weekdays", "کام کے دن"],
  weekend: ["Weekends", "ہفتہ اور اتوار"],
  submitted: ["Awaiting review", "جائزہ باقی"],
  clarify: ["Clarification needed", "وضاحت درکار"],
  approved: ["Listed", "شائع شدہ"],
  hidden: ["Paused", "روکی گئی"],
  closed: ["Closed", "بند"],
  fulfilled: ["Fulfilled", "مکمل"],
  held: ["Pledged", "وعدہ"],
  arranged: ["Handover arranged", "حوالگی طے ہوئی"],
  delivered: ["Awaiting receipt", "وصولی کی تصدیق باقی"],
  confirmed: ["Confirmed", "تصدیق شدہ"],
  released: ["Released", "منسوخ"],
  expired: ["Expired", "مدت ختم"],
  disputed: ["Disputed", "اختلاف"],
  create: ["New post", "نئی پوسٹ"],
  revise: ["Revised", "ترمیم شدہ"],
  deadline: ["Deadline passed", "تاریخ گزر گئی"],
  reserve: ["New pledge", "نیا وعدہ"],
  message: ["New message", "نیا پیغام"],
  report: ["Report", "رپورٹ"],
  resolve: ["Report resolved", "رپورٹ حل ہوگئی"],
  mediate: ["Dispute resolved", "اختلاف حل ہوگیا"],
  member: ["Member", "رکن"],
  admin: ["Administrator", "منتظم اعلیٰ"],
  coordinator: ["Coordinator", "منتظم"],
  Online: ["Online", "آن لائن"],
  Khushab: ["Khushab", "خوشاب"],
  Jauharabad: ["Jauharabad", "جوہرآباد"],
  Sargodha: ["Sargodha", "سرگودھا"],
  all: ["All", "سب"],
  still: ["Still needed", "ضرورت باقی"],
  notice: ["Notifications", "اطلاعات"],
  matches: ["Matches", "موزوں کام"],
  volunteer: ["Availability", "دستیابی"],
  draft: ["Draft", "مسودہ"],
  town: ["Area", "علاقہ"],
  cat: ["Category", "قسم"],
  minutes: ["Time per unit", "فی اکائی وقت"],
  state: ["Status", "حالت"],
  back: ["Back", "واپس"],
  continue: ["Continue", "آگے"],
  cancel: ["Cancel", "منسوخ"],
  refresh: ["Refresh", "تازہ کریں"],
  yes: ["Confirm", "تصدیق کریں"],
  reset: ["Reset demo", "ڈیمو ری سیٹ کریں"],
  save: ["Save", "محفوظ کریں"],
  clear: ["Clear filters", "فلٹر ہٹائیں"],
  why: ["Reason", "وجہ"],
  block: ["Block contact", "رابطہ روکیں"],
  demo: ["Explore demo", "ڈیمو دیکھیں"],
  data: ["Use less data", "کم ڈیٹا استعمال کریں"],
  help: ["Find help", "مدد تلاش کریں"],
  offer: ["Offer help", "مدد پیش کریں"],
};
const L = (k) => (names[k] ? t(...names[k]) : e(k));
const failures = {
  aiOff: [
    "Groq is off for this circle. Continue manually.",
    "گروک بند ہے۔ خود تفصیل درج کریں۔",
  ],
  aiFailed: [
    "No safe suggestions returned. Edit the draft or continue manually.",
    "تجویز دستیاب نہیں۔ خود درج کریں۔",
  ],
  amount: [
    "Check available units and enter a positive whole number.",
    "باقی تعداد دیکھ کر مثبت سالم عدد لکھیں۔",
  ],
  limit: [
    "Too many attempts. Try again in a minute.",
    "ایک منٹ بعد دوبارہ کوشش کریں۔",
  ],
  duplicate: [
    "Already reserved or reported. Check activity.",
    "درخواست پہلے درج ہو چکی ہے۔ سرگرمی دیکھیں۔",
  ],
  invalid: [
    "Check all fields, units and dates.",
    "تمام خانے، تعداد اور تاریخ چیک کریں۔",
  ],
  denied: [
    "This action is unavailable. Refresh or contact your coordinator.",
    "یہ عمل ممکن نہیں۔ صفحہ تازہ کریں یا منتظم سے رابطہ کریں۔",
  ],
  privacy: [
    "Remove private information, exact addresses, links and contact numbers.",
    "ذاتی معلومات، مکمل پتے، لنکس اور فون نمبر ہٹائیں۔",
  ],
  setup: [
    "Shared access is not configured here. Try the fictional demo.",
    "یہاں مشترکہ اکاؤنٹ دستیاب نہیں۔ ڈیمو آزمائیں۔",
  ],
  login: [
    "Check your code or sign in again.",
    "کوڈ چیک کریں یا دوبارہ سائن ان کریں۔",
  ],
  invite: [
    "Ask your coordinator for a valid invitation.",
    "منتظم سے درست دعوت حاصل کریں۔",
  ],
  retry: [
    "Could not connect. Check your connection and retry.",
    "رابطہ نہیں ہوا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔",
  ],
};
const icons = {
  explore: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  post: "M12 4v16M4 12h16",
  activity: "M3 12h5l3-8 4 16 2-8h4",
  inbox: "M3 4h18v14H9l-6 4ZM7 9h10M7 13h7",
  profile: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};
const ic = (k) =>
  `<svg aria-hidden="true" class="${k}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const link = (k, s = L(k), cls = "") =>
  `<a class="${cls}" href="#${e(k)}">${s}</a>`;
const B = (action, s = L(action), cls = "text") =>
  `<button type="button" data-do="${e(action)}" class="${cls}">${s}</button>`;
const sub = (s = L("continue")) =>
  `<button class="primary" type="submit">${s}</button>`;
const options = (arr, val, blank) =>
  [...(blank !== undefined ? [""] : []), ...arr]
    .map(
      (k) =>
        `<option value="${e(k)}" ${String(val) === String(k) ? "selected" : ""}>${k === "" ? blank : typeof k === "number" ? (k ? k + " " + t("min", "منٹ") : t("Unspecified", "متعین نہیں")) : L(k)}</option>`,
    )
    .join("");
const pick = (key, arr, val, blank, label = L(key)) =>
  `<label>${label}<select name="${key}">${options(arr, val, blank)}</select></label>`;
const field = (k, label, v = "", max = 90, extra = "") =>
  `<label>${label}<input name="${k}" dir="auto" maxlength="${max}" value="${e(v)}" ${extra} required></label>`;
const area = (k, label, v = "", max = 450) =>
  `<label>${label}<textarea name="${k}" dir="auto" maxlength="${max}" rows="4" required>${e(v)}</textarea></label>`;
const date = (v) =>
  new Date(v).toLocaleString(t("en-PK", "ur-PK"), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });
const by = (list, id) => list.find((x) => x.id === id);
const safe = () =>
  t(
    "Use a broad area only. Leave out contact details, bank information, IDs and exact addresses.",
    "صرف علاقہ بتائیں۔ فون، بینک، شناختی معلومات اور مکمل پتا نہ لکھیں۔",
  );
const partner = () =>
  t(
    "Proposed community pilot with Aziza Bibi Trust",
    "عزیزہ بی بی ٹرسٹ کے ساتھ مجوزہ کمیونٹی منصوبہ",
  );
const empty = () =>
  `<p class="plain">${t("Nothing to show here yet.", "ابھی یہاں کچھ نہیں ہے۔")}</p>`;
const live = () => mode === "live",
  staff = () => data && data.role !== "member";
const route = () => location.hash.slice(1).split("/");
const go = (dest) => {
  if (location.hash === "#" + dest) render();
  else location.hash = dest;
};
const amount = (l, n = l.qty) =>
  `<bdi>${format(n, l.unit, ur)}${l.unit === "PKR" ? "" : " " + L(l.unit)}</bdi>`;
function tip(s) {
  clearTimeout(timer);
  let out = dialog.open ? $("#error") : $("#status");
  out.textContent = s;
  timer = setTimeout(() => (out.textContent = ""), 5500);
}
const warn = (err) => tip(t(...(failures[err.message] || failures.retry)));
function pop(title, body, fn, confirm = L("yes")) {
  focusFrom = document.activeElement;
  dialogFn = fn;
  dialog.innerHTML = `<form id="popup" class="stack"><h2 id="dialogTitle">${title}</h2>${body}<div class="bad" id="error" role="alert"></div><div class="row">${fn ? sub(confirm) : ""}${B("cancel", fn ? L("cancel") : t("Close", "بند کریں"))}</div></form>`;
  dialog.setAttribute("aria-labelledby", "dialogTitle");
  dialog.showModal();
}
dialog.onclose = () => {
  dialog.innerHTML = "";
  focusFrom?.focus();
};
const reason = () => area("reason", L("why"), "", 240);
function frame(view, k) {
  const inside = !!data;
  const unread = data?.notices.filter((n) => !n.read).length || 0;
  const nav = ["explore", "post", "activity", "inbox", "profile"]
    .map((x) =>
      link(
        x,
        ic(x) + L(x) + (x === "inbox" && unread ? " (" + unread + ")" : ""),
        k === x ? "active" : "",
      ),
    )
    .join("");
  const logo = link(
    inside ? "explore" : "home",
    '<img src="/icon.svg" alt="">Al Haq <span lang="ar">الحق</span>',
    "logo",
  );
  return `<div class="${inside ? "inside" : ""}"><header><div class="wrap spread head">${logo}${inside ? "<nav>" + nav + "</nav>" : '<div class="row navlinks">' + link("how") + link("readings") + link("about") + "</div>"}<div class="row">${B("lang", t("اردو", "English"), "text switch")}${inside ? (staff() ? link("review", L("review"), "btn") : link("readings", L("readings"), "desktop")) : link("login", L("login"), "btn")}</div></div></header>
 ${mode === "demo" ? `<div class="band"><div class="wrap spread"><b>${t("Fictional demo", "فرضی ڈیمو")} · ${who === "staff" ? L("coordinator") : L("member") + " " + who.toUpperCase()}</b>${B("switch", t("Switch role", "کردار بدلیں"))}${B("exit", t("Exit", "باہر"))}</div></div>` : ""}
 <main class="wrap" tabindex="-1" id="content">${walk && mode === "demo" ? tour() : ""}${view}</main>
 <footer><div class="wrap spread"><div><b>Tavryc Apps · Al Haq <span lang="ar">الحق</span></b><br><small>${partner()}</small></div><div class="row">${["about", "how", "readings", "safety", "privacy"].map((n) => link(n)).join("")}${link("about/contact", t("Contact", "رابطہ"))}</div></div></footer></div>`;
}
function home() {
  return `<section class="hero"><div class="stack"><h1>${t("A little help,<br><em>close to home.</em>", "تھوڑی سی مدد،<br><em>آپ کے آس پاس۔</em>")}</h1><p>${t("Borrow a book, share a ride or give fifteen minutes. One neighbour can take on one small part.", "کتاب ادھار لیں، سواری دیں یا پندرہ منٹ نکالیں۔ ہر شخص ایک چھوٹا سا کام سنبھال سکتا ہے۔")}</p><div class="row">${link("start/ask", L("help") + ic("arrow"), "btn primary")}${link("start/give", L("offer"), "btn")}</div><div class="row">${B("demo", L("demo") + " " + ic("arrow"))}${link("join")}</div></div>
 ${localStorage.low === "1" ? "" : `<picture><source media="(max-width:600px)" srcset="/books-sm.webp"><img width="1200" height="800" src="/books.webp" fetchpriority="high" alt="${t("A stack of well-used books", "استعمال شدہ کتابیں")}"></picture>`}</section>
 <section class="story sidebar"><h2>${L("how")}</h2><div class="stack"><p class="word">${t("One student needs two books, a study session and part of an exam fee.", "ایک طالب علم کو دو کتابیں، پڑھائی میں رہنمائی اور فیس کے لیے کچھ مدد درکار ہے۔")}</p><small>${t("Fictional example", "فرضی مثال")} · ${L("Jauharabad")}</small><p>${t("Choose just the book or the lesson. A coordinator reviews the post, and the person receiving help confirms each part separately.", "صرف کتاب دیں یا ایک سبق پڑھائیں۔ منتظم پوسٹ کا جائزہ لیتا ہے۔ مدد لینے والا ہر حصے کی الگ تصدیق کرتا ہے۔")}</p><div>${link("how", t("See the steps", "طریقہ دیکھیں") + " " + ic("arrow"))}</div></div></section><section class="sidebar space"><h2>${t("A private circle", "نجی حلقہ")}</h2><p>${partner()}. ${t("Adults in Jauharabad and Khushab join by invitation. Arrange handovers through a staffed desk. Money is recorded as a promise only.", "جوہرآباد اور خوشاب کے بالغ افراد دعوت سے شامل ہوتے ہیں۔ سامان عملے کی موجودگی میں دیں۔ رقم صرف وعدے کے طور پر لکھی جاتی ہے۔")}</p></section>`;
}
function info(k) {
  const text = {
    how: [
      [
        "Post a need or offer and divide it into parts. A coordinator can ask questions before listing it.",
        "درخواست یا پیشکش کو حصوں میں تقسیم کریں۔ منتظم شائع کرنے سے پہلے وضاحت مانگ سکتا ہے۔",
      ],
      [
        "Reserve an available quantity. Agree on arrangements in Messages. A reservation expires after 72 hours unless delivery is reported or disputed.",
        "مطلوبہ تعداد منتخب کریں اور پیغامات میں تفصیل طے کریں۔ حوالگی یا اختلاف درج نہ ہونے پر وعدے کی مدت ۷۲ گھنٹے ہے۔",
      ],
      [
        "The giver marks delivery. The recipient confirms what arrived. Release unused units or ask staff to help with a dispute.",
        "دینے والا حوالگی درج کرے اور لینے والا وصولی کی تصدیق کرے۔ باقی حصہ آزاد کریں یا اختلاف میں منتظم سے مدد لیں۔",
      ],
    ],
    about: [
      [
        "Tavryc Apps builds Al Haq for adults who need or can offer practical help. A listing review does not certify need, identity or eligibility.",
        "ٹیورک ایپس کا الحق بالغ افراد کے لیے باہمی تعاون کا ذریعہ ہے۔ جائزہ کسی کی ضرورت، شناخت یا اہلیت کی ضمانت نہیں۔",
      ],
      [
        "Contact the coordinator who invited you through your existing trusted channel. Use Report on a listing or in a conversation for concerns.",
        "جس منتظم نے دعوت دی ہے اس سے پہلے سے موجود ذریعے پر رابطہ کریں۔ مسئلہ ہو تو پوسٹ یا گفتگو میں رپورٹ کریں۔",
      ],
    ],
    safety: [
      [
        "This service cannot handle emergencies. For immediate danger contact local emergency services directly. Do not wait for a reply here.",
        "یہ ہنگامی سروس نہیں۔ فوری خطرے میں مقامی ایمرجنسی سروس سے براہ راست رابطہ کریں، یہاں جواب کا انتظار نہ کریں۔",
      ],
      [
        "Adults only. No home visits, children’s details, medical advice or private routes. Use staffed handovers and independent transport checks.",
        "صرف بالغ افراد۔ گھر پر ملاقات، بچوں کی معلومات، طبی مشورے اور ذاتی راستے شیئر نہ کریں۔ عملے کی موجودگی میں سامان دیں اور سواری کی تصدیق کروائیں۔",
      ],
      [
        "No payments, refunds, Zakat assessment or receipts. Report suspicious contact, block further messages and alert your coordinator.",
        "یہاں ادائیگی، رقم واپسی، زکوٰۃ کی اہلیت کا فیصلہ یا رسید جاری نہیں ہوتی۔ مشتبہ رابطہ رپورٹ کریں، پیغامات روکیں اور منتظم کو بتائیں۔",
      ],
    ],
    privacy: [
      [
        "Invited members see listed stories. Conversations are for the two participants. Reports go separately to staff. This is not end-to-end encrypted.",
        "حلقے کے اراکین شائع شدہ تفصیل دیکھتے ہیں۔ گفتگو دو لوگوں تک محدود ہے۔ رپورٹ منتظم کو الگ جاتی ہے۔ پیغامات کی مکمل سِرے سے سِرے تک خفیہ کاری نہیں ہوتی۔",
      ],
      [
        "Only the fictional demo saves stories on this device. Live drafts are held in memory. Access ends on sign-out or reload. Bookmarks for readings and language stay on this browser.",
        "صرف ڈیمو کی کہانیاں اس آلے پر محفوظ ہوتی ہیں۔ اصل مسودے عارضی ہیں۔ صفحہ تازہ کرنے پر دوبارہ سائن ان کریں۔ مطالعے کی نشانیاں اور زبان براؤزر میں رہیں گی۔",
      ],
      [
        "Pilot records remain until an operator removes them. Request access, correction or closure through your coordinator. Use fictional data pending independent review.",
        "ریکارڈ منتظم کے حذف کرنے تک رہتا ہے۔ رسائی، درستگی یا بندش کے لیے منتظم سے رابطہ کریں۔ جائزہ مکمل ہونے تک فرضی مواد استعمال کریں۔",
      ],
    ],
  };
  return `<div class="rail stack"><h1>${L(k)}</h1>${text[k].map((x) => "<p>" + t(...x) + "</p>").join("")}<p>${partner()}</p><div>${link(data ? "explore" : "home", L("back"), "btn")}</div></div>`;
}
function tour() {
  return `<div class="notice spread"><span>${walk}/4 · ${[null, t("Open a post or create your own.", "پوسٹ کھولیں یا اپنی بنائیں۔"), t("Switch to Coordinator to review a submission.", "جائزے کے لیے منتظم بنیں۔"), t("Switch member, reserve a part and send a message.", "رکن بدلیں، حصہ لیں اور پیغام بھیجیں۔"), t("Arrange handover, mark delivery, then switch to the recipient to confirm.", "حوالگی درج کریں اور وصول کنندہ بن کر تصدیق کریں۔")][walk]}</span><div class="row">${B("nextTour", walk === 4 ? t("Finish", "ختم") : L("continue"))}${B("skip", t("Skip", "چھوڑیں"))}</div></div>`;
}

function rows(posts) {
  return (
    posts
      .map(
        (p) =>
          `<article class="entry"><div class="spread meta"><span>${t(p.kind === "ask" ? "Request" : "Offer", p.kind === "ask" ? "درخواست" : "پیشکش")} · ${L(p.town)}</span><span>${L(p.state)}${p.deadline ? " · " + e(p.deadline) : ""}</span></div><h3>${link("case/" + p.id, "<bdi>" + e(p.title) + "</bdi>")}</h3><p dir="auto">${e(p.body.slice(0, 154))}${p.body.length > 154 ? "…" : ""}</p><div class="spread"><small>${
            p.lines
              .filter((l) => l.left && open(p))
              .map(
                (l) =>
                  amount(l, l.left) +
                  (l.minutes ? " · " + l.minutes + t(" min", " منٹ") : ""),
              )
              .join(" / ") || L(p.state)
          }</small>${link("case/" + p.id, t("View details", "تفصیل") + ic("arrow"))}</div></article>`,
      )
      .join("") || empty()
  );
}
function explore(k) {
  const f = filters;
  return `<div class="sidebar"><aside class="stack"><h1>${L(k)}</h1><details class="stack" ${innerWidth > 800 ? "open" : ""}><summary>${t("Filter opportunities", "تلاش محدود کریں")}</summary><div id="filters" class="filters">${pick("town", towns, f.town, L("all"))}${pick("cat", categories, f.cat, L("all"))}${pick("minutes", [15, 30, 60, 120], f.minutes, L("all"))}${pick("state", ["still", "fulfilled", "closed"], f.state, L("approved"))}${B("clear")}</div></details>
 <div class="row">${link(k === "explore" ? "saved" : "explore")}${link("matches")}</div></aside><div class="stack"><label>${t("Search by task, item or town", "کام، سامان یا شہر تلاش کریں")}<input type="search" class="query" id="query" value="${e(f.q)}" placeholder="${t("Try books or Khushab", "کتابیں یا خوشاب")}"></label>
 <div class="tabs">${["all", "ask", "give"].map((x) => B("kind:" + x, L(x), (f.kind || "all") === x ? "active" : "")).join("")}</div>
 <div class="row compact">${B("fast:time", t("15 minutes", "۱۵ منٹ"), "")}${B("fast:ride", t("Give a ride", "سواری دیں"), "")}${B("fast:books", t("Spare books", "اضافی کتابیں"), "")}${B("clear")}</div><div id="list"></div></div></div>`;
}
function listing() {
  const k = route()[0],
    f = filters,
    pr = data.prefs;
  let found = data.posts.filter((p) => {
    if (!["approved", "fulfilled", "closed"].includes(p.state)) return false;
    if (k === "saved" && !data.saved.includes(p.id)) return false;
    if (
      k === "matches" &&
      (p.mine ||
        !open(p) ||
        (!pr.cat && !pr.town && !pr.minutes) ||
        (pr.town && p.town !== pr.town) ||
        !p.lines.some(
          (l) =>
            l.left &&
            (!pr.cat || pr.cat === l.cat) &&
            (!pr.minutes || (l.minutes && l.minutes <= pr.minutes)),
        ))
    )
      return false;
    if (!f.state && k === "explore" && !open(p)) return false;
    if (
      (f.kind && f.kind !== "all" && p.kind !== f.kind) ||
      (f.town && f.town !== p.town)
    )
      return false;
    if (f.state === "still" ? !open(p) : f.state && p.state !== f.state)
      return false;
    if (
      !p.lines.some(
        (l) =>
          (!f.cat || l.cat === f.cat) &&
          (!f.unit || f.unit === l.unit) &&
          (!f.minutes || (l.minutes && l.minutes <= +f.minutes)) &&
          (f.state !== "still" || l.left),
      )
    )
      return false;
    return [
      p.title,
      p.body,
      p.town,
      L(p.town),
      ...p.lines.flatMap((l) => [l.label, L(l.cat), L(l.unit)]),
    ]
      .join(" ")
      .toLowerCase()
      .includes((f.q || "").trim().toLowerCase());
  });
  $("#list").innerHTML =
    (k === "matches"
      ? `<p class="notice">${t("Based on your chosen area, category and minutes.", "آپ کے علاقے، قسم اور وقت کی ترجیح کے مطابق۔")} ${link("profile", L("volunteer"))}</p>`
      : "") +
    `<small role="status">${found.length} ${t("results", "نتائج")}</small>` +
    rows(found.slice(0, page * 8)) +
    (found.length > page * 8 ? B("more", t("Show more", "مزید دکھائیں")) : "");
}
const blank = () => ({
  cat: "education",
  unit: "books",
  qty: 1,
  label: "",
  minutes: 0,
});
function lineInput(l, i) {
  return `<section class="entry"><div class="spread"><b>${t("Part", "حصہ")} ${i + 1}</b>${draft.lines.length > 1 ? B("remove:" + i, t("Remove", "ہٹائیں")) : ""}</div>
 ${field("label" + i, t("Task or item", "کام یا چیز"), l.label, 55)}<div class="two">${pick("cat" + i, categories, l.cat, undefined, L("cat"))}${pick("unit" + i, l.cat === "money" ? ["PKR"] : units.filter((x) => x !== "PKR"), l.unit, undefined, t("Unit", "اکائی"))}${field("qty" + i, t("Quantity", "تعداد"), l.qty, 10, 'type="number" min="1" max="10000000"')}${pick("minutes" + i, [0, 15, 30, 60, 120], l.minutes, undefined, L("minutes"))}</div></section>`;
}
let suggested = null;
const draftKey = () => "ah.draft." + who;
function initDraft(kind) {
  draft = {
    kind,
    title: "",
    town: towns[0],
    body: "",
    deadline: "",
    lines: [blank()],
  };
  step = 1;
  suggested = null;
}
function storeDraft() {
  if (!live() && draft.kind)
    sessionStorage.setItem(draftKey(), JSON.stringify(draft));
}
function summary(p) {
  return `<p class="meta">${L(p.kind)} · ${L(p.town)} ${e(p.deadline)}</p><h2 dir="auto">${e(p.title)}</h2><p dir="auto">${e(p.body)}</p>${p.lines.map((l) => `<div class="row rule"><bdi>${e(l.label)}</bdi> · ${amount(l)} · ${L(l.cat)} ${l.minutes || ""}</div>`).join("")}`;
}
function form() {
  if (!step)
    return `<div class="rail stack"><h1>${t("What would you like to do?", "آپ کیا کرنا چاہتے ہیں؟")}</h1>${draft.kind || (!live() && sessionStorage.getItem(draftKey())) ? B("resume", t("Resume draft", "مسودہ کھولیں"), "primary") : ""}${B("begin:ask", t("Ask for help", "مدد مانگیں"), "")}${B("begin:give", L("offer"), "")}<small>${safe()}</small></div>`;
  const d = draft;
  let ai = live()
    ? `<details><summary>${t("Help me split this up with Groq", "گروک سے حصے تجویز کروائیں")}</summary><p>${t("Only your description, direction and language go to Groq. Remove names and personal details. You decide what to add.", "صرف تفصیل، درخواست کی نوعیت اور زبان گروک کو بھیجی جائیں گی۔ نام اور ذاتی تفصیل نکال دیں۔ فیصلہ آپ کریں گے۔")}</p>${B("assist", t("Review before sending", "بھیجنے سے پہلے دیکھیں"), "")}</details>`
    : "";
  return `<form id="compose" class="rail stack"><small>${L(d.kind)} · ${step + 1} / 4</small><h1>${[null, t("Describe the outcome", "اپنا مقصد بتائیں"), t("Divide it into parts", "چھوٹے حصے بنائیں"), t("Check your post", "پوسٹ دیکھ لیں")][step]}</h1>
 ${
   step === 1
     ? `<p class="notice">${safe()}</p>${field("title", t("Short title", "مختصر عنوان"), d.title)}${pick("town", towns, d.town)}${area("body", t("What needs to happen, and when?", "کیا کرنا ہے اور کب؟"), d.body, 650)}<label>${t("Deadline (optional)", "آخری تاریخ (اختیاری)")}<input name="deadline" type="date" min="${datePK(Date.now())}" value="${e(d.deadline)}"></label>${ai}
 ${suggested ? `<div class="stack notice">${suggested.questions.map((q) => '<p dir="auto">' + e(q) + "</p>").join("")}${suggested.lines.map((l, i) => B("suggest:" + i, "+ " + e(l.label) + " · " + amount(l), "")).join("")}</div>` : ""}`
     : step === 2
       ? `<p>${t("One person can take one unit. Example: two books, one trip. PKR amounts are promises only.", "ایک شخص ایک حصہ لے سکتا ہے۔ مثلاً دو کتابیں یا ایک سفر۔ رقم محض وعدہ ہے۔")}</p>${d.lines.map(lineInput).join("")}${d.lines.length < 6 ? B("add", t("Add another part", "مزید حصہ شامل کریں"), "") : ""}`
       : `${summary(d)}<label class="check"><input type="checkbox" required>${t("I am an adult and have permission to share this with my circle after review.", "میں بالغ ہوں اور جائزے کے بعد یہ معلومات حلقے میں شیئر کرنے کی اجازت رکھتا ہوں۔")}</label>`
 }
 <div class="spread">${B("previous", L("back"))}${sub(step === 3 ? t("Submit for review", "جائزے کے لیے بھیجیں") : L("continue"))}</div><small>${live() ? t("Your draft lasts until reload or sign-out.", "مسودہ صفحہ تازہ کرنے یا سائن آؤٹ تک محفوظ ہے۔") : t("Fictional draft saved in this tab.", "فرضی مسودہ اسی ٹیب میں محفوظ ہے۔")}</small></form>`;
}
function syncDraft() {
  if (!$("#compose")) return;
  let f = Object.fromEntries(new FormData($("#compose")));
  if (step === 1) Object.assign(draft, f);
  if (step === 2)
    draft.lines = draft.lines.map((x, i) => ({
      label: f["label" + i],
      cat: f["cat" + i],
      unit:
        f["cat" + i] === "money"
          ? "PKR"
          : f["unit" + i] === "PKR"
            ? "items"
            : f["unit" + i],
      qty: +f["qty" + i],
      minutes: +f["minutes" + i],
    }));
  storeDraft();
}
function detail(id) {
  const p = by(data.posts, id);
  if (!p) return empty();
  const nearby = related(data.posts, p),
    mine = data.holds.filter((r) => r.post === id);
  return `<div class="sidebar"><aside class="stack"><div>${link("explore", L("back"))}</div><small>${L(p.town)} · ${L(p.kind)} · ${L(p.state)}</small><h1 dir="auto">${e(p.title)}</h1><p dir="auto">${e(p.body)}</p>${p.deadline ? "<p>" + t("Until ", "آخری تاریخ ") + e(p.deadline) + "</p>" : ""}
 <small>${t("Review is for listing only. Money never moves through Al Haq.", "جائزہ صرف اشاعت کے لیے ہے۔ یہاں رقم منتقل نہیں ہوتی۔")}</small>
 ${p.reason ? '<p class="notice">' + e(p.reason) + "</p>" : ""}
 <div class="row">${open(p) ? B("save:" + id, data.saved.includes(id) ? t("Unsave", "محفوظ فہرست سے ہٹائیں") : L("save"), "") : ""}${!p.mine && open(p) ? B("report:" + id, L("report")) : ""}${p.mine && p.state === "clarify" ? B("revise:" + id, t("Update post", "ترمیم کریں"), "primary") : ""}</div></aside>
 <div class="stack"><h2>${p.kind === "ask" ? t("What’s needed", "کیا درکار ہے") : t("What’s offered", "کیا دستیاب ہے")}</h2>
 ${p.lines
   .map(
     (
       l,
     ) => `<section class="entry stack"><div class="spread"><h3 dir="auto">${e(l.label)}</h3><small>${amount(l)} ${l.minutes ? " · " + l.minutes + t(" min each", " منٹ فی اکائی") : ""}</small></div><div class="nums">${[
       ["left", t("Remaining", "باقی")],
       ["pledged", L("held")],
       ["delivered", t("Delivered", "پہنچا دیا")],
       ["confirmed", L("confirmed")],
     ]
       .map(
         ([k, v]) =>
           `<div><small>${v}</small><strong>${amount(l, l[k])}</strong></div>`,
       )
       .join("")}</div>
 ${open(p) && l.left && !p.mine && !mine.some((r) => r.line === l.id && active(r)) ? `<div>${B("reserve:" + l.id, p.kind === "ask" ? t("Pledge a part", "حصہ لیں") : t("Request a part", "حصہ مانگیں"), "primary")}</div>` : ""}</section>`,
   )
   .join("")}
 ${mine.map(threadLink).join("")}
 ${staff() || p.mine ? controls(p) : ""}
 ${nearby.length ? "<h3>" + t("Similar help · same category and unit", "متعلقہ مدد · یکساں قسم اور اکائی") + "</h3>" + rows(nearby.slice(0, 3)) : ""}</div></div>`;
}
function controls(p) {
  const done = ["closed", "fulfilled"].includes(p.state);
  return `<div class="row">${!done && staff() && !p.mine ? (["submitted", "hidden"].includes(p.state) ? B("approved:" + p.id, t("Approve", "منظور کریں"), "primary") : "") + (p.state === "submitted" ? B("clarify:" + p.id, t("Ask for clarification", "وضاحت مانگیں"), "") : "") + (p.state !== "hidden" ? B("hidden:" + p.id, t("Pause", "روکیں"), "") : "") : ""}${!done ? B("closed:" + p.id, t("Close post", "پوسٹ بند کریں"), "text bad") : ""}</div>
 ${
   staff()
     ? "<details><summary>" +
       t("Decision history", "فیصلوں کی تفصیل") +
       "</summary>" +
       data.events
         .filter((x) => x.post === p.id)
         .map(
           (x) =>
             "<p>" +
             e(date(x.time)) +
             " · " +
             L(x.op) +
             " " +
             e(x.reason) +
             "</p>",
         )
         .join("") +
       "</details>"
     : ""
 }`;
}
function threadLink(r) {
  const p = by(data.posts, r.post),
    l = by(p.lines, r.line);
  return `<div class="entry"><small>${L(r.state)} · ${date(r.updated || r.time)}</small>${link("thread/" + r.id, "<bdi>" + e(p.title) + "</bdi> · " + amount(l, r.qty))}<small>${e(l.label)} · ${r.receiving ? t("Receiving", "وصول کرنا") : t("Giving", "دینا")}</small></div>`;
}
function thread(id) {
  const r = by(data.holds, id);
  if (!r) return empty();
  const p = by(data.posts, r.post),
    l = by(p.lines, r.line),
    can = active(r) && open(p) && !r.blocked && r.state !== "disputed";
  return `<div class="rail stack"><div class="sticky stack compact">${link("case/" + p.id, e(p.title))}<h2>${e(l.label)} · ${amount(l, r.qty)}</h2><b>${L(r.state)}${["held", "arranged"].includes(r.state) ? " · " + t("Expires ", "مدت ") + date(r.until) : ""}</b></div>
 <p>${t("Only you and the other participant can open this thread. Agree on a staffed handover.", "یہ گفتگو آپ دونوں تک محدود ہے۔ عملے کی موجودگی میں حوالگی طے کریں۔")}</p>
 <div class="row">${can && r.state === "held" ? B("arranged:" + id, t("Mark arranged", "حوالگی طے ہوگئی"), "primary") : ""}
 ${can && !r.receiving && r.state === "arranged" ? B("delivered:" + id, t("Mark delivered", "پہنچا دیا"), "primary") : ""}
 ${can && r.receiving && r.state === "delivered" ? B("confirmed:" + id, t("Confirm receipt", "وصولی کی تصدیق"), "primary") : ""}
 ${r.state === "arranged" && r.receiving ? t("Waiting for the giver to mark delivery.", "دینے والے کی تصدیق باقی ہے۔") : ""}
 ${["held", "arranged"].includes(r.state) ? B("released:" + id, t("Release pledge", "وعدہ واپس لیں")) : ""}${B("refresh")}</div>
 ${r.remainder ? "<p>" + L("released") + " " + amount(l, r.remainder) + "</p>" : ""}
 ${r.messages.map((x) => `<div class="bubble"><small>${x.mine ? t("You", "آپ") : L("member")} · ${date(x.time)}</small><p dir="auto">${e(x.text)}</p></div>`).join("")}
 ${can ? `<form class="stack" id="send">${area("text", t("Message", "پیغام"))}<small>${safe()}</small>${sub(t("Send message", "پیغام بھیجیں"))}</form>` : ""}
 <div class="row">${B("flag:" + id, L("report"))}${!r.blocked ? B("block:" + id, L("block")) : ""}${active(r) && r.state !== "disputed" ? B("disputed:" + id, t("Raise dispute", "اختلاف درج کریں")) : ""}</div></div>`;
}

function activity(inbox) {
  let h = data.holds
    .filter((r) => !historyFilter || r.state === historyFilter)
    .sort((a, b) => Number(active(b)) - Number(active(a)) || b.time - a.time);
  return `<div class="sidebar"><aside class="stack"><h1>${L(inbox ? "inbox" : "activity")}</h1>${pick("history", ["held", "arranged", "delivered", "confirmed", "disputed", "expired", "released"], historyFilter, L("all"), L("state"))}<div class="row">${B("refresh")}${!inbox ? B("export", t("Export my log", "اپنا ریکارڈ محفوظ کریں")) : ""}</div></aside>
 <div class="stack">${
   inbox
     ? `<div class="spread"><h3>${L("notice")}</h3>${B("seen", t("Mark all read", "سب پڑھ لیے"))}</div>${
         data.notices
           .slice()
           .reverse()
           .slice(0, 30)
           .map((n) => {
             const dest = by(data.holds, n.hold)
               ? "thread/" + n.hold
               : by(data.posts, n.post)
                 ? "case/" + n.post
                 : "activity";
             return link(
               dest,
               (n.read ? "" : t("New · ", "نیا · ")) +
                 L(n.op) +
                 " · " +
                 e(date(n.time)),
             );
           })
           .join("") || empty()
       }`
     : `<h3>${t("My posts", "میری پوسٹس")}</h3>${rows(data.posts.filter((p) => p.mine).reverse())}`
 }
 <h3>${t("My commitments", "میرے وعدے")}</h3>${h.map(threadLink).join("") || empty()}</div></div>`;
}
function review() {
  if (!staff()) return empty();
  const pending = data.posts
    .filter((p) => ["submitted", "hidden", "clarify"].includes(p.state))
    .sort((a, b) => a.time - b.time);
  return `<div class="sidebar"><aside class="stack"><h1>${L("review")}</h1><p>${pending.length} ${t("waiting or paused", "زیر جائزہ یا روکی گئی")} · ${data.stats[0]} ${L("delivered")} · ${data.stats[1]} ${L("still")}</p>${B("refresh")}
 ${live() && data.accepting ? B("invite", t("Invite an adult", "دعوت دیں"), "primary") : ""}
 ${data.role === "admin" ? `<h3>${t("Circle access", "حلقے کی رسائی")}</h3>${B("policy", data.accepting ? t("Pause invitations", "دعوت بند کریں") : t("Enable invitations", "دعوت کھولیں"), "")}${data.members.map((m) => `<div class="entry"><bdi>${e(m.id)}</bdi>${L(m.role)}${m.role !== "admin" ? B("staff:" + m.id, m.role === "member" ? t("Make coordinator", "منتظم بنائیں") : t("Remove staff role", "منتظم ہٹائیں")) + B("suspend:" + m.id, m.suspended ? t("Restore", "بحال") : t("Suspend", "معطل")) : ""}</div>`).join("")}` : ""}</aside>
 <div class="stack"><h2>${t("Safety reports", "حفاظتی رپورٹس")}</h2>${data.reports.map((r) => `<div class="entry"><p>${e(r.reason)}</p>${link("case/" + r.post, t("Open case", "پوسٹ دیکھیں"))}${B("resolve:" + r.id, t("Resolve report", "رپورٹ حل کریں"), "")}</div>`).join("") + data.disputes.map((r) => `<div class="entry">${link("case/" + r.post, L("disputed"))}${B("mediate:" + r.id, t("Release disputed units", "متنازع حصہ واپس کریں"), "")}</div>`).join("") || empty()}
 <h2>${t("Oldest first", "پہلے پرانی پوسٹس")}</h2>${rows(pending)}${staffCatalog()}</div></div>`;
}
function profile() {
  const v = data.prefs;
  return `<div class="sidebar"><aside class="stack"><h1>${L("profile")}</h1><b>${L(data.role)}</b>${["saved", "matches", "readings", "safety", "privacy"].map((k) => link(k)).join("")}${live() ? B("exit", L("logout"), "") : B("switch", t("Switch demo member", "ڈیمو رکن بدلیں"), "") + B("tour", t("Restart guide", "رہنمائی دوبارہ دیکھیں")) + B("reset", L("reset"), "text bad")}</aside>
 <form id="prefs" class="stack"><h2>${L("volunteer")}</h2><p>${t("Only you see these preferences. They filter Matches without booking anything. Clear them to pause suggestions.", "یہ انتخاب صرف آپ دیکھتے ہیں۔ اس سے موزوں کام نظر آئیں گے۔ تجاویز روکنے کے لیے ترجیحات ہٹائیں۔")}</p>
 ${pick("town", towns, v.town, L("all"))}${pick("cat", categories, v.cat, L("all"))}${pick("minutes", [0, 15, 30, 60, 120], v.minutes)}${pick("slot", ["weekday", "weekend"], v.slot, t("No preference", "کوئی ترجیح نہیں"), t("Weekly availability note", "ہفتہ وار دستیابی کا نوٹ"))}
 <label class="check"><input type="checkbox" name="low" ${localStorage.low === "1" ? "checked" : ""}>${L("data")} · ${t("Hide cover photo", "تصویر چھپائیں")}</label>
 <div class="row">${sub(L("save"))}${B("pause", t("Pause matches", "تجاویز بند کریں"))}</div></form></div>`;
}
const staffCatalog = () =>
  `<details><summary>${t("Readings awaiting independent review", "زیر جائزہ اسلامی مواد")}</summary>${catalog
    .filter((r) => r.status === "pending")
    .map(
      (x) =>
        `<article class="entry"><b>${x.reference}</b><p class="arabic" lang="ar">${e(x.arabic)}</p><p>${e(x.meaning)}</p><p lang="ur" dir="rtl">${e(x.meaningUr)}</p></article>`,
    )
    .join("")}</details>`;
function readings() {
  return `<div class="sidebar"><aside class="stack"><h1>${L("readings")}</h1><p>${t("A guide to Quranic duas and Hadith. Open each source to read the text. Local meanings are awaiting review.", "قرآنی دعائیں اور احادیث۔ اصل عبارت کے لیے حوالہ کھولیں۔ مقامی مفہوم زیر جائزہ ہے۔")}</p><input id="librarySearch" type="search" aria-label="${L("explore")}" placeholder="${t("Search by topic", "موضوع تلاش کریں")}" value="${e(search)}"><div class="tabs">${["all", "dua", "hadith", "saved"].map((k, i) => B("lib:" + k, [L("all"), t("Duas", "دعائیں"), t("Hadith", "احادیث"), L("saved")][i], nowTab === k ? "active" : "")).join("")}</div></aside><div id="readList"></div></div>`;
}
function libraryResults() {
  $("#readList").innerHTML =
    catalog
      .filter(
        (x) =>
          (nowTab === "all" ||
            nowTab === x.kind ||
            (nowTab === "saved" && localStorage["read" + x.id])) &&
          [x.ur, x.en, x.reference]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
      .map(
        (x) =>
          `<article class="entry"><h3>${e(t(x.en, x.ur))}</h3>${x.status === "approved" && x.date && x.reviewer ? `<div lang="ar" class="arabic">${e(x.arabic)}</div><p>${e(t(x.meaning, x.meaningUr))}</p>` : ""}<div class="spread"><a href="${e(x.source)}" target="_blank" rel="noopener noreferrer" dir="ltr">${x.reference}</a>${B("mark:" + x.id, localStorage["read" + x.id] ? L("saved") : L("save"))}</div></article>`,
      )
      .join("") || empty();
}
function login(join) {
  return `<form id="auth" class="rail stack"><h1>${L(join ? "join" : "login")}</h1><p>${t("This circle is for invited adults. Sign in with a one-time email code. Reloading ends your session.", "یہ حلقہ مدعو بالغ افراد کے لیے ہے۔ ای میل کوڈ سے سائن ان کریں۔ صفحہ دوبارہ کھولنے پر سیشن ختم ہوگا۔")}</p>
 ${auth.email ? `<p>${t("Check your inbox for the code.", "ای میل میں کوڈ دیکھیں۔")}</p>${field("token", t("Email code", "ای میل کوڈ"), "", 12, 'inputmode="numeric" autocomplete="one-time-code"')}${B("again", t("Use another email", "دوسرا ای میل"))}` : field("email", t("Email", "ای میل"), "", 254, 'type="email" autocomplete="email"') + (join ? field("invite", t("Invitation code", "دعوت کا کوڈ"), "", 80, 'autocomplete="off"') : "")}
 ${sub(auth.email ? L("login") : t("Send code", "کوڈ بھیجیں"))}<div class="spread">${link(join ? "login" : "join")}${B("demo")}</div></form>`;
}
function render(scroll = true) {
  const [k = "home", id] = route(),
    dest = k || "home";
  document.documentElement.dir = ur ? "rtl" : "ltr";
  document.documentElement.lang = t("en", "ur");
  $("#skip").textContent = t("Skip to content", "مواد پر جائیں");
  const pages = {
    home,
    readings,
    how: () => info(dest),
    safety: () => info(dest),
    privacy: () => info(dest),
    about: () => info(dest),
    start: () =>
      `<div class="rail stack"><h1>${L(id === "ask" ? "help" : "offer")}</h1>${B("demo:" + id, L("demo"), "primary")}${link("join", L("join"), "btn")}${link("login")}</div>`,
    login: () => login(false),
    join: () => login(true),
  };
  const privatePages = {
    explore: () => explore(dest),
    saved: () => explore(dest),
    matches: () => explore(dest),
    profile,
    post: form,
    activity: () => activity(false),
    inbox: () => activity(true),
    review,
    case: () => detail(id),
    thread: () => thread(id),
  };
  let view =
    data && ["login", "join", "start"].includes(dest)
      ? profile()
      : Object.hasOwn(pages, dest)
        ? pages[dest]()
        : data && Object.hasOwn(privatePages, dest)
          ? privatePages[dest]()
          : home();
  root.innerHTML = frame(
    (!navigator.onLine
      ? '<p class="notice">' +
        t(
          "Offline. Shared changes need a connection.",
          "آف لائن۔ تبدیلی کے لیے انٹرنیٹ درکار ہے۔",
        ) +
        "</p>"
      : "") + view,
    dest,
  );
  if ($("#list")) listing();
  if ($("#readList")) libraryResults();
  if (scroll) {
    window.scrollTo(0, 0);
    $("main").focus({ preventScroll: true });
  }
}
async function remote(a) {
  const res = await fetch(
    (import.meta.env.VITE_API_BASE_URL || "") + "/api/board",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(a),
      signal: AbortSignal.timeout(20000),
    },
  );
  let x = await res.json().catch(() => ({ error: "setup" }));
  if (x.error || !res.ok) {
    if (res.status === 401 && live()) exit();
    throw Error(x.error || "retry");
  }
  return x;
}
let retryKey = null;
async function commit(a, dest) {
  const serialized = JSON.stringify(a);
  if (retryKey?.payload !== serialized)
    retryKey = { payload: serialized, key: crypto.randomUUID() };
  const request = { ...a, key: retryKey.key };
  const next = live()
    ? await remote(request)
    : demo(who, a.op === "read" ? null : request);
  retryKey = null;
  data = next;
  if (dest) go(dest);
  else render(false);
  if (a.op !== "read") tip(t("Updated", "تبدیلی محفوظ ہوگئی"));
}
function exit() {
  sessionStorage.removeItem("haqMode");
  mode = "";
  data = null;
  token = "";
  auth = {};
  filters = {};
  draft = {};
  retryKey = null;
  step = 0;
  walk = 0;
  suggested = null;
  go("home");
}
function guard(op, args, title, body, fn) {
  pop(title, body, async (v) => {
    if (fn) await fn(v);
    else await commit({ op, ...args, ...v });
  });
}
async function action(button) {
  const [op, id] = button.dataset.do.split(":");
  if (op === "lang" || op === "language") {
    ur = op === "lang" ? !ur : id === "ur";
    localStorage.language = ur ? "ur" : "en";
    if (dialog.open) dialog.close();
    return render(false);
  }
  if (op === "cancel") return dialog.close();
  if (op === "again") {
    auth = {};
    return render();
  }
  if (op === "demo") {
    if (live()) return go("explore");
    draft = {};
    step = 0;
    suggested = null;
    filters = {};
    mode = "demo";
    sessionStorage.haqMode = mode;
    token = "";
    auth = {};
    data = demo(who);
    walk = localStorage.toured ? 0 : 1;
    if (id) {
      initDraft(id);
      return go("post");
    }
    return go("explore");
  }
  if (op === "exit") return exit();
  if (op === "lib") {
    nowTab = id;
    return render(false);
  }
  if (op === "mark") {
    let k = "read" + id;
    if (localStorage[k]) localStorage.removeItem(k);
    else localStorage[k] = 1;
    return libraryResults();
  }
  if (!data) return;
  if (op === "switch")
    return pop(
      t("Choose demo role", "ڈیمو کردار چنیں"),
      ["a", "b", "staff"]
        .map((x) =>
          B(
            "as:" + x,
            x === "staff"
              ? L("coordinator")
              : L("member") + " " + x.toUpperCase(),
            x === who ? "primary" : "",
          ),
        )
        .join(""),
    );
  if (op === "as") {
    dialog.close();
    sessionStorage.haqWho = who = id;
    data = demo(who);
    draft = {};
    step = 0;
    filters = {};
    suggested = null;
    return go(staff() ? "review" : "explore");
  }
  if (op === "tour") {
    walk = 1;
    return go("explore");
  }
  if (op === "skip" || op === "nextTour") {
    walk = op === "skip" || walk === 4 ? 0 : walk + 1;
    if (!walk) localStorage.toured = 1;
    return render(false);
  }
  if (op === "reset")
    return pop(
      L("reset"),
      t(
        "Erase fictional posts and restore examples?",
        "فرضی پوسٹس حذف کر کے مثالیں واپس لائیں؟",
      ),
      () => {
        reset();
        for (let x of ["a", "b", "staff"])
          sessionStorage.removeItem("ah.draft." + x);
        exit();
      },
    );
  if (op === "kind") {
    filters.kind = id;
    page = 1;
    return render(false);
  }
  if (op === "fast" || op === "clear") {
    page = 1;
    filters =
      op === "clear"
        ? {}
        : {
            state: "still",
            kind: "ask",
            ...(id === "time"
              ? { minutes: 15 }
              : id === "ride"
                ? { cat: "ride" }
                : { unit: "books" }),
          };
    return render(false);
  }
  if (op === "more") {
    page++;
    return listing();
  }
  if (op === "refresh") {
    await commit({ op: "read" });
    tip(t("Updated", "تازہ ہوگیا"));
    return;
  }
  if (op === "begin") {
    initDraft(id);
    return render();
  }
  if (op === "resume") {
    if (!draft.kind) draft = JSON.parse(sessionStorage.getItem(draftKey()));
    step = 1;
    return render();
  }
  if (op === "previous") {
    step--;
    return render();
  }
  if (op === "add" || op === "remove") {
    syncDraft();
    if (op === "add") draft.lines.push(blank());
    else draft.lines.splice(+id, 1);
    storeDraft();
    render(false);
    return $("#compose")
      .querySelector("[name=label" + (draft.lines.length - 1) + "]")
      .focus();
  }
  if (op === "assist") {
    syncDraft();
    clean(draft.body, 650);
    return pop(
      t("Send this draft to Groq?", "یہ مسودہ گروک کو بھیجیں؟"),
      `<p dir="auto">${e(draft.body)}</p><small>${safe()}</small>`,
      async () => {
        suggested = await remote({
          op: "assist",
          body: draft.body,
          consent: true,
          ur,
          kind: draft.kind,
        });
        render(false);
      },
      t("Send to Groq", "گروک کو بھیجیں"),
    );
  }
  if (op === "suggest") {
    if (!draft.lines[0].label) draft.lines.shift();
    check(draft.lines.length < 6, "invalid");
    draft.lines.push(suggested.lines.splice(+id, 1)[0]);
    storeDraft();
    render(false);
    tip(
      t(
        "Added. Review on the next step.",
        "شامل ہوگیا۔ اگلے مرحلے میں دیکھیں۔",
      ),
    );
    return;
  }
  if (op === "revise") {
    const p = by(data.posts, id);
    draft = { ...structuredClone(p), post: id };
    step = 1;
    return go("post");
  }
  if (op === "reserve") {
    let l = data.posts.flatMap((p) => p.lines).find((l) => l.id === id);
    return guard(
      op,
      null,
      t("Reserve a part", "حصہ لیں"),
      `<p>${e(l.label)} · ${amount(l, l.left)}</p>${field("qty", t("How many?", "کتنی تعداد؟"), 1, 10, 'type="number" min="1" max="' + l.left + '"')}<small>${t("Expires in 72 hours. This records a promise only.", "مدت ۷۲ گھنٹے ہے۔ یہ صرف وعدہ ہے۔")}</small>`,
      async (v) => {
        await commit({ op, line: id, qty: +v.qty });
        go("thread/" + data.holds.find((r) => r.line === id && active(r)).id);
      },
    );
  }
  if (op === "confirmed") {
    const r = by(data.holds, id);
    return guard(
      op,
      null,
      t("Confirm only what arrived", "صرف وصول شدہ مقدار کی تصدیق کریں"),
      field(
        "qty",
        t("Received units", "وصول شدہ تعداد"),
        r.qty,
        10,
        'type="number" min="1" max="' + r.qty + '"',
      ) + t("Any remainder is released.", "باقی حصہ آزاد ہوجائے گا۔"),
      (v) => commit({ op, hold: id, qty: +v.qty }),
    );
  }
  if (
    [
      "approved",
      "hidden",
      "closed",
      "clarify",
      "report",
      "resolve",
      "staff",
      "suspend",
    ].includes(op)
  ) {
    return guard(
      op,
      {
        [["staff", "suspend"].includes(op)
          ? "target"
          : op === "resolve"
            ? "report"
            : "post"]: id,
      },
      button.textContent,
      (op === "closed"
        ? t(
            "All outstanding pledges will be released.",
            "تمام باقی وعدے ختم ہوجائیں گے۔",
          )
        : "") + reason(),
    );
  }
  if (
    [
      "arranged",
      "delivered",
      "released",
      "disputed",
      "flag",
      "block",
      "mediate",
    ].includes(op)
  ) {
    return guard(
      op === "flag" ? "report" : op,
      { hold: id },
      button.textContent,
      ["released", "disputed", "flag", "mediate"].includes(op)
        ? reason()
        : t(
            "Confirm this action with the other participant in mind.",
            "یہ عمل کرنے کی تصدیق کریں۔",
          ),
    );
  }
  if (op === "invite") {
    await commit({ op });
    return pop(
      t("Single-use invitation", "ایک بار کی دعوت"),
      `<p>${t("Valid for three days. Share privately with one adult.", "تین دن کے لیے۔ صرف ایک بالغ فرد کو نجی طور پر دیں۔")}</p><code>${e(data.invitation)}</code>`,
    );
  }
  if (op === "policy") return guard(op, {}, button.textContent, L("yes") + "?");
  if (op === "save") return commit({ op, post: id });
  if (op === "seen") return commit({ op });
  if (op === "pause")
    return commit({ op: "prefs", town: "", cat: "", minutes: 0, slot: "" });
  if (op === "export") {
    const rows = data.holds.map((r) => ({
      date: date(r.time),
      direction: r.receiving ? "received" : "given",
      units: r.qty,
      unit: by(by(data.posts, r.post).lines, r.line).unit,
      state: r.state,
    }));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
    );
    a.download = "Al-Haq-log.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
}

async function submit(f) {
  const v = Object.fromEntries(new FormData(f));
  if (f.id === "popup") {
    await dialogFn(v);
    dialog.close();
    return;
  }
  if (f.id === "auth") {
    if (!auth.email) {
      await remote({ op: "otp", ...v });
      auth = v;
      return render();
    }
    try {
      const result = await remote({
        op: "verify",
        email: auth.email,
        token: v.token,
      });
      token = result.access;
      data = await remote({
        op: auth.invite ? "join" : "read",
        invite: auth.invite,
      });
      mode = "live";
      sessionStorage.removeItem("haqMode");
      auth = {};
      step = 0;
      draft = {};
      filters = {};
      return go("explore");
    } catch (err) {
      token = "";
      throw err;
    }
  }
  if (f.id === "prefs") {
    localStorage.low = v.low ? "1" : "0";
    return commit(
      {
        op: "prefs",
        town: v.town,
        cat: v.cat,
        slot: v.slot,
        minutes: +v.minutes,
      },
      "matches",
    );
  }
  if (f.id === "send")
    return commit({ op: "message", hold: route()[1], text: v.text });
  if (f.id === "compose") {
    syncDraft();
    if (step === 1) {
      clean(draft.title, 90);
      clean(draft.body, 650);
    }
    if (step === 2) for (let l of draft.lines) clean(l.label, 55);
    if (step < 3) {
      step++;
      return render();
    }
    await commit(
      { ...draft, op: draft.post ? "revise" : "create", consent: true },
      "activity",
    );
    sessionStorage.removeItem(draftKey());
    draft = {};
    suggested = null;
    step = 0;
  }
}
async function run(fn, b) {
  if (busy) return;
  busy = true;
  if (b) b.disabled = true;
  const wait = setTimeout(() => tip(t("Working…", "انتظار کریں…")), 400);
  try {
    await fn();
  } catch (err) {
    warn(err);
  } finally {
    clearTimeout(wait);
    if (b) b.disabled = false;
    busy = false;
  }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-do]");
  if (b) return run(() => action(b), b);
  const a = ev.target.closest("a");
  if (
    a &&
    live() &&
    draft.title &&
    step &&
    route()[0] === "post" &&
    !confirm(
      t(
        "Leave this form? Your draft stays until reload or sign out.",
        "فارم چھوڑیں؟ مسودہ صفحہ تازہ کرنے یا سائن آؤٹ تک محفوظ ہے۔",
      ),
    )
  ) {
    ev.preventDefault();
    return;
  }
  if (a?.getAttribute("href") === "#content") {
    ev.preventDefault();
    $("main").focus();
  }
  if (a?.getAttribute("href") === "#post" && route()[0] !== "post") step = 0;
});
document.addEventListener("submit", (ev) => {
  ev.preventDefault();
  run(() => submit(ev.target), ev.submitter);
});
document.addEventListener("input", ({ target: x }) => {
  if (x.id === "query") {
    filters.q = x.value;
    page = 1;
    listing();
  }
  if (x.id === "librarySearch") {
    search = x.value;
    libraryResults();
  }
  if (x.closest("#compose")) {
    syncDraft();
    if (x.name === "body") {
      suggested = null;
      document
        .querySelectorAll('[data-do^="suggest:"]')
        .forEach((el) => el.remove());
    }
  }
});
document.addEventListener("change", ({ target: x }) => {
  if (x.closest("#filters")) {
    filters[x.name] = x.value;
    page = 1;
    listing();
  }
  if (x.name === "history") {
    historyFilter = x.value;
    render(false);
  }
  if (x.closest("#compose") && x.name.startsWith("cat")) {
    syncDraft();
    render(false);
    document.querySelector('[name="' + x.name + '"]').focus();
  }
});
window.addEventListener("beforeunload", (ev) => {
  if (live() && draft.title) {
    ev.preventDefault();
    ev.returnValue = "";
  }
});
window.addEventListener("hashchange", () => {
  dialog.close();
  auth = {};
  render();
});
window.addEventListener("offline", () =>
  tip(
    t(
      "Offline. Retry when connected.",
      "آف لائن۔ رابطہ بحال ہونے پر کوشش کریں۔",
    ),
  ),
);
window.addEventListener("online", () =>
  tip(
    t(
      "Connected. Refresh to check updates.",
      "انٹرنیٹ بحال ہے۔ صفحہ تازہ کریں۔",
    ),
  ),
);
if (mode === "demo") data = demo(who);
render();
if (!localStorage.language) {
  pop(
    "Al Haq · الحق",
    `<p>Choose your language<br><span lang="ur">اپنی زبان منتخب کریں</span></p><div class="row">${B("language:en", "English", "primary")}${B("language:ur", "اردو", "")}</div>`,
  );
}
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  location.hostname !== "appassets.androidplatform.net"
)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
