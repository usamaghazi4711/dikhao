// Ribbon tab "سلائیڈ شو · Slide show": start the show, transitions, build animations, auto play.
import { app, commit, currentSlide, selectedItems, flushSave } from "../core/state.js";
import { el, icon, label, toast } from "../ui/dom.js";
import { BUILDS, TRANSITIONS, applySteps, buildOrder, buildSteps, startShow } from "../present/show.js";
import { bigBtn, group, medBtn, noFocus, col, row } from "./ribbon.js";
import { ctx } from "./ctx.js";

export function present(fromCurrent, presenter = false) {
  flushSave();
  startShow(app.deck, {
    from: fromCurrent ? app.slideId : null,
    presenter,
    onExit: () => {},
  });
}

function setTransition(type, all) {
  const dur = (currentSlide().transition && currentSlide().transition.dur) || 0.6;
  const list = all ? app.deck.slides : [currentSlide()];
  for (const s of list) s.transition = type === "none" ? null : { type, dur };
  commit("transition", {});
  refreshShowTab();
  if (!all && type !== "none") previewTransition();
  if (all) toast("سب سلائیڈوں پر لگا دیا", "Applied to all slides");
}
function setDuration(d) {
  const s = currentSlide();
  if (!s.transition) return;
  s.transition.dur = d;
  commit("transition", {});
}
function previewTransition() {
  const node = ctx.scaler && ctx.scaler.querySelector(".slide");
  const t = currentSlide().transition;
  if (!node || !t || !node.animate) return;
  const opt = { duration: (t.dur || 0.6) * 1000, easing: "cubic-bezier(.3,.6,.2,1)" };
  const k = {
    fade: [{ opacity: 0 }, { opacity: 1 }],
    push: [{ transform: "translateX(-100%)" }, { transform: "none" }],
    cover: [{ transform: "translateX(-100%)" }, { transform: "none" }],
    wipe: [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }],
    zoom: [
      { opacity: 0, transform: "scale(.82)" },
      { opacity: 1, transform: "none" },
    ],
  }[t.type];
  if (k) node.animate(k, opt);
}

function buildTargets() {
  return selectedItems().filter((i) => i.type !== "placeholder");
}
function setBuild(type) {
  const items = buildTargets();
  if (!items.length) return toast("پہلے کوئی چیز منتخب کریں", "Select something first", "warn");
  const s = currentSlide();
  let max = Math.max(-1, ...buildOrder(s).map((it) => it.build.order ?? s.items.indexOf(it)));
  for (const it of items) {
    if (type === "none") delete it.build;
    else if (it.build) it.build.type = type;
    else it.build = { type, by: it.type === "text" ? "para" : "item", order: ++max };
  }
  commit("build", {});
  refreshShowTab();
  if (type !== "none") previewBuild(items.map((i) => i.id));
}
function toggleByPara() {
  const items = buildTargets().filter((i) => i.build && (i.type === "text" || i.type === "shape"));
  if (!items.length) return;
  const on = !items.every((i) => i.build.by === "para");
  for (const it of items) it.build.by = on ? "para" : "item";
  commit("build", {});
  refreshShowTab();
}
function moveBuild(d) {
  const s = currentSlide();
  const list = buildOrder(s);
  list.forEach((it, i) => (it.build.order = i));
  const sel = buildTargets().filter((i) => i.build);
  if (sel.length !== 1) return;
  const i = list.indexOf(sel[0]),
    j = i + d;
  if (j < 0 || j >= list.length) return;
  [list[i].build.order, list[j].build.order] = [list[j].build.order, list[i].build.order];
  commit("build", {});
  refreshShowTab();
  drawBadges();
}
// Play the builds of the current slide on the canvas.
function previewBuild(onlyIds) {
  const node = ctx.scaler && ctx.scaler.querySelector(".slide");
  if (!node) return;
  const steps = buildSteps(currentSlide()).filter((s) => !onlyIds || onlyIds.includes(s.id));
  if (!steps.length) return;
  const clone = node.cloneNode(true);
  clone.classList.add("build-preview");
  node.after(clone);
  node.style.visibility = "hidden";
  applySteps(clone, steps, 0, false);
  let k = 0;
  const t = setInterval(() => {
    k++;
    applySteps(clone, steps, k, true);
    if (k >= steps.length) {
      clearInterval(t);
      setTimeout(() => {
        clone.remove();
        node.style.visibility = "";
      }, 700);
    }
  }, 650);
}

// Small numbers on the canvas that show build order while this tab is open.
export function drawBadges() {
  if (!ctx.scaler) return;
  ctx.scaler.querySelectorAll(".build-badge").forEach((b) => b.remove());
  if (!app.showTab) return;
  const s = currentSlide();
  buildOrder(s).forEach((it, i) => {
    const b = el("div", { class: "build-badge", style: { left: it.x - 24 + "px", top: it.y - 24 + "px" } }, String(i + 1));
    ctx.scaler.appendChild(b);
  });
}

const refs = {};
function chip(id, ur, en, ic, fn, refKey) {
  const b = noFocus(el("button", { class: "fx-chip", type: "button", title: `${ur} · ${en}`, dataset: { v: id, k: refKey } }, icon(ic, 16), label(ur, en)));
  b.addEventListener("click", () => fn(id));
  (refs[refKey] = refs[refKey] || []).push(b);
  return b;
}

export function showTab() {
  refs.trans = [];
  refs.build = [];
  const dur = el("select", { class: "field rb-select", title: "دورانیہ · Duration" });
  dur.setAttribute("dir", "ltr");
  for (const d of [0.3, 0.6, 1, 1.5, 2]) dur.appendChild(el("option", { value: String(d) }, `${d} s`));
  dur.addEventListener("change", () => setDuration(+dur.value));
  refs.dur = dur;
  const auto = el("select", { class: "field rb-select", title: "خود بخود اگلی سلائیڈ · Auto advance", dir: "ltr" });
  auto.appendChild(el("option", { value: "0" }, "بند · Off"));
  for (const s of [3, 5, 8, 10, 15, 20, 30, 60]) auto.appendChild(el("option", { value: String(s) }, `${s} s`));
  auto.addEventListener("change", () => {
    app.deck.show = { ...(app.deck.show || {}), auto: +auto.value };
    commit("show", {});
  });
  refs.auto = auto;
  const loop = el("input", { type: "checkbox" });
  loop.addEventListener("change", () => {
    app.deck.show = { ...(app.deck.show || {}), loop: loop.checked };
    commit("show", {});
  });
  refs.loop = loop;
  const byPara = el("input", { type: "checkbox" });
  byPara.addEventListener("change", toggleByPara);
  refs.byPara = byPara;
  const tabs = [
    group(
      "شروع کریں",
      "Start",
      bigBtn("play", "شروع سے", "From start", () => present(false), { kbd: "F5" }),
      col(
        medBtn("monitor-play", "اسی سلائیڈ سے", "From this slide", () => present(true), { kbd: "Shift+F5" }),
        medBtn("presentation", "مقرر کا منظر", "Presenter view", () => present(true, true)),
      ),
    ),
    group(
      "سلائیڈ بدلنے کا انداز",
      "Transition",
      el("div", { class: "fx-row" }, ...TRANSITIONS.map(([id, ur, en, ic]) => chip(id, ur, en, ic, (v) => setTransition(v, false), "trans"))),
      col(
        el("label", { class: "rb-field" }, label("وقت", "Time"), dur),
        medBtn("copy-plus", "سب پر لگائیں", "Apply to all", () => setTransition((currentSlide().transition || { type: "none" }).type, true)),
      ),
    ),
    group(
      "حرکت",
      "Animation",
      el("div", { class: "fx-row" }, ...BUILDS.map(([id, ur, en, ic]) => chip(id, ur, en, ic, setBuild, "build"))),
      col(
        el("label", { class: "rb-check" }, byPara, label("ایک ایک لائن", "Line by line")),
        row(
          medBtn("arrow-up", "پہلے", "Earlier", () => moveBuild(-1)),
          medBtn("arrow-down", "بعد میں", "Later", () => moveBuild(1)),
        ),
        medBtn("play", "دیکھیں", "Preview", () => previewBuild()),
      ),
    ),
    group(
      "خود چلائیں",
      "Auto play",
      col(
        el("label", { class: "rb-field" }, label("ہر سلائیڈ", "Each slide"), auto),
        el("label", { class: "rb-check" }, loop, label("بار بار چلائیں", "Loop")),
      ),
    ),
  ];
  setTimeout(refreshShowTab, 0);
  return tabs;
}

export function refreshShowTab() {
  if (!refs.trans || !app.deck) return;
  const s = currentSlide();
  const t = (s.transition && s.transition.type) || "none";
  refs.trans.forEach((b) => b.classList.toggle("on", b.dataset.v === t));
  if (refs.dur) {
    refs.dur.value = String((s.transition && s.transition.dur) || 0.6);
    refs.dur.disabled = t === "none";
  }
  const items = buildTargets();
  const types = new Set(items.map((i) => (i.build && i.build.type) || "none"));
  refs.build.forEach((b) => {
    b.classList.toggle("on", items.length > 0 && types.size === 1 && types.has(b.dataset.v));
    b.disabled = !items.length;
  });
  const paraItems = items.filter((i) => i.build && (i.type === "text" || i.type === "shape"));
  refs.byPara.disabled = !paraItems.length;
  refs.byPara.checked = paraItems.length > 0 && paraItems.every((i) => i.build.by === "para");
  const show = app.deck.show || {};
  refs.auto.value = String(show.auto || 0);
  refs.loop.checked = !!show.loop;
  drawBadges();
}
