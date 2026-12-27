import type { PracticeSession, TaiChiMovement } from '../types';

const DB_NAME = 'taichi-flow-offline';
const DB_VERSION = 1;
const STORE_MOVEMENTS = 'downloaded_movements';
const STORE_PENDING_SESSIONS = 'pending_sessions';

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MOVEMENTS)) {
        db.createObjectStore(STORE_MOVEMENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PENDING_SESSIONS)) {
        db.createObjectStore(STORE_PENDING_SESSIONS, { keyPath: 'localId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMovementsOffline(movements: TaiChiMovement[]): Promise<number> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MOVEMENTS, 'readwrite');
    const store = tx.objectStore(STORE_MOVEMENTS);
    for (const m of movements) {
      store.put({ ...m, downloadedAt: new Date().toISOString() });
    }
    tx.oncomplete = () => resolve(movements.length);
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeOfflineMovement(id: string): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MOVEMENTS, 'readwrite');
    tx.objectStore(STORE_MOVEMENTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineMovements(): Promise<TaiChiMovement[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MOVEMENTS, 'readonly');
      const req = tx.objectStore(STORE_MOVEMENTS).getAll();
      req.onsuccess = () => resolve((req.result as TaiChiMovement[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export interface PendingOfflineSession extends PracticeSession {
  localId: string;
}

export async function queueOfflineSession(session: PracticeSession): Promise<PendingOfflineSession> {
  const db = await openOfflineDb();
  const item: PendingOfflineSession = {
    ...session,
    syncedFromOffline: true,
    localId: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING_SESSIONS, 'readwrite');
    tx.objectStore(STORE_PENDING_SESSIONS).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return item;
}

export async function getPendingOfflineSessions(): Promise<PendingOfflineSession[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PENDING_SESSIONS, 'readonly');
      const req = tx.objectStore(STORE_PENDING_SESSIONS).getAll();
      req.onsuccess = () => resolve((req.result as PendingOfflineSession[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deletePendingOfflineSession(localId: string): Promise<void> {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING_SESSIONS, 'readwrite');
    tx.objectStore(STORE_PENDING_SESSIONS).delete(localId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
