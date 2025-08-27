// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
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
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, db, storage };
