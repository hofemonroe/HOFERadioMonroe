
// Import the functions you need from the SDKs you need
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

// Initialize Firebase for client-side
let app: FirebaseApp;
if (typeof window !== 'undefined') {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
}

// It's safe to use these functions on the client side now.
const getClientAuth = (): Auth => getAuth(app);
const getClientFirestore = (): Firestore => getFirestore(app);
const getClientStorage = (): FirebaseStorage => getStorage(app);


export { getClientAuth, getClientFirestore, getClientStorage };
