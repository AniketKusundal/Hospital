import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Clock, Mail, Calendar, Activity } from 'lucide-react';
import { getHospitalActivityHistory } from '../../services/hospitalService';
import { formatDate } from '../../utils/dateUtils';

const ActivityHistory = () => {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // all, active, inactive, expired

    useEffect(() => {
        loadActivityHistory();
    }, []);

    const loadActivityHistory = async () => {
        try {
            setLoading(true);
            const data = await getHospitalActivityHistory();
            setActivities(data);
        } catch (error) {
            console.error('Error loading activity history:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredActivities = activities.filter(activity => {
        if (filter === 'all') return true;
        return activity.status === filter;
    });

    const getStatusIcon = (status, icon) => {
        const icons = {
            CheckCircle: <CheckCircle className="w-4 h-4" />,
            XCircle: <XCircle className="w-4 h-4" />,
            AlertTriangle: <AlertTriangle className="w-4 h-4" />
        };
        return icons[icon] || <CheckCircle className="w-4 h-4" />;
    };

    const getStatusColor = (color) => {
        const colors = {
            green: 'text-green-600 bg-green-100 border-green-200',
            red: 'text-red-600 bg-red-100 border-red-200',
            orange: 'text-orange-600 bg-orange-100 border-orange-200'
        };
        return colors[color] || colors.green;
    };

    if (loading) {
        return (
            <div className="p-6">
                <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Activity className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Activity History</h3>
                        <p className="text-sm text-gray-500">Track all hospital activities</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {['all', 'active', 'inactive', 'expired'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                                filter === status
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                            <Activity className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Total</p>
                            <p className="text-xl font-bold text-blue-600">{activities.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Active</p>
                            <p className="text-xl font-bold text-green-600">
                                {activities.filter(a => a.status === 'active').length}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
                            <XCircle className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Inactive</p>
                            <p className="text-xl font-bold text-red-600">
                                {activities.filter(a => a.status === 'inactive').length}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Expired</p>
                            <p className="text-xl font-bold text-orange-600">
                                {activities.filter(a => a.status === 'expired').length}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Activity List */}
            <div className="space-y-3">
                {filteredActivities.length === 0 ? (
                    <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                        <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No activities found</p>
                    </div>
                ) : (
                    filteredActivities.map((activity) => (
                        <div
                            key={activity.id}
                            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3 flex-1">
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getStatusColor(activity.statusColor)}`}>
                                        {getStatusIcon(activity.status, activity.statusIcon)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-semibold text-gray-900 truncate">
                                                {activity.name}
                                            </h4>
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(activity.statusColor)}`}>
                                                {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm text-gray-500">
                                            <div className="flex items-center gap-1">
                                                <Mail className="w-3 h-3" />
                                                <span className="truncate">{activity.email}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                <span>Created: {formatDate(activity.createdAt)}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                <span>Last activity: {formatDate(activity.lastActivity)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 mb-1">ID: {activity.id}</p>
                                    {activity.subscription && (
                                        <div className="text-xs">
                                            <p className="text-gray-600">
                                                Plan: {activity.subscription.plan}
                                            </p>
                                            <p className="text-gray-600">
                                                Amount: ₹{activity.subscription.amount?.toLocaleString('en-IN') || '10,000'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ActivityHistory;
