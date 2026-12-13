# دکھاؤ · Dikhao

Urdu first presentation app by Qawex Solutions. The PowerPoint for Urdu, and the sister app of [Likho](https://likho.qawexsolutions.com).

Every slide is right to left. Nastaliq never clips. The whole app is one HTML file that works offline, with no tracking and no outside scripts.

## Stages

| Stage | What | Status |
|---|---|---|
| (a) | Editor, slides, Urdu text, Roman Urdu typing, phonetic keyboard, notes, autosave | Done |
| (b) | Pictures, shapes, arrows, tables, icons. Move, resize, rotate, snap guides, nudge, group, lock, layer order | Done |
| (c) | Themes, theme editor, backgrounds, 50+ templates | Next |
| (d) | Present mode, presenter view, transitions, animations, phone remote | |
| (e) | PDF, PowerPoint, PNG and video export, .pptx import, share links | |
| (f) | Likho account login, cloud sync, version history | |
| (g) | Installable offline app, single file download, live on the Qawex server | |

## Build and test

```
npm install
npm run build          # makes dist/dikhao.html (fonts and code inside)
pip install playwright pillow && python3 -m playwright install chromium
python3 tests/test_b.py   # 188 checks at 1366x768, 1024x768, 768x1024 and 390x844
```

Open `dist/dikhao.html` in Chrome by double clicking it. No server needed.

## Where things are

```
src/index.template.html   page shell
src/styles.css            all styles
src/js/main.js            start up and routing
src/js/core/              data model, objects (items.js), pictures (assets.js), storage, undo, app state
src/js/render/            drawing slides and shapes
src/js/editor/            editor screen, ribbon, Format tab, selection and transforms, insert, arrange, tables
src/js/urdu/              Roman Urdu, phonetic keyboard, Urdu and Hijri dates
src/js/data/icon-set.js   insertable icons (made by scripts/make-icons.mjs)
fonts/                    the six fonts, embedded at build time
tests/                    browser tests and test pictures
```

See `PLAN.md` for the data model and the plan for the stages left.

## Note on the stage (a) code

The stage (a) source was rebuilt from the published app in December 2026. Every function and shared value has a readable name. Some short local names (like `e`, `t`, `n`) are still inside older functions. New code from stage (b) on is written in full.
