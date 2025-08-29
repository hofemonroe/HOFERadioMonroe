
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

// Your web app's Firebase configuration
// This is a public configuration and is safe to be exposed on the client-side.
// Security is enforced by Firebase Security Rules.
export const firebaseConfig = {
  "projectId": "hofe-radio",
  "appId": "1:368034340365:web:425b8eddf6f338f72dbf44",
  "storageBucket": "hofe-radio.firebasestorage.app",
  "apiKey": "AIzaSyBR4eny2QpO3d_bCkRaUUeh4ay9zU7oqLs",
  "authDomain": "hofe-radio.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "368034340365"
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

// This function ensures that Firebase is initialized only once, and only on the client-side.
const initializeFirebase = () => {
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
};

// Call the function to initialize Firebase.
initializeFirebase();

// Export the initialized services.
// Note: These will be undefined on the server-side, so they should only be used in client components.
export { app, auth, db, storage };
