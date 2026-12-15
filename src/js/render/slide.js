// Draws a slide and everything on it. Used for the editor canvas, thumbnails and (later) present mode.
import {
  DARK_LAYOUTS,
  FONTS,
  PLACEHOLDERS,
  PX_PER_PT,
  ROLE_STYLES,
  cleanHtml,
  deckSize,
  deckTheme,
  isEmptyHtml,
} from "../core/model.js";
import { el, icon } from "../ui/dom.js";
import { shapePath, shapeTextInset } from "./shapes.js";
import { linePoints } from "../core/items.js";
import { assetUrl, loadAsset } from "../core/assets.js";
import { mix, patternCss } from "../core/themes.js";
import { ICON_SET } from "../data/icon-set.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// Dark slides get light text. A custom background decides by its own colour.
function isDarkSlide(slide) {
  const bg = slide.background;
  if (!bg) return DARK_LAYOUTS.has(slide.layout);
  if (bg.type === "color") return luminance(bg.color) < 0.4;
  if (bg.type === "gradient") return luminance(mix(bg.from, bg.to, 0.5)) < 0.4;
  if (bg.type === "image") return (bg.dim || 0) >= 0.35;
  if (bg.type === "pattern") return luminance(bg.bg) < 0.4;
  return false;
}

// Colours can be theme names ("title", "accent", "text", "muted", "bg") or #hex.
function themeColor(theme, key, dark) {
  const c = theme.colors;
  if (!key) return c.text;
  if (key[0] === "#") return key;
  if (dark) {
    if (key === "title" || key === "text") return c.darkText;
    if (key === "muted") return c.darkMuted;
    if (key === "accent") return c.darkAccent;
    if (key === "bg") return c.darkBg;
  }
  return c[key] || c.text;
}

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// Text colour that reads well on top of a fill colour.
function contrastText(theme, fillHex) {
  return luminance(fillHex) < 0.42 ? "#ffffff" : theme.colors.text;
}

const FONT_FIRST_NAMES = Object.entries(FONTS).map(([k, f]) => [
  k,
  f.css.split(",")[0].replace(/'/g, "").toLowerCase(),
]);

// Line height that never clips Nastaliq, even when a span inside uses a taller font.
function safeLineHeight(fontKey, html, spacing) {
  let lh = (FONTS[fontKey] || FONTS.nastaliq).lh;
  const s = String(html || "");
  if (fontKey === "latin" && /[؀-ۿ]/.test(s)) lh = Math.max(lh, FONTS.naskh.lh);
  const low = s.toLowerCase();
  if (low.includes("font-family"))
    for (const [k, name] of FONT_FIRST_NAMES) if (low.includes(name)) lh = Math.max(lh, FONTS[k].lh);
  return +(lh * Math.max(1, spacing || 1)).toFixed(3);
}

function roleOf(item) {
  if (item.role) return item.role;
  if (item.type === "shape") return "shape";
  if (item.type === "table") return "table";
  return "body";
}

function textStyle(theme, item, dark) {
  const role = ROLE_STYLES[roleOf(item)] || ROLE_STYLES.body;
  const st = item.style || {};
  const font = st.font || theme.fonts[role.font] || "nastaliq";
  const size = st.size || role.size;
  let color = st.color;
  if (!color) {
    if (item.type === "shape")
      color = item.fill
        ? contrastText(theme, themeColor(theme, item.fill, dark))
        : themeColor(theme, "text", dark);
    else color = themeColor(theme, role.color, dark);
  } else if (color[0] !== "#") color = themeColor(theme, color, dark);
  return {
    fontKey: font,
    fontCss: (FONTS[font] || FONTS.nastaliq).css,
    size,
    color,
    bold: st.bold != null ? st.bold : !!role.bold,
    italic: !!st.italic,
    underline: !!st.underline,
    align: st.align || "start",
    valign: st.valign || "top",
    spacing: st.spacing || 1,
    lh: safeLineHeight(font, item.html, st.spacing),
  };
}

function slideBackground(deck, slide) {
  const theme = deckTheme(deck),
    bg = slide.background;
  if (bg && bg.type === "color") return bg.color;
  if (bg && bg.type === "gradient") return `linear-gradient(${bg.angle || 135}deg, ${bg.from}, ${bg.to})`;
  if (bg && bg.type === "pattern") return `${patternCss(bg.pattern, bg.color || "#000000", bg.opacity || 0.16)} repeat, ${bg.bg}`;
  if (bg && bg.type === "image") return "#1f2d27";
  if (isDarkSlide(slide))
    return `radial-gradient(ellipse at 88% 8%, ${hexA(theme.colors.darkAccent, 0.22)}, ${hexA(theme.colors.darkAccent, 0)} 42%), radial-gradient(ellipse at 6% 100%, rgba(0,0,0,.18), rgba(0,0,0,0) 50%), ${theme.colors.darkBg}`;
  return theme.colors.bg;
}

function renderSlide(deck, slide, opts = {}) {
  const mode = opts.mode || "edit",
    theme = deckTheme(deck),
    { w, h } = deckSize(deck),
    dark = isDarkSlide(slide);
  const node = el("div", {
    class: `slide mode-${mode}${dark ? " dark" : " light"}`,
    dir: "rtl",
    lang: "ur",
    dataset: { slide: slide.id },
    style: {
      width: w + "px",
      height: h + "px",
      background: slideBackground(deck, slide),
      "--accent": themeColor(theme, "accent", dark),
    },
  });
  const bg = slide.background;
  if (bg && bg.type === "image") node.appendChild(backgroundImage(bg));
  if (!bg) for (const d of decorations(theme, dark, w, h)) node.appendChild(d);
  if (theme.logo && theme.logo.asset && !slide.hideLogo) node.appendChild(logoNode(theme.logo, w, h));
  for (const item of slide.items) {
    const n = renderItem(theme, item, dark, mode);
    if (n) node.appendChild(n);
  }
  return node;
}

function hexA(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return `rgba(226,194,90,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ---------- theme decorations, logo, picture backgrounds ----------
function deco(style, cls = "") {
  return el("div", { class: "slide-deco " + cls, "aria-hidden": "true", style });
}

function cornerSvg(color, size, flip) {
  const n = el("div", {
    class: "slide-deco corner",
    "aria-hidden": "true",
    style: Object.assign(
      { width: size + "px", height: size + "px" },
      flip ? { left: "0", bottom: "0", transform: "rotate(180deg)" } : { right: "0", top: "0" },
    ),
  });
  n.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%"><g fill="none" stroke="${color}" stroke-width="2.4"><path d="M100,8 A92,92 0 0 0 8,100" opacity=".55"/><path d="M100,26 A74,74 0 0 0 26,100" opacity=".35"/><path d="M100,44 A56,56 0 0 0 44,100" opacity=".2"/></g><circle cx="100" cy="0" r="22" fill="${color}" opacity=".18"/></svg>`;
  return n;
}

function decorations(theme, dark, w, h) {
  const c = theme.colors,
    d = theme.deco || "bar",
    out = [];
  if (dark) {
    if (theme.pattern) out.push(deco({ background: `${patternCss(theme.pattern, c.darkAccent, 0.16)} repeat` }, "fill"));
    if (d === "corner") out.push(cornerSvg(c.darkAccent, h * 0.36, false), cornerSvg(c.darkAccent, h * 0.36, true));
    if (d === "frame") out.push(deco({ inset: "26px", border: `3px solid ${c.darkAccent}`, opacity: ".7" }));
    return out;
  }
  if (d === "bar")
    out.push(el("div", { class: "slide-bar", style: { background: `linear-gradient(to left, ${c.title} 0 74%, ${c.accent} 74% 100%)` } }));
  if (d === "band")
    out.push(
      deco({ right: "0", top: "0", bottom: "0", width: "26px", background: c.title }),
      deco({ right: "26px", top: "0", bottom: "0", width: "8px", background: c.accent }),
    );
  if (d === "corner") out.push(cornerSvg(c.accent, h * 0.3, false), cornerSvg(c.title, h * 0.22, true));
  if (d === "frame")
    out.push(deco({ inset: "22px", border: `3px solid ${c.accent}` }), deco({ inset: "32px", border: `1px solid ${c.title}`, opacity: ".5" }));
  if (d === "pattern") {
    out.push(deco({ background: `${patternCss(theme.pattern || "girih", c.title, 0.09)} repeat` }, "fill"));
    out.push(deco({ left: "0", right: "0", bottom: "0", height: "12px", background: `linear-gradient(to left, ${c.title} 0 80%, ${c.accent} 80% 100%)` }));
  }
  if (d === "notebook")
    out.push(
      deco({ top: Math.round(h * 0.2) + "px", bottom: "0", left: "0", right: "0", background: "repeating-linear-gradient(to bottom, transparent 0 74px, rgba(37,99,235,.18) 74px 76px)" }),
      deco({ right: "70px", top: "0", bottom: "0", width: "3px", background: c.accent, opacity: ".55" }),
    );
  return out;
}

function logoNode(logo, w) {
  const size = Math.round(w * (logo.size || 0.1));
  const pos = logo.pos || "tl";
  const m = 30;
  const box = el("div", {
    class: "slide-logo",
    "aria-hidden": "true",
    style: {
      width: size + "px",
      height: size + "px",
      top: pos[0] === "t" ? m + "px" : null,
      bottom: pos[0] === "b" ? m + "px" : null,
      left: pos[1] === "l" ? m + "px" : null,
      right: pos[1] === "r" ? m + "px" : null,
    },
  });
  const url = assetUrl(logo.asset);
  if (url) box.appendChild(el("img", { src: url, alt: "", draggable: "false" }));
  else loadAsset(logo.asset);
  return box;
}

function backgroundImage(bg) {
  const box = el("div", { class: "slide-deco fill bg-img", "aria-hidden": "true" });
  const url = assetUrl(bg.asset);
  if (url) box.appendChild(el("img", { src: url, alt: "", draggable: "false", style: { objectFit: bg.fit === "contain" ? "contain" : "cover" } }));
  else loadAsset(bg.asset);
  if (bg.dim) box.appendChild(el("div", { class: "bg-dim", style: { background: `rgba(0,0,0,${bg.dim})` } }));
  if (bg.lighten) box.appendChild(el("div", { class: "bg-dim", style: { background: `rgba(255,255,255,${bg.lighten})` } }));
  return box;
}

function textNode(st, html, extraClass = "") {
  const t = el("div", {
    class: "txt" + extraClass,
    dir: "rtl",
    spellcheck: "true",
    style: {
      fontFamily: st.fontCss,
      fontSize: (st.size * PX_PER_PT).toFixed(2) + "px",
      color: st.color,
      lineHeight: String(st.lh),
      fontWeight: st.bold ? "700" : "400",
      fontStyle: st.italic ? "italic" : "normal",
      textDecorationLine: st.underline ? "underline" : "none",
      textAlign: st.align,
    },
  });
  t.innerHTML = cleanHtml(html);
  return t;
}

function svgEl(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, String(v));
  return n;
}

function dashArray(dash, sw) {
  if (dash === "dash") return `${sw * 3} ${sw * 2}`;
  if (dash === "dot") return `0.1 ${sw * 2}`;
  if (dash === "longdash") return `${sw * 6} ${sw * 2.5}`;
  return null;
}

function flipTransform(item) {
  const sx = item.flipH ? -1 : 1,
    sy = item.flipV ? -1 : 1;
  return sx === 1 && sy === 1 ? null : `scale(${sx},${sy})`;
}

function renderItem(theme, item, dark, mode) {
  const node = el("div", {
    class: `item item-${item.type}${item.locked ? " locked" : ""}`,
    dataset: { id: item.id },
    style: {
      left: item.x + "px",
      top: item.y + "px",
      width: item.w + "px",
      transform: item.rot && item.type !== "line" ? `rotate(${item.rot}deg)` : null,
      opacity: item.opacity != null && item.opacity < 1 ? String(item.opacity) : null,
    },
  });

  if (item.type === "text") {
    const st = textStyle(theme, item, dark);
    node.style.minHeight = item.h + "px";
    node.classList.add("v-" + st.valign);
    if (item.fill) node.style.background = themeColor(theme, item.fill, dark);
    if (item.stroke && item.strokeWidth)
      node.style.boxShadow = `inset 0 0 0 ${item.strokeWidth}px ${themeColor(theme, item.stroke, dark)}`;
    node.appendChild(textNode(st, item.html));
    const empty = isEmptyHtml(item.html);
    if (empty) node.classList.add("empty");
    if (mode === "edit" && empty) {
      const ph = PLACEHOLDERS[item.placeholder] || PLACEHOLDERS[item.role] || PLACEHOLDERS.text;
      node.appendChild(
        el(
          "div",
          {
            class: "ph",
            "aria-hidden": "true",
            style: {
              fontFamily: st.fontCss,
              fontSize: (Math.min(st.size * 0.72, 30) * PX_PER_PT).toFixed(2) + "px",
              lineHeight: String(Math.min(st.lh, 2.05)),
              textAlign: st.align === "start" ? "center" : st.align,
            },
          },
          el("span", { class: "ph-ur" }, ph[0]),
          el("span", { class: "ph-en", lang: "en", dir: "ltr" }, ph[1]),
        ),
      );
    }
    return node;
  }

  node.style.height = item.h + "px";

  if (item.type === "shape") return renderShape(theme, item, dark, node);
  if (item.type === "image") return renderImage(theme, item, dark, node);
  if (item.type === "icon") return renderIcon(theme, item, dark, node);
  if (item.type === "line") return renderLine(theme, item, dark, node);
  if (item.type === "table") return renderTable(theme, item, dark, node);

  if (item.type === "placeholder") {
    if (mode !== "edit") return null;
    node.appendChild(
      el(
        "div",
        { class: "pic-ph" },
        icon("image", 56),
        el("span", { class: "ph-ur" }, "تصویر یہاں آئے گی"),
        el("span", { class: "ph-en", lang: "en", dir: "ltr" }, "Picture goes here"),
        el(
          "button",
          { class: "pic-ph-btn", type: "button", dataset: { ph: item.id } },
          icon("image-plus", 26),
          el("span", { class: "ur" }, "تصویر شامل کریں"),
          el("span", { class: "en", lang: "en", dir: "ltr" }, "Add picture"),
        ),
      ),
    );
    return node;
  }
  return node;
}

function renderShape(theme, item, dark, node) {
  const w = Math.max(1, item.w),
    h = Math.max(1, item.h);
  // Layout bars made in stage (a) are plain boxes: keep them exactly as before.
  if (
    !item.user &&
    (item.shape === "rect" || item.shape === "ellipse" || item.shape === "round") &&
    !item.html
  ) {
    Object.assign(node.style, {
      background: item.fill ? themeColor(theme, item.fill, dark) : "transparent",
      borderRadius:
        item.shape === "ellipse"
          ? "50%"
          : item.shape === "round"
            ? "18px"
            : item.h <= 12 || item.w <= 12
              ? "6px"
              : "0",
      border: item.stroke ? `${item.strokeWidth || 2}px solid ${themeColor(theme, item.stroke, dark)}` : null,
    });
    return node;
  }
  const sw = item.stroke ? item.strokeWidth || 3 : 0;
  const p = shapePath(item.shape, w - sw, h - sw);
  const svg = svgEl("svg", {
    class: "shape-svg",
    width: w,
    height: h,
    viewBox: `${-sw / 2} ${-sw / 2} ${w} ${h}`,
    overflow: "visible",
    "aria-hidden": "true",
  });
  const g = svgEl("g", {
    transform: flipTransform(item)
      ? `translate(${item.flipH ? w - sw : 0},${item.flipV ? h - sw : 0}) ${flipTransform(item)}`
      : null,
  });
  const fill = item.fill ? themeColor(theme, item.fill, dark) : "none";
  const stroke = item.stroke ? themeColor(theme, item.stroke, dark) : "none";
  g.appendChild(
    svgEl("path", {
      d: p.d,
      fill,
      "fill-rule": p.evenodd ? "evenodd" : null,
      stroke,
      "stroke-width": sw || null,
      "stroke-linejoin": "round",
      "stroke-dasharray": sw ? dashArray(item.dash, sw) : null,
      "stroke-linecap": item.dash === "dot" ? "round" : null,
    }),
  );
  if (p.detail)
    g.appendChild(
      svgEl("path", {
        d: p.detail,
        fill: "none",
        stroke: item.stroke ? stroke : "rgba(0,0,0,.22)",
        "stroke-width": sw || 3,
      }),
    );
  svg.appendChild(g);
  if (item.shadow) svg.style.filter = "drop-shadow(0 6px 10px rgba(0,0,0,.25))";
  node.appendChild(svg);
  // Text inside the shape. Box grows to fit, so Nastaliq is never cut.
  const st = textStyle(theme, item, dark);
  const [l, t, r, b] = shapeTextInset(item.shape);
  const holder = el(
    "div",
    {
      class: "shape-text v-" + st.valign,
      style: { left: l * 100 + "%", top: t * 100 + "%", right: r * 100 + "%", bottom: b * 100 + "%" },
    },
    textNode(st, item.html || ""),
  );
  node.appendChild(holder);
  if (!item.html || isEmptyHtml(item.html)) node.classList.add("empty");
  return node;
}

function renderImage(theme, item, dark, node) {
  const url = assetUrl(item.asset);
  const c = item.crop || { fit: "cover", x: 50, y: 50, zoom: 1 };
  const radius = item.radius ? item.radius + "px" : null;
  const box = el("div", {
    class: "img-box",
    style: {
      borderRadius: radius,
      transform: flipTransform(item),
      filter: item.shadow ? "drop-shadow(0 8px 14px rgba(0,0,0,.28))" : null,
    },
  });
  if (url) {
    box.appendChild(
      el("img", {
        src: url,
        alt: item.alt || "",
        draggable: "false",
        style: {
          borderRadius: radius,
          objectFit: c.fit === "contain" ? "contain" : "cover",
          objectPosition: `${c.x}% ${c.y}%`,
          transform: c.zoom && c.zoom !== 1 ? `scale(${c.zoom})` : null,
          transformOrigin: `${c.x}% ${c.y}%`,
        },
      }),
    );
  } else {
    box.classList.add("img-missing");
    box.appendChild(icon("image", 40));
    loadAsset(item.asset);
  }
  if (item.stroke && item.strokeWidth)
    box.appendChild(
      el("div", {
        class: "img-border",
        style: {
          boxShadow: `inset 0 0 0 ${item.strokeWidth}px ${themeColor(theme, item.stroke, dark)}`,
          borderRadius: radius,
        },
      }),
    );
  node.appendChild(box);
  return node;
}

function renderIcon(theme, item, dark, node) {
  const def = ICON_SET[item.name];
  const color = themeColor(theme, item.color || "title", dark);
  const svg = svgEl("svg", {
    class: "icon-svg",
    viewBox: "0 0 24 24",
    width: "100%",
    height: "100%",
    fill: "none",
    stroke: color,
    "stroke-width": item.strokeWidth || 1.75,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    preserveAspectRatio: "xMidYMid meet",
    "aria-hidden": "true",
  });
  svg.innerHTML = def ? def[0] : "";
  const ft = flipTransform(item);
  if (ft) svg.style.transform = ft;
  node.appendChild(svg);
  return node;
}

// Arrow heads are drawn as shapes (not SVG markers), so they look the same everywhere.
function headPath(kind, tip, dir, size) {
  const len = Math.hypot(dir.x, dir.y) || 1;
  const ux = dir.x / len,
    uy = dir.y / len,
    px = -uy,
    py = ux;
  const L = size,
    W = size * 0.75;
  const P = (a, b) => `${f2(tip.x - ux * a + px * b)},${f2(tip.y - uy * a + py * b)}`;
  if (kind === "arrow")
    return { d: `M${P(0, 0)}L${P(L, W / 2)}L${P(L, -W / 2)}Z`, fill: true, back: L * 0.85 };
  if (kind === "open") return { d: `M${P(L, W / 2)}L${P(0, 0)}L${P(L, -W / 2)}`, fill: false, back: 0 };
  if (kind === "diamond")
    return { d: `M${P(0, 0)}L${P(L / 2, W / 2)}L${P(L, 0)}L${P(L / 2, -W / 2)}Z`, fill: true, back: L * 0.9 };
  if (kind === "dot") {
    const r = W / 2,
      c = { x: tip.x - ux * r, y: tip.y - uy * r };
    return {
      d: `M${f2(c.x - r)},${f2(c.y)}a${f2(r)},${f2(r)} 0 1 0 ${f2(r * 2)},0a${f2(r)},${f2(r)} 0 1 0 ${f2(-r * 2)},0Z`,
      fill: true,
      back: r,
    };
  }
  return null;
}
const f2 = (n) => Math.round(n * 100) / 100;

function linePathData(item) {
  const [a, b] = linePoints(item);
  const k = item.kind || "straight";
  if (k === "elbow") {
    const mx = (a.x + b.x) / 2;
    const horiz = Math.abs(b.x - a.x) >= 2;
    return {
      pts: [a, { x: mx, y: a.y }, { x: mx, y: b.y }, b],
      startDir: horiz ? { x: a.x - mx, y: 0 } : { x: 0, y: a.y - b.y },
      endDir: horiz ? { x: b.x - mx, y: 0 } : { x: 0, y: b.y - a.y },
      a,
      b,
      k,
    };
  }
  if (k === "curve") {
    const mx = (a.x + b.x) / 2;
    const c1 = { x: mx, y: a.y },
      c2 = { x: mx, y: b.y };
    const sd = { x: a.x - c1.x, y: a.y - c1.y },
      ed = { x: b.x - c2.x, y: b.y - c2.y };
    return {
      a,
      b,
      c1,
      c2,
      k,
      startDir: Math.hypot(sd.x, sd.y) > 1 ? sd : { x: a.x - b.x, y: a.y - b.y },
      endDir: Math.hypot(ed.x, ed.y) > 1 ? ed : { x: b.x - a.x, y: b.y - a.y },
    };
  }
  return {
    a,
    b,
    k: "straight",
    startDir: { x: a.x - b.x, y: a.y - b.y },
    endDir: { x: b.x - a.x, y: b.y - a.y },
  };
}

function renderLine(theme, item, dark, node) {
  const sw = Math.max(1, item.strokeWidth || 4);
  const pad = Math.ceil(sw * 4 + 16);
  const color = themeColor(theme, item.stroke || "title", dark);
  node.style.width = item.w + "px";
  node.style.height = item.h + "px";
  const svg = svgEl("svg", {
    class: "line-svg",
    width: item.w + pad * 2,
    height: item.h + pad * 2,
    viewBox: `${item.x - pad} ${item.y - pad} ${item.w + pad * 2} ${item.h + pad * 2}`,
    style: `left:${-pad}px;top:${-pad}px`,
    "aria-hidden": "true",
  });
  const L = linePathData(item);
  const size = Math.max(12, sw * 3.2);
  const head = item.head && item.head !== "none" ? headPath(item.head, L.b, L.endDir, size) : null;
  const tail = item.tail && item.tail !== "none" ? headPath(item.tail, L.a, L.startDir, size) : null;
  const pull = (p, dir, by) => {
    const len = Math.hypot(dir.x, dir.y) || 1;
    return { x: p.x - (dir.x / len) * by, y: p.y - (dir.y / len) * by };
  };
  const a = tail ? pull(L.a, L.startDir, tail.back) : L.a;
  const b = head ? pull(L.b, L.endDir, head.back) : L.b;
  let d;
  if (L.k === "elbow")
    d = `M${f2(a.x)},${f2(a.y)}L${f2(L.pts[1].x)},${f2(L.pts[1].y)}L${f2(L.pts[2].x)},${f2(L.pts[2].y)}L${f2(b.x)},${f2(b.y)}`;
  else if (L.k === "curve")
    d = `M${f2(a.x)},${f2(a.y)}C${f2(L.c1.x)},${f2(L.c1.y)} ${f2(L.c2.x)},${f2(L.c2.y)} ${f2(b.x)},${f2(b.y)}`;
  else d = `M${f2(a.x)},${f2(a.y)}L${f2(b.x)},${f2(b.y)}`;
  // Wide invisible stroke so the line is easy to click.
  svg.appendChild(
    svgEl("path", {
      class: "line-hit",
      d,
      fill: "none",
      stroke: "transparent",
      "stroke-width": Math.max(sw + 18, 26),
    }),
  );
  svg.appendChild(
    svgEl("path", {
      d,
      fill: "none",
      stroke: color,
      "stroke-width": sw,
      "stroke-linecap": item.dash === "dot" ? "round" : "round",
      "stroke-linejoin": "round",
      "stroke-dasharray": dashArray(item.dash, sw),
    }),
  );
  for (const hd of [head, tail])
    if (hd)
      svg.appendChild(
        svgEl("path", {
          d: hd.d,
          fill: hd.fill ? color : "none",
          stroke: color,
          "stroke-width": hd.fill ? 1 : sw,
          "stroke-linejoin": "round",
          "stroke-linecap": "round",
        }),
      );
  node.appendChild(svg);
  return node;
}

// Table looks. Colours come from the theme so a theme change updates tables too.
// body: fill behind ordinary cells (null = see-through), so the table stays readable over anything.
const TABLE_LOOKS = {
  theme: {
    head: "title",
    headText: "#ffffff",
    body: "#ffffff",
    band: "title",
    bandAlpha: 0.08,
    border: "muted",
    borderAlpha: 0.35,
  },
  gold: {
    head: "accent",
    headText: "text",
    body: "#ffffff",
    band: "accent",
    bandAlpha: 0.14,
    border: "accent",
    borderAlpha: 0.5,
  },
  plain: { head: null, headText: "title", body: null, band: null, border: "text", borderAlpha: 0.5 },
  lines: {
    head: null,
    headText: "title",
    body: null,
    band: null,
    border: "muted",
    borderAlpha: 0.45,
    linesOnly: true,
  },
  dark: {
    head: "text",
    headText: "#ffffff",
    body: "#ffffff",
    band: "text",
    bandAlpha: 0.07,
    border: "text",
    borderAlpha: 0.3,
  },
};
// Mix a colour onto white (for banded rows on a white table body).
function mixWhite(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(255 + (v - 255) * a));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}
export const TABLE_LOOK_LIST = [
  { id: "theme", ur: "سبز", en: "Green" },
  { id: "gold", ur: "سنہرا", en: "Gold" },
  { id: "dark", ur: "گہرا", en: "Dark" },
  { id: "plain", ur: "سادہ", en: "Plain" },
  { id: "lines", ur: "صرف لکیریں", en: "Lines only" },
];

function withAlpha(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function renderTable(theme, item, dark, node) {
  const look = TABLE_LOOKS[item.look] || TABLE_LOOKS.theme;
  const st = textStyle(theme, item, dark);
  const borderHex = item.border ? themeColor(theme, item.border, dark) : themeColor(theme, look.border, dark);
  const border = item.border
    ? borderHex
    : withAlpha(borderHex, look.borderAlpha == null ? 1 : look.borderAlpha);
  node.style.height = "auto";
  node.style.minHeight = item.h + "px";
  const table = el("table", {
    class: "tbl" + (look.linesOnly ? " lines-only" : ""),
    dir: "rtl",
    style: {
      height: item.h + "px",
      "--tb-border": border,
      fontFamily: st.fontCss,
      fontSize: (st.size * PX_PER_PT).toFixed(2) + "px",
      color: st.color,
    },
  });
  const cg = el("colgroup");
  item.cols.forEach((fr) => cg.appendChild(el("col", { style: { width: (fr * 100).toFixed(3) + "%" } })));
  table.appendChild(cg);
  const body = el("tbody");
  item.rows.forEach((row, r) => {
    const isHead = item.header && r === 0;
    const tr = el("tr", { style: { height: row.h ? row.h + "px" : null } });
    row.cells.forEach((cell, c) => {
      let bg = null;
      if (cell.fill) bg = themeColor(theme, cell.fill, dark);
      else if (isHead && look.head) bg = themeColor(theme, look.head, dark);
      else if (item.banded && look.band && (item.header ? r % 2 === 0 : r % 2 === 1) && r > 0)
        bg = look.body
          ? mixWhite(themeColor(theme, look.band, false), look.bandAlpha)
          : withAlpha(themeColor(theme, look.band, dark), look.bandAlpha);
      else if (look.body) bg = look.body;
      const onWhite = !isHead && look.body && !cell.fill;
      const cellStyle = Object.assign({}, st, {
        align: cell.align || st.align,
        bold: isHead ? true : st.bold,
        color: isHead
          ? look.headText[0] === "#"
            ? look.headText
            : themeColor(theme, look.headText, dark && !look.head)
          : onWhite && dark && !(item.style && item.style.color)
            ? theme.colors.text
            : st.color,
        lh: safeLineHeight(st.fontKey, cell.html, st.spacing),
      });
      if (cell.fill) cellStyle.color = item.style && item.style.color ? st.color : contrastText(theme, bg);
      const td = el(
        "td",
        {
          dataset: { cell: r + "-" + c },
          class: isHead ? "th" : null,
          style: {
            background: bg,
            verticalAlign: cell.valign || (item.style && item.style.valign) || "middle",
          },
        },
        textNode(cellStyle, cell.html || ""),
      );
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
  table.appendChild(body);
  node.appendChild(table);
  return node;
}

function renderThumb(deck, slide, width) {
  const { w, h } = deckSize(deck),
    scale = width / w,
    s = renderSlide(deck, slide, { mode: "thumb" });
  s.style.transform = `scale(${scale})`;
  s.style.transformOrigin = "top left";
  s.style.position = "absolute";
  s.style.left = "0";
  s.style.top = "0";
  return el(
    "div",
    { class: "thumb-box", style: { width: width + "px", height: Math.round(h * scale) + "px" } },
    s,
  );
}

export {
  contrastText,
  isDarkSlide,
  luminance,
  slideBackground,
  renderItem,
  renderSlide,
  renderThumb,
  safeLineHeight,
  textStyle,
  themeColor,
};
