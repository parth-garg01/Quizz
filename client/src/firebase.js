import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// PASTE YOUR FIREBASE CONFIGURATION HERE
// Ensure you replace these values with your actual project keys
const firebaseConfig = {
    apiKey: "AIzaSyDYZszkx8hVrDFbhdcVnCmjgPDa76tukV0",
    authDomain: "quiz-app-614e7.firebaseapp.com",
    projectId: "quiz-app-614e7",
    storageBucket: "quiz-app-614e7.firebasestorage.app",
    messagingSenderId: "354810615972",
    appId: "1:354810615972:web:b5879525769572ca23ae31",
    measurementId: "G-TXJF0NLFVZ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
