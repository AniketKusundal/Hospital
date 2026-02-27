import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    getDoc,
    query,
    where,
    orderBy,
    serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Helper functions to get collection references
const getWardsRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/wards`);
const getBedsRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/beds`);

// ==================== WARD MANAGEMENT ====================

/**
 * Create a new ward
 */
export const createWard = async (hospitalId, wardData) => {
    try {
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getWardsRef(hospitalId), {
            name: wardData.name,
            type: wardData.type, // ICU, General, Private, Emergency
            floor: wardData.floor || 1,
            totalBeds: 0, // Will be updated as beds are added
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        return { id: docRef.id, ...wardData };
    } catch (error) {
        console.error('Error creating ward:', error);
        throw error;
    }
};

/**
 * Get all wards for a hospital
 */
export const getWards = async (hospitalId) => {
    try {
        if (!hospitalId) throw new Error('Hospital ID is required');

        const q = query(getWardsRef(hospitalId), orderBy('name', 'asc'));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching wards:', error);
        throw error;
    }
};

/**
 * Update ward details
 */
export const updateWard = async (hospitalId, wardId, updates) => {
    try {
        if (!hospitalId || !wardId) throw new Error('Hospital ID and Ward ID are required');

        const docRef = doc(db, `hospitals/${hospitalId}/wards`, wardId);
        await updateDoc(docRef, {
            ...updates,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating ward:', error);
        throw error;
    }
};

/**
 * Delete a ward (only if it has no beds)
 */
export const deleteWard = async (hospitalId, wardId) => {
    try {
        if (!hospitalId || !wardId) throw new Error('Hospital ID and Ward ID are required');

        // Check if ward has beds (using a simple query to avoid index requirements)
        const bedsRef = collection(db, `hospitals/${hospitalId}/beds`);
        const q = query(bedsRef, where('wardId', '==', wardId));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
            throw new Error('Cannot delete ward with existing beds. Please delete all beds first.');
        }

        const docRef = doc(db, `hospitals/${hospitalId}/wards`, wardId);
        await deleteDoc(docRef);
    } catch (error) {
        console.error('Error deleting ward:', error);
        throw error;
    }
};

// ==================== BED MANAGEMENT ====================

/**
 * Create a new bed in a ward
 */
export const createBed = async (hospitalId, wardId, bedData) => {
    try {
        if (!hospitalId || !wardId) throw new Error('Hospital ID and Ward ID are required');

        // Get ward details
        const wardDoc = await getDoc(doc(db, `hospitals/${hospitalId}/wards`, wardId));
        if (!wardDoc.exists()) {
            throw new Error('Ward not found');
        }
        const wardInfo = wardDoc.data();

        // Create bed with padded number for correct sorting
        const paddedBedNumber = bedData.bedNumber.toString().padStart(3, '0');

        const docRef = await addDoc(getBedsRef(hospitalId), {
            bedNumber: paddedBedNumber,
            originalBedNumber: bedData.bedNumber, // Store original display number
            wardId: wardId,
            wardName: wardInfo.name,
            wardType: wardInfo.type,
            status: 'Available', // Available, Occupied, Cleaning, Maintenance
            patientId: null,
            patientName: null,
            allocatedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        // Update ward's total bed count
        await updateDoc(doc(db, `hospitals/${hospitalId}/wards`, wardId), {
            totalBeds: (wardInfo.totalBeds || 0) + 1,
            updatedAt: serverTimestamp()
        });

        return { id: docRef.id, ...bedData };
    } catch (error) {
        console.error('Error creating bed:', error);
        throw error;
    }
};

/**
 * Get all beds in a specific ward
 */
export const getBeds = async (hospitalId, wardId) => {
    try {
        if (!hospitalId || !wardId) throw new Error('Hospital ID and Ward ID are required');

        const q = query(
            getBedsRef(hospitalId),
            where('wardId', '==', wardId),
            orderBy('bedNumber', 'asc')
        );
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching beds:', error);
        throw error;
    }
};

/**
 * Get all beds across all wards
 */
export const getAllBeds = async (hospitalId) => {
    try {
        if (!hospitalId) throw new Error('Hospital ID is required');

        const q = query(getBedsRef(hospitalId), orderBy('bedNumber', 'asc'));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching all beds:', error);
        throw error;
    }
};

/**
 * Get only available beds
 */
export const getAvailableBeds = async (hospitalId) => {
    try {
        if (!hospitalId) throw new Error('Hospital ID is required');

        const q = query(
            getBedsRef(hospitalId),
            where('status', '==', 'Available'),
            orderBy('bedNumber', 'asc')
        );
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching available beds:', error);
        throw error;
    }
};

/**
 * Allocate a bed to a patient
 */
export const allocateBed = async (hospitalId, bedId, patientId, patientName) => {
    try {
        if (!hospitalId || !bedId || !patientId) {
            throw new Error('Hospital ID, Bed ID, and Patient ID are required');
        }

        const bedRef = doc(db, `hospitals/${hospitalId}/beds`, bedId);
        const bedDoc = await getDoc(bedRef);

        if (!bedDoc.exists()) {
            throw new Error('Bed not found');
        }

        const bedData = bedDoc.data();
        if (bedData.status !== 'Available') {
            throw new Error(`Bed is not available. Current status: ${bedData.status}`);
        }

        await updateDoc(bedRef, {
            status: 'Occupied',
            patientId: patientId,
            patientName: patientName,
            allocatedAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        return { success: true, bedNumber: bedData.bedNumber };
    } catch (error) {
        console.error('Error allocating bed:', error);
        throw error;
    }
};

/**
 * Release a bed (mark as available)
 */
export const releaseBed = async (hospitalId, bedId) => {
    try {
        if (!hospitalId || !bedId) throw new Error('Hospital ID and Bed ID are required');

        const bedRef = doc(db, `hospitals/${hospitalId}/beds`, bedId);
        await updateDoc(bedRef, {
            status: 'Cleaning',
            patientId: null,
            patientName: null,
            allocatedAt: null,
            statusUpdatedAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        return { success: true };
    } catch (error) {
        console.error('Error releasing bed:', error);
        throw error;
    }
};

/**
 * Update bed status (Available, Occupied, Cleaning, Maintenance)
 */
export const updateBedStatus = async (hospitalId, bedId, status) => {
    try {
        if (!hospitalId || !bedId) throw new Error('Hospital ID and Bed ID are required');

        const validStatuses = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];
        if (!validStatuses.includes(status)) {
            throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
        }

        const bedRef = doc(db, `hospitals/${hospitalId}/beds`, bedId);
        await updateDoc(bedRef, {
            status: status,
            statusUpdatedAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        return { success: true };
    } catch (error) {
        console.error('Error updating bed status:', error);
        throw error;
    }
};

/**
 * Transfer patient from one bed to another
 */
export const transferBed = async (hospitalId, fromBedId, toBedId, patientId, patientName) => {
    try {
        if (!hospitalId || !fromBedId || !toBedId || !patientId) {
            throw new Error('All parameters are required for bed transfer');
        }

        // Release the old bed
        await releaseBed(hospitalId, fromBedId);

        // Allocate the new bed
        await allocateBed(hospitalId, toBedId, patientId, patientName);

        return { success: true };
    } catch (error) {
        console.error('Error transferring bed:', error);
        throw error;
    }
};

/**
 * Delete a bed (only if not occupied)
 */
export const deleteBed = async (hospitalId, bedId) => {
    try {
        if (!hospitalId || !bedId) throw new Error('Hospital ID and Bed ID are required');

        const bedRef = doc(db, `hospitals/${hospitalId}/beds`, bedId);
        const bedDoc = await getDoc(bedRef);

        if (!bedDoc.exists()) {
            throw new Error('Bed not found');
        }

        const bedData = bedDoc.data();
        if (bedData.status === 'Occupied') {
            throw new Error('Cannot delete an occupied bed. Please discharge the patient first.');
        }

        // Delete the bed
        await deleteDoc(bedRef);

        // Update ward's total bed count
        const wardRef = doc(db, `hospitals/${hospitalId}/wards`, bedData.wardId);
        const wardDoc = await getDoc(wardRef);
        if (wardDoc.exists()) {
            const wardInfo = wardDoc.data();
            await updateDoc(wardRef, {
                totalBeds: Math.max(0, (wardInfo.totalBeds || 1) - 1),
                updatedAt: serverTimestamp()
            });
        }

        return { success: true };
    } catch (error) {
        console.error('Error deleting bed:', error);
        throw error;
    }
};

/**
 * Get bed statistics for dashboard
 */
export const getBedStatistics = async (hospitalId) => {
    try {
        if (!hospitalId) throw new Error('Hospital ID is required');

        const allBeds = await getAllBeds(hospitalId);

        const stats = {
            total: allBeds.length,
            available: allBeds.filter(bed => bed.status === 'Available').length,
            occupied: allBeds.filter(bed => bed.status === 'Occupied').length,
            cleaning: allBeds.filter(bed => bed.status === 'Cleaning').length,
            maintenance: allBeds.filter(bed => bed.status === 'Maintenance').length,
            occupancyRate: 0
        };

        if (stats.total > 0) {
            stats.occupancyRate = ((stats.occupied / stats.total) * 100).toFixed(1);
        }

        return stats;
    } catch (error) {
        console.error('Error fetching bed statistics:', error);
        throw error;
    }
};

/**
 * Get bed by patient ID
 */
export const getBedByPatientId = async (hospitalId, patientId) => {
    try {
        if (!hospitalId || !patientId) throw new Error('Hospital ID and Patient ID are required');

        const q = query(
            getBedsRef(hospitalId),
            where('patientId', '==', patientId)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const bedDoc = querySnapshot.docs[0];
        return {
            id: bedDoc.id,
            ...bedDoc.data()
        };
    } catch (error) {
        console.error('Error fetching bed by patient ID:', error);
        throw error;
    }
};
