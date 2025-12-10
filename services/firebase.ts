import { initializeApp } from "firebase/app";
import { getAnalytics, logEvent } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDSGmAiKLwdQD63HJ6iLF2skH6Zvxrw5yw",
  authDomain: "sepsis-ai.firebaseapp.com",
  projectId: "sepsis-ai",
  storageBucket: "sepsis-ai.firebasestorage.app",
  messagingSenderId: "742638325070",
  appId: "1:742638325070:web:e48bac07c0b33b2413221f",
  measurementId: "G-JR7Z6L14R3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Export app, analytics, and logEvent for usage in components
export { app, analytics, logEvent };
