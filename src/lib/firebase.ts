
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

// Initialize Firebase for client-side and ensure it's a singleton
const getFirebaseApp = (): FirebaseApp => {
    if (!getApps().length) {
        return initializeApp(firebaseConfig);
    }
    return getApp();
}

let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

// This check ensures firebase is only initialized on the client
if (typeof window !== 'undefined') {
    const app = getFirebaseApp();
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
}

// Export the initialized services
export { auth, db, storage };
