import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBjfUMQeSWGHhHmN_B1QT9B8ctxq9kl0gU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'claus-7b33d.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://claus-7b33d-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'claus-7b33d',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'claus-7b33d.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1025001896960',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:1025001896960:web:501091dd41a0ae06602ce5',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-3VXFXS026C',
};

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firebaseRtdb = getDatabase(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
