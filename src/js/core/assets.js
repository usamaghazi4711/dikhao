// Pictures: shrink them on the device, store them once, and hand out URLs for drawing.
import { getAsset, putAsset } from "./store.js";
import { uid } from "./model.js";

const urls = new Map(); // asset id -> object URL (or data URL)
const loading = new Map(); // asset id -> Promise
const sizes = new Map(); // asset id -> { w, h }
const waiters = new Set();

export const MAX_SIDE = 1920; // long side in pixels after shrinking
const MAX_PIXELS = 2600000;
const KEEP_GIF_BYTES = 1.5 * 1024 * 1024;

export function assetUrl(id) {
  return urls.get(id) || null;
}

export function assetSize(id) {
  return sizes.get(id) || null;
}

// Called whenever a picture finishes loading, so slides can redraw.
export function onAssetLoaded(fn) {
  waiters.add(fn);
  return () => waiters.delete(fn);
}

function toUrl(blob) {
  try {
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

function blobToDataUrl(blob) {
  return new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => bad(r.error);
    r.readAsDataURL(blob);
  });
}

export async function loadAsset(id) {
  if (!id || urls.has(id)) return urls.get(id) || null;
  if (loading.has(id)) return loading.get(id);
  const p = (async () => {
    try {
      const a = await getAsset(id);
      if (!a || !a.blob) return null;
      const u = toUrl(a.blob) || (await blobToDataUrl(a.blob));
      urls.set(id, u);
      sizes.set(id, { w: a.w, h: a.h });
      waiters.forEach((fn) => fn(id));
      return u;
    } catch (e) {
      console.error(e);
      return null;
    } finally {
      loading.delete(id);
    }
  })();
  loading.set(id, p);
  return p;
}

export async function ensureAssets(ids) {
  await Promise.all(Array.from(ids).map(loadAsset));
}

// Read a picture's size (works for photos, PNG, WebP, GIF and SVG).
function measure(blob) {
  return new Promise((ok, bad) => {
    const u = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const r = { w: img.naturalWidth || 800, h: img.naturalHeight || 600, img, url: u };
      ok(r);
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      bad(new Error("not an image"));
    };
    img.src = u;
  });
}

function canvasToBlob(canvas, type, q) {
  return new Promise((ok) => {
    try {
      canvas.toBlob((b) => ok(b), type, q);
    } catch {
      ok(null);
    }
  });
}

function hasAlpha(ctx, w, h) {
  try {
    const sw = Math.min(w, 64),
      sh = Math.min(h, 64);
    const c2 = document.createElement("canvas");
    c2.width = sw;
    c2.height = sh;
    const x2 = c2.getContext("2d");
    x2.drawImage(ctx.canvas, 0, 0, sw, sh);
    const d = x2.getImageData(0, 0, sw, sh).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  } catch {}
  return false;
}

async function shrink(file) {
  const type = (file.type || "").toLowerCase();
  // SVG drawings and small GIFs are kept as they are.
  if (type === "image/svg+xml") {
    const m = await measure(file);
    URL.revokeObjectURL(m.url);
    return { blob: file, mime: type, w: m.w, h: m.h };
  }
  if (type === "image/gif" && file.size <= KEEP_GIF_BYTES) {
    const m = await measure(file);
    URL.revokeObjectURL(m.url);
    return { blob: file, mime: type, w: m.w, h: m.h };
  }
  let src,
    w,
    h,
    revoke = null;
  try {
    src = await createImageBitmap(file, { imageOrientation: "from-image" });
    w = src.width;
    h = src.height;
  } catch {
    const m = await measure(file);
    src = m.img;
    w = m.w;
    h = m.h;
    revoke = m.url;
  }
  let scale = Math.min(1, MAX_SIDE / Math.max(w, h), Math.sqrt(MAX_PIXELS / (w * h)));
  const nw = Math.max(1, Math.round(w * scale)),
    nh = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = nw;
  canvas.height = nh;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, nw, nh);
  if (src.close) src.close();
  if (revoke) URL.revokeObjectURL(revoke);
  const alpha =
    (type === "image/png" || type === "image/webp" || type === "image/gif") && hasAlpha(ctx, nw, nh);
  let blob = await canvasToBlob(canvas, "image/webp", alpha ? 0.9 : 0.82);
  if (!blob || blob.type !== "image/webp")
    blob = await canvasToBlob(canvas, alpha ? "image/png" : "image/jpeg", 0.85);
  // If the picture was already small and shrinking made it bigger, keep the original.
  if (scale === 1 && blob && file.size <= blob.size && /^image\/(jpeg|png|webp)$/.test(type)) blob = file;
  if (!blob) throw new Error("could not read picture");
  return { blob, mime: blob.type || type, w: nw, h: nh };
}

async function hashId(blob) {
  try {
    if (!crypto.subtle) throw 0;
    const buf = await blob.arrayBuffer();
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
    return "a-" + Array.from(d.slice(0, 10), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return uid("a");
  }
}

// Turns a picture file into a stored asset. Returns { id, w, h }.
export async function importPicture(file) {
  if (!file || !/^image\//.test(file.type || "")) throw new Error("not an image");
  const out = await shrink(file);
  const id = await hashId(out.blob);
  const existing = await getAsset(id);
  if (!existing)
    await putAsset({
      id,
      blob: out.blob,
      mime: out.mime,
      w: out.w,
      h: out.h,
      bytes: out.blob.size,
      createdAt: Date.now(),
    });
  if (!urls.has(id)) {
    const u = toUrl(out.blob) || (await blobToDataUrl(out.blob));
    urls.set(id, u);
  }
  sizes.set(id, { w: out.w, h: out.h });
  return { id, w: out.w, h: out.h, bytes: out.blob.size, original: file.size };
}
