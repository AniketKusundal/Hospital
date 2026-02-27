// Run this script in browser console to fix existing hospitals
// Copy and paste this code into the browser console on your dashboard

import { doc, getDoc, setDoc, getDocs, collection } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { db } from "./src/config/firebase.js";

async function fixExistingHospitals() {
    try {
        console.log('🔧 Fixing existing hospitals...');
        
        // Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitalIds = hospitalsSnapshot.docs.map(doc => doc.id);
        
        console.log('📋 Found hospital IDs:', hospitalIds);
        
        for (const hospitalId of hospitalIds) {
            console.log(`🏥 Processing hospital: ${hospitalId}`);
            
            // Check if main document exists
            const mainDoc = await getDoc(doc(db, 'hospitals', hospitalId));
            
            if (!mainDoc.exists() || Object.keys(mainDoc.data() || {}).length === 0) {
                console.log(`📋 Main document missing for ${hospitalId}, creating...`);
                
                // Get data from subcollection
                const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
                const adminInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'));
                
                if (hospitalInfoDoc.exists()) {
                    const hospitalData = hospitalInfoDoc.data();
                    const adminData = adminInfoDoc.exists() ? adminInfoDoc.data() : {};
                    
                    // Create main document
                    const mainHospitalDoc = {
                        ...hospitalData,
                        adminName: adminData.name || '',
                        adminEmail: adminData.email || '',
                        adminContact: adminData.contact || ''
                    };
                    
                    await setDoc(doc(db, 'hospitals', hospitalId), mainHospitalDoc);
                    console.log(`✅ Fixed hospital: ${hospitalId}`);
                }
            } else {
                console.log(`✅ Hospital ${hospitalId} already has main document`);
            }
        }
        
        console.log('🎉 All hospitals fixed!');
        alert('Hospitals fixed! Refresh your dashboard.');
        
    } catch (error) {
        console.error('❌ Error fixing hospitals:', error);
        alert('Error fixing hospitals: ' + error.message);
    }
}

// Run the function
fixExistingHospitals();
