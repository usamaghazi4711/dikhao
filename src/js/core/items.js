// Objects the user adds to a slide in stage (b): pictures, shapes, lines, tables and icons.
// Every object has x, y, w, h in slide pixels (1600 x 900 for 16:9), plus rot in degrees.
import { uid, htmlToText } from "./model.js";

const base = (type, prefix, x, y, w, h) => ({
  id: uid(prefix),
  type,
  role: null,
  x: Math.round(x),
  y: Math.round(y),
  w: Math.round(w),
  h: Math.round(h),
  rot: 0,
  locked: false,
  groupId: null,
  build: null,
  user: true,
});

const textStyleDefaults = (over = {}) =>
  Object.assign(
    { font: null, size: null, color: null, align: "center", valign: "middle", spacing: 1, bold: null },
    over,
  );

export function makeUserShape(shape, x, y, w, h, o = {}) {
  return Object.assign(base("shape", "s", x, y, w, h), {
    shape,
    fill: o.fill === undefined ? "title" : o.fill,
    stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0,
    dash: "solid",
    shadow: false,
    opacity: 1,
    flipH: false,
    flipV: false,
    html: "",
    style: textStyleDefaults(o.style),
  });
}

export function makeImage(asset, x, y, w, h, o = {}) {
  return Object.assign(base("image", "im", x, y, w, h), {
    asset,
    natW: o.natW || w,
    natH: o.natH || h,
    crop: { fit: "cover", x: 50, y: 50, zoom: 1 },
    radius: 0,
    stroke: null,
    strokeWidth: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    shadow: false,
    alt: o.alt || "",
  });
}

export function makeIcon(name, x, y, w, h, o = {}) {
  return Object.assign(base("icon", "ic", x, y, w, h), {
    name,
    color: o.color || "title",
    strokeWidth: 1.75,
    opacity: 1,
    flipH: false,
    flipV: false,
  });
}

// A line runs from one corner of its box to the opposite corner.
// flipH / flipV say which corners, the same way PowerPoint stores connectors.
export function makeLine(x1, y1, x2, y2, o = {}) {
  const it = Object.assign(base("line", "ln", 0, 0, 0, 0), {
    kind: o.kind || "straight",
    stroke: o.stroke || "title",
    strokeWidth: o.strokeWidth || 5,
    dash: "solid",
    head: o.head || "none",
    tail: o.tail || "none",
    flipH: false,
    flipV: false,
    opacity: 1,
  });
  setLinePoints(it, { x: x1, y: y1 }, { x: x2, y: y2 });
  return it;
}

export function linePoints(it) {
  const a = { x: it.flipH ? it.x + it.w : it.x, y: it.flipV ? it.y + it.h : it.y };
  const b = { x: it.flipH ? it.x : it.x + it.w, y: it.flipV ? it.y : it.y + it.h };
  return [a, b];
}

export function setLinePoints(it, a, b) {
  it.x = Math.round(Math.min(a.x, b.x));
  it.y = Math.round(Math.min(a.y, b.y));
  it.w = Math.round(Math.abs(b.x - a.x));
  it.h = Math.round(Math.abs(b.y - a.y));
  it.flipH = a.x > b.x;
  it.flipV = a.y > b.y;
}

export function makeTable(rows, cols, x, y, w, o = {}) {
  const t = Object.assign(base("table", "tb", x, y, w, 0), {
    cols: Array.from({ length: cols }, () => 1 / cols),
    rows: Array.from({ length: rows }, () => ({
      h: 0,
      cells: Array.from({ length: cols }, () => emptyCell()),
    })),
    header: true,
    banded: true,
    look: o.look || "theme",
    border: null,
    style: textStyleDefaults({ align: "center" }),
  });
  return t;
}

export function emptyCell() {
  return { html: "", fill: null, align: null };
}

// Does this object hold typed text (and can it be edited like a text box)?
export function hasText(it) {
  return !!it && (it.type === "text" || it.type === "table" || (it.type === "shape" && canHoldText(it)));
}

// Tiny bars from layouts (like the gold line under a title) do not take text.
export function canHoldText(it) {
  return it.type === "shape" && it.w >= 40 && it.h >= 40;
}

// Calls fn(html, setHtml, cellKey) for every piece of text in an object.
export function eachText(it, fn) {
  if (it.type === "text" || it.type === "shape") {
    fn(it.html || "", (h) => (it.html = h), null);
  } else if (it.type === "table") {
    it.rows.forEach((row, r) =>
      row.cells.forEach((cell, c) => fn(cell.html || "", (h) => (cell.html = h), r + "-" + c)),
    );
  }
}

export function plainText(it) {
  const parts = [];
  eachText(it, (h) => parts.push(htmlToText(h)));
  return parts.join(" ");
}

// ---- geometry ----
const rad = (d) => (d * Math.PI) / 180;

export function center(it) {
  return { x: it.x + it.w / 2, y: it.y + it.h / 2 };
}

export function rotatePoint(p, c, deg) {
  const a = rad(deg),
    cos = Math.cos(a),
    sin = Math.sin(a),
    dx = p.x - c.x,
    dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}

// Axis aligned box around an object, after rotation. h may be the real (grown) height.
export function bbox(it, realH) {
  const h = realH || it.h;
  if (!it.rot || it.type === "line") return { x: it.x, y: it.y, w: it.w, h, r: it.x + it.w, b: it.y + h };
  const c = { x: it.x + it.w / 2, y: it.y + h / 2 };
  const pts = [
    { x: it.x, y: it.y },
    { x: it.x + it.w, y: it.y },
    { x: it.x + it.w, y: it.y + h },
    { x: it.x, y: it.y + h },
  ].map((p) => rotatePoint(p, c, it.rot));
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    r = Math.max(...xs),
    b = Math.max(...ys);
  return { x, y, w: r - x, h: b - y, r, b };
}

export function unionBox(boxes) {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x)),
    y = Math.min(...boxes.map((b) => b.y)),
    r = Math.max(...boxes.map((b) => b.r)),
    b = Math.max(...boxes.map((b) => b.b));
  return { x, y, w: r - x, h: b - y, r, b };
}

export function normRot(d) {
  d = Math.round(d * 10) / 10;
  d %= 360;
  if (d < 0) d += 360;
  return d === 360 ? 0 : d;
}

// Every asset (picture) id used in a deck.
export function deckAssets(deck) {
  const ids = new Set();
  if (deck.theme && deck.theme.logo && deck.theme.logo.asset) ids.add(deck.theme.logo.asset);
  for (const s of deck.slides) {
    for (const it of s.items) if (it.type === "image" && it.asset) ids.add(it.asset);
    if (s.background && s.background.asset) ids.add(s.background.asset);
  }
  return ids;
}
