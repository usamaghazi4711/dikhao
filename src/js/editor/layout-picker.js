import { LAYOUTS, deckSize, makeSlide } from "../core/model.js";
import { closeMenu, el, label, showPopover } from "../ui/dom.js";
import { app } from "../core/state.js";
import { renderSlide } from "../render/slide.js";

function layoutPicker(e, t, n, a, i) {
  let o = el("div", {
      class: "layout-grid",
    }),
    s = app.deck,
    { w: c } = deckSize(s),
    d = 128;
  for (let f of LAYOUTS) {
    let p = makeSlide(f.id, s.size),
      g = renderSlide(s, p, {
        mode: "edit",
      });
    (g.classList.add("mode-picker"),
      (g.style.transform = `scale(${d / c})`),
      (g.style.transformOrigin = "top left"),
      (g.style.position = "absolute"),
      (g.style.left = "0"),
      (g.style.top = "0"));
    let C = el(
        "div",
        {
          class: "thumb-box",
          style: {
            width: d + "px",
            height: Math.round((900 * d) / c) + "px",
          },
        },
        g,
      ),
      I = el(
        "button",
        {
          class: "layout-opt" + (f.id === n ? " on" : ""),
          type: "button",
          dataset: {
            layout: f.id,
          },
        },
        C,
        label(f.ur, f.en),
      );
    (I.addEventListener("click", () => {
      (closeMenu(), t(f.id));
    }),
      o.appendChild(I));
  }
  let u = el(
    "div",
    {
      class: "layout-pop",
    },
    el(
      "div",
      {
        class: "pop-title",
      },
      label("ترتیب چنیں", "Choose a layout"),
    ),
    o,
  );
  return e
    ? showPopover(e, u, "wide")
    : showPopover(
        {
          getBoundingClientRect: () => ({
            left: a,
            right: a,
            top: i,
            bottom: i,
          }),
        },
        u,
        "wide",
      );
}

export { layoutPicker };
