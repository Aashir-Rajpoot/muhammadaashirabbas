
// Firebase Configuration
// Shared across website, forums, analytics and admin pages.

import {
  initializeApp,
  getApps,
  getApp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// Firebase Project Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAvFKJ7ccCKZXy8302VZHtsO0iAXDb-v0s",
  authDomain: "muhammad-aashir-abbas.firebaseapp.com",
  projectId: "muhammad-aashir-abbas",
  storageBucket: "muhammad-aashir-abbas.firebasestorage.app",
  messagingSenderId: "336122495557",
  appId: "1:336122495557:web:73cbcdabb777f2c323592c",
  measurementId: "G-K6KP6STZ7E"
};

// Initialize Firebase only once
const app = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseConfig);

// Firebase Authentication
const auth = getAuth(app);

// Firebase Firestore Database
const db = getFirestore(app);

// Admin UID
const ADMIN_UID = "TzoimkxtC3fIowX46JnuKkWHwa32";

// Export Firebase services
export {
  app,
  auth,
  db,
  ADMIN_UID
};
