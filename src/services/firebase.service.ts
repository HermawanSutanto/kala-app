import AsyncStorage from '@react-native-async-storage/async-storage';
import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import {
  type Firestore,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

let appInstance: FirebaseApp | null = null;
let authInstance: FirebaseAuthModule.Auth | null = null;
let dbInstance: Firestore | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getGoogleWebClientId(): string {
  return (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim();
}

export function getR2WorkerUrl(): string {
  return (process.env.EXPO_PUBLIC_R2_WORKER_URL ?? '').trim().replace(/\/+$/, '');
}

export function isR2WorkerConfigured(): boolean {
  const url = getR2WorkerUrl();
  return /^https?:\/\/.+/i.test(url);
}

export function getFirebaseApp(): FirebaseApp {
  if (appInstance) return appInstance;
  if (!isFirebaseConfigured()) {
    throw new Error('Konfigurasi Firebase belum lengkap di .env');
  }
  appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return appInstance;
}

export function getFirebaseAuth(): FirebaseAuthModule.Auth {
  if (authInstance) return authInstance;
  const app = getFirebaseApp();
  const rnPersistenceFn = (
    FirebaseAuthModule as unknown as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuthModule.Persistence;
    }
  ).getReactNativePersistence;

  if (typeof rnPersistenceFn === 'function') {
    try {
      authInstance = FirebaseAuthModule.initializeAuth(app, {
        persistence: rnPersistenceFn(AsyncStorage),
      });
      return authInstance;
    } catch {
      // Fallback to getAuth if Auth was already initialized
    }
  }
  authInstance = FirebaseAuthModule.getAuth(app);
  return authInstance;
}

export function getFirebaseDb(): Firestore {
  if (dbInstance) return dbInstance;
  const app = getFirebaseApp();
  try {
    dbInstance = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}
