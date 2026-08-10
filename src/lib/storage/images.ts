import { MAX_CUSTOM_IMAGES } from "@/lib/security/image";

/**
 * Almacén de fondos propios en IndexedDB.
 *
 * Los blobs no caben en `localStorage` —que además solo guarda texto—, así que
 * las imágenes viven en IndexedDB, donde se almacenan en binario sin el 33% de
 * sobrecoste que añadiría convertirlas a base64.
 *
 * Se escribe a mano sobre la API nativa en lugar de traer una dependencia: son
 * unas pocas operaciones y cada paquete de terceros es superficie de ataque en
 * la cadena de suministro.
 */

const DB_NAME = "pomodoryzz";
const DB_VERSION = 1;
const STORE = "backgrounds";

export interface StoredImage {
  id: string;
  blob: Blob;
  width: number;
  height: number;
  createdAt: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error("No se pudo abrir IndexedDB"));
    };
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = operation(transaction.objectStore(STORE));

        request.onsuccess = () => {
          resolve(request.result);
        };
        request.onerror = () => {
          reject(request.error ?? new Error("Fallo en IndexedDB"));
        };
        transaction.oncomplete = () => {
          db.close();
        };
      }),
  );
}

export async function listImages(): Promise<StoredImage[]> {
  try {
    const all = await runTransaction<StoredImage[]>("readonly", (store) =>
      store.getAll(),
    );
    return all
      .filter((item): item is StoredImage => item.blob instanceof Blob)
      .sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    // En modo privado de Safari IndexedDB puede estar bloqueada: la app sigue
    // funcionando con las escenas incluidas.
    return [];
  }
}

export async function saveImage(image: StoredImage): Promise<boolean> {
  try {
    const existing = await listImages();
    if (existing.length >= MAX_CUSTOM_IMAGES) return false;

    await runTransaction("readwrite", (store) => store.put(image));
    return true;
  } catch {
    return false;
  }
}

export async function deleteImage(id: string): Promise<void> {
  try {
    await runTransaction("readwrite", (store) => store.delete(id));
  } catch {
    /* nada que hacer */
  }
}

export async function clearImages(): Promise<void> {
  try {
    await runTransaction("readwrite", (store) => store.clear());
  } catch {
    /* nada que hacer */
  }
}
