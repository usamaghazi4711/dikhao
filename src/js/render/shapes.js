// Shape outlines as SVG paths, drawn to the real box size so lines never stretch.
// Each shape: id, Urdu and English name, group, default size, and path(w, h).

const f = (n) => Math.round(n * 100) / 100;

function poly(w, h, pts) {
  return "M" + pts.map(([x, y]) => f(x * w) + "," + f(y * h)).join("L") + "Z";
}
function polyPx(pts) {
  return "M" + pts.map(([x, y]) => f(x) + "," + f(y)).join("L") + "Z";
}
// Path given in a 0..1 box, written with commands M C L Q Z and number pairs.
function norm(w, h, d) {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (m) => {
    const v = parseFloat(m) * (i++ % 2 === 0 ? w : h);
    return f(v);
  });
}
function star(w, h, n, inner, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : 1;
    const a = ((rotDeg + (i * 180) / n) * Math.PI) / 180;
    pts.push([0.5 + 0.5 * r * Math.cos(a), 0.5 + 0.5 * r * Math.sin(a)]);
  }
  return poly(w, h, pts);
}
function regular(w, h, n, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((rotDeg + (i * 360) / n) * Math.PI) / 180;
    pts.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]);
  }
  return poly(w, h, pts);
}
function ellipsePath(cx, cy, rx, ry) {
  return `M${f(cx - rx)},${f(cy)}A${f(rx)},${f(ry)} 0 1 0 ${f(cx + rx)},${f(cy)}A${f(rx)},${f(ry)} 0 1 0 ${f(cx - rx)},${f(cy)}Z`;
}
function roundRect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${f(x + r)},${f(y)}H${f(x + w - r)}Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + r)}V${f(y + h - r)}Q${f(x + w)},${f(y + h)} ${f(x + w - r)},${f(y + h)}H${f(x + r)}Q${f(x)},${f(y + h)} ${f(x)},${f(y + h - r)}V${f(y + r)}Q${f(x)},${f(y)} ${f(x + r)},${f(y)}Z`;
}

const S = (id, ur, en, cat, size, path, text) => ({
  id,
  ur,
  en,
  cat,
  size,
  path,
  text: text || [0.06, 0.06, 0.06, 0.06],
});

export const SHAPE_CATS = [
  { id: "basic", ur: "بنیادی اشکال", en: "Basic shapes" },
  { id: "arrows", ur: "تیر", en: "Block arrows" },
  { id: "stars", ur: "ستارے اور بینر", en: "Stars and banners" },
  { id: "callouts", ur: "گفتگو اور نشان", en: "Speech and marks" },
];

export const SHAPES = [
  S("rect", "مستطیل", "Rectangle", "basic", [360, 220], (w, h) => `M0,0H${f(w)}V${f(h)}H0Z`),
  S("round", "گول کونے", "Rounded rectangle", "basic", [360, 220], (w, h) =>
    roundRect(0, 0, w, h, Math.min(w, h) * 0.16),
  ),
  S(
    "ellipse",
    "دائرہ",
    "Oval",
    "basic",
    [260, 260],
    (w, h) => ellipsePath(w / 2, h / 2, w / 2, h / 2),
    [0.15, 0.15, 0.15, 0.15],
  ),
  S(
    "triangle",
    "مثلث",
    "Triangle",
    "basic",
    [280, 240],
    (w, h) =>
      poly(w, h, [
        [0.5, 0],
        [1, 1],
        [0, 1],
      ]),
    [0.25, 0.45, 0.25, 0.04],
  ),
  S(
    "rtriangle",
    "قائمہ مثلث",
    "Right triangle",
    "basic",
    [260, 240],
    (w, h) =>
      poly(w, h, [
        [1, 0],
        [1, 1],
        [0, 1],
      ]),
    [0.06, 0.45, 0.45, 0.04],
  ),
  S(
    "diamond",
    "معین",
    "Diamond",
    "basic",
    [280, 260],
    (w, h) =>
      poly(w, h, [
        [0.5, 0],
        [1, 0.5],
        [0.5, 1],
        [0, 0.5],
      ]),
    [0.25, 0.25, 0.25, 0.25],
  ),
  S("pentagon", "مخمس", "Pentagon", "basic", [260, 250], (w, h) => regular(w, h, 5), [0.18, 0.22, 0.18, 0.1]),
  S(
    "hexagon",
    "مسدس",
    "Hexagon",
    "basic",
    [280, 240],
    (w, h) =>
      poly(w, h, [
        [0.25, 0],
        [0.75, 0],
        [1, 0.5],
        [0.75, 1],
        [0.25, 1],
        [0, 0.5],
      ]),
    [0.2, 0.08, 0.2, 0.08],
  ),
  S(
    "octagon",
    "مثمن",
    "Octagon",
    "basic",
    [260, 260],
    (w, h) => {
      const c = 0.29;
      return poly(w, h, [
        [c, 0],
        [1 - c, 0],
        [1, c],
        [1, 1 - c],
        [1 - c, 1],
        [c, 1],
        [0, 1 - c],
        [0, c],
      ]);
    },
    [0.1, 0.1, 0.1, 0.1],
  ),
  S(
    "parallelogram",
    "متوازی الاضلاع",
    "Parallelogram",
    "basic",
    [360, 200],
    (w, h) => {
      const k = Math.min(w * 0.25, h * 0.55);
      return polyPx([
        [k, 0],
        [w, 0],
        [w - k, h],
        [0, h],
      ]);
    },
    [0.18, 0.06, 0.18, 0.06],
  ),
  S(
    "trapezoid",
    "ذوزنقہ",
    "Trapezoid",
    "basic",
    [340, 220],
    (w, h) =>
      poly(w, h, [
        [0.2, 0],
        [0.8, 0],
        [1, 1],
        [0, 1],
      ]),
    [0.18, 0.06, 0.18, 0.06],
  ),
  S(
    "arch",
    "محراب",
    "Arch",
    "basic",
    [240, 320],
    (w, h) => norm(w, h, "M0,1 L0,0.42 C0,0.18 0.32,0.08 0.5,0 C0.68,0.08 1,0.18 1,0.42 L1,1 Z"),
    [0.1, 0.36, 0.1, 0.06],
  ),
  S(
    "cylinder",
    "سلنڈر",
    "Cylinder",
    "basic",
    [220, 280],
    (w, h) => {
      const e = Math.min(h * 0.12, w * 0.25);
      return {
        d: `M0,${f(e)}C0,${f(-e / 3)} ${f(w)},${f(-e / 3)} ${f(w)},${f(e)}V${f(h - e)}C${f(w)},${f(h + e / 3)} 0,${f(h + e / 3)} 0,${f(h - e)}Z`,
        detail: `M0,${f(e)}C0,${f(e * 2.3)} ${f(w)},${f(e * 2.3)} ${f(w)},${f(e)}`,
      };
    },
    [0.06, 0.25, 0.06, 0.1],
  ),
  S(
    "frame",
    "فریم",
    "Frame",
    "basic",
    [360, 260],
    (w, h) => {
      const t = Math.min(w, h) * 0.12;
      return {
        d: `M0,0H${f(w)}V${f(h)}H0Z M${f(t)},${f(t)}V${f(h - t)}H${f(w - t)}V${f(t)}Z`,
        evenodd: true,
      };
    },
    [0.14, 0.14, 0.14, 0.14],
  ),
  S(
    "donut",
    "چھلا",
    "Ring",
    "basic",
    [260, 260],
    (w, h) => ({
      d: ellipsePath(w / 2, h / 2, w / 2, h / 2) + ellipsePath(w / 2, h / 2, w * 0.3, h * 0.3),
      evenodd: true,
    }),
    [0.25, 0.25, 0.25, 0.25],
  ),
  S(
    "plus",
    "جمع",
    "Plus",
    "basic",
    [240, 240],
    (w, h) =>
      poly(w, h, [
        [1 / 3, 0],
        [2 / 3, 0],
        [2 / 3, 1 / 3],
        [1, 1 / 3],
        [1, 2 / 3],
        [2 / 3, 2 / 3],
        [2 / 3, 1],
        [1 / 3, 1],
        [1 / 3, 2 / 3],
        [0, 2 / 3],
        [0, 1 / 3],
        [1 / 3, 1 / 3],
      ]),
    [0.3, 0.3, 0.3, 0.3],
  ),
  S(
    "heart",
    "دل",
    "Heart",
    "basic",
    [260, 240],
    (w, h) =>
      norm(
        w,
        h,
        "M0.5,0.26 C0.5,0.1 0.33,0 0.19,0.03 C0.05,0.07 0,0.22 0.02,0.37 C0.06,0.6 0.35,0.8 0.5,0.98 C0.65,0.8 0.94,0.6 0.98,0.37 C1,0.22 0.95,0.07 0.81,0.03 C0.67,0 0.5,0.1 0.5,0.26 Z",
      ),
    [0.2, 0.2, 0.2, 0.3],
  ),
  S(
    "moon",
    "ہلال",
    "Crescent moon",
    "basic",
    [220, 260],
    (w, h) =>
      `M${f(w * 0.72)},${f(h * 0.02)}A${f(w * 0.5)},${f(h * 0.5)} 0 1 0 ${f(w * 0.72)},${f(h * 0.98)}A${f(w * 0.48)},${f(h * 0.5)} 0 0 1 ${f(w * 0.72)},${f(h * 0.02)}Z`,
    [0.1, 0.3, 0.45, 0.3],
  ),
  S(
    "cloud",
    "بادل",
    "Cloud",
    "basic",
    [360, 240],
    (w, h) =>
      norm(
        w,
        h,
        "M0.24,0.92 C0.09,0.92 0,0.8 0.02,0.66 C0.04,0.54 0.14,0.47 0.24,0.49 C0.22,0.3 0.37,0.15 0.53,0.2 C0.61,0.05 0.83,0.05 0.89,0.25 C0.99,0.3 1.01,0.44 0.98,0.54 C1.01,0.71 0.93,0.92 0.77,0.92 Z",
      ),
    [0.14, 0.34, 0.12, 0.12],
  ),
  S(
    "lightning",
    "بجلی",
    "Lightning",
    "basic",
    [220, 300],
    (w, h) =>
      poly(w, h, [
        [0.58, 0],
        [0.1, 0.56],
        [0.45, 0.56],
        [0.34, 1],
        [0.9, 0.4],
        [0.55, 0.4],
        [0.74, 0],
      ]),
    [0.3, 0.3, 0.3, 0.3],
  ),

  S(
    "arrow-left",
    "تیر بائیں",
    "Left arrow",
    "arrows",
    [380, 200],
    (w, h) => {
      const k = Math.min(w * 0.45, h * 0.9);
      return polyPx([
        [0, h / 2],
        [k, 0],
        [k, h * 0.27],
        [w, h * 0.27],
        [w, h * 0.73],
        [k, h * 0.73],
        [k, h],
      ]);
    },
    [0.2, 0.27, 0.02, 0.27],
  ),
  S(
    "arrow-right",
    "تیر دائیں",
    "Right arrow",
    "arrows",
    [380, 200],
    (w, h) => {
      const k = Math.min(w * 0.45, h * 0.9);
      return polyPx([
        [w, h / 2],
        [w - k, 0],
        [w - k, h * 0.27],
        [0, h * 0.27],
        [0, h * 0.73],
        [w - k, h * 0.73],
        [w - k, h],
      ]);
    },
    [0.02, 0.27, 0.2, 0.27],
  ),
  S(
    "arrow-up",
    "تیر اوپر",
    "Up arrow",
    "arrows",
    [200, 340],
    (w, h) => {
      const k = Math.min(h * 0.45, w * 0.9);
      return polyPx([
        [w / 2, 0],
        [w, k],
        [w * 0.73, k],
        [w * 0.73, h],
        [w * 0.27, h],
        [w * 0.27, k],
        [0, k],
      ]);
    },
    [0.27, 0.3, 0.27, 0.02],
  ),
  S(
    "arrow-down",
    "تیر نیچے",
    "Down arrow",
    "arrows",
    [200, 340],
    (w, h) => {
      const k = Math.min(h * 0.45, w * 0.9);
      return polyPx([
        [w / 2, h],
        [w, h - k],
        [w * 0.73, h - k],
        [w * 0.73, 0],
        [w * 0.27, 0],
        [w * 0.27, h - k],
        [0, h - k],
      ]);
    },
    [0.27, 0.02, 0.27, 0.3],
  ),
  S(
    "arrow-both",
    "دو طرفہ تیر",
    "Left right arrow",
    "arrows",
    [420, 180],
    (w, h) => {
      const k = Math.min(w * 0.3, h * 0.9);
      return polyPx([
        [0, h / 2],
        [k, 0],
        [k, h * 0.27],
        [w - k, h * 0.27],
        [w - k, 0],
        [w, h / 2],
        [w - k, h],
        [w - k, h * 0.73],
        [k, h * 0.73],
        [k, h],
      ]);
    },
    [0.18, 0.27, 0.18, 0.27],
  ),
  S(
    "chevron",
    "شیوران",
    "Chevron",
    "arrows",
    [300, 200],
    (w, h) => {
      const k = Math.min(w * 0.4, h * 0.5);
      return polyPx([
        [0, h / 2],
        [k, 0],
        [w, 0],
        [w - k, h / 2],
        [w, h],
        [k, h],
      ]);
    },
    [0.3, 0.1, 0.3, 0.1],
  ),
  S(
    "homeplate",
    "قدم کا تیر",
    "Step arrow",
    "arrows",
    [340, 200],
    (w, h) => {
      const k = Math.min(w * 0.35, h * 0.5);
      return polyPx([
        [0, h / 2],
        [k, 0],
        [w, 0],
        [w, h],
        [k, h],
      ]);
    },
    [0.22, 0.1, 0.06, 0.1],
  ),

  S(
    "star5",
    "ستارہ",
    "5 point star",
    "stars",
    [260, 250],
    (w, h) => star(w, h, 5, 0.42),
    [0.32, 0.38, 0.32, 0.2],
  ),
  S(
    "star6",
    "چھ کونی ستارہ",
    "6 point star",
    "stars",
    [260, 260],
    (w, h) => star(w, h, 6, 0.58),
    [0.25, 0.25, 0.25, 0.25],
  ),
  S(
    "star8",
    "آٹھ کونی ستارہ",
    "8 point star",
    "stars",
    [260, 260],
    (w, h) => star(w, h, 8, 0.7654, -90 + 22.5),
    [0.2, 0.2, 0.2, 0.2],
  ),
  S(
    "burst",
    "دھماکہ",
    "Burst",
    "stars",
    [300, 300],
    (w, h) => star(w, h, 12, 0.72),
    [0.22, 0.22, 0.22, 0.22],
  ),
  S("seal", "مہر", "Seal", "stars", [260, 260], (w, h) => star(w, h, 20, 0.88), [0.16, 0.16, 0.16, 0.16]),
  S(
    "banner",
    "بینر",
    "Banner",
    "stars",
    [440, 160],
    (w, h) => {
      const k = Math.min(w * 0.08, h * 0.5);
      return polyPx([
        [0, h * 0.12],
        [w, h * 0.12],
        [w - k, h / 2],
        [w, h * 0.88],
        [0, h * 0.88],
        [k, h / 2],
      ]);
    },
    [0.12, 0.14, 0.12, 0.14],
  ),
  S(
    "wave",
    "لہر",
    "Wave",
    "stars",
    [400, 200],
    (w, h) => norm(w, h, "M0,0.12 C0.3,-0.06 0.6,0.3 1,0.12 L1,0.88 C0.7,1.06 0.4,0.7 0,0.88 Z"),
    [0.06, 0.18, 0.06, 0.18],
  ),
  S(
    "tag",
    "قیمت کا ٹیگ",
    "Price tag",
    "stars",
    [340, 180],
    (w, h) => {
      const k = Math.min(w * 0.3, h * 0.5);
      return {
        d:
          polyPx([
            [0, h / 2],
            [k, 0],
            [w, 0],
            [w, h],
            [k, h],
          ]) + ellipsePath(k * 0.62, h / 2, h * 0.08, h * 0.08),
        evenodd: true,
      };
    },
    [0.3, 0.08, 0.06, 0.08],
  ),

  S(
    "bubble",
    "گفتگو",
    "Speech bubble",
    "callouts",
    [360, 240],
    (w, h) => {
      const r = Math.min(w, h) * 0.12,
        b = h * 0.74;
      return `M${f(r)},0H${f(w - r)}Q${f(w)},0 ${f(w)},${f(r)}V${f(b - r)}Q${f(w)},${f(b)} ${f(w - r)},${f(b)}H${f(w * 0.8)}L${f(w * 0.88)},${f(h)}L${f(w * 0.6)},${f(b)}H${f(r)}Q0,${f(b)} 0,${f(b - r)}V${f(r)}Q0,0 ${f(r)},0Z`;
    },
    [0.06, 0.05, 0.06, 0.3],
  ),
  S(
    "bubble-oval",
    "گول گفتگو",
    "Oval speech",
    "callouts",
    [340, 240],
    (w, h) =>
      norm(
        w,
        h,
        "M0.5,0 C0.78,0 1,0.17 1,0.4 C1,0.6 0.82,0.76 0.58,0.79 L0.74,1 L0.42,0.8 C0.19,0.78 0,0.62 0,0.4 C0,0.17 0.22,0 0.5,0 Z",
      ),
    [0.15, 0.12, 0.15, 0.3],
  ),
  S(
    "thought",
    "سوچ",
    "Thought",
    "callouts",
    [340, 260],
    (w, h) =>
      norm(
        w,
        h,
        "M0.24,0.74 C0.08,0.74 0,0.62 0.03,0.5 C0.06,0.38 0.15,0.33 0.24,0.35 C0.23,0.18 0.38,0.05 0.53,0.1 C0.62,-0.02 0.83,0.01 0.88,0.18 C0.99,0.22 1.02,0.37 0.98,0.46 C1.01,0.62 0.92,0.74 0.77,0.74 Z",
      ) +
      ellipsePath(w * 0.2, h * 0.86, w * 0.06, h * 0.06) +
      ellipsePath(w * 0.08, h * 0.96, w * 0.035, h * 0.035),
    [0.15, 0.22, 0.1, 0.3],
  ),
  S(
    "check",
    "درست کا نشان",
    "Tick",
    "callouts",
    [240, 200],
    (w, h) =>
      poly(w, h, [
        [0, 0.55],
        [0.16, 0.38],
        [0.38, 0.62],
        [0.84, 0],
        [1, 0.16],
        [0.38, 0.96],
      ]),
    [0.4, 0.4, 0.4, 0.4],
  ),
  S(
    "cross",
    "غلط کا نشان",
    "Cross",
    "callouts",
    [220, 220],
    (w, h) => {
      const t = 0.16;
      return poly(w, h, [
        [t, 0],
        [0.5, 0.5 - t],
        [1 - t, 0],
        [1, t],
        [0.5 + t, 0.5],
        [1, 1 - t],
        [1 - t, 1],
        [0.5, 0.5 + t],
        [t, 1],
        [0, 1 - t],
        [0.5 - t, 0.5],
        [0, t],
      ]);
    },
    [0.4, 0.4, 0.4, 0.4],
  ),
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

// Lines offered in the gallery (they make "line" objects, not shapes).
export const LINE_PRESETS = [
  { id: "line", ur: "لکیر", en: "Line", kind: "straight", head: "none", tail: "none" },
  { id: "arrow", ur: "تیر والی لکیر", en: "Arrow", kind: "straight", head: "arrow", tail: "none" },
  { id: "double", ur: "دو طرفہ تیر", en: "Double arrow", kind: "straight", head: "arrow", tail: "arrow" },
  { id: "elbow", ur: "موڑ والا تیر", en: "Elbow arrow", kind: "elbow", head: "arrow", tail: "none" },
  { id: "curve", ur: "خم دار تیر", en: "Curved arrow", kind: "curve", head: "arrow", tail: "none" },
  {
    id: "dashed",
    ur: "نقطے دار لکیر",
    en: "Dashed line",
    kind: "straight",
    head: "none",
    tail: "none",
    dash: "dash",
  },
];

export function shapePath(id, w, h) {
  const s = SHAPE_BY_ID[id] || SHAPE_BY_ID.rect;
  const r = s.path(Math.max(1, w), Math.max(1, h));
  return typeof r === "string" ? { d: r } : r;
}

export function shapeTextInset(id) {
  return (SHAPE_BY_ID[id] || SHAPE_BY_ID.rect).text;
}
