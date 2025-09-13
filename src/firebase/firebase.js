// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore"; 
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBFiSzPBcAMvEiIQ-byCTRCnricb9qSibQ",
  authDomain: "it-helpdesk-1.firebaseapp.com",
  projectId: "it-helpdesk-1",
  storageBucket: "it-helpdesk-1.firebasestorage.app",
  messagingSenderId: "785537748787",
  appId: "1:785537748787:web:698f8314c997603e7d7846",
  measurementId: "G-0DQ03S8WPD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app); // ✅ Initialize Firestore

export { app, auth, db }; // ✅ Export db too