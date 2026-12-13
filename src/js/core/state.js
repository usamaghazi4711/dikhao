import { History } from "./history.js";
import { saveDeck, setMeta, storageMode } from "./store.js";
import { SIZES, applyLayout, cloneItem, cloneSlide, deckSize, makeSlide, makeText, uid } from "./model.js";
import { debounce, toast } from "../ui/dom.js";
import { eachText } from "./items.js";

var warnedStorage = false,
  app = {
    view: "home",
    deck: null,
    slideId: null,
    sel: [],
    editing: null,
    editCell: null, // "row-col" while typing in a table cell
    groupEdit: null, // group id after clicking into a group
    history: new History(),
    save: "saved",
    notesOpen: true,
  },
  listeners = new Map();
function on(e, t) {
  (listeners.has(e) || listeners.set(e, new Set()), listeners.get(e).add(t));
}
function emit(e, t = {}) {
  (listeners.get(e) || []).forEach((n) => n(t));
}
function slideById(e) {
  return app.deck && app.deck.slides.find((t) => t.id === e);
}
function currentSlide() {
  return app.deck ? slideById(app.slideId) || app.deck.slides[0] : null;
}
function itemById(e, t = currentSlide()) {
  return t && t.items.find((n) => n.id === e);
}
function selectedItems() {
  let e = currentSlide();
  return e ? app.sel.map((t) => itemById(t, e)).filter(Boolean) : [];
}
function slideIndex(e = app.slideId) {
  return app.deck.slides.findIndex((t) => t.id === e);
}
function setSaveState(e) {
  app.save !== e &&
    ((app.save = e),
    emit("save", {
      state: e,
    }));
}
var saveSoon = debounce(async () => {
  if (app.deck)
    try {
      (await saveDeck(app.deck),
        setSaveState("saved"),
        storageMode() === "memory" &&
          !warnedStorage &&
          ((warnedStorage = true),
          toast(
            "یہ براؤزر ڈیوائس پر محفوظ کرنے نہیں دے رہا۔ ٹیب بند کرنے سے کام ضائع ہو جائے گا۔",
            "This browser is blocking storage. Work will be lost when the tab closes.",
            "warn",
          )));
    } catch (e) {
      (console.error(e), setSaveState("error"));
    }
}, 450);
function flushSave() {
  app.save === "saving" && saveSoon.flush();
}
function commit(
  e = null,
  t = {
    canvas: true,
    panel: true,
  },
) {
  app.deck &&
    ((app.deck.updatedAt = Date.now()),
    app.history.record(app.deck, app.slideId, e),
    setSaveState("saving"),
    saveSoon(),
    emit("change", t));
}
function openDeck(e) {
  ((app.deck = e),
    (app.slideId = e.slides[0] && e.slides[0].id),
    (app.sel = []),
    (app.editing = null),
    (app.editCell = null),
    (app.groupEdit = null),
    app.history.reset(e, app.slideId),
    (app.view = "editor"),
    setMeta("lastDeck", e.id).catch(() => {}));
}
function closeDeck() {
  (flushSave(), (app.deck = null), (app.view = "home"), (app.sel = []), (app.editing = null));
}
function goToSlide(e) {
  !slideById(e) ||
    e === app.slideId ||
    ((app.slideId = e),
    (app.sel = []),
    (app.editing = null),
    (app.editCell = null),
    (app.groupEdit = null),
    emit("change", {
      canvas: true,
      panelSel: true,
      ribbon: true,
    }));
}
function sortBySections(e) {
  let t = new Map(e.sections.map((a, i) => [a.id, i])),
    n = (a) => (a.sectionId && t.has(a.sectionId) ? t.get(a.sectionId) : -1);
  e.slides = e.slides
    .map((a, i) => [a, i])
    .sort((a, i) => n(a[0]) - n(i[0]) || a[1] - i[1])
    .map((a) => a[0]);
}
function nextLayoutAfter(e) {
  return e === "title" || e === "section" || e === "quote" || e === "big-number"
    ? "title-text"
    : e || "title-text";
}
function addSlide(e, t = app.slideId) {
  let n = app.deck,
    a = slideById(t),
    i = makeSlide(e || nextLayoutAfter(a && a.layout), n.size, a ? a.sectionId : null),
    o = a ? slideIndex(a.id) + 1 : n.slides.length;
  return (
    n.slides.splice(o, 0, i),
    (app.slideId = i.id),
    (app.sel = []),
    (app.editing = null),
    commit(null, {
      canvas: true,
      panel: true,
      ribbon: true,
    }),
    i
  );
}
function duplicateSlide(e = app.slideId) {
  let t = slideById(e);
  if (!t) return;
  let n = cloneSlide(t);
  (app.deck.slides.splice(slideIndex(e) + 1, 0, n),
    (app.slideId = n.id),
    (app.sel = []),
    (app.editing = null),
    commit(null, {
      canvas: true,
      panel: true,
      ribbon: true,
    }));
}
function deleteSlide(e = app.slideId) {
  let t = app.deck,
    n = slideIndex(e);
  n < 0 ||
    (t.slides.splice(n, 1),
    t.slides.length || t.slides.push(makeSlide("title", t.size)),
    app.slideId === e && (app.slideId = t.slides[Math.min(n, t.slides.length - 1)].id),
    (app.sel = []),
    (app.editing = null),
    commit(null, {
      canvas: true,
      panel: true,
      ribbon: true,
    }));
}
function toggleHidden(e = app.slideId) {
  let t = slideById(e);
  t &&
    ((t.hidden = !t.hidden),
    commit(null, {
      panel: true,
      ribbon: true,
    }));
}
function moveSlide(e, t, n) {
  let a = app.deck,
    i = slideIndex(e);
  if (i < 0) return;
  let [o] = a.slides.splice(i, 1);
  (t > i && t--,
    (t = Math.max(0, Math.min(a.slides.length, t))),
    a.slides.splice(t, 0, o),
    n !== void 0 && (o.sectionId = n),
    sortBySections(a),
    commit(null, {
      canvas: false,
      panel: true,
    }));
}
function moveSlideBy(e, t) {
  let a = slideIndex(e) + t;
  if (a < 0 || a >= app.deck.slides.length) return;
  let i = app.deck.slides[a];
  moveSlide(e, t > 0 ? a + 1 : a, i.sectionId);
}
function setLayout(e, t = app.slideId) {
  let n = slideById(t);
  !n ||
    n.layout === e ||
    (applyLayout(n, e, app.deck.size),
    (app.sel = []),
    (app.editing = null),
    commit(null, {
      canvas: true,
      panel: true,
      ribbon: true,
    }));
}
function addSection(e = app.slideId, t = "نیا حصہ") {
  let n = app.deck,
    a = slideById(e),
    i = {
      id: uid("sec"),
      title: t,
      collapsed: false,
    };
  if (!a) n.sections.push(i);
  else {
    let o = a.sectionId,
      s = o ? n.sections.findIndex((d) => d.id === o) : -1;
    n.sections.splice(s + 1, 0, i);
    let c = slideIndex(a.id);
    for (let d = c; d < n.slides.length && n.slides[d].sectionId === o; d++) n.slides[d].sectionId = i.id;
  }
  return (
    sortBySections(n),
    commit(null, {
      panel: true,
    }),
    i
  );
}
function renameSection(e, t) {
  let n = app.deck.sections.find((a) => a.id === e);
  !n ||
    !t ||
    ((n.title = t),
    commit(null, {
      panel: true,
    }));
}
function deleteSection(e) {
  let t = app.deck,
    n = t.sections.findIndex((i) => i.id === e);
  if (n < 0) return;
  let a = n > 0 ? t.sections[n - 1].id : null;
  (t.slides.forEach((i) => {
    i.sectionId === e && (i.sectionId = a);
  }),
    t.sections.splice(n, 1),
    sortBySections(t),
    commit(null, {
      panel: true,
    }));
}
function toggleSection(e) {
  let t = app.deck.sections.find((n) => n.id === e);
  t &&
    ((t.collapsed = !t.collapsed),
    commit("collapse", {
      panel: true,
    }));
}
function deleteSelected() {
  let e = currentSlide();
  if (!e || !app.sel.length) return;
  let t = new Set(app.sel);
  ((e.items = e.items.filter((n) => !t.has(n.id) || n.locked)),
    (app.sel = []),
    (app.editing = null),
    commit(null, {
      canvas: true,
      thumb: e.id,
      ribbon: true,
    }));
}
function duplicateSelected() {
  let e = currentSlide(),
    t = selectedItems();
  if (!t.length) return;
  let n = cloneWithGroups(t).map((i) => ((i.x += 24), (i.y += 24), (i.locked = false), i));
  (e.items.push(...n),
    (app.sel = n.map((a) => a.id)),
    (app.editing = null),
    commit(null, {
      canvas: true,
      thumb: e.id,
    }));
}
function addTextBox(e = "") {
  let t = currentSlide(),
    { w: n, h: a } = deckSize(app.deck),
    i = makeText("body", n * 0.25, a * 0.38, n * 0.5, a * 0.18, {
      html: e,
      placeholder: "text",
      style: {
        align: "center",
      },
    });
  return (
    t.items.push(i),
    (app.sel = [i.id]),
    (app.editing = null),
    commit(null, {
      canvas: true,
      thumb: t.id,
    }),
    i
  );
}
function nudge(e, t) {
  let n = selectedItems().filter((a) => !a.locked);
  n.length &&
    (n.forEach((a) => {
      ((a.x += e), (a.y += t));
    }),
    commit("nudge", {
      canvas: true,
      thumb: currentSlide().id,
    }));
}
function setDeckSize(e) {
  let t = app.deck;
  if (t.size === e || !SIZES[e]) return;
  let n = SIZES[e].w / SIZES[t.size].w;
  (t.slides.forEach((a) =>
    a.items.forEach((i) => {
      ((i.x = Math.round(i.x * n)), (i.w = Math.round(i.w * n)));
    }),
  ),
    (t.size = e),
    commit(null, {
      canvas: true,
      panel: true,
      ribbon: true,
    }));
}
function undo() {
  let e = app.history.undo();
  e && restoreSnapshot(e);
}
function redo() {
  let e = app.history.redo();
  e && restoreSnapshot(e);
}
function restoreSnapshot({ deck: e, slideId: t }) {
  ((app.deck = e),
    (app.slideId = slideById(t) ? t : slideById(app.slideId) ? app.slideId : e.slides[0].id),
    (app.sel = []),
    (app.editing = null),
    setSaveState("saving"),
    saveSoon(),
    emit("change", {
      canvas: true,
      panel: true,
      ribbon: true,
      title: true,
    }));
}
// Copies keep their grouping, but as a new group (not joined to the original one).
function cloneWithGroups(items) {
  const map = new Map();
  return items.map((a) => {
    const i = cloneItem(a);
    if (a.groupId) {
      if (!map.has(a.groupId)) map.set(a.groupId, uid("g"));
      i.groupId = map.get(a.groupId);
    }
    return i;
  });
}
function findAll(e, t = false) {
  let n = [];
  if (!e) return n;
  let a = (o) => (t ? o : o.toLowerCase()),
    i = a(e);
  return (
    app.deck.slides.forEach((o) => {
      o.items.forEach((s) =>
        eachText(s, (html, set, cell) => {
          let c = document.createElement("template");
          c.innerHTML = html;
          let d = c.content.textContent,
            u = a(d).indexOf(i),
            h = 0;
          for (; u >= 0;)
            (n.push({
              slideId: o.id,
              itemId: s.id,
              cell,
              n: h++,
            }),
              (u = a(d).indexOf(i, u + i.length)));
        }),
      );
    }),
    n
  );
}
function replaceInHtml(e, t, n, a, i) {
  let o = document.createElement("template");
  o.innerHTML = e;
  let s = document.createTreeWalker(o.content, NodeFilter.SHOW_TEXT),
    c = a ? "g" : "gi",
    d = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), c),
    u = 0,
    h;
  for (; (h = s.nextNode()) && !(i && u);) {
    let p = h.nodeValue,
      g = 0,
      C = p.replace(d, (I) => (i && u + g >= 1 ? I : (g++, n)));
    ((u += g), (h.nodeValue = C));
  }
  let f = document.createElement("div");
  return (
    f.appendChild(o.content.cloneNode(true)),
    {
      html: f.innerHTML,
      count: u,
    }
  );
}
function replaceAll(e, t, n = false) {
  if (!e) return 0;
  let a = 0;
  return (
    app.deck.slides.forEach((i) =>
      i.items.forEach((o) =>
        eachText(o, (html, set) => {
          let s = replaceInHtml(html, e, t, n, false);
          s.count && (set(s.html), (a += s.count));
        }),
      ),
    ),
    a &&
      ((app.editing = null),
      commit(null, {
        canvas: true,
        panel: true,
      })),
    a
  );
}
function replaceOne(e, t, n, a, i = false, cellKey = null) {
  let o = slideById(t),
    s = o && itemById(e, o);
  if (!s) return 0;
  let holder = s;
  if (s.type === "table" && cellKey) {
    const [r, cc] = cellKey.split("-").map(Number);
    holder = s.rows[r].cells[cc];
  }
  let c = replaceInHtml(holder.html, n, a, i, true);
  return (
    c.count &&
      ((holder.html = c.html),
      (app.editing = null),
      commit(null, {
        canvas: true,
        thumb: o.id,
      })),
    c.count
  );
}

export {
  cloneWithGroups,
  addSection,
  addSlide,
  addTextBox,
  app,
  closeDeck,
  commit,
  currentSlide,
  deleteSection,
  deleteSelected,
  deleteSlide,
  duplicateSelected,
  duplicateSlide,
  emit,
  findAll,
  flushSave,
  goToSlide,
  itemById,
  moveSlide,
  moveSlideBy,
  nudge,
  on,
  openDeck,
  redo,
  renameSection,
  replaceAll,
  replaceOne,
  selectedItems,
  setDeckSize,
  setLayout,
  slideById,
  slideIndex,
  toggleHidden,
  toggleSection,
  undo,
};
