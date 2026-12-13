const DB_NAME = "toppers_navidenos_db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_LIBRARY = "library";
const STORE_META = "meta";

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_LIBRARY)) {
        db.createObjectStore(STORE_LIBRARY, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function runTx(storeName, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const result = fn(store);
        let reqResult;
        if (result && typeof result.onsuccess !== "undefined") {
          result.onsuccess = () => {
            reqResult = result.result;
          };
        }
        tx.oncomplete = () => resolve(reqResult);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

export async function saveProject(project) {
  return runTx(STORE_PROJECTS, "readwrite", (store) => store.put(project));
}

export async function getProject(id) {
  if (!id) return null;
  return runTx(STORE_PROJECTS, "readonly", (store) => store.get(id));
}

export async function listProjects() {
  const all = await runTx(STORE_PROJECTS, "readonly", (store) => store.getAll());
  return (all || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function deleteProject(id) {
  return runTx(STORE_PROJECTS, "readwrite", (store) => store.delete(id));
}

export async function getActiveProjectId() {
  const rec = await runTx(STORE_META, "readonly", (store) =>
    store.get("activeProjectId")
  );
  return rec?.value || null;
}

export async function setActiveProjectId(id) {
  return runTx(STORE_META, "readwrite", (store) =>
    store.put({ key: "activeProjectId", value: id })
  );
}

export async function saveToLibrary(entry) {
  return runTx(STORE_LIBRARY, "readwrite", (store) => store.put(entry));
}

export async function listLibrary() {
  const all = await runTx(STORE_LIBRARY, "readonly", (store) => store.getAll());
  return (all || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function deleteFromLibrary(id) {
  return runTx(STORE_LIBRARY, "readwrite", (store) => store.delete(id));
}
