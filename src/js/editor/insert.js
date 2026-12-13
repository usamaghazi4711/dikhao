// Insert: pictures, shapes, lines, icons and tables.
import { app, commit, currentSlide, itemById } from "../core/state.js";
import { deckSize } from "../core/model.js";
import { makeIcon, makeImage, makeLine, makeTable, makeUserShape } from "../core/items.js";
import { importPicture } from "../core/assets.js";
import { LINE_PRESETS, SHAPES, SHAPE_CATS, shapePath } from "../render/shapes.js";
import { ICON_CATS, ICON_SET } from "../data/icon-set.js";
import { closeMenu, el, icon, label, showPopover, toast } from "../ui/dom.js";
import { stopEditing } from "./editor.js";
import { setActiveTab } from "./ribbon.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function afterInsert(items) {
  const slide = currentSlide();
  app.sel = items.map((i) => i.id);
  app.groupEdit = null;
  setActiveTab("format", true);
  commit(null, { canvas: true, thumb: slide.id, ribbon: true });
}

// Place new objects in the middle, stepping down a little if something already sits there.
function placeCentre(w, h) {
  const { w: W, h: H } = deckSize(app.deck);
  let x = Math.round((W - w) / 2),
    y = Math.round((H - h) / 2);
  const items = currentSlide().items;
  for (let n = 0; n < 12 && items.some((i) => Math.abs(i.x - x) < 6 && Math.abs(i.y - y) < 6); n++) {
    x += 30;
    y += 30;
  }
  return { x, y };
}

// ---------- pictures ----------
export function pickPictureFiles(multiple = true) {
  return new Promise((ok) => {
    const input = el("input", {
      type: "file",
      accept: "image/*",
      multiple: multiple ? "" : null,
      style: { display: "none" },
    });
    input.addEventListener("change", () => {
      ok(Array.from(input.files || []));
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
}

async function importFiles(files) {
  const pics = files.filter((f) => /^image\//.test(f.type || ""));
  if (!pics.length) {
    if (files.length) toast("یہ تصویر نہیں ہے", "That file is not a picture", "warn");
    return [];
  }
  if (pics.length > 1 || pics[0].size > 1.5e6) toast("تصویر تیار ہو رہی ہے…", "Preparing picture…");
  const out = [];
  for (const f of pics) {
    try {
      out.push(await importPicture(f));
    } catch (e) {
      console.error(e);
      toast("یہ تصویر کھل نہیں سکی", "Could not open this picture", "warn");
    }
  }
  return out;
}

function fitInto(w, h, maxW, maxH) {
  const s = Math.min(maxW / w, maxH / h, 1.5);
  return { w: Math.round(w * s), h: Math.round(h * s) };
}

// at: optional point on the slide where the picture should be centred
export async function insertPictures(files, at = null) {
  if (app.editing) stopEditing();
  const got = await importFiles(files);
  if (!got.length) return;
  const { w: W, h: H } = deckSize(app.deck);
  const slide = currentSlide();
  const made = [];
  got.forEach((a, n) => {
    const size = fitInto(a.w, a.h, W * 0.55, H * 0.62);
    let pos = at
      ? { x: Math.round(at.x - size.w / 2), y: Math.round(at.y - size.h / 2) }
      : placeCentre(size.w, size.h);
    // Keep the whole picture on the slide.
    pos = {
      x: Math.max(0, Math.min(W - size.w, pos.x + n * 28)),
      y: Math.max(0, Math.min(H - size.h, pos.y + n * 28)),
    };
    const it = makeImage(a.id, pos.x, pos.y, size.w, size.h, { natW: a.w, natH: a.h });
    slide.items.push(it);
    made.push(it);
  });
  afterInsert(made);
}

export async function insertPicturePicked() {
  const files = await pickPictureFiles(true);
  if (files.length) await insertPictures(files);
}

// Fill a "Picture goes here" box: the picture takes its place and size.
export async function fillPlaceholder(phId, file) {
  if (app.editing) stopEditing();
  const slide = currentSlide();
  const ph = itemById(phId, slide);
  if (!ph) return insertPictures([file]);
  const [a] = await importFiles([file]);
  if (!a) return;
  const it = makeImage(a.id, ph.x, ph.y, ph.w, ph.h, { natW: a.w, natH: a.h });
  const idx = slide.items.indexOf(ph);
  slide.items.splice(idx, 1, it);
  afterInsert([it]);
}

export async function pickForPlaceholder(phId) {
  const files = await pickPictureFiles(false);
  if (files[0]) await fillPlaceholder(phId, files[0]);
}

export async function replacePicture(id) {
  const files = await pickPictureFiles(false);
  if (!files[0]) return;
  const [a] = await importFiles([files[0]]);
  if (!a) return;
  const slide = currentSlide();
  const it = itemById(id, slide);
  if (!it) return;
  // Keep the frame width, follow the new picture's shape.
  it.asset = a.id;
  it.natW = a.w;
  it.natH = a.h;
  it.h = Math.round((it.w * a.h) / a.w);
  it.crop = { fit: "cover", x: 50, y: 50, zoom: 1 };
  commit(null, { canvas: true, thumb: slide.id, ribbon: true });
}

// ---------- shapes and lines ----------
export function insertShape(id) {
  if (app.editing) stopEditing();
  const def = SHAPES.find((s) => s.id === id) || SHAPES[0];
  const [w, h] = def.size;
  const p = placeCentre(w, h);
  const isArrow = def.cat === "arrows" || id === "check" || id === "cross";
  const it = makeUserShape(id, p.x, p.y, w, h, {
    fill: isArrow ? "accent" : id === "cross" ? "#b42318" : "title",
  });
  if (id === "check") it.fill = "#15803d";
  if (id === "cross") it.fill = "#b42318";
  currentSlide().items.push(it);
  afterInsert([it]);
}

export function insertLine(presetId) {
  if (app.editing) stopEditing();
  const pr = LINE_PRESETS.find((l) => l.id === presetId) || LINE_PRESETS[0];
  const { w: W, h: H } = deckSize(app.deck);
  // Lines point from right to left, the reading direction for Urdu.
  let x1 = W / 2 + 200,
    x2 = W / 2 - 200,
    y1 = H / 2,
    y2 = H / 2;
  if (pr.kind !== "straight") ((y1 = H / 2 - 110), (y2 = H / 2 + 110));
  const it = makeLine(x1, y1, x2, y2, { kind: pr.kind, head: pr.head, tail: pr.tail });
  if (pr.dash) it.dash = pr.dash;
  currentSlide().items.push(it);
  afterInsert([it]);
}

function shapeIcon(def) {
  const [w, h] = def.size;
  const k = 30 / Math.max(w, h);
  const sw = Math.max(1, 1.5 / k);
  const p = shapePath(def.id, w, h);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `${-sw} ${-sw} ${w + sw * 2} ${h + sw * 2}`);
  svg.setAttribute("width", "30");
  svg.setAttribute("height", "30");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", p.d);
  path.setAttribute("fill", "rgba(15,107,79,.14)");
  path.setAttribute("stroke", "#0f6b4f");
  path.setAttribute("stroke-width", String(sw));
  path.setAttribute("stroke-linejoin", "round");
  if (p.evenodd) path.setAttribute("fill-rule", "evenodd");
  svg.appendChild(path);
  return svg;
}

function lineIcon(pr) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 30 30");
  svg.setAttribute("width", "30");
  svg.setAttribute("height", "30");
  const d =
    pr.kind === "elbow" ? "M26,6 H15 V24 H6" : pr.kind === "curve" ? "M26,6 C14,6 16,24 6,24" : "M26,24 L5,6";
  svg.innerHTML =
    `<path d="${d}" fill="none" stroke="#0f6b4f" stroke-width="2.2" stroke-linecap="round" ${pr.dash ? 'stroke-dasharray="4 3"' : ""}/>` +
    (pr.head !== "none"
      ? pr.kind === "straight"
        ? '<path d="M5,6 L12,7 L7,12Z" fill="#0f6b4f"/>'
        : '<path d="M4,24 L10,20 L10,28Z" fill="#0f6b4f"/>'
      : "") +
    (pr.tail !== "none" ? '<path d="M26,24 L19,23 L24,18Z" fill="#0f6b4f"/>' : "");
  return svg;
}

export function shapesGallery(anchor) {
  const wrap = el("div", { class: "shape-gallery" });
  const btn = (title, iconNode, act) => {
    const b = el("button", { class: "shape-opt", type: "button", title }, iconNode);
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    b.addEventListener("click", () => {
      closeMenu();
      act();
    });
    return b;
  };
  const sec = (ur, en, nodes) => {
    wrap.appendChild(el("div", { class: "gal-title" }, label(ur, en)));
    wrap.appendChild(el("div", { class: "gal-grid" }, ...nodes));
  };
  sec(
    "لکیریں اور تیر",
    "Lines and arrows",
    LINE_PRESETS.map((p) => btn(`${p.ur} · ${p.en}`, lineIcon(p), () => insertLine(p.id))),
  );
  for (const c of SHAPE_CATS)
    sec(
      c.ur,
      c.en,
      SHAPES.filter((s) => s.cat === c.id).map((s) =>
        btn(`${s.ur} · ${s.en}`, shapeIcon(s), () => insertShape(s.id)),
      ),
    );
  return showPopover(anchor, wrap, "wide gallery-pop");
}

// Change the outline of a shape that is already on the slide.
export function changeShapeGallery(anchor, onPick) {
  const wrap = el("div", { class: "shape-gallery" });
  for (const c of SHAPE_CATS) {
    wrap.appendChild(el("div", { class: "gal-title" }, label(c.ur, c.en)));
    wrap.appendChild(
      el(
        "div",
        { class: "gal-grid" },
        ...SHAPES.filter((s) => s.cat === c.id).map((s) => {
          const b = el(
            "button",
            { class: "shape-opt", type: "button", title: `${s.ur} · ${s.en}` },
            shapeIcon(s),
          );
          b.addEventListener("pointerdown", (e) => e.preventDefault());
          b.addEventListener("click", () => {
            closeMenu();
            onPick(s.id);
          });
          return b;
        }),
      ),
    );
  }
  return showPopover(anchor, wrap, "wide gallery-pop");
}

// ---------- icons ----------
export function insertIcon(name) {
  if (app.editing) stopEditing();
  const s = 170;
  const p = placeCentre(s, s);
  const it = makeIcon(name, p.x, p.y, s, s);
  currentSlide().items.push(it);
  afterInsert([it]);
}

function iconSvg(name, size = 26) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.innerHTML = ICON_SET[name] ? ICON_SET[name][0] : "";
  return svg;
}

export function iconPicker(anchor, onPick = insertIcon) {
  let cat = "all";
  const search = el("input", {
    class: "field icon-search",
    type: "search",
    dir: "auto",
    placeholder: "تلاش: کتاب، مسجد · Search",
    "aria-label": "آئیکن تلاش · Search icons",
  });
  const chips = el("div", { class: "icon-cats" });
  const grid = el("div", { class: "icon-grid" });
  const empty = el("div", { class: "icon-empty" }, label("کچھ نہیں ملا", "Nothing found"));
  const draw = () => {
    grid.innerHTML = "";
    const q = search.value.trim().toLowerCase();
    let names =
      cat === "all" ? Object.keys(ICON_SET) : (ICON_CATS.find((c) => c.id === cat) || { names: [] }).names;
    names = Array.from(new Set(names));
    if (q)
      names = Object.keys(ICON_SET).filter((n) => {
        const words = ICON_SET[n][1];
        return (
          n.replace(/-/g, " ").includes(q) ||
          words.includes(q) ||
          words.split(" ").some((w) => w.startsWith(q))
        );
      });
    for (const n of names) {
      const words = ICON_SET[n][1].split(" ")[0];
      const b = el(
        "button",
        {
          class: "icon-opt",
          type: "button",
          title: `${words} · ${n.replace(/-/g, " ")}`,
          dataset: { icon: n },
        },
        iconSvg(n),
      );
      b.addEventListener("click", () => {
        closeMenu();
        onPick(n);
      });
      grid.appendChild(b);
    }
    if (!names.length) grid.appendChild(empty);
  };
  const chip = (id, ur, en) => {
    const c = el(
      "button",
      { class: "icon-cat" + (id === cat ? " on" : ""), type: "button", dataset: { cat: id } },
      label(ur, en),
    );
    c.addEventListener("pointerdown", (e) => e.preventDefault());
    c.addEventListener("click", () => {
      cat = id;
      search.value = "";
      chips.querySelectorAll(".icon-cat").forEach((x) => x.classList.toggle("on", x.dataset.cat === id));
      draw();
    });
    return c;
  };
  chips.appendChild(chip("all", "سب", "All"));
  for (const c of ICON_CATS) chips.appendChild(chip(c.id, c.ur, c.en));
  search.addEventListener("input", draw);
  draw();
  const pop = showPopover(
    anchor,
    el(
      "div",
      { class: "icon-picker" },
      el("div", { class: "pop-title" }, label("آئیکن", "Icons")),
      search,
      chips,
      grid,
    ),
    "wide icon-pop",
  );
  search.focus({ preventScroll: true });
  return pop;
}

// ---------- tables ----------
export function insertTable(rows, cols) {
  if (app.editing) stopEditing();
  const { w: W, h: H } = deckSize(app.deck);
  const w = Math.min(W * 0.86, Math.max(360, cols * 230));
  const t = makeTable(rows, cols, Math.round((W - w) / 2), Math.round(H * 0.24), w);
  t.h = Math.min(H * 0.62, rows * 92);
  currentSlide().items.push(t);
  afterInsert([t]);
}

export function tableGrid(anchor) {
  const MAXR = 8,
    MAXC = 8;
  let hr = 0,
    hc = 0;
  const cap = el("div", { class: "tg-cap" });
  const grid = el("div", { class: "tg-grid", dir: "rtl" });
  const setCap = () => {
    cap.innerHTML = "";
    cap.appendChild(
      hr ? label(`${hc} کالم، ${hr} قطاریں`, `${hc} columns, ${hr} rows`) : label("سائز چنیں", "Pick a size"),
    );
  };
  for (let r = 1; r <= MAXR; r++)
    for (let c = 1; c <= MAXC; c++) {
      const cell = el("button", {
        class: "tg-cell",
        type: "button",
        dataset: { r: String(r), c: String(c) },
        "aria-label": `${c} × ${r}`,
      });
      cell.addEventListener("pointerenter", () => {
        hr = r;
        hc = c;
        grid
          .querySelectorAll(".tg-cell")
          .forEach((x) => x.classList.toggle("on", +x.dataset.r <= r && +x.dataset.c <= c));
        setCap();
      });
      cell.addEventListener("click", () => {
        closeMenu();
        insertTable(r, c);
      });
      grid.appendChild(cell);
    }
  setCap();
  return showPopover(
    anchor,
    el(
      "div",
      { class: "table-grid-pop" },
      el("div", { class: "pop-title" }, label("جدول", "Table")),
      grid,
      cap,
    ),
  );
}
