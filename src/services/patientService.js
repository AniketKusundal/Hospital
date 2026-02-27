import {
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
    doc,
    deleteDoc,
    getDoc,
    updateDoc
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { getBedByPatientId, releaseBed } from './bedService';

// Helper to get collection reference
const getCollectionRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/patients`);

/**
 * Upload patient photo to Firebase Storage
 * Returns the download URL
 */
export const uploadPatientPhoto = async (file, patientName, hospitalId) => {
    try {
        // Create a unique file path: hospitals/{hospitalId}/patients/{timestamp}_{filename}
        const timestamp = Date.now();
        const safeName = patientName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const filename = `${timestamp}_${safeName}`;
        const storageRef = ref(storage, `hospitals/${hospitalId}/patients/${filename}`);

        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        return downloadURL;
    } catch (error) {
        console.error('Error uploading patient photo:', error);

        // Handle specific CORS errors
        if (error.code === 'storage/unauthorized' || error.message.includes('CORS')) {
            console.warn('CORS error - this may need to be configured in Firebase Console');
            throw new Error('Unable to upload photo due to CORS restrictions. Please contact support.');
        }

        throw error;
    }
};

/**
 * Admit a new patient
 */
export const admitPatient = async (patientData) => {
    try {
        const { hospitalId } = patientData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        // Generate a simple unique Patient ID (PID)
        const pid = `P-${Date.now().toString().slice(-6)}`;

        const docRef = await addDoc(getCollectionRef(hospitalId), {
            ...patientData,
            pid,
            status: 'ADMITTED',
            admissionDate: serverTimestamp(),
            createdAt: serverTimestamp(),
            isActive: true
        });

        return { id: docRef.id, pid, ...patientData };
    } catch (error) {
        console.error('Error Admitting Patient:', error);
        throw error;
    }
};

/**
 * Get all patients for a hospital
 */
export const getPatients = async (hospitalId) => {
    try {
        // Path is already scoped to hospital, so no need for where clause on hospitalId
        const q = query(
            getCollectionRef(hospitalId)
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error Getting Patients:', error);
        throw error;
    }
};

/**
 * Get a single patient by ID
 * Note: We now need hospitalId to construct path, OR we can use collectionGroup if we don't know hospitalId
 * Assuming we have hospitalId available in context where this is called.
 * If not, we might need to pass it.
 */
export const getPatientById = async (hospitalId, patientId) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/patients`, patientId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            throw new Error("Patient not found");
        }
    } catch (error) {
        console.error('Error getting patient:', error);
        throw error;
    }
};

/**
 * Update patient details
 */
export const updatePatient = async (hospitalId, patientId, updateData) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/patients`, patientId);
        await updateDoc(docRef, {
            ...updateData,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating patient:', error);
        throw error;
    }
};

/**
 * Delete a patient
 */
export const deletePatient = async (hospitalId, patientId) => {
    try {
        await deleteDoc(doc(db, `hospitals/${hospitalId}/patients`, patientId));
    } catch (error) {
        console.error('Error deleting patient:', error);
        throw error;
    }
};

/**
 * Discharge a patient
 */
export const dischargePatient = async (hospitalId, patientId) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/patients`, patientId);
        await updateDoc(docRef, {
            status: 'DISCHARGED',
            dischargeDate: serverTimestamp(),
            isActive: false,
            updatedAt: serverTimestamp()
        });

        // Release the bed associated with this patient
        try {
            const bed = await getBedByPatientId(hospitalId, patientId);
            if (bed && bed.id) {
                await releaseBed(hospitalId, bed.id);
            }
        } catch (bedError) {
            console.error('Error releasing bed during discharge:', bedError);
            // We don't throw here to avoid blocking discharge if bed release fails
        }
    } catch (error) {
        console.error('Error discharging patient:', error);
        throw error;
    }
};
