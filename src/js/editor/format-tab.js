// The "Format" ribbon tab that appears when a shape, picture, line, icon or table is selected.
import { app, commit, currentSlide, itemById, selectedItems } from "../core/state.js";
import { deckTheme } from "../core/model.js";
import { closeMenu, el, icon, label, showMenu, showPopover } from "../ui/dom.js";
import { bigBtn, medBtn, group, col, row, noFocus, refs, TEXT_COLORS } from "./ribbon.js";
import {
  align,
  canGroup,
  distribute,
  flip,
  group as groupItems,
  order,
  rotateBy,
  toggleLock,
  ungroup,
} from "./arrange.js";
import { changeShapeGallery, iconPicker, replacePicture } from "./insert.js";
import {
  addColumn,
  addRow,
  deleteColumn,
  deleteRow,
  equalColumns,
  setCellFill,
  setTableFlag,
  activeTable,
} from "./table-ops.js";
import { TABLE_LOOK_LIST } from "../render/slide.js";
import { stopEditing } from "./editor.js";

// ---------- what is selected ----------
export function formatTargets() {
  if (app.editing) {
    const it = itemById(app.editing);
    return it ? [it] : [];
  }
  return selectedItems();
}

export function formatKind() {
  const items = formatTargets();
  if (!items.length) return null;
  const types = new Set(items.map((i) => i.type));
  if (types.size === 1) {
    const t = items[0].type;
    if (t === "image") return "picture";
    if (t === "icon") return "icon";
    if (t === "line") return "line";
    if (t === "table") return items.length === 1 ? "table" : "arrange";
    if (t === "shape" || t === "text") return "shape";
    return "arrange";
  }
  if ([...types].every((t) => t === "shape" || t === "text")) return "shape";
  return "arrange";
}

export const KIND_LABELS = {
  shape: ["شکل", "Shape"],
  picture: ["تصویر", "Picture"],
  line: ["لکیر", "Line"],
  icon: ["آئیکن", "Icon"],
  table: ["جدول", "Table"],
  arrange: ["ترتیب", "Arrange"],
};

function apply(fn, types) {
  const items = formatTargets().filter((i) => !types || types.includes(i.type));
  if (!items.length) return;
  items.forEach(fn);
  commit(null, { canvas: true, thumb: currentSlide().id, ribbon: true, keepEditing: true });
}

// ---------- colour picker with theme colours ----------
const THEME_KEYS = [
  ["title", "سبز", "Theme green"],
  ["accent", "سنہرا", "Theme gold"],
  ["text", "متن", "Text colour"],
  ["muted", "ہلکا", "Soft colour"],
  ["bg", "پس منظر", "Background"],
];

export function themeColorPicker(
  anchor,
  onPick,
  { allowNone = false, noneLabel = ["کوئی نہیں", "None"] } = {},
) {
  const theme = deckTheme(app.deck);
  const wrap = el("div", { class: "color-pop" });
  const sw = (css, title, value, extra = "") => {
    const b = noFocus(
      el("button", { class: "swatch" + extra, type: "button", title, style: { background: css } }),
    );
    b.addEventListener("click", () => {
      closeMenu();
      onPick(value);
    });
    return b;
  };
  wrap.appendChild(el("div", { class: "pop-sub" }, label("تھیم کے رنگ", "Theme colours")));
  wrap.appendChild(
    el(
      "div",
      { class: "swatches" },
      ...THEME_KEYS.map(([k, ur, en]) => sw(theme.colors[k], `${ur} · ${en}`, k, " theme")),
    ),
  );
  wrap.appendChild(el("div", { class: "pop-sub" }, label("دوسرے رنگ", "More colours")));
  wrap.appendChild(el("div", { class: "swatches" }, ...TEXT_COLORS.map((c) => sw(c, c, c))));
  if (allowNone) {
    const none = noFocus(
      el("button", { class: "none-btn", type: "button" }, icon("ban", 15), label(noneLabel[0], noneLabel[1])),
    );
    none.addEventListener("click", () => {
      closeMenu();
      onPick(null);
    });
    wrap.appendChild(none);
  }
  const input = el("input", {
    type: "color",
    class: "color-input",
    value: "#0f6b4f",
    title: "اپنا رنگ · Custom colour",
  });
  input.addEventListener("change", () => {
    closeMenu();
    onPick(input.value);
  });
  wrap.appendChild(el("label", { class: "custom-color" }, label("اپنا رنگ", "Custom"), input));
  return showPopover(anchor, wrap);
}

function at(btn) {
  const r = btn.getBoundingClientRect();
  return [r.right, r.bottom + 4];
}

function menuFrom(btn, items) {
  const [x, y] = at(btn);
  showMenu(x, y, items, { alignRight: true });
}

// ---------- arrange group (all kinds) ----------
function arrangeGroup() {
  const many = formatTargets().length >= 3;
  return group(
    "ترتیب دیں",
    "Arrange",
    col(
      row(
        medBtn("layers", "آگے پیچھے", "Order", (e, b) =>
          menuFrom(b, [
            {
              ur: "سب سے آگے",
              en: "Bring to front",
              icon: "bring-to-front",
              kbd: "Ctrl+Shift+]",
              action: () => order("front"),
            },
            {
              ur: "ایک قدم آگے",
              en: "Bring forward",
              icon: "chevron-up",
              kbd: "Ctrl+]",
              action: () => order("forward"),
            },
            {
              ur: "ایک قدم پیچھے",
              en: "Send backward",
              icon: "chevron-down",
              kbd: "Ctrl+[",
              action: () => order("backward"),
            },
            {
              ur: "سب سے پیچھے",
              en: "Send to back",
              icon: "send-to-back",
              kbd: "Ctrl+Shift+[",
              action: () => order("back"),
            },
          ]),
        ),
        medBtn("align-horizontal-justify-center", "سیدھ", "Align", (e, b) =>
          menuFrom(b, [
            {
              ur: "دائیں سیدھ",
              en: "Align right",
              icon: "align-horizontal-justify-end",
              action: () => align("right"),
            },
            {
              ur: "درمیان میں",
              en: "Align centre",
              icon: "align-horizontal-justify-center",
              action: () => align("center"),
            },
            {
              ur: "بائیں سیدھ",
              en: "Align left",
              icon: "align-horizontal-justify-start",
              action: () => align("left"),
            },
            "-",
            {
              ur: "اوپر سیدھ",
              en: "Align top",
              icon: "align-vertical-justify-start",
              action: () => align("top"),
            },
            {
              ur: "بیچ میں",
              en: "Align middle",
              icon: "align-vertical-justify-center",
              action: () => align("middle"),
            },
            {
              ur: "نیچے سیدھ",
              en: "Align bottom",
              icon: "align-vertical-justify-end",
              action: () => align("bottom"),
            },
            "-",
            {
              ur: "برابر فاصلہ، چوڑائی میں",
              en: "Distribute across",
              icon: "align-horizontal-distribute-center",
              disabled: !many,
              action: () => distribute("h"),
            },
            {
              ur: "برابر فاصلہ، اونچائی میں",
              en: "Distribute down",
              icon: "align-vertical-distribute-center",
              disabled: !many,
              action: () => distribute("v"),
            },
          ]),
        ),
      ),
      row(
        medBtn("group", "جوڑیں", "Group", () => (canGroup() ? groupItems() : ungroup()), {
          kbd: "Ctrl+G",
          ref: "fmt-group",
        }),
        medBtn("rotate-cw", "گھمائیں", "Rotate", (e, b) =>
          menuFrom(b, [
            { ur: "دائیں 90 درجے", en: "Rotate right 90°", icon: "rotate-cw", action: () => rotateBy(90) },
            { ur: "بائیں 90 درجے", en: "Rotate left 90°", icon: "rotate-ccw", action: () => rotateBy(-90) },
            "-",
            {
              ur: "الٹا کریں، دائیں بائیں",
              en: "Flip horizontal",
              icon: "flip-horizontal-2",
              action: () => flip("h"),
            },
            {
              ur: "الٹا کریں، اوپر نیچے",
              en: "Flip vertical",
              icon: "flip-vertical-2",
              action: () => flip("v"),
            },
          ]),
        ),
        medBtn("lock", "تالا", "Lock", () => toggleLock(), { ref: "fmt-lock" }),
      ),
    ),
  );
}

// ---------- shape ----------
const QUICK = [
  { fill: "title", stroke: null },
  { fill: "accent", stroke: null },
  { fill: "text", stroke: null },
  { fill: "#ffffff", stroke: "title" },
  { fill: "#e5f1ec", stroke: "title" },
  { fill: "#f8f0d6", stroke: "accent" },
  { fill: null, stroke: "title" },
  { fill: "#b42318", stroke: null },
];

const WIDTHS = [2, 4, 6, 8, 12, 16];
const DASHES = [
  ["solid", "سیدھی", "Solid"],
  ["dash", "ٹکڑے", "Dashed"],
  ["dot", "نقطے", "Dotted"],
  ["longdash", "لمبے ٹکڑے", "Long dash"],
];

function widthMenu(btn, key, apply2) {
  const cur = (formatTargets()[0] || {})[key];
  menuFrom(
    btn,
    WIDTHS.map((w) => ({
      ur: `${w}`,
      en: `${w} px`,
      checked: cur === w,
      icon: cur === w ? "check" : null,
      action: () => apply2(w),
    })),
  );
}

function dashMenu(btn, onPick) {
  const cur = (formatTargets()[0] || {}).dash || "solid";
  menuFrom(
    btn,
    DASHES.map(([d, ur, en]) => ({
      ur,
      en,
      checked: cur === d,
      icon: cur === d ? "check" : null,
      action: () => onPick(d),
    })),
  );
}

function opacityMenu(btn) {
  const cur = (formatTargets()[0] || {}).opacity ?? 1;
  menuFrom(
    btn,
    [1, 0.8, 0.6, 0.4, 0.2].map((o) => ({
      ur: o === 1 ? "پورا" : `${Math.round(o * 100)}%`,
      en: o === 1 ? "Solid" : `${Math.round(o * 100)}% visible`,
      checked: cur === o,
      icon: cur === o ? "check" : null,
      action: () => apply((i) => (i.opacity = o)),
    })),
  );
}

function quickStyles() {
  const theme = deckTheme(app.deck);
  const c = (k) => (!k ? "transparent" : k[0] === "#" ? k : theme.colors[k]);
  const wrap = el("div", { class: "quick-styles" });
  for (const q of QUICK) {
    const b = noFocus(
      el("button", {
        class: "qs",
        type: "button",
        title: "تیار انداز · Quick style",
        style: { background: c(q.fill), boxShadow: q.stroke ? `inset 0 0 0 3px ${c(q.stroke)}` : null },
      }),
    );
    b.addEventListener("click", () =>
      apply(
        (i) => {
          i.fill = q.fill;
          i.stroke = q.stroke;
          i.strokeWidth = q.stroke ? Math.max(i.strokeWidth || 0, 4) : 0;
          if (i.style) i.style.color = null;
        },
        ["shape", "text"],
      ),
    );
    wrap.appendChild(b);
  }
  return wrap;
}

function shapeTab() {
  const onlyText = formatTargets().every((i) => i.type === "text");
  return [
    group("تیار انداز", "Quick styles", quickStyles()),
    group(
      "رنگ اور کنارہ",
      "Fill and outline",
      col(
        row(
          medBtn("paint-bucket", "رنگ بھریں", "Fill", (e, b) =>
            themeColorPicker(
              b,
              (v) =>
                apply((i) => ((i.fill = v), i.style && (i.style.color = i.style.color)), ["shape", "text"]),
              { allowNone: true, noneLabel: ["کوئی بھرائی نہیں", "No fill"] },
            ),
          ),
          medBtn("pen-line", "کنارہ", "Outline", (e, b) =>
            themeColorPicker(
              b,
              (v) =>
                apply(
                  (i) => ((i.stroke = v), (i.strokeWidth = v ? i.strokeWidth || 4 : 0)),
                  ["shape", "text"],
                ),
              { allowNone: true, noneLabel: ["کوئی کنارہ نہیں", "No outline"] },
            ),
          ),
          medBtn("minus", "موٹائی", "Width", (e, b) =>
            widthMenu(b, "strokeWidth", (w) =>
              apply((i) => ((i.strokeWidth = w), (i.stroke = i.stroke || "title")), ["shape", "text"]),
            ),
          ),
        ),
        row(
          onlyText
            ? null
            : medBtn("square-dashed", "انداز", "Dashes", (e, b) =>
                dashMenu(b, (d) => apply((i) => (i.dash = d), ["shape"])),
              ),
          onlyText
            ? null
            : medBtn("squircle", "سایہ", "Shadow", () => apply((i) => (i.shadow = !i.shadow), ["shape"]), {
                ref: "fmt-shadow",
              }),
          medBtn("blend", "شفافیت", "Transparency", (e, b) => opacityMenu(b)),
        ),
      ),
    ),
    onlyText
      ? null
      : group(
          "شکل",
          "Shape",
          bigBtn("shapes", "شکل بدلیں", "Change shape", (e, b) =>
            changeShapeGallery(b, (id) => apply((i) => (i.shape = id), ["shape"])),
          ),
        ),
    arrangeGroup(),
  ].filter(Boolean);
}

// ---------- line ----------
const HEADS = [
  ["none", "کچھ نہیں", "None"],
  ["arrow", "تیر", "Arrow"],
  ["open", "کھلا تیر", "Open arrow"],
  ["dot", "نقطہ", "Dot"],
  ["diamond", "ہیرا", "Diamond"],
];
function headMenu(btn, key) {
  const cur = (formatTargets()[0] || {})[key] || "none";
  menuFrom(
    btn,
    HEADS.map(([h, ur, en]) => ({
      ur,
      en,
      checked: cur === h,
      icon: cur === h ? "check" : null,
      action: () => apply((i) => (i[key] = h), ["line"]),
    })),
  );
}
function lineTab() {
  return [
    group(
      "لکیر",
      "Line",
      col(
        row(
          medBtn("palette", "رنگ", "Colour", (e, b) =>
            themeColorPicker(b, (v) => apply((i) => (i.stroke = v || "title"), ["line"])),
          ),
          medBtn("minus", "موٹائی", "Width", (e, b) =>
            widthMenu(b, "strokeWidth", (w) => apply((i) => (i.strokeWidth = w), ["line"])),
          ),
          medBtn("square-dashed", "انداز", "Style", (e, b) =>
            dashMenu(b, (d) => apply((i) => (i.dash = d), ["line"])),
          ),
        ),
        row(
          medBtn("spline", "قسم", "Line type", (e, b) => {
            const cur = (formatTargets()[0] || {}).kind || "straight";
            menuFrom(
              b,
              [
                ["straight", "سیدھی", "Straight"],
                ["elbow", "موڑ والی", "Elbow"],
                ["curve", "خم دار", "Curved"],
              ].map(([k, ur, en]) => ({
                ur,
                en,
                checked: cur === k,
                icon: cur === k ? "check" : null,
                action: () => apply((i) => (i.kind = k), ["line"]),
              })),
            );
          }),
          medBtn("blend", "شفافیت", "Transparency", (e, b) => opacityMenu(b)),
        ),
      ),
    ),
    group(
      "تیر کے سرے",
      "Arrow ends",
      col(
        row(
          medBtn("move-right", "شروع کا سرا", "Start", (e, b) => headMenu(b, "tail")),
          medBtn("move-right", "آخری سرا", "End", (e, b) => headMenu(b, "head")),
        ),
        row(
          medBtn("arrow-left-right", "سمت الٹیں", "Reverse direction", () =>
            apply(
              (i) => {
                i.flipH = !i.flipH;
                i.flipV = !i.flipV;
              },
              ["line"],
            ),
          ),
        ),
      ),
    ),
    arrangeGroup(),
  ];
}

// ---------- picture ----------
function cropPopover(anchor) {
  const it = formatTargets().find((i) => i.type === "image");
  if (!it) return;
  const c = Object.assign({ fit: "cover", x: 50, y: 50, zoom: 1 }, it.crop);
  const setCrop = (patch) => {
    Object.assign(c, patch);
    it.crop = Object.assign({}, c);
    commit("crop:" + it.id, { canvas: true, thumb: currentSlide().id });
  };
  const fitBtn = (fit, ur, en, ic) => {
    const b = noFocus(
      el(
        "button",
        { class: "seg-btn" + (c.fit === fit ? " on" : ""), type: "button" },
        icon(ic, 15),
        label(ur, en),
      ),
    );
    b.addEventListener("click", () => {
      setCrop({ fit, zoom: 1 });
      wrap.querySelectorAll(".fit-seg .seg-btn").forEach((x) => x.classList.toggle("on", x === b));
    });
    return b;
  };
  const zoom = el("input", {
    type: "range",
    min: "1",
    max: "3",
    step: "0.05",
    value: String(c.zoom),
    class: "zoom-range",
    dir: "ltr",
  });
  zoom.addEventListener("input", () => setCrop({ zoom: +zoom.value }));
  const grid = el("div", { class: "focus-grid", dir: "ltr" });
  for (const y of [0, 50, 100])
    for (const x of [0, 50, 100]) {
      const b = noFocus(
        el("button", {
          class: "fg" + (c.x === x && c.y === y ? " on" : ""),
          type: "button",
          title: `${x}% ${y}%`,
        }),
      );
      b.addEventListener("click", () => {
        setCrop({ x, y });
        grid.querySelectorAll(".fg").forEach((g) => g.classList.toggle("on", g === b));
      });
      grid.appendChild(b);
    }
  const wrap = el(
    "div",
    { class: "crop-pop" },
    el("div", { class: "pop-title" }, label("کاٹیں اور فٹ کریں", "Crop and fit")),
    el(
      "div",
      { class: "seg fit-seg" },
      fitBtn("cover", "خانہ بھریں", "Fill the frame", "maximize"),
      fitBtn("contain", "پوری تصویر", "Show whole picture", "scan"),
    ),
    el("div", { class: "pop-sub" }, label("قریب کریں", "Zoom in")),
    zoom,
    el("div", { class: "pop-sub" }, label("تصویر کا کون سا حصہ دکھے", "Which part to show")),
    grid,
  );
  showPopover(anchor, wrap);
}

function pictureTab() {
  const one = formatTargets().length === 1 ? formatTargets()[0] : null;
  return [
    group(
      "تصویر",
      "Picture",
      bigBtn("image-up", "تصویر بدلیں", "Replace picture", () => one && replacePicture(one.id)),
      bigBtn("crop", "کاٹیں اور فٹ", "Crop and fit", (e, b) => cropPopover(b)),
    ),
    group(
      "انداز",
      "Style",
      col(
        row(
          medBtn("square-round-corner", "گول کونے", "Round corners", (e, b) =>
            menuFrom(
              b,
              [
                [0, "سیدھے کونے", "Square corners"],
                [16, "ہلکے گول", "Slightly round"],
                [40, "گول", "Round"],
                [-1, "دائرہ / کیپسول", "Circle or capsule"],
              ].map(([r, ur, en]) => ({
                ur,
                en,
                action: () =>
                  apply((i) => (i.radius = r < 0 ? Math.round(Math.min(i.w, i.h) / 2) : r), ["image"]),
              })),
            ),
          ),
          medBtn("frame", "کنارہ", "Border", (e, b) =>
            themeColorPicker(
              b,
              (v) => apply((i) => ((i.stroke = v), (i.strokeWidth = v ? i.strokeWidth || 8 : 0)), ["image"]),
              { allowNone: true, noneLabel: ["کوئی کنارہ نہیں", "No border"] },
            ),
          ),
          medBtn("squircle", "سایہ", "Shadow", () => apply((i) => (i.shadow = !i.shadow), ["image"]), {
            ref: "fmt-shadow",
          }),
        ),
        row(
          medBtn("blend", "شفافیت", "Transparency", (e, b) => opacityMenu(b)),
          medBtn("scan", "اصل شکل", "Reset shape", () =>
            apply(
              (i) => {
                if (i.natW && i.natH) i.h = Math.round((i.w * i.natH) / i.natW);
                i.crop = { fit: "cover", x: 50, y: 50, zoom: 1 };
                i.radius = 0;
              },
              ["image"],
            ),
          ),
        ),
      ),
    ),
    arrangeGroup(),
  ];
}

// ---------- icon ----------
function iconTab() {
  return [
    group(
      "آئیکن",
      "Icon",
      col(
        row(
          medBtn("palette", "رنگ", "Colour", (e, b) =>
            themeColorPicker(b, (v) => apply((i) => (i.color = v || "title"), ["icon"])),
          ),
          medBtn("minus", "موٹائی", "Thickness", (e, b) => {
            const cur = (formatTargets()[0] || {}).strokeWidth || 1.75;
            menuFrom(
              b,
              [1, 1.5, 1.75, 2.25, 3].map((w) => ({
                ur: String(w),
                en: w === 1.75 ? "Normal" : `${w}`,
                checked: cur === w,
                icon: cur === w ? "check" : null,
                action: () => apply((i) => (i.strokeWidth = w), ["icon"]),
              })),
            );
          }),
          medBtn("blend", "شفافیت", "Transparency", (e, b) => opacityMenu(b)),
        ),
      ),
      bigBtn("smile-plus", "آئیکن بدلیں", "Change icon", (e, b) =>
        iconPicker(b, (n) => apply((i) => (i.name = n), ["icon"])),
      ),
    ),
    arrangeGroup(),
  ];
}

// ---------- table ----------
function tableTab() {
  const t = activeTable();
  return [
    group(
      "قطاریں اور کالم",
      "Rows and columns",
      col(
        row(
          medBtn("between-vertical-start", "اوپر قطار", "Row above", () => addRow(false)),
          medBtn("rows-3", "نیچے قطار", "Row below", () => addRow(true)),
          medBtn("list-minus", "قطار حذف", "Delete row", () => deleteRow()),
        ),
        row(
          medBtn("between-horizontal-end", "دائیں کالم", "Column right", () => addColumn("right")),
          medBtn("columns-3", "بائیں کالم", "Column left", () => addColumn("left")),
          medBtn("slash", "کالم حذف", "Delete column", () => deleteColumn()),
        ),
      ),
    ),
    group(
      "جدول کا انداز",
      "Table style",
      el(
        "div",
        { class: "look-row" },
        ...TABLE_LOOK_LIST.map((l) => {
          const b = noFocus(
            el(
              "button",
              {
                class: "rb-chip look-chip" + (t && t.look === l.id ? " on" : ""),
                type: "button",
                dataset: { look: l.id },
              },
              label(l.ur, l.en),
            ),
          );
          b.addEventListener("click", () => setTableFlag("look", l.id));
          return b;
        }),
      ),
      col(
        row(
          medBtn("panel-top", "سرخی قطار", "Header", () => t && setTableFlag("header", !t.header), {
            ref: "fmt-header",
          }),
          medBtn("rows-3", "دھاریاں", "Bands", () => t && setTableFlag("banded", !t.banded), {
            ref: "fmt-banded",
          }),
        ),
        row(
          medBtn("paint-bucket", "خانے کا رنگ", "Cell colour", (e, b) =>
            themeColorPicker(b, (v) => setCellFill(v), {
              allowNone: true,
              noneLabel: ["کوئی رنگ نہیں", "No colour"],
            }),
          ),
          medBtn("frame", "لکیریں", "Borders", (e, b) =>
            themeColorPicker(b, (v) => apply((i) => (i.border = v), ["table"]), {
              allowNone: true,
              noneLabel: ["انداز کے مطابق", "Same as style"],
            }),
          ),
          medBtn("columns-3", "برابر کالم", "Even", () => equalColumns()),
        ),
      ),
    ),
    arrangeGroup(),
  ];
}

export function formatTab() {
  const k = formatKind();
  if (k === "shape") return shapeTab();
  if (k === "line") return lineTab();
  if (k === "picture") return pictureTab();
  if (k === "icon") return iconTab();
  if (k === "table") return tableTab();
  return [arrangeGroup()];
}

export function refreshFormatTab() {
  const items = formatTargets();
  const on = (k, v) => refs[k] && refs[k].classList.toggle("on", !!v);
  on("fmt-lock", items.length && items.every((i) => i.locked));
  on("fmt-shadow", items.length && items.every((i) => i.shadow));
  const t = items.length === 1 && items[0].type === "table" ? items[0] : null;
  on("fmt-header", t && t.header);
  on("fmt-banded", t && t.banded);
  if (refs["fmt-group"]) {
    const lab = refs["fmt-group"];
    const grouped = !canGroup() && items.some((i) => i.groupId);
    lab.title = grouped ? "الگ کریں · Ungroup (Ctrl+Shift+G)" : "جوڑیں · Group (Ctrl+G)";
    lab.innerHTML = "";
    lab.append(
      icon(grouped ? "ungroup" : "group", 16),
      el("span", { class: "rb-med-ur" }, grouped ? "الگ کریں" : "جوڑیں"),
      el("span", { class: "rb-med-en", lang: "en", dir: "ltr" }, grouped ? "Ungroup" : "Group"),
    );
    lab.disabled = !(canGroup() || grouped);
  }
}
