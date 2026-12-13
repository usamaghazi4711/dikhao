// Shared canvas state for the editor modules (filled in by editor.js).
export const ctx = {
  stage: null, // grey area around the slide
  scaler: null, // scaled wrapper
  slide: null, // the slide element being edited
  sel: null, // selection layer (frames, handles, guides)
  zoom: 1, // screen pixels per slide pixel
};

export function itemNode(id) {
  return ctx.slide ? ctx.slide.querySelector(`.item[data-id="${id}"]`) : null;
}

export function toSlide(px) {
  return px / ctx.zoom;
}

export function clientToSlide(x, y) {
  const r = ctx.slide.getBoundingClientRect();
  return { x: (x - r.left) / ctx.zoom, y: (y - r.top) / ctx.zoom };
}

// Height on screen, which can be taller than item.h for text and tables that grew.
export function realHeight(it) {
  if (it.type === "text" || it.type === "table") {
    const n = itemNode(it.id);
    if (n) return Math.max(it.h, n.offsetHeight);
  }
  return it.h;
}
