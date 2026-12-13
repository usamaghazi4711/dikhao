// Selecting, moving, resizing and rotating objects on the slide, with snap guides.
import { app, commit, currentSlide, itemById } from "../core/state.js";
import { deckSize, deckTheme } from "../core/model.js";
import { bbox, hasText, linePoints, normRot, rotatePoint, setLinePoints, unionBox } from "../core/items.js";
import { isDarkSlide, renderItem } from "../render/slide.js";
import { el, icon } from "../ui/dom.js";
import { ctx, clientToSlide, itemNode, realHeight, toSlide } from "./ctx.js";
import { startEditing, stopEditing } from "./editor.js";
import { refreshRibbon } from "./ribbon.js";
import { pickForPlaceholder } from "./insert.js";

const SNAP_PX = 7; // on screen

// ---------- selection helpers ----------
export function groupMembers(slide, gid) {
  return slide.items.filter((i) => i.groupId === gid).map((i) => i.id);
}

// Clicking one member of a group selects the whole group (unless you went inside the group).
export function expandToGroups(ids) {
  const slide = currentSlide();
  const out = new Set();
  for (const id of ids) {
    const it = itemById(id, slide);
    if (!it) continue;
    if (it.groupId && app.groupEdit !== it.groupId)
      groupMembers(slide, it.groupId).forEach((m) => out.add(m));
    else out.add(id);
  }
  return Array.from(out);
}

export function selectOnly(ids) {
  app.sel = expandToGroups(ids);
  const slide = currentSlide();
  if (app.groupEdit && !app.sel.every((id) => (itemById(id, slide) || {}).groupId === app.groupEdit))
    app.groupEdit = null;
  renderSelection();
  refreshRibbon();
}

export function clearSelection() {
  app.sel = [];
  app.groupEdit = null;
  renderSelection();
  refreshRibbon();
}

function selectedObjects() {
  const slide = currentSlide();
  return app.sel.map((id) => itemById(id, slide)).filter(Boolean);
}

function boxOf(it) {
  return bbox(it, realHeight(it));
}

// ---------- drawing the selection ----------
export function renderSelection() {
  const layer = ctx.sel;
  if (!layer || !ctx.slide) return;
  layer.innerHTML = "";
  const slide = currentSlide();
  app.sel = app.sel.filter((id) => itemById(id, slide));
  const items = selectedObjects();
  if (!items.length) return;

  if (items.length === 1) {
    const it = items[0];
    if (it.type === "line") return drawLineSelection(layer, it);
    const h = realHeight(it);
    const frame = el("div", {
      class: "sel-frame" + (app.editing === it.id ? " is-editing" : "") + (it.locked ? " is-locked" : ""),
      style: {
        left: it.x + "px",
        top: it.y + "px",
        width: it.w + "px",
        height: h + "px",
        transform: it.rot ? `rotate(${it.rot}deg)` : null,
      },
      dataset: { id: it.id },
    });
    if (hasText(it) || it.type === "image" || it.type === "icon")
      for (const side of ["n", "s", "e", "w"])
        frame.appendChild(el("div", { class: "sel-edge e-" + side, dataset: { id: it.id } }));
    if (!it.locked && app.editing !== it.id) addHandles(frame, it.id, false, it);
    if (!it.locked && it.type === "table" && !it.rot) addColumnGrips(layer, it, h);
    if (it.locked) frame.appendChild(el("div", { class: "lock-badge" }, icon("lock", 14)));
    if (app.groupEdit) frame.classList.add("in-group");
    layer.appendChild(frame);
    return;
  }

  // Several objects: a thin outline on each, one frame around all of them.
  const boxes = [];
  for (const it of items) {
    const h = realHeight(it);
    boxes.push(boxOf(it));
    if (it.type === "line") {
      const [a, b] = linePoints(it);
      layer.appendChild(lineMark(a, b));
    } else
      layer.appendChild(
        el("div", {
          class: "sel-member" + (it.locked ? " is-locked" : ""),
          style: {
            left: it.x + "px",
            top: it.y + "px",
            width: it.w + "px",
            height: h + "px",
            transform: it.rot ? `rotate(${it.rot}deg)` : null,
          },
        }),
      );
  }
  const u = unionBox(boxes);
  const allLocked = items.every((i) => i.locked);
  const isGroup = items[0].groupId && items.every((i) => i.groupId === items[0].groupId);
  const frame = el("div", {
    class: "sel-frame multi" + (isGroup ? " group" : ""),
    style: { left: u.x + "px", top: u.y + "px", width: u.w + "px", height: u.h + "px" },
  });
  if (!allLocked) addHandles(frame, "", true, null);
  layer.appendChild(frame);
}

function addHandles(frame, id, multi, it) {
  const small = it && it.type === "shape" && (it.h <= 12 || it.w <= 12);
  for (const d of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) {
    if (small && d.length === 2) continue;
    frame.appendChild(
      el("div", { class: "h-handle d-" + d, dataset: { dir: d, id, multi: multi ? "1" : "" } }),
    );
  }
  if (!small) {
    frame.appendChild(el("div", { class: "rot-stem" }));
    frame.appendChild(
      el(
        "div",
        { class: "h-rot", dataset: { id, multi: multi ? "1" : "" }, title: "گھمائیں · Rotate (Shift: 15°)" },
        icon("rotate-cw", 12),
      ),
    );
  }
}

function lineMark(a, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y),
    ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return el("div", {
    class: "line-mark",
    style: { left: a.x + "px", top: a.y + "px", width: len + "px", transform: `rotate(${ang}deg)` },
  });
}

function drawLineSelection(layer, it) {
  const [a, b] = linePoints(it);
  layer.appendChild(lineMark(a, b));
  if (it.locked) return;
  for (const [key, p] of [
    ["a", a],
    ["b", b],
  ])
    layer.appendChild(
      el("div", {
        class: "h-end",
        dataset: { end: key, id: it.id },
        style: { left: p.x + "px", top: p.y + "px" },
      }),
    );
}

function addColumnGrips(layer, it, h) {
  let acc = 0;
  for (let i = 0; i < it.cols.length - 1; i++) {
    acc += it.cols[i];
    const x = it.x + it.w - acc * it.w;
    layer.appendChild(
      el("div", {
        class: "col-grip",
        dataset: { id: it.id, col: String(i) },
        style: { left: x + "px", top: it.y + "px", height: h + "px" },
      }),
    );
  }
}

// ---------- guides ----------
function clearGuides() {
  if (ctx.sel) ctx.sel.querySelectorAll(".guide").forEach((g) => g.remove());
}
function drawGuides(gx, gy) {
  clearGuides();
  const { w, h } = deckSize(app.deck);
  for (const x of gx)
    ctx.sel.appendChild(
      el("div", { class: "guide v", style: { left: x + "px", top: "0", height: h + "px" } }),
    );
  for (const y of gy)
    ctx.sel.appendChild(
      el("div", { class: "guide h", style: { top: y + "px", left: "0", width: w + "px" } }),
    );
}

function snapTargets(excludeIds) {
  const { w, h } = deckSize(app.deck);
  const xs = [0, w / 2, w],
    ys = [0, h / 2, h];
  for (const it of currentSlide().items) {
    if (excludeIds.has(it.id) || it.type === "placeholder") continue;
    const b = boxOf(it);
    xs.push(b.x, b.x + b.w / 2, b.r);
    ys.push(b.y, b.y + b.h / 2, b.b);
  }
  return { xs, ys };
}

// Best snap for a set of edge values; returns { delta, at } or null.
function bestSnap(values, targets) {
  const th = SNAP_PX / ctx.zoom;
  let best = null;
  for (const v of values)
    for (const t of targets) {
      const d = t - v;
      if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.delta))) best = { delta: d, at: t };
    }
  return best;
}

// ---------- redraw one object while dragging ----------
export function redrawItem(it) {
  const old = itemNode(it.id);
  if (!old) return;
  const n = renderItem(deckTheme(app.deck), it, isDarkSlide(currentSlide()), "edit");
  if (n) old.replaceWith(n);
}

function placeNode(it) {
  const n = itemNode(it.id);
  if (!n) return;
  if (it.type === "line") return redrawItem(it);
  n.style.left = it.x + "px";
  n.style.top = it.y + "px";
  n.style.transform = it.rot ? `rotate(${it.rot}deg)` : "";
}

// ---------- pointer down on the stage ----------
export function onStagePointerDown(e) {
  if (e.button === 2) return;
  const ae = document.activeElement;
  if (
    ae &&
    (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT") &&
    !ae.closest(".stage")
  )
    ae.blur();

  const t = e.target;
  const rotH = t.closest(".h-rot");
  if (rotH) return (e.preventDefault(), startRotate(e, rotH.dataset.multi === "1"));
  const hh = t.closest(".h-handle");
  if (hh)
    return (
      e.preventDefault(),
      hh.dataset.multi === "1"
        ? startGroupResize(e, hh.dataset.dir)
        : startResize(e, hh.dataset.id, hh.dataset.dir)
    );
  const he = t.closest(".h-end");
  if (he) return (e.preventDefault(), startLineEnd(e, he.dataset.id, he.dataset.end));
  const cg = t.closest(".col-grip");
  if (cg) return (e.preventDefault(), startColumnResize(e, cg.dataset.id, +cg.dataset.col));
  const edge = t.closest(".sel-edge");
  if (edge) return (e.preventDefault(), dragItems(e, edge.dataset.id, false, null));
  const phb = t.closest(".pic-ph-btn");
  if (phb) {
    e.preventDefault();
    if (app.editing) stopEditing();
    selectOnly([phb.dataset.ph]);
    pickForPlaceholder(phb.dataset.ph);
    return;
  }

  const node = t.closest(".slide .item");
  if (!node) {
    if (app.editing) stopEditing();
    if (app.sel.length || app.groupEdit) clearSelection();
    if (t.closest(".stage")) startMarquee(e);
    return;
  }
  const id = node.dataset.id;
  const it = itemById(id);
  if (!it) return;

  // Already typing in this object: let the click place the caret, unless it is another table cell.
  if (app.editing === id) {
    const td = t.closest("td[data-cell]");
    if (it.type === "table" && td && td.dataset.cell !== app.editCell) {
      e.preventDefault();
      stopEditing();
      startEditing(id, e.clientX, e.clientY);
      return;
    }
    if (t.closest(".txt")) return;
  }
  e.preventDefault();
  if (app.editing && app.editing !== id) stopEditing();

  const wasOnly = app.sel.length === 1 && app.sel[0] === id;
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    const ids = expandToGroups([id]);
    const allIn = ids.every((x) => app.sel.includes(x));
    app.sel = allIn
      ? app.sel.filter((x) => !ids.includes(x))
      : app.sel.concat(ids.filter((x) => !app.sel.includes(x)));
    renderSelection();
    refreshRibbon();
    return;
  }
  let enterGroup = null;
  if (it.groupId && app.groupEdit !== it.groupId) {
    const members = groupMembers(currentSlide(), it.groupId);
    const same = members.length === app.sel.length && members.every((m) => app.sel.includes(m));
    if (same) enterGroup = it.groupId;
    else app.sel = members;
  } else if (!app.sel.includes(id)) {
    app.sel = [id];
    if (app.groupEdit && it.groupId !== app.groupEdit) app.groupEdit = null;
  }
  renderSelection();
  refreshRibbon();
  // A plain text box starts typing on click. Shapes start on the second click. Tables type in the clicked cell.
  const clickEdit =
    it.type === "text" || it.type === "table" || (it.type === "shape" && hasText(it) && wasOnly);
  dragItems(e, id, clickEdit, enterGroup);
}

// ---------- move ----------
function dragItems(e, id, clickEdit, enterGroup) {
  const slide = currentSlide();
  const moving = app.sel.map((s) => itemById(s, slide)).filter((i) => i && !i.locked);
  const start = moving.map((i) => ({ i, x: i.x, y: i.y }));
  const ids = new Set(app.sel);
  const box0 = unionBox(moving.map(boxOf));
  const targets = moving.length ? snapTargets(ids) : null;
  const sx = e.clientX,
    sy = e.clientY;
  let dragged = false;
  const move = (ev) => {
    const px = ev.clientX - sx,
      py = ev.clientY - sy;
    if (!dragged && Math.hypot(px, py) < 4) return;
    if (!moving.length) return;
    dragged = true;
    let dx = toSlide(px),
      dy = toSlide(py);
    const gx = [],
      gy = [];
    if (!ev.altKey && box0) {
      const snx = bestSnap([box0.x + dx, box0.x + box0.w / 2 + dx, box0.r + dx], targets.xs);
      const sny = bestSnap([box0.y + dy, box0.y + box0.h / 2 + dy, box0.b + dy], targets.ys);
      if (snx) ((dx += snx.delta), gx.push(snx.at));
      if (sny) ((dy += sny.delta), gy.push(sny.at));
    }
    dx = Math.round(dx);
    dy = Math.round(dy);
    for (const s of start) {
      s.i.x = s.x + dx;
      s.i.y = s.y + dy;
      placeNode(s.i);
    }
    renderSelection();
    drawGuides(gx, gy);
  };
  const up = (ev) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    clearGuides();
    if (dragged) {
      commit(null, { thumb: slide.id });
      return;
    }
    if (enterGroup) {
      app.groupEdit = enterGroup;
      app.sel = [id];
      renderSelection();
      refreshRibbon();
      return;
    }
    const it = itemById(id, slide);
    if (clickEdit && it && !it.locked && app.sel.length === 1 && hasText(it))
      startEditing(id, ev.clientX, ev.clientY);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

// ---------- rubber band selection ----------
function startMarquee(e) {
  const p0 = clientToSlide(e.clientX, e.clientY);
  let box = null;
  const move = (ev) => {
    const p = clientToSlide(ev.clientX, ev.clientY);
    if (!box && Math.hypot(p.x - p0.x, p.y - p0.y) * ctx.zoom < 5) return;
    if (!box) {
      box = el("div", { class: "marquee" });
      ctx.sel.appendChild(box);
    }
    const x = Math.min(p.x, p0.x),
      y = Math.min(p.y, p0.y);
    Object.assign(box.style, {
      left: x + "px",
      top: y + "px",
      width: Math.abs(p.x - p0.x) + "px",
      height: Math.abs(p.y - p0.y) + "px",
    });
    box._r = { x, y, r: Math.max(p.x, p0.x), b: Math.max(p.y, p0.y) };
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    if (!box) return;
    const r = box._r;
    box.remove();
    if (!r) return;
    const hit = currentSlide()
      .items.filter((it) => it.type !== "placeholder")
      .filter((it) => {
        const b = boxOf(it);
        return b.x >= r.x && b.y >= r.y && b.r <= r.r && b.b <= r.b;
      })
      .map((it) => it.id);
    if (hit.length) selectOnly(hit);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

// ---------- resize one object (works when rotated) ----------
function startResize(e, id, dir) {
  const slide = currentSlide();
  const it = itemById(id, slide);
  if (!it || it.locked) return;
  const h0 = realHeight(it);
  const s = { x: it.x, y: it.y, w: it.w, h: h0, rot: it.rot || 0 };
  const c0 = { x: s.x + s.w / 2, y: s.y + s.h / 2 };
  const sxD = dir.includes("e") ? 1 : dir.includes("w") ? -1 : 0;
  const syD = dir.includes("s") ? 1 : dir.includes("n") ? -1 : 0;
  const minW = it.type === "text" || it.type === "table" ? 40 : 8;
  const minH = it.type === "text" || it.type === "table" ? 30 : it.type === "shape" ? 4 : 8;
  const keepAspectByDefault = (it.type === "image" || it.type === "icon") && dir.length === 2;
  const targets = snapTargets(new Set([id]));
  const startX = e.clientX,
    startY = e.clientY;
  const move = (ev) => {
    const d = { x: toSlide(ev.clientX - startX), y: toSlide(ev.clientY - startY) };
    const local = rotatePoint(d, { x: 0, y: 0 }, -s.rot);
    let nw = sxD ? s.w + sxD * local.x : s.w;
    let nh = syD ? s.h + syD * local.y : s.h;
    const gx = [],
      gy = [];
    // Snap the moving edges when not rotated.
    if (!s.rot && !ev.altKey) {
      if (sxD) {
        const edge = sxD > 0 ? s.x + nw : s.x + s.w - nw;
        const sn = bestSnap([edge], targets.xs);
        if (sn) ((nw += sxD * sn.delta), gx.push(sn.at));
      }
      if (syD) {
        const edge = syD > 0 ? s.y + nh : s.y + s.h - nh;
        const sn = bestSnap([edge], targets.ys);
        if (sn) ((nh += syD * sn.delta), gy.push(sn.at));
      }
    }
    if (keepAspectByDefault !== ev.shiftKey && sxD && syD) {
      const ratio = s.w / s.h;
      if (Math.abs(nw / s.w) > Math.abs(nh / s.h)) nh = nw / ratio;
      else nw = nh * ratio;
    }
    nw = Math.max(minW, nw);
    nh = Math.max(minH, nh);
    const anchor = rotatePoint({ x: c0.x - (sxD * s.w) / 2, y: c0.y - (syD * s.h) / 2 }, c0, s.rot);
    const nc = rotatePoint({ x: anchor.x + (sxD * nw) / 2, y: anchor.y + (syD * nh) / 2 }, anchor, s.rot);
    Object.assign(it, {
      x: Math.round(nc.x - nw / 2),
      y: Math.round(nc.y - nh / 2),
      w: Math.round(nw),
      h: Math.round(nh),
    });
    redrawItem(it);
    renderSelection();
    drawGuides(gx, gy);
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    clearGuides();
    commit(null, { thumb: slide.id, canvas: it.type === "table" });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

// ---------- resize several objects together ----------
function startGroupResize(e, dir) {
  const slide = currentSlide();
  const items = selectedObjects().filter((i) => !i.locked);
  if (!items.length) return;
  const b0 = unionBox(selectedObjects().map(boxOf));
  const starts = items.map((i) => ({ i, x: i.x, y: i.y, w: i.w, h: realHeight(i) }));
  const sxD = dir.includes("e") ? 1 : dir.includes("w") ? -1 : 0;
  const syD = dir.includes("s") ? 1 : dir.includes("n") ? -1 : 0;
  const ax = sxD > 0 ? b0.x : b0.r,
    ay = syD > 0 ? b0.y : b0.b;
  const startX = e.clientX,
    startY = e.clientY;
  const move = (ev) => {
    const dx = toSlide(ev.clientX - startX),
      dy = toSlide(ev.clientY - startY);
    let fx = sxD ? Math.max(0.05, (b0.w + sxD * dx) / b0.w) : 1;
    let fy = syD ? Math.max(0.05, (b0.h + syD * dy) / b0.h) : 1;
    if (ev.shiftKey || (sxD && syD)) {
      const f = sxD && syD ? Math.max(fx, fy) : sxD ? fx : fy;
      fx = sxD || ev.shiftKey ? f : 1;
      fy = syD || ev.shiftKey ? f : 1;
    }
    const nx0 = sxD ? (sxD > 0 ? ax : ax - b0.w * fx) : b0.x;
    const ny0 = syD ? (syD > 0 ? ay : ay - b0.h * fy) : b0.y;
    for (const s of starts) {
      s.i.x = Math.round(nx0 + (s.x - b0.x) * fx);
      s.i.y = Math.round(ny0 + (s.y - b0.y) * fy);
      s.i.w = Math.max(4, Math.round(s.w * fx));
      s.i.h = Math.max(4, Math.round(s.h * fy));
      redrawItem(s.i);
    }
    renderSelection();
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    commit(null, { thumb: slide.id, canvas: true });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

// ---------- rotate ----------
function startRotate(e, multi) {
  const slide = currentSlide();
  const items = selectedObjects().filter((i) => !i.locked);
  if (!items.length) return;
  let c;
  if (!multi) {
    const it = items[0];
    c = { x: it.x + it.w / 2, y: it.y + realHeight(it) / 2 };
  } else {
    const u = unionBox(selectedObjects().map(boxOf));
    c = { x: u.x + u.w / 2, y: u.y + u.h / 2 };
  }
  const p0 = clientToSlide(e.clientX, e.clientY);
  const a0 = Math.atan2(p0.y - c.y, p0.x - c.x);
  const starts = items.map((i) => ({
    i,
    rot: i.rot || 0,
    cx: i.x + i.w / 2,
    cy: i.y + realHeight(i) / 2,
    h: realHeight(i),
    pts: i.type === "line" ? linePoints(i) : null,
  }));
  const tip = el("div", { class: "rot-tip" });
  ctx.sel.appendChild(tip);
  const move = (ev) => {
    const p = clientToSlide(ev.clientX, ev.clientY);
    let delta = ((Math.atan2(p.y - c.y, p.x - c.x) - a0) * 180) / Math.PI;
    if (!multi) {
      let target = starts[0].rot + delta;
      if (ev.shiftKey) target = Math.round(target / 15) * 15;
      else {
        const near = Math.round(target / 90) * 90;
        if (Math.abs(target - near) < 4) target = near;
      }
      delta = target - starts[0].rot;
    } else if (ev.shiftKey) delta = Math.round(delta / 15) * 15;
    for (const s of starts) {
      if (s.i.type === "line") {
        const [a, b] = s.pts.map((q) => rotatePoint(q, c, delta));
        setLinePoints(s.i, a, b);
        redrawItem(s.i);
        continue;
      }
      if (multi) {
        const nc = rotatePoint({ x: s.cx, y: s.cy }, c, delta);
        s.i.x = Math.round(nc.x - s.i.w / 2);
        s.i.y = Math.round(nc.y - s.h / 2);
      }
      s.i.rot = normRot(s.rot + delta);
      placeNode(s.i);
    }
    renderSelection();
    ctx.sel.appendChild(tip);
    const shown = multi ? normRot(delta) : starts[0].i.rot;
    tip.textContent = Math.round(shown) + "°";
    Object.assign(tip.style, { left: p.x + "px", top: p.y + "px" });
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    tip.remove();
    commit(null, { thumb: slide.id });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

// ---------- line end points ----------
function startLineEnd(e, id, which) {
  const slide = currentSlide();
  const it = itemById(id, slide);
  if (!it || it.locked) return;
  const [a0, b0] = linePoints(it);
  const fixed = which === "a" ? b0 : a0;
  const targets = snapTargets(new Set([id]));
  const move = (ev) => {
    let p = clientToSlide(ev.clientX, ev.clientY);
    if (ev.shiftKey) {
      // Keep the line at 0, 45 or 90 degrees.
      const ang = Math.atan2(p.y - fixed.y, p.x - fixed.x);
      const step = Math.PI / 4;
      const snapped = Math.round(ang / step) * step;
      const len = Math.hypot(p.x - fixed.x, p.y - fixed.y);
      p = { x: fixed.x + Math.cos(snapped) * len, y: fixed.y + Math.sin(snapped) * len };
    } else if (!ev.altKey) {
      const sx = bestSnap([p.x], targets.xs.concat([fixed.x])),
        sy = bestSnap([p.y], targets.ys.concat([fixed.y]));
      if (sx) p.x += sx.delta;
      if (sy) p.y += sy.delta;
    }
    if (which === "a") setLinePoints(it, p, fixed);
    else setLinePoints(it, fixed, p);
    redrawItem(it);
    renderSelection();
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    commit(null, { thumb: slide.id });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

// ---------- table column widths ----------
function startColumnResize(e, id, i) {
  const slide = currentSlide();
  const it = itemById(id, slide);
  if (!it) return;
  if (app.editing) stopEditing();
  const c0 = it.cols.slice();
  const startX = e.clientX;
  const MIN = 0.05;
  const move = (ev) => {
    const dx = toSlide(ev.clientX - startX) / it.w;
    // Columns run right to left: moving the border left makes column i wider.
    let a = c0[i] - dx,
      b = c0[i + 1] + dx;
    if (a < MIN) ((b -= MIN - a), (a = MIN));
    if (b < MIN) ((a -= MIN - b), (b = MIN));
    it.cols[i] = a;
    it.cols[i + 1] = b;
    redrawItem(it);
    renderSelection();
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    commit(null, { thumb: slide.id });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}
