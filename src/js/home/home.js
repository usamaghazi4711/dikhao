import { listDecks, removeDeck, saveDeck } from "../core/store.js";
import { cloneSlide, htmlToText, makeDeck, uid } from "../core/model.js";
import { askText, confirmBox, el, formatWhen, icon, label, showMenu, toast } from "../ui/dom.js";
import { renderThumb } from "../render/slide.js";
import { plainText } from "../core/items.js";
import { ensureAssets } from "../core/assets.js";
import { templateSection } from "./templates.js";

var homeRoot = null,
  navigate = (e) =>
    window.dispatchEvent(
      new CustomEvent("dikhao:navigate", {
        detail: e,
      }),
    ),
  showBin = false,
  searchText = "";
async function renderHome(e) {
  ((homeRoot = e), (homeRoot.innerHTML = ""), (document.title = "دکھاؤ · Dikhao"));
  let t = el("input", {
    class: "home-search",
    type: "search",
    placeholder: "اپنی پیشکشیں تلاش کریں · Search your decks",
    dir: "auto",
    value: searchText,
    "aria-label": "تلاش · Search",
  });
  t.addEventListener("input", () => {
    ((searchText = t.value), refreshDeckList());
  });
  let n = el(
    "button",
    {
      class: "btn btn-ghost",
      type: "button",
    },
    icon("trash", 16),
    label("ردی کی ٹوکری", "Recycle bin"),
  );
  n.addEventListener("click", () => {
    ((showBin = !showBin), n.classList.toggle("on", showBin), refreshDeckList());
  });
  let a = (i) => {
    let o = el(
      "button",
      {
        class: "new-card",
        type: "button",
        dataset: {
          size: i,
        },
      },
      el(
        "div",
        {
          class: "new-shape " + (i === "16:9" ? "wide" : "std"),
        },
        icon("plus", 28),
      ),
      label(i === "16:9" ? "خالی پیشکش، وائیڈ" : "خالی پیشکش، معیاری", `Blank deck ${i}`),
    );
    return (
      o.addEventListener("click", async () => {
        let s = makeDeck(i);
        (await saveDeck(s), navigate("#" + s.id));
      }),
      o
    );
  };
  (homeRoot.appendChild(
    el(
      "div",
      {
        class: "home",
      },
      el(
        "header",
        {
          class: "home-top",
        },
        el(
          "div",
          {
            class: "brand",
          },
          el(
            "span",
            {
              class: "logo-mark",
            },
            "د",
          ),
          el(
            "span",
            {
              class: "brand-ur",
            },
            "دکھاؤ",
          ),
          el(
            "span",
            {
              class: "brand-en",
              dir: "ltr",
            },
            "Dikhao",
          ),
          el(
            "span",
            {
              class: "beta",
            },
            "Beta",
          ),
        ),
        el(
          "div",
          {
            class: "home-top-end",
          },
          el(
            "span",
            {
              class: "by",
              dir: "ltr",
            },
            "by Qawex Solutions",
          ),
          n,
        ),
      ),
      el(
        "section",
        {
          class: "hero",
        },
        el(
          "h1",
          {
            class: "hero-ur",
          },
          "آج آپ کیا دکھائیں گے؟",
        ),
        el(
          "p",
          {
            class: "hero-en",
            lang: "en",
            dir: "ltr",
          },
          "What will you present today?",
        ),
        t,
      ),
      el(
        "section",
        {
          class: "home-section",
        },
        el("h2", {}, label("نئی پیشکش", "New deck")),
        el(
          "div",
          {
            class: "new-row",
          },
          a("16:9"),
          a("4:3"),
        ),
      ),
      el(
        "section",
        {
          class: "home-section",
        },
        el(
          "h2",
          {
            class: "list-title",
          },
          label("حالیہ پیشکشیں", "Recent decks"),
        ),
        el("div", {
          class: "deck-grid",
          id: "deck-grid",
        }),
      ),
      el(
        "footer",
        {
          class: "home-foot",
        },
        label(
          "سب کچھ اس ڈیوائس پر محفوظ ہوتا ہے۔ انٹرنیٹ کے بغیر بھی چلتا ہے۔",
          "Everything is saved on this device. Works without internet.",
        ),
      ),
    ),
  ),
    (() => {
      // Templates sit right after "New deck" (stage c).
      const first = homeRoot.querySelector(".home-section");
      if (first) first.after(templateSection(navigate));
    })(),
    await refreshDeckList());
}
function matchesSearch(e) {
  if (!searchText.trim()) return true;
  let t = searchText.trim().toLowerCase();
  return (e.title || "").toLowerCase().includes(t)
    ? true
    : e.slides.some(
        (n) =>
          n.items.some((a) => plainText(a).toLowerCase().includes(t)) ||
          (n.notes || "").toLowerCase().includes(t),
      );
}
async function refreshDeckList() {
  let e = homeRoot && homeRoot.querySelector("#deck-grid");
  if (!e) return;
  let t = homeRoot.querySelector(".list-title");
  ((t.innerHTML = ""),
    t.appendChild(
      showBin
        ? label("ردی کی ٹوکری (30 دن تک)", "Recycle bin, kept for 30 days")
        : label("حالیہ پیشکشیں", "Recent decks"),
    ));
  let a = (await listDecks()).filter((i) => (showBin ? !!i.deleted : !i.deleted)).filter(matchesSearch);
  // Pictures on the first slide of each deck, so the cards show them.
  const ids = new Set();
  a.forEach((d) => {
    const first = d.slides.find((s) => !s.hidden) || d.slides[0];
    if (first) first.items.forEach((it) => it.type === "image" && it.asset && ids.add(it.asset));
  });
  await ensureAssets(ids);
  if (((e.innerHTML = ""), !a.length)) {
    e.appendChild(
      el(
        "div",
        {
          class: "empty-note",
        },
        showBin
          ? label("ٹوکری خالی ہے۔", "The recycle bin is empty.")
          : searchText
            ? label("کچھ نہیں ملا۔", "Nothing found.")
            : label("ابھی کوئی پیشکش نہیں۔ اوپر سے نئی بنائیں۔", "No decks yet. Make a new one above."),
      ),
    );
    return;
  }
  for (let i of a) e.appendChild(deckCard(i));
}
function deckCard(e) {
  let t = e.slides.find((o) => !o.hidden) || e.slides[0],
    n = el(
      "div",
      {
        class: "deck-card",
        tabindex: "0",
        role: "button",
        "aria-label": e.title,
      },
      el(
        "div",
        {
          class: "deck-thumb",
        },
        t ? renderThumb(e, t, 236) : null,
      ),
      el(
        "div",
        {
          class: "deck-info",
        },
        el(
          "div",
          {
            class: "deck-name",
            dir: "auto",
          },
          e.title || "بے نام",
        ),
        el(
          "div",
          {
            class: "deck-meta",
          },
          `${e.slides.length} سلائیڈیں · ${formatWhen(e.deleted || e.updatedAt)}`,
        ),
      ),
      el(
        "button",
        {
          class: "icon-btn deck-more",
          type: "button",
          title: "مزید · More",
        },
        icon("ellipsis-vertical", 18),
      ),
    ),
    a = () => {
      e.deleted || navigate("#" + e.id);
    };
  (n.addEventListener("click", (o) => {
    o.target.closest(".deck-more") || a();
  }),
    n.addEventListener("keydown", (o) => {
      o.key === "Enter" && a();
    }));
  let i = (o, s) => {
    if (e.deleted) {
      showMenu(o, s, [
        {
          ur: "بحال کریں",
          en: "Restore",
          icon: "undo-2",
          action: async () => {
            ((e.deleted = null), await saveDeck(e), toast("بحال ہو گئی", "Restored"), refreshDeckList());
          },
        },
        {
          ur: "ہمیشہ کے لیے حذف",
          en: "Delete forever",
          icon: "trash-2",
          danger: true,
          action: async () => {
            (await confirmBox(
              "یہ پیشکش ہمیشہ کے لیے حذف ہو جائے گی۔ واپس نہیں آئے گی۔",
              "This deck will be deleted forever. It cannot be brought back.",
              true,
            )) && (await removeDeck(e.id), refreshDeckList());
          },
        },
      ]);
      return;
    }
    showMenu(o, s, [
      {
        ur: "کھولیں",
        en: "Open",
        icon: "folder-open",
        action: a,
      },
      {
        ur: "نام بدلیں",
        en: "Rename",
        icon: "pencil",
        action: async () => {
          let c = await askText({
            ur: "پیشکش کا نام",
            en: "Deck name",
            value: e.title,
          });
          c && ((e.title = c), (e.updatedAt = Date.now()), await saveDeck(e), refreshDeckList());
        },
      },
      {
        ur: "نقل بنائیں",
        en: "Make a copy",
        icon: "copy",
        action: async () => {
          let c = JSON.parse(JSON.stringify(e));
          ((c.id = uid("d")),
            (c.title = e.title + " (نقل)"),
            (c.createdAt = c.updatedAt = Date.now()),
            (c.slides = e.slides.map(cloneSlide)),
            await saveDeck(c),
            refreshDeckList());
        },
      },
      "-",
      {
        ur: "ٹوکری میں ڈالیں",
        en: "Move to recycle bin",
        icon: "trash-2",
        danger: true,
        action: async () => {
          ((e.deleted = Date.now()),
            await saveDeck(e),
            toast("ٹوکری میں چلی گئی، 30 دن تک واپس لا سکتے ہیں", "Moved to the recycle bin for 30 days"),
            refreshDeckList());
        },
      },
    ]);
  };
  return (
    n.querySelector(".deck-more").addEventListener("click", (o) => {
      o.stopPropagation();
      let s = o.currentTarget.getBoundingClientRect();
      i(s.left, s.bottom);
    }),
    n.addEventListener("contextmenu", (o) => {
      (o.preventDefault(), i(o.clientX, o.clientY));
    }),
    e.deleted && n.classList.add("in-bin"),
    n
  );
}

export { renderHome };
