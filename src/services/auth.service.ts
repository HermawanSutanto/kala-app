import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import {
  getFirebaseAuth,
  getFirebaseDb,
  getGoogleWebClientId,
  isFirebaseConfigured,
} from '@/services/firebase.service';
import type { AuthUserProfile } from '@/types/domain.types';

let configured = false;

export function configureGoogleSignIn(): void {
  if (configured) return;
  const webClientId = getGoogleWebClientId();
  if (!webClientId) return;
  try {
    GoogleSignin.configure({
      webClientId,
      offlineAccess: false,
    });
    configured = true;
  } catch {
    // Ignore if Google Play Services config cannot be applied on test environment
  }
}

function mapFirebaseUser(user: FirebaseUser): AuthUserProfile {
  return {
    uid: user.uid,
    email: user.email ?? null,
    displayName: user.displayName?.trim() || user.email?.split('@')[0] || 'Pengguna Kala',
    photoUrl: user.photoURL ?? null,
  };
}

export async function updateAuthDisplayNameInCloud(profile: AuthUserProfile): Promise<void> {
  if (!isFirebaseConfigured()) return;
  try {
    const current = getFirebaseAuth().currentUser;
    if (current && current.uid === profile.uid && current.displayName !== profile.displayName) {
      await updateProfile(current, { displayName: profile.displayName });
    }
  } catch {
    // Tetap lanjut memperbarui Firestore profile
  }
  await upsertUserProfileInCloud(profile);
}

export async function upsertUserProfileInCloud(profile: AuthUserProfile): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  const ref = doc(db, 'users', profile.uid);
  const existing = await getDoc(ref);
  const now = new Date().toISOString();
  await setDoc(
    ref,
    {
      uid: profile.uid,
      email: profile.email,
      displayName: profile.displayName,
      photoUrl: profile.photoUrl,
      createdAt: existing.exists() ? existing.data()?.createdAt ?? now : now,
      updatedAt: now,
    },
    { merge: true }
  );
}

export async function signInWithGoogleAccount(): Promise<AuthUserProfile | null> {
  if (!isFirebaseConfigured()) {
    throw new Error('Konfigurasi Firebase belum lengkap di .env');
  }
  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw new Error('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum terpasang');
  }

  configureGoogleSignIn();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  const response = await GoogleSignin.signIn();
  if (response.type !== 'success') {
    return null; // User cancelled sign-in sheet
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error('Token Google tidak diterima. Pastikan SHA-1 & Web Client ID cocok');
  }

  const auth = getFirebaseAuth();
  const credential = GoogleAuthProvider.credential(idToken);
  const userCred = await signInWithCredential(auth, credential);
  const profile = mapFirebaseUser(userCred.user);

  await upsertUserProfileInCloud(profile);
  return profile;
}

export async function signOutGoogleAccount(): Promise<void> {
  try {
    configureGoogleSignIn();
    await GoogleSignin.signOut();
  } catch {
    // Ignore native Google sign-out errors if user signed in on another session
  }
  if (isFirebaseConfigured()) {
    await firebaseSignOut(getFirebaseAuth());
  }
}

export function subscribeAuthState(
  callback: (user: AuthUserProfile | null) => void
): () => void {
  if (!isFirebaseConfigured()) {
    callback(null);
    return () => undefined;
  }
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, (fbUser) => {
    callback(fbUser ? mapFirebaseUser(fbUser) : null);
  });
}
