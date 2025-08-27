
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

// Your web app's Firebase configuration
// This is a public configuration and is safe to be exposed on the client-side.
// Security is enforced by Firebase Security Rules.
export const firebaseConfig = {
  projectId: "hofe-radio",
  appId: "1:368034340365:web:425b8eddf6f338f72dbf44",
  storageBucket: "hofe-radio.firebasestorage.app",
  apiKey: "AIzaSyBR4eny2QpO3d_bCkRaUUeh4ay9zU7oqLs",
  authDomain: "hofe-radio.firebaseapp.com",
  messagingSenderId: "368034340365",
};

// Singleton pattern to initialize and get Firebase services, client-side only.
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

function initializeFirebase() {
    if (typeof window !== 'undefined') {
        if (!getApps().length) {
            app = initializeApp(firebaseConfig);
        } else {
            app = getApp();
        }
        auth = getAuth(app);
        db = getFirestore(app);
        storage = getStorage(app);
    }
}

// Call initialization
initializeFirebase();

// Export getters that ensure services are available, but only call them on the client.
export { auth, db, storage };
