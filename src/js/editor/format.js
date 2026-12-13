import { FONTS, FONT_SIZES, PX_PER_PT, cleanHtml, deckTheme, isEmptyHtml } from "../core/model.js";
import { toast } from "../ui/dom.js";
import { app, commit, currentSlide, itemById, selectedItems } from "../core/state.js";
import { isDarkSlide, textStyle } from "../render/slide.js";
import { eachText, hasText } from "../core/items.js";

var savedRange = null;
// The element being typed in: a text box, the text inside a shape, or one table cell.
function editingEl() {
  if (!app.editing) return null;
  const node = document.querySelector(`.stage .item[data-id="${app.editing}"]`);
  if (!node) return null;
  return app.editCell
    ? node.querySelector(`td[data-cell="${app.editCell}"] .txt`)
    : node.querySelector(".txt");
}
function editingCell(item) {
  if (!item || item.type !== "table" || !app.editCell) return null;
  const [r, c] = app.editCell.split("-").map(Number);
  return item.rows[r] && item.rows[r].cells[c];
}
// Apply fn to every piece of html in an object (all cells of a table).
function mapHtml(item, fn) {
  eachText(item, (h, set) => set(fn(h)));
}
document.addEventListener("selectionchange", () => {
  let e = editingEl();
  if (!e) return;
  let t = window.getSelection();
  t.rangeCount && e.contains(t.anchorNode) && (savedRange = t.getRangeAt(0).cloneRange());
});
function clearSavedRange() {
  savedRange = null;
}
function restoreFocus() {
  let e = editingEl();
  if (!e) return false;
  if (
    (document.activeElement !== e &&
      e.focus({
        preventScroll: true,
      }),
    savedRange && e.contains(savedRange.startContainer))
  ) {
    let t = window.getSelection();
    (t.removeAllRanges(), t.addRange(savedRange));
  }
  return true;
}
function hasTextSelection() {
  return !!(
    app.editing &&
    savedRange &&
    !savedRange.collapsed &&
    editingEl() &&
    editingEl().contains(savedRange.startContainer)
  );
}
function fontTagsToSpans(e, t) {
  e.querySelectorAll("font[size]").forEach((n) => {
    let a = document.createElement("span");
    for (
      a.style.fontSize = t ? t + "px" : "",
        n.getAttribute("face") && (a.style.fontFamily = n.getAttribute("face")),
        n.getAttribute("color") && (a.style.color = n.getAttribute("color"));
      n.firstChild;
    )
      a.appendChild(n.firstChild);
    n.replaceWith(a);
  });
}
function syncEditing(e) {
  let t = editingEl(),
    n = app.editing && itemById(app.editing);
  if (!t || !n) return;
  fontTagsToSpans(t);
  let a = cleanHtml(t.innerHTML);
  const cell = editingCell(n);
  const holder = cell || n;
  // An empty box stays empty (no stray <p><br></p>).
  if (isEmptyHtml(a) && isEmptyHtml(holder.html || "")) return;
  a !== holder.html &&
    ((holder.html = a),
    commit(e || "type:" + n.id + (cell ? ":" + app.editCell : ""), {
      thumb: currentSlide().id,
      lineHeight: n.id,
    }));
}
function targetTextItems() {
  return app.editing ? [itemById(app.editing)].filter(Boolean) : selectedItems().filter((e) => hasText(e));
}
function needTextBox() {
  toast("پہلے کوئی متن والا خانہ چنیں", "Select a text box first");
}
function stripStyle(e, t) {
  let n = document.createElement("template");
  ((n.innerHTML = e),
    n.content.querySelectorAll("span").forEach((i) => i.style.removeProperty(t)),
    t === "font-weight" && n.content.querySelectorAll("b").forEach((i) => i.replaceWith(...i.childNodes)),
    t === "font-style" && n.content.querySelectorAll("i").forEach((i) => i.replaceWith(...i.childNodes)),
    t === "text-decoration-line" &&
      n.content.querySelectorAll("u").forEach((i) => i.replaceWith(...i.childNodes)));
  let a = document.createElement("div");
  return (a.appendChild(n.content.cloneNode(true)), cleanHtml(a.innerHTML));
}
function commitFormat(e) {
  return (
    commit(null, {
      canvas: true,
      thumb: currentSlide().id,
      ribbon: true,
    }),
    e
  );
}
function toggleStyle(e) {
  if (hasTextSelection() || (app.editing && editingEl())) {
    (restoreFocus(),
      document.execCommand("styleWithCSS", false, false),
      document.execCommand(e, false, null),
      syncEditing("fmt"));
    return;
  }
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  let n = deckTheme(app.deck),
    a = isDarkSlide(currentSlide()),
    i = {
      bold: "font-weight",
      italic: "font-style",
      underline: "text-decoration-line",
    }[e],
    o = !textStyle(n, t[0], a)[e];
  (t.forEach((s) => {
    ((s.style[e] = o), mapHtml(s, (h) => stripStyle(h, i)));
  }),
    commitFormat(t));
}
function setColor(e) {
  if (hasTextSelection()) {
    (restoreFocus(),
      document.execCommand("styleWithCSS", false, true),
      document.execCommand("foreColor", false, e),
      syncEditing("fmt"));
    return;
  }
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  (t.forEach((n) => {
    ((n.style.color = e), mapHtml(n, (h) => stripStyle(h, "color")));
  }),
    commitFormat(t));
}
function setHighlight(e) {
  let t = e || "transparent";
  if (hasTextSelection()) {
    (restoreFocus(),
      document.execCommand("styleWithCSS", false, true),
      document.execCommand("hiliteColor", false, t),
      syncEditing("fmt"));
    return;
  }
  let n = targetTextItems();
  if (!n.length) return needTextBox();
  (n.forEach((it) =>
    mapHtml(it, (html) => {
      let i = document.createElement("template");
      if (((i.innerHTML = stripStyle(html, "background-color")), e)) {
        let s = i.content.querySelectorAll("p, li");
        (s.length ? Array.from(s) : [i.content]).forEach((d) => {
          let u = document.createElement("span");
          for (u.style.backgroundColor = e; d.firstChild;) u.appendChild(d.firstChild);
          d.appendChild(u);
        });
      }
      let o = document.createElement("div");
      return (o.appendChild(i.content.cloneNode(true)), cleanHtml(o.innerHTML));
    }),
  ),
    commitFormat(n));
}
function setFont(e) {
  if (!FONTS[e]) return;
  if (hasTextSelection()) {
    (restoreFocus(),
      document.execCommand("styleWithCSS", false, true),
      document.execCommand("fontName", false, FONTS[e].css.replace(/'/g, "")),
      syncEditing("fmt"));
    return;
  }
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  (t.forEach((n) => {
    ((n.style.font = e), mapHtml(n, (h) => stripStyle(h, "font-family")));
  }),
    commitFormat(t));
}
function currentSize() {
  let e = targetTextItems();
  return e.length ? textStyle(deckTheme(app.deck), e[0], isDarkSlide(currentSlide())).size : null;
}
function setSize(e) {
  if (((e = Math.max(8, Math.min(400, Math.round(e)))), hasTextSelection())) {
    (restoreFocus(),
      document.execCommand("styleWithCSS", false, false),
      document.execCommand("fontSize", false, "7"),
      fontTagsToSpans(editingEl(), (e * PX_PER_PT).toFixed(2)),
      syncEditing("fmt"));
    return;
  }
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  (t.forEach((n) => {
    ((n.style.size = e), mapHtml(n, (h) => stripStyle(h, "font-size")));
  }),
    commitFormat(t));
}
function stepSize(e) {
  let t = currentSize();
  if (t == null) return needTextBox();
  let n;
  (e > 0
    ? (n = FONT_SIZES.find((a) => a > t) || t + 10)
    : (n = [...FONT_SIZES].reverse().find((a) => a < t) || Math.max(8, t - 2)),
    setSize(n));
}
function setAlign(e) {
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  const cell = app.editing && editingCell(itemById(app.editing));
  (app.editing && syncEditing("fmt"),
    cell
      ? (cell.align = e)
      : t.forEach((a) => {
          a.style.align = e;
          if (a.type === "table") a.rows.forEach((r) => r.cells.forEach((c) => (c.align = null)));
        }));
  let n = app.editing;
  commit(null, {
    canvas: !n,
    restyle: n,
    thumb: currentSlide().id,
    ribbon: true,
  });
}
function setSpacing(e) {
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  (app.editing && syncEditing("fmt"),
    t.forEach((a) => {
      a.style.spacing = e;
    }));
  let n = app.editing;
  commit(null, {
    canvas: !n,
    restyle: n,
    thumb: currentSlide().id,
    ribbon: true,
  });
}
function setValign(e) {
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  const vcell = app.editing && editingCell(itemById(app.editing));
  (app.editing && syncEditing("fmt"),
    vcell
      ? (vcell.valign = e)
      : t.forEach((a) => {
          a.style.valign = e;
          if (a.type === "table") a.rows.forEach((r) => r.cells.forEach((c) => (c.valign = null)));
        }));
  let n = app.editing;
  commit(null, {
    canvas: !n,
    restyle: n,
    thumb: currentSlide().id,
    ribbon: true,
  });
}
function splitParagraphs(e) {
  let t = document.createElement("template");
  t.innerHTML = e;
  let n = [],
    a = null;
  for (let i of Array.from(t.content.childNodes))
    if (i.nodeName === "UL" || i.nodeName === "OL")
      (i.querySelectorAll(":scope > li").forEach((o) =>
        n.push({
          html: o.innerHTML,
          list: i.nodeName,
        }),
      ),
        (a = null));
    else if (i.nodeName === "P")
      (n.push({
        html: i.innerHTML,
        list: null,
      }),
        (a = null));
    else {
      a ||
        ((a = {
          html: "",
          list: null,
        }),
        n.push(a));
      let o = document.createElement("div");
      (o.appendChild(i.cloneNode(true)), (a.html += o.innerHTML));
    }
  return n;
}
function listType(e) {
  const cell = app.editing === e.id ? editingCell(e) : null;
  let t = splitParagraphs(
    cell ? cell.html : e.type === "table" ? (e.rows[0].cells[0] || {}).html || "" : e.html,
  );
  return t.length
    ? t.every((n) => n.list === "UL")
      ? "ul"
      : t.every((n) => n.list === "OL")
        ? "ol"
        : null
    : null;
}
function toggleList(e) {
  if (app.editing && editingEl()) {
    (restoreFocus(),
      document.execCommand(e === "ul" ? "insertUnorderedList" : "insertOrderedList", false, null),
      syncEditing("fmt"));
    return;
  }
  let t = targetTextItems();
  if (!t.length) return needTextBox();
  (t.forEach((n) => {
    const off = listType(n) === e;
    mapHtml(n, (html) => {
      let a = splitParagraphs(html);
      a.length || a.push({ html: "<br>" });
      return cleanHtml(
        off
          ? a.map((o) => `<p>${o.html || "<br>"}</p>`).join("")
          : `<${e}>` + a.map((o) => `<li>${o.html || "<br>"}</li>`).join("") + `</${e}>`,
      );
    });
  }),
    commitFormat(t));
}
function formatState() {
  let e = targetTextItems(),
    t = {
      bold: false,
      italic: false,
      underline: false,
      align: null,
      list: null,
      font: null,
      size: null,
      spacing: null,
      valign: null,
      any: e.length > 0,
    };
  if (!e.length) return t;
  let n = textStyle(deckTheme(app.deck), e[0], isDarkSlide(currentSlide()));
  if (
    (Object.assign(t, {
      bold: n.bold,
      italic: n.italic,
      underline: n.underline,
      align: n.align,
      font: n.fontKey,
      size: n.size,
      spacing: n.spacing,
      valign: n.valign,
      list: listType(e[0]),
    }),
    (() => {
      const cell = app.editing && editingCell(e[0]);
      if (cell && cell.align) t.align = cell.align;
    })(),
    app.editing && document.activeElement === editingEl())
  )
    try {
      ((t.bold = document.queryCommandState("bold")),
        (t.italic = document.queryCommandState("italic")),
        (t.underline = document.queryCommandState("underline")),
        (t.list = document.queryCommandState("insertUnorderedList")
          ? "ul"
          : document.queryCommandState("insertOrderedList")
            ? "ol"
            : null));
    } catch {}
  return t;
}

export {
  clearSavedRange,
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
  syncEditing,
  toggleList,
  toggleStyle,
};
