var DB_NAME = "dikhao";
var dbPromise = null,
  memDecks = new Map(),
  memMeta = new Map(),
  storageBlocked = false;
function openDb() {
  return (
    dbPromise ||
    ((dbPromise = new Promise((e) => {
      let t;
      try {
        if (!window.indexedDB) throw new Error("no indexedDB");
        t = indexedDB.open(DB_NAME, 2);
      } catch {
        ((storageBlocked = true), e(null));
        return;
      }
      ((t.onupgradeneeded = () => {
        let n = t.result;
        (n.objectStoreNames.contains("decks") ||
          n
            .createObjectStore("decks", {
              keyPath: "id",
            })
            .createIndex("updatedAt", "updatedAt"),
          n.objectStoreNames.contains("meta") || n.createObjectStore("meta"),
          // Stage (b): pictures live in their own store, so undo history and decks stay small.
          n.objectStoreNames.contains("assets") || n.createObjectStore("assets", { keyPath: "id" }));
      }),
        (t.onsuccess = () => e(t.result)),
        (t.onerror = () => {
          ((storageBlocked = true), e(null));
        }),
        (t.onblocked = () => {
          ((storageBlocked = true), e(null));
        }));
    })),
    dbPromise)
  );
}
function tx(e, t, n, a) {
  return new Promise((i, o) => {
    let s = e.transaction(t, n),
      c = s.objectStore(t),
      d,
      u = a(c);
    (u &&
      (u.onsuccess = () => {
        d = u.result;
      }),
      (s.oncomplete = () => i(d)),
      (s.onerror = () => o(s.error)),
      (s.onabort = () => o(s.error)));
  });
}
function storageMode() {
  return storageBlocked ? "memory" : "device";
}
async function saveDeck(e) {
  let t = JSON.parse(JSON.stringify(e)),
    n = await openDb();
  if (!n) {
    memDecks.set(t.id, t);
    return;
  }
  await tx(n, "decks", "readwrite", (a) => a.put(t));
}
async function loadDeck(e) {
  let t = await openDb();
  return t
    ? (await tx(t, "decks", "readonly", (n) => n.get(e))) || null
    : memDecks.get(e)
      ? JSON.parse(JSON.stringify(memDecks.get(e)))
      : null;
}
async function listDecks() {
  let e = await openDb();
  return (
    (e ? await tx(e, "decks", "readonly", (n) => n.getAll()) : Array.from(memDecks.values())) || []
  ).sort((n, a) => a.updatedAt - n.updatedAt);
}
async function removeDeck(e) {
  let t = await openDb();
  if (!t) {
    memDecks.delete(e);
    return;
  }
  await tx(t, "decks", "readwrite", (n) => n.delete(e));
}
async function purgeOldDeleted() {
  let e = Date.now() - 2592e6;
  for (let t of await listDecks()) t.deleted && t.deleted < e && (await removeDeck(t.id));
}

// ---- pictures (assets) ----
// An asset is { id, blob, mime, w, h, bytes, createdAt }.
var memAssets = new Map();
async function putAsset(a) {
  let db = await openDb();
  if (!db) {
    memAssets.set(a.id, a);
    return;
  }
  await tx(db, "assets", "readwrite", (st) => st.put(a));
}
async function getAsset(id) {
  let db = await openDb();
  if (!db) return memAssets.get(id) || null;
  return (await tx(db, "assets", "readonly", (st) => st.get(id))) || null;
}
async function assetIds() {
  let db = await openDb();
  if (!db) return Array.from(memAssets.keys());
  return (await tx(db, "assets", "readonly", (st) => st.getAllKeys())) || [];
}
async function deleteAsset(id) {
  let db = await openDb();
  if (!db) {
    memAssets.delete(id);
    return;
  }
  await tx(db, "assets", "readwrite", (st) => st.delete(id));
}
// Removes pictures no deck uses any more (decks in the recycle bin still count).
async function purgeUnusedAssets(usedIds) {
  for (const id of await assetIds()) if (!usedIds.has(id)) await deleteAsset(id);
}
async function setMeta(e, t) {
  let n = await openDb();
  if (!n) {
    memMeta.set(e, t);
    return;
  }
  await tx(n, "meta", "readwrite", (a) => a.put(t, e));
}

export {
  assetIds,
  deleteAsset,
  getAsset,
  listDecks,
  loadDeck,
  purgeOldDeleted,
  purgeUnusedAssets,
  putAsset,
  removeDeck,
  saveDeck,
  setMeta,
  storageMode,
};
