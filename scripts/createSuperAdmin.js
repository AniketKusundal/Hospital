/**
 * Script to create the initial Super Admin user
 * Run this once to bootstrap the system
 * 
 * Usage: node scripts/createSuperAdmin.js
 */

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Super Admin credentials
const SUPER_ADMIN_EMAIL = 'admin@hospitalos.com';
const SUPER_ADMIN_PASSWORD = 'Admin@123456';
const SUPER_ADMIN_NAME = 'Super Admin';

async function createSuperAdmin() {
    try {
        console.log('Creating Super Admin account...');

        // Create authentication account
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            SUPER_ADMIN_EMAIL,
            SUPER_ADMIN_PASSWORD
        );

        const user = userCredential.user;
        console.log('✓ Authentication account created:', user.uid);

        // Create user profile in Firestore
        await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            name: SUPER_ADMIN_NAME,
            email: SUPER_ADMIN_EMAIL,
            role: 'SUPER_ADMIN',
            hospitalId: null,
            createdAt: new Date().toISOString(),
        });

        console.log('✓ User profile created in Firestore');
        console.log('\n=================================');
        console.log('Super Admin created successfully!');
        console.log('=================================');
        console.log('Email:', SUPER_ADMIN_EMAIL);
        console.log('Password:', SUPER_ADMIN_PASSWORD);
        console.log('\nYou can now login at: http://localhost:5173/super-admin/login');
        console.log('\n⚠️  IMPORTANT: Change the password after first login!');

        process.exit(0);
    } catch (error) {
        console.error('Error creating Super Admin:', error.message);

        if (error.code === 'auth/email-already-in-use') {
            console.log('\n✓ Super Admin account already exists!');
            console.log('Email:', SUPER_ADMIN_EMAIL);
            console.log('Password:', SUPER_ADMIN_PASSWORD);
        }

        process.exit(1);
    }
}

createSuperAdmin();
