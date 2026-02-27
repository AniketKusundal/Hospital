import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, UserCog, Stethoscope, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { loginUser } from '../services/authService';

const LoginLanding = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('admin'); // 'admin' or 'reception'
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });

    const handleChange = (e) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const result = await loginUser(formData.email, formData.password);
            const role = result.profile.role;

            // Security Check: Ensure user is logging into the correct panel
            if (activeTab === 'admin' && role !== 'HOSPITAL_ADMIN') {
                throw new Error('Invalid role. This login is for Hospital Admins only.');
            }
            if (activeTab === 'reception' && role !== 'RECEPTIONIST') {
                throw new Error('Invalid role. This login is for Receptionists only.');
            }
            if (role === 'SUPER_ADMIN') {
                throw new Error('Super Admins must login via the dedicated portal.');
            }

            // Redirect based on role
            if (role === 'HOSPITAL_ADMIN') {
                navigate('/admin/dashboard');
            } else if (role === 'RECEPTIONIST') {
                navigate('/reception/dashboard');
            }
        } catch (err) {
            console.error('Login error:', err);
            // Customize error messages
            if (err.code === 'auth/invalid-credential') {
                setError('Invalid email or password.');
            } else if (err.message.includes('Subscription expired') || err.message.includes('subscription')) {
                setError('🚫 Your hospital\'s subscription has ended. Access is currently unavailable. Please contact your hospital administrator to renew the subscription.');
            } else {
                setError(err.message || 'Failed to login. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
            {/* Left Side - Branding & Info */}
            <div className={`w-full md:w-1/2 bg-blue-600 text-white p-8 md:p-12 flex flex-col justify-between relative overflow-hidden transition-all duration-300 ease-in-out ${activeTab ? 'min-h-[300px]' : 'min-h-screen'}`}>
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8 md:mb-12">
                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                            <Building2 className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight">Hospital OS</h1>
                    </div>

                    <div className="space-y-6 max-w-lg hidden md:block">
                        <h2 className="text-4xl md:text-5xl font-bold leading-tight">
                            Manage your hospital with confidence.
                        </h2>
                        <p className="text-blue-100 text-lg leading-relaxed">
                            The complete solution for modern healthcare facilities. Streamline operations,
                            manage patients, and improved care delivery properly.
                        </p>
                    </div>
                    {/* Mobile only short text */}
                    <div className="md:hidden">
                        <h2 className="text-2xl font-bold leading-tight">
                            Welcome Back
                        </h2>
                        <p className="text-blue-100 mt-2">
                            Sign in to continue to your dashboard.
                        </p>
                    </div>
                </div>

                {/* Decorative Circles */}
                <div className="absolute -top-20 -right-20 w-80 h-80 bg-blue-500 rounded-full blur-3xl opacity-50"></div>
                <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-500 rounded-full blur-3xl opacity-50"></div>

                <div className="relative z-10 mt-12 text-blue-100 text-sm hidden md:block">
                    <p>© 2026 Hospital OS Inc.</p>
                    <div className="mt-4 pt-4 border-t border-blue-500/50">
                        <p className="text-blue-300 text-[10px] font-bold uppercase tracking-tighter">Developed By</p>
                        <p className="text-white font-bold text-sm tracking-tight">Sandhya Softtech Pvt Ltd</p>
                        <p className="text-blue-300 text-[10px] font-medium tracking-widest uppercase">Ambajogai</p>
                    </div>
                </div>
            </div>

            {/* Right Side - Login Forms */}
            <div className="w-full md:w-1/2 bg-white p-6 md:p-12 flex items-center justify-center -mt-8 md:mt-0 rounded-t-3xl md:rounded-none z-20 shadow-xl md:shadow-none">
                <div className="w-full max-w-md space-y-8">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
                        <p className="text-gray-500 mt-2">Please login to your account</p>
                    </div>

                    {/* Role Tabs */}
                    <div className="flex p-1 bg-gray-100 rounded-xl">
                        <button
                            onClick={() => setActiveTab('admin')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${activeTab === 'admin'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <UserCog className="w-4 h-4" />
                            Hospital admin
                        </button>
                        <button
                            onClick={() => setActiveTab('reception')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${activeTab === 'reception'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <Stethoscope className="w-4 h-4" />
                            Receptionist
                        </button>
                    </div>

                    {/* Login Form */}
                    <div className="bg-white">
                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-red-800">{error}</p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <Input
                                label="Email address"
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder={activeTab === 'admin' ? "admin@hospital.com" : "reception@hospital.com"}
                                required
                                autoFocus
                            />

                            <div className="space-y-1">
                                <Input
                                    label="Password"
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="••••••••"
                                    required
                                />
                                <div className="flex justify-end">
                                    <button type="button" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                                        Forgot password?
                                    </button>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full py-2.5"
                                loading={loading}
                                disabled={loading}
                            >
                                {loading ? 'Signing in...' : 'Sign in'}
                                {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
                            </Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginLanding;
