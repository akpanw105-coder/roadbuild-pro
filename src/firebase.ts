import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser, signInAnonymously, setPersistence, browserSessionPersistence } from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  getDocFromServer, 
  FirestoreError, 
  getDocs, 
  deleteDoc, 
  writeBatch,
  initializeFirestore,
  enableNetwork,
  terminate
} from 'firebase/firestore';
import firebaseAppletConfig from '../firebase-applet-config.json';

// Firebase configuration
const firebaseConfig = {
  apiKey: firebaseAppletConfig.apiKey,
  authDomain: firebaseAppletConfig.authDomain,
  projectId: firebaseAppletConfig.projectId,
  storageBucket: firebaseAppletConfig.storageBucket,
  messagingSenderId: firebaseAppletConfig.messagingSenderId,
  appId: firebaseAppletConfig.appId,
  measurementId: firebaseAppletConfig.measurementId,
  firestoreDatabaseId: firebaseAppletConfig.firestoreDatabaseId
};

// Allow environment variables to override if they are non-empty
if (import.meta.env.VITE_FIREBASE_API_KEY) firebaseConfig.apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
if (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) firebaseConfig.authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
if (import.meta.env.VITE_FIREBASE_PROJECT_ID) firebaseConfig.projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
if (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) firebaseConfig.storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
if (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) firebaseConfig.messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
if (import.meta.env.VITE_FIREBASE_APP_ID) firebaseConfig.appId = import.meta.env.VITE_FIREBASE_APP_ID;
if (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) firebaseConfig.measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID;
if (import.meta.env.VITE_FIREBASE_DATABASE_ID) firebaseConfig.firestoreDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;

// Initialize Firebase
if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('TODO')) {
  console.error("CRITICAL: Firebase API Key is missing or invalid. Please check your configuration.");
}
if (!firebaseConfig.projectId || firebaseConfig.projectId.includes('TODO')) {
  console.error("CRITICAL: Firebase Project ID is missing or invalid. Please check your configuration.");
}
if (!firebaseConfig.authDomain || firebaseConfig.authDomain.includes('TODO')) {
  console.error("CRITICAL: Firebase Auth Domain is missing or invalid. Please check your configuration.");
}
if (!firebaseConfig.appId || firebaseConfig.appId.includes('TODO')) {
  console.error("CRITICAL: Firebase App ID is missing or invalid. Please check your configuration.");
}
if (!firebaseConfig.firestoreDatabaseId || firebaseConfig.firestoreDatabaseId.includes('TODO')) {
  console.warn("WARNING: Firestore Database ID is missing or invalid. Using default database.");
}
if (!firebaseConfig.storageBucket || firebaseConfig.storageBucket.includes('TODO')) {
  console.warn("WARNING: Firebase Storage Bucket is missing or invalid.");
}
if (!firebaseConfig.messagingSenderId || firebaseConfig.messagingSenderId.includes('TODO')) {
  console.warn("WARNING: Firebase Messaging Sender ID is missing or invalid.");
}
if (!firebaseConfig.measurementId || firebaseConfig.measurementId.includes('TODO')) {
  console.warn("WARNING: Firebase Measurement ID is missing or invalid.");
}
console.log("Firebase Config:", { ...firebaseConfig, apiKey: '***' });
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Set persistence to session only so users are logged out when closing the tab
setPersistence(auth, browserSessionPersistence).catch(err => {
  console.error("Failed to set auth persistence:", err);
});

// Initialize Firestore with long polling to bypass potential proxy/network issues
// and a fallback to the default database if needed
let dbInstance;
const useNamedDb = firebaseConfig.firestoreDatabaseId && !firebaseConfig.firestoreDatabaseId.includes('TODO');

try {
  if (useNamedDb) {
    console.log("Initializing Firestore with named databaseId:", firebaseConfig.firestoreDatabaseId);
    dbInstance = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    }, firebaseConfig.firestoreDatabaseId);
  } else {
    console.log("Initializing Firestore with default database");
    dbInstance = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  }
} catch (error) {
  console.warn("Failed to initialize Firestore, falling back to default:", error);
  dbInstance = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
}

// Export as let so we can swap it if needed during testConnection
export let db = dbInstance;
export const googleProvider = new GoogleAuthProvider();

// Force account selection on every login
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Add to window for debugging
if (typeof window !== 'undefined') {
  (window as any).firebase = { app, auth, db, firebaseConfig };
}

// Auth helper
export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => {
  sessionStorage.removeItem('demoUser');
  return signOut(auth);
};

// Firestore Error Handling Spec
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test helper (can be called manually if needed)
export async function testConnection(retries = 5, delay = 3000) {
  console.log("Starting Firestore connection diagnostic...");
  
  // 0. Check browser online status
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    console.error("CRITICAL: Browser reports as OFFLINE. Firestore will not be able to connect.");
  }

  // 1. Test Auth first
  try {
    console.log("Testing Anonymous Auth...");
    // Use a timeout for auth too
    const authPromise = signInAnonymously(auth);
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Auth timeout")), 5000));
    await Promise.race([authPromise, timeoutPromise]);
    console.log("Anonymous Auth successful. API Key and Project ID are likely correct.");
  } catch (authError) {
    console.error("Anonymous Auth failed or timed out:", authError);
    console.log("This might be expected if Anonymous Auth is disabled in Firebase Console.");
  }

  // 2. Try to enable network explicitly
  try {
    console.log("Enabling Firestore network...");
    await enableNetwork(db);
  } catch (e) {
    console.warn("Could not enable network (this is expected if already enabled):", e);
  }

  for (let i = 0; i < retries; i++) {
    try {
      console.log(`Testing Firestore connection (attempt ${i + 1} of ${retries})...`);
      // Use a very short timeout for the server check
      await getDocFromServer(doc(db, 'test', 'connection'));
      console.log("Firestore connection test successful.");
      return;
    } catch (error) {
      console.error(`Firestore connection test failed (attempt ${i + 1}):`, error);
      
      // If it's an offline error and we are using a named database, try the default one
      if (error instanceof Error && error.message.includes('the client is offline') && firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)') {
        console.warn("Named database seems offline, trying default database...");
        try {
          const defaultDb = getFirestore(app);
          await getDocFromServer(doc(defaultDb, 'test', 'connection'));
          console.log("Default database connection successful! Switching to default.");
          db = defaultDb; // Swap the exported reference
          return;
        } catch (defaultError) {
          console.error("Default database also failed:", defaultError);
        }
      }

      if (i < retries - 1) {
        const nextDelay = delay * (i + 1); // Exponential-ish backoff
        console.log(`Retrying in ${nextDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, nextDelay));
      } else if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("CRITICAL: Firestore connection failed. The client is reporting as offline.");
        console.error("This is often due to the Firebase project still being provisioned or a network restriction.");
        console.error("Current Config:", { 
          projectId: firebaseConfig.projectId, 
          databaseId: firebaseConfig.firestoreDatabaseId,
          authDomain: firebaseConfig.authDomain,
          appId: firebaseConfig.appId
        });
      }
    }
  }
}
