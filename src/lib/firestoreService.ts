import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc as fsDeleteDoc,
  onSnapshot,
  writeBatch,
  Unsubscribe,
  DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Real-time listener for a Firestore collection with error recovery
 */
export function subscribeCollection<T extends DocumentData>(
  collectionName: string,
  onUpdate: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  try {
    const colRef = collection(db, collectionName);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items: T[] = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...(docSnap.data() as object) } as unknown as T);
        });
        onUpdate(items);
      },
      (error) => {
        // Silently handle quota exceeded or permission errors to prevent console spam
        if (error.code !== 'resource-exhausted') {
          console.warn(`[Firestore] Sync error on collection "${collectionName}":`, error.message);
        }
        if (onError) onError(error);
      }
    );
  } catch (error) {
    console.warn(`[Firestore] Failed to initiate listener on "${collectionName}":`, error);
    return () => {};
  }
}

/**
 * Real-time listener for a single document
 */
export function subscribeDocument<T extends DocumentData>(
  collectionName: string,
  docId: string,
  onUpdate: (data: T | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  try {
    const docRef = doc(db, collectionName, docId);
    return onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onUpdate({ id: snapshot.id, ...(snapshot.data() as object) } as unknown as T);
        } else {
          onUpdate(null);
        }
      },
      (error) => {
        if (error.code !== 'resource-exhausted') {
          console.warn(`[Firestore] Sync error on document "${collectionName}/${docId}":`, error.message);
        }
        if (onError) onError(error);
      }
    );
  } catch (error) {
    console.warn(`[Firestore] Failed to initiate doc listener on "${collectionName}/${docId}":`, error);
    return () => {};
  }
}

/**
 * Recursively cleans an object to remove undefined values, which Firestore setDoc rejects.
 * Also filters out undefined elements from arrays and ensures safe Firestore types.
 */
export function cleanFirestoreData<T>(val: T): T {
  if (val === null || val === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(val)) {
    return val
      .filter((item) => item !== undefined)
      .map((item) => cleanFirestoreData(item)) as unknown as T;
  }
  if (typeof val === 'object' && !(val instanceof Date)) {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = cleanFirestoreData(v);
      }
    }
    return cleaned as unknown as T;
  }
  return val;
}

/**
 * Save or update a document in Firestore
 */
export async function saveDocument<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  data: T
): Promise<void> {
  if (!docId || typeof docId !== 'string' || !docId.trim()) return;
  try {
    const cleaned = cleanFirestoreData(data);
    const docRef = doc(db, collectionName, docId.trim());
    await setDoc(docRef, cleaned, { merge: true });
  } catch (err) {
    console.warn(`[Firestore] Error saving "${collectionName}/${docId}":`, err);
  }
}

/**
 * Delete a document from Firestore
 */
export async function deleteDocument(collectionName: string, docId: string): Promise<void> {
  if (!docId || typeof docId !== 'string' || !docId.trim()) return;
  try {
    const docRef = doc(db, collectionName, docId.trim());
    await fsDeleteDoc(docRef);
  } catch (err) {
    console.warn(`[Firestore] Error deleting "${collectionName}/${docId}":`, err);
  }
}

/**
 * Batch save multiple documents (e.g. seeding starter items or table layouts)
 */
export async function batchSaveDocuments<T extends { id: string }>(
  collectionName: string,
  items: T[]
): Promise<void> {
  if (!items || items.length === 0) return;
  try {
    const batch = writeBatch(db);
    items.forEach((item) => {
      if (item.id && typeof item.id === 'string' && item.id.trim()) {
        const docRef = doc(db, collectionName, item.id.trim());
        const cleaned = cleanFirestoreData(item);
        batch.set(docRef, cleaned, { merge: true });
      }
    });
    await batch.commit();
  } catch (err) {
    console.warn(`[Firestore] Batch save failed for "${collectionName}":`, err);
  }
}

/**
 * Batch delete multiple documents (e.g. when resetting demo data)
 */
export async function batchDeleteDocuments(collectionName: string, docIds: string[]): Promise<void> {
  if (!docIds || docIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    docIds.forEach((id) => {
      const docRef = doc(db, collectionName, id);
      batch.delete(docRef);
    });
    await batch.commit();
  } catch (err) {
    console.warn(`[Firestore] Batch delete failed for "${collectionName}":`, err);
  }
}

/**
 * Permanently delete all documents from a Firestore collection
 */
export async function clearCollection(collectionName: string): Promise<void> {
  try {
    const colRef = collection(db, collectionName);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) return;
    const batch = writeBatch(db);
    snapshot.forEach((d) => {
      batch.delete(d.ref);
    });
    await batch.commit();
  } catch (err) {
    console.warn(`[Firestore] Error clearing collection "${collectionName}":`, err);
  }
}

/**
 * Wipe all data collections permanently from Firestore
 */
export async function wipeAllFirestoreCollections(): Promise<void> {
  const collectionsToWipe = [
    'orders',
    'bills',
    'payments',
    'menu',
    'stock',
    'expenses',
    'cancellations',
    'consumptions',
    'activities',
    'restockRecords',
  ];
  for (const col of collectionsToWipe) {
    await clearCollection(col);
  }
}
