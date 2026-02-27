import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CheckCircle, XCircle, AlertTriangle, Plus, IndianRupee, TrendingUp, RefreshCw } from 'lucide-react';
import { getDashboardStats, getAllHospitalsForDashboard, fixDatabaseStructure } from '../../services/hospitalService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/dateUtils';

// Compact StatCard Component with Hover Effects
const StatCard = ({ title, value, icon: Icon, color }) => {
    return (
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-600">{title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                </div>
                <div className={`p-3 rounded-lg ${
                    color === 'blue' ? 'bg-blue-100 text-blue-600' :
                    color === 'green' ? 'bg-green-100 text-green-600' :
                    color === 'red' ? 'bg-red-100 text-red-600' :
                    'bg-purple-100 text-purple-600'
                }`}>
                    <Icon className="w-6 h-6" />
                </div>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            setRefreshing(true);
            const data = await getDashboardStats();
            
            // If no hospitals found, run complete database fix
            if (data.totalHospitals === 0) {
                console.log('🔧 No hospitals found, running complete database fix...');
                try {
                    const fixResult = await fixDatabaseStructure();
                    console.log('🔧 Database fix result:', fixResult);
                    
                    if (fixResult.fixed > 0) {
                        console.log(`✅ Fixed ${fixResult.fixed} hospitals, reloading stats...`);
                        const newData = await getDashboardStats();
                        setStats(newData);
                        
                        // Load hospitals after fixing
                        const hospitalsData = await getAllHospitalsForDashboard();
                        setHospitals(hospitalsData);
                    } else {
                        setStats(data);
                        setHospitals([]);
                    }
                } catch (fixError) {
                    console.error('Failed to fix database:', fixError);
                    setStats(data);
                    setHospitals([]);
                }
            } else {
                setStats(data);
                // Load hospitals when stats are loaded
                const hospitalsData = await getAllHospitalsForDashboard();
                setHospitals(hospitalsData);
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-gray-500 font-medium animate-pulse">Loading dashboard...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6">
            {/* Header */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 mb-2">Super Admin Dashboard</h1>
                        <p className="text-gray-600">Manage your hospital network efficiently</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={loadStats}
                            disabled={refreshing}
                            className="p-2.5 text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Refresh data"
                        >
                            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <Button
                            variant="primary"
                            onClick={() => navigate('/super-admin/hospitals/create')}
                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all px-4 py-2 rounded-xl font-semibold text-sm"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Create Hospital
                        </Button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Total hospitals"
                        value={stats?.totalHospitals || 0}
                        icon={Building2}
                        color="blue"
                    />
                    <StatCard
                        title="Active subscriptions"
                        value={stats?.activeSubscriptions || 0}
                        icon={CheckCircle}
                        color="green"
                    />
                    <StatCard
                        title="Expired subscriptions"
                        value={stats?.expiredSubscriptions || 0}
                        icon={XCircle}
                        color="red"
                    />
                    <StatCard
                        title="Total revenue"
                        value={`₹${(stats?.totalRevenue || 0).toLocaleString('en-IN')}`}
                        icon={IndianRupee}
                        color="purple"
                    />
                </div>

                {/* Hospitals List */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-900">Recent Hospitals</h2>
                            <button
                                onClick={() => navigate('/super-admin/hospitals')}
                                className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                            >
                                View All →
                            </button>
                        </div>
                    </div>
                    <div className="divide-y divide-gray-200">
                        {hospitals.length > 0 ? (
                            hospitals.slice(0, 5).map((hospital) => (
                                <div key={hospital.id} className="p-4 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                                    <Building2 className="w-5 h-5 text-blue-600" />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-gray-900">{hospital.name}</h3>
                                                    <p className="text-sm text-gray-500">{hospital.email}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-sm font-medium text-gray-900">
                                                    ₹{(hospital.subscription?.amount || 10000).toLocaleString('en-IN')}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {hospital.isActive !== false ? 'Active' : 'Inactive'}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => navigate(`/super-admin/hospitals/${hospital.id}`)}
                                                className="text-blue-600 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg transition-colors"
                                            >
                                                <TrendingUp className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center">
                                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Building2 className="w-6 h-6 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">No hospitals found</h3>
                                <p className="text-gray-500 mb-4">Get started by creating your first hospital</p>
                                <Button
                                    variant="primary"
                                    onClick={() => navigate('/super-admin/hospitals/create')}
                                    className="bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Create Hospital
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Expiring Soon Alert */}
                {stats?.expiringSoon && stats.expiringSoon.length > 0 && (
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-5 hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                <AlertTriangle className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-amber-900 mb-1">
                                    Subscriptions expiring soon
                                </h3>
                                <div className="space-y-2">
                                    {stats.expiringSoon.map((hospital, index) => (
                                        <div key={hospital.id} className="flex items-center justify-between bg-white rounded-lg p-3">
                                            <div>
                                                <p className="font-semibold text-amber-900">{hospital.name}</p>
                                                <p className="text-sm text-amber-700">{hospital.id}</p>
                                            </div>
                                            <Badge variant="warning" className="font-bold">
                                                {hospital.daysRemaining} days
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Quick Actions & System Info */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Quick Actions */}
                    <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 hover:shadow-lg transition-shadow">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                <TrendingUp className="w-4 h-4 text-white" />
                            </div>
                            Quick actions
                        </h3>
                        <div className="space-y-3">
                            <button
                                onClick={() => navigate('/super-admin/hospitals/create')}
                                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg hover:from-blue-100 hover:to-indigo-100 hover:shadow-md hover:-translate-y-0.5 transition-all group text-left"
                            >
                                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Plus className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">Create new hospital</p>
                                    <p className="text-xs text-gray-500">Add a new hospital to the system</p>
                                </div>
                            </button>
                            <button
                                onClick={() => navigate('/super-admin/hospitals')}
                                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg hover:from-purple-100 hover:to-pink-100 hover:shadow-md hover:-translate-y-0.5 transition-all group text-left"
                            >
                                <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Building2 className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors">View all hospitals</p>
                                    <p className="text-xs text-gray-500">Manage existing hospitals</p>  
                                </div>
                            </button>
                        </div>
                    </Card>

                    {/* System Info */}
                    <Card className="p-6 bg-gradient-to-br from-slate-50 to-gray-50 hover:shadow-lg transition-shadow">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <div className="w-8 h-8 bg-slate-600 rounded-lg flex items-center justify-center">
                                <Building2 className="w-4 h-4 text-white" />
                            </div>
                            System information
                        </h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                                <span className="text-sm text-gray-600 font-medium">Platform</span>
                                <span className="font-semibold text-gray-900">Hospital OS SaaS</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                                <span className="text-sm text-gray-600 font-medium">Version</span>
                                <span className="font-semibold text-gray-900">1.0.0</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                                <span className="text-sm text-gray-600 font-medium">Subscription Model</span>
                                <span className="font-semibold text-gray-900">Yearly</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-sm text-gray-600 font-medium">Pricing</span>
                                <span className="font-bold text-lg text-blue-600">₹10,000/year</span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
