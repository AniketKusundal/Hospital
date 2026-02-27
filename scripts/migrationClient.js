/**
 * Firebase Data Migration Script
 * Migrates data from flat structure to hospital-centric nested structure.
 * 
 * Usage: 
 * 1. Set environment variable: GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account-key.json"
 * 2. Run: node scripts/migrationScript.js
 */
// Note: This script assumes you have firebase-admin initialized.
// Since we are running this in a browser/client environment context in the chat, 
// we will structure this as a runnable module that can be executed if the user has admin SDK setup,
// OR we can make a client-side version that uses the client SDK (easier for user to run in console).
// Given the environment, I'll create a Client-Side version that can be pasted into the browser console or run in the app.
/* 
   --------------------------------------------------------------------------------
   CLIENT-SIDE MIGRATION SCRIPT (Run within the running application context)
   --------------------------------------------------------------------------------
   
   To run this:
   1. Import this function in your App or a temporary component.
   2. Call runMigration() from a button click (secured for Super Admin).
*/

import {
    collection,
    getDocs,
    doc,
    writeBatch,
    query,
    where,
    getDoc,
    setDoc
} from 'firebase/firestore';
import { db } from '../src/config/firebase';

const COLLECTIONS_TO_MIGRATE = [
    'patients',
    'employees',
    'appointments',
    'visits',
    'admissions',
    'expenses'
];

export const runMigration = async () => {
    console.log('Starting Migration...');

    try {
        // 1. Get all hospitals (Old Structure: hospitals/{hospitalId} contains data directly)
        // Note: New structure puts data in hospitals/{hospitalId}/hospitalInfo/data.
        // We need to handle both cases or assume we are migrating FROM the old style.
        // Let's assume we are migrating FROM the old flat style 'hospitals' collection.

        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitals = hospitalsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        console.log(`Found ${hospitals.length} hospitals to migrate.`);

        for (const hospital of hospitals) {
            console.log(`Migrating Hospital: ${hospital.name} (${hospital.id})...`);

            // A. Move Hospital Doc to hospitalInfo subcollection
            // Check if already migrated to avoid double work
            const newInfoRef = doc(db, `hospitals/${hospital.id}/hospitalInfo`, 'data');
            const newInfoSnap = await getDoc(newInfoRef);

            if (!newInfoSnap.exists()) {
                await setDoc(newInfoRef, hospital);
                console.log(`- Created hospitalInfo for ${hospital.id}`);
            } else {
                console.log(`- hospitalInfo already exists for ${hospital.id}, skipping.`);
            }

            // B. Create Admin Info (Mock/Placeholder if missing, or extract from hospital)
            const newAdminRef = doc(db, `hospitals/${hospital.id}/adminInfo`, 'data');
            const newAdminSnap = await getDoc(newAdminRef);

            if (!newAdminSnap.exists()) {
                const adminInfo = {
                    name: hospital.name + ' Admin', // Placeholder
                    email: hospital.email,
                    contact: hospital.contact,
                    createdAt: new Date().toISOString()
                };
                await setDoc(newAdminRef, adminInfo);
                console.log(`- Created adminInfo for ${hospital.id}`);
            }

            // C. Migrate Collections
            for (const collectionName of COLLECTIONS_TO_MIGRATE) {
                // Fetch items that belong to this hospital
                const q = query(
                    collection(db, collectionName),
                    where('hospitalId', '==', hospital.id)
                );
                const snapshot = await getDocs(q);

                if (snapshot.empty) {
                    // console.log(`-- No ${collectionName} found.`);
                    continue;
                }

                console.log(`-- Migrating ${snapshot.size} ${collectionName}...`);

                // Batch writes (max 500 per batch)
                let batch = writeBatch(db);
                let count = 0;

                for (const oldDoc of snapshot.docs) {
                    const data = oldDoc.data();
                    const newRef = doc(db, `hospitals/${hospital.id}/${collectionName}`, oldDoc.id);

                    batch.set(newRef, data);
                    count++;

                    if (count >= 450) {
                        await batch.commit();
                        batch = writeBatch(db);
                        count = 0;
                    }
                }

                if (count > 0) {
                    await batch.commit();
                }

                console.log(`-- Done migrating ${collectionName}.`);
            }
        }

        console.log('Migration Complete!');
        alert('Migration Completed Successfully!');

    } catch (error) {
        console.error('Migration Failed:', error);
        alert('Migration Failed. Check console for details.');
    }
};
