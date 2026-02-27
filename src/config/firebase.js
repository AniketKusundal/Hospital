import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyAEE7wldLEcZHZhfkUKkQaAUAp1ttZxk1g",
    authDomain: "hospital-31383.firebaseapp.com",
    databaseURL: "https://hospital-31383-default-rtdb.firebaseio.com",
    projectId: "hospital-31383",
    storageBucket: "hospital-31383.firebasestorage.app",
    messagingSenderId: "944216086298",
    appId: "1:944216086298:web:8f1b33a41908d39d7dbea3",
    measurementId: "G-JSEYWJVG7R"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
});
export const storage = getStorage(app);

export default app;
