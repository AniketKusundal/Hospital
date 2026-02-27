import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { getHospitalById } from '../services/hospitalService';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';

const HospitalContext = createContext(null);

export const useHospital = () => {
    const context = useContext(HospitalContext);
    if (!context) {
        throw new Error('useHospital must be used within HospitalProvider');
    }
    return context;
};

export const HospitalProvider = ({ children }) => {
    const { userProfile } = useAuth();
    const [currentHospital, setCurrentHospital] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        let unsubscribe;

        const loadHospitalData = async () => {
            if (userProfile?.hospitalId) {
                setLoading(true);
                try {
                    // Real-time listener pointing to new nested structure
                    const hospitalInfoRef = doc(db, `hospitals/${userProfile.hospitalId}/hospitalInfo`, 'data');

                    unsubscribe = onSnapshot(hospitalInfoRef, (docSnap) => {
                        if (docSnap.exists()) {
                            // We need to ensure both ID and hospitalId are preserved
                            const data = {
                                id: userProfile.hospitalId,
                                hospitalId: userProfile.hospitalId, // Add this for employee services
                                ...docSnap.data()
                            };
                            setCurrentHospital(data);
                        } else {
                            setError('Hospital data not found');
                            setCurrentHospital(null);
                        }
                        setLoading(false);
                    }, (err) => {
                        console.error('Error listening to hospital data:', err);
                        setError(err.message);
                        setLoading(false);
                    });

                } catch (err) {
                    console.error('Error setting up hospital listener:', err);
                    setError(err.message);
                    setLoading(false);
                }
            } else {
                setCurrentHospital(null);
                setLoading(false);
            }
        };

        loadHospitalData();

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [userProfile?.hospitalId]);

    const value = {
        currentHospital,
        loading,
        error,
        // Helper to check if subscription is valid
        isSubscriptionActive: currentHospital?.subscription?.status === 'ACTIVE',
        refreshHospital: async () => {
            if (userProfile?.hospitalId) {
                const data = await getHospitalById(userProfile.hospitalId);
                setCurrentHospital(data);
            }
        }
    };

    return (
        <HospitalContext.Provider value={value}>
            {children}
        </HospitalContext.Provider>
    );
};