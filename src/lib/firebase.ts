
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

// Your web app's Firebase configuration
// This is a public configuration and is safe to be exposed on the client-side.
// Security is enforced by Firebase Security Rules.
const firebaseConfig = {
  projectId: "hofe-radio",
  appId: "1:368034340365:web:425b8eddf6f338f72dbf44",
  storageBucket: "hofe-radio.firebasestorage.app",
  apiKey: "AIzaSyBR4eny2QpO3d_bCkRaUUeh4ay9zU7oqLs",
  authDomain: "hofe-radio.firebaseapp.com",
  messagingSenderId: "368034340365",
};

// Initialize Firebase for SSR
const getClientApp = (): FirebaseApp => {
    if (getApps().length) {
        return getApp();
    }
    return initializeApp(firebaseConfig);
}

const getClientAuth = (): Auth => getAuth(getClientApp());
const getClientFirestore = (): Firestore => getFirestore(getClientApp());
const getClientStorage = (): FirebaseStorage => getStorage(getClientApp());


export { getClientApp, getClientAuth, getClientFirestore, getClientStorage, firebaseConfig };
