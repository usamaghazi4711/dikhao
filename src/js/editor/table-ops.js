// Table rows, columns and moving between cells.
import { app, commit, currentSlide, itemById, selectedItems } from "../core/state.js";
import { emptyCell } from "../core/items.js";
import { toast } from "../ui/dom.js";
import { startEditing, stopEditing } from "./editor.js";

export function activeTable() {
  if (app.editing) {
    const it = itemById(app.editing);
    if (it && it.type === "table") return it;
  }
  const s = selectedItems();
  return s.length === 1 && s[0].type === "table" ? s[0] : null;
}

export function activeCell() {
  if (app.editCell) return app.editCell.split("-").map(Number);
  return null;
}

// wasEditing: the user was typing in a cell before the change, so put them back in a cell after it.
function finish(t, cell, wasEditing = app.editing === t.id) {
  const slide = currentSlide();
  if (app.editing === t.id) stopEditing();
  app.sel = [t.id];
  commit(null, { canvas: true, thumb: slide.id, ribbon: true });
  if (wasEditing && cell) requestAnimationFrame(() => startEditing(t.id, null, null, cell));
}

function where(t) {
  const c = activeCell();
  return c || [t.rows.length - 1, t.cols.length - 1];
}

function noTable() {
  toast("پہلے جدول چنیں", "Select a table first");
}

export function addRow(below = true) {
  const t = activeTable();
  if (!t) return noTable();
  const typing = app.editing === t.id;
  const [r, c] = where(t);
  if (app.editing === t.id) stopEditing();
  const at = below ? r + 1 : r;
  t.rows.splice(at, 0, { h: 0, cells: t.cols.map(() => emptyCell()) });
  t.h += 60;
  finish(t, at + "-" + c, typing);
}

// side: "right" or "left" (columns are counted from the right)
export function addColumn(side = "left") {
  const t = activeTable();
  if (!t) return noTable();
  const typing = app.editing === t.id;
  const [r, c] = where(t);
  if (app.editing === t.id) stopEditing();
  const at = side === "left" ? c + 1 : c;
  const n = t.cols.length;
  t.cols = t.cols.map((f) => (f * n) / (n + 1));
  t.cols.splice(at, 0, 1 / (n + 1));
  t.rows.forEach((row) => row.cells.splice(at, 0, emptyCell()));
  finish(t, r + "-" + at, typing);
}

export function deleteRow() {
  const t = activeTable();
  if (!t) return noTable();
  const typing = app.editing === t.id;
  if (t.rows.length <= 1) return toast("آخری قطار حذف نہیں ہو سکتی", "The last row cannot be deleted");
  const [r] = where(t);
  if (app.editing === t.id) stopEditing();
  t.rows.splice(r, 1);
  t.h = Math.max(60, t.h - 60);
  finish(t, Math.min(r, t.rows.length - 1) + "-0", typing);
}

export function deleteColumn() {
  const t = activeTable();
  if (!t) return noTable();
  const typing = app.editing === t.id;
  if (t.cols.length <= 1) return toast("آخری کالم حذف نہیں ہو سکتا", "The last column cannot be deleted");
  const [, c] = where(t);
  if (app.editing === t.id) stopEditing();
  const gone = t.cols[c];
  t.cols.splice(c, 1);
  t.cols = t.cols.map((f) => f / (1 - gone));
  t.rows.forEach((row) => row.cells.splice(c, 1));
  finish(t, "0-" + Math.min(c, t.cols.length - 1), typing);
}

export function equalColumns() {
  const t = activeTable();
  if (!t) return noTable();
  t.cols = t.cols.map(() => 1 / t.cols.length);
  finish(t, app.editCell);
}

export function setTableFlag(key, value) {
  const t = activeTable();
  if (!t) return noTable();
  t[key] = value;
  finish(t, app.editCell);
}

// Fill colour for the cell being typed in, or the whole table body if none.
export function setCellFill(color) {
  const t = activeTable();
  if (!t) return noTable();
  const c = activeCell();
  if (c) t.rows[c[0]].cells[c[1]].fill = color;
  else t.rows.forEach((row) => row.cells.forEach((cell) => (cell.fill = color)));
  finish(t, app.editCell);
}

// Tab and Shift+Tab move between cells. Tab in the last cell adds a row.
export function moveCell(step) {
  const t = activeTable();
  const c = activeCell();
  if (!t || !c) return false;
  const cols = t.cols.length;
  let n = c[0] * cols + c[1] + step;
  if (n < 0) return true;
  if (n >= t.rows.length * cols) {
    stopEditing();
    t.rows.push({ h: 0, cells: t.cols.map(() => emptyCell()) });
    t.h += 60;
    commit(null, { canvas: true, thumb: currentSlide().id });
    startEditing(t.id, null, null, t.rows.length - 1 + "-0");
    return true;
  }
  stopEditing();
  startEditing(t.id, null, null, Math.floor(n / cols) + "-" + (n % cols));
  return true;
}
