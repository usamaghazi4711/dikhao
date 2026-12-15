// Stage (c): 12 themes, slide decorations, background patterns and gradients.
// A theme: colours (theme names used across the app), fonts, a decoration and a pattern.
import { THEMES } from "./model.js";

const T = (id, nameUr, name, colors, fonts, deco, pattern = null) => ({
  id,
  name,
  nameUr,
  colors,
  fonts: Object.assign({ title: "nastaliq", body: "nastaliq", arabic: "amiri", number: "latin" }, fonts),
  deco,
  pattern,
});

// Darker and lighter versions of a colour, used for the dark title slides.
export function shade(hex, f) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))),
  );
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

// Fill in the colours a theme needs from the five a person picks.
export function deriveColors({ bg, text, title, accent, darkBg }) {
  return {
    bg,
    text,
    title,
    accent,
    muted: mix(text, bg, 0.42),
    darkBg: darkBg || shade(title, -0.15),
    darkText: "#ffffff",
    darkAccent: shade(accent, 0.25),
    darkMuted: mix("#ffffff", darkBg || title, 0.25),
  };
}

export function mix(a, b, t) {
  const p = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a;
  const x = p(a),
    y = p(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

const C = (bg, text, title, accent, darkBg) => deriveColors({ bg, text, title, accent, darkBg });

export const THEME_LIST = [
  Object.assign({}, THEMES.qawex, { deco: "bar", pattern: null }),
  T("sky", "نیلا آسمان", "Blue sky", C("#f7fbff", "#1b2838", "#1d4e89", "#f2a541", "#163d6b"), {}, "corner"),
  T("masjid", "مسجد", "Masjid", C("#fbf8f1", "#1f2a2a", "#0b5d5b", "#b8923a", "#0b3f3e"), { title: "gulzar" }, "pattern", "girih"),
  T("rose", "گلاب", "Rose", C("#fff8f8", "#3a1d26", "#9d2b4c", "#d9879f", "#7a1f3a"), { title: "gulzar" }, "corner"),
  T("royal", "شاہی", "Royal", C("#fbf9ff", "#251b38", "#4b2a83", "#d4a72c", "#3a1f66"), {}, "frame"),
  T("desert", "صحرا", "Desert", C("#fbf4e8", "#2e2014", "#8a4b14", "#d98e04", "#6b3a10"), {}, "band"),
  T("night", "رات", "Night", deriveColors({ bg: "#111a2b", text: "#e8edf5", title: "#f3d67a", accent: "#5ec2b7", darkBg: "#0a101b" }), {}, "pattern", "dots"),
  T("notebook", "کاپی", "Notebook", C("#fffef6", "#1f2937", "#1e3a8a", "#dc2626", "#1e3a8a"), {}, "notebook"),
  T("bazaar", "بازار", "Bazaar", C("#fff9f0", "#2b1d12", "#c2410c", "#15803d", "#9a3412"), {}, "band"),
  T("office", "دفتر", "Office", C("#ffffff", "#222b38", "#1f3a5f", "#2f9e8f", "#1f3a5f"), { title: "naskh", body: "naskh" }, "bar"),
  T("spring", "بہار", "Spring", C("#f7fcf5", "#1e2b1f", "#2f7d32", "#e85d75", "#2f7d32"), {}, "corner"),
  T("plain", "سادہ", "Plain", C("#ffffff", "#222222", "#111111", "#8a8a8a", "#111111"), { title: "naskh", body: "naskh" }, "none"),
];
// The night theme keeps dark title slides darker than its normal slides.
THEME_LIST.find((t) => t.id === "night").colors.muted = "#9fb0c8";

for (const t of THEME_LIST) THEMES[t.id] = t;

export const DECOS = [
  ["bar", "نیچے پٹی", "Bottom bar"],
  ["band", "دائیں پٹی", "Side band"],
  ["corner", "کونے", "Corners"],
  ["frame", "فریم", "Frame"],
  ["pattern", "نقش", "Pattern"],
  ["notebook", "کاپی کی لکیریں", "Notebook lines"],
  ["none", "کچھ نہیں", "None"],
];

export const PATTERNS = [
  ["girih", "اسلامی ستارہ", "Islamic star"],
  ["dots", "نقطے", "Dots"],
  ["lines", "ترچھی لکیریں", "Slanted lines"],
  ["grid", "خانے", "Grid"],
  ["waves", "لہریں", "Waves"],
];

const enc = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// A repeating pattern as a CSS background image, drawn in one colour.
export function patternCss(id, color, opacity = 0.14) {
  const s = `stroke="${color}" stroke-opacity="${opacity}" fill="none"`;
  if (id === "girih") {
    // Eight point star (two squares) on a 120 px tile, with small links between stars.
    const sq = (cx, cy, r, rot) => {
      const pts = [0, 1, 2, 3].map((k) => {
        const a = ((rot + k * 90) * Math.PI) / 180;
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
      });
      return `<polygon points="${pts.join(" ")}"/>`;
    };
    const star = (cx, cy, r) => sq(cx, cy, r, 0) + sq(cx, cy, r, 45);
    return enc(
      `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><g ${s} stroke-width="2.2">${star(60, 60, 34)}${star(0, 0, 34)}${star(120, 0, 34)}${star(0, 120, 34)}${star(120, 120, 34)}<circle cx="60" cy="60" r="12"/></g></svg>`,
    );
  }
  if (id === "dots")
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="3" fill="${color}" fill-opacity="${opacity * 1.4}"/></svg>`);
  if (id === "lines")
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><path d="M-9,9 L9,-9 M0,36 L36,0 M27,45 L45,27" ${s} stroke-width="3"/></svg>`);
  if (id === "grid")
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><path d="M48,0 V48 M0,48 H48" ${s} stroke-width="2"/></svg>`);
  if (id === "waves")
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><path d="M0,20 C20,5 40,5 60,20 S100,35 120,20" ${s} stroke-width="3"/></svg>`);
  return "none";
}

export const GRADIENTS = [
  ["#0f6b4f", "#0b3f30"],
  ["#1d4e89", "#0b2545"],
  ["#4b2a83", "#9d2b4c"],
  ["#f2a541", "#c2410c"],
  ["#fdf6e3", "#f1e2b8"],
  ["#e0f2fe", "#fef9c3"],
  ["#111a2b", "#2b3a55"],
  ["#fce7f3", "#ede9fe"],
];

export const BG_COLORS = ["#ffffff", "#fffdf7", "#f4f1ea", "#eef6f2", "#eaf2fb", "#fdf2f4", "#fff7e6", "#1f2d27", "#0f6b4f", "#1d4e89", "#4b2a83", "#111111"];
