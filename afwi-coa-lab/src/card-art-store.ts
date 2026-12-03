import { officialCards } from './official-data';

const databaseName = 'afwi-custom-card-art';
const storeName = 'images';
const formats: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export function matchArtworkFile(name: string) {
  const match = /^#?(\d{1,3})\.(png|jpe?g|webp)$/i.exec(name);
  if (!match) return null;
  const id = Number(match[1]);
  if (!officialCards.some(card => card.id === id)) return null;
  return { id, type: formats[match[2].toLowerCase()] };
}

async function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export type Artwork = { id: number; image: Blob };

async function transact<T>(
  mode: IDBTransactionMode,
  perform: (store: IDBObjectStore) => (() => T),
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      transaction.onabort = () => reject(transaction.error ?? new Error('Artwork storage was interrupted.'));
      try {
        const result = perform(transaction.objectStore(storeName));
        transaction.oncomplete = () => resolve(result());
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  } finally {
    database.close();
  }
}

export function loadArtwork() {
  return transact('readonly', store => {
    const request = store.getAll();
    return () => request.result as Artwork[];
  });
}

export function saveArtwork(images: Artwork[]) {
  return transact('readwrite', store => {
    for (const image of images) store.put(image);
    return () => undefined;
  });
}

export function removeArtwork(id: number) {
  return transact('readwrite', store => {
    store.delete(id);
    return () => undefined;
  });
}
