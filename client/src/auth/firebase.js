import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut } from 'firebase/auth';
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export async function googleSignIn() {
  if (Object.values(firebaseConfig).some(x => !x)) throw new Error('Google sign-in needs configuration. See SETUP_INTEGRATIONS.md.');
  const app = getApps()[0] || initializeApp(firebaseConfig); const auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
  try { const result = await signInWithPopup(auth, provider); return await result.user.getIdToken(true); }
  catch (error) {
    const messages = { 'auth/popup-blocked': 'Allow the Google sign-in popup in your browser, then try again.', 'auth/popup-closed-by-user': 'Sign-in was closed. You can try again.', 'auth/unauthorized-domain': 'This website hostname must be added to Firebase authorized domains.' };
    throw new Error(messages[error.code] || 'Google sign-in failed. Check your connection and Firebase configuration.');
  } finally { await signOut(auth); }
}
