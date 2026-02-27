import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, LogOut, Clock } from 'lucide-react';
import Button from './Button';

const SubscriptionEnded = ({ reason = 'Inactive' }) => {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [countdown, setCountdown] = useState(60);

    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleLogout();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden text-center p-8">
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertTriangle className="w-10 h-10 text-red-600" />
                </div>

                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Access Revoked
                </h1>

                <p className="text-gray-500 mb-8">
                    {reason === 'expired'
                        ? "Your hospital's subscription has ended. Please renew to continue accessing the portal."
                        : "Your hospital account has been deactivated by the administrator."}
                </p>

                <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 mb-8 flex items-center justify-center gap-2 text-orange-800 font-medium">
                    <Clock className="w-5 h-5" />
                    <span>Auto-logout in {countdown}s</span>
                </div>

                <div className="space-y-3">
                    <Button
                        variant="primary"
                        onClick={() => window.location.href = 'mailto:support@hospitalos.com'}
                        className="w-full justify-center"
                    >
                        Contact Support
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                        className="w-full justify-center text-red-600 hover:bg-red-50 border-red-200"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out Now
                    </Button>
                </div>

                <p className="mt-8 text-xs text-gray-400">
                    Hospital OS • Security & Compliance
                </p>
            </div>
        </div>
    );
};

export default SubscriptionEnded;
