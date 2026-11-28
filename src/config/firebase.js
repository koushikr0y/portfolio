// --- Firebase Firestore Client Configuration ---
// Security: Dashboard & Firebase setup keys are restricted to localhost / local dev only.
// No Firebase setup keys are hardcoded or bundled into production builds.

import { initializeApp, getApps, getApp, deleteApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const STORAGE_KEY = "portfolio_firebase_config";

export const isLocalhost = () => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
};

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: "",
};

// Read from localStorage (set via local Admin Dashboard) or local dev env variables ONLY.
// Never passes or bundles Firebase setup keys in production.
export const getStoredFirebaseConfig = () => {
  if (!isLocalhost()) {
    return null;
  }

  try {
    const local = localStorage.getItem(STORAGE_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed.projectId && parsed.apiKey) return parsed;
    }
  } catch (e) {
    console.warn("Failed to read stored Firebase config:", e);
  }

  // Only read Vite env variables in local dev mode (tree-shaken out of production builds)
  if (import.meta.env.DEV) {
    if (import.meta.env.VITE_FIREBASE_PROJECT_ID && import.meta.env.VITE_FIREBASE_API_KEY) {
      return {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain:
          import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
          `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket:
          import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
          `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.appspot.com`,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
        appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
        measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "",
      };
    }
  }

  return null;
};

let firebaseApp = null;
let firestoreDb = null;
let firebaseAuth = null;

export const resetFirebaseApp = async (configOverride) => {
  try {
    const apps = getApps();
    for (const app of apps) {
      try {
        await deleteApp(app);
      } catch (err) {
        console.warn("Error deleting Firebase app:", err);
      }
    }
  } catch (e) {
    console.warn("Could not clean existing Firebase apps:", e);
  }
  firebaseApp = null;
  firestoreDb = null;
  firebaseAuth = null;
  return initFirebaseApp(configOverride);
};

export const saveFirebaseConfig = async (config) => {
  if (!isLocalhost()) {
    throw new Error("Firebase configuration can only be modified on localhost.");
  }
  try {
    if (!config) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }
    return await resetFirebaseApp(config);
  } catch (e) {
    console.error("Error saving Firebase config:", e);
    throw e;
  }
};

export const initFirebaseApp = (configOverride) => {
  if (!isLocalhost()) {
    firestoreDb = null;
    return null;
  }

  const config = configOverride || getStoredFirebaseConfig();
  if (!config || !config.apiKey || !config.projectId) {
    firestoreDb = null;
    return null;
  }

  try {
    if (getApps().length > 0) {
      firebaseApp = getApp();
    } else {
      firebaseApp = initializeApp(config);
    }
    firestoreDb = getFirestore(firebaseApp);
    firebaseAuth = getAuth(firebaseApp);
    return firestoreDb;
  } catch (e) {
    console.error("Error initializing Firebase:", e);
    firestoreDb = null;
    firebaseAuth = null;
    return null;
  }
};

export const getDb = () => {
  if (!isLocalhost()) return null;
  if (!firestoreDb) {
    initFirebaseApp();
  }
  return firestoreDb;
};

export const getFirebaseAuth = () => {
  if (!isLocalhost()) return null;
  if (!firebaseAuth) {
    initFirebaseApp();
  }
  return firebaseAuth;
};

export const signInAdmin = async (email, password) => {
  if (!isLocalhost()) {
    throw new Error("Admin sign-in is only allowed on localhost.");
  }
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured yet.");
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
};

export const signOutAdmin = async () => {
  const auth = getFirebaseAuth();
  if (auth) {
    await signOut(auth);
  }
};

export const subscribeToAuthChanges = (callback) => {
  if (!isLocalhost()) {
    callback(null);
    return () => {};
  }
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

export const isFirebaseConfigured = () => {
  if (!isLocalhost()) return false;
  const config = getStoredFirebaseConfig();
  return Boolean(config && config.apiKey && config.projectId);
};

export const testFirestoreConnection = async (testConfig) => {
  if (!isLocalhost()) {
    throw new Error("Connection test is only allowed on localhost.");
  }
  let testApp = null;
  try {
    testApp = initializeApp(testConfig, "test-instance-" + Date.now());
    const testDb = getFirestore(testApp);
    const testRef = doc(testDb, "portfolio", "content");
    await getDoc(testRef);
    return true;
  } catch (err) {
    console.error("Firebase connection test failed:", err);
    throw err;
  } finally {
    if (testApp) {
      try {
        await deleteApp(testApp);
      } catch (_) {}
    }
  }
};
