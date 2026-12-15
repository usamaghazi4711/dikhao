import "./core/themes.js";
import * as actions from "./core/state.js";
import { listDecks, loadDeck, purgeOldDeleted, purgeUnusedAssets } from "./core/store.js";
import { deckAssets } from "./core/items.js";
import { ensureAssets } from "./core/assets.js";
import { closeMenu, toast } from "./ui/dom.js";
import { app, closeDeck, flushSave, openDeck } from "./core/state.js";
import { renderHome } from "./home/home.js";
import { installTyping } from "./urdu/typing.js";
import { leaveEditor, onEditorKeydown, renderEditor, stopEditing } from "./editor/editor.js";
import { endShow, showActive, startShow } from "./present/show.js";
import { renderRemotePage } from "./present/remote.js";

var appRoot = document.getElementById("app");
function upgradeDeck(e) {
  return (
    e.schema || (e.schema = 1),
    e.sections || (e.sections = []),
    e.slides.forEach((t) => {
      (Array.isArray(t.items) || (t.items = []), t.notes == null && (t.notes = ""));
    }),
    e
  );
}
function go(e) {
  try {
    location.hash !== e && history.replaceState(null, "", e || location.pathname + location.search);
  } catch {}
  handleRoute(e);
}
window.addEventListener("dikhao:navigate", (e) => go(e.detail));
async function handleRoute(e) {
  closeMenu();
  const hash = typeof e == "string" ? e : location.hash;
  // Phone remote page.
  const rm = hash.match(/^#remote\/([a-z0-9]{12})$/);
  if (rm) {
    app.view = "remote";
    renderRemotePage(appRoot, rm[1]);
    return;
  }
  // Audience window for a second screen: it follows the presenter.
  const sh = hash.match(/^#show\/(d[-_][a-z0-9]+)$/i);
  if (sh) {
    const d = await loadDeck(sh[1]);
    if (!d) {
      appRoot.innerHTML = "";
      appRoot.appendChild(document.createTextNode("یہ پیشکش اس براؤزر میں نہیں ملی · Deck not found in this browser"));
      return;
    }
    await ensureAssets(deckAssets(d));
    app.view = "audience";
    appRoot.innerHTML = "";
    startShow(upgradeDeck(d), { audience: true, onExit: () => window.close() });
    return;
  }
  if (showActive()) endShow();
  let n = hash.match(/^#(d[-_][a-z0-9]+)$/i);
  if (n) {
    if (app.deck && app.deck.id === n[1] && app.view === "editor") return;
    let a = await loadDeck(n[1]);
    if (!a || a.deleted) {
      (toast("یہ پیشکش نہیں ملی", "That deck was not found", "warn"), go(""));
      return;
    }
    // Load the deck's pictures first so slides draw complete.
    await ensureAssets(deckAssets(a));
    (app.view === "editor" && (stopEditing(), leaveEditor()),
      openDeck(upgradeDeck(a)),
      renderEditor(appRoot));
    return;
  }
  (app.view === "editor" && (stopEditing(), leaveEditor(), closeDeck()),
    (app.view = "home"),
    await renderHome(appRoot));
}
// Pictures that no deck uses any more are removed from the device.
async function cleanAssets() {
  const used = new Set();
  for (const d of await listDecks()) deckAssets(d).forEach((id) => used.add(id));
  await purgeUnusedAssets(used);
}
async function start() {
  (installTyping(),
    document.addEventListener("keydown", onEditorKeydown),
    window.addEventListener("hashchange", () => handleRoute()),
    document.addEventListener("visibilitychange", () => {
      document.visibilityState === "hidden" && (app.editing && stopEditing(), flushSave());
    }),
    window.addEventListener("beforeunload", () => flushSave()),
    window.addEventListener("error", (e) => console.error(e.error || e.message)),
    purgeOldDeleted()
      .then(cleanAssets)
      .catch(() => {}),
    document.fonts &&
      document.fonts.ready &&
      (await Promise.race([
        document.fonts.load("24px 'Noto Nastaliq Urdu'", "اردو"),
        new Promise((e) => setTimeout(e, 1500)),
      ]).catch(() => {})),
    await handleRoute());
}
window.dikhao = {
  version: "stage-d",
  app: app,
  actions,
};
start();
