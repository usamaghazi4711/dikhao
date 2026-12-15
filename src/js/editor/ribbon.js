import { FONTS, FONT_SIZES, LINE_SPACINGS, deckTheme } from "../core/model.js";
import { askText, closeMenu, el, icon, label, showMenu, showPopover } from "../ui/dom.js";
import {
  addSection,
  addSlide,
  addTextBox,
  app,
  currentSlide,
  deleteSlide,
  duplicateSlide,
  emit,
  redo,
  setDeckSize,
  setLayout,
  toggleHidden,
  undo,
} from "../core/state.js";
import {
  editingEl,
  formatState,
  restoreFocus,
  setAlign,
  setColor,
  setFont,
  setHighlight,
  setSize,
  setSpacing,
  setValign,
  stepSize,
  toggleList,
  toggleStyle,
} from "./format.js";
import { SYMBOLS, englishDate, hijriDate, urduDate } from "../urdu/dates.js";
import { insertUrdu, setTypingMode, typing } from "../urdu/typing.js";
import { layoutPicker } from "./layout-picker.js";
import { editItem } from "./editor.js";
import { openFind } from "./find.js";
import { openHelp } from "./help.js";
import { isListening, toggleVoice } from "./voice.js";
import { iconPicker, insertPicturePicked, shapesGallery, tableGrid } from "./insert.js";
import { KIND_LABELS, formatKind, formatTab, refreshFormatTab } from "./format-tab.js";
import { designTab, refreshDesignTab } from "./design.js";
import { showTab, refreshShowTab, drawBadges } from "./show-tab.js";

var ribbonRoot = null,
  tabsEl = null,
  activeTab = "home",
  refs = {};
function noFocus(e) {
  return (e.addEventListener("pointerdown", (t) => t.preventDefault()), e);
}
function bigBtn(e, t, n, a, i = {}) {
  let o = noFocus(
    el(
      "button",
      {
        class: "rb-big",
        type: "button",
        title: `${t} · ${n}${i.kbd ? " (" + i.kbd + ")" : ""}`,
        "aria-label": `${t} ${n}`,
      },
      icon(e, 22),
      label(t, n),
    ),
  );
  return (o.addEventListener("click", (s) => a(s, o)), i.ref && (refs[i.ref] = o), o);
}
function smallBtn(e, t, n, a, i = {}) {
  let o = noFocus(
    el(
      "button",
      {
        class: "rb-sm",
        type: "button",
        title: `${t} · ${n}${i.kbd ? " (" + i.kbd + ")" : ""}`,
        "aria-label": `${t} ${n}`,
      },
      icon(e, 17),
      i.text
        ? el(
            "span",
            {
              class: "rb-sm-text",
            },
            i.text,
          )
        : null,
    ),
  );
  return (o.addEventListener("click", (s) => a(s, o)), i.ref && (refs[i.ref] = o), o);
}
// A labelled button for one row: icon, Urdu word, English word. Used in the Format tab.
function medBtn(iconName, ur, en, fn, opts = {}) {
  const b = noFocus(
    el(
      "button",
      {
        class: "rb-med",
        type: "button",
        title: `${ur} · ${en}${opts.kbd ? " (" + opts.kbd + ")" : ""}`,
        "aria-label": `${ur} ${en}`,
      },
      icon(iconName, 16),
      el("span", { class: "rb-med-ur" }, ur),
      el("span", { class: "rb-med-en", lang: "en", dir: "ltr" }, en),
    ),
  );
  b.addEventListener("click", (e) => fn(e, b));
  if (opts.ref) refs[opts.ref] = b;
  return b;
}
function group(e, t, ...n) {
  return el(
    "div",
    {
      class: "rb-group",
    },
    el(
      "div",
      {
        class: "rb-group-body",
      },
      ...n,
    ),
    el(
      "div",
      {
        class: "rb-group-label",
      },
      label(e, t),
    ),
  );
}
function col(...e) {
  return el(
    "div",
    {
      class: "rb-col",
    },
    ...e,
  );
}
function row(...e) {
  return el(
    "div",
    {
      class: "rb-row",
    },
    ...e,
  );
}
var TEXT_COLORS = [
    "#1f2d27",
    "#0f6b4f",
    "#c9a227",
    "#b42318",
    "#1d4ed8",
    "#7c3aed",
    "#c2410c",
    "#0e7490",
    "#475569",
    "#ffffff",
    "#000000",
    "#e2c25a",
  ],
  HIGHLIGHT_COLORS = ["#fff3a3", "#c8f2d6", "#cde7ff", "#ffd6e0", "#ffe2c2", "#e9d8ff"];
function colorPicker(e, t, n, a) {
  let i = el("div", {
    class: "swatches",
  });
  if (a) {
    let s = noFocus(
      el(
        "button",
        {
          class: "swatch none",
          type: "button",
          title: "کوئی نہیں · None",
        },
        icon("ban", 16),
      ),
    );
    (s.addEventListener("click", () => {
      (closeMenu(), n(null));
    }),
      i.appendChild(s));
  }
  for (let s of t) {
    let c = noFocus(
      el("button", {
        class: "swatch",
        type: "button",
        title: s,
        style: {
          background: s,
        },
      }),
    );
    (c.addEventListener("click", () => {
      (closeMenu(), n(s));
    }),
      i.appendChild(c));
  }
  let o = el("input", {
    type: "color",
    class: "color-input",
    value: "#0f6b4f",
    title: "اپنا رنگ · Custom colour",
  });
  return (
    o.addEventListener("change", () => {
      (closeMenu(), n(o.value));
    }),
    showPopover(
      e,
      el(
        "div",
        {},
        i,
        el(
          "label",
          {
            class: "custom-color",
          },
          label("اپنا رنگ", "Custom"),
          o,
        ),
      ),
    )
  );
}
function newSlideWithLayout(e) {
  layoutPicker(e, (t) => addSlide(t));
}
function symbolsPicker(e) {
  let t = el("div", {
    class: "symbols",
  });
  for (let [n, a] of SYMBOLS) {
    let i = noFocus(
      el(
        "button",
        {
          class: "sym",
          type: "button",
          title: a,
        },
        el(
          "span",
          {
            class: "sym-ch" + (n === "﷽" ? " wide" : ""),
          },
          n,
        ),
        el(
          "span",
          {
            class: "sym-name",
          },
          a,
        ),
      ),
    );
    (i.addEventListener("click", () => {
      (closeMenu(), insertTextOrBox(n));
    }),
      t.appendChild(i));
  }
  showPopover(
    e,
    el(
      "div",
      {},
      el(
        "div",
        {
          class: "pop-title",
        },
        label("علامات", "Symbols"),
      ),
      t,
    ),
    "wide",
  );
}
function insertTextOrBox(e) {
  if (app.editing && editingEl()) {
    (restoreFocus(), insertUrdu(e));
    return;
  }
  let t = addTextBox(`<p>${e.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`);
  requestAnimationFrame(() => editItem(t.id));
}
function datePicker(e) {
  let t = e.getBoundingClientRect(),
    n = hijriDate();
  showMenu(
    t.right,
    t.bottom + 4,
    [
      {
        ur: urduDate(),
        en: "Urdu date",
        icon: "calendar",
        action: () => insertTextOrBox(urduDate()),
      },
      {
        ur: englishDate(),
        en: "English date",
        icon: "calendar",
        action: () => insertTextOrBox(englishDate()),
      },
      n
        ? {
            ur: n,
            en: "Hijri date (may differ by 1 day from moon sighting)",
            icon: "moon",
            action: () => insertTextOrBox(n),
          }
        : null,
    ],
    {
      alignRight: true,
    },
  );
}
function spacingMenu(e) {
  let t = e.getBoundingClientRect(),
    n = formatState().spacing;
  showMenu(
    t.right,
    t.bottom + 4,
    LINE_SPACINGS.map((a) => ({
      ur: a === 1 ? "عام (محفوظ)" : String(a),
      en: a === 1 ? "Normal, safe for Nastaliq" : `${a} times`,
      checked: n === a,
      icon: n === a ? "check" : null,
      action: () => setSpacing(a),
    })).concat([
      "-",
      {
        ur: "اوپر",
        en: "Text at top",
        icon: "align-vertical-justify-start",
        action: () => setValign("top"),
      },
      {
        ur: "درمیان",
        en: "Text in middle",
        icon: "align-vertical-justify-center",
        action: () => setValign("middle"),
      },
      {
        ur: "نیچے",
        en: "Text at bottom",
        icon: "align-vertical-justify-end",
        action: () => setValign("bottom"),
      },
    ]),
    {
      alignRight: true,
    },
  );
}
function typingSwitch() {
  let e = [
      ["roman", "رومن اردو", "Roman Urdu"],
      ["phonetic", "اردو کی بورڈ", "Phonetic"],
      ["off", "عام", "Off"],
    ],
    t = el("div", {
      class: "seg",
      role: "radiogroup",
      "aria-label": "ٹائپنگ · Typing",
    });
  for (let [n, a, i] of e) {
    let o = noFocus(
      el(
        "button",
        {
          class: "seg-btn",
          type: "button",
          role: "radio",
          dataset: {
            mode: n,
          },
          title:
            n === "roman"
              ? "salam لکھیں اور سلام پائیں · Type salam, get سلام"
              : n === "phonetic"
                ? "ہر حرف کی کلید · One key for each letter"
                : "کمپیوٹر کا اپنا کی بورڈ · Your computer keyboard",
        },
        label(a, i),
      ),
    );
    (o.addEventListener("click", () => {
      (setTypingMode(n), restoreFocus());
    }),
      t.appendChild(o));
  }
  return ((refs.typingSeg = t), t);
}
function fontSelect() {
  let e = el("select", {
    class: "rb-select font-select",
    title: "خط · Font",
    "aria-label": "خط Font",
  });
  for (let [t, n] of Object.entries(FONTS))
    e.appendChild(
      el(
        "option",
        {
          value: t,
          style: {
            fontFamily: n.css,
          },
        },
        `${n.label} · ${n.en}`,
      ),
    );
  return (e.addEventListener("change", () => setFont(e.value)), (refs.font = e), e);
}
function sizeSelect() {
  let e = el("select", {
    class: "rb-select size-select",
    title: "سائز · Size",
    "aria-label": "سائز Size",
    dir: "ltr",
  });
  for (let t of FONT_SIZES)
    e.appendChild(
      el(
        "option",
        {
          value: String(t),
        },
        String(t),
      ),
    );
  return (e.addEventListener("change", () => setSize(parseInt(e.value, 10))), (refs.size = e), e);
}
function homeTab() {
  return [
    group(
      "سلائیڈ",
      "Slides",
      bigBtn("square-plus", "نئی سلائیڈ", "New slide", () => addSlide(), {
        kbd: "Ctrl+M",
      }),
      col(
        smallBtn("chevron-down", "ترتیب کے ساتھ نئی سلائیڈ", "New slide with layout", (e, t) =>
          newSlideWithLayout(t),
        ),
        smallBtn("layout-template", "ترتیب", "Layout", (e, t) =>
          layoutPicker(t, (n) => setLayout(n), currentSlide().layout),
        ),
      ),
    ),
    group(
      "واپس",
      "Undo",
      col(
        smallBtn("undo-2", "واپس", "Undo", () => undo(), {
          kbd: "Ctrl+Z",
          ref: "undo",
        }),
        smallBtn("redo-2", "دوبارہ", "Redo", () => redo(), {
          kbd: "Ctrl+Y",
          ref: "redo",
        }),
      ),
    ),
    group(
      "خط",
      "Font",
      col(
        row(
          fontSelect(),
          sizeSelect(),
          smallBtn("a-arrow-up", "بڑا کریں", "Bigger text", () => stepSize(1)),
          smallBtn("a-arrow-down", "چھوٹا کریں", "Smaller text", () => stepSize(-1)),
        ),
        row(
          smallBtn("bold", "موٹا", "Bold", () => toggleStyle("bold"), {
            kbd: "Ctrl+B",
            ref: "bold",
          }),
          smallBtn("italic", "ترچھا", "Italic", () => toggleStyle("italic"), {
            kbd: "Ctrl+I",
            ref: "italic",
          }),
          smallBtn("underline", "خط کشیدہ", "Underline", () => toggleStyle("underline"), {
            kbd: "Ctrl+U",
            ref: "underline",
          }),
          smallBtn(
            "baseline",
            "رنگ",
            "Text colour",
            (e, t) => colorPicker(t, [deckTheme(app.deck).colors.title, ...TEXT_COLORS], setColor),
            {
              ref: "color",
            },
          ),
          smallBtn("highlighter", "نمایاں", "Highlight", (e, t) =>
            colorPicker(t, HIGHLIGHT_COLORS, setHighlight, true),
          ),
        ),
      ),
    ),
    group(
      "پیراگراف",
      "Paragraph",
      col(
        row(
          smallBtn("align-right", "دائیں", "Align right", () => setAlign("right"), {
            ref: "a-right",
          }),
          smallBtn("align-center", "درمیان", "Centre", () => setAlign("center"), {
            ref: "a-center",
          }),
          smallBtn("align-left", "بائیں", "Align left", () => setAlign("left"), {
            ref: "a-left",
          }),
          smallBtn("align-justify", "برابر", "Justify", () => setAlign("justify"), {
            ref: "a-justify",
          }),
        ),
        row(
          smallBtn("list", "نکات", "Bullets", () => toggleList("ul"), {
            ref: "ul",
          }),
          smallBtn("list-ordered", "گنتی", "Numbering", () => toggleList("ol"), {
            ref: "ol",
          }),
          smallBtn("between-horizontal-start", "سطری فاصلہ", "Line spacing", (e, t) => spacingMenu(t)),
        ),
      ),
    ),
    group(
      "ٹائپنگ",
      "Typing",
      col(
        typingSwitch(),
        row(
          smallBtn("mic", "آواز سے لکھیں", "Voice typing", () => toggleVoice(), {
            ref: "mic",
          }),
          smallBtn("keyboard", "کی بورڈ رہنمائی", "Keyboard guide", () => openHelp("keys")),
          el(
            "span",
            {
              class: "f2-hint",
              dir: "ltr",
            },
            "F2 = English",
          ),
        ),
      ),
    ),
    group(
      "تلاش",
      "Find",
      col(
        smallBtn("search", "تلاش", "Find", () => openFind(false), {
          kbd: "Ctrl+F",
        }),
        smallBtn("replace", "تبدیل", "Replace", () => openFind(true), {
          kbd: "Ctrl+H",
        }),
      ),
    ),
  ];
}
function insertTab() {
  return [
    group(
      "تصاویر",
      "Pictures",
      bigBtn("image-plus", "تصویر", "Picture", () => insertPicturePicked()),
      bigBtn("smile-plus", "آئیکن", "Icons", (e, t) => iconPicker(t)),
    ),
    group(
      "اشکال",
      "Shapes",
      bigBtn("shapes", "اشکال اور تیر", "Shapes and arrows", (e, t) => shapesGallery(t)),
      bigBtn("table", "جدول", "Table", (e, t) => tableGrid(t)),
    ),
    group(
      "متن",
      "Text",
      bigBtn("type", "ٹیکسٹ باکس", "Text box", () => {
        let e = addTextBox();
        requestAnimationFrame(() => editItem(e.id));
      }),
      bigBtn("omega", "علامات", "Symbols", (e, t) => symbolsPicker(t)),
      bigBtn("calendar", "تاریخ", "Date", (e, t) => datePicker(t)),
    ),
    group(
      "آواز",
      "Voice",
      bigBtn("mic", "آواز سے لکھیں", "Voice typing", () => toggleVoice(), {
        ref: "mic2",
      }),
    ),
  ];
}
function slideTab() {
  return [
    group(
      "سلائیڈ",
      "Slide",
      bigBtn("square-plus", "نئی سلائیڈ", "New slide", (e, t) => newSlideWithLayout(t), {
        kbd: "Ctrl+M",
      }),
      bigBtn("layout-template", "ترتیب", "Layout", (e, t) =>
        layoutPicker(t, (n) => setLayout(n), currentSlide().layout),
      ),
      bigBtn("copy", "نقل بنائیں", "Duplicate", () => duplicateSlide(), {
        kbd: "Ctrl+D",
      }),
      bigBtn("eye-off", "چھپائیں", "Hide", () => toggleHidden(), {
        ref: "hide",
      }),
      bigBtn("trash-2", "حذف کریں", "Delete", () => deleteSlide()),
    ),
    group(
      "حصے",
      "Sections",
      bigBtn("folder-plus", "نیا حصہ", "Add section", async () => {
        let e = await askText({
          ur: "نئے حصے کا نام",
          en: "New section name",
          value: "نیا حصہ",
        });
        e && addSection(app.slideId, e);
      }),
    ),
    group("سائز", "Slide size", col(noFocus(sizeChip("16:9")), noFocus(sizeChip("4:3")))),
  ];
}
function sizeChip(e) {
  let t = el(
    "button",
    {
      class: "rb-chip",
      type: "button",
      dataset: {
        size: e,
      },
      dir: "ltr",
    },
    e === "16:9" ? "وائیڈ 16:9" : "معیاری 4:3",
  );
  return (t.addEventListener("click", () => setDeckSize(e)), (refs["size-" + e] = t), t);
}
function viewTab() {
  return [
    group(
      "منظر",
      "View",
      bigBtn(
        "notebook-pen",
        "نوٹس",
        "Speaker notes",
        () => {
          ((app.notesOpen = !app.notesOpen), emit("notes"));
        },
        {
          ref: "notes",
        },
      ),
    ),
    group(
      "مدد",
      "Help",
      bigBtn("keyboard", "اردو کی بورڈ", "Urdu keyboard", () => openHelp("keys")),
      bigBtn("command", "شارٹ کٹس", "Shortcuts", () => openHelp("shortcuts")),
      bigBtn("circle-help", "رہنمائی", "Help guide", () => openHelp("start")),
    ),
  ];
}
var TABS = [
  ["home", "بنیادی", "Home", homeTab],
  ["insert", "شامل کریں", "Insert", insertTab],
  ["design", "ڈیزائن", "Design", designTab],
  ["slide", "سلائیڈ", "Slide", slideTab],
  ["show", "سلائیڈ شو", "Slide show", showTab],
  ["view", "منظر", "View", viewTab],
  // Shown only while a shape, picture, line, icon or table is selected.
  ["format", "فارمیٹ", "Format", formatTab],
];
var shownKind = null;
// Switch tab from code (for example right after inserting a shape).
function setActiveTab(tab, soon = false) {
  activeTab = tab;
  if (soon) return;
  renderRibbon();
}
// Show or hide the Format tab and give it a name that matches what is selected.
function updateFormatTabButton() {
  if (!tabsEl) return false;
  const kind = formatKind();
  const btn = tabsEl.querySelector('.tab[data-tab="format"]');
  if (!btn) return false;
  const changed = kind !== shownKind;
  if (changed) {
    shownKind = kind;
    btn.hidden = !kind;
    btn.innerHTML = "";
    if (kind) {
      const [ur, en] = KIND_LABELS[kind];
      btn.appendChild(label(ur, en));
    }
  }
  return changed;
}
function renderTabs() {
  shownKind = undefined;
  tabsEl = el("nav", {
    class: "tabs",
    role: "tablist",
  });
  for (let [e, t, n] of TABS) {
    let a = noFocus(
      el(
        "button",
        {
          class: "tab" + (e === activeTab ? " on" : ""),
          type: "button",
          role: "tab",
          dataset: {
            tab: e,
          },
        },
        label(t, n),
      ),
    );
    (e === "format" && a.classList.add("tab-format"),
      a.addEventListener("click", () => {
        ((activeTab = e), renderRibbon());
      }),
      tabsEl.appendChild(a));
  }
  updateFormatTabButton();
  return tabsEl;
}
function initRibbon(e) {
  ((ribbonRoot = e), renderRibbon());
}
function renderRibbon() {
  if (!ribbonRoot) return;
  for (let t of Object.keys(refs)) delete refs[t];
  ribbonRoot.innerHTML = "";
  updateFormatTabButton();
  if (activeTab === "format" && !formatKind()) activeTab = "home";
  let e = TABS.find((t) => t[0] === activeTab);
  app.showTab = activeTab === "show";
  drawBadges();
  (ribbonRoot.appendChild(
    el(
      "div",
      {
        class: "rb-pane",
        role: "tabpanel",
      },
      ...e[3](),
    ),
  ),
    tabsEl &&
      tabsEl.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === activeTab)),
    refreshRibbon());
}
function refreshRibbon() {
  if (!ribbonRoot || !app.deck) return;
  // The Format tab follows the selection.
  if (updateFormatTabButton() && activeTab === "format") return renderRibbon();
  if (activeTab === "format") refreshFormatTab();
  if (activeTab === "design") refreshDesignTab();
  if (activeTab === "show") refreshShowTab();
  let e = formatState(),
    t = (i, o) => refs[i] && refs[i].classList.toggle("on", !!o);
  (t("bold", e.bold), t("italic", e.italic), t("underline", e.underline));
  let n = e.align === "start" ? null : e.align;
  if (
    (t("a-right", n === "right"),
    t("a-center", n === "center"),
    t("a-left", n === "left"),
    t("a-justify", n === "justify"),
    t("ul", e.list === "ul"),
    t("ol", e.list === "ol"),
    refs.font && ((refs.font.value = e.font || "nastaliq"), (refs.font.disabled = !e.any)),
    refs.size)
  ) {
    let i = e.size ? String(e.size) : "";
    (i &&
      !Array.from(refs.size.options).some((o) => o.value === i) &&
      refs.size.appendChild(
        el(
          "option",
          {
            value: i,
          },
          i,
        ),
      ),
      (refs.size.value = i || "24"),
      (refs.size.disabled = !e.any));
  }
  (refs.undo && (refs.undo.disabled = !app.history.canUndo()),
    refs.redo && (refs.redo.disabled = !app.history.canRedo()),
    refs.typingSeg &&
      refs.typingSeg.querySelectorAll(".seg-btn").forEach((i) => {
        let o = i.dataset.mode === typing.mode;
        (i.classList.toggle("on", o), i.setAttribute("aria-checked", o ? "true" : "false"));
      }),
    t("mic", isListening()),
    t("mic2", isListening()),
    t("notes", app.notesOpen));
  let a = currentSlide();
  (refs.hide &&
    a &&
    refs.hide
      .querySelector(".lbl")
      .replaceWith(label(a.hidden ? "دکھائیں" : "چھپائیں", a.hidden ? "Show" : "Hide")),
    t("size-16:9", app.deck.size === "16:9"),
    t("size-4:3", app.deck.size === "4:3"));
}

export {
  TEXT_COLORS,
  bigBtn,
  medBtn,
  col,
  colorPicker,
  group,
  initRibbon,
  noFocus,
  refreshRibbon,
  refs,
  renderRibbon,
  renderTabs,
  row,
  setActiveTab,
  smallBtn,
};
