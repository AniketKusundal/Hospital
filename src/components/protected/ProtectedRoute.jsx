import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ allowedRoles = [] }) => {
    const { currentUser, userProfile, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                    <p className="mt-2 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    if (!currentUser || !userProfile) {
        // If this route is for super admin, redirect to super admin login
        // Otherwise redirect to main landing page for hospital staff
        const redirectPath = allowedRoles.includes('SUPER_ADMIN')
            ? '/super-admin/login'
            : '/';
        return <Navigate to={redirectPath} replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(userProfile.role)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
