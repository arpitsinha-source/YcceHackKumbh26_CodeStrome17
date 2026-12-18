import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import { APP_ENV, isFirebaseConfigured } from '@/config/env';

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured) return null;
  if (!firebaseApp) {
    firebaseApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            apiKey: APP_ENV.firebaseApiKey,
            authDomain: APP_ENV.firebaseAuthDomain,
            projectId: APP_ENV.firebaseProjectId,
            storageBucket: APP_ENV.firebaseStorageBucket,
            messagingSenderId: APP_ENV.firebaseMessagingSenderId,
            appId: APP_ENV.firebaseAppId,
          });
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  return firebaseAuth;
}

export async function signInFirebaseEmail(email: string, password: string): Promise<string> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.local.');
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user.getIdToken(true);
}

export async function signUpFirebaseEmail(email: string, password: string): Promise<string> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.local.');
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user.getIdToken(true);
}

export async function signInFirebaseGoogle(): Promise<string> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Google Sign-In is not configured. Add VITE_FIREBASE_* keys to .env.local.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user.getIdToken(true);
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth) await signOut(auth);
}
