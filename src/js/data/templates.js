// Stage (c): 54 ready decks in 9 groups. Text gives structure and guidance in Urdu.
// Real facts, dates, names and prices are left as [ ] for the user to fill in.
import { deckSize, makeDeck, makeSlide } from "../core/model.js";
import { makeIcon, makeTable, makeUserShape } from "../core/items.js";

export const TEMPLATE_GROUPS = [
  { id: "lesson", ur: "اسکول کے سبق", en: "School lessons", icon: "school" },
  { id: "exam", ur: "امتحان کی تیاری", en: "Exam revision", icon: "clipboard-check" },
  { id: "islamic", ur: "جمعہ بیان اور اسلامی", en: "Jumma bayan and Islamic", icon: "moon-star" },
  { id: "pitch", ur: "کاروباری پیشکش", en: "Business pitch", icon: "briefcase" },
  { id: "menu", ur: "قیمتیں اور مینو", en: "Price list and menu", icon: "tag" },
  { id: "events", ur: "شادی اور تقریبات", en: "Wedding and events", icon: "gift" },
  { id: "report", ur: "دفتری رپورٹ", en: "Office report", icon: "file-text" },
  { id: "science", ur: "سائنس اور ریاضی", en: "Science and maths", icon: "flask-conical" },
  { id: "history", ur: "تاریخ اور مطالعہ پاکستان", en: "History and Pakistan studies", icon: "landmark" },
];

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function html(v) {
  if (v == null) return null;
  if (Array.isArray(v)) return "<ul>" + v.map((x) => `<li>${esc(x)}</li>`).join("") + "</ul>";
  if (v.ol) return "<ol>" + v.ol.map((x) => `<li>${esc(x)}</li>`).join("") + "</ol>";
  return String(v)
    .split("\n")
    .map((line) => `<p>${esc(line)}</p>`)
    .join("");
}

// Extras for a slide: a table, icons, notes or shapes.
const X = (o) => ({ __x: true, ...o });

function buildSlide(deck, spec) {
  const [layout, ...rest] = spec;
  const extra = rest.length && rest[rest.length - 1] && rest[rest.length - 1].__x ? rest.pop() : {};
  const s = makeSlide(layout, deck.size);
  const texts = s.items.filter((i) => i.type === "text");
  rest.forEach((v, n) => {
    const h = html(v);
    if (h != null && texts[n]) texts[n].html = h;
  });
  const { w, h } = deckSize(deck);
  if (extra.table) {
    // The table takes the place of the main text box.
    const body = texts.find((t) => t.role === "body" && !t.html) || texts.find((t) => t.role === "body");
    const rows = extra.table;
    const x = body ? body.x : w * 0.06,
      y = body ? body.y : h * 0.25,
      tw = body && !extra.wide ? body.w : w * 0.88;
    const tb = makeTable(rows.length, rows[0].length, x, y, tw);
    rows.forEach((r, ri) => r.forEach((c, ci) => (tb.rows[ri].cells[ci].html = c ? `<p>${esc(c)}</p>` : "")));
    tb.h = Math.min(h * 0.66, rows.length * 82);
    if (extra.look) tb.look = extra.look;
    if (body) s.items.splice(s.items.indexOf(body), 1);
    s.items.push(tb);
  }
  (extra.icons || []).forEach((name, n) => {
    const size = extra.iconSize || 150;
    s.items.push(makeIcon(name, extra.iconAt === "right" ? w - 120 - size - n * (size + 30) : 110 + n * (size + 30), extra.iconTop || h * 0.12, size, size, { color: "accent" }));
  });
  (extra.shapes || []).forEach(([shape, x, y, sw, sh, text, fill]) => {
    const it = makeUserShape(shape, x * w, y * h, sw * w, sh * h, { fill: fill || "title" });
    if (text) it.html = `<p>${esc(text)}</p>`;
    s.items.push(it);
  });
  if (extra.notes) s.notes = extra.notes;
  return s;
}

function make(t, size = "16:9") {
  const d = makeDeck(size);
  d.title = t.title;
  d.themeId = t.theme;
  d.slides = t.slides.map((sp) => buildSlide(d, sp));
  return d;
}

// ---------------- shared shapes of decks ----------------
const blanks = (n, word = "") => Array.from({ length: n }, (_, i) => `${word}${word ? " " : ""}[ ]`.trim());

function lesson(id, subject, theme, ic, extra = []) {
  return {
    id,
    group: "lesson",
    ur: `${subject} کا سبق`,
    en: `${extra.en || "Lesson"}`,
    theme,
    title: `${subject}: [سبق کا نام]`,
    slides: [
      ["title", `${subject}: [سبق کا نام]`, "جماعت [ ] · تاریخ [ ]", X({ icons: [ic], iconSize: 130, iconTop: 70 })],
      ["title-text", "آج ہم کیا سیکھیں گے", ["[پہلا مقصد]", "[دوسرا مقصد]", "[تیسرا مقصد]"]],
      ...extra,
      ["picture-text", "سبق کا خلاصہ", ["[پہلی اہم بات]", "[دوسری اہم بات]", "[تیسری اہم بات]"]],
      ["two-col", "سوال و جواب", ["سوال 1: [ ]", "سوال 2: [ ]", "سوال 3: [ ]"], ["جواب 1: [ ]", "جواب 2: [ ]", "جواب 3: [ ]"]],
      ["title-text", "گھر کا کام", { ol: ["[پہلا کام]", "[دوسرا کام]"] }],
      ["section", "شکریہ", "کوئی سوال؟"],
    ],
  };
}

const T = [];

// ---------------- School lessons ----------------
T.push(
  Object.assign(lesson("urdu-lesson", "اردو", "notebook", "book", [["title-text", "نئے الفاظ", ["[لفظ]: [معنی]", "[لفظ]: [معنی]", "[لفظ]: [معنی]", "[لفظ]: [معنی]"]]]), { en: "Urdu lesson" }),
  Object.assign(
    lesson("english-lesson", "انگریزی", "sky", "language", [
      ["comparison", "New words · نئے الفاظ", "معنی", "English", ["[معنی]", "[معنی]", "[معنی]"], ["[word]", "[word]", "[word]"]],
      ["title-text", "Sentences · جملے", ["[English sentence]", "[اردو ترجمہ]"]],
    ]),
    { en: "English lesson" },
  ),
  Object.assign(
    lesson("maths-lesson", "ریاضی", "office", "math", [
      ["title-text", "قاعدہ", "[قاعدہ یا فارمولا یہاں لکھیں]"],
      ["two-col", "مثال", ["سوال: [ ]"], ["حل:", "[پہلا قدم]", "[دوسرا قدم]", "جواب: [ ]"]],
    ]),
    { en: "Maths lesson" },
  ),
  Object.assign(lesson("islamiat-lesson", "اسلامیات", "masjid", "book-2", [["quran", "[آیت یہاں لکھیں]", "[ترجمہ]", "[سورت کا نام: آیت نمبر]"]]), { en: "Islamiat lesson" }),
  Object.assign(lesson("social-lesson", "معاشرتی علوم", "desert", "world", [["picture-text", "نقشہ", ["[جگہ کا نام]", "[اہم بات]"]]]), { en: "Social studies lesson" }),
  {
    id: "story",
    group: "lesson",
    ur: "بچوں کی کہانی",
    en: "Story time",
    theme: "spring",
    title: "کہانی: [کہانی کا نام]",
    slides: [
      ["title", "[کہانی کا نام]", "کہانی کا وقت", X({ icons: ["book", "star"], iconSize: 110, iconTop: 80 })],
      ["picture-text", "کہانی کا آغاز", ["[کہانی کی پہلی بات]"]],
      ["picture-text", "پھر کیا ہوا؟", ["[کہانی کا درمیان]"]],
      ["picture-text", "انجام", ["[کہانی کا انجام]"]],
      ["title-text", "کہانی سے سبق", "[اس کہانی سے ہم نے کیا سیکھا]"],
      ["section", "شاباش!", "آپ نے پوری کہانی سنی"],
    ],
  },
);

// ---------------- Exam revision ----------------
const options = ["الف: [ ]", "ب: [ ]", "ج: [ ]", "د: [ ]"];
T.push(
  {
    id: "revision",
    group: "exam",
    ur: "امتحان کی دہرائی",
    en: "Exam revision",
    theme: "notebook",
    title: "دہرائی: [مضمون]",
    slides: [
      ["title", "دہرائی: [مضمون]", "امتحان کی تیاری"],
      ["title-text", "اہم موضوعات", ["[پہلا موضوع]", "[دوسرا موضوع]", "[تیسرا موضوع]", "[چوتھا موضوع]"]],
      ["two-col", "یاد رکھنے کی باتیں", ["[اہم بات]", "[اہم بات]"], ["[اہم بات]", "[اہم بات]"]],
      ["title-text", "مشق کے سوالات", { ol: ["[سوال]", "[سوال]", "[سوال]"] }],
      ["big-number", "[ ]", "امتحان میں باقی دن"],
      ["title-text", "امتحان والے دن", ["رول نمبر سلپ ساتھ رکھیں", "قلم اور پنسل ایک سے زیادہ رکھیں", "وقت سے پہلے پہنچیں", "پرچہ پورا پڑھ کر شروع کریں"]],
    ],
  },
  {
    id: "quiz",
    group: "exam",
    ur: "کوئز",
    en: "Quiz",
    theme: "bazaar",
    title: "کوئز: [موضوع]",
    slides: [
      ["title", "کوئز: [موضوع]", "سوچیں اور جواب دیں"],
      ["title-text", "سوال 1: [سوال لکھیں]", options],
      ["title-text", "سوال 2: [سوال لکھیں]", options],
      ["title-text", "سوال 3: [سوال لکھیں]", options],
      ["title-text", "سوال 4: [سوال لکھیں]", options],
      ["section", "جوابات", "اب دیکھتے ہیں کس کے جواب درست ہیں"],
      ["title-text", "درست جوابات", { ol: ["[ ]", "[ ]", "[ ]", "[ ]"] }],
    ],
  },
  {
    id: "definitions",
    group: "exam",
    ur: "اہم تعریفیں",
    en: "Key definitions",
    theme: "sky",
    title: "اہم تعریفیں: [مضمون]",
    slides: [
      ["title", "اہم تعریفیں", "[مضمون] · [باب]"],
      ["title-text", "تعریفیں", X({ table: [["اصطلاح", "تعریف"], ["[ ]", "[ ]"], ["[ ]", "[ ]"], ["[ ]", "[ ]"], ["[ ]", "[ ]"]] })],
      ["title-text", "مثالیں", ["[اصطلاح]: [مثال]", "[اصطلاح]: [مثال]"]],
    ],
  },
  {
    id: "formulas",
    group: "exam",
    ur: "فارمولا شیٹ",
    en: "Formula sheet",
    theme: "office",
    title: "فارمولے: [باب]",
    slides: [
      ["title", "فارمولا شیٹ", "[مضمون] · [باب]"],
      ["title-text", "فارمولے", X({ table: [["فارمولا", "مطلب", "اکائی"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["two-col", "کب کون سا فارمولا", ["[سوال کی قسم]"], ["[فارمولا]"]],
    ],
  },
  {
    id: "past-paper",
    group: "exam",
    ur: "پرانے پرچے کی مشق",
    en: "Past paper practice",
    theme: "royal",
    title: "پرچے کی مشق: [مضمون]",
    slides: [
      ["title", "پرچے کی مشق", "[مضمون] · [سال]"],
      ["section", "حصہ الف", "معروضی سوالات"],
      ["title-text", "معروضی سوالات", { ol: ["[ ]", "[ ]", "[ ]", "[ ]", "[ ]"] }],
      ["section", "حصہ ب", "مختصر سوالات"],
      ["title-text", "مختصر سوالات", { ol: ["[ ]", "[ ]", "[ ]"] }],
      ["section", "حصہ ج", "تفصیلی سوالات"],
      ["title-text", "تفصیلی سوال", "[ ]"],
    ],
  },
  {
    id: "study-plan",
    group: "exam",
    ur: "پڑھائی کا منصوبہ",
    en: "Study timetable",
    theme: "spring",
    title: "پڑھائی کا منصوبہ",
    slides: [
      ["title", "پڑھائی کا منصوبہ", "[نام] · [جماعت]"],
      ["title-text", "ہفتے کا ٹائم ٹیبل", X({ wide: true, table: [["دن", "صبح", "شام"], ["پیر", "[ ]", "[ ]"], ["منگل", "[ ]", "[ ]"], ["بدھ", "[ ]", "[ ]"], ["جمعرات", "[ ]", "[ ]"], ["جمعہ", "[ ]", "[ ]"], ["ہفتہ", "[ ]", "[ ]"]] })],
      ["title-text", "میرے ہدف", ["[ ]", "[ ]", "[ ]"]],
    ],
  },
);

// ---------------- Jumma bayan and Islamic ----------------
T.push(
  {
    id: "jumma",
    group: "islamic",
    ur: "جمعہ کا بیان",
    en: "Jumma bayan",
    theme: "masjid",
    title: "جمعہ بیان: [موضوع]",
    slides: [
      ["title", "[بیان کا موضوع]", "جمعہ بیان · [تاریخ]", X({ notes: "بیان کے اہم نکات یہاں لکھیں۔ یہ نوٹس صرف آپ کو نظر آئیں گے۔" })],
      ["title-text", "تمہید", "[بیان کی ابتدا]"],
      ["quran", "[آیت یہاں لکھیں یا چسپاں کریں]", "[ترجمہ]", "[سورت کا نام: آیت نمبر]"],
      ["quote", "[حدیث کا ترجمہ]", "[حوالہ: کتاب، حدیث نمبر]"],
      ["title-text", "اہم نکات", ["[پہلا نکتہ]", "[دوسرا نکتہ]", "[تیسرا نکتہ]"]],
      ["title-text", "عمل کی باتیں", ["[آج سے ہم کیا کریں گے]", "[ ]"]],
      ["section", "دعا", "[دعا کے الفاظ]"],
    ],
  },
  {
    id: "dars-quran",
    group: "islamic",
    ur: "درسِ قرآن",
    en: "Quran lesson",
    theme: "night",
    title: "درسِ قرآن: [سورت]",
    slides: [
      ["title", "درسِ قرآن", "[سورت کا نام] · [آیات]"],
      ["quran", "[پہلی آیت]", "[ترجمہ]", "[حوالہ]"],
      ["quran", "[دوسری آیت]", "[ترجمہ]", "[حوالہ]"],
      ["title-text", "تفسیر کے اہم نکات", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "ہمارے لیے سبق", ["[ ]", "[ ]"]],
      ["section", "دعا", "[دعا]"],
    ],
  },
  {
    id: "dars-hadith",
    group: "islamic",
    ur: "درسِ حدیث",
    en: "Hadith lesson",
    theme: "masjid",
    title: "درسِ حدیث: [موضوع]",
    slides: [
      ["title", "درسِ حدیث", "[موضوع]"],
      ["quote", "[حدیث کا متن یا ترجمہ]", "[حوالہ: کتاب، حدیث نمبر]"],
      ["title-text", "وضاحت", "[ ]"],
      ["title-text", "عملی سبق", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "ramadan",
    group: "islamic",
    ur: "رمضان کی تیاری",
    en: "Ramadan",
    theme: "night",
    title: "رمضان المبارک",
    slides: [
      ["title", "رمضان المبارک", "[سال] · [شہر]"],
      ["big-number", "[ ]", "رمضان شروع ہونے میں دن"],
      ["title-text", "سحری و افطار کے اوقات", X({ table: [["تاریخ", "سحری", "افطار"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["title-text", "روزانہ کا معمول", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "میرے ہدف", ["قرآن: [ ] پارے", "صدقہ: [ ]", "[ ]"]],
    ],
  },
  {
    id: "seerat",
    group: "islamic",
    ur: "سیرت النبی ﷺ",
    en: "Seerat",
    theme: "royal",
    title: "سیرت النبی ﷺ: [موضوع]",
    slides: [
      ["title", "سیرت النبی ﷺ", "[موضوع]"],
      ["title-text", "تعارف", "[ ]"],
      ["timeline", "اہم واقعات", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]"],
      ["title-text", "ہمارے لیے سبق", ["[ ]", "[ ]", "[ ]"]],
      ["section", "درود شریف", ""],
    ],
  },
  {
    id: "masjid-notices",
    group: "islamic",
    ur: "مسجد کے اعلانات",
    en: "Masjid notices",
    theme: "masjid",
    title: "[مسجد کا نام]: اعلانات",
    slides: [
      ["title", "[مسجد کا نام]", "اعلانات اور اوقاتِ نماز"],
      ["title-text", "اوقاتِ نماز", X({ table: [["نماز", "اذان", "جماعت"], ["فجر", "[ ]", "[ ]"], ["ظہر", "[ ]", "[ ]"], ["عصر", "[ ]", "[ ]"], ["مغرب", "[ ]", "[ ]"], ["عشاء", "[ ]", "[ ]"], ["جمعہ", "[ ]", "[ ]"]] })],
      ["title-text", "اعلانات", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "رابطہ", "فون: [ ]"],
    ],
  },
);

// ---------------- Business pitch ----------------
const contact = ["section", "رابطہ کریں", "[فون] · [ای میل] · [ویب سائٹ]"];
T.push(
  {
    id: "pitch",
    group: "pitch",
    ur: "کاروباری پیشکش",
    en: "Business pitch",
    theme: "office",
    title: "[کمپنی کا نام]",
    slides: [
      ["title", "[کمپنی کا نام]", "[ایک جملے میں: ہم کیا کرتے ہیں]"],
      ["title-text", "مسئلہ", ["[لوگوں کو کیا مشکل ہے]", "[ ]"]],
      ["title-text", "ہمارا حل", ["[ ]", "[ ]"]],
      ["big-number", "[ ]", "ممکنہ گاہک"],
      ["comparison", "کاروبار کا طریقہ", "آمدنی", "خرچ", ["[ ]", "[ ]"], ["[ ]", "[ ]"]],
      ["timeline", "منصوبہ", "[وقت]", "[کام]", "[وقت]", "[کام]", "[وقت]", "[کام]", "[وقت]", "[کام]"],
      ["title-text", "ٹیم", ["[نام]: [کام]", "[نام]: [کام]"]],
      contact,
    ],
  },
  {
    id: "new-shop",
    group: "pitch",
    ur: "نئی دکان کا تعارف",
    en: "New shop",
    theme: "bazaar",
    title: "[دکان کا نام]",
    slides: [
      ["title", "[دکان کا نام]", "اب آپ کے علاقے میں", X({ icons: ["building-store"], iconSize: 130, iconTop: 70 })],
      ["picture-text", "ہمارے پاس کیا ہے", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "کیوں ہم سے خریدیں", ["[ ]", "[ ]"]],
      ["title-text", "پتہ اور اوقات", ["پتہ: [ ]", "اوقات: [ ]", "فون: [ ]"]],
    ],
  },
  {
    id: "launch",
    group: "pitch",
    ur: "نئی پروڈکٹ",
    en: "Product launch",
    theme: "royal",
    title: "[پروڈکٹ کا نام]",
    slides: [
      ["title", "[پروڈکٹ کا نام]", "نئی پیشکش"],
      ["picture-text", "یہ کیا ہے", ["[ ]"]],
      ["title-text", "خوبیاں", ["[ ]", "[ ]", "[ ]"]],
      ["big-number", "[ ] روپے", "قیمت"],
      ["title-text", "کہاں سے ملے گی", ["[ ]"]],
      contact,
    ],
  },
  {
    id: "investor",
    group: "pitch",
    ur: "سرمایہ کاری کی درخواست",
    en: "Investor ask",
    theme: "sky",
    title: "[کمپنی]: سرمایہ کاری",
    slides: [
      ["title", "[کمپنی کا نام]", "سرمایہ کاری کی درخواست"],
      ["title-text", "اب تک کا کام", ["[ ]", "[ ]"]],
      ["big-number", "[ ]", "اب تک کے گاہک"],
      ["title-text", "ہمیں کیا چاہیے", ["رقم: [ ]", "کس کام کے لیے: [ ]"]],
      ["title-text", "آپ کو کیا ملے گا", ["[ ]"]],
      contact,
    ],
  },
  {
    id: "freelancer",
    group: "pitch",
    ur: "فری لانسر کا تعارف",
    en: "Freelancer profile",
    theme: "spring",
    title: "[نام]: خدمات",
    slides: [
      ["title", "[آپ کا نام]", "[آپ کا کام]"],
      ["title-text", "میری خدمات", ["[ ]", "[ ]", "[ ]"]],
      ["picture-text", "میرا کام", ["[پچھلا کام]"]],
      ["title-text", "قیمتیں", X({ table: [["خدمت", "وقت", "قیمت"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      contact,
    ],
  },
  {
    id: "company",
    group: "pitch",
    ur: "کمپنی کا تعارف",
    en: "Company profile",
    theme: "qawex",
    title: "[کمپنی کا نام]",
    slides: [
      ["title", "[کمپنی کا نام]", "کمپنی کا تعارف"],
      ["title-text", "ہم کون ہیں", "[ ]"],
      ["two-col", "ہماری خدمات", ["[ ]", "[ ]"], ["[ ]", "[ ]"]],
      ["title-text", "ہمارے گاہک", ["[ ]", "[ ]"]],
      contact,
    ],
  },
);

// ---------------- Price list and menu ----------------
const priceRows = (n, unit = true) => Array.from({ length: n }, () => (unit ? ["[ ]", "[ ]", "[ ]"] : ["[ ]", "[ ]"]));
T.push(
  {
    id: "price-list",
    group: "menu",
    ur: "قیمتوں کی فہرست",
    en: "Price list",
    theme: "bazaar",
    title: "[دکان]: قیمتیں",
    slides: [
      ["title", "[دکان کا نام]", "قیمتوں کی فہرست · [تاریخ]"],
      ["title-text", "قیمتیں", X({ wide: true, table: [["چیز", "مقدار", "قیمت (روپے)"], ...priceRows(6)] })],
      ["blank", X({ shapes: [["seal", 0.36, 0.18, 0.28, 0.5, "رعایت [ ]%", "accent"]] })],
    ],
  },
  {
    id: "restaurant",
    group: "menu",
    ur: "ریستوران کا مینو",
    en: "Restaurant menu",
    theme: "desert",
    title: "[ریستوران]: مینو",
    slides: [
      ["title", "[ریستوران کا نام]", "مینو"],
      ["title-text", "ناشتہ", X({ wide: true, table: [["کھانا", "قیمت (روپے)"], ...priceRows(4, false)] })],
      ["title-text", "دوپہر اور رات کا کھانا", X({ wide: true, table: [["کھانا", "قیمت (روپے)"], ...priceRows(5, false)] })],
      ["title-text", "مشروبات", X({ wide: true, table: [["مشروب", "قیمت (روپے)"], ...priceRows(4, false)] })],
      ["title-text", "آرڈر کریں", ["فون: [ ]", "پتہ: [ ]"]],
    ],
  },
  {
    id: "bakery",
    group: "menu",
    ur: "بیکری کا مینو",
    en: "Bakery menu",
    theme: "rose",
    title: "[بیکری]: مینو",
    slides: [
      ["title", "[بیکری کا نام]", "تازہ بیکری", X({ icons: ["cake"], iconSize: 120, iconTop: 80 })],
      ["title-text", "کیک", X({ wide: true, table: [["کیک", "وزن", "قیمت (روپے)"], ...priceRows(4)] })],
      ["title-text", "بسکٹ اور دیگر", X({ wide: true, table: [["چیز", "مقدار", "قیمت (روپے)"], ...priceRows(4)] })],
      ["title-text", "آرڈر", "خاص آرڈر کے لیے: [فون]"],
    ],
  },
  {
    id: "daily-rates",
    group: "menu",
    ur: "سبزی اور پھل کے ریٹ",
    en: "Daily rates",
    theme: "spring",
    title: "آج کے ریٹ",
    slides: [
      ["title", "آج کے ریٹ", "[تاریخ] · [دکان]"],
      ["title-text", "سبزیاں", X({ wide: true, table: [["سبزی", "فی کلو (روپے)"], ...priceRows(6, false)] })],
      ["title-text", "پھل", X({ wide: true, table: [["پھل", "فی کلو یا درجن (روپے)"], ...priceRows(6, false)] })],
    ],
  },
  {
    id: "clothes",
    group: "menu",
    ur: "کپڑوں کی دکان",
    en: "Clothing shop",
    theme: "royal",
    title: "[دکان]: کپڑے",
    slides: [
      ["title", "[دکان کا نام]", "نئی کلیکشن"],
      ["picture-text", "[سوٹ کا نام]", ["کپڑا: [ ]", "رنگ: [ ]", "قیمت: [ ] روپے"]],
      ["picture-text", "[سوٹ کا نام]", ["کپڑا: [ ]", "رنگ: [ ]", "قیمت: [ ] روپے"]],
      ["title-text", "قیمتیں", X({ wide: true, table: [["چیز", "سائز", "قیمت (روپے)"], ...priceRows(5)] })],
    ],
  },
  {
    id: "repair",
    group: "menu",
    ur: "مرمت کے ریٹ",
    en: "Repair rates",
    theme: "office",
    title: "[دکان]: مرمت",
    slides: [
      ["title", "[دکان کا نام]", "موبائل اور مرمت", X({ icons: ["device-mobile"], iconSize: 120, iconTop: 80 })],
      ["title-text", "مرمت کے ریٹ", X({ wide: true, table: [["کام", "وقت", "قیمت (روپے)"], ...priceRows(6)] })],
      ["title-text", "شرائط", ["[ ]", "[ ]"]],
    ],
  },
);

// ---------------- Wedding and events ----------------
T.push(
  {
    id: "wedding",
    group: "events",
    ur: "شادی کی دعوت",
    en: "Wedding",
    theme: "rose",
    title: "شادی: [نام] اور [نام]",
    slides: [
      ["title", "[دلہا] اور [دلہن]", "شادی کی تقریب"],
      ["title-text", "تقریبات", X({ wide: true, table: [["تقریب", "تاریخ", "وقت", "جگہ"], ["مہندی", "[ ]", "[ ]", "[ ]"], ["بارات", "[ ]", "[ ]", "[ ]"], ["ولیمہ", "[ ]", "[ ]", "[ ]"]] })],
      ["picture-text", "جگہ", ["[ہال کا نام]", "[پتہ]"]],
      ["section", "آپ کی آمد ہماری خوشی", "[گھر والوں کے نام]"],
    ],
  },
  {
    id: "birthday",
    group: "events",
    ur: "سالگرہ",
    en: "Birthday",
    theme: "spring",
    title: "سالگرہ مبارک",
    slides: [
      ["title", "سالگرہ مبارک", "[نام]", X({ icons: ["cake", "balloon"], iconSize: 110, iconTop: 70 })],
      ["picture-text", "یادیں", ["[ ]"]],
      ["title-text", "دعائیں", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "aqiqa",
    group: "events",
    ur: "عقیقہ اور خوشی کی تقریب",
    en: "Family celebration",
    theme: "masjid",
    title: "خوشی کی تقریب",
    slides: [
      ["title", "[تقریب کا نام]", "[نام] · [تاریخ]"],
      ["title-text", "پروگرام", X({ table: [["وقت", "پروگرام"], ["[ ]", "[ ]"], ["[ ]", "[ ]"], ["[ ]", "[ ]"]] })],
      ["section", "تشریف لائیں", "[پتہ]"],
    ],
  },
  {
    id: "annual-day",
    group: "events",
    ur: "اسکول کا سالانہ جلسہ",
    en: "School annual day",
    theme: "sky",
    title: "سالانہ جلسہ",
    slides: [
      ["title", "[اسکول کا نام]", "سالانہ تقسیمِ انعامات"],
      ["title-text", "پروگرام", X({ table: [["وقت", "پروگرام"], ["[ ]", "تلاوت"], ["[ ]", "[ ]"], ["[ ]", "[ ]"], ["[ ]", "انعامات"]] })],
      ["title-text", "انعام یافتہ طلبہ", X({ table: [["نام", "جماعت", "انعام"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["section", "شکریہ", "والدین اور اساتذہ کا"],
    ],
  },
  {
    id: "independence",
    group: "events",
    ur: "یومِ آزادی کی تقریب",
    en: "Independence Day",
    theme: "qawex",
    title: "یومِ آزادی",
    slides: [
      ["title", "یومِ آزادی مبارک", "[ادارے کا نام]"],
      ["big-number", "14 اگست", "یومِ آزادی"],
      ["title-text", "پروگرام", ["[ ]", "[ ]", "[ ]"]],
      ["picture-text", "تقریب کی جھلکیاں", ["[ ]"]],
    ],
  },
  {
    id: "iftar",
    group: "events",
    ur: "افطار کی دعوت",
    en: "Iftar invitation",
    theme: "night",
    title: "دعوتِ افطار",
    slides: [
      ["title", "دعوتِ افطار", "[میزبان کا نام]"],
      ["title-text", "تفصیل", ["تاریخ: [ ]", "وقت: [ ]", "جگہ: [ ]"]],
      ["section", "آپ کا انتظار رہے گا", ""],
    ],
  },
);

// ---------------- Office report ----------------
T.push(
  {
    id: "monthly",
    group: "report",
    ur: "ماہانہ رپورٹ",
    en: "Monthly report",
    theme: "office",
    title: "ماہانہ رپورٹ: [مہینہ]",
    slides: [
      ["title", "ماہانہ رپورٹ", "[مہینہ] · [شعبہ]"],
      ["title-text", "خلاصہ", ["[ ]", "[ ]", "[ ]"]],
      ["big-number", "[ ]%", "ہدف پورا ہوا"],
      ["title-text", "اعداد و شمار", X({ table: [["مد", "ہدف", "حاصل"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["comparison", "کیا ہوا", "کامیابیاں", "مشکلات", ["[ ]", "[ ]"], ["[ ]", "[ ]"]],
      ["title-text", "اگلے مہینے", { ol: ["[ ]", "[ ]", "[ ]"] }],
    ],
  },
  {
    id: "project-status",
    group: "report",
    ur: "پراجیکٹ کی صورتحال",
    en: "Project status",
    theme: "sky",
    title: "پراجیکٹ: [نام]",
    slides: [
      ["title", "[پراجیکٹ کا نام]", "صورتحال · [تاریخ]"],
      ["title-text", "کام کی صورتحال", X({ table: [["کام", "ذمہ دار", "حالت"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["timeline", "اگلے مرحلے", "[تاریخ]", "[کام]", "[تاریخ]", "[کام]", "[تاریخ]", "[کام]", "[تاریخ]", "[کام]"],
      ["title-text", "خطرے اور حل", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "agenda",
    group: "report",
    ur: "میٹنگ کا ایجنڈا",
    en: "Meeting agenda",
    theme: "plain",
    title: "میٹنگ: [موضوع]",
    slides: [
      ["title", "میٹنگ: [موضوع]", "[تاریخ] · [وقت]"],
      ["title-text", "ایجنڈا", { ol: ["[ ]", "[ ]", "[ ]", "[ ]"] }],
      ["title-text", "فیصلے", ["[ ]", "[ ]"]],
      ["title-text", "کس نے کیا کرنا ہے", X({ table: [["کام", "ذمہ دار", "آخری تاریخ"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
    ],
  },
  {
    id: "annual",
    group: "report",
    ur: "سالانہ کارکردگی",
    en: "Annual review",
    theme: "royal",
    title: "سالانہ کارکردگی: [سال]",
    slides: [
      ["title", "سالانہ کارکردگی", "[سال] · [ادارہ]"],
      ["big-number", "[ ]", "اس سال کا سب سے بڑا نتیجہ"],
      ["title-text", "اہم کام", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "اعداد و شمار", X({ table: [["مد", "پچھلا سال", "یہ سال"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["title-text", "اگلے سال کے ہدف", { ol: ["[ ]", "[ ]", "[ ]"] }],
    ],
  },
  {
    id: "training",
    group: "report",
    ur: "تربیتی ورکشاپ",
    en: "Training workshop",
    theme: "spring",
    title: "ورکشاپ: [موضوع]",
    slides: [
      ["title", "ورکشاپ: [موضوع]", "[تربیت دینے والے کا نام]"],
      ["title-text", "آج کا پروگرام", X({ table: [["وقت", "موضوع"], ["[ ]", "[ ]"], ["[ ]", "[ ]"], ["[ ]", "وقفہ"], ["[ ]", "[ ]"]] })],
      ["section", "حصہ 1", "[موضوع]"],
      ["title-text", "[موضوع]", ["[ ]", "[ ]"]],
      ["title-text", "مشق", { ol: ["[ ]", "[ ]"] }],
      ["section", "سوالات؟", ""],
    ],
  },
  {
    id: "onboarding",
    group: "report",
    ur: "نئے ملازم کا تعارف",
    en: "Staff welcome",
    theme: "qawex",
    title: "خوش آمدید",
    slides: [
      ["title", "خوش آمدید", "[ادارے کا نام]"],
      ["title-text", "ہمارا ادارہ", "[ ]"],
      ["title-text", "پہلا ہفتہ", X({ table: [["دن", "کام"], ["پیر", "[ ]"], ["منگل", "[ ]"], ["بدھ", "[ ]"]] })],
      ["title-text", "قواعد", ["اوقات: [ ]", "[ ]"]],
      ["title-text", "رابطے", ["[نام]: [کام] · [فون]", "[نام]: [کام] · [فون]"]],
    ],
  },
);

// ---------------- Science and maths ----------------
T.push(
  {
    id: "experiment",
    group: "science",
    ur: "سائنس کا تجربہ",
    en: "Science experiment",
    theme: "sky",
    title: "تجربہ: [نام]",
    slides: [
      ["title", "تجربہ: [نام]", "جماعت [ ]", X({ icons: ["flask"], iconSize: 120, iconTop: 80 })],
      ["title-text", "مقصد", "[یہ تجربہ کیوں کر رہے ہیں]"],
      ["title-text", "سامان", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "طریقہ", { ol: ["[ ]", "[ ]", "[ ]"] }],
      ["picture-text", "مشاہدہ", ["[ہم نے کیا دیکھا]"]],
      ["title-text", "نتیجہ", "[ ]"],
      ["title-text", "احتیاط", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "maths-practice",
    group: "science",
    ur: "ریاضی: مثالیں اور مشق",
    en: "Maths practice",
    theme: "notebook",
    title: "ریاضی: [باب]",
    slides: [
      ["title", "ریاضی", "[باب] · [مشق]"],
      ["title-text", "قاعدہ", "[ ]"],
      ["two-col", "مثال 1", ["سوال: [ ]"], ["حل: [ ]"]],
      ["two-col", "مثال 2", ["سوال: [ ]"], ["حل: [ ]"]],
      ["title-text", "خود حل کریں", { ol: ["[ ]", "[ ]", "[ ]", "[ ]"] }],
    ],
  },
  {
    id: "body",
    group: "science",
    ur: "انسانی جسم",
    en: "Human body",
    theme: "rose",
    title: "انسانی جسم: [نظام]",
    slides: [
      ["title", "انسانی جسم", "[نظام کا نام]", X({ icons: ["heartbeat"], iconSize: 120, iconTop: 80 })],
      ["picture-text", "[حصے کا نام]", ["کام: [ ]"]],
      ["picture-text", "[حصے کا نام]", ["کام: [ ]"]],
      ["title-text", "صحت کے لیے", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "space",
    group: "science",
    ur: "فلکیات",
    en: "Space",
    theme: "night",
    title: "فلکیات: [موضوع]",
    slides: [
      ["title", "فلکیات", "[موضوع]", X({ icons: ["planet", "moon-stars"], iconSize: 110, iconTop: 70 })],
      ["picture-text", "[سیارہ یا ستارہ]", ["[ ]", "[ ]"]],
      ["title-text", "معلومات", X({ table: [["نام", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"], ["[ ]", "[ ]", "[ ]"]] })],
      ["title-text", "دلچسپ باتیں", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "computer",
    group: "science",
    ur: "کمپیوٹر کی بنیادی باتیں",
    en: "Computer basics",
    theme: "office",
    title: "کمپیوٹر: [موضوع]",
    slides: [
      ["title", "کمپیوٹر کی بنیادی باتیں", "[سبق]", X({ icons: ["device-desktop"], iconSize: 120, iconTop: 80 })],
      ["comparison", "حصے", "اندر کے حصے", "باہر کے حصے", ["[ ]", "[ ]"], ["[ ]", "[ ]"]],
      ["title-text", "قدم بہ قدم", { ol: ["[ ]", "[ ]", "[ ]"] }],
      ["title-text", "محفوظ رہیں", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "geometry",
    group: "science",
    ur: "جیومیٹری کی اشکال",
    en: "Geometry shapes",
    theme: "spring",
    title: "اشکال",
    slides: [
      ["title", "جیومیٹری", "اشکال پہچانیں"],
      [
        "title-text",
        "اشکال",
        "",
        X({
          shapes: [
            ["triangle", 0.68, 0.3, 0.2, 0.36, "مثلث"],
            ["ellipse", 0.4, 0.3, 0.2, 0.36, "دائرہ", "accent"],
            ["rect", 0.1, 0.34, 0.24, 0.28, "مستطیل"],
          ],
        }),
      ],
      ["title-text", "کون سی شکل کہاں نظر آتی ہے", ["[شکل]: [مثال]", "[شکل]: [مثال]"]],
      ["title-text", "مشق", { ol: ["[ ]", "[ ]"] }],
    ],
  },
);

// ---------------- History and Pakistan studies ----------------
T.push(
  {
    id: "pak-studies",
    group: "history",
    ur: "مطالعہ پاکستان کا سبق",
    en: "Pakistan studies lesson",
    theme: "qawex",
    title: "مطالعہ پاکستان: [سبق]",
    slides: [
      ["title", "مطالعہ پاکستان", "[سبق کا نام]"],
      ["title-text", "تعارف", "[ ]"],
      ["timeline", "اہم سال", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]"],
      ["picture-text", "اہم شخصیت", ["[نام]", "[کام]"]],
      ["title-text", "اہم نکات", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "سوالات", { ol: ["[ ]", "[ ]"] }],
    ],
  },
  {
    id: "biography",
    group: "history",
    ur: "اہم شخصیت",
    en: "Biography",
    theme: "royal",
    title: "[نام]",
    slides: [
      ["title", "[شخصیت کا نام]", "زندگی اور کارنامے"],
      ["comparison", "ابتدائی زندگی", "پیدائش", "تعلیم", ["[تاریخ اور جگہ]"], ["[ ]"]],
      ["timeline", "زندگی کے اہم سال", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]"],
      ["quote", "[ان کا کوئی قول]", "[نام]"],
      ["title-text", "ہم کیا سیکھتے ہیں", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "event",
    group: "history",
    ur: "تاریخی واقعہ",
    en: "Historical event",
    theme: "desert",
    title: "[واقعہ]",
    slides: [
      ["title", "[واقعے کا نام]", "[سال]"],
      ["title-text", "وجوہات", ["[ ]", "[ ]"]],
      ["title-text", "کیا ہوا", { ol: ["[ ]", "[ ]", "[ ]"] }],
      ["title-text", "نتائج", ["[ ]", "[ ]"]],
    ],
  },
  {
    id: "provinces",
    group: "history",
    ur: "پاکستان کے صوبے",
    en: "Provinces of Pakistan",
    theme: "spring",
    title: "پاکستان کے صوبے",
    slides: [
      ["title", "پاکستان کے صوبے", "مطالعہ پاکستان"],
      ["title-text", "صوبے اور علاقے", X({ wide: true, table: [["صوبہ یا علاقہ", "دارالحکومت", "مشہور چیز"], ["پنجاب", "[ ]", "[ ]"], ["سندھ", "[ ]", "[ ]"], ["خیبر پختونخوا", "[ ]", "[ ]"], ["بلوچستان", "[ ]", "[ ]"], ["گلگت بلتستان", "[ ]", "[ ]"], ["آزاد کشمیر", "[ ]", "[ ]"]] })],
      ["picture-text", "نقشہ", ["[ ]"]],
    ],
  },
  {
    id: "movement",
    group: "history",
    ur: "تحریکِ پاکستان",
    en: "Pakistan Movement",
    theme: "masjid",
    title: "تحریکِ پاکستان",
    slides: [
      ["title", "تحریکِ پاکستان", "[جماعت] · [سبق]"],
      ["timeline", "اہم مراحل", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]", "[سال]", "[واقعہ]"],
      ["title-text", "اہم رہنما", ["[نام]: [کردار]", "[نام]: [کردار]", "[نام]: [کردار]"]],
      ["title-text", "سوالات", { ol: ["[ ]", "[ ]"] }],
    ],
  },
  {
    id: "our-city",
    group: "history",
    ur: "ہمارا شہر",
    en: "Our city",
    theme: "sky",
    title: "ہمارا شہر: [نام]",
    slides: [
      ["title", "[شہر کا نام]", "ہمارا شہر"],
      ["title-text", "تعارف", "[ ]"],
      ["picture-text", "مشہور جگہیں", ["[ ]", "[ ]", "[ ]"]],
      ["title-text", "معلومات", X({ table: [["بات", "تفصیل"], ["صوبہ", "[ ]"], ["آبادی", "[ ]"], ["مشہور چیز", "[ ]"]] })],
    ],
  },
);

export const TEMPLATES = T;

export function templateDeck(id, size = "16:9") {
  const t = T.find((x) => x.id === id);
  return t ? make(t, size) : null;
}

// Only the first slide, for the gallery pictures.
export function templateCover(id, size = "16:9") {
  const t = T.find((x) => x.id === id);
  if (!t) return null;
  const d = makeDeck(size);
  d.themeId = t.theme;
  d.slides = [buildSlide(d, t.slides[0])];
  return d;
}
