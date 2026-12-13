// Arrange: layer order, align, distribute, group, rotate, flip and lock.
import { app, commit, currentSlide, itemById } from "../core/state.js";
import { deckSize, uid } from "../core/model.js";
import { bbox, linePoints, normRot, setLinePoints, unionBox } from "../core/items.js";
import { toast } from "../ui/dom.js";
import { realHeight } from "./ctx.js";
import { stopEditing } from "./editor.js";
import { renderSelection } from "./transform.js";

function chosen() {
  const slide = currentSlide();
  return app.sel.map((id) => itemById(id, slide)).filter(Boolean);
}
function needOne() {
  toast("پہلے کوئی چیز چنیں", "Select something first");
}
const done = () => commit(null, { canvas: true, thumb: currentSlide().id, ribbon: true });

// "front", "back", "forward", "backward"
export function order(where) {
  const slide = currentSlide();
  const ids = new Set(app.sel);
  if (!ids.size) return needOne();
  if (app.editing) stopEditing();
  const items = slide.items;
  if (where === "front")
    slide.items = items.filter((i) => !ids.has(i.id)).concat(items.filter((i) => ids.has(i.id)));
  else if (where === "back")
    slide.items = items.filter((i) => ids.has(i.id)).concat(items.filter((i) => !ids.has(i.id)));
  else if (where === "forward") {
    for (let i = items.length - 2; i >= 0; i--)
      if (ids.has(items[i].id) && !ids.has(items[i + 1].id))
        [items[i], items[i + 1]] = [items[i + 1], items[i]];
  } else if (where === "backward") {
    for (let i = 1; i < items.length; i++)
      if (ids.has(items[i].id) && !ids.has(items[i - 1].id))
        [items[i], items[i - 1]] = [items[i - 1], items[i]];
  }
  done();
}

function boxOf(it) {
  return bbox(it, realHeight(it));
}

function shift(it, dx, dy) {
  it.x = Math.round(it.x + dx);
  it.y = Math.round(it.y + dy);
}

// Align to the slide (one object) or to each other (several).
// mode: right, center, left, top, middle, bottom
export function align(mode) {
  const items = chosen().filter((i) => !i.locked);
  if (!items.length) return needOne();
  if (app.editing) stopEditing();
  const { w, h } = deckSize(app.deck);
  const ref = items.length === 1 ? { x: 0, y: 0, w, h, r: w, b: h } : unionBox(items.map(boxOf));
  // Groups move as one block.
  const blocks = new Map();
  for (const it of items) {
    const key = it.groupId && app.groupEdit !== it.groupId ? "g:" + it.groupId : it.id;
    if (!blocks.has(key)) blocks.set(key, []);
    blocks.get(key).push(it);
  }
  for (const list of blocks.values()) {
    const b = unionBox(list.map(boxOf));
    let dx = 0,
      dy = 0;
    if (mode === "right") dx = ref.r - b.r;
    if (mode === "left") dx = ref.x - b.x;
    if (mode === "center") dx = ref.x + ref.w / 2 - (b.x + b.w / 2);
    if (mode === "top") dy = ref.y - b.y;
    if (mode === "bottom") dy = ref.b - b.b;
    if (mode === "middle") dy = ref.y + ref.h / 2 - (b.y + b.h / 2);
    list.forEach((it) => shift(it, dx, dy));
  }
  done();
}

// Equal gaps between three or more objects. axis: "h" or "v"
export function distribute(axis) {
  const items = chosen().filter((i) => !i.locked);
  if (items.length < 3) return toast("کم از کم 3 چیزیں چنیں", "Select at least 3 objects");
  if (app.editing) stopEditing();
  const list = items.map((it) => ({ it, b: boxOf(it) }));
  if (axis === "h") {
    list.sort((p, q) => p.b.x - q.b.x);
    const total = list.reduce((s, p) => s + p.b.w, 0);
    const span = list[list.length - 1].b.r - list[0].b.x;
    const gap = (span - total) / (list.length - 1);
    let x = list[0].b.x;
    for (const p of list) {
      shift(p.it, x - p.b.x, 0);
      x += p.b.w + gap;
    }
  } else {
    list.sort((p, q) => p.b.y - q.b.y);
    const total = list.reduce((s, p) => s + p.b.h, 0);
    const span = list[list.length - 1].b.b - list[0].b.y;
    const gap = (span - total) / (list.length - 1);
    let y = list[0].b.y;
    for (const p of list) {
      shift(p.it, 0, y - p.b.y);
      y += p.b.h + gap;
    }
  }
  done();
}

export function canGroup() {
  const items = chosen();
  if (items.length < 2) return false;
  const g = items[0].groupId;
  return !(g && items.every((i) => i.groupId === g));
}
export function canUngroup() {
  return chosen().some((i) => i.groupId);
}

export function group() {
  const items = chosen();
  if (items.length < 2)
    return toast("جوڑنے کے لیے 2 یا زیادہ چیزیں چنیں", "Select 2 or more objects to group");
  if (app.editing) stopEditing();
  const gid = uid("g");
  items.forEach((i) => (i.groupId = gid));
  app.groupEdit = null;
  done();
  toast("ایک گروپ بن گیا", "Grouped");
}

export function ungroup() {
  const items = chosen();
  if (!items.some((i) => i.groupId)) return;
  if (app.editing) stopEditing();
  const gids = new Set(items.map((i) => i.groupId).filter(Boolean));
  currentSlide().items.forEach((i) => {
    if (gids.has(i.groupId)) i.groupId = null;
  });
  app.groupEdit = null;
  done();
  toast("گروپ الگ ہو گیا", "Ungrouped");
}

export function rotateBy(deg) {
  const items = chosen().filter((i) => !i.locked);
  if (!items.length) return needOne();
  if (app.editing) stopEditing();
  for (const it of items) {
    if (it.type === "line") {
      const [a, b] = linePoints(it);
      const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const r = (p) => {
        const rad = (deg * Math.PI) / 180;
        return {
          x: c.x + (p.x - c.x) * Math.cos(rad) - (p.y - c.y) * Math.sin(rad),
          y: c.y + (p.x - c.x) * Math.sin(rad) + (p.y - c.y) * Math.cos(rad),
        };
      };
      setLinePoints(it, r(a), r(b));
    } else it.rot = normRot((it.rot || 0) + deg);
  }
  done();
}

export function flip(axis) {
  const items = chosen().filter((i) => !i.locked);
  if (!items.length) return needOne();
  if (app.editing) stopEditing();
  for (const it of items) {
    if (it.type === "text" || it.type === "table") continue; // text would read backwards
    if (axis === "h") it.flipH = !it.flipH;
    else it.flipV = !it.flipV;
  }
  done();
}

export function toggleLock() {
  const items = chosen();
  if (!items.length) return needOne();
  if (app.editing) stopEditing();
  const lock = !items.every((i) => i.locked);
  items.forEach((i) => (i.locked = lock));
  done();
  renderSelection();
}
