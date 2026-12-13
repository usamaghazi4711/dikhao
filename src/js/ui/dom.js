import { ICONS } from "./icons.js";

function el(e, t = {}, ...n) {
  let a = document.createElement(e);
  for (let [i, o] of Object.entries(t || {}))
    if (!(o == null || o === false))
      if (i === "class") a.className = o;
      else if (i === "style" && typeof o == "object")
        for (let [s, c] of Object.entries(o))
          c != null && (s.startsWith("--") ? a.style.setProperty(s, c) : (a.style[s] = c));
      else
        i.startsWith("on") && typeof o == "function"
          ? a.addEventListener(i.slice(2).toLowerCase(), o)
          : i === "html"
            ? (a.innerHTML = o)
            : i === "dataset"
              ? Object.assign(a.dataset, o)
              : a.setAttribute(i, o === true ? "" : o);
  for (let i of n.flat())
    i == null ||
      i === false ||
      a.appendChild(typeof i == "string" || typeof i == "number" ? document.createTextNode(String(i)) : i);
  return a;
}
function icon(e, t = 18) {
  let n = document.createElement("span");
  return (
    (n.className = "ic"),
    (n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[e] || ""}</svg>`),
    n
  );
}
function label(e, t, n = "") {
  return el(
    "span",
    {
      class: "lbl " + n,
    },
    el(
      "span",
      {
        class: "ur",
      },
      e,
    ),
    t
      ? el(
          "span",
          {
            class: "en",
            lang: "en",
            dir: "ltr",
          },
          t,
        )
      : null,
  );
}
var currentMenu = null;
function closeMenu() {
  currentMenu && (currentMenu.remove(), (currentMenu = null));
}
function showMenu(e, t, n, a = {}) {
  closeMenu();
  let i = el("div", {
    class: "menu " + (a.cls || ""),
    role: "menu",
  });
  for (let h of n) {
    if (!h) continue;
    if (h === "-") {
      i.appendChild(
        el("div", {
          class: "menu-sep",
        }),
      );
      continue;
    }
    let f = el(
      "button",
      {
        class: "menu-item" + (h.danger ? " danger" : "") + (h.checked ? " checked" : ""),
        role: "menuitem",
        disabled: h.disabled || null,
        type: "button",
      },
      h.icon
        ? icon(h.icon, 16)
        : el("span", {
            class: "ic",
          }),
      label(h.ur, h.en),
      h.kbd
        ? el(
            "kbd",
            {
              dir: "ltr",
            },
            h.kbd,
          )
        : null,
    );
    (f.addEventListener("pointerdown", (p) => p.preventDefault()),
      f.addEventListener("click", (p) => {
        (p.stopPropagation(), closeMenu(), h.action && h.action());
      }),
      i.appendChild(f));
  }
  document.body.appendChild(i);
  let o = i.getBoundingClientRect(),
    s = window.innerWidth,
    c = window.innerHeight,
    d = a.alignRight ? e - o.width : e;
  (d + o.width > s - 6 && (d = s - o.width - 6), d < 6 && (d = 6));
  let u = t;
  return (
    u + o.height > c - 6 && (u = Math.max(6, c - o.height - 6)),
    (i.style.left = d + "px"),
    (i.style.top = u + "px"),
    (currentMenu = i),
    i
  );
}
function showPopover(e, t, n = "") {
  closeMenu();
  let a = el("div", {
    class: "menu popover " + n,
  });
  (a.appendChild(t),
    a.addEventListener("pointerdown", (d) => {
      d.target.closest("input,select,textarea") || d.preventDefault();
    }),
    document.body.appendChild(a));
  let i = e.getBoundingClientRect(),
    o = a.getBoundingClientRect(),
    s = i.right - o.width;
  (s < 6 && (s = 6), s + o.width > window.innerWidth - 6 && (s = window.innerWidth - o.width - 6));
  let c = i.bottom + 4;
  return (
    c + o.height > window.innerHeight - 6 && (c = Math.max(6, i.top - o.height - 4)),
    (a.style.left = s + "px"),
    (a.style.top = c + "px"),
    (currentMenu = a),
    a
  );
}
document.addEventListener(
  "pointerdown",
  (e) => {
    currentMenu && !currentMenu.contains(e.target) && closeMenu();
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    e.key === "Escape" && currentMenu && (closeMenu(), e.stopPropagation());
  },
  true,
);
window.addEventListener("resize", closeMenu);
function toast(e, t, n = "") {
  let a = document.querySelector(".toasts");
  a ||
    ((a = el("div", {
      class: "toasts",
      role: "status",
    })),
    document.body.appendChild(a));
  let i = el(
    "div",
    {
      class: "toast " + n,
    },
    label(e, t),
  );
  (a.appendChild(i), setTimeout(() => i.classList.add("out"), 3200), setTimeout(() => i.remove(), 3700));
}
function modal({
  ur: e,
  en: t,
  body: n,
  okUr: a = "ٹھیک ہے",
  okEn: i = "OK",
  cancel: o = true,
  danger: s = false,
  wide: c = false,
}) {
  return new Promise((d) => {
    let u = el("div", {
        class: "modal-back",
      }),
      h = el(
        "button",
        {
          class: "btn " + (s ? "btn-danger" : "btn-primary"),
          type: "button",
        },
        label(a, i),
      ),
      f = o
        ? el(
            "button",
            {
              class: "btn",
              type: "button",
            },
            label("منسوخ", "Cancel"),
          )
        : null,
      p = el(
        "div",
        {
          class: "modal" + (c ? " wide" : ""),
          role: "dialog",
          "aria-modal": "true",
        },
        el(
          "div",
          {
            class: "modal-title",
          },
          label(e, t),
        ),
        n
          ? el(
              "div",
              {
                class: "modal-body",
              },
              n,
            )
          : null,
        el(
          "div",
          {
            class: "modal-actions",
          },
          h,
          f,
        ),
      );
    (u.appendChild(p), document.body.appendChild(u));
    let g = (k) => {
        (u.remove(), document.removeEventListener("keydown", C, true), d(k));
      },
      C = (k) => {
        (k.key === "Escape" && (k.preventDefault(), k.stopPropagation(), g(false)),
          k.key === "Enter" &&
            !k.target.matches("textarea") &&
            (k.preventDefault(), k.stopPropagation(), g(true)));
      };
    (document.addEventListener("keydown", C, true),
      h.addEventListener("click", () => g(true)),
      f && f.addEventListener("click", () => g(false)),
      u.addEventListener("pointerdown", (k) => {
        k.target === u && g(false);
      }));
    let I = p.querySelector("input,textarea");
    setTimeout(() => (I || h).focus(), 30);
  });
}
async function askText({ ur: e, en: t, value: n = "" }) {
  let a = el("input", {
    class: "field",
    type: "text",
    value: n,
    dir: "auto",
  });
  return (await modal({
    ur: e,
    en: t,
    body: a,
  }))
    ? a.value.trim()
    : null;
}
function confirmBox(e, t, n = false) {
  return modal({
    ur: e,
    en: t,
    danger: n,
    okUr: n ? "حذف کریں" : "ہاں",
    okEn: n ? "Delete" : "Yes",
  });
}
function debounce(e, t) {
  let n,
    a = (...i) => {
      (clearTimeout(n), (n = setTimeout(() => e(...i), t)));
    };
  return (
    (a.flush = (...i) => {
      (clearTimeout(n), e(...i));
    }),
    (a.cancel = () => clearTimeout(n)),
    a
  );
}
function formatWhen(e) {
  let t = new Date(e),
    n = [
      "جنوری",
      "فروری",
      "مارچ",
      "اپریل",
      "مئی",
      "جون",
      "جولائی",
      "اگست",
      "ستمبر",
      "اکتوبر",
      "نومبر",
      "دسمبر",
    ],
    a = new Date(),
    i = `${t.getHours()}:${String(t.getMinutes()).padStart(2, "0")}`;
  return t.toDateString() === a.toDateString()
    ? `آج ${i}`
    : `${t.getDate()} ${n[t.getMonth()]} ${t.getFullYear()}`;
}

export {
  askText,
  closeMenu,
  confirmBox,
  debounce,
  el,
  formatWhen,
  icon,
  label,
  modal,
  showMenu,
  showPopover,
  toast,
};
