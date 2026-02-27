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
    serverTimestamp,
    orderBy
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createUserAccount } from './authService';

const getEmployeesRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/employees`);

/**
 * Check if employee email or contact already exists (excluding a specific ID for edits)
 * Note: Now we must pass hospitalId to check within hospital scope, 
 * OR we accept that we iterate if we want global uniqueness check which might not be needed anymore
 * But typically email should be unique globally for Auth. 
 * 'checkAccountUniqueness' in authService handles global auth email uniqueness.
 * Here we check within data.
 */
export const checkEmployeeUniqueness = async (hospitalId, email, contact, excludeId = null) => {
    try {
        let emailExists = false;
        let contactExists = false;

        const employeesRef = getEmployeesRef(hospitalId);

        // Check Email
        if (email) {
            const emailQuery = query(
                employeesRef,
                where('email', '==', email)
            );
            const emailSnapshot = await getDocs(emailQuery);
            emailExists = emailSnapshot.docs.some(doc => doc.id !== excludeId);
        }

        // Check Contact
        if (contact) {
            const contactQuery = query(
                employeesRef,
                where('contact', '==', contact)
            );
            const contactSnapshot = await getDocs(contactQuery);
            contactExists = contactSnapshot.docs.some(doc => doc.id !== excludeId);
        }

        return { emailExists, contactExists };
    } catch (error) {
        console.error('Check employee uniqueness error:', error);
        throw error;
    }
};

/**
 * Get all employees for a specific hospital
 */
export const getEmployees = async (hospitalId) => {
    try {
        const q = query(
            getEmployeesRef(hospitalId)
        );

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error getting employees:', error);
        throw error;
    }
};

/**
 * Get a single employee by ID
 */
export const getEmployeeById = async (hospitalId, id) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/employees`, id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            throw new Error("Employee not found");
        }
    } catch (error) {
        console.error('Error getting employee:', error);
        throw error;
    }
};

/**
 * Create a specialized receptionist with login access
 */
export const createReceptionist = async (employeeData, email, password) => {
    try {
        const { hospitalId } = employeeData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        // 1. Create Auth User & User Profile
        const user = await createUserAccount(email, password, {
            name: employeeData.name,
            role: 'RECEPTIONIST',
            hospitalId: employeeData.hospitalId,
            isActive: true
        });

        // 2. Create Employee Record linked to Auth User
        const docRef = await addDoc(getEmployeesRef(hospitalId), {
            ...employeeData,
            email,
            uid: user.uid, // Link to auth user
            role: 'RECEPTIONIST',
            createdAt: serverTimestamp(),
            isActive: true
        });

        return { id: docRef.id, ...employeeData };
    } catch (error) {
        console.error('Error creating receptionist:', error);
        throw error;
    }
};

/**
 * Create a regular staff member (Doctor, Nurse, Staff) - No Login
 */
export const createEmployee = async (employeeData) => {
    try {
        const { hospitalId } = employeeData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getEmployeesRef(hospitalId), {
            ...employeeData,
            createdAt: serverTimestamp(),
            isActive: true
        });

        return { id: docRef.id, ...employeeData };
    } catch (error) {
        console.error('Error creating employee:', error);
        throw error;
    }
};

/**
 * Update employee details
 */
export const updateEmployee = async (hospitalId, id, updateData) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/employees`, id);
        await updateDoc(docRef, {
            ...updateData,
            updatedAt: serverTimestamp()
        });
        return { id, ...updateData };
    } catch (error) {
        console.error('Error updating employee:', error);
        throw error;
    }
};

/**
 * Delete employee
 */
export const deleteEmployee = async (hospitalId, id) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/employees`, id);
        await deleteDoc(docRef);
    } catch (error) {
        console.error('Error deleting employee:', error);
        throw error;
    }
};

/**
 * Toggle employee active status
 */
export const toggleEmployeeStatus = async (hospitalId, employeeId, currentStatus) => {
    try {
        const employeeRef = doc(db, `hospitals/${hospitalId}/employees`, employeeId);
        await updateDoc(employeeRef, {
            isActive: !currentStatus
        });
    } catch (error) {
        console.error('Error toggling employee status:', error);
        throw error;
    }
};

/**
 * Create a new auth user and link it to an existing employee record
 * effectively "changing" the password by switching accounts
 */
export const reLinkEmployeeAccount = async (hospitalId, employeeId, newEmail, newPassword) => {
    try {
        // 1. Create NEW Auth User
        const user = await createUserAccount(newEmail, newPassword, {
            role: 'RECEPTIONIST', // Assumption: mainly used for receptionists
            // You might want to fetch the employee role to be safe, but for this task RECEPTIONIST is the target
            isActive: true
        });

        // 2. Update Existing Employee Document with NEW UID and Email
        const docRef = doc(db, `hospitals/${hospitalId}/employees`, employeeId);
        await updateDoc(docRef, {
            uid: user.uid,
            email: newEmail,
            updatedAt: serverTimestamp()
        });


        return user;
    } catch (error) {
        console.error('Error relinking employee:', error);
        throw error;
    }
};

