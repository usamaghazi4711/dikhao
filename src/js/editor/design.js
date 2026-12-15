// Design tab: themes, the theme editor (colours, fonts, decoration, logo) and slide backgrounds.
import { app, commit, currentSlide } from "../core/state.js";
import { FONTS, THEMES, deckTheme, makeDeck, makeSlide } from "../core/model.js";
import { BG_COLORS, DECOS, GRADIENTS, PATTERNS, THEME_LIST, deriveColors, patternCss } from "../core/themes.js";
import { importPicture } from "../core/assets.js";
import { renderThumb } from "../render/slide.js";
import { closeMenu, el, icon, label, modal, showPopover, toast } from "../ui/dom.js";
import { bigBtn, col, group, medBtn, noFocus, refs, row } from "./ribbon.js";
import { pickPictureFiles } from "./insert.js";
import { stopEditing } from "./editor.js";

const clone = (o) => JSON.parse(JSON.stringify(o));

function done(all = true) {
  commit(null, { canvas: true, panel: all, thumb: currentSlide().id, ribbon: true });
}

// A small slide picture drawn with a given theme (used in galleries and the editor preview).
function themePreview(theme, layout = "title", width = 96, sample = true) {
  const d = makeDeck(app.deck ? app.deck.size : "16:9");
  d.theme = theme;
  const s = makeSlide(layout, d.size);
  if (sample)
    s.items.forEach((it) => {
      if (it.role === "title") it.html = layout === "title" ? "<p>دکھاؤ</p>" : "<p>عنوان</p>";
      if (it.role === "subtitle") it.html = "<p>اردو پیشکش</p>";
      if (it.role === "body") it.html = "<ul><li>پہلی بات</li><li>دوسری بات</li></ul>";
    });
  return renderThumb(d, s, width);
}

export function applyTheme(id) {
  if (app.editing) stopEditing();
  const cur = deckTheme(app.deck);
  const base = THEMES[id];
  if (!base) return;
  app.deck.themeId = id;
  app.deck.theme = cur.logo ? Object.assign(clone(base), { id: id + "-custom", logo: cur.logo }) : null;
  done();
  toast(`تھیم: ${base.nameUr}`, `Theme: ${base.name}`);
}

function themeGallery() {
  const wrap = el("div", { class: "theme-row" });
  const curId = (deckTheme(app.deck).id || "").replace(/-custom$/, "");
  for (const t of THEME_LIST) {
    const b = noFocus(
      el(
        "button",
        { class: "theme-card" + (t.id === curId ? " on" : ""), type: "button", title: `${t.nameUr} · ${t.name}`, dataset: { theme: t.id } },
        themePreview(t, "title", 74),
        el("span", { class: "theme-name" }, t.nameUr),
      ),
    );
    b.addEventListener("click", () => applyTheme(t.id));
    wrap.appendChild(b);
  }
  return wrap;
}

// ---------- theme editor ----------
export async function openThemeEditor() {
  if (app.editing) stopEditing();
  const t = clone(deckTheme(app.deck));
  const c = t.colors;
  const pick = { bg: c.bg, title: c.title, text: c.text, accent: c.accent, darkBg: c.darkBg };
  const preview = el("div", { class: "te-preview" });
  const draw = () => {
    Object.assign(t.colors, deriveColors(pick));
    preview.innerHTML = "";
    preview.append(themePreview(t, "title", 236), themePreview(t, "title-text", 236));
  };
  const colorRow = (key, ur, en) => {
    const input = el("input", { type: "color", value: pick[key], "aria-label": en });
    input.addEventListener("input", () => {
      pick[key] = input.value;
      draw();
    });
    return el("label", { class: "te-color" }, input, label(ur, en));
  };
  const fontSel = (key, ur, en) => {
    const s = el("select", { class: "field", "aria-label": en });
    for (const [k, f] of Object.entries(FONTS)) s.appendChild(el("option", { value: k, selected: t.fonts[key] === k ? "" : null }, `${f.label} · ${f.en}`));
    s.addEventListener("change", () => {
      t.fonts[key] = s.value;
      draw();
    });
    return el("label", { class: "te-field" }, label(ur, en), s);
  };
  const decoSel = el("select", { class: "field", "aria-label": "Decoration" });
  for (const [k, ur, en] of DECOS) decoSel.appendChild(el("option", { value: k, selected: (t.deco || "bar") === k ? "" : null }, `${ur} · ${en}`));
  decoSel.addEventListener("change", () => {
    t.deco = decoSel.value;
    if (t.deco === "pattern" && !t.pattern) t.pattern = "girih";
    patSel.value = t.pattern || "";
    draw();
  });
  const patSel = el("select", { class: "field", "aria-label": "Pattern" });
  patSel.appendChild(el("option", { value: "" }, "کوئی نہیں · None"));
  for (const [k, ur, en] of PATTERNS) patSel.appendChild(el("option", { value: k, selected: t.pattern === k ? "" : null }, `${ur} · ${en}`));
  patSel.addEventListener("change", () => {
    t.pattern = patSel.value || null;
    draw();
  });
  // Logo
  const logoInfo = el("span", { class: "te-logo-info" });
  const showLogo = () => {
    logoInfo.innerHTML = "";
    logoInfo.appendChild(t.logo && t.logo.asset ? label("لوگو لگا ہوا ہے", "Logo added") : label("کوئی لوگو نہیں", "No logo"));
  };
  const addLogo = el("button", { class: "btn", type: "button" }, icon("image-plus", 16), label("لوگو لگائیں", "Add logo"));
  addLogo.addEventListener("click", async () => {
    const [f] = await pickPictureFiles(false);
    if (!f) return;
    try {
      const a = await importPicture(f);
      t.logo = Object.assign({ pos: "tl", size: 0.1 }, t.logo, { asset: a.id });
      showLogo();
      draw();
    } catch {
      toast("یہ تصویر نہیں کھلی", "Could not open this picture", "warn");
    }
  });
  const delLogo = el("button", { class: "btn btn-ghost", type: "button" }, icon("trash-2", 16), label("ہٹائیں", "Remove"));
  delLogo.addEventListener("click", () => {
    t.logo = null;
    showLogo();
    draw();
  });
  const posSel = el("select", { class: "field", "aria-label": "Logo position" });
  [
    ["tl", "اوپر بائیں", "Top left"],
    ["tr", "اوپر دائیں", "Top right"],
    ["bl", "نیچے بائیں", "Bottom left"],
    ["br", "نیچے دائیں", "Bottom right"],
  ].forEach(([k, ur, en]) => posSel.appendChild(el("option", { value: k, selected: ((t.logo || {}).pos || "tl") === k ? "" : null }, `${ur} · ${en}`)));
  posSel.addEventListener("change", () => {
    if (t.logo) t.logo.pos = posSel.value;
    draw();
  });
  const sizeIn = el("input", { type: "range", min: "0.05", max: "0.2", step: "0.01", value: String((t.logo || {}).size || 0.1), dir: "ltr", "aria-label": "Logo size" });
  sizeIn.addEventListener("input", () => {
    if (t.logo) t.logo.size = +sizeIn.value;
    draw();
  });
  showLogo();
  draw();
  const body = el(
    "div",
    { class: "theme-editor" },
    el(
      "div",
      { class: "te-side" },
      el("div", { class: "te-head" }, label("رنگ", "Colours")),
      el(
        "div",
        { class: "te-colors" },
        colorRow("bg", "پس منظر", "Background"),
        colorRow("title", "عنوان", "Title"),
        colorRow("text", "متن", "Text"),
        colorRow("accent", "نمایاں رنگ", "Accent"),
        colorRow("darkBg", "گہری سلائیڈ", "Dark slides"),
      ),
      el("div", { class: "te-head" }, label("خط", "Fonts")),
      fontSel("title", "عنوان کا خط", "Title font"),
      fontSel("body", "متن کا خط", "Text font"),
      el("div", { class: "te-head" }, label("سجاوٹ", "Decoration")),
      el("label", { class: "te-field" }, label("انداز", "Style"), decoSel),
      el("label", { class: "te-field" }, label("نقش", "Pattern"), patSel),
      el("div", { class: "te-head" }, label("لوگو", "Logo")),
      el("div", { class: "te-logo" }, addLogo, delLogo, logoInfo),
      el("label", { class: "te-field" }, label("جگہ", "Place"), posSel),
      el("label", { class: "te-field" }, label("سائز", "Size"), sizeIn),
    ),
    preview,
  );
  const ok = await modal({ ur: "تھیم بنائیں", en: "Theme editor", body, okUr: "لگائیں", okEn: "Apply", wide: true });
  if (!ok) return;
  t.id = (t.id || "custom").replace(/-custom$/, "") + "-custom";
  app.deck.theme = t;
  done();
  toast("تھیم لگ گئی", "Theme applied");
}

// ---------- backgrounds ----------
function setBackground(bg, all = false) {
  if (app.editing) stopEditing();
  const slides = all ? app.deck.slides : [currentSlide()];
  slides.forEach((s) => (s.background = bg ? clone(bg) : null));
  done(true);
}

export function backgroundPopover(anchor) {
  const theme = deckTheme(app.deck);
  const wrap = el("div", { class: "bg-pop" });
  const sw = (style, title, bg) => {
    const b = noFocus(el("button", { class: "bg-sw", type: "button", title, style }));
    b.addEventListener("click", () => {
      closeMenu();
      setBackground(bg);
    });
    return b;
  };
  wrap.appendChild(el("div", { class: "pop-title" }, label("پس منظر", "Background")));
  wrap.appendChild(el("div", { class: "pop-sub" }, label("رنگ", "Colour")));
  const colors = [theme.colors.bg, theme.colors.darkBg].concat(BG_COLORS.filter((c) => c !== theme.colors.bg));
  wrap.appendChild(el("div", { class: "bg-grid" }, ...colors.slice(0, 12).map((c) => sw({ background: c }, c, { type: "color", color: c }))));
  wrap.appendChild(el("div", { class: "pop-sub" }, label("دو رنگ", "Gradient")));
  wrap.appendChild(
    el(
      "div",
      { class: "bg-grid" },
      ...GRADIENTS.map(([a, b]) => sw({ background: `linear-gradient(135deg, ${a}, ${b})` }, `${a} → ${b}`, { type: "gradient", from: a, to: b, angle: 135 })),
    ),
  );
  wrap.appendChild(el("div", { class: "pop-sub" }, label("نقش", "Pattern")));
  wrap.appendChild(
    el(
      "div",
      { class: "bg-grid" },
      ...PATTERNS.map(([p, ur, en]) =>
        sw({ background: `${patternCss(p, theme.colors.title, 0.3)} repeat, ${theme.colors.bg}`, backgroundSize: "auto" }, `${ur} · ${en}`, {
          type: "pattern",
          pattern: p,
          color: theme.colors.title,
          bg: theme.colors.bg,
          opacity: 0.12,
        }),
      ),
    ),
  );
  const picBtn = noFocus(el("button", { class: "btn", type: "button" }, icon("image-plus", 16), label("تصویر کو پس منظر بنائیں", "Use a picture")));
  picBtn.addEventListener("click", async () => {
    closeMenu();
    const [f] = await pickPictureFiles(false);
    if (!f) return;
    try {
      const a = await importPicture(f);
      setBackground({ type: "image", asset: a.id, dim: 0.35, fit: "cover" });
      toast("تصویر پس منظر بن گئی، متن کے لیے ہلکی سی گہری کر دی گئی", "Picture set as background, darkened a little for text");
    } catch {
      toast("یہ تصویر نہیں کھلی", "Could not open this picture", "warn");
    }
  });
  wrap.appendChild(el("div", { class: "pop-sub" }, label("تصویر", "Picture")));
  wrap.appendChild(picBtn);
  const cur = currentSlide().background;
  if (cur && cur.type === "image") {
    const dimRow = el("div", { class: "seg" });
    [
      [0, 0, "بالکل نہیں", "None"],
      [0.35, 0, "گہری", "Darker"],
      [0.6, 0, "بہت گہری", "Much darker"],
      [0, 0.55, "ہلکی", "Lighter"],
    ].forEach(([d, l, ur, en]) => {
      const b = noFocus(el("button", { class: "seg-btn" + ((cur.dim || 0) === d && (cur.lighten || 0) === l ? " on" : ""), type: "button" }, label(ur, en)));
      b.addEventListener("click", () => {
        closeMenu();
        setBackground(Object.assign({}, cur, { dim: d, lighten: l }));
      });
      dimRow.appendChild(b);
    });
    wrap.appendChild(dimRow);
  }
  const all = noFocus(el("button", { class: "btn", type: "button" }, icon("copy", 16), label("یہی پس منظر سب سلائیڈوں پر", "Use on all slides")));
  all.addEventListener("click", () => {
    closeMenu();
    setBackground(currentSlide().background, true);
    toast("سب سلائیڈوں پر لگ گیا", "Applied to all slides");
  });
  const reset = noFocus(el("button", { class: "btn btn-ghost", type: "button" }, icon("rotate-ccw", 16), label("تھیم والا پس منظر", "Theme background")));
  reset.addEventListener("click", () => {
    closeMenu();
    setBackground(null);
  });
  wrap.appendChild(el("div", { class: "bg-actions" }, all, reset));
  return showPopover(anchor, wrap, "wide");
}

export function designTab() {
  const s = currentSlide();
  const t = deckTheme(app.deck);
  return [
    group("تھیم", "Themes", themeGallery()),
    group(
      "اپنی تھیم",
      "Your theme",
      bigBtn("palette", "تھیم بنائیں", "Theme editor", () => openThemeEditor()),
      bigBtn("image", "پس منظر", "Background", (e, b) => backgroundPopover(b)),
    ),
    group(
      "اس سلائیڈ پر",
      "This slide",
      col(
        row(
          medBtn("rotate-ccw", "تھیم والا پس منظر", "Reset background", () => setBackground(null)),
        ),
        row(
          t.logo && t.logo.asset
            ? medBtn("eye-off", "لوگو چھپائیں", "Hide logo here", () => {
                s.hideLogo = !s.hideLogo;
                done(false);
              }, { ref: "hide-logo" })
            : null,
        ),
      ),
    ),
  ];
}

export function refreshDesignTab() {
  const s = currentSlide();
  const curId = (deckTheme(app.deck).id || "").replace(/-custom$/, "");
  document.querySelectorAll(".theme-card").forEach((c) => c.classList.toggle("on", c.dataset.theme === curId));
  if (refs["hide-logo"]) refs["hide-logo"].classList.toggle("on", !!(s && s.hideLogo));
}
