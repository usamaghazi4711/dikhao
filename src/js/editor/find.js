import { el, icon, label, toast } from "../ui/dom.js";
import { app, findAll, goToSlide, replaceAll, replaceOne } from "../core/state.js";
import { editingEl } from "./format.js";
import { editorRoot, startEditing, stopEditing } from "./editor.js";

var findBox = null;
function openFind(e) {
  if (findBox) {
    (findBox.querySelector(".find-q").focus(),
      findBox.classList.toggle("with-replace", e || findBox.classList.contains("with-replace")));
    return;
  }
  let t = el("input", {
      class: "field find-q",
      type: "text",
      dir: "auto",
      placeholder: "تلاش کریں · Find",
    }),
    n = el("input", {
      class: "field find-r",
      type: "text",
      dir: "auto",
      placeholder: "اس سے بدلیں · Replace with",
    }),
    a = el("input", {
      type: "checkbox",
    }),
    i = el("span", {
      class: "find-count",
    }),
    o = [],
    s = -1,
    c = () => {
      ((o = findAll(t.value, a.checked)),
        (s = -1),
        (i.textContent = t.value
          ? o.length
            ? `${o.length} ملے · ${o.length} found`
            : "کچھ نہیں ملا · Not found"
          : ""));
    },
    d = () => {
      let p = o[s];
      if (!p) return;
      (app.editing && stopEditing(), goToSlide(p.slideId), startEditing(p.itemId, null, null, p.cell));
      let g = editingEl();
      (g && selectMatch(g, t.value, p.n, a.checked),
        (i.textContent = `${o.length} میں سے ${s + 1} · ${s + 1} of ${o.length}`));
    },
    u = () => {
      (o.length || c(), o.length && ((s = (s + 1) % o.length), d()));
    };
  (t.addEventListener("input", c),
    a.addEventListener("change", c),
    t.addEventListener("keydown", (p) => {
      (p.key === "Enter" && (p.preventDefault(), u()), p.key === "Escape" && f());
    }),
    n.addEventListener("keydown", (p) => {
      p.key === "Escape" && f();
    }));
  let h = (p, g, C, I) => {
      let k = el(
        "button",
        {
          class: "btn btn-sm",
          type: "button",
        },
        icon(p, 14),
        label(g, C),
      );
      return (k.addEventListener("click", I), k);
    },
    f = () => {
      (findBox.remove(), (findBox = null));
    };
  ((findBox = el(
    "div",
    {
      class: "find-box" + (e ? " with-replace" : ""),
      role: "dialog",
    },
    el(
      "div",
      {
        class: "find-head",
      },
      label("تلاش اور تبدیل", "Find and replace"),
      (() => {
        let p = el(
          "button",
          {
            class: "icon-btn sm",
            type: "button",
            title: "بند کریں · Close",
          },
          icon("x", 16),
        );
        return (p.addEventListener("click", f), p);
      })(),
    ),
    t,
    el(
      "div",
      {
        class: "find-replace-row",
      },
      n,
    ),
    el(
      "label",
      {
        class: "find-case",
      },
      a,
      label("چھوٹے بڑے حروف کا فرق", "Match case"),
    ),
    el(
      "div",
      {
        class: "find-actions",
      },
      h("arrow-down", "اگلا", "Next", u),
      el(
        "span",
        {
          class: "only-replace",
        },
        h("replace", "تبدیل", "Replace", () => {
          let p = o[s];
          if (!p) return u();
          replaceOne(p.itemId, p.slideId, t.value, n.value, a.checked, p.cell) && (c(), u());
        }),
        h("replace-all", "سب تبدیل", "Replace all", () => {
          let p = replaceAll(t.value, n.value, a.checked);
          (toast(`${p} جگہ تبدیل کیا`, `Replaced ${p}`), c());
        }),
      ),
      (() => {
        let p = el(
          "button",
          {
            class: "linkish",
            type: "button",
          },
          label("تبدیل بھی کریں", "Show replace"),
        );
        return (p.addEventListener("click", () => findBox.classList.add("with-replace")), p);
      })(),
    ),
    i,
  )),
    editorRoot.querySelector(".main").appendChild(findBox),
    t.focus());
}
function selectMatch(e, t, n, a) {
  let i = document.createTreeWalker(e, NodeFilter.SHOW_TEXT),
    o = [],
    s = "",
    c;
  for (; (c = i.nextNode());)
    (o.push({
      node: c,
      start: s.length,
    }),
      (s += c.nodeValue));
  let d = a ? s : s.toLowerCase(),
    u = a ? t : t.toLowerCase(),
    h = -1;
  for (let D = 0; D <= n; D++) if (((h = d.indexOf(u, h + 1)), h < 0)) return;
  let f = (D) => {
      for (let y = o.length - 1; y >= 0; y--) if (o[y].start <= D) return [o[y].node, D - o[y].start];
      return [o[0].node, 0];
    },
    [p, g] = f(h),
    [C, I] = f(h + u.length),
    k = document.createRange();
  (k.setStart(p, g), k.setEnd(C, I));
  let O = window.getSelection();
  (O.removeAllRanges(), O.addRange(k));
}

export { openFind };
