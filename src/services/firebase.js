import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAp03T9QzwvXpZUgdlLeDao4B7ScFJ2Xcw",
  authDomain: "attendance-app-d17af.firebaseapp.com",
  projectId: "attendance-app-d17af",
  storageBucket: "attendance-app-d17af.appspot.com", // ✅ FIXED
  messagingSenderId: "492472421143",
  appId: "1:492472421143:web:70416c34bae6c9eb44c552"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;