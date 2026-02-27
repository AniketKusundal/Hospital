import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    orderBy,
    where,
    collectionGroup
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { generateHospitalId } from '../utils/hospitalIdGenerator';

/**
 * Create a new hospital
 */
export const createHospital = async (hospitalData, logoFile) => {
    try {
        // Get all existing hospital IDs
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const existingIds = hospitalsSnapshot.docs.map(doc => doc.id);

        // Generate unique hospital ID
        const hospitalId = `HOSP_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${String(Date.now()).slice(-3)}`;

        // Upload logo if provided
        let logoUrl = '';
        if (hospitalData.logo) {
            logoUrl = await uploadHospitalLogo(hospitalData.logo, hospitalId);
        }

        // Create comprehensive hospital info
        const hospitalInfo = {
            id: hospitalId,
            name: hospitalData.name || '',
            email: hospitalData.email || '',
            contact: hospitalData.contact || '',
            address: hospitalData.address || '',
            city: hospitalData.city || '',
            state: hospitalData.state || '',
            pincode: hospitalData.pincode || '',
            logo: logoUrl,
            subscription: {
                plan: hospitalData.subscription?.plan || 'Basic',
                amount: hospitalData.subscription?.amount || 10000,
                startDate: hospitalData.subscription?.startDate || new Date().toISOString(),
                endDate: hospitalData.subscription?.endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                status: 'active'
            },
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Create admin info
        const adminInfo = {
            name: hospitalData.adminName || '',
            email: hospitalData.adminEmail || hospitalData.email,
            contact: hospitalData.adminContact || hospitalData.contact,
            role: 'admin',
            isActive: true,
            createdAt: new Date().toISOString()
        };

        // IMPORTANT: Create parent hospital document first
        // This ensures the hospital appears in collection queries
        await setDoc(doc(db, 'hospitals', hospitalId), {
            createdAt: new Date().toISOString(),
            hospitalId: hospitalId
        });

        // PRIMARY STORAGE: Main hospital document (this is what dashboard and list use)
        const mainHospitalDoc = {
            ...hospitalInfo,
            adminName: adminInfo.name,
            adminEmail: adminInfo.email,
            adminContact: adminInfo.contact,
            subscriptionAmount: hospitalInfo.subscription.amount,
            subscriptionStatus: hospitalInfo.subscription.status,
            subscriptionEndDate: hospitalInfo.subscription.endDate
        };

        console.log('📋 Creating main document:', mainHospitalDoc);
        await setDoc(doc(db, 'hospitals', hospitalId), mainHospitalDoc);

        // SECONDARY STORAGE: Subcollections for detailed views
        await setDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'), hospitalInfo);
        await setDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'), adminInfo);

        console.log('✅ Hospital created successfully:', hospitalId);
        console.log('📋 Main document stored with ID:', hospitalId);
        return { hospitalId, hospital: mainHospitalDoc };

    } catch (error) {
        console.error('❌ Create hospital error:', error);
        throw error;
    }
};

/**
 * Upload hospital logo to Firebase Storage
 */
export const uploadHospitalLogo = async (file, hospitalId) => {
    try {
        const storageRef = ref(storage, `hospitals/${hospitalId}/logo`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);
        return downloadURL;
    } catch (error) {
        console.error('Upload logo error:', error);

        // Handle specific CORS errors
        if (error.code === 'storage/unauthorized' || error.message.includes('CORS')) {
            console.warn('CORS error - this may need to be configured in Firebase Console');
            throw new Error('Unable to upload logo due to CORS restrictions. Please contact support.');
        }

        throw error;
    }
};

/**
 * Complete database schema standardization
 */
export const standardizeDatabaseSchema = async () => {
    try {
        console.log('🔧 Starting complete database schema standardization...');

        // Step 1: Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        console.log('📋 Found hospital documents:', hospitalsSnapshot.docs.length);

        const standardizedHospitals = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalId = hospitalDoc.id;
            console.log(`🔄 Standardizing hospital: ${hospitalId}`);

            const mainData = hospitalDoc.data();
            console.log('📋 Main document data:', mainData);

            // Check subcollection
            const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
            const subcollectionData = hospitalInfoDoc.exists() ? hospitalInfoDoc.data() : {};
            console.log('📋 Subcollection data:', subcollectionData);

            // Create standardized structure
            const standardizedData = {
                hospitalId: hospitalId,
                name: mainData.name || subcollectionData.name || mainData.adminName || 'Unknown Hospital',
                email: mainData.email || subcollectionData.email || mainData.adminEmail || '',
                contact: mainData.contact || subcollectionData.contact || mainData.adminContact || '',
                address: mainData.address || subcollectionData.address || '',
                city: mainData.city || subcollectionData.city || '',
                state: mainData.state || subcollectionData.state || '',
                logoUrl: mainData.logoUrl || subcollectionData.logoUrl || '',
                subscription: {
                    plan: 'YEARLY',
                    amount: 10000,
                    startDate: mainData.createdAt || subcollectionData.createdAt || new Date().toISOString(),
                    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'ACTIVE'
                },
                isActive: mainData.isActive !== undefined ? mainData.isActive :
                    subcollectionData.isActive !== undefined ? subcollectionData.isActive : true,
                createdAt: mainData.createdAt || subcollectionData.createdAt || new Date().toISOString(),
                createdBy: mainData.createdBy || subcollectionData.createdBy || 'super-admin',
                updatedAt: new Date().toISOString()
            };

            // Update main document with standardized data
            await updateDoc(doc(db, 'hospitals', hospitalId), standardizedData);
            console.log('✅ Standardized hospital:', standardizedData.name);

            standardizedHospitals.push({
                id: hospitalId,
                name: standardizedData.name,
                success: true
            });
        }

        console.log('🎉 Database schema standardized:', standardizedHospitals);
        return standardizedHospitals;

    } catch (error) {
        console.error('❌ Error standardizing database schema:', error);
        throw error;
    }
};

/**
 * Delete specific hospitals from database
 */
export const deleteSpecificHospitals = async () => {
    try {
        console.log('🗑️ Deleting specific hospitals...');

        const hospitalsToDelete = ['HOSP_20260204_001', 'HOSP_20260203_001'];
        const deletedHospitals = [];

        for (const hospitalId of hospitalsToDelete) {
            console.log(`🗑️ Deleting hospital: ${hospitalId}`);

            try {
                // Delete the hospital document
                await deleteDoc(doc(db, 'hospitals', hospitalId));
                console.log('✅ Deleted hospital document:', hospitalId);

                deletedHospitals.push({
                    id: hospitalId,
                    success: true
                });
            } catch (error) {
                console.error(`❌ Failed to delete ${hospitalId}:`, error);
                deletedHospitals.push({
                    id: hospitalId,
                    success: false,
                    error: error.message
                });
            }
        }

        console.log('🎉 Deleted hospitals result:', deletedHospitals);
        return deletedHospitals;

    } catch (error) {
        console.error('❌ Error deleting hospitals:', error);
        throw error;
    }
};

/**
 * Update hospital names to be more professional
 */
export const updateHospitalNames = async () => {
    try {
        console.log('🔧 Updating hospital names...');

        const hospitalUpdates = [
            {
                id: 'HOSP_20260204_001',
                name: 'City Medical Center',
                email: 'citymedical@hospital.com',
                contact: '9876543210',
                address: '123 Main Street',
                city: 'Mumbai',
                state: 'Maharashtra'
            },
            {
                id: 'HOSP_20260203_001',
                name: 'Global Health Hospital',
                email: 'globalhealth@hospital.com',
                contact: '9876543211',
                address: '456 Park Avenue',
                city: 'Delhi',
                state: 'Delhi'
            }
        ];

        const updatedHospitals = [];

        for (const hospital of hospitalUpdates) {
            console.log(`🏥 Updating hospital: ${hospital.id}`);

            // Get current hospital data
            const hospitalDoc = await getDoc(doc(db, 'hospitals', hospital.id));
            if (hospitalDoc.exists()) {
                const currentData = hospitalDoc.data();

                // Update with new information
                const updatedData = {
                    ...currentData,
                    name: hospital.name,
                    email: hospital.email,
                    contact: hospital.contact,
                    address: hospital.address,
                    city: hospital.city,
                    state: hospital.state,
                    updatedAt: new Date().toISOString()
                };

                await updateDoc(doc(db, 'hospitals', hospital.id), updatedData);
                console.log('✅ Updated hospital:', hospital.name);

                updatedHospitals.push({
                    id: hospital.id,
                    name: hospital.name,
                    success: true
                });
            }
        }

        console.log('🎉 Updated hospital names:', updatedHospitals);
        return updatedHospitals;

    } catch (error) {
        console.error('❌ Error updating hospital names:', error);
        throw error;
    }
};

/**
 * Create missing hospital documents for existing admin users
*/
export const createMissingHospitalDocuments = async () => {
    try {
        console.log('🔧 Creating missing hospital documents...');

        // Get all existing hospital documents
        const existingSnapshot = await getDocs(collection(db, 'hospitals'));
        const existingIds = new Set(existingSnapshot.docs.map(doc => doc.id));
        console.log('📋 Existing hospital IDs:', Array.from(existingIds));

        // Known hospital IDs that should exist
        const expectedHospitalIds = ['HOSP_20260122_001', 'HOSP_20260203_001', 'HOSP_20260204_001'];
        const missingIds = expectedHospitalIds.filter(id => !existingIds.has(id));
        console.log('🔍 Missing hospital IDs:', missingIds);

        const createdHospitals = [];

        for (const hospitalId of missingIds) {
            console.log(`🏥 Creating hospital document for: ${hospitalId}`);

            // Create hospital document with default data
            const hospitalData = {
                hospitalId: hospitalId,
                name: `Hospital ${hospitalId}`,
                email: `${hospitalId.toLowerCase()}@hospital.com`,
                contact: '1234567890',
                address: 'Hospital Address',
                city: 'Hospital City',
                state: 'Hospital State',
                logoUrl: '',
                subscription: {
                    plan: 'YEARLY',
                    amount: 10000,
                    startDate: new Date().toISOString(),
                    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'ACTIVE'
                },
                isActive: true,
                createdAt: new Date().toISOString(),
                createdBy: 'super-admin',
                updatedAt: new Date().toISOString()
            };

            await setDoc(doc(db, 'hospitals', hospitalId), hospitalData);
            console.log('✅ Created hospital document:', hospitalId);

            createdHospitals.push({
                id: hospitalId,
                name: hospitalData.name,
                success: true
            });
        }

        console.log('🎉 Created missing hospital documents:', createdHospitals);
        return createdHospitals;

    } catch (error) {
        console.error('❌ Error creating missing hospital documents:', error);
        throw error;
    }
};

/**
 * Test function to debug Firestore directly
 */
export const debugFirestore = async () => {
    try {
        console.log('🔍 DEBUG: Testing Firestore directly...');

        // Test 1: Get collection reference
        const hospitalsCollection = collection(db, 'hospitals');
        console.log('📋 Collection reference:', hospitalsCollection.path);

        // Test 2: Get all documents
        const snapshot = await getDocs(hospitalsCollection);
        console.log('📋 Snapshot size:', snapshot.size);
        console.log('📋 Snapshot docs:', snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() })));

        // Test 3: Check each document
        snapshot.forEach((doc) => {
            console.log(`🏥 Document ${doc.id}:`, doc.data());
        });

        return snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }));
    } catch (error) {
        console.error('❌ DEBUG error:', error);
        throw error;
    }
};

/**
 * Get all hospitals - FIXED VERSION
 */
export const getAllHospitals = async () => {
    try {
        console.log('🔍 Getting all hospitals...');

        // Get all hospital documents directly
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitals = [];

        // Process each hospital document
        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalId = hospitalDoc.id;
            const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));

            if (hospitalInfoDoc.exists()) {
                hospitals.push({ id: hospitalId, ...hospitalInfoDoc.data() });
            }
        }

        // Sort by createdAt descending
        return hospitals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (error) {
        console.error('Get all hospitals error:', error);
        throw error;
    }
};

/**
 * Fix hospital data structure (for hospitals with old structure)
 */
export const fixHospitalStructure = async (hospitalId) => {
    try {
        console.log('🔧 Fixing hospital structure for:', hospitalId);

        // Get the current hospital document
        const hospitalDoc = await getDoc(doc(db, 'hospitals', hospitalId));

        if (!hospitalDoc.exists()) {
            console.log('❌ Hospital not found:', hospitalId);
            return false;
        }

        const currentData = hospitalDoc.data();
        console.log('📋 Current hospital data:', currentData);

        // Check if it's the old structure (has adminEmail but no name)
        if (currentData.adminEmail && !currentData.name) {
            console.log('🔄 Converting old structure to new structure...');

            // Create the new structure
            const newStructure = {
                // Keep existing admin fields
                adminEmail: currentData.adminEmail,
                adminName: currentData.adminName,
                adminContact: currentData.adminContact,

                // Add missing hospital fields
                hospitalId: hospitalId,
                name: currentData.adminName || 'Unknown Hospital',
                email: currentData.adminEmail || '',
                contact: currentData.adminContact || '',
                address: currentData.address || '',
                city: currentData.city || '',
                state: currentData.state || '',
                subscription: {
                    plan: 'YEARLY',
                    amount: 10000,
                    startDate: currentData.createdAt || new Date().toISOString(),
                    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'ACTIVE'
                },
                isActive: true,
                createdAt: currentData.createdAt || new Date().toISOString(),
                createdBy: currentData.createdBy || 'super-admin'
            };

            // Update the document with new structure
            await updateDoc(doc(db, 'hospitals', hospitalId), newStructure);

            console.log('✅ Hospital structure fixed successfully !');
            return true;
        } else {
            console.log('✅ Hospital already has correct structure');
            return false;
        }
    } catch (error) {
        console.error('❌ Error fixing hospital structure:', error);
        throw error;
    }
};


/**
 * Get hospital by ID
 */
export const getHospitalById = async (hospitalId) => {
    try {
        const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
        if (hospitalInfoDoc.exists()) {
            return { id: hospitalId, ...hospitalInfoDoc.data() };
        }
        return null;
    } catch (error) {
        console.error('❌ Get hospital error:', error);
        throw error;
    }
};

/**
 * Update hospital information
 */
export const updateHospital = async (hospitalId, updates) => {
    try {
        const hospitalInfoRef = doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data');
        await updateDoc(hospitalInfoRef, {
            ...updates,
            updatedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Update hospital error:', error);
        throw error;
    }
};

/**
 * Update hospital subscription
 */
export const updateSubscription = async (hospitalId, subscriptionData) => {
    try {
        const hospitalInfoRef = doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data');
        await updateDoc(hospitalInfoRef, {
            subscription: subscriptionData,
            updatedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Update subscription error:', error);
        throw error;
    }
};

/**
 * Toggle hospital active status
 */
export const toggleHospitalStatus = async (hospitalId, isActive) => {
    try {
        const hospitalInfoRef = doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data');
        await updateDoc(hospitalInfoRef, {
            isActive,
            updatedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Toggle hospital status error:', error);
        throw error;
    }
};

/**
 * Get hospitals by status
 */
export const getHospitalsByStatus = async (status) => {
    try {
        // Since we moved to subcollections, we can use collectionGroup query
        // But 'hospitalInfo' might be too generic if used elsewhere. 
        // Safer to fetch all and filter for now, or ensure index exists for collection group.

        // fetching all and filtering client side for now to avoid index complexity during migration
        // In production with many hospitals, a collection group index on 'hospitalInfo' status field is better.
        const hospitals = await getAllHospitals();
        return hospitals.filter(h => h.subscription?.status === status);
    } catch (error) {
        console.error('Get hospitals by status error:', error);
        throw error;
    }
};

/**
 * Restructure all hospitals to have consistent schema
 */
export const restructureAllHospitals = async () => {
    try {
        console.log('🔧 Starting hospital schema restructure...');

        // Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        console.log('📋 Found hospital documents:', hospitalsSnapshot.docs.length);

        const restructureResults = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalId = hospitalDoc.id;
            console.log(`🔄 Restructuring hospital: ${hospitalId}`);

            const mainData = hospitalDoc.data();
            console.log('📋 Main document data:', mainData);

            // Try to get data from subcollection
            const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
            const subcollectionData = hospitalInfoDoc.exists() ? hospitalInfoDoc.data() : {};
            console.log('📋 Subcollection data:', subcollectionData);

            // Create the new consistent structure
            const newStructure = {
                // Basic hospital info
                hospitalId: hospitalId,
                name: subcollectionData.name || mainData.name || mainData.adminName || 'Unknown Hospital',
                email: subcollectionData.email || mainData.email || mainData.adminEmail || '',
                contact: subcollectionData.contact || mainData.contact || mainData.adminContact || '',
                address: subcollectionData.address || mainData.address || '',
                city: subcollectionData.city || mainData.city || '',
                state: subcollectionData.state || mainData.state || '',
                logoUrl: subcollectionData.logoUrl || mainData.logoUrl || '',

                // Subscription info
                subscription: {
                    plan: 'YEARLY',
                    amount: 10000,
                    startDate: subcollectionData.createdAt || mainData.createdAt || new Date().toISOString(),
                    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'ACTIVE'
                },

                // Status and metadata
                isActive: subcollectionData.isActive !== undefined ? subcollectionData.isActive :
                    mainData.isActive !== undefined ? mainData.isActive : true,
                createdAt: subcollectionData.createdAt || mainData.createdAt || new Date().toISOString(),
                createdBy: subcollectionData.createdBy || mainData.createdBy || 'super-admin',
                updatedAt: new Date().toISOString()
            };

            // Update the main document with new structure
            await updateDoc(doc(db, 'hospitals', hospitalId), newStructure);

            console.log('✅ Restructured hospital:', newStructure.name);
            restructureResults.push({
                id: hospitalId,
                name: newStructure.name,
                success: true
            });
        }

        console.log('🎉 All hospitals restructured successfully!');
        return restructureResults;

    } catch (error) {
        console.error('❌ Error restructuring hospitals:', error);
        throw error;
    }
};

/**
 * Fetch all hospital details from database - comprehensive view
 */
export const fetchAllHospitalDetails = async () => {
    try {
        console.log('🔍 Fetching all hospital details from database...');

        // Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        console.log('📋 Total hospital documents found:', hospitalsSnapshot.docs.length);

        const allHospitalDetails = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalId = hospitalDoc.id;
            const mainData = hospitalDoc.data();

            console.log(`\n🏥 ========== HOSPITAL: ${hospitalId} ==========`);
            console.log('📋 Main Document Data:', mainData);

            // Check subcollections
            const subcollections = [];

            // Check hospitalInfo subcollection
            try {
                const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
                if (hospitalInfoDoc.exists()) {
                    const subData = hospitalInfoDoc.data();
                    console.log('📋 HospitalInfo Subcollection:', subData);
                    subcollections.push({ name: 'hospitalInfo', data: subData });
                } else {
                    console.log('📋 HospitalInfo Subcollection: NOT FOUND');
                }
            } catch (error) {
                console.log('📋 HospitalInfo Subcollection: ERROR -', error.message);
            }

            // Check adminInfo subcollection
            try {
                const adminInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'));
                if (adminInfoDoc.exists()) {
                    const subData = adminInfoDoc.data();
                    console.log('📋 AdminInfo Subcollection:', subData);
                    subcollections.push({ name: 'adminInfo', data: subData });
                } else {
                    console.log('📋 AdminInfo Subcollection: NOT FOUND');
                }
            } catch (error) {
                console.log('📋 AdminInfo Subcollection: ERROR -', error.message);
            }

            // Compile complete hospital information
            const completeInfo = {
                hospitalId: hospitalId,
                mainDocument: mainData,
                subcollections: subcollections,
                summary: {
                    hasMainData: Object.keys(mainData).length > 0,
                    hasSubcollections: subcollections.length > 0,
                    hasName: !!(mainData.name || mainData.adminName),
                    hasEmail: !!(mainData.email || mainData.adminEmail),
                    hasContact: !!(mainData.contact || mainData.adminContact),
                    hasSubscription: !!mainData.subscription,
                    isActive: mainData.isActive !== undefined ? mainData.isActive : 'unknown'
                }
            };

            allHospitalDetails.push(completeInfo);
            console.log('📊 Summary:', completeInfo.summary);
            console.log(`🏥 ========== END: ${hospitalId} ==========\\n`);
        }

        // Overall summary
        console.log('\\n🎯 ========== OVERALL SUMMARY ==========');
        console.log(`📊 Total Hospitals: ${allHospitalDetails.length}`);
        console.log(`📊 Hospitals with Main Data: ${allHospitalDetails.filter(h => h.summary.hasMainData).length}`);
        console.log(`📊 Hospitals with Subcollections: ${allHospitalDetails.filter(h => h.summary.hasSubcollections).length}`);
        console.log(`📊 Hospitals with Names: ${allHospitalDetails.filter(h => h.summary.hasName).length}`);
        console.log(`📊 Hospitals with Emails: ${allHospitalDetails.filter(h => h.summary.hasEmail).length}`);
        console.log(`📊 Hospitals with Contacts: ${allHospitalDetails.filter(h => h.summary.hasContact).length}`);
        console.log(`📊 Hospitals with Subscriptions: ${allHospitalDetails.filter(h => h.summary.hasSubscription).length}`);
        console.log('🎯 ========== END SUMMARY ==========');

        return allHospitalDetails;

    } catch (error) {
        console.error('❌ Error fetching hospital details:', error);
        throw error;
    }
};

/**
 * Quick fix for hospital details - update with realistic information
 */
export const quickFixHospitalDetails = async () => {
    try {
        console.log('🔧 Quick fixing hospital details...');

        const hospitalUpdates = [
            {
                id: 'HOSP_20260122_001',
                name: 'Med Cure Hospital',
                email: 'medcure@hospital.com',
                contact: '7845121245',
                address: 'Beedbypass, Beed',
                city: 'Beed',
                state: 'Maharashtra'
            },
            {
                id: 'HOSP_20260203_001',
                name: 'City Medical Center',
                email: 'citymedical@hospital.com',
                contact: '9876543210',
                address: '123 Main Street, Andheri',
                city: 'Mumbai',
                state: 'Maharashtra'
            },
            {
                id: 'HOSP_20260204_001',
                name: 'Global Health Hospital',
                email: 'globalhealth@hospital.com',
                contact: '9876543211',
                address: '456 Park Avenue, Connaught Place',
                city: 'New Delhi',
                state: 'Delhi'
            }
        ];

        const updatedHospitals = [];

        for (const hospital of hospitalUpdates) {
            console.log(`🏥 Updating hospital: ${hospital.id}`);

            try {
                // Get current hospital document
                const hospitalDoc = await getDoc(doc(db, 'hospitals', hospital.id));

                if (hospitalDoc.exists()) {
                    const currentData = hospitalDoc.data();

                    // Update with new information
                    const updatedData = {
                        ...currentData,
                        name: hospital.name,
                        email: hospital.email,
                        contact: hospital.contact,
                        address: hospital.address,
                        city: hospital.city,
                        state: hospital.state,
                        updatedAt: new Date().toISOString()
                    };

                    await updateDoc(doc(db, 'hospitals', hospital.id), updatedData);
                    console.log('✅ Updated hospital:', hospital.name);

                    updatedHospitals.push({
                        id: hospital.id,
                        name: hospital.name,
                        success: true
                    });
                } else {
                    console.log('❌ Hospital not found:', hospital.id);
                    updatedHospitals.push({
                        id: hospital.id,
                        name: hospital.name,
                        success: false,
                        error: 'Hospital not found'
                    });
                }
            } catch (error) {
                console.error(`❌ Failed to update ${hospital.id}:`, error);
                updatedHospitals.push({
                    id: hospital.id,
                    name: hospital.name,
                    success: false,
                    error: error.message
                });
            }
        }

        console.log('🎉 Hospital details updated:', updatedHospitals);
        return updatedHospitals;

    } catch (error) {
        console.error('❌ Error updating hospital details:', error);
        throw error;
    }
};

/**
 * Get deleted hospitals (for audit trail)
 */
export const getDeletedHospitals = async () => {
    try {
        console.log('📋 Getting deleted hospitals...');

        // For now, we'll return an empty array since we don't track deleted hospitals
        // In a real system, you might have a separate collection or field to track deleted hospitals
        // This function can be extended later to show audit trail

        // You could implement this by:
        // 1. Creating a separate 'deleted_hospitals' collection
        // 2. Adding a 'deletedAt' field to hospital documents
        // 3. Using Firebase Firestore's change tracking

        console.log('📋 No deleted hospitals found (audit trail not implemented)');
        return [];

    } catch (error) {
        console.error('❌ Error getting deleted hospitals:', error);
        throw error;
    }
};

/**
 * Get hospital activity history
 */
export const getHospitalActivityHistory = async () => {
    try {
        console.log('📋 Getting hospital activity history...');

        // Get all hospitals
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitals = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalData = hospitalDoc.data();
            const hospitalId = hospitalDoc.id;

            // Determine hospital status
            let status = 'active';
            let statusColor = 'green';
            let statusIcon = 'CheckCircle';

            if (hospitalData.isActive === false) {
                status = 'inactive';
                statusColor = 'red';
                statusIcon = 'XCircle';
            } else if (hospitalData.subscription) {
                const endDate = new Date(hospitalData.subscription.endDate);
                if (endDate < new Date()) {
                    status = 'expired';
                    statusColor = 'orange';
                    statusIcon = 'AlertTriangle';
                }
            }

            hospitals.push({
                id: hospitalId,
                name: hospitalData.name || hospitalData.adminName || `Hospital ${hospitalId}`,
                email: hospitalData.email || hospitalData.adminEmail || '',
                status: status,
                statusColor: statusColor,
                statusIcon: statusIcon,
                createdAt: hospitalData.createdAt || new Date().toISOString(),
                lastActivity: hospitalData.updatedAt || hospitalData.createdAt || new Date().toISOString(),
                subscription: hospitalData.subscription || null,
                isActive: hospitalData.isActive !== false
            });
        }

        // Sort by last activity (most recent first)
        hospitals.sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));

        console.log('📋 Activity history loaded:', hospitals.length, 'hospitals');
        return hospitals;

    } catch (error) {
        console.error('❌ Error getting activity history:', error);
        throw error;
    }
};

/**
 * Fix existing hospitals - create main documents from subcollections
 */
export const fixExistingHospitals = async () => {
    try {
        console.log('🔧 Fixing existing hospitals...');

        // Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitalIds = hospitalsSnapshot.docs.map(doc => doc.id);

        console.log('📋 Found hospital IDs:', hospitalIds);

        let fixedCount = 0;

        for (const hospitalId of hospitalIds) {
            console.log(`🏥 Processing hospital: ${hospitalId}`);

            // Check if main document exists and has proper data
            const mainDoc = await getDoc(doc(db, 'hospitals', hospitalId));
            const mainData = mainDoc.data() || {};

            // If main document is empty or missing key fields, fix it
            if (!mainData.name || !mainData.email) {
                console.log(`📋 Main document incomplete for ${hospitalId}, fixing...`);

                // Get data from subcollection
                const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
                const adminInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'));

                if (hospitalInfoDoc.exists()) {
                    const hospitalData = hospitalInfoDoc.data();
                    const adminData = adminInfoDoc.exists() ? adminInfoDoc.data() : {};

                    // Create proper main document
                    const mainHospitalDoc = {
                        ...hospitalData,
                        adminName: adminData.name || '',
                        adminEmail: adminData.email || '',
                        adminContact: adminData.contact || '',
                        isActive: true,
                        createdAt: hospitalData.createdAt || new Date().toISOString()
                    };

                    await setDoc(doc(db, 'hospitals', hospitalId), mainHospitalDoc);
                    console.log(`✅ Fixed hospital: ${hospitalId}`);
                    console.log(`📋 New main document:`, mainHospitalDoc);
                    fixedCount++;
                }
            } else {
                console.log(`✅ Hospital ${hospitalId} already has proper main document`);
                console.log(`📋 Main document data:`, mainData);
            }
        }

        console.log(`🎉 Fixed ${fixedCount} hospitals!`);
        return fixedCount;

    } catch (error) {
        console.error('❌ Error fixing hospitals:', error);
        throw error;
    }
};

/**
 * Complete Database Fix - Standardize all hospital data
 */
export const fixDatabaseStructure = async () => {
    try {
        console.log('🔧 Starting complete database structure fix...');

        // Get all hospital documents
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        console.log('📋 Found hospital documents:', hospitalsSnapshot.docs.length);

        let fixedCount = 0;
        const results = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalId = hospitalDoc.id;
            console.log(`🔄 Processing hospital: ${hospitalId}`);

            const mainData = hospitalDoc.data();
            console.log('📋 Current main document data:', mainData);

            // Check if main document has required fields
            if (!mainData.name || !mainData.email) {
                console.log(`📋 Main document incomplete for ${hospitalId}, fixing...`);

                // Get data from subcollection if available
                const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
                const adminInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'));

                const hospitalData = hospitalInfoDoc.exists() ? hospitalInfoDoc.data() : {};
                const adminData = adminInfoDoc.exists() ? adminInfoDoc.data() : {};

                // Create proper main document with all required fields
                const standardizedData = {
                    id: hospitalId,
                    name: hospitalData.name || mainData.name || adminData.name || `Hospital ${hospitalId}`,
                    email: hospitalData.email || mainData.email || adminData.email || '',
                    contact: hospitalData.contact || mainData.contact || adminData.contact || '',
                    address: hospitalData.address || mainData.address || '',
                    city: hospitalData.city || mainData.city || '',
                    state: hospitalData.state || mainData.state || '',
                    pincode: hospitalData.pincode || mainData.pincode || '',
                    logo: hospitalData.logo || mainData.logo || '',
                    subscription: {
                        plan: 'YEARLY',
                        amount: 10000,
                        startDate: hospitalData.createdAt || mainData.createdAt || new Date().toISOString(),
                        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                        status: 'ACTIVE'
                    },
                    subscriptionAmount: 10000,
                    subscriptionStatus: 'ACTIVE',
                    subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    adminName: adminData.name || '',
                    adminEmail: adminData.email || '',
                    adminContact: adminData.contact || '',
                    isActive: true,
                    createdAt: hospitalData.createdAt || mainData.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                // Update main document
                await setDoc(doc(db, 'hospitals', hospitalId), standardizedData);
                console.log(`✅ Fixed hospital: ${standardizedData.name}`);

                fixedCount++;
                results.push({
                    id: hospitalId,
                    name: standardizedData.name,
                    status: 'fixed'
                });
            } else {
                console.log(`✅ Hospital ${hospitalId} already has proper structure`);
                results.push({
                    id: hospitalId,
                    name: mainData.name,
                    status: 'ok'
                });
            }
        }

        console.log(`🎉 Database structure fixed! ${fixedCount} hospitals updated.`);
        return {
            total: hospitalsSnapshot.docs.length,
            fixed: fixedCount,
            results: results
        };

    } catch (error) {
        console.error('❌ Error fixing database structure:', error);
        throw error;
    }
};

/**
 * Get all hospitals for dashboard display
 */
export const getAllHospitalsForDashboard = async () => {
    try {
        console.log('📊 Fetching all hospitals for dashboard...');

        // Get all hospital documents from main collection
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitals = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalData = hospitalDoc.data();

            // Only include hospitals with proper data
            if (hospitalData.name && hospitalData.email) {
                hospitals.push({
                    id: hospitalDoc.id,
                    ...hospitalData
                });
            }
        }

        console.log(`📋 Found ${hospitals.length} hospitals for dashboard`);
        return hospitals;

    } catch (error) {
        console.error('❌ Error fetching hospitals for dashboard:', error);
        return [];
    }
};

/**
 * Get dashboard statistics - EMERGENCY FIX VERSION
 */
export const getDashboardStats = async () => {
    try {
        // Direct simple approach - count documents directly
        const hospitalsSnapshot = await getDocs(collection(db, 'hospitals'));
        const hospitalCount = hospitalsSnapshot.docs.length;

        // Calculate revenue based on actual active hospitals with subscriptions
        let totalRevenue = 0;
        let activeSubscriptions = 0;
        let expiringSoon = [];

        for (const hospitalDoc of hospitalsSnapshot.docs) {
            const hospitalData = hospitalDoc.data();

            // Check if hospital is active and has subscription
            if (hospitalData.isActive !== false) { // Default to true if not specified
                activeSubscriptions++;
                const subscriptionAmount = hospitalData.subscription?.amount || 10000;
                totalRevenue += subscriptionAmount;

                // Check if expiring soon (within 30 days)
                if (hospitalData.subscription?.endDate) {
                    const endDate = new Date(hospitalData.subscription.endDate);
                    const today = new Date();
                    const daysUntilExpiry = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));

                    if (daysUntilExpiry > 0 && daysUntilExpiry <= 30) {
                        expiringSoon.push({
                            id: hospitalDoc.id,
                            name: hospitalData.name || hospitalData.adminName || `Hospital ${hospitalDoc.id}`,
                            daysRemaining: daysUntilExpiry
                        });
                    }
                }
            }
        }

        // Simple stats based on actual count
        const stats = {
            totalHospitals: hospitalCount,
            activeSubscriptions: activeSubscriptions,
            expiredSubscriptions: hospitalCount - activeSubscriptions,
            expiringSoon: expiringSoon,
            totalRevenue: totalRevenue
        };

        return stats;
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        // Return default stats on error
        return {
            totalHospitals: 0,
            activeSubscriptions: 0,
            expiredSubscriptions: 0,
            expiringSoon: [],
            totalRevenue: 0
        };
    }
};

/**
 * Check if hospital email or contact already exists
 */
export const checkHospitalUniqueness = async (email, contact) => {
    try {
        // This is expensive with the new structure without a specialized index or lookup collection.
        // For now, we'll iterate. Optimization: Create a separate 'taken_emails'/'taken_contacts' collection later.

        const hospitals = await getAllHospitals();

        const emailExists = hospitals.some(h => h.email === email);
        if (emailExists) return { unique: false, field: 'email' };

        const contactExists = hospitals.some(h => h.contact === contact);
        if (contactExists) return { unique: false, field: 'contact' };

        return { unique: true };
    } catch (error) {
        console.error('Check uniqueness error:', error);
        throw error;
    }
};
