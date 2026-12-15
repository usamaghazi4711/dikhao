// Start screen: template gallery with group filters.
import { saveDeck } from "../core/store.js";
import { renderThumb } from "../render/slide.js";
import { el, icon, label, toast } from "../ui/dom.js";
import { TEMPLATES, TEMPLATE_GROUPS, templateCover, templateDeck } from "../data/templates.js";

let group = "all";

export function templateSection(navigate) {
  const chips = el("div", { class: "tpl-chips", role: "tablist" });
  const grid = el("div", { class: "tpl-grid" });
  const draw = () => {
    grid.innerHTML = "";
    const list = TEMPLATES.filter((t) => group === "all" || t.group === group);
    for (const t of list) {
      const cover = templateCover(t.id);
      const card = el(
        "button",
        { class: "tpl-card", type: "button", dataset: { tpl: t.id }, title: `${t.ur} · ${t.en}` },
        el("div", { class: "tpl-thumb" }, renderThumb(cover, cover.slides[0], 220)),
        el("span", { class: "tpl-name" }, label(t.ur, t.en)),
        el("span", { class: "tpl-count" }, label(`${t.slides.length} سلائیڈیں`, `${t.slides.length} slides`)),
      );
      card.addEventListener("click", async () => {
        const d = templateDeck(t.id);
        await saveDeck(d);
        toast("ٹیمپلیٹ کھل گیا۔ [ ] والی جگہوں پر اپنی معلومات لکھیں", "Template opened. Fill in the [ ] places");
        navigate("#" + d.id);
      });
      grid.appendChild(card);
    }
  };
  const chip = (id, ur, en, ic) => {
    const c = el("button", { class: "tpl-chip" + (group === id ? " on" : ""), type: "button", role: "tab", dataset: { group: id } }, ic ? icon(ic, 15) : null, label(ur, en));
    c.addEventListener("click", () => {
      group = id;
      chips.querySelectorAll(".tpl-chip").forEach((x) => x.classList.toggle("on", x.dataset.group === id));
      draw();
    });
    return c;
  };
  chips.appendChild(chip("all", "سب", "All", "layout-template"));
  for (const g of TEMPLATE_GROUPS) chips.appendChild(chip(g.id, g.ur, g.en, g.icon));
  draw();
  return el(
    "section",
    { class: "home-section tpl-section" },
    el("h2", {}, label(`ٹیمپلیٹ سے شروع کریں (${TEMPLATES.length})`, "Start from a template")),
    chips,
    grid,
  );
}
