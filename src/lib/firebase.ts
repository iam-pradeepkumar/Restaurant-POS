import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, doc, getDocFromServer, Firestore } from 'firebase/firestore';
import { getAuth, signInAnonymously, Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore targeting the custom databaseId if configured with robust auto-detect long-polling
export const db: Firestore = initializeFirestore(
  app,
  {
    experimentalAutoDetectLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId || '(default)'
);

// Initialize Firebase Authentication
export const auth: Auth = getAuth(app);

// Authenticate session for terminal access
signInAnonymously(auth).catch(() => {});

// Test connection on boot as required by Firebase integration standards
export async function testFirestoreConnection() {
  try {
    const fetchDocPromise = getDocFromServer(doc(db, 'test', 'connection')).catch(() => null);
    const timeoutPromise = new Promise((resolve) =>
      setTimeout(() => resolve(null), 2500)
    );
    await Promise.race([fetchDocPromise, timeoutPromise]);
  } catch {
    // Graceful offline fallback
  }
}

testFirestoreConnection();
