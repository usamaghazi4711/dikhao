import { askText, el, icon, label, showMenu } from "../ui/dom.js";
import {
  addSection,
  addSlide,
  app,
  deleteSection,
  deleteSlide,
  duplicateSlide,
  goToSlide,
  moveSlide,
  moveSlideBy,
  renameSection,
  setLayout,
  slideById,
  toggleHidden,
  toggleSection,
} from "../core/state.js";
import { renderThumb } from "../render/slide.js";
import { layoutPicker } from "./layout-picker.js";

var panelRoot = null,
  thumbWidth = () => (window.innerWidth <= 820 ? 128 : 156),
  isNarrow = window.innerWidth <= 820;
window.addEventListener("resize", () => {
  let e = window.innerWidth <= 820;
  e !== isNarrow && ((isNarrow = e), panelRoot && panelRoot.isConnected && app.deck && renderPanel());
});
function initPanel(e) {
  ((panelRoot = e),
    e.addEventListener("contextmenu", (t) => {
      let n = t.target.closest(".thumb"),
        a = t.target.closest(".sec-head");
      (t.preventDefault(),
        n
          ? (n.dataset.id !== app.slideId && goToSlide(n.dataset.id),
            slideMenu(n.dataset.id, t.clientX, t.clientY))
          : a
            ? sectionMenu(a.dataset.sec || null, t.clientX, t.clientY)
            : showMenu(t.clientX, t.clientY, [
                {
                  ur: "نئی سلائیڈ",
                  en: "New slide",
                  icon: "plus",
                  kbd: "Ctrl+M",
                  action: () => addSlide(),
                },
                {
                  ur: "نیا حصہ",
                  en: "Add section",
                  icon: "folder-plus",
                  action: () => addSectionPrompt(app.slideId),
                },
              ]));
    }),
    e.addEventListener("keydown", (t) => {
      let n = t.target.closest(".thumb");
      n &&
        ((t.key === "Delete" || t.key === "Backspace") &&
          (t.preventDefault(), deleteSlide(n.dataset.id), focusActiveThumb()),
        (t.key === "ArrowDown" || t.key === "ArrowLeft") && (t.preventDefault(), stepSlide(1)),
        (t.key === "ArrowUp" || t.key === "ArrowRight") && (t.preventDefault(), stepSlide(-1)),
        (t.key === "Enter" || t.key === " ") && (t.preventDefault(), goToSlide(n.dataset.id)));
    }));
}
function stepSlide(e) {
  let t = app.deck.slides.findIndex((a) => a.id === app.slideId),
    n = app.deck.slides[t + e];
  n && (goToSlide(n.id), focusActiveThumb());
}
function focusActiveThumb() {
  requestAnimationFrame(() => {
    let e = panelRoot && panelRoot.querySelector(`.thumb[data-id="${app.slideId}"]`);
    e &&
      e.focus({
        preventScroll: false,
      });
  });
}
function renderPanel() {
  if (!panelRoot || !app.deck) return;
  let e = panelRoot.querySelector(".thumbs") ? panelRoot.querySelector(".thumbs").scrollTop : 0,
    t = panelRoot.querySelector(".thumbs") ? panelRoot.querySelector(".thumbs").scrollLeft : 0;
  panelRoot.innerHTML = "";
  let n = app.deck,
    a = el("div", {
      class: "thumbs",
      role: "listbox",
      "aria-label": "سلائیڈیں · Slides",
    }),
    i = new Map(n.sections.map((c) => [c.id, c])),
    o;
  (n.slides.forEach((c, d) => {
    let u = c.sectionId && i.has(c.sectionId) ? c.sectionId : null;
    u !== o && ((o = u), (u || n.sections.length) && a.appendChild(sectionHead(u ? i.get(u) : null, u)));
    let h = u ? i.get(u) : null;
    (h && h.collapsed) || a.appendChild(thumbEl(c, d + 1));
  }),
    n.sections.forEach((c) => {
      n.slides.some((d) => d.sectionId === c.id) || a.appendChild(sectionHead(c, c.id, true));
    }),
    panelRoot.appendChild(a));
  let s = el(
    "button",
    {
      class: "panel-add",
      type: "button",
      title: "نئی سلائیڈ · New slide (Ctrl+M)",
    },
    icon("plus", 18),
    label("نئی سلائیڈ", "New slide"),
  );
  (s.addEventListener("click", () => addSlide()),
    panelRoot.appendChild(s),
    (a.scrollTop = e),
    (a.scrollLeft = t),
    scrollToActive(false));
}
function scrollToActive(e = true) {
  let t = panelRoot && panelRoot.querySelector(`.thumb[data-id="${app.slideId}"]`);
  if (!t) return;
  let n = panelRoot.querySelector(".thumbs"),
    a = t.getBoundingClientRect(),
    i = n.getBoundingClientRect();
  (a.top < i.top || a.bottom > i.bottom || a.left < i.left || a.right > i.right) &&
    t.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: e ? "smooth" : "auto",
    });
}
function markActiveThumb() {
  panelRoot &&
    (panelRoot.querySelectorAll(".thumb").forEach((e) => {
      let t = e.dataset.id === app.slideId;
      (e.classList.toggle("active", t), e.setAttribute("aria-selected", t ? "true" : "false"));
    }),
    scrollToActive());
}
function refreshThumb(e) {
  if (!panelRoot) return;
  let t = panelRoot.querySelector(`.thumb[data-id="${e}"] .thumb-frame`),
    n = slideById(e);
  !t || !n || ((t.innerHTML = ""), t.appendChild(renderThumb(app.deck, n, thumbWidth())));
}
function sectionHead(e, t, n = false) {
  let a = app.deck.slides.filter((o) => (o.sectionId || null) === t).length,
    i = el(
      "div",
      {
        class: "sec-head" + (e && e.collapsed ? " collapsed" : ""),
        dataset: {
          sec: t || "",
        },
      },
      el(
        "button",
        {
          class: "sec-toggle",
          type: "button",
          title: "کھولیں یا بند کریں · Expand or collapse",
          disabled: !e || null,
        },
        icon(e && e.collapsed ? "chevron-left" : "chevron-down", 14),
      ),
      el(
        "span",
        {
          class: "sec-title",
        },
        e ? e.title : "پہلا حصہ",
      ),
      el(
        "span",
        {
          class: "sec-count",
        },
        String(a),
      ),
      el(
        "button",
        {
          class: "sec-more",
          type: "button",
          title: "مزید · More",
        },
        icon("ellipsis", 14),
      ),
    );
  return (
    i.querySelector(".sec-toggle").addEventListener("click", () => e && toggleSection(e.id)),
    i.querySelector(".sec-title").addEventListener("dblclick", () => renameSectionPrompt(t)),
    i.querySelector(".sec-more").addEventListener("click", (o) => {
      let s = o.currentTarget.getBoundingClientRect();
      sectionMenu(t, s.left, s.bottom);
    }),
    n && i.classList.add("empty"),
    i
  );
}
async function renameSectionPrompt(e) {
  if (!e) {
    let a = app.deck.slides.find((o) => !o.sectionId);
    if (!a) return;
    let i = await askText({
      ur: "حصے کا نام",
      en: "Section name",
      value: "پہلا حصہ",
    });
    i && addSection(a.id, i);
    return;
  }
  let t = app.deck.sections.find((a) => a.id === e),
    n = await askText({
      ur: "حصے کا نام",
      en: "Section name",
      value: t ? t.title : "",
    });
  n && renameSection(e, n);
}
async function addSectionPrompt(e) {
  let t = await askText({
    ur: "نئے حصے کا نام",
    en: "New section name",
    value: "نیا حصہ",
  });
  t && addSection(e, t);
}
function sectionMenu(e, t, n) {
  let a = e && app.deck.sections.find((i) => i.id === e);
  showMenu(t, n, [
    {
      ur: "نام بدلیں",
      en: "Rename section",
      icon: "pencil",
      action: () => renameSectionPrompt(e),
    },
    a
      ? {
          ur: a.collapsed ? "کھولیں" : "بند کریں",
          en: a.collapsed ? "Expand" : "Collapse",
          icon: a.collapsed ? "chevron-down" : "chevron-up",
          action: () => toggleSection(e),
        }
      : null,
    a ? "-" : null,
    a
      ? {
          ur: "حصہ ہٹائیں (سلائیڈیں رہیں گی)",
          en: "Remove section, keep slides",
          icon: "folder-minus",
          danger: true,
          action: () => deleteSection(e),
        }
      : null,
  ]);
}
function slideMenu(e, t, n) {
  let a = slideById(e);
  if (!a) return;
  let i = app.deck.slides.indexOf(a);
  showMenu(t, n, [
    {
      ur: "نئی سلائیڈ",
      en: "New slide",
      icon: "plus",
      kbd: "Ctrl+M",
      action: () => addSlide(null, e),
    },
    {
      ur: "نقل بنائیں",
      en: "Duplicate slide",
      icon: "copy",
      kbd: "Ctrl+D",
      action: () => duplicateSlide(e),
    },
    {
      ur: a.hidden ? "دکھائیں" : "چھپائیں",
      en: a.hidden ? "Show slide" : "Hide slide",
      icon: a.hidden ? "eye" : "eye-off",
      action: () => toggleHidden(e),
    },
    {
      ur: "ترتیب بدلیں",
      en: "Layout",
      icon: "layout-template",
      action: () => layoutPicker(null, (o) => setLayout(o, e), a.layout, t, n),
    },
    "-",
    {
      ur: "اوپر لے جائیں",
      en: "Move up",
      icon: "arrow-up",
      disabled: i === 0,
      action: () => moveSlideBy(e, -1),
    },
    {
      ur: "نیچے لے جائیں",
      en: "Move down",
      icon: "arrow-down",
      disabled: i === app.deck.slides.length - 1,
      action: () => moveSlideBy(e, 1),
    },
    {
      ur: "یہاں سے نیا حصہ",
      en: "Add section here",
      icon: "folder-plus",
      action: () => addSectionPrompt(e),
    },
    "-",
    {
      ur: "حذف کریں",
      en: "Delete slide",
      icon: "trash-2",
      kbd: "Del",
      danger: true,
      action: () => deleteSlide(e),
    },
  ]);
}
function thumbEl(e, t) {
  let n = el(
    "div",
    {
      class: "thumb" + (e.id === app.slideId ? " active" : "") + (e.hidden ? " is-hidden" : ""),
      dataset: {
        id: e.id,
      },
      tabindex: "0",
      role: "option",
      "aria-selected": e.id === app.slideId ? "true" : "false",
      "aria-label": `سلائیڈ ${t}`,
    },
    el(
      "span",
      {
        class: "thumb-num",
      },
      String(t),
    ),
    el(
      "div",
      {
        class: "thumb-frame",
      },
      renderThumb(app.deck, e, thumbWidth()),
    ),
    e.hidden
      ? el(
          "span",
          {
            class: "thumb-hidden",
            title: "چھپی ہوئی · Hidden",
          },
          icon("eye-off", 14),
        )
      : null,
  );
  return (n.addEventListener("pointerdown", (a) => onThumbPointerDown(a, n)), n);
}
function onThumbPointerDown(e, t) {
  if (e.button !== 0) return;
  let n = t.dataset.id,
    a = panelRoot.querySelector(".thumbs"),
    i = e.pointerType === "touch",
    o = e.clientX,
    s = e.clientY,
    c = !i,
    d = false,
    u = false,
    h = null,
    f = null,
    p = null,
    g = null;
  i &&
    (g = setTimeout(() => {
      ((c = true), t.classList.add("lift"), navigator.vibrate && navigator.vibrate(15));
    }, 380));
  let C = () => getComputedStyle(a).flexDirection.startsWith("column"),
    I = () => {
      let y = [],
        X = app.deck,
        J = C(),
        Pe = Array.from(a.querySelectorAll(".thumb"));
      Pe.forEach((W) => {
        let A = slideById(W.dataset.id),
          B = W.getBoundingClientRect();
        y.push({
          pos: J ? B.top - 3 : B.right + 3,
          index: X.slides.indexOf(A),
          sectionId: A.sectionId || null,
          r: B,
        });
      });
      let Ue = new Map();
      return (
        Pe.forEach((W) => {
          let A = slideById(W.dataset.id);
          Ue.set(A.sectionId || null, W);
        }),
        Ue.forEach((W, A) => {
          let B = slideById(W.dataset.id),
            $ = W.getBoundingClientRect();
          y.push({
            pos: J ? $.bottom + 3 : $.left - 3,
            index: X.slides.indexOf(B) + 1,
            sectionId: A,
            r: $,
          });
        }),
        a.querySelectorAll(".sec-head").forEach((W) => {
          let A = W.dataset.sec || null,
            B = W.getBoundingClientRect(),
            $ = X.slides.findIndex((Zt) => (Zt.sectionId || null) === A),
            Le = $;
          if ($ < 0) {
            let Zt = X.sections.findIndex((Qt) => Qt.id === A);
            ((Le = X.slides.findIndex((Qt) => X.sections.findIndex((Za) => Za.id === Qt.sectionId) > Zt)),
              Le < 0 && (Le = X.slides.length));
          }
          y.push({
            pos: J ? B.bottom + 2 : B.left - 2,
            index: Le,
            sectionId: A,
            r: B,
            head: true,
          });
        }),
        y
      );
    },
    k = (y) => {
      let X = y.clientX - o,
        J = y.clientY - s,
        Pe = Math.hypot(X, J);
      if ((Pe > 6 && (u = true), !c)) {
        Pe > 10 && O();
        return;
      }
      if (
        (!d &&
          Pe > 6 &&
          ((d = true),
          t.setPointerCapture && t.setPointerCapture(y.pointerId),
          (h = t.querySelector(".thumb-frame").cloneNode(true)),
          (h.className = "drag-ghost"),
          document.body.appendChild(h),
          (f = el("div", {
            class: "drop-line",
          })),
          document.body.appendChild(f),
          panelRoot.classList.add("dragging"),
          t.classList.add("dragged")),
        !d)
      )
        return;
      (y.preventDefault(), (h.style.left = y.clientX - 40 + "px"), (h.style.top = y.clientY - 24 + "px"));
      let Ue = C(),
        W = Ue ? y.clientY : y.clientX,
        A = null;
      for (let $ of I()) {
        let Le = Math.abs($.pos - W);
        (!A || Le < A.d) &&
          (A = Object.assign(
            {
              d: Le,
            },
            $,
          ));
      }
      if (((p = A), A)) {
        let $ = a.getBoundingClientRect();
        Ue
          ? Object.assign(f.style, {
              left: $.left + 8 + "px",
              width: $.width - 16 + "px",
              top: A.pos - 1 + "px",
              height: "3px",
            })
          : Object.assign(f.style, {
              top: $.top + 6 + "px",
              height: $.height - 12 + "px",
              left: A.pos - 1 + "px",
              width: "3px",
            });
      }
      let B = a.getBoundingClientRect();
      Ue
        ? (y.clientY < B.top + 30 && (a.scrollTop -= 12), y.clientY > B.bottom - 30 && (a.scrollTop += 12))
        : (y.clientX < B.left + 30 && (a.scrollLeft -= 12), y.clientX > B.right - 30 && (a.scrollLeft += 12));
    },
    O = () => {
      (clearTimeout(g),
        window.removeEventListener("pointermove", k),
        window.removeEventListener("pointerup", D),
        window.removeEventListener("pointercancel", O),
        h && h.remove(),
        f && f.remove(),
        panelRoot.classList.remove("dragging"),
        t.classList.remove("dragged", "lift"));
    },
    D = () => {
      let y = d;
      (O(),
        y && p
          ? (moveSlide(n, p.index, p.sectionId), goToSlide(n))
          : u ||
            (goToSlide(n),
            t.focus({
              preventScroll: true,
            })));
    };
  (window.addEventListener("pointermove", k, {
    passive: false,
  }),
    window.addEventListener("pointerup", D),
    window.addEventListener("pointercancel", O));
}

export { initPanel, markActiveThumb, refreshThumb, renderPanel };
