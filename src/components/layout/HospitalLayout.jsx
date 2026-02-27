import { Outlet, useNavigate } from 'react-router-dom';
import { useHospital } from '../../contexts/HospitalContext';
import { useAuth } from '../../contexts/AuthContext';
import {
    LayoutDashboard,
    Users,
    UserPlus,
    FileText,
    Settings,
    LogOut,
    Menu,
    X,
    Building2,
    Calendar,
    Stethoscope,
    Bed
} from 'lucide-react';
import SubscriptionEnded from '../common/SubscriptionEnded';
import SubscriptionExpiryNotification from '../common/SubscriptionExpiryNotification';
import { useSubscriptionNotification } from '../../hooks/useSubscriptionNotification';
import { useState } from 'react';

import { useLocation } from 'react-router-dom';

const HospitalLayout = () => {
    const { currentHospital, loading } = useHospital();
    const { logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Subscription expiry notification
    const {
        shouldShowNotification,
        daysRemaining,
        urgencyLevel,
        dismissNotification
    } = useSubscriptionNotification(currentHospital);

    // If loading, show nothing or spinner to prevent flash
    if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;

    // --- ENFORCEMENT CHECKS ---
    // Debug logging
    // console.log('HospitalLayout Debug:', { 
    //     isActive: currentHospital?.isActive, 
    //     subscription: currentHospital?.subscription 
    // });

    // 1. Check if hospital account is active
    if (currentHospital && currentHospital.isActive === false) {
        return <SubscriptionEnded reason="inactive" />;
    }

    // 2. Check if subscription is expired
    if (currentHospital?.subscription) {
        // Helper to safely get date from Firestore Timestamp or String
        const getDate = (dateVal) => {
            if (!dateVal) return null;
            if (typeof dateVal.toDate === 'function') {
                return dateVal.toDate();
            }
            return new Date(dateVal);
        };

        const endDate = getDate(currentHospital.subscription.endDate);
        const now = new Date();

        const isExpired = currentHospital.subscription.status !== 'ACTIVE' || (endDate && endDate < now);

        if (isExpired) {
            return <SubscriptionEnded reason="expired" />;
        }
    }
    // ---------------------------

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error('Failed to log out', error);
        }
    };

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
        { icon: Calendar, label: 'Appointments & Visits', path: '/admin/appointments' },
        { icon: Stethoscope, label: 'Doctors', path: '/admin/doctors' },
        { icon: UserPlus, label: 'New Admission', path: '/admin/patient/admission' },
        { icon: Users, label: 'Staff Management', path: '/admin/staff' },
        { icon: UserPlus, label: 'Patients', path: '/admin/patients' },
        { icon: Bed, label: 'Bed Management', path: '/admin/beds' },
        { icon: FileText, label: 'Expenses', path: '/admin/expenses' },
        { icon: UserPlus, label: 'Add Receptionist', path: '/admin/receptionist/create' },
        { icon: Settings, label: 'Hospital Profile', path: '/admin/profile' },
    ];

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    } print:hidden`}
            >
                <div className="flex flex-col h-full">
                    {/* Brand */}
                    <div className="h-16 flex items-center px-6 border-b border-gray-800 bg-blue-600">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-blue-600">
                                {currentHospital?.logoUrl ? (
                                    <img src={currentHospital.logoUrl} alt="Logo" className="w-full h-full object-cover rounded-lg" />
                                ) : (
                                    <Building2 className="w-5 h-5" />
                                )}
                            </div>
                            <div>
                                <h1 className="text-sm font-bold text-white leading-tight">
                                    {currentHospital?.name || 'Hospital Panel'}
                                </h1>
                                <p className="text-xs text-blue-100 opacity-90">Admin Console</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
                        {navItems.map((item) => {
                            const isActive = location.pathname.startsWith(item.path);
                            return (
                                <button
                                    key={item.path}
                                    onClick={() => {
                                        navigate(item.path);
                                        setSidebarOpen(false);
                                    }}
                                    className={`flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 group ${isActive
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                                        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                                        }`}
                                >
                                    <item.icon className={`w-5 h-5 mr-3 transition-colors ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-white'
                                        }`} />
                                    {item.label}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Footer */}
                    <div className="p-4 border-t border-gray-800">
                        <button
                            onClick={handleLogout}
                            className="flex items-center w-full px-4 py-2 text-sm font-medium text-gray-400 rounded-lg hover:bg-red-500/10 hover:text-red-400 transition-colors"
                        >
                            <LogOut className="w-5 h-5 mr-3" />
                            Sign Out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Mobile Header */}
                <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:hidden">
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-2 text-gray-600 rounded-lg hover:bg-gray-100"
                    >
                        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
                            {currentHospital?.name?.charAt(0) || 'H'}
                        </div>
                        <span className="font-semibold text-gray-900 truncate max-w-[150px]">
                            {currentHospital?.name || 'Hospital Admin'}
                        </span>
                    </div>
                    <div className="w-10" /> {/* Spacer */}
                </header>

                {/* Content Area */}
                <main className="flex-1 overflow-auto p-4 md:p-8 w-full max-w-[100vw]">
                    {/* Subscription Expiry Notification */}
                    {shouldShowNotification && (
                        <SubscriptionExpiryNotification
                            daysRemaining={daysRemaining}
                            urgencyLevel={urgencyLevel}
                            onDismiss={dismissNotification}
                        />
                    )}
                    <Outlet />
                </main>
            </div>

            {/* Overlay for mobile sidebar */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-sm md:hidden transition-opacity duration-300"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default HospitalLayout;
