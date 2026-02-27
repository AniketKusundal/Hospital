import { initializeApp, getApp, deleteApp } from 'firebase/app';
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updatePassword,
    sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

/**
 * Sign in with email and password
 */
export const loginUser = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Fetch user profile from Firestore
        const userProfile = await getUserProfile(user.uid);

        if (!userProfile) {
            throw new Error('User profile not found');
        }

        // Check subscription status for non-super-admin users
        if (userProfile.role !== 'SUPER_ADMIN' && userProfile.hospitalId) {
            const canAccess = await checkHospitalAccess(userProfile.hospitalId);
            if (!canAccess) {
                await signOut(auth);
                throw new Error('Subscription expired. Please contact administrator.');
            }
        }

        return { user, profile: userProfile };
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
};

/**
 * Create a new user account (for hospital admins)
 * Uses a secondary app instance to prevent logging out the current user
 */
export const createUserAccount = async (email, password, profileData) => {
    let secondaryApp;
    try {
        // Create a secondary app instance to create user without logging out current user
        const config = getApp().options;
        const secondaryAppName = `secondaryApp-${Date.now()}`;
        secondaryApp = initializeApp(config, secondaryAppName);
        const secondaryAuth = getAuth(secondaryApp);

        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const user = userCredential.user;

        // Create user profile in Firestore (using main db instance)
        await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: email,
            ...profileData,
            createdAt: new Date().toISOString(),
        });

        // Sign out from secondary app
        await signOut(secondaryAuth);

        return user;
    } catch (error) {
        console.error('Create user error:', error);
        throw error;
    } finally {
        if (secondaryApp) {
            try {
                await deleteApp(secondaryApp);
            } catch (e) {
                console.error('Error deleting secondary app:', e);
            }
        }
    }
};

/**
 * Get user profile from Firestore
 */
export const getUserProfile = async (uid) => {
    try {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
            return userDoc.data();
        }
        return null;
    } catch (error) {
        console.error('Get user profile error:', error);
        throw error;
    }
};

/**
 * Check if hospital has active subscription
 */
export const checkHospitalAccess = async (hospitalId) => {
    try {
        const hospitalDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
        if (!hospitalDoc.exists()) {
            return false;
        }

        const hospital = hospitalDoc.data();
        const endDate = new Date(hospital.subscription.endDate);
        const now = new Date();

        return hospital.isActive && endDate > now && hospital.subscription.status === 'ACTIVE';
    } catch (error) {
        console.error('Check hospital access error:', error);
        return false;
    }
};

/**
 * Sign out current user
 */
export const logoutUser = async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error('Logout error:', error);
        throw error;
    }
};

/**
 * Listen to auth state changes
 */
export const onAuthChange = (callback) => {
    return onAuthStateChanged(auth, callback);
};

/**
 * Update user password
 */
export const updateUserPassword = async (user, newPassword) => {
    try {
        await updatePassword(user, newPassword);
    } catch (error) {
        console.error('Update password error:', error);
        throw error;
    }
};
/**
 * Send password reset email
 */
export const resetUserPassword = async (email) => {
    try {
        await sendPasswordResetEmail(auth, email);
    } catch (error) {
        console.error('Reset password error:', error);
        throw error;
    }
};
/**
 * Check if a user account with this email already exists
 */
export const checkAccountUniqueness = async (email) => {
    try {
        const q = query(collection(db, 'users'), where('email', '==', email));
        const snap = await getDocs(q);
        return snap.empty;
    } catch (error) {
        console.error('Check account uniqueness error:', error);
        throw error;
    }
};
