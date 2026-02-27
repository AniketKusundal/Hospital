import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';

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
const db = getFirestore(app);

const email = "Ak@gmail.com";
console.log(`Checking for existing hospitals with admin email: ${email}...`);

async function checkHospital() {
    try {
        const hospitalsRef = collection(db, 'hospitals');
        const q = query(hospitalsRef, where("email", "==", email));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            console.log("❌ No hospital found with this email.");

            // Also check by name explicitly just in case
            console.log("Checking all hospitals...");
            const allDocs = await getDocs(hospitalsRef);
            allDocs.forEach(doc => {
                console.log(`- Found Hospital: ID=${doc.id}, Name=${doc.data().name}, Email=${doc.data().email}`);
            });
        } else {
            querySnapshot.forEach((doc) => {
                console.log(`✅ FOUND HOSPITAL: ${doc.id} => ${JSON.stringify(doc.data(), null, 2)}`);
            });
        }
        process.exit(0);
    } catch (error) {
        console.error("Error checking Firestore:", error);
        process.exit(1);
    }
}

checkHospital();
