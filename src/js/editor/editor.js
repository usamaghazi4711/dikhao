// The editor screen: top bar, ribbon, slide panel, canvas, notes and status bar.
// Stage (b) adds pictures, shapes, lines, tables, icons, transforms, clipboard and drag and drop.
import { storageMode } from "../core/store.js";
import { PX_PER_PT, deckSize, deckTheme } from "../core/model.js";
import { debounce, el, icon, label, showMenu, toast } from "../ui/dom.js";
import {
  addSlide,
  addTextBox,
  app,
  cloneWithGroups,
  commit,
  currentSlide,
  deleteSelected,
  deleteSlide,
  duplicateSelected,
  duplicateSlide,
  emit,
  flushSave,
  goToSlide,
  itemById,
  nudge,
  on,
  redo,
  selectedItems,
  setLayout,
  slideIndex,
  undo,
} from "../core/state.js";
import { isDarkSlide, renderItem, renderSlide, textStyle } from "../render/slide.js";
import { shapeTextInset } from "../render/shapes.js";
import { clearSavedRange, editingEl, syncEditing, toggleStyle } from "./format.js";
import { PHONETIC_KEYS, normalizeDigits } from "../urdu/roman.js";
import { setTypingMode, toggleEnglish, typing } from "../urdu/typing.js";
import { initPanel, markActiveThumb, refreshThumb, renderPanel } from "./panel.js";
import { layoutPicker } from "./layout-picker.js";
import { initRibbon, refreshRibbon, renderTabs, setActiveTab } from "./ribbon.js";
import { openFind } from "./find.js";
import { openHelp } from "./help.js";
import { stopVoice } from "./voice.js";
import { ctx, clientToSlide, itemNode } from "./ctx.js";
import { clearSelection, onStagePointerDown, renderSelection, selectOnly } from "./transform.js";
import { canGroup, group, order, toggleLock, ungroup } from "./arrange.js";
import {
  changeShapeGallery,
  fillPlaceholder,
  iconPicker,
  insertPicturePicked,
  insertPictures,
  pickForPlaceholder,
  replacePicture,
  shapesGallery,
} from "./insert.js";
import { addColumn, addRow, deleteColumn, deleteRow, moveCell } from "./table-ops.js";
import { canHoldText, hasText, plainText } from "../core/items.js";
import { onAssetLoaded } from "../core/assets.js";
import { drawBadges, present } from "./show-tab.js";
import { showActive } from "../present/show.js";

var editorRoot = null,
  navigateTo = (hash) => window.dispatchEvent(new CustomEvent("dikhao:navigate", { detail: hash })),
  notesEl = null,
  statusEl = null,
  titleInput = null,
  savePill = null,
  resizeObs = null,
  clipboard = [], // copied objects, kept in memory as a fallback
  clipText = "",
  refreshThumbSoon = debounce((id) => refreshThumb(id), 250);

// ---------------- shell ----------------
function renderEditor(root) {
  editorRoot = root;
  editorRoot.innerHTML = "";
  titleInput = el("input", {
    class: "deck-title",
    type: "text",
    value: app.deck.title,
    "aria-label": "پیشکش کا نام · Deck name",
    dir: "auto",
    maxlength: "120",
  });
  titleInput.addEventListener("input", () => {
    app.deck.title = titleInput.value;
    commit("title", {});
    document.title = `${app.deck.title || "دکھاؤ"} · Dikhao`;
  });
  titleInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") (e.preventDefault(), titleInput.blur());
  });
  savePill = el("div", { class: "save-pill", role: "status" });
  const homeBtn = el(
    "button",
    { class: "icon-btn", type: "button", title: "شروع کا صفحہ · Start screen" },
    icon("house", 20),
  );
  homeBtn.addEventListener("click", () => navigateTo(""));
  const helpBtn = el(
    "button",
    { class: "icon-btn", type: "button", title: "رہنمائی · Help" },
    icon("circle-help", 20),
  );
  helpBtn.addEventListener("click", () => openHelp("start"));
  const playBtn = el(
    "button",
    { class: "btn btn-play", type: "button", title: "پیش کریں · Present (F5)" },
    icon("play", 16),
    label("پیش کریں", "Present"),
  );
  playBtn.addEventListener("click", () => present(true));
  const top = el(
    "header",
    { class: "topbar" },
    el(
      "div",
      { class: "brand" },
      homeBtn,
      el("span", { class: "brand-ur" }, "دکھاؤ"),
      el("span", { class: "brand-en", dir: "ltr" }, "Dikhao"),
      el("span", { class: "beta" }, "Beta"),
    ),
    renderTabs(),
    el("div", { class: "top-end" }, titleInput, savePill, playBtn, helpBtn),
  );
  const ribbon = el("div", { class: "ribbon" });
  const panel = el("aside", { class: "panel", "aria-label": "سلائیڈیں · Slides" });
  ctx.stage = el("div", { class: "stage" });
  ctx.scaler = el("div", { class: "scaler" });
  ctx.stage.appendChild(el("div", { class: "stage-center" }, el("div", { class: "holder" }, ctx.scaler)));
  notesEl = el("textarea", {
    class: "notes-input",
    dir: "rtl",
    placeholder:
      "یہاں نوٹس لکھیں جو پیشکش کے دوران صرف آپ کو نظر آئیں گے · Notes only you will see while presenting",
    "aria-label": "مقرر کے نوٹس · Speaker notes",
  });
  notesEl.addEventListener("input", () => {
    const s = currentSlide();
    s.notes = normalizeDigits(notesEl.value);
    commit("notes:" + s.id, {});
  });
  const notesHead = el(
    "button",
    { class: "notes-head", type: "button" },
    icon("notebook-pen", 15),
    label("مقرر کے نوٹس", "Speaker notes"),
    icon("chevron-down", 14),
  );
  notesHead.addEventListener("click", () => {
    app.notesOpen = !app.notesOpen;
    emit("notes");
  });
  const notes = el("section", { class: "notes" }, notesHead, notesEl);
  statusEl = el("footer", { class: "statusbar" });
  editorRoot.appendChild(
    el(
      "div",
      { class: "editor" + (app.notesOpen ? "" : " notes-closed") },
      top,
      ribbon,
      el("div", { class: "workspace" }, panel, el("main", { class: "main" }, ctx.stage, notes)),
      statusEl,
    ),
  );
  initRibbon(ribbon);
  initPanel(panel);
  renderPanel();
  renderCanvas();
  renderStatus();
  renderSavePill();
  notesEl.value = currentSlide().notes || "";
  document.title = `${app.deck.title || "دکھاؤ"} · Dikhao`;

  ctx.stage.addEventListener("pointerdown", onStagePointerDown);
  ctx.stage.addEventListener("dblclick", onStageDblClick);
  ctx.stage.addEventListener("contextmenu", onStageContextMenu);
  ctx.stage.addEventListener("dragover", onDragOver);
  ctx.stage.addEventListener("dragleave", onDragLeave);
  ctx.stage.addEventListener("drop", onDrop);
  // Typing events bubble up from whichever box is being edited.
  ctx.scaler.addEventListener("input", onSlideInput);
  ctx.scaler.addEventListener("keyup", () => refreshRibbon());
  ctx.scaler.addEventListener("mouseup", () => setTimeout(refreshRibbon, 0));
  ctx.scaler.addEventListener("beforeinput", (e) => {
    if (e.inputType === "historyUndo") (e.preventDefault(), undoAction());
    if (e.inputType === "historyRedo") (e.preventDefault(), redoAction());
  });
  if (resizeObs) resizeObs.disconnect();
  resizeObs = new ResizeObserver(() => fitStage());
  resizeObs.observe(ctx.stage);
}

function leaveEditor() {
  if (resizeObs) resizeObs.disconnect();
  resizeObs = null;
  stopVoice();
}

on("change", (e) => {
  if (app.view !== "editor" || !editorRoot) return;
  const s = currentSlide();
  if (e.canvas) renderCanvas();
  else if (e.restyle || e.lineHeight) restyleItem(e.restyle || e.lineHeight);
  if (e.panel) renderPanel();
  else if (e.panelSel) markActiveThumb();
  if (e.thumb) refreshThumbSoon(e.thumb);
  if (e.canvas && !e.panel && s) refreshThumbSoon(s.id);
  if (e.title && titleInput) titleInput.value = app.deck.title;
  if (notesEl && document.activeElement !== notesEl) notesEl.value = (s && s.notes) || "";
  if (e.canvas || e.panelSel) notesEl.value = (s && s.notes) || "";
  refreshRibbon();
  renderStatus();
  renderSelection();
});
on("save", () => renderSavePill());
on("notes", () => {
  if (editorRoot) editorRoot.querySelector(".editor").classList.toggle("notes-closed", !app.notesOpen);
  refreshRibbon();
  setTimeout(fitStage, 0);
});
typing.onChange = () => {
  renderStatus();
  refreshRibbon();
};
// When a picture finishes loading from storage, redraw what shows it.
const redrawForAssets = debounce(() => {
  if (app.view !== "editor" || !editorRoot) return;
  if (!app.editing) renderCanvas();
  renderPanel();
}, 120);
onAssetLoaded(() => redrawForAssets());

function renderSavePill() {
  if (!savePill) return;
  savePill.innerHTML = "";
  savePill.className = "save-pill " + app.save;
  if (app.save === "saving") savePill.append(icon("loader", 14), label("محفوظ ہو رہا ہے", "Saving"));
  else if (app.save === "error")
    savePill.append(icon("triangle-alert", 14), label("محفوظ نہیں ہوا", "Not saved"));
  else savePill.append(icon("check", 14), label("محفوظ", "Saved"));
  savePill.title =
    storageMode() === "memory"
      ? "یہ براؤزر ڈیوائس پر محفوظ کرنے نہیں دے رہا · This browser is not allowing saving on the device"
      : "اس ڈیوائس پر محفوظ · Saved on this device";
}

function renderStatus() {
  if (!statusEl || !app.deck) return;
  const n = slideIndex() + 1,
    total = app.deck.slides.length,
    hidden = app.deck.slides.filter((s) => s.hidden).length;
  const mode =
    typing.mode === "off"
      ? ["عام کی بورڈ", "System keyboard"]
      : typing.english
        ? ["انگریزی", "English (F2 for Urdu)"]
        : typing.mode === "roman"
          ? ["رومن سے اردو", "Roman to Urdu (F2 for English)"]
          : ["اردو فونیٹک", "Phonetic Urdu (F2 for English)"];
  const modeBtn = el(
    "button",
    {
      class: "status-mode" + (typing.english ? " en-on" : ""),
      type: "button",
      title: "ٹائپنگ بدلیں · Change typing",
    },
    icon("languages", 14),
    label(mode[0], mode[1]),
  );
  modeBtn.addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    showMenu(r.left, r.top - 170, [
      {
        ur: "رومن سے اردو",
        en: "Roman Urdu: salam → سلام",
        checked: typing.mode === "roman",
        icon: typing.mode === "roman" ? "check" : null,
        action: () => setTypingMode("roman"),
      },
      {
        ur: "اردو فونیٹک کی بورڈ",
        en: "Phonetic keyboard",
        checked: typing.mode === "phonetic",
        icon: typing.mode === "phonetic" ? "check" : null,
        action: () => setTypingMode("phonetic"),
      },
      {
        ur: "عام کی بورڈ",
        en: "System keyboard",
        checked: typing.mode === "off",
        icon: typing.mode === "off" ? "check" : null,
        action: () => setTypingMode("off"),
      },
      "-",
      {
        ur: "انگریزی / اردو",
        en: "Switch English and Urdu",
        kbd: "F2",
        disabled: typing.mode === "off",
        action: () => toggleEnglish(),
      },
    ]);
  });
  const sel = selectedItems();
  statusEl.innerHTML = "";
  statusEl.append(
    ...[
      el("span", { class: "status-item" }, label(`سلائیڈ ${n} از ${total}`, `Slide ${n} of ${total}`)),
      hidden
        ? el("span", { class: "status-item muted" }, label(`${hidden} چھپی ہوئی`, `${hidden} hidden`))
        : null,
      sel.length > 1
        ? el(
            "span",
            { class: "status-item muted" },
            label(`${sel.length} چیزیں چنی ہیں`, `${sel.length} selected`),
          )
        : null,
      app.groupEdit
        ? el("span", { class: "status-item muted" }, label("گروپ کے اندر", "Inside group (Esc to leave)"))
        : null,
      el("span", { class: "status-gap" }),
      modeBtn,
      storageMode() === "memory"
        ? el(
            "span",
            { class: "status-item device warn" },
            icon("triangle-alert", 13),
            label("ڈیوائس پر محفوظ نہیں ہو رہا", "Not saving on this device"),
          )
        : el(
            "span",
            { class: "status-item muted device" },
            icon("hard-drive", 13),
            label("اس ڈیوائس پر محفوظ", "Saved on this device"),
          ),
    ].filter(Boolean),
  );
}

// ---------------- canvas ----------------
function fitStage() {
  if (!ctx.stage || !app.deck) return;
  const { w, h } = deckSize(app.deck);
  const pad = window.innerWidth < 700 ? 12 : 28;
  const aw = ctx.stage.clientWidth - pad * 2,
    ah = ctx.stage.clientHeight - pad * 2;
  ctx.zoom = Math.max(0.05, Math.min(aw / w, ah / h));
  const holder = ctx.scaler.parentElement;
  holder.style.width = Math.round(w * ctx.zoom) + "px";
  holder.style.height = Math.round(h * ctx.zoom) + "px";
  ctx.scaler.style.width = w + "px";
  ctx.scaler.style.height = h + "px";
  ctx.scaler.style.transform = `scale(${ctx.zoom})`;
  ctx.scaler.style.setProperty("--inv", String(1 / ctx.zoom));
  renderSelection();
}

function renderCanvas() {
  if (!ctx.scaler || !app.deck) return;
  const slide = currentSlide(),
    editing = app.editing,
    cell = app.editCell;
  ctx.scaler.innerHTML = "";
  ctx.slide = renderSlide(app.deck, slide, { mode: "edit" });
  ctx.sel = el("div", { class: "sel-layer" });
  ctx.scaler.append(ctx.slide, ctx.sel);
  const holder = ctx.scaler.parentElement;
  holder.querySelectorAll(".hidden-badge").forEach((b) => b.remove());
  if (slide.hidden)
    holder.appendChild(
      el(
        "div",
        { class: "hidden-badge" },
        icon("eye-off", 16),
        label("یہ سلائیڈ پیشکش میں نہیں دکھائی جائے گی", "This slide is hidden when presenting"),
      ),
    );
  fitStage();
  growShapesToText();
  drawBadges();
  if (editing && itemById(editing)) {
    app.editing = null;
    startEditing(editing, null, null, cell);
  }
}

// Update the look of the box being typed in, without redrawing (keeps the caret).
function restyleItem(id) {
  const it = itemById(id);
  const node = itemNode(id);
  if (!it || !node || !hasText(it)) return;
  const st = textStyle(deckTheme(app.deck), it, isDarkSlide(currentSlide()));
  const apply = (txt, s) =>
    Object.assign(txt.style, {
      fontFamily: s.fontCss,
      fontSize: (s.size * PX_PER_PT).toFixed(2) + "px",
      color: s.color,
      lineHeight: String(s.lh),
      fontWeight: s.bold ? "700" : "400",
      fontStyle: s.italic ? "italic" : "normal",
      textDecorationLine: s.underline ? "underline" : "none",
      textAlign: s.align,
    });
  if (it.type === "table") {
    const txt = editingEl();
    if (txt && app.editing === id && app.editCell) {
      const [r, c] = app.editCell.split("-").map(Number);
      const cell = it.rows[r].cells[c];
      txt.style.textAlign = cell.align || st.align;
      const td = txt.closest("td");
      if (td) td.style.verticalAlign = cell.valign || it.style.valign || "middle";
    }
    return;
  }
  const txt = node.querySelector(".txt");
  if (!txt) return;
  apply(txt, st);
  const holder = it.type === "shape" ? node.querySelector(".shape-text") : node;
  holder.classList.remove("v-top", "v-middle", "v-bottom");
  holder.classList.add("v-" + st.valign);
}

// Boxes like rectangles grow taller when the text needs room. Other shapes (stars, circles, arrows)
// grow evenly so they keep their look. Nastaliq is never cut, and the shape stays on the slide.
const GROW_TALLER = new Set([
  "rect",
  "round",
  "bubble",
  "banner",
  "wave",
  "frame",
  "tag",
  "parallelogram",
  "trapezoid",
  "cloud",
  "thought",
]);

function fitShapeToText(it, quiet = false) {
  if (!it || it.type !== "shape") return;
  const node = itemNode(it.id);
  const holder = node && node.querySelector(".shape-text");
  const txt = holder && holder.querySelector(".txt");
  if (!txt || !txt.textContent.trim()) return;
  const [l, t, r, b] = shapeTextInset(it.shape);
  const fits = () => txt.offsetHeight <= holder.clientHeight + 1;
  if (fits()) return;
  const { w: W, h: H } = deckSize(app.deck);
  const c = { x: it.x + it.w / 2, y: it.y + it.h / 2 };
  let w = it.w,
    h = it.h;
  if (GROW_TALLER.has(it.shape)) {
    h = Math.min(H, Math.ceil(txt.offsetHeight / Math.max(0.2, 1 - t - b)) + 2);
  } else {
    // Find the smallest even growth that fits (a few quick measurements).
    const maxScale = Math.max(1, Math.min(W / it.w, H / it.h));
    const tryScale = (k) => {
      node.style.width = it.w * k + "px";
      node.style.height = it.h * k + "px";
      return fits();
    };
    let lo = 1,
      hi = Math.min(maxScale, 1.25);
    while (!tryScale(hi) && hi < maxScale) hi = Math.min(maxScale, hi * 1.3);
    for (let n = 0; n < 7; n++) {
      const mid = (lo + hi) / 2;
      if (tryScale(mid)) hi = mid;
      else lo = mid;
    }
    w = Math.round(it.w * hi);
    h = Math.round(it.h * hi);
  }
  if (w === it.w && h === it.h) return;
  it.w = w;
  it.h = h;
  // Grow around the middle, then keep it on the slide.
  it.x = Math.round(Math.max(0, Math.min(W - w, c.x - w / 2)));
  it.y = Math.round(Math.max(0, Math.min(H - h, c.y - h / 2)));
  Object.assign(node.style, { left: it.x + "px", top: it.y + "px", width: w + "px", height: h + "px" });
  const fresh = renderItem(deckTheme(app.deck), it, isDarkSlide(currentSlide()), "edit");
  const oldSvg = node.querySelector("svg.shape-svg"),
    newSvg = fresh && fresh.querySelector("svg.shape-svg");
  if (oldSvg && newSvg) oldSvg.replaceWith(newSvg);
  if (!quiet) commit("type:" + it.id, { thumb: currentSlide().id });
}

// After a redraw (for example a new outline or a smaller font), make sure no shape cuts its text.
function growShapesToText() {
  const slide = currentSlide();
  let grew = false;
  for (const it of slide.items) {
    if (it.type !== "shape" || !it.html || !it.user) continue;
    const before = it.h;
    fitShapeToText(it, true);
    if (it.h !== before) grew = true;
  }
  if (grew) {
    renderSelection();
    commit("fit-text", { thumb: slide.id });
  }
}

function onSlideInput(e) {
  const node = e.target.closest && e.target.closest(".item");
  if (!node || node.dataset.id !== app.editing) return;
  syncEditing();
  const it = itemById(app.editing);
  if (it && it.type === "text") {
    const empty = !e.target.textContent.replace(/​/g, "").trim();
    node.classList.toggle("empty", empty);
  }
  if (it && it.type === "shape") {
    node.classList.toggle("empty", !e.target.textContent.trim());
    fitShapeToText(it);
  }
  renderSelection();
}

function caretFromPoint(x, y) {
  if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    if (!p) return null;
    const r = document.createRange();
    r.setStart(p.offsetNode, p.offset);
    r.collapse(true);
    return r;
  }
  return null;
}

function caretToEnd(txt) {
  const r = document.createRange(),
    last = txt.querySelector("li:last-child, p:last-child") || txt;
  r.selectNodeContents(last);
  r.collapse(false);
  const s = window.getSelection();
  s.removeAllRanges();
  s.addRange(r);
}

// Start typing in a text box, a shape, or a table cell (cellKey "row-col").
function startEditing(id, x, y, cellKey) {
  const it = itemById(id);
  if (!it || it.locked || !hasText(it)) return;
  if (app.editing && (app.editing !== id || (cellKey && cellKey !== app.editCell))) stopEditing();
  const node = itemNode(id);
  if (!node) return;
  let txt;
  if (it.type === "table") {
    if (!cellKey && x != null) {
      const hit = document.elementFromPoint(x, y);
      const td = hit && hit.closest && hit.closest("td[data-cell]");
      if (td && node.contains(td)) cellKey = td.dataset.cell;
    }
    cellKey = cellKey || "0-0";
    txt = node.querySelector(`td[data-cell="${cellKey}"] .txt`);
    app.editCell = cellKey;
  } else {
    app.editCell = null;
    txt = node.querySelector(".txt");
  }
  if (!txt) return;
  app.editing = id;
  app.sel = [id];
  clearSavedRange();
  node.classList.add("editing");
  txt.contentEditable = "true";
  if (!txt.innerHTML.trim() || txt.innerHTML === "<br>") txt.innerHTML = "<p><br></p>";
  txt.focus({ preventScroll: true });
  let placed = false;
  if (x != null) {
    const r = caretFromPoint(x, y);
    if (r && txt.contains(r.startContainer)) {
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      placed = true;
    }
  }
  if (!placed) caretToEnd(txt);
  renderSelection();
  refreshRibbon();
}

function editItem(id) {
  startEditing(id);
}

function stopEditing() {
  if (!app.editing) return;
  syncEditing();
  const id = app.editing;
  app.editing = null;
  app.editCell = null;
  const node = itemNode(id);
  if (node) {
    node.querySelectorAll('.txt[contenteditable="true"]').forEach((t) => (t.contentEditable = "false"));
    node.classList.remove("editing");
  }
  window.getSelection().removeAllRanges();
  renderCanvas();
  refreshRibbon();
}

// ---------------- mouse ----------------
function onStageDblClick(e) {
  const node = e.target.closest(".slide .item");
  if (!node) return;
  const it = itemById(node.dataset.id);
  if (!it) return;
  if (it.groupId && app.groupEdit !== it.groupId) {
    app.groupEdit = it.groupId;
    selectOnly([it.id]);
  }
  if (hasText(it) && app.editing !== it.id) return startEditing(it.id, e.clientX, e.clientY);
  if (it.type === "image") return setActiveTab("format");
  if (it.type === "icon")
    return iconPicker(
      fakeAnchor(e.clientX, e.clientY),
      (n) => ((it.name = n), commit(null, { canvas: true, thumb: currentSlide().id })),
    );
  if (it.type === "placeholder") return pickForPlaceholder(it.id);
}

function fakeAnchor(x, y) {
  return { getBoundingClientRect: () => ({ left: x, right: x, top: y, bottom: y }) };
}

function onStageContextMenu(e) {
  e.preventDefault();
  const node = e.target.closest(".slide .item");
  if (node) {
    const id = node.dataset.id;
    if (!app.sel.includes(id)) {
      if (app.editing && app.editing !== id) stopEditing();
      selectOnly([id]);
    }
    const it = itemById(id);
    const many = app.sel.length > 1;
    const anchor = fakeAnchor(e.clientX, e.clientY);
    const tableItems =
      it.type === "table" && !many
        ? [
            "-",
            {
              ur: "اوپر قطار",
              en: "Insert row above",
              icon: "between-vertical-start",
              action: () => addRow(false),
            },
            { ur: "نیچے قطار", en: "Insert row below", icon: "rows-3", action: () => addRow(true) },
            {
              ur: "دائیں کالم",
              en: "Insert column right",
              icon: "between-horizontal-end",
              action: () => addColumn("right"),
            },
            {
              ur: "بائیں کالم",
              en: "Insert column left",
              icon: "columns-3",
              action: () => addColumn("left"),
            },
            { ur: "قطار حذف کریں", en: "Delete row", icon: "list-minus", action: () => deleteRow() },
            { ur: "کالم حذف کریں", en: "Delete column", icon: "slash", action: () => deleteColumn() },
          ]
        : [];
    showMenu(e.clientX, e.clientY, [
      hasText(it) && !many && app.editing !== id
        ? { ur: "متن لکھیں", en: "Edit text", icon: "pencil", kbd: "Enter", action: () => startEditing(id) }
        : null,
      app.editing === id
        ? { ur: "لکھنا ختم کریں", en: "Done typing", icon: "check", kbd: "Esc", action: () => stopEditing() }
        : null,
      { ur: "کاٹیں", en: "Cut", icon: "scissors", kbd: "Ctrl+X", action: () => copyItems(true) },
      { ur: "کاپی", en: "Copy", icon: "clipboard-copy", kbd: "Ctrl+C", action: () => copyItems(false) },
      clipboard.length
        ? {
            ur: "چسپاں کریں",
            en: "Paste",
            icon: "clipboard-paste",
            kbd: "Ctrl+V",
            action: () => pasteItems(clipboard),
          }
        : null,
      {
        ur: "نقل بنائیں",
        en: "Duplicate",
        icon: "copy-plus",
        kbd: "Ctrl+D",
        action: () => (stopEditing(), duplicateSelected()),
      },
      it.type === "image" && !many ? "-" : null,
      it.type === "image" && !many
        ? { ur: "تصویر بدلیں", en: "Replace picture", icon: "image-up", action: () => replacePicture(id) }
        : null,
      it.type === "image" && !many
        ? { ur: "کاٹیں اور فٹ کریں", en: "Crop and fit", icon: "crop", action: () => setActiveTab("format") }
        : null,
      it.type === "shape" && !many
        ? {
            ur: "شکل بدلیں",
            en: "Change shape",
            icon: "shapes",
            action: () =>
              changeShapeGallery(
                anchor,
                (s) => ((it.shape = s), commit(null, { canvas: true, thumb: currentSlide().id })),
              ),
          }
        : null,
      it.type === "icon" && !many
        ? {
            ur: "آئیکن بدلیں",
            en: "Change icon",
            icon: "smile-plus",
            action: () =>
              iconPicker(
                anchor,
                (n) => ((it.name = n), commit(null, { canvas: true, thumb: currentSlide().id })),
              ),
          }
        : null,
      ...tableItems,
      "-",
      { ur: "سب سے آگے", en: "Bring to front", icon: "bring-to-front", action: () => order("front") },
      { ur: "سب سے پیچھے", en: "Send to back", icon: "send-to-back", action: () => order("back") },
      many && canGroup()
        ? { ur: "جوڑیں", en: "Group", icon: "group", kbd: "Ctrl+G", action: () => group() }
        : null,
      it.groupId
        ? { ur: "الگ کریں", en: "Ungroup", icon: "ungroup", kbd: "Ctrl+Shift+G", action: () => ungroup() }
        : null,
      {
        ur: it.locked ? "تالا کھولیں" : "تالا لگائیں",
        en: it.locked ? "Unlock" : "Lock",
        icon: it.locked ? "lock-open" : "lock",
        action: () => toggleLock(),
      },
      { ur: "مزید ترتیب", en: "More arrange options", icon: "layers", action: () => setActiveTab("format") },
      "-",
      {
        ur: "حذف کریں",
        en: "Delete",
        icon: "trash-2",
        kbd: "Del",
        danger: true,
        disabled: it.locked && !many,
        action: () => (stopEditing(), deleteSelected()),
      },
    ]);
    return;
  }
  if (app.editing) stopEditing();
  showMenu(e.clientX, e.clientY, [
    clipboard.length
      ? {
          ur: "چسپاں کریں",
          en: "Paste",
          icon: "clipboard-paste",
          kbd: "Ctrl+V",
          action: () => pasteItems(clipboard),
        }
      : null,
    {
      ur: "ٹیکسٹ باکس",
      en: "Add text box",
      icon: "type",
      action: () => {
        const t = addTextBox();
        requestAnimationFrame(() => startEditing(t.id));
      },
    },
    { ur: "تصویر", en: "Insert picture", icon: "image-plus", action: () => insertPicturePicked() },
    {
      ur: "اشکال اور تیر",
      en: "Shapes and arrows",
      icon: "shapes",
      action: () => shapesGallery(fakeAnchor(e.clientX, e.clientY)),
    },
    {
      ur: "ترتیب بدلیں",
      en: "Layout",
      icon: "layout-template",
      action: () => layoutPicker(null, (l) => setLayout(l), currentSlide().layout, e.clientX, e.clientY),
    },
    "-",
    { ur: "نئی سلائیڈ", en: "New slide", icon: "plus", kbd: "Ctrl+M", action: () => addSlide() },
    { ur: "سلائیڈ کی نقل", en: "Duplicate slide", icon: "copy", action: () => duplicateSlide() },
    { ur: "سلائیڈ حذف کریں", en: "Delete slide", icon: "trash-2", danger: true, action: () => deleteSlide() },
  ]);
}

// ---------------- clipboard ----------------
const CLIP_TYPE = "application/x-dikhao+json";

function isField(t) {
  return (
    !!t &&
    !!t.closest &&
    (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") &&
    !t.closest(".stage")
  );
}
function canUseBoxes(e) {
  return (
    app.view === "editor" &&
    editorRoot &&
    !app.editing &&
    !document.querySelector(".modal-back") &&
    !isField(e.target) &&
    !isField(document.activeElement)
  );
}

function copyItems(cut, ev) {
  if (app.editing) stopEditing();
  const items = selectedItems();
  if (!items.length) return false;
  clipboard = items.map((i) => JSON.parse(JSON.stringify(i)));
  clipText = items.map(plainText).filter(Boolean).join("\n") || " ";
  if (ev && ev.clipboardData) {
    ev.clipboardData.setData("text/plain", clipText);
    try {
      ev.clipboardData.setData(CLIP_TYPE, JSON.stringify({ v: 1, items: clipboard }));
    } catch {}
  }
  if (cut) {
    deleteSelected();
    toast("کاٹ لیا", "Cut");
  } else toast("کاپی ہو گیا", "Copied");
  return true;
}

function pasteItems(list) {
  if (!list || !list.length) return;
  if (app.editing) stopEditing();
  const slide = currentSlide();
  const clones = cloneWithGroups(list).map((c) => {
    // Step down a little if pasting onto the same spot as the original.
    if (slide.items.some((i) => i.x === c.x && i.y === c.y)) ((c.x += 20), (c.y += 20));
    c.locked = false;
    return c;
  });
  slide.items.push(...clones);
  clipboard = clones.map((c) => JSON.parse(JSON.stringify(c)));
  app.sel = clones.map((c) => c.id);
  app.groupEdit = null;
  commit(null, { canvas: true, thumb: slide.id, ribbon: true });
}

function pasteText(text) {
  const t = normalizeDigits(text.replace(/\r\n?/g, "\n")).trim();
  if (!t) return;
  const html = t
    .split("\n")
    .map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;") || "<br>"}</p>`)
    .join("");
  const box = addTextBox(html);
  selectOnly([box.id]);
}

document.addEventListener("copy", (e) => {
  if (!canUseBoxes(e) || !app.sel.length) return;
  e.preventDefault();
  copyItems(false, e);
});
document.addEventListener("cut", (e) => {
  if (!canUseBoxes(e) || !app.sel.length) return;
  e.preventDefault();
  copyItems(true, e);
});
document.addEventListener("paste", (e) => {
  if (app.view !== "editor" || !editorRoot || document.querySelector(".modal-back")) return;
  if (isField(e.target)) return;
  const dt = e.clipboardData;
  if (!dt) return;
  const files = Array.from(dt.files || []).filter((f) => /^image\//.test(f.type));
  if (!files.length && dt.items)
    for (const it of Array.from(dt.items))
      if (it.kind === "file" && /^image\//.test(it.type)) files.push(it.getAsFile());
  if (files.length) {
    e.preventDefault();
    if (app.editing) stopEditing();
    insertPictures(files.filter(Boolean));
    return;
  }
  if (app.editing) return; // typing a box: the Urdu typing helper pastes the text
  e.preventDefault();
  let data = null;
  try {
    data = dt.getData(CLIP_TYPE);
  } catch {}
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (parsed && Array.isArray(parsed.items)) return pasteItems(parsed.items);
    } catch {}
  }
  const text = dt.getData("text/plain");
  if (clipboard.length && (!text || text === clipText)) return pasteItems(clipboard);
  if (text) pasteText(text);
});

// ---------------- drag and drop pictures ----------------
function hasFiles(e) {
  return e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
}
function onDragOver(e) {
  if (!hasFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
  ctx.stage.classList.add("drop-on");
}
function onDragLeave(e) {
  if (!ctx.stage.contains(e.relatedTarget)) ctx.stage.classList.remove("drop-on");
}
function onDrop(e) {
  if (!hasFiles(e)) return;
  e.preventDefault();
  ctx.stage.classList.remove("drop-on");
  const files = Array.from(e.dataTransfer.files || []);
  const ph = e.target.closest && e.target.closest(".item-placeholder");
  if (ph && files.length === 1) return fillPlaceholder(ph.dataset.id, files[0]);
  insertPictures(files, clientToSlide(e.clientX, e.clientY));
}
// Stop the browser from opening a dropped file and leaving the app.
window.addEventListener("dragover", (e) => hasFiles(e) && e.preventDefault());
window.addEventListener("drop", (e) => hasFiles(e) && e.preventDefault());

// ---------------- keyboard ----------------
function undoAction() {
  if (app.editing) syncEditing();
  undo();
}
function redoAction() {
  if (app.editing) syncEditing();
  redo();
}

// Selecting the next object with Tab, like PowerPoint.
function cycleSelection(step) {
  const items = currentSlide().items.filter((i) => i.type !== "placeholder");
  if (!items.length) return;
  const cur = items.findIndex((i) => i.id === app.sel[app.sel.length - 1]);
  const next = items[(cur + step + items.length) % items.length];
  selectOnly([next.id]);
}

function onEditorKeydown(e) {
  if (app.view !== "editor" || document.querySelector(".modal-back") || showActive()) return;
  if (e.key === "F5" && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    if (app.editing) stopEditing();
    return present(e.shiftKey);
  }
  const t = e.target,
    inField = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT"),
    mod = e.ctrlKey || e.metaKey,
    k = e.key.toLowerCase();
  if (mod && !e.altKey) {
    if (k === "z" && !e.shiftKey) return (e.preventDefault(), undoAction());
    if (k === "y" || (k === "z" && e.shiftKey)) return (e.preventDefault(), redoAction());
    if (k === "s") {
      e.preventDefault();
      flushSave();
      toast("محفوظ ہو گیا", "Saved on this device");
      return;
    }
    if (k === "f") return (e.preventDefault(), openFind(false));
    if (k === "h") return (e.preventDefault(), openFind(true));
    if (k === "m") {
      e.preventDefault();
      stopEditing();
      addSlide();
      return;
    }
    if (k === "d") {
      e.preventDefault();
      if (!app.editing && app.sel.length) duplicateSelected();
      else (stopEditing(), duplicateSlide());
      return;
    }
    if (inField || app.editing) return;
    if (k === "g") {
      e.preventDefault();
      return e.shiftKey ? ungroup() : group();
    }
    if (e.code === "BracketRight") return (e.preventDefault(), order(e.shiftKey ? "front" : "forward"));
    if (e.code === "BracketLeft") return (e.preventDefault(), order(e.shiftKey ? "back" : "backward"));
    if (app.sel.length) {
      if (k === "b" || k === "i" || k === "u")
        return (e.preventDefault(), toggleStyle({ b: "bold", i: "italic", u: "underline" }[k]));
      const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
      if (arrows[k]) return (e.preventDefault(), nudge(...arrows[k]));
    }
    if (k === "a") {
      e.preventDefault();
      app.sel = currentSlide()
        .items.filter((i) => i.type !== "placeholder")
        .map((i) => i.id);
      app.groupEdit = null;
      renderSelection();
      refreshRibbon();
      return;
    }
    // Ctrl+C, Ctrl+X and Ctrl+V go through the copy, cut and paste events above.
    return;
  }
  if (app.editing) {
    if (e.key === "Escape") {
      e.preventDefault();
      const id = app.editing;
      stopEditing();
      selectOnly([id]);
      return;
    }
    if (e.key === "Tab" && app.editCell) {
      e.preventDefault();
      moveCell(e.shiftKey ? -1 : 1);
    }
    return;
  }
  if (inField || (t && t.closest && t.closest(".panel"))) return;
  if (e.key === "Escape" && app.groupEdit) {
    e.preventDefault();
    const gid = app.groupEdit;
    app.groupEdit = null;
    const ids = currentSlide()
      .items.filter((i) => i.groupId === gid)
      .map((i) => i.id);
    return selectOnly(ids);
  }
  if (e.key === "Tab") return (e.preventDefault(), cycleSelection(e.shiftKey ? -1 : 1));
  if (app.sel.length) {
    if (e.key === "Delete" || e.key === "Backspace") return (e.preventDefault(), deleteSelected());
    if (e.key === "Escape") return (e.preventDefault(), clearSelection());
    const one = app.sel.length === 1 ? itemById(app.sel[0]) : null;
    if (e.key === "Enter" || e.key === "F2") {
      const it = selectedItems().find((i) => hasText(i));
      if (it && e.key === "Enter") (e.preventDefault(), startEditing(it.id));
      return;
    }
    // Typing a letter while a text box or shape is selected starts typing in it (not while a menu is open).
    if (
      one &&
      !one.locked &&
      !document.querySelector(".menu") &&
      (one.type === "text" || (one.type === "shape" && canHoldText(one))) &&
      e.key.length === 1 &&
      !e.altKey
    ) {
      e.preventDefault();
      startEditing(one.id);
      const ch =
        typing.mode === "phonetic" && !typing.english && PHONETIC_KEYS[e.key] ? PHONETIC_KEYS[e.key] : e.key;
      document.execCommand("insertText", false, normalizeDigits(ch));
      return;
    }
    const step = e.shiftKey ? 20 : 4,
      moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) return (e.preventDefault(), nudge(...moves[e.key]));
    return;
  }
  const i = slideIndex(),
    slides = app.deck.slides;
  if (e.key === "PageDown" || e.key === "ArrowDown")
    (e.preventDefault(), slides[i + 1] && goToSlide(slides[i + 1].id));
  if (e.key === "PageUp" || e.key === "ArrowUp")
    (e.preventDefault(), slides[i - 1] && goToSlide(slides[i - 1].id));
  if (e.key === "Home") (e.preventDefault(), goToSlide(slides[0].id));
  if (e.key === "End") (e.preventDefault(), goToSlide(slides[slides.length - 1].id));
}

export {
  editItem,
  editorRoot,
  leaveEditor,
  notesEl,
  onEditorKeydown,
  renderCanvas,
  renderEditor,
  startEditing,
  stopEditing,
};
