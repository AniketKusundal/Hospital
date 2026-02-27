import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Button from '../components/common/Button';

const Unauthorized = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="text-center max-w-md">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-6">
                    <ShieldAlert className="w-10 h-10 text-red-600" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-4">Access Denied</h1>
                <p className="text-gray-600 mb-8">
                    You don't have permission to access this page. Please contact your administrator if you believe this is an error.
                </p>
                <div className="flex gap-4 justify-center">
                    <Button variant="secondary" onClick={() => navigate(-1)}>
                        Go Back
                    </Button>
                    <Button variant="primary" onClick={() => navigate('/super-admin/login')}>
                        Login
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default Unauthorized;
