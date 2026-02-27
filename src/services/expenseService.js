import {
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
    doc,
    deleteDoc,
    updateDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';

const getExpensesRef = (hospitalId) => collection(db, `hospitals/${hospitalId}/expenses`);

/**
 * Add a new expense
 */
export const addExpense = async (expenseData) => {
    try {
        const { hospitalId } = expenseData;
        if (!hospitalId) throw new Error('Hospital ID is required');

        const docRef = await addDoc(getExpensesRef(hospitalId), {
            ...expenseData,
            createdAt: serverTimestamp(),
            date: expenseData.date ? new Date(expenseData.date) : new Date()
        });
        return { id: docRef.id, ...expenseData };
    } catch (error) {
        console.error('Error adding expense:', error);
        throw error;
    }
};

/**
 * Get all expenses for a hospital
 */
export const getExpenses = async (hospitalId) => {
    try {
        const q = query(
            getExpensesRef(hospitalId)
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Error getting expenses:', error);
        throw error;
    }
};

/**
 * Delete an expense
 */
export const deleteExpense = async (hospitalId, id) => {
    try {
        await deleteDoc(doc(db, `hospitals/${hospitalId}/expenses`, id));
    } catch (error) {
        console.error('Error deleting expense:', error);
        throw error;
    }
};

/**
 * Update an expense
 */
export const updateExpense = async (hospitalId, id, updateData) => {
    try {
        const docRef = doc(db, `hospitals/${hospitalId}/expenses`, id);
        await updateDoc(docRef, {
            ...updateData,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        console.error('Error updating expense:', error);
        throw error;
    }
};
