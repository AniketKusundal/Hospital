import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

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
const db = getFirestore(app);

const adminData = {
    email: "Ak@gmail.com",
    password: "aniket@0110",
    name: "Dr. Aniket", // Identifying name
    hospitalId: "HOSP_20260116_002",
    role: "HOSPITAL_ADMIN"
};

console.log(`Creating missing admin account for hospital: ${adminData.hospitalId}...`);

async function fixAdmin() {
    try {
        // 1. Create Auth User
        const userCredential = await createUserWithEmailAndPassword(auth, adminData.email, adminData.password);
        const user = userCredential.user;
        console.log(`✅ Auth User Created: ${user.uid}`);

        // 2. Create Firestore Profile
        await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: adminData.email,
            name: adminData.name,
            role: adminData.role,
            hospitalId: adminData.hospitalId,
            createdAt: new Date().toISOString()
        });
        console.log(`✅ Firestore Profile Created!`);

        console.log("\nSUCCESS! You can now login with these credentials.");
        process.exit(0);
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            console.log("⚠️ Email already in use. Attempting to fix Firestore profile only...");
            // TODO: In a real scenario, we'd need to know the UID to fix the profile if we don't know the password.
            // But since verification failed earlier, we know the user likely doesn't exist or we have the wrong password.
            // If verification failed with 'invalid-credential', the user exists but password is wrong OR user doesn't exist.
            // The verification script proved 'invalid-credential'.
        }
        console.error("❌ Error:", error);
        process.exit(1);
    }
}

fixAdmin();
