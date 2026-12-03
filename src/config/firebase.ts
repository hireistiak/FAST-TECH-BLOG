// Firebase web configuration.
//
// NOTE ON SECURITY: these values are PUBLIC CLIENT KEYS, not secrets.
// Firebase web apiKeys only identify the project — they do not grant
// privileged access. Real access control lives in `firestore.rules` and
// Firebase Authentication. See SECURITY.md.
//
// NEVER put a Firebase service-account key, a password, or any private
// key in this file (or anywhere in this repo).
//
// Values can be overridden with a local `.env` file — see `.env.example`.

const env = (key: string): string | undefined => {
  const value = (import.meta as unknown as { env: Record<string, string | undefined> }).env?.[key]
  return value && value.trim() !== '' ? value : undefined
}

export const firebaseConfig = {
  apiKey: env('VITE_FIREBASE_API_KEY') ?? 'AIzaSyBu2nj1Rs8eEZSwy1JWrIYxGXyYM0TVaug',
  authDomain: env('VITE_FIREBASE_AUTH_DOMAIN') ?? 'optical-cargo-p07pf.firebaseapp.com',
  projectId: env('VITE_FIREBASE_PROJECT_ID') ?? 'optical-cargo-p07pf',
  storageBucket: env('VITE_FIREBASE_STORAGE_BUCKET') ?? 'optical-cargo-p07pf.firebasestorage.app',
  messagingSenderId: env('VITE_FIREBASE_MESSAGING_SENDER_ID') ?? '953543528677',
  appId: env('VITE_FIREBASE_APP_ID') ?? '1:953543528677:web:2e46d997fb7193b8c9040c',
}

export default firebaseConfig
