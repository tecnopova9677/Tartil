// IndexedDB offline vault for reciter ayah MP3 blobs and storage statistics (from Quranim repo)

const DB_NAME = 'taratil_offline_vault_v1';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        const store = db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
        store.createIndex('reciterId', 'reciterId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function audioKey(reciterId: string, verseKey: string): string {
  return `${reciterId}::${verseKey}`;
}

export async function getCachedAudioBlob(
  reciterId: string,
  verseKey: string
): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const store = tx.objectStore(STORE_AUDIO);
      const req = store.get(audioKey(reciterId, verseKey));
      req.onsuccess = () => resolve(req.result?.blob instanceof Blob ? req.result.blob : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveAudioBlobOffline(
  reciterId: string,
  verseKey: string,
  blob: Blob
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    store.put({
      id: audioKey(reciterId, verseKey),
      reciterId,
      verseKey,
      size: blob.size,
      blob,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Audio save failed'));
  });
}

export async function fetchAndCacheAudioUrl(
  reciterId: string,
  verseKey: string,
  url: string
): Promise<Blob> {
  const existing = await getCachedAudioBlob(reciterId, verseKey);
  if (existing) return existing;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Audio HTTP ${resp.status}`);
  const blob = await resp.blob();
  if (blob.size < 256) throw new Error('Audio file too small');
  await saveAudioBlobOffline(reciterId, verseKey, blob);
  return blob;
}

export async function getOfflineAudioStats(): Promise<{
  totalFiles: number;
  totalBytes: number;
  byReciter: Record<string, { count: number; bytes: number }>;
}> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const store = tx.objectStore(STORE_AUDIO);
      const req = store.openCursor();
      const byReciter: Record<string, { count: number; bytes: number }> = {};
      let totalFiles = 0;
      let totalBytes = 0;
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve({ totalFiles, totalBytes, byReciter });
          return;
        }
        const val = cursor.value as { reciterId: string; size?: number };
        const sz = val.size || 0;
        totalFiles++;
        totalBytes += sz;
        const entry = byReciter[val.reciterId] || { count: 0, bytes: 0 };
        entry.count++;
        entry.bytes += sz;
        byReciter[val.reciterId] = entry;
        cursor.continue();
      };
      req.onerror = () => resolve({ totalFiles: 0, totalBytes: 0, byReciter: {} });
    });
  } catch {
    return { totalFiles: 0, totalBytes: 0, byReciter: {} };
  }
}

export async function deleteReciterAudioOffline(reciterId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const idx = store.index('reciterId');
    const req = idx.openCursor(IDBKeyRange.only(reciterId));
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Delete failed'));
  });
}

export async function downloadVerseBatchOffline(params: {
  reciterId: string;
  items: { verseKey: string; url: string }[];
  onProgress?: (done: number, total: number, failed: number) => void;
  signal?: AbortSignal;
}): Promise<{ done: number; failed: number }> {
  const { reciterId, items, onProgress, signal } = params;
  let done = 0;
  let failed = 0;
  const total = items.length;
  for (const item of items) {
    if (signal?.aborted) break;
    try {
      await fetchAndCacheAudioUrl(reciterId, item.verseKey, item.url);
    } catch {
      failed++;
    }
    done++;
    onProgress?.(done, total, failed);
  }
  return { done, failed };
}

export async function clearOfflineVault(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    tx.objectStore(STORE_AUDIO).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Clear failed'));
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
