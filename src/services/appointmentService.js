import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    query,
    where,
    orderBy,
    serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

const getAppointmentsRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/appointments`);
const getVisitsRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/visits`);
const getAdmissionsRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/admissions`);

/**
 * Create a new appointment
 */
export const createAppointment = async (appointmentData) => {
    try {
        const { hospitalId } = appointmentData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getAppointmentsRef(hospitalId), {
            ...appointmentData,
            status: 'SCHEDULED', // SCHEDULED, COMPLETED, CANCELLED, NO_SHOW
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
        return { id: docRef.id, ...appointmentData };
    } catch (error) {
        console.error('Error creating appointment:', error);
        throw error;
    }
};

/**
 * Get appointments for a specific hospital (optional date filter)
 */
export const getAppointments = async (hospitalId, dateString = null) => {
    try {
        let q;

        if (dateString) {
            // Query for specific date
            q = query(
                getAppointmentsRef(hospitalId),
                where('appointmentDate', '==', dateString)
            );
        } else {
            // Query for all appointments
            q = query(
                getAppointmentsRef(hospitalId)
            );
        }

        const querySnapshot = await getDocs(q);
        const docs = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Sort by appointmentDate and timeSlot client-side
        return docs.sort((a, b) => {
            const dateCompare = (a.appointmentDate || '').localeCompare(b.appointmentDate || '');
            if (dateCompare !== 0) return dateCompare;
            return (a.timeSlot || '').localeCompare(b.timeSlot || '');
        });
    } catch (error) {
        console.error('Error fetching appointments:', error);
        throw error;
    }
};

/**
 * Update appointment status
 */
export const updateAppointmentStatus = async (hospitalId, appointmentId, status) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/appointments`, appointmentId);
        await updateDoc(docRef, {
            status,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating appointment status:', error);
        throw error;
    }
};

// --- VISITS (OPD) ---

export const createVisit = async (visitData) => {
    try {
        const { hospitalId } = visitData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getVisitsRef(hospitalId), {
            ...visitData,
            status: 'WAITING', // WAITING, IN_PROGRESS, COMPLETED
            checkInTime: serverTimestamp()
        });
        return { id: docRef.id, ...visitData };
    } catch (error) {
        console.error('Error creating visit:', error);
        throw error;
    }
};

export const getDailyVisits = async (hospitalId, dateString) => {
    try {
        // Visits usually queried by exact date
        const q = query(
            getVisitsRef(hospitalId),
            where('visitDate', '==', dateString),
            orderBy('checkInTime', 'asc')
        );

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching visits:', error);
        throw error;
    }
};

// --- ADMISSIONS (IPD) ---

export const createAdmission = async (admissionData) => {
    try {
        const { hospitalId } = admissionData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getAdmissionsRef(hospitalId), {
            ...admissionData,
            status: 'ADMITTED', // ADMITTED, DISCHARGED
            admissionDate: admissionData.admissionDate || new Date().toISOString().split('T')[0],
            createdAt: serverTimestamp()
        });
        return { id: docRef.id, ...admissionData };
    } catch (error) {
        console.error('Error creating admission:', error);
        throw error;
    }
};

export const getAdmissions = async (hospitalId) => {
    try {
        // Get all admissions for stats
        const q = query(
            getAdmissionsRef(hospitalId),
            orderBy('createdAt', 'desc')
        );

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error fetching admissions:', error);
        throw error; // Propagate error or handle gracefully
    }
};
