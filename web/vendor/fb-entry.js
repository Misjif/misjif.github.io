// The parts of Firebase the two apps use: anonymous sign-in and the Realtime Database (step 3 adds messaging for her web app).
// Bundled to app/src/main/assets/fb.js as the global FB: see "Rebuilding the bundles" in the README.
export { initializeApp } from 'firebase/app';
export { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
export { getDatabase, ref, set, get, onValue, update, remove, serverTimestamp, goOnline, goOffline } from 'firebase/database';
