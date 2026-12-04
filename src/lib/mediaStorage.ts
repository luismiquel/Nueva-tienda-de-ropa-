import type { MediaAsset, MediaKind } from '../types/store';

const DB_NAME = 'vera_atelier_media_db';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no está disponible en este navegador.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const dbInstance = request.result;
      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Error abriendo IndexedDB.'));
  });
}

export async function saveMediaBlob(blobKey: string, blob: Blob): Promise<string> {
  const dbInstance = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, blobKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Error guardando archivo multimedia.'));
  });

  const existingUrl = objectUrlCache.get(blobKey);
  if (existingUrl) {
    URL.revokeObjectURL(existingUrl);
  }
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(blobKey, url);
  return url;
}

export async function getMediaBlobUrl(blobKey: string): Promise<string | null> {
  const cached = objectUrlCache.get(blobKey);
  if (cached) return cached;

  try {
    const dbInstance = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = dbInstance.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(blobKey);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(blobKey, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(blobKey: string): Promise<void> {
  const cached = objectUrlCache.get(blobKey);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(blobKey);
  }
  try {
    const dbInstance = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore deletion failure
  }
}

export function detectMediaKindFromFile(file: File): MediaKind | null {
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('image/')) return 'image';
  const ext = file.name.toLowerCase();
  if (ext.endsWith('.mp4') || ext.endsWith('.webm') || ext.endsWith('.mov')) return 'video';
  if (
    ext.endsWith('.jpg') ||
    ext.endsWith('.jpeg') ||
    ext.endsWith('.png') ||
    ext.endsWith('.webp') ||
    ext.endsWith('.avif')
  ) {
    return 'image';
  }
  return null;
}

export function detectMediaKindFromUrl(url: string): MediaKind {
  const clean = url.split('?')[0].toLowerCase();
  if (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v')
  ) {
    return 'video';
  }
  return 'image';
}

export async function storeUploadedFile(file: File, altFallback: string): Promise<MediaAsset> {
  const kind = detectMediaKindFromFile(file);
  if (!kind) {
    throw new Error(
      'Formato no compatible. Sube una imagen (JPG, PNG, WebP) o un video (MP4, WebM, MOV).'
    );
  }
  const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const blobKey = `blob_${id}`;
  const localUrl = await saveMediaBlob(blobKey, file);
  const cleanAlt = (altFallback || file.name.replace(/\.[^.]+$/, '')).slice(0, 240);

  return {
    id,
    type: kind,
    url: localUrl,
    blobKey,
    alt: cleanAlt,
    createdAt: new Date().toISOString(),
  };
}

export async function storeGeneratedVideoBlob(
  blob: Blob,
  alt: string,
  posterUrl?: string
): Promise<MediaAsset> {
  const id = `video_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const blobKey = `blob_${id}`;
  const url = await saveMediaBlob(blobKey, blob);
  return {
    id,
    type: 'video',
    url,
    blobKey,
    posterUrl,
    alt,
    createdAt: new Date().toISOString(),
  };
}

export async function hydrateMediaAsset(asset: MediaAsset): Promise<MediaAsset> {
  if (!asset.blobKey) return asset;
  const resolved = await getMediaBlobUrl(asset.blobKey);
  if (!resolved) return asset;
  return { ...asset, url: resolved };
}
