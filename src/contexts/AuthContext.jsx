import { createContext, useContext, useState, useEffect } from 'react';
import { onAuthChange, getUserProfile, logoutUser } from '../services/authService';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthChange(async (user) => {
            if (user) {
                try {
                    const profile = await getUserProfile(user.uid);
                    setCurrentUser(user);
                    setUserProfile(profile);
                } catch (error) {
                    console.error('Error fetching user profile:', error);
                    setCurrentUser(null);
                    setUserProfile(null);
                }
            } else {
                setCurrentUser(null);
                setUserProfile(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const logout = async () => {
        try {
            await logoutUser();
            setCurrentUser(null);
            setUserProfile(null);
        } catch (error) {
            console.error('Logout error:', error);
            throw error;
        }
    };

    const value = {
        currentUser,
        userProfile,
        loading,
        logout,
        isSuperAdmin: userProfile?.role === 'SUPER_ADMIN',
        isHospitalAdmin: userProfile?.role === 'HOSPITAL_ADMIN',
        isReceptionist: userProfile?.role === 'RECEPTIONIST',
        hospitalId: userProfile?.hospitalId || null,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
