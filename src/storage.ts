import { empty, type State } from './model';

export interface InnDirectoryHandle extends FileSystemDirectoryHandle {
  queryPermission(options?: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(options?: { mode: 'readwrite' }): Promise<PermissionState>;
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('shideng-inn', 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('workspace')) request.result.createObjectStore('workspace');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readDirectory(): Promise<InnDirectoryHandle | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('workspace').objectStore('workspace').get('directory');
    request.onsuccess = () => { db.close(); resolve(request.result ?? null); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

export async function saveDirectory(handle: InnDirectoryHandle | null): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('workspace', 'readwrite');
    const store = transaction.objectStore('workspace');
    if (handle) store.put(handle, 'directory'); else store.delete('directory');
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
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
