/**
 * Cópia de segurança dos dados no IndexedDB (além do localStorage).
 * Se o localStorage for perdido/corrompido, o app recupera daqui ao abrir.
 * Tudo fica no próprio aparelho; nada é enviado à internet.
 */
const DB_NAME = 'gestor-de-pontos';
const STORE = 'kv';

let dbPromise = null;

function openDb() {
  if (!('indexedDB' in globalThis)) return Promise.reject(new Error('IndexedDB indisponível'));
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB bloqueado'));
  }).catch((error) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

function run(mode, action) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export function backupGet(key) {
  return run('readonly', (store) => store.get(key));
}

export function backupPut(key, value) {
  return run('readwrite', (store) => store.put(value, key));
}
