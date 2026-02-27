import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, IndianRupee, Mail, Phone, MapPin, CheckCircle, XCircle, RefreshCw, Shield, AlertTriangle } from 'lucide-react';
import { getHospitalById, updateSubscription, toggleHospitalStatus } from '../../services/hospitalService';
import { calculateEndDate, formatDate, formatDateForInput, getDaysRemaining } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';

const HospitalDetails = () => {
    const { hospitalId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [hospital, setHospital] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showRenewModal, setShowRenewModal] = useState(false);
    const [showExtendModal, setShowExtendModal] = useState(false);
    const [renewLoading, setRenewLoading] = useState(false);
    const [extendDays, setExtendDays] = useState(30);
    const [successMessage, setSuccessMessage] = useState(location.state?.message || '');

    useEffect(() => {
        loadHospital();
    }, [hospitalId]);

    useEffect(() => {
        if (successMessage) {
            const timer = setTimeout(() => setSuccessMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [successMessage]);

    const loadHospital = async () => {
        try {
            console.log('🔍 Loading hospital details for ID:', hospitalId);
            const data = await getHospitalById(hospitalId);
            console.log('📋 Hospital data received:', data);
            setHospital(data);
        } catch (error) {
            console.error('❌ Error loading hospital:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRenewSubscription = async () => {
        setRenewLoading(true);
        try {
            const startDate = new Date();
            const endDate = calculateEndDate(startDate);

            await updateSubscription(hospitalId, {
                plan: 'YEARLY',
                amount: 10000,
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                status: 'ACTIVE',
            });

            setSuccessMessage('Subscription renewed successfully!');
            setShowRenewModal(false);
            loadHospital();
        } catch (error) {
            console.error('Error renewing subscription:', error);
            alert('Failed to renew subscription');
        } finally {
            setRenewLoading(false);
        }
    };

    const handleExtendSubscription = async () => {
        setRenewLoading(true);
        try {
            const currentEndDate = hasSubscription ? new Date(hospital.subscription.endDate) : new Date();
            const newEndDate = new Date(currentEndDate);
            newEndDate.setDate(newEndDate.getDate() + parseInt(extendDays));

            await updateSubscription(hospitalId, {
                plan: hasSubscription ? hospital.subscription.plan : 'YEARLY',
                amount: hasSubscription ? hospital.subscription.amount : 10000,
                startDate: hasSubscription ? hospital.subscription.startDate : new Date().toISOString(),
                endDate: newEndDate.toISOString(),
                status: 'ACTIVE',
            });

            setSuccessMessage(`Subscription extended by ${extendDays} days!`);
            setShowExtendModal(false);
            loadHospital();
        } catch (error) {
            console.error('Error extending subscription:', error);
            alert('Failed to extend subscription');
        } finally {
            setRenewLoading(false);
        }
    };

    const handleToggleStatus = async () => {
        const newStatus = !hospital.isActive;
        const confirmMessage = newStatus
            ? 'Are you sure you want to activate this hospital?'
            : 'Are you sure you want to deactivate this hospital? Hospital users will not be able to log in.';

        if (!confirm(confirmMessage)) return;

        try {
            await toggleHospitalStatus(hospitalId, newStatus);
            setSuccessMessage(`Hospital ${newStatus ? 'activated' : 'deactivated'} successfully!`);
            loadHospital();
        } catch (error) {
            console.error('Error toggling hospital status:', error);
            alert('Failed to update hospital status');
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-gray-500 font-medium animate-pulse">Loading hospital details...</p>
            </div>
        );
    }

    if (!hospital) {
        return (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-200">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Building2 className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Hospital not found</h3>
                <p className="text-gray-500 mb-4">Hospital ID: {hospitalId}</p>
                <p className="text-gray-400 text-sm mb-6">This might be a data structure issue. Please check the console for details.</p>
                <Button variant="primary" onClick={() => navigate('/super-admin/hospitals')}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Hospitals
                </Button>
            </div>
        );
    }

    // Handle missing subscription data
    const hasSubscription = hospital && hospital.subscription && hospital.subscription.endDate;
    const isExpired = hasSubscription ? new Date(hospital.subscription.endDate) < new Date() : false;
    const daysRemaining = hasSubscription ? getDaysRemaining(hospital.subscription.endDate) : 0;

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Back Button */}
            <Button
                variant="ghost"
                onClick={() => navigate('/super-admin/hospitals')}
                className="hover:bg-gray-100 transition-colors"
            >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Hospitals
            </Button>

            {/* Hero Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>

                <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        {hospital.logoUrl ? (
                            <img
                                src={hospital.logoUrl}
                                alt={hospital.name}
                                className="w-20 h-20 rounded-xl object-cover border-4 border-white/20 shadow-xl"
                            />
                        ) : (
                            <div className="w-20 h-20 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center border-4 border-white/20">
                                <Building2 className="w-10 h-10 text-white" />
                            </div>
                        )}
                        <div>
                            <h1 className="text-3xl font-black tracking-tight">{hospital.name}</h1>
                            <p className="text-blue-100 font-mono text-sm mt-1">{hospital.hospitalId}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        {hospital.isActive ? (
                            <Badge variant="success" className="bg-white/20 text-white border-white/30 font-bold backdrop-blur">
                                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                                Active
                            </Badge>
                        ) : (
                            <Badge variant="danger" className="bg-white/20 text-white border-white/30 font-bold backdrop-blur">
                                <XCircle className="w-3.5 h-3.5 mr-1" />
                                Inactive
                            </Badge>
                        )}
                    </div>
                </div>
            </div>

            {/* Success Message */}
            {successMessage && (
                <div className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-emerald-900 font-semibold">{successMessage}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Hospital Information */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Contact Info Card */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                <Building2 className="w-5 h-5 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Hospital information</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <MapPin className="w-4 h-4 text-blue-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500 font-semibold tracking-wide">Address</p>
                                    <p className="font-semibold text-gray-900 mt-0.5">{hospital.address}</p>
                                    <p className="text-sm text-gray-600">{hospital.city}, {hospital.state}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Phone className="w-4 h-4 text-green-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500 font-semibold tracking-wide">Contact</p>
                                    <p className="font-semibold text-gray-900 mt-0.5">{hospital.contact}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Mail className="w-4 h-4 text-purple-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500 font-semibold tracking-wide">Email</p>
                                    <p className="font-semibold text-gray-900 mt-0.5 truncate">{hospital.email}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Calendar className="w-4 h-4 text-orange-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500 font-semibold tracking-wide">Created on</p>
                                    <p className="font-semibold text-gray-900 mt-0.5">{formatDate(hospital.createdAt)}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Subscription Details Card */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                                <Shield className="w-5 h-5 text-indigo-600" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Subscription details</h3>
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
                                <span className="text-sm text-gray-700 font-medium">Plan</span>
                                <span className="font-bold text-blue-600 capitalize">
                                    {hasSubscription ? hospital.subscription.plan.toLowerCase() : 'yearly'}
                                </span>
                            </div>

                            <div className="flex justify-between items-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-100">
                                <span className="text-sm text-gray-700 font-medium">Amount</span>
                                <span className="font-bold text-green-600 flex items-center">
                                    <IndianRupee className="w-4 h-4" />
                                    {hasSubscription ? hospital.subscription.amount.toLocaleString('en-IN') : '10,000'}
                                </span>
                            </div>

                            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                                <span className="text-sm text-gray-700 font-medium">Start Date</span>
                                <span className="font-semibold text-gray-900">
                                    {hasSubscription ? formatDate(hospital.subscription.startDate) : formatDate(new Date())}
                                </span>
                            </div>

                            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                                <span className="text-sm text-gray-700 font-medium">End Date</span>
                                <span className="font-semibold text-gray-900">
                                    {hasSubscription ? formatDate(hospital.subscription.endDate) : formatDate(new Date())}
                                </span>
                            </div>

                            <div className="flex justify-between items-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-100">
                                <span className="text-sm text-gray-700 font-medium">Status</span>
                                <span>
                                    {isExpired ? (
                                        <Badge variant="danger" className="font-bold">Expired</Badge>
                                    ) : daysRemaining <= 30 ? (
                                        <Badge variant="warning" className="font-bold">Expiring Soon ({daysRemaining} days)</Badge>
                                    ) : (
                                        <Badge variant="success" className="font-bold">Active ({daysRemaining} days left)</Badge>
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions Sidebar */}
                <div className="space-y-6">
                    {/* Actions Card */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <RefreshCw className="w-4 h-4 text-blue-600" />
                            </div>
                            Quick actions
                        </h3>
                        <div className="space-y-3">
                            <button
                                onClick={() => setShowRenewModal(true)}
                                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg hover:from-blue-100 hover:to-indigo-100 hover:shadow-md hover:-translate-y-0.5 transition-all group text-left"
                            >
                                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <RefreshCw className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">Renew subscription</p>
                                    <p className="text-xs text-gray-500">Start a new yearly plan</p>
                                </div>
                            </button>

                            <button
                                onClick={() => setShowExtendModal(true)}
                                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg hover:from-purple-100 hover:to-pink-100 hover:shadow-md hover:-translate-y-0.5 transition-all group text-left"
                            >
                                <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Calendar className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors">Extend subscription</p>
                                    <p className="text-xs text-gray-500">Add days to current plan</p>
                                </div>
                            </button>

                            <button
                                onClick={handleToggleStatus}
                                className={`w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r ${hospital.isActive
                                    ? 'from-red-50 to-rose-50 border-red-200 hover:from-red-100 hover:to-rose-100'
                                    : 'from-green-50 to-emerald-50 border-green-200 hover:from-green-100 hover:to-emerald-100'
                                    } border rounded-lg hover:shadow-md hover:-translate-y-0.5 transition-all group text-left`}
                            >
                                <div className={`w-10 h-10 ${hospital.isActive ? 'bg-red-600' : 'bg-green-600'} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    {hospital.isActive ? (
                                        <XCircle className="w-5 h-5 text-white" />
                                    ) : (
                                        <CheckCircle className="w-5 h-5 text-white" />
                                    )}
                                </div>
                                <div>
                                    <p className={`font-semibold text-gray-900 group-hover:${hospital.isActive ? 'text-red-600' : 'text-green-600'} transition-colors`}>
                                        {hospital.isActive ? 'Deactivate hospital' : 'Activate hospital'}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {hospital.isActive ? 'Disable user access' : 'Enable user access'}
                                    </p>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Alert */}
                    {isExpired && (
                        <div className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-xl p-5 hover:shadow-md transition-shadow">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <AlertTriangle className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <p className="font-bold text-red-900 mb-1">Subscription expired</p>
                                    <p className="text-sm text-red-700">
                                        Hospital users cannot log in. Renew subscription to restore access.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Renew Modal */}
            <Modal
                isOpen={showRenewModal}
                onClose={() => setShowRenewModal(false)}
                title="Renew subscription"
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        This will create a new yearly subscription starting today.
                    </p>

                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 space-y-2">
                        <div className="flex justify-between">
                            <span className="text-gray-700 font-medium">Plan</span>
                            <span className="font-bold text-blue-600">Yearly</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-700 font-medium">Amount</span>
                            <span className="font-bold text-blue-600">₹10,000</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-700 font-medium">Start Date</span>
                            <span className="font-semibold text-gray-900">{formatDate(new Date())}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-700 font-medium">End Date</span>
                            <span className="font-semibold text-gray-900">{formatDate(calculateEndDate(new Date()))}</span>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <Button
                            variant="secondary"
                            className="flex-1"
                            onClick={() => setShowRenewModal(false)}
                            disabled={renewLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            className="flex-1 bg-blue-600 hover:bg-blue-700"
                            onClick={handleRenewSubscription}
                            loading={renewLoading}
                        >
                            Confirm renewal
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Extend Modal */}
            <Modal
                isOpen={showExtendModal}
                onClose={() => setShowExtendModal(false)}
                title="Extend subscription"
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Extend the current subscription by adding days to the end date.
                    </p>

                    <Input
                        label="Number of Days"
                        type="number"
                        value={extendDays}
                        onChange={(e) => setExtendDays(e.target.value)}
                        min="1"
                        placeholder="30"
                    />

                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4">
                        <p className="text-sm text-purple-800">
                            New end date will be:{' '}
                            <span className="font-bold">
                                {formatDate(new Date((hasSubscription ? new Date(hospital.subscription.endDate) : new Date()).getTime() + extendDays * 24 * 60 * 60 * 1000))}
                            </span>
                        </p>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <Button
                            variant="secondary"
                            className="flex-1"
                            onClick={() => setShowExtendModal(false)}
                            disabled={renewLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            className="flex-1 bg-purple-600 hover:bg-purple-700"
                            onClick={handleExtendSubscription}
                            loading={renewLoading}
                        >
                            Extend subscription
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default HospitalDetails;
