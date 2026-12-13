import { getApps, initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { firebaseConfig } from '@/lib/firebase-config';

export function prepareGoogleSignIn() {
  const name = 'kharch-google';
  const existing = getApps().find((app) => app.name === name);
  const auth = existing
    ? getAuth(existing)
    : initializeAuth(initializeApp(firebaseConfig, name), {
      persistence: inMemoryPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });

  return async function getGoogleToken() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const { user } = await signInWithPopup(auth, provider);
    try {
      return await user.getIdToken();
    } finally {
      await signOut(auth);
    }
  };
}
