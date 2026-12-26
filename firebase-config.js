// Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAvFKJ7ccCKZXy8302VZHtsO0iAXDb-v0s",
  authDomain: "muhammad-aashir-abbas.firebaseapp.com",
  projectId: "muhammad-aashir-abbas",
  storageBucket: "muhammad-aashir-abbas.firebasestorage.app",
  messagingSenderId: "336122495557",
  appId: "1:336122495557:web:73cbcdabb777f2c323592c",
  measurementId: "G-K6KP6STZ7E"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
// Firebase Authentication
const auth = getAuth(app);

// Firestore Database
const db = getFirestore(app);

// Admin Firebase Authentication UID
const ADMIN_UID = "TzoimkxtC3fIowX46JnuKkWHwa32";

// Export everything required by analytics.js and admin.html
export {
  app,
  auth,
  db,
  ADMIN_UID
};






