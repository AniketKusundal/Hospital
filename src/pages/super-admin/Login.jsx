import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, AlertCircle } from 'lucide-react';
import { loginUser } from '../../services/authService';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const SuperAdminLogin = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const { profile } = await loginUser(formData.email, formData.password);

            if (profile.role !== 'SUPER_ADMIN') {
                setError('Access denied. Super Admin credentials required.');
                setLoading(false);
                return;
            }

            navigate('/super-admin');
        } catch (err) {
            console.error('Login error:', err);
            setError(err.message || 'Invalid email or password');
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center p-4 relative bg-cover bg-center bg-no-repeat"
            style={{
                backgroundImage: "url('https://img.freepik.com/free-photo/medicine-blue-background-flat-lay_23-2149341573.jpg')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
            }}
        >
            {/* Dark overlay for better text readability */}
            <div className="absolute inset-0 bg-blue-900/70"></div>

            {/* Content */}
            <div className="w-full max-w-md relative z-10">
                {/* Logo & Title */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-lg mb-4">
                        <Shield className="w-8 h-8 text-blue-600" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Hospital OS</h1>
                    <p className="text-blue-100">Super Admin Panel</p>
                </div>

                {/* Login Card */}
                <div className="bg-white rounded-lg shadow-2xl p-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Sign In</h2>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-red-800">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <Input
                            label="Email Address"
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="admin@hospitalos.com"
                            required
                        />

                        <Input
                            label="Password"
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="••••••••"
                            required
                        />

                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full"
                            loading={loading}
                            disabled={loading}
                        >
                            Sign In
                        </Button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <p className="text-xs text-gray-500 text-center">
                            This is a restricted area. Only authorized Super Admins can access this panel.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center mt-6 space-y-2">
                    <p className="text-blue-100 text-sm">
                        © 2026 Hospital OS. All rights reserved.
                    </p>
                    <div className="bg-white/10 backdrop-blur-md rounded-lg p-2 inline-block border border-white/10">
                        <p className="text-blue-200 text-[10px] font-bold uppercase tracking-tighter">Developed By</p>
                        <p className="text-white text-xs font-black tracking-wide">Sandhya Softtech Pvt Ltd, Ambajogai</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminLogin;
