// Sync service replacing Firebase with robust server-backed state synchronization
export function subscribeCollection<T>(
  collectionName: string,
  onUpdate: (items: T[]) => void,
  onError?: (err: Error) => void
) {
  let eventSource: EventSource | null = null;
  try {
    eventSource = new EventSource('/api/events');
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data && data[collectionName]) {
          onUpdate(data[collectionName]);
        }
      } catch (err) {
        if (onError) onError(err as Error);
      }
    };

    eventSource.onerror = (err) => {
      if (onError) onError(new Error('SSE connection error'));
    };
  } catch (err) {
    if (onError) onError(err as Error);
  }

  // Initial fetch
  fetch('/api/sync')
    .then((res) => res.json())
    .then((data) => {
      if (data && data[collectionName]) {
        onUpdate(data[collectionName]);
      }
    })
    .catch((err) => {
      if (onError) onError(err);
    });

  return () => {
    if (eventSource) {
      eventSource.close();
    }
  };
}

export function subscribeDocument<T>(
  collectionName: string,
  docId: string,
  onUpdate: (data: T | null) => void,
  onError?: (err: Error) => void
) {
  return subscribeCollection(
    collectionName,
    (items: any[]) => {
      const item = items.find((i) => i.id === docId) || null;
      onUpdate(item);
    },
    onError
  );
}

export async function saveDocument<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  data: T
): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? [...state[collectionName]] : [];
    const index = collectionData.findIndex((item: any) => item.id === docId);
    const newItem = { id: docId, ...data };
    if (index >= 0) {
      collectionData[index] = newItem;
    } else {
      collectionData.push(newItem);
    }
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: collectionData }),
    });
  } catch (err) {
    console.warn(`Error saving document in ${collectionName}:`, err);
  }
}

export async function deleteDocument(collectionName: string, docId: string): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? state[collectionName] : [];
    const filtered = collectionData.filter((item: any) => item.id !== docId);
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: filtered }),
    });
  } catch (err) {
    console.warn(`Error deleting document in ${collectionName}:`, err);
  }
}

export async function batchSaveDocuments<T extends { id: string }>(
  collectionName: string,
  items: T[]
): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? [...state[collectionName]] : [];
    
    items.forEach((newItem) => {
      const index = collectionData.findIndex((item: any) => item.id === newItem.id);
      if (index >= 0) {
        collectionData[index] = newItem;
      } else {
        collectionData.push(newItem);
      }
    });

    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: collectionData }),
    });
  } catch (err) {
    console.warn(`Batch save error for ${collectionName}:`, err);
  }
}

export async function batchDeleteDocuments(collectionName: string, docIds: string[]): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? state[collectionName] : [];
    const filtered = collectionData.filter((item: any) => !docIds.includes(item.id));
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: filtered }),
    });
  } catch (err) {
    console.warn(`Batch delete error for ${collectionName}:`, err);
  }
}

export async function clearCollection(collectionName: string): Promise<void> {
  await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [collectionName]: [] }),
  });
}

export async function wipeAllFirestoreCollections(): Promise<void> {
  await fetch('/api/reset-all', { method: 'POST' });
}
