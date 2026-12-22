import { empty, type State } from './model';

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('shideng-inn', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspace');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readState(): Promise<State> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('workspace').objectStore('workspace').get('state');
    request.onsuccess = () => { db.close(); resolve(request.result ?? empty); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

export async function changeState(change: (state: State) => State): Promise<State> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('workspace', 'readwrite');
    const store = transaction.objectStore('workspace');
    const request = store.get('state');
    let next: State;
    request.onsuccess = () => {
      next = change(request.result ?? empty);
      store.put(next, 'state');
    };
    transaction.oncomplete = () => { db.close(); resolve(next); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}
