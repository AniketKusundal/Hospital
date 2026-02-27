import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyAEE7wldLEcZHZhfkUKkQaAUAp1ttZxk1g",
    authDomain: "hospital-31383.firebaseapp.com",
    databaseURL: "https://hospital-31383-default-rtdb.firebaseio.com",
    projectId: "hospital-31383",
    storageBucket: "hospital-31383.appspot.com",
    messagingSenderId: "944216086298",
    appId: "1:944216086298:web:8f1b33a41908d39d7dbea3",
    measurementId: "G-JSEYWJVG7R"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const email = "Ak@gmail.com";
const password = "aniket@0110";

console.log(`Checking user: ${email}...`);

signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
        console.log("✅ SUCCESS: User exists and password is correct!");
        console.log("UID:", userCredential.user.uid);
        process.exit(0);
    })
    .catch((error) => {
        console.error("❌ FAILURE:");
        console.error("Code:", error.code);
        console.error("Message:", error.message);
        process.exit(1);
    });
