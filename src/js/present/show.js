// Stage (d): present mode.
// Full screen show with builds, transitions, pen, laser, black or white screen, overview,
// auto play loop, presenter view with notes and timer, and a second audience window.
import { deckSize } from "../core/model.js";
import { renderSlide, renderThumb } from "../render/slide.js";
import { el, icon, label, toast } from "../ui/dom.js";
import { remoteDialog } from "./remote.js";

export const TRANSITIONS = [
  ["none", "کوئی نہیں", "None", "square"],
  ["fade", "آہستہ ظاہر", "Fade", "blend"],
  ["push", "دھکیلیں", "Push", "move-right"],
  ["wipe", "پردہ", "Wipe", "panel-top"],
  ["zoom", "زوم", "Zoom", "maximize"],
  ["cover", "ڈھانپیں", "Cover", "copy"],
];
export const BUILDS = [
  ["none", "کوئی نہیں", "None", "ban"],
  ["appear", "فوراً ظاہر", "Appear", "zap"],
  ["fade", "آہستہ ظاہر", "Fade in", "blend"],
  ["rise", "نیچے سے اوپر", "Rise up", "arrow-up"],
  ["zoom", "زوم", "Zoom in", "maximize"],
  ["wipe", "پردہ", "Wipe", "panel-top"],
];
export const PEN_COLORS = ["#e53935", "#fdd835", "#43a047", "#1e88e5", "#ffffff", "#111111"];

// ---------------- build steps ----------------
function htmlParas(html) {
  const t = document.createElement("template");
  t.innerHTML = html || "";
  let n = 0;
  for (const c of t.content.children) n += c.tagName === "UL" || c.tagName === "OL" ? c.children.length : 1;
  return n;
}
export function buildOrder(slide) {
  return slide.items
    .map((it, i) => ({ it, i }))
    .filter((x) => x.it.build && x.it.build.type && x.it.build.type !== "none")
    .sort((a, b) => (a.it.build.order ?? a.i) - (b.it.build.order ?? b.i) || a.i - b.i)
    .map((x) => x.it);
}
export function buildSteps(slide) {
  const steps = [];
  for (const it of buildOrder(slide)) {
    const paras = it.build.by === "para" && it.html ? htmlParas(it.html) : 0;
    if (paras > 1) for (let p = 0; p < paras; p++) steps.push({ id: it.id, para: p, type: it.build.type });
    else steps.push({ id: it.id, para: null, type: it.build.type });
  }
  return steps;
}
function paraNodes(itemNode) {
  const txt = itemNode.querySelector(".txt");
  if (!txt) return [];
  const out = [];
  for (const c of txt.children) {
    if (c.tagName === "UL" || c.tagName === "OL") out.push(...c.children);
    else out.push(c);
  }
  return out;
}
function stepTargets(slideNode, step) {
  const node = slideNode.querySelector(`.item[data-id="${step.id}"]`);
  if (!node) return [];
  if (step.para == null) return [node];
  const p = paraNodes(node)[step.para];
  return p ? [p] : [];
}
function reveal(node, type, dur = 480) {
  if (!node.animate || type === "appear") return;
  const base = node.style.transform || "";
  const end = base || "none";
  const frames = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    rise: [
      { opacity: 0, transform: `${base} translateY(40px)` },
      { opacity: 1, transform: end },
    ],
    zoom: [
      { opacity: 0, transform: `${base} scale(.6)` },
      { opacity: 1, transform: end },
    ],
    wipe: [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }],
  }[type];
  if (frames) node.animate(frames, { duration: dur, easing: "cubic-bezier(.2,.7,.2,1)" });
}
// Show the first `upto` steps; animate the last one when asked.
export function applySteps(slideNode, steps, upto, animateLast) {
  const shownIds = new Set();
  steps.forEach((s, k) => {
    for (const t of stepTargets(slideNode, s)) {
      const on = k < upto;
      t.classList.toggle("b-off", !on);
      if (on && s.para != null) shownIds.add(s.id);
      if (on && animateLast && k === upto - 1) reveal(t, s.type);
    }
  });
  // An item built by lines stays visible as a box; only its lines are hidden.
  steps.forEach((s) => {
    if (s.para == null) return;
    const node = slideNode.querySelector(`.item[data-id="${s.id}"]`);
    if (node) node.classList.remove("b-off");
  });
}

// ---------------- one slide on screen, scaled to fit ----------------
export class SlideView {
  constructor(deck, opts = {}) {
    this.deck = deck;
    this.opts = opts;
    this.root = el("div", { class: "sv" });
    this.box = el("div", { class: "sv-box" });
    this.canvas = el("canvas", { class: "sv-ink" });
    this.laserDot = el("div", { class: "sv-laser", hidden: true });
    this.cover = el("div", { class: "sv-cover", hidden: true });
    this.box.append(this.canvas, this.laserDot);
    this.root.append(this.box, this.cover);
    this.cur = null;
    this.slide = null;
    this.strokes = [];
    this.scale = 1;
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.root);
  }
  destroy() {
    this.ro.disconnect();
  }
  size() {
    return deckSize(this.deck);
  }
  fit() {
    const { w, h } = this.size();
    const W = this.root.clientWidth,
      H = this.root.clientHeight;
    if (!W || !H) return;
    this.scale = Math.min(W / w, H / h);
    const bw = Math.round(w * this.scale),
      bh = Math.round(h * this.scale);
    Object.assign(this.box.style, { width: bw + "px", height: bh + "px" });
    for (const n of this.box.querySelectorAll(".sv-slide > .slide")) n.style.transform = `scale(${this.scale})`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(bw * dpr);
    this.canvas.height = Math.round(bh * dpr);
    this.dpr = dpr;
    this.drawInk();
  }
  make(slide) {
    const node = renderSlide(this.deck, slide, { mode: "show" });
    node.style.transformOrigin = "top left";
    node.style.transform = `scale(${this.scale})`;
    const wrap = el("div", { class: "sv-slide" }, node);
    return wrap;
  }
  // Show a slide. dir: 1 forward, -1 back.
  show(slide, steps, upto, { transition, dir = 1, animateLast = false } = {}) {
    const fresh = !this.slide || this.slide.id !== slide.id || this.deckChanged;
    this.deckChanged = false;
    if (!fresh) {
      applySteps(this.cur.firstChild, steps, upto, animateLast);
      return;
    }
    const wrap = this.make(slide);
    applySteps(wrap.firstChild, steps, upto, false);
    const old = this.cur;
    this.box.insertBefore(wrap, this.canvas);
    this.cur = wrap;
    this.slide = slide;
    const t = transition && transition.type !== "none" && old && wrap.animate ? transition : null;
    if (!t) {
      if (old) old.remove();
      return;
    }
    const dur = Math.round((t.dur || 0.6) * 1000);
    const opt = { duration: dur, easing: "cubic-bezier(.3,.6,.2,1)" };
    // Urdu reads right to left, so a forward move brings the new slide in from the left.
    const from = dir > 0 ? "-100%" : "100%",
      to = dir > 0 ? "100%" : "-100%";
    let a;
    if (t.type === "fade") a = wrap.animate([{ opacity: 0 }, { opacity: 1 }], opt);
    else if (t.type === "push") {
      a = wrap.animate([{ transform: `translateX(${from})` }, { transform: "none" }], opt);
      old.animate([{ transform: "none" }, { transform: `translateX(${to})` }], opt);
    } else if (t.type === "cover") a = wrap.animate([{ transform: `translateX(${from})` }, { transform: "none" }], opt);
    else if (t.type === "wipe")
      a = wrap.animate(
        [{ clipPath: dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
        opt,
      );
    else if (t.type === "zoom")
      a = wrap.animate(
        [
          { opacity: 0, transform: "scale(.82)" },
          { opacity: 1, transform: "none" },
        ],
        opt,
      );
    const done = () => old.remove();
    if (a) (a.onfinish = done), (a.oncancel = done);
    else done();
  }
  setCover(kind, text) {
    this.cover.hidden = !kind;
    this.cover.className = "sv-cover" + (kind ? " " + kind : "");
    this.cover.innerHTML = "";
    if (text) this.cover.appendChild(text);
  }
  // ---- ink: strokes in slide units ----
  setStrokes(strokes) {
    this.strokes = strokes || [];
    this.drawInk();
  }
  drawInk() {
    const c = this.canvas.getContext && this.canvas.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const k = this.scale * (this.dpr || 1);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const s of this.strokes) {
      c.strokeStyle = s.color;
      c.lineWidth = s.width;
      c.globalAlpha = s.alpha || 1;
      c.beginPath();
      s.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      if (s.pts.length === 1) c.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  toSlide(e) {
    const r = this.box.getBoundingClientRect();
    return [(e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale];
  }
  setLaser(p) {
    this.laserDot.hidden = !p;
    if (p) Object.assign(this.laserDot.style, { left: p[0] * this.scale + "px", top: p[1] * this.scale + "px" });
  }
}

// ---------------- the show ----------------
let S = null;
export const showActive = () => !!S;

function visibleOrder(deck) {
  return deck.slides.filter((s) => !s.hidden).map((s) => s.id);
}
function fmtTime(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    s = t % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
function clockNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function store(key, v) {
  try {
    if (v === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, v);
  } catch {}
  return null;
}

// opts: { from: slideId, presenter: bool, audience: bool, onExit: fn }
export function startShow(deck, opts = {}) {
  if (S) endShow();
  const order = visibleOrder(deck);
  if (!order.length) {
    toast("سب سلائیڈیں چھپی ہوئی ہیں", "All slides are hidden", "warn");
    return null;
  }
  let idx = 0;
  if (opts.from) {
    const all = deck.slides.map((s) => s.id);
    const want = all.indexOf(opts.from);
    idx = order.findIndex((id) => all.indexOf(id) >= want);
    if (idx < 0) idx = 0;
  }
  S = {
    deck,
    opts,
    order,
    idx,
    step: 0,
    steps: [],
    black: null,
    ink: {},
    tool: null,
    color: store("dikhao-pen") || PEN_COLORS[0],
    t0: Date.now(),
    pausedAt: 0,
    autoT: 0,
    typed: "",
    timers: [],
  };
  S.root = el("div", { class: "show" + (opts.presenter ? " presenter" : ""), tabindex: "-1", dir: "rtl" });
  document.body.appendChild(S.root);
  document.documentElement.classList.add("showing");
  S.view = new SlideView(deck);
  if (opts.presenter) buildPresenter();
  else S.root.appendChild(S.view.root);
  S.root.appendChild(buildToolbar());
  wireInput();
  openChannel();
  if (!opts.audience && !opts.presenter && S.root.requestFullscreen)
    S.root.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  requestAnimationFrame(() => {
    S && S.view.fit();
    // An audience window waits for the presenter instead of announcing its own slide.
    S && go(S.idx, 0, { first: true, fromSync: !!opts.audience });
  });
  S.timers.push(setInterval(tick, 500));
  S.root.focus();
  return S;
}

export function endShow(fromSync = false) {
  if (!S) return;
  const s = S;
  S = null;
  clearTimeout(s.autoT);
  clearTimeout(s.barT);
  s.timers.forEach(clearInterval);
  window.removeEventListener("keydown", s.onKey, true);
  if (s.chan) {
    if (!fromSync)
      try {
        s.chan.postMessage({ t: "end", deck: s.deck.id, from: s.me });
      } catch {}
    s.chan.close();
  }
  if (s.remote) s.remote.stop();
  s.view.destroy();
  if (s.next) s.next.destroy && s.next.destroy();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  s.root.remove();
  document.documentElement.classList.remove("showing");
  if (s.opts.onExit) s.opts.onExit(s.order[Math.min(s.idx, s.order.length - 1)]);
}

function slideAt(i) {
  return S.deck.slides.find((s) => s.id === S.order[i]);
}

function go(idx, step, o = {}) {
  if (!S) return;
  clearTimeout(S.autoT);
  const n = S.order.length;
  if (idx >= n) {
    S.idx = n;
    S.step = 0;
    S.view.setCover(
      "end",
      el(
        "div",
        { class: "end-msg" },
        label("پیشکش ختم ہوئی", "End of slide show"),
        el("small", {}, label("باہر جانے کے لیے کلک کریں یا Esc دبائیں", "Click or press Esc to exit")),
      ),
    );
    afterMove(o);
    return;
  }
  const slide = slideAt(idx);
  const prevIdx = S.idx;
  const dir = o.dir || (idx >= prevIdx ? 1 : -1);
  S.idx = idx;
  S.steps = buildSteps(slide);
  S.step = Math.max(0, Math.min(step === "all" ? S.steps.length : step, S.steps.length));
  if (!S.black) S.view.setCover(null);
  const trans = o.first || o.noTransition || dir < 0 ? null : slide.transition;
  S.view.show(slide, S.steps, S.step, { transition: trans, dir, animateLast: !!o.animate });
  S.view.setStrokes(S.ink[slide.id]);
  afterMove(o);
}

function afterMove(o = {}) {
  updateUi();
  if (!o.fromSync) sendState();
  scheduleAuto();
}

export function next() {
  if (!S) return;
  if (S.idx >= S.order.length) return endShow();
  if (S.black) return setBlack(null);
  if (S.step < S.steps.length) {
    S.step++;
    S.view.show(slideAt(S.idx), S.steps, S.step, { animateLast: true });
    afterMove();
    return;
  }
  if (S.idx < S.order.length - 1) go(S.idx + 1, 0, { dir: 1 });
  else if (S.deck.show && S.deck.show.loop) go(0, 0, { dir: 1 });
  else go(S.order.length, 0);
}
export function prev() {
  if (!S) return;
  if (S.black) return setBlack(null);
  if (S.idx >= S.order.length) return go(S.order.length - 1, "all", { dir: -1 });
  if (S.step > 0) {
    S.step--;
    S.view.show(slideAt(S.idx), S.steps, S.step);
    afterMove();
    return;
  }
  if (S.idx > 0) go(S.idx - 1, "all", { dir: -1 });
}
function goTo(i) {
  if (!S) return;
  go(Math.max(0, Math.min(S.order.length - 1, i)), 0, { dir: i >= S.idx ? 1 : -1 });
}
function setBlack(kind, fromSync) {
  if (!S) return;
  S.black = S.black === kind ? null : kind;
  if (S.black) S.view.setCover(S.black);
  else if (S.idx < S.order.length) S.view.setCover(null);
  updateUi();
  if (!fromSync) sendState();
}

function scheduleAuto() {
  const auto = S.deck.show && +S.deck.show.auto;
  if (!auto || S.paused || S.opts.audience) return;
  const wait = S.step < S.steps.length ? 1200 : auto * 1000;
  S.autoT = setTimeout(() => S && !S.black && next(), wait);
}

// ---------------- tools: pen, eraser, laser ----------------
function setTool(t) {
  S.tool = S.tool === t ? null : t;
  S.root.classList.toggle("tool-pen", S.tool === "pen");
  S.root.classList.toggle("tool-eraser", S.tool === "eraser");
  S.root.classList.toggle("tool-laser", S.tool === "laser");
  if (S.tool !== "laser") {
    S.view.setLaser(null);
    send({ t: "laser", p: null });
  }
  updateUi();
}
function clearInk() {
  const id = S.order[S.idx];
  if (!id) return;
  S.ink[id] = [];
  S.view.setStrokes([]);
  send({ t: "ink", id, strokes: [] });
}
let inkSendT = 0;
function sendInkSoon(id) {
  if (inkSendT) return;
  inkSendT = requestAnimationFrame(() => {
    inkSendT = 0;
    S && send({ t: "ink", id, strokes: S.ink[id] || [] });
  });
}

function wireInput() {
  const view = () => S.view;
  // Pointer on the slide: tools, or click to go on.
  let down = null;
  S.root.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".show-bar,.pv-top,.pv-side,.show-grid,.show-help,.sv-cover.end ~ *")) return;
    if (e.button === 2) return;
    const v = view();
    if (!v.box.contains(e.target) && !S.opts.presenter && !e.target.closest(".sv")) return;
    const id = S.order[S.idx];
    if (S.tool === "pen" && id) {
      e.preventDefault();
      const stroke = { color: S.color, width: 6, pts: [v.toSlide(e)] };
      (S.ink[id] = S.ink[id] || []).push(stroke);
      down = { kind: "pen", stroke, id };
      v.setStrokes(S.ink[id]);
      S.root.setPointerCapture && S.root.setPointerCapture(e.pointerId);
      return;
    }
    if (S.tool === "eraser" && id) {
      e.preventDefault();
      down = { kind: "eraser", id };
      erase(v.toSlide(e), id);
      return;
    }
    if (S.tool === "laser") return;
    down = { kind: "tap", x: e.clientX, y: e.clientY, t: Date.now() };
  });
  S.root.addEventListener("pointermove", (e) => {
    showBar();
    const v = view();
    if (S.tool === "laser") {
      const p = v.toSlide(e);
      const { w, h } = deckSize(S.deck);
      const inside = p[0] >= 0 && p[1] >= 0 && p[0] <= w && p[1] <= h;
      v.setLaser(inside ? p : null);
      send({ t: "laser", p: inside ? p : null });
    }
    if (!down) return;
    if (down.kind === "pen") {
      down.stroke.pts.push(v.toSlide(e));
      v.drawInk();
      sendInkSoon(down.id);
    } else if (down.kind === "eraser") erase(v.toSlide(e), down.id);
  });
  const up = (e) => {
    if (!down) return;
    const d = down;
    down = null;
    if (d.kind === "pen" || d.kind === "eraser") return send({ t: "ink", id: d.id, strokes: S.ink[d.id] || [] });
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return dx > 0 ? next() : prev(); // swipe like turning an Urdu book page
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && e.type === "pointerup") next();
  };
  S.root.addEventListener("pointerup", up);
  S.root.addEventListener("pointercancel", () => (down = null));
  S.root.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".show-bar,.pv-top,.pv-side")) return;
    e.preventDefault();
    prev();
  });
  S.root.addEventListener("wheel", (e) => {
    if (e.target.closest(".pv-notes,.show-grid")) return;
    if (Math.abs(e.deltaY) < 30) return;
    const now = Date.now();
    if (now - (S.wheelT || 0) < 450) return;
    S.wheelT = now;
    e.deltaY > 0 ? next() : prev();
  });
  S.onKey = (e) => onKey(e);
  window.addEventListener("keydown", S.onKey, true);
}
function erase(p, id) {
  const list = S.ink[id] || [];
  const r = 18;
  const keep = list.filter((s) => !s.pts.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < r + s.width));
  if (keep.length !== list.length) {
    S.ink[id] = keep;
    S.view.setStrokes(keep);
    sendInkSoon(id);
  }
}

function onKey(e) {
  if (!S) return;
  if (e.target.closest && e.target.closest("input,textarea,select") && e.key !== "Escape") return;
  const k = e.key;
  const stop = () => (e.preventDefault(), e.stopPropagation());
  if (S.gridEl) {
    if (k === "Escape" || k.toLowerCase() === "g") (stop(), toggleGrid());
    return;
  }
  if (S.helpEl && k !== "?") {
    stop();
    S.helpEl.remove();
    S.helpEl = null;
    return;
  }
  if (/^[0-9]$/.test(k)) {
    stop();
    S.typed = (S.typed + k).slice(-3);
    return;
  }
  if (k === "Enter" && S.typed) {
    stop();
    const n = parseInt(S.typed, 10);
    S.typed = "";
    if (n >= 1) goTo(n - 1);
    return;
  }
  S.typed = "";
  const low = k.length === 1 ? k.toLowerCase() : k;
  const nexts = [" ", "Enter", "PageDown", "ArrowDown", "ArrowLeft", "n"];
  const prevs = ["PageUp", "ArrowUp", "ArrowRight", "Backspace", "p"];
  if (nexts.includes(low)) return stop(), next();
  if (prevs.includes(low)) return stop(), prev();
  if (k === "Home") return stop(), goTo(0);
  if (k === "End") return stop(), goTo(S.order.length - 1);
  if (low === "b" || k === ".") return stop(), setBlack("black");
  if (low === "w" || k === ",") return stop(), setBlack("white");
  if (low === "l") return stop(), setTool("laser");
  if (low === "d") return stop(), setTool("pen");
  if (low === "e") return stop(), setTool("eraser");
  if (low === "x") return stop(), clearInk();
  if (low === "g") return stop(), toggleGrid();
  if (low === "f") return stop(), toggleFull();
  if (k === "?") return stop(), toggleHelp();
  if (k === "Escape") {
    stop();
    const dlg = S.root.querySelector(".remote-dlg,.pen-colors");
    if (dlg) return dlg.remove();
    if (S.tool) return setTool(S.tool);
    return endShow();
  }
  if (k === "F5") return stop();
  // Keep other editor shortcuts away while the show is on.
  if (e.ctrlKey || e.metaKey) {
    if (low !== "c") stop();
  }
}

function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (S.root.requestFullscreen) S.root.requestFullscreen().catch(() => {});
}

// ---------------- overview and help ----------------
function toggleGrid() {
  if (S.gridEl) {
    S.gridEl.remove();
    S.gridEl = null;
    return;
  }
  const grid = el("div", { class: "show-grid" });
  const head = el(
    "div",
    { class: "show-grid-head" },
    label("تمام سلائیڈیں", "All slides"),
    btn("x", "بند کریں", "Close", toggleGrid),
  );
  const list = el("div", { class: "show-grid-list" });
  S.order.forEach((id, i) => {
    const s = S.deck.slides.find((x) => x.id === id);
    const card = el(
      "button",
      { class: "show-grid-card" + (i === S.idx ? " on" : ""), type: "button" },
      renderThumb(S.deck, s, 220),
      el("span", { class: "n" }, String(i + 1)),
    );
    card.addEventListener("click", () => {
      toggleGrid();
      goTo(i);
    });
    list.appendChild(card);
  });
  grid.append(head, list);
  S.root.appendChild(grid);
  S.gridEl = grid;
  const on = list.querySelector(".on");
  if (on) on.scrollIntoView({ block: "center" });
}

const KEYS = [
  ["اگلی سلائیڈ یا نکتہ", "Next", "Space · ← · ↓ · PageDown · Click"],
  ["پچھلی", "Previous", "→ · ↑ · PageUp · Backspace"],
  ["سلائیڈ نمبر پر جائیں", "Go to slide", "Number + Enter"],
  ["کالی یا سفید اسکرین", "Black or white screen", "B · W"],
  ["قلم، ربڑ، صاف کریں", "Pen, eraser, clear", "D · E · X"],
  ["لیزر", "Laser", "L"],
  ["تمام سلائیڈیں", "All slides", "G"],
  ["پوری اسکرین", "Full screen", "F"],
  ["ختم کریں", "End show", "Esc"],
];
function toggleHelp() {
  if (S.helpEl) {
    S.helpEl.remove();
    S.helpEl = null;
    return;
  }
  const box = el("div", { class: "show-help" }, el("div", { class: "show-help-title" }, label("کی بورڈ", "Keyboard")));
  for (const [ur, en, keys] of KEYS)
    box.appendChild(el("div", { class: "show-help-row" }, label(ur, en), el("kbd", { dir: "ltr" }, keys)));
  box.appendChild(el("div", { class: "show-help-foot" }, label("فون پر: انگلی دائیں کھینچیں تو اگلی", "On a phone: swipe right for next")));
  box.addEventListener("click", toggleHelp);
  S.root.appendChild(box);
  S.helpEl = box;
}

// ---------------- toolbar ----------------
function btn(ic, ur, en, fn, cls = "") {
  const b = el("button", { class: "sb " + cls, type: "button", title: `${ur} · ${en}`, "aria-label": `${ur} ${en}` }, icon(ic, 18));
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    fn(e, b);
  });
  b.addEventListener("pointerdown", (e) => e.stopPropagation());
  b.addEventListener("pointerup", (e) => e.stopPropagation());
  return b;
}
function buildToolbar() {
  const bar = el("div", { class: "show-bar" });
  S.counter = el("span", { class: "sb-count", dir: "ltr" });
  S.btns = {
    prev: btn("chevron-right", "پچھلی", "Previous", () => prev()),
    next: btn("chevron-left", "اگلی", "Next", () => next()),
    pen: btn("pen-tool", "قلم", "Pen (D)", () => setTool("pen")),
    color: btn("palette", "قلم کا رنگ", "Pen colour", (e, b) => colorMenu(b)),
    eraser: btn("eraser", "ربڑ", "Eraser (E)", () => setTool("eraser")),
    clear: btn("trash-2", "نشان صاف کریں", "Clear ink (X)", () => clearInk()),
    laser: btn("mouse-pointer-2", "لیزر", "Laser (L)", () => setTool("laser")),
    black: btn("circle-stop", "کالی اسکرین", "Black screen (B)", () => setBlack("black")),
    grid: btn("layout-grid", "تمام سلائیڈیں", "All slides (G)", () => toggleGrid()),
    remote: btn("smartphone", "فون ریموٹ", "Phone remote", () => openRemote()),
    help: btn("keyboard", "کی بورڈ", "Keyboard (?)", () => toggleHelp()),
    full: btn("maximize-2", "پوری اسکرین", "Full screen (F)", () => toggleFull()),
    exit: btn("x", "ختم کریں", "End show (Esc)", () => endShow(), "sb-exit"),
  };
  const B = S.btns;
  if (S.opts.audience) bar.append(B.prev, S.counter, B.next, B.full, B.exit);
  else bar.append(B.prev, S.counter, B.next, el("i", { class: "sb-sep" }), B.pen, B.color, B.eraser, B.clear, B.laser, B.black, el("i", { class: "sb-sep" }), B.grid, B.remote, B.help, B.full, B.exit);
  S.bar = bar;
  showBar();
  return bar;
}
function colorMenu(anchor) {
  const old = S.root.querySelector(".pen-colors");
  if (old) return old.remove();
  const m = el("div", { class: "pen-colors" });
  for (const c of PEN_COLORS) {
    const b = el("button", { class: "pen-color" + (c === S.color ? " on" : ""), type: "button", style: { background: c }, title: c });
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      S.color = c;
      store("dikhao-pen", c);
      m.remove();
      if (S.tool !== "pen") setTool("pen");
    });
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    b.addEventListener("pointerup", (e) => e.stopPropagation());
    m.appendChild(b);
  }
  const r = anchor.getBoundingClientRect();
  m.style.left = r.left + "px";
  m.style.bottom = window.innerHeight - r.top + 8 + "px";
  S.root.appendChild(m);
}
function showBar() {
  if (!S || !S.bar) return;
  S.bar.classList.add("on");
  clearTimeout(S.barT);
  if (S.opts.presenter) return;
  S.barT = setTimeout(() => S && S.bar && !S.bar.matches(":hover") && S.bar.classList.remove("on"), 2600);
}

function updateUi() {
  if (!S) return;
  const n = S.order.length;
  const i = Math.min(S.idx, n - 1);
  S.counter.textContent = S.idx >= n ? `${n} / ${n}` : `${i + 1} / ${n}`;
  const B = S.btns;
  B.pen.classList.toggle("on", S.tool === "pen");
  B.eraser.classList.toggle("on", S.tool === "eraser");
  B.laser.classList.toggle("on", S.tool === "laser");
  B.black.classList.toggle("on", !!S.black);
  B.color.querySelector(".ic").style.color = S.color;
  if (S.opts.presenter) updatePresenter();
  if (S.remote) S.remote.publish(remoteState());
}

// ---------------- presenter view ----------------
function buildPresenter() {
  const timer = el("span", { class: "pv-timer", dir: "ltr" }, "00:00");
  const clock = el("span", { class: "pv-clock", dir: "ltr" }, clockNow());
  const pause = btn("pause", "وقت روکیں", "Pause timer", () => {
    if (S.paused) {
      S.t0 += Date.now() - S.pausedAt;
      S.paused = false;
      scheduleAuto();
    } else {
      S.paused = true;
      S.pausedAt = Date.now();
      clearTimeout(S.autoT);
    }
    pause.innerHTML = "";
    pause.appendChild(icon(S.paused ? "play" : "pause", 18));
  });
  const reset = btn("history", "وقت دوبارہ شروع", "Reset timer", () => {
    S.t0 = Date.now();
    S.pausedAt = Date.now();
    tick();
  });
  const audience = el(
    "button",
    { class: "btn pv-aud", type: "button" },
    icon("cast", 16),
    label("ناظرین کی ونڈو کھولیں", "Open audience window"),
  );
  audience.addEventListener("click", () => openAudience());
  const top = el(
    "div",
    { class: "pv-top" },
    el("div", { class: "pv-time" }, icon("timer", 18), timer, pause, reset),
    el("div", { class: "pv-clockbox" }, icon("clock", 16), clock),
    audience,
  );
  S.pv = { timer, clock, audience };
  const notes = el("div", { class: "pv-notes", dir: "rtl" });
  let size = +(store("dikhao-notes-size") || 30);
  const setSize = (d) => {
    size = Math.max(16, Math.min(64, size + d));
    notes.style.fontSize = size + "px";
    store("dikhao-notes-size", String(size));
  };
  setSize(0);
  const nextBox = el("div", { class: "pv-next" });
  const nextInfo = el("div", { class: "pv-next-info" });
  const side = el(
    "div",
    { class: "pv-side" },
    el("div", { class: "pv-h" }, label("اگلی سلائیڈ", "Next slide")),
    nextBox,
    nextInfo,
    el(
      "div",
      { class: "pv-h pv-notes-h" },
      label("نوٹس", "Notes"),
      el("span", { class: "pv-zoom" }, btn("minus", "چھوٹے حروف", "Smaller text", () => setSize(-4)), btn("plus", "بڑے حروف", "Larger text", () => setSize(4))),
    ),
    notes,
  );
  Object.assign(S.pv, { notes, nextBox, nextInfo });
  const main = el("div", { class: "pv-main" }, el("div", { class: "pv-cur" }, S.view.root), side);
  S.root.append(top, main);
}
function updatePresenter() {
  const n = S.order.length;
  const cur = S.idx < n ? slideAt(S.idx) : null;
  S.pv.notes.textContent = cur ? cur.notes || "" : "";
  if (cur && !cur.notes) S.pv.notes.appendChild(el("span", { class: "pv-empty" }, label("اس سلائیڈ پر کوئی نوٹس نہیں", "No notes on this slide")));
  S.pv.nextBox.innerHTML = "";
  const left = S.steps.length - S.step;
  if (cur && left > 0) S.pv.nextInfo.replaceChildren(label(`اسی سلائیڈ پر ابھی ${left} حصے باقی ہیں`, `${left} more on this slide`));
  else S.pv.nextInfo.replaceChildren();
  const nx = S.idx + 1 < n ? slideAt(S.idx + 1) : null;
  if (nx) {
    const w = Math.max(160, Math.min(S.pv.nextBox.clientWidth || 320, 420));
    S.pv.nextBox.appendChild(renderThumb(S.deck, nx, w));
  } else S.pv.nextBox.appendChild(el("div", { class: "pv-last" }, label("یہ آخری سلائیڈ ہے", "This is the last slide")));
}
function tick() {
  if (!S) return;
  if (S.pv) {
    const ms = (S.paused ? S.pausedAt : Date.now()) - S.t0;
    S.pv.timer.textContent = fmtTime(ms);
    S.pv.clock.textContent = clockNow();
  }
}

// ---------------- audience window (second screen) ----------------
function send(msg) {
  if (S && S.chan) {
    try {
      S.chan.postMessage({ ...msg, deck: S.deck.id, from: S.me });
    } catch {}
  }
}
function sendState() {
  if (!S) return;
  send({ t: "state", idx: S.idx, step: S.step, black: S.black, slide: S.order[S.idx] || null });
}
function openChannel() {
  S.me = Math.random().toString(36).slice(2);
  if (!("BroadcastChannel" in window)) return;
  try {
    S.chan = new BroadcastChannel("dikhao-show");
  } catch {
    return;
  }
  S.chan.onmessage = (ev) => {
    const m = ev.data || {};
    if (!S || m.deck !== S.deck.id || m.from === S.me) return;
    if (m.t === "hello") {
      sendState();
      const id = S.order[S.idx];
      if (id) send({ t: "ink", id, strokes: S.ink[id] || [] });
      if (S.pv) S.pv.audience.classList.add("linked");
    } else if (m.t === "state") {
      const i = m.slide ? S.order.indexOf(m.slide) : m.idx;
      if (i >= 0 && (i !== S.idx || m.step !== S.step)) go(i, m.step, { fromSync: true, animate: i === S.idx && m.step === S.step + 1, dir: i >= S.idx ? 1 : -1 });
      if ((m.black || null) !== S.black) setBlack(m.black || S.black, true);
    } else if (m.t === "ink") {
      S.ink[m.id] = m.strokes;
      if (S.order[S.idx] === m.id) S.view.setStrokes(m.strokes);
    } else if (m.t === "laser") S.view.setLaser(m.p);
    else if (m.t === "end" && S.opts.audience) endShow(true);
  };
  if (S.opts.audience) send({ t: "hello" });
}
function openAudience() {
  const base = location.href.split("#")[0];
  let w = null;
  try {
    w = window.open(base + "#show/" + S.deck.id, "dikhao-audience", "popup,width=1024,height=640");
  } catch {}
  if (!w) toast("ونڈو نہیں کھلی۔ براؤزر میں پاپ اپ کی اجازت دیں", "The window did not open. Allow pop ups for this site", "warn");
  else toast("نئی ونڈو کو پروجیکٹر والی اسکرین پر لے جائیں اور F دبائیں", "Move the new window to the projector screen and press F");
}

// ---------------- phone remote ----------------
function remoteState() {
  const n = S.order.length;
  const cur = S.idx < n ? slideAt(S.idx) : null;
  const titleOf = (s) => {
    if (!s) return "";
    const t = s.items.find((i) => i.role === "title" && i.html) || s.items.find((i) => i.type === "text" && i.html);
    if (!t) return "";
    const d = document.createElement("div");
    d.innerHTML = t.html;
    return d.textContent.trim().slice(0, 120);
  };
  return {
    idx: S.idx,
    total: n,
    step: S.step,
    steps: S.steps.length,
    black: S.black,
    title: titleOf(cur),
    notes: cur ? (cur.notes || "").slice(0, 4000) : "",
    next: S.idx + 1 < n ? titleOf(slideAt(S.idx + 1)) : "",
    elapsed: (S.paused ? S.pausedAt : Date.now()) - S.t0,
  };
}
async function openRemote() {
  remoteDialog({
    root: S.root,
    current: () => S && S.remote,
    attach: (host) => {
      if (!S) return host.stop();
      if (S.remote) S.remote.stop();
      S.remote = host;
      host.publish(remoteState());
    },
    onCmd: (c) => {
      if (!S) return;
      if (c.cmd === "next") next();
      else if (c.cmd === "prev") prev();
      else if (c.cmd === "black") setBlack("black");
      else if (c.cmd === "goto" && c.n >= 1) goTo(c.n - 1);
    },
  });
}
