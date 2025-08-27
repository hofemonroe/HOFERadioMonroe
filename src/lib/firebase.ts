// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "hofe-radio",
  "appId": "1:368034340365:web:425b8eddf6f338f72dbf44",
  "storageBucket": "hofe-radio.appspot.com",
  "apiKey": "AIzaSyBR4eny2QpO3d_bCkRaUUeh4ay9zU7oqLs",
  "authDomain": "hofe-radio.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "368034340365"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);


export { app, db, storage, auth };
