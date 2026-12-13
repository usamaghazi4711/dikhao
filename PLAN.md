# Dikhao plan and data model

## Data model

A deck is saved on the device in IndexedDB (database `dikhao`, store `decks`). Later (stage f) the same JSON goes to the Likho server in the `html` field with style `deck`.

```
Deck {
  id, kind: "deck", schema: 1, title, size: "16:9" | "4:3",
  themeId, theme, sections: [{ id, title, collapsed }],
  slides: [Slide], createdAt, updatedAt, deleted
}
Slide { id, layout, sectionId, hidden, background, transition, notes, items: [Item] }
```

Slides are 1600 x 900 (16:9) or 1200 x 900 (4:3) slide pixels. Text sizes are in points (1 pt = 1.667 px).

Every item has: `id, type, x, y, w, h, rot, locked, groupId, build`. Items added by the user also have `user: true`, so changing a slide layout keeps them.

| type | extra fields |
|---|---|
| text | role, html, placeholder, style { font, size, color, align, valign, spacing, bold }, fill, stroke, strokeWidth |
| shape | shape (see `render/shapes.js`, 36 outlines), fill, stroke, strokeWidth, dash, shadow, opacity, flipH, flipV, html, style |
| image | asset, natW, natH, crop { fit: cover/contain, x, y, zoom }, radius, stroke, strokeWidth, shadow, opacity, flipH, flipV, alt |
| icon | name (Tabler icon), color, strokeWidth, opacity, flipH, flipV |
| line | kind (straight/elbow/curve), stroke, strokeWidth, dash, head, tail (none/arrow/open/dot/diamond), flipH, flipV. The line runs corner to corner of its box; flipH and flipV say which corners, like PowerPoint connectors. |
| table | cols [fractions, right to left], rows [{ h, cells [{ html, fill, align, valign }] }], header, banded, look (theme/gold/dark/plain/lines), border, style |
| placeholder | kind: "picture" (the "Picture goes here" box in layouts) |

Colours are theme names (`title`, `accent`, `text`, `muted`, `bg`) or `#hex`. Theme names follow the deck theme, so stage (c) theme changes recolour everything.

### Pictures

Pictures are shrunk on the device (long side 1920 px at most, about 2.6 megapixels, WebP when the browser can) and kept once in the `assets` store as `{ id, blob, mime, w, h, bytes }`. The id comes from a hash of the picture, so the same picture is stored once. Decks only hold the asset id. This keeps undo history and decks small. Pictures no deck uses are removed when the app starts.

For sync (stage f), the deck and its pictures will need to travel together. Plan: send pictures inside the deck JSON as data, or add a small assets endpoint on the Likho server. To decide at stage (f).

## Stages left

(c) 12 themes, theme editor (logo, colours, fonts), backgrounds, 50+ templates in 9 groups. Template text gives structure; real facts, dates and numbers are left as [ADD DETAIL] for the user.

(d) Present mode, presenter view with notes, timer and next slide, transitions, build animations, laser and pen, auto play loop. The phone remote needs a tiny relay on the server, because a phone and a laptop cannot talk directly. Plan to be shown before building.

(e) PDF with real Nastaliq, PowerPoint (.pptx) right to left, PNG per slide, video, .pptx import, read only link, WhatsApp share. PowerPoint may swap Nastaliq on PCs without the font: options to be tested and shown first.

(f) Likho account login, device first saving with sync, version history, Synced / Syncing / Offline status. The Likho server needs a `kind` column so decks stay out of Likho's document list. The change will be shown before it is made. Needs: where the Likho server code lives.

(g) Installable offline app (PWA), single HTML file with fonts, and dikhao.qawexsolutions.com: one nginx:alpine container in /docker/dikhao behind Traefik, Cloudflare A record `dikhao` (DNS only), code pulled from the public GitHub repo. Exact server and DNS steps shown before any change.
