var PX_PER_PT = 1.6666666666666667,
  SIZES = {
    "16:9": {
      w: 1600,
      h: 900,
    },
    "4:3": {
      w: 1200,
      h: 900,
    },
  },
  FONTS = {
    nastaliq: {
      css: "'Noto Nastaliq Urdu','Amiri','Inter',serif",
      label: "نستعلیق",
      en: "Nastaliq",
      lh: 2.05,
    },
    gulzar: {
      css: "'Gulzar','Noto Nastaliq Urdu','Amiri','Inter',serif",
      label: "گلزار",
      en: "Gulzar",
      lh: 1.95,
    },
    naskh: {
      css: "'Noto Naskh Arabic','Amiri','Inter',serif",
      label: "نسخ",
      en: "Naskh",
      lh: 1.7,
    },
    amiri: {
      css: "'Amiri','Noto Naskh Arabic','Inter',serif",
      label: "امیری (عربی)",
      en: "Amiri",
      lh: 1.9,
    },
    scheherazade: {
      css: "'Scheherazade New','Amiri','Inter',serif",
      label: "شہرزاد (عربی)",
      en: "Scheherazade",
      lh: 1.95,
    },
    latin: {
      css: "'Inter','Noto Naskh Arabic',system-ui,sans-serif",
      label: "انگریزی",
      en: "Inter",
      lh: 1.35,
    },
  },
  FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 72, 88, 100, 120, 140, 160],
  LINE_SPACINGS = [1, 1.15, 1.3, 1.5, 2],
  THEMES = {
    qawex: {
      id: "qawex",
      name: "Qawex",
      nameUr: "قاوکس",
      colors: {
        bg: "#fffdf7",
        text: "#1f2d27",
        title: "#0f6b4f",
        accent: "#c9a227",
        muted: "#5f6f68",
        darkBg: "#0f6b4f",
        darkText: "#ffffff",
        darkAccent: "#e2c25a",
        darkMuted: "#cfe3da",
      },
      fonts: {
        title: "nastaliq",
        body: "nastaliq",
        arabic: "amiri",
        number: "latin",
      },
    },
  },
  ROLE_STYLES = {
    title: {
      font: "title",
      size: 40,
      color: "title",
      bold: false,
    },
    subtitle: {
      font: "body",
      size: 24,
      color: "muted",
    },
    body: {
      font: "body",
      size: 24,
      color: "text",
    },
    label: {
      font: "body",
      size: 24,
      color: "title",
      bold: true,
    },
    quote: {
      font: "body",
      size: 34,
      color: "text",
    },
    caption: {
      font: "body",
      size: 26,
      color: "text",
    },
    arabic: {
      font: "arabic",
      size: 40,
      color: "text",
    },
    translation: {
      font: "body",
      size: 24,
      color: "text",
    },
    reference: {
      font: "body",
      size: 18,
      color: "muted",
    },
    number: {
      font: "number",
      size: 140,
      color: "accent",
      bold: true,
    },
    event: {
      font: "body",
      size: 18,
      color: "text",
    },
    year: {
      font: "number",
      size: 24,
      color: "title",
      bold: true,
    },
    shape: {
      font: "body",
      size: 24,
      color: null,
    },
    table: {
      font: "body",
      size: 18,
      color: "text",
    },
  },
  DARK_LAYOUTS = new Set(["title", "section"]),
  LAYOUTS = [
    {
      id: "title",
      ur: "عنوان",
      en: "Title",
    },
    {
      id: "title-text",
      ur: "عنوان اور متن",
      en: "Title and text",
    },
    {
      id: "two-col",
      ur: "دو کالم",
      en: "Two columns",
    },
    {
      id: "picture-text",
      ur: "تصویر اور متن",
      en: "Picture and text",
    },
    {
      id: "comparison",
      ur: "موازنہ",
      en: "Comparison",
    },
    {
      id: "quote",
      ur: "اقتباس",
      en: "Quote",
    },
    {
      id: "quran",
      ur: "آیتِ قرآنی",
      en: "Quran verse",
    },
    {
      id: "big-number",
      ur: "بڑا عدد",
      en: "Big number",
    },
    {
      id: "timeline",
      ur: "ٹائم لائن",
      en: "Timeline",
    },
    {
      id: "section",
      ur: "حصے کی سرخی",
      en: "Section header",
    },
    {
      id: "blank",
      ur: "خالی",
      en: "Blank",
    },
  ],
  PLACEHOLDERS = {
    title: ["عنوان لکھیں", "Click to add title"],
    subtitle: ["ذیلی عنوان لکھیں", "Add a subtitle"],
    body: ["متن لکھیں", "Click to add text"],
    label: ["سرخی", "Heading"],
    quote: ["اقتباس لکھیں", "Type the quote"],
    attribution: ["کہنے والے کا نام", "Who said it"],
    arabic: ["آیت یہاں لکھیں یا چسپاں کریں", "Type or paste the verse"],
    translation: ["ترجمہ لکھیں", "Translation"],
    reference: ["حوالہ: سورت کا نام اور آیت نمبر", "Reference: surah and verse number"],
    number: ["عدد", "Number"],
    caption: ["یہ عدد کیا بتاتا ہے", "What the number means"],
    year: ["سال", "Year"],
    event: ["واقعہ", "Event"],
    text: ["یہاں لکھیں", "Type here"],
  };
function uid(e = "i") {
  let t = new Uint8Array(8);
  return (
    crypto.getRandomValues(t),
    e +
      "-" +
      Array.from(t, (n) => n.toString(36).padStart(2, "0"))
        .join("")
        .slice(0, 12)
  );
}
function deckTheme(e) {
  return e.theme || THEMES[e.themeId] || THEMES.qawex;
}
function deckSize(e) {
  return SIZES[e.size] || SIZES["16:9"];
}
function makeText(e, t, n, a, i, o = {}) {
  return {
    id: uid("t"),
    type: "text",
    role: e,
    x: Math.round(t),
    y: Math.round(n),
    w: Math.round(a),
    h: Math.round(i),
    rot: 0,
    locked: false,
    groupId: null,
    build: null,
    html: o.html || "",
    placeholder: o.placeholder || e,
    style: Object.assign(
      {
        font: null,
        size: null,
        color: null,
        align: "start",
        valign: "top",
        spacing: 1,
        bold: null,
      },
      o.style || {},
    ),
  };
}
function makeShape(e, t, n, a, i, o = {}) {
  return {
    id: uid("s"),
    type: "shape",
    role: null,
    shape: e,
    x: Math.round(t),
    y: Math.round(n),
    w: Math.round(a),
    h: Math.round(i),
    rot: 0,
    locked: false,
    groupId: null,
    build: null,
    fill: o.fill || "accent",
    stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0,
  };
}
function makePlaceholder(e, t, n, a, i) {
  return {
    id: uid("p"),
    type: "placeholder",
    role: null,
    kind: e,
    x: Math.round(t),
    y: Math.round(n),
    w: Math.round(a),
    h: Math.round(i),
    rot: 0,
    locked: false,
    groupId: null,
    build: null,
  };
}
var EMPTY_LIST = "<ul><li><br></li></ul>";
function layoutItems(e, t) {
  let { w: n, h: a } = SIZES[t] || SIZES["16:9"],
    i = (d) => d * n,
    o = (d) => d * a,
    s = (d, u, h, f, p, g) => makeText(d, i(u), o(h), i(f), o(p), g),
    c = () =>
      s("title", 0.06, 0.05, 0.88, 0.17, {
        style: {
          valign: "middle",
        },
      });
  switch (e) {
    case "title":
      return [
        s("title", 0.08, 0.27, 0.84, 0.25, {
          style: {
            align: "center",
            valign: "bottom",
            size: 54,
          },
        }),
        makeShape("rect", i(0.44), o(0.555), i(0.12), 8, {
          fill: "accent",
        }),
        s("subtitle", 0.14, 0.6, 0.72, 0.14, {
          style: {
            align: "center",
          },
        }),
      ];
    case "title-text":
      return [
        c(),
        s("body", 0.06, 0.25, 0.88, 0.68, {
          html: EMPTY_LIST,
        }),
      ];
    case "two-col":
      return [
        c(),
        s("body", 0.52, 0.25, 0.42, 0.68, {
          html: EMPTY_LIST,
        }),
        s("body", 0.06, 0.25, 0.42, 0.68, {
          html: EMPTY_LIST,
        }),
      ];
    case "picture-text":
      return [
        c(),
        s("body", 0.52, 0.25, 0.42, 0.68, {
          html: EMPTY_LIST,
        }),
        makePlaceholder("picture", i(0.06), o(0.25), i(0.42), o(0.68)),
      ];
    case "comparison":
      return [
        c(),
        s("label", 0.52, 0.23, 0.42, 0.1, {
          placeholder: "label",
        }),
        s("label", 0.06, 0.23, 0.42, 0.1, {
          placeholder: "label",
        }),
        s("body", 0.52, 0.34, 0.42, 0.6, {
          html: EMPTY_LIST,
        }),
        s("body", 0.06, 0.34, 0.42, 0.6, {
          html: EMPTY_LIST,
        }),
      ];
    case "quote":
      return [
        makeShape("rect", i(0.885), o(0.22), 10, o(0.42), {
          fill: "accent",
        }),
        s("quote", 0.1, 0.2, 0.76, 0.46, {
          style: {
            align: "center",
            valign: "middle",
          },
        }),
        s("subtitle", 0.1, 0.7, 0.76, 0.1, {
          placeholder: "attribution",
          style: {
            align: "center",
          },
        }),
      ];
    case "quran":
      return [
        s("arabic", 0.08, 0.1, 0.84, 0.36, {
          style: {
            align: "center",
            valign: "middle",
          },
        }),
        makeShape("rect", i(0.38), o(0.5), i(0.24), 4, {
          fill: "accent",
        }),
        s("translation", 0.1, 0.53, 0.8, 0.26, {
          style: {
            align: "center",
          },
        }),
        s("reference", 0.2, 0.8, 0.6, 0.1, {
          style: {
            align: "center",
          },
        }),
      ];
    case "big-number":
      return [
        s("number", 0.1, 0.12, 0.8, 0.44, {
          style: {
            align: "center",
            valign: "bottom",
          },
        }),
        makeShape("rect", i(0.44), o(0.585), i(0.12), 8, {
          fill: "accent",
        }),
        s("caption", 0.12, 0.62, 0.76, 0.18, {
          style: {
            align: "center",
          },
        }),
      ];
    case "timeline": {
      let d = [
          c(),
          makeShape("rect", i(0.07), o(0.5) - 3, i(0.86), 6, {
            fill: "accent",
          }),
        ],
        u = [0.8, 0.6, 0.4, 0.2];
      for (let h of u)
        (d.push(
          makeShape("ellipse", i(h) - 14, o(0.5) - 14, 28, 28, {
            fill: "title",
          }),
        ),
          d.push(
            s("year", h - 0.09, 0.36, 0.18, 0.11, {
              style: {
                align: "center",
                valign: "bottom",
              },
            }),
          ),
          d.push(
            s("event", h - 0.09, 0.56, 0.18, 0.3, {
              style: {
                align: "center",
              },
            }),
          ));
      return d;
    }
    case "section":
      return [
        s("title", 0.08, 0.3, 0.84, 0.24, {
          style: {
            align: "center",
            valign: "bottom",
            size: 50,
          },
        }),
        makeShape("rect", i(0.44), o(0.585), i(0.12), 8, {
          fill: "accent",
        }),
        s("subtitle", 0.14, 0.63, 0.72, 0.12, {
          style: {
            align: "center",
          },
        }),
      ];
    default:
      return [];
  }
}
function makeSlide(e, t, n = null) {
  return {
    id: uid("sl"),
    layout: e,
    sectionId: n,
    hidden: false,
    background: null,
    transition: null,
    notes: "",
    items: layoutItems(e, t),
  };
}
function makeDeck(e = "16:9") {
  let t = Date.now();
  return {
    id: uid("d"),
    kind: "deck",
    schema: 1,
    title: "نئی پیشکش",
    size: e,
    themeId: "qawex",
    theme: null,
    sections: [],
    slides: [makeSlide("title", e)],
    createdAt: t,
    updatedAt: t,
    deleted: null,
  };
}
var ID_PREFIX = { text: "t", shape: "s", placeholder: "p", image: "im", icon: "ic", line: "ln", table: "tb" };
function cloneItem(e) {
  let t = JSON.parse(JSON.stringify(e));
  return ((t.id = uid(ID_PREFIX[e.type] || "i")), t);
}
function cloneSlide(e) {
  let t = JSON.parse(JSON.stringify(e));
  return ((t.id = uid("sl")), (t.items = t.items.map(cloneItem)), t);
}
function applyLayout(e, t, n) {
  let a = layoutItems(t, n),
    i = e.items.filter((c) => c.type === "text" && htmlToText(c.html).trim()),
    o = new Set();
  for (let c of a) {
    if (c.type !== "text") continue;
    let d =
      i.find((u) => !o.has(u) && u.role === c.role) ||
      (c.role === "body" || c.role === "quote" || c.role === "caption" || c.role === "translation"
        ? i.find((u) => !o.has(u) && u.role !== "title" && u.role !== "subtitle")
        : null);
    d && (o.add(d), (c.html = d.html));
  }
  // Keep everything the user added: pictures, icons, lines, tables, their own shapes, and text not moved above.
  let s = e.items.filter(
    (c) =>
      (c.type === "text" && htmlToText(c.html).trim() && !o.has(c)) ||
      c.type === "image" ||
      c.type === "icon" ||
      c.type === "line" ||
      c.type === "table" ||
      (c.type === "shape" && c.user),
  );
  ((e.layout = t), (e.items = a.concat(s)));
}
function htmlToText(e) {
  return String(e || "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
var ALLOWED_TAGS = {
    P: "p",
    DIV: "p",
    BR: "br",
    B: "b",
    STRONG: "b",
    I: "i",
    EM: "i",
    U: "u",
    UL: "ul",
    OL: "ol",
    LI: "li",
    SPAN: "span",
    FONT: "span",
  },
  ALLOWED_STYLES = [
    "color",
    "background-color",
    "font-family",
    "font-size",
    "font-weight",
    "font-style",
    "text-decoration-line",
    "text-decoration",
  ];
function cleanHtml(e) {
  let t = document.createElement("template");
  t.innerHTML = String(e || "");
  let n = document.createElement("div"),
    a = (i, o) => {
      for (let s of Array.from(i.childNodes))
        if (s.nodeType === 3) o.appendChild(document.createTextNode(s.nodeValue));
        else if (s.nodeType === 1) {
          let c = ALLOWED_TAGS[s.tagName];
          if (!c) {
            a(s, o);
            continue;
          }
          if (
            c === "p" &&
            (o.tagName === "P" ||
              o.tagName === "LI" ||
              o.tagName === "SPAN" ||
              o.tagName === "B" ||
              o.tagName === "I" ||
              o.tagName === "U")
          ) {
            (o.lastChild && o.lastChild.nodeName !== "BR" && o.appendChild(document.createElement("br")),
              a(s, o));
            continue;
          }
          let d = document.createElement(c);
          if (c === "span") {
            let u = [];
            for (let h of ALLOWED_STYLES) {
              let f = s.style && s.style.getPropertyValue(h);
              f && u.push(`${h}:${f}`);
            }
            if (
              (s.tagName === "FONT" &&
                (s.getAttribute("color") && u.push(`color:${s.getAttribute("color")}`),
                s.getAttribute("face") && u.push(`font-family:${s.getAttribute("face")}`),
                s.dataset && s.dataset.pt && u.push(`font-size:${s.dataset.pt}`)),
              !u.length)
            ) {
              a(s, o);
              continue;
            }
            d.setAttribute("style", u.join(";").replace(/"/g, "'"));
          }
          if (
            ((c === "p" || c === "li") && d.setAttribute("dir", "auto"),
            a(s, d),
            c !== "br" && !d.childNodes.length && c !== "li" && c !== "p")
          )
            continue;
          o.appendChild(d);
        }
    };
  return (a(t.content, n), n.innerHTML);
}
function isEmptyHtml(e) {
  return !htmlToText(e).replace(/​/g, "").trim();
}

export {
  THEMES,
  makeShape,
  layoutItems,
  DARK_LAYOUTS,
  FONTS,
  FONT_SIZES,
  LAYOUTS,
  LINE_SPACINGS,
  PLACEHOLDERS,
  PX_PER_PT,
  ROLE_STYLES,
  SIZES,
  applyLayout,
  cleanHtml,
  cloneItem,
  cloneSlide,
  deckSize,
  deckTheme,
  htmlToText,
  isEmptyHtml,
  makeDeck,
  makeSlide,
  makeText,
  uid,
};
