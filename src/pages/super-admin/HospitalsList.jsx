import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, Eye, Plus, MapPin, Phone, Mail, Calendar, RefreshCw, ChevronRight, Trash2 } from 'lucide-react';
import { getAllHospitals, getDeletedHospitals } from '../../services/hospitalService';
import Button from '../../components/common/Button';        
import Badge from '../../components/common/Badge';
import { formatDate, getSubscriptionStatus } from '../../utils/dateUtils';

const HospitalsList = () => {
    const navigate = useNavigate();
    const [hospitals, setHospitals] = useState([]);
    const [deletedHospitals, setDeletedHospitals] = useState([]);
    const [filteredHospitals, setFilteredHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    useEffect(() => {
        loadHospitals();
    }, []);

    useEffect(() => {
        filterHospitals();
    }, [searchTerm, statusFilter, hospitals, deletedHospitals]);

    const loadHospitals = async () => {
        try {
            setRefreshing(true);
            const data = await getAllHospitals();
            const deletedData = await getDeletedHospitals();
            setHospitals(data);
            setDeletedHospitals(deletedData);
            setFilteredHospitals(data);
        } catch (error) {
            console.error('Error loading hospitals:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const filterHospitals = () => {
        let filtered = [];
        
        // If DELETED filter, show deleted hospitals
        if (statusFilter === 'DELETED') {
            filtered = [...deletedHospitals];
        } else {
            // For other filters, use regular hospitals
            filtered = [...hospitals];

            // Search filter
            if (searchTerm) {
                filtered = filtered.filter(
                    (h) =>
                        h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        h.hospitalId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        h.city.toLowerCase().includes(searchTerm.toLowerCase())
                );
            }

            // Status filter
            if (statusFilter !== 'ALL') {
                filtered = filtered.filter((h) => {
                    const status = getSubscriptionStatus(h.subscription?.endDate);
                    return status === statusFilter;
                });
            }
        }

        setFilteredHospitals(filtered);
    };

    const getStatusBadge = (endDate, isDeleted = false) => {
        if (isDeleted) {
            return <Badge variant="danger" className="font-semibold">Deleted</Badge>;
        }
        
        const status = getSubscriptionStatus(endDate);

        if (status === 'ACTIVE') {
            return <Badge variant="success" className="font-semibold">Active</Badge>;
        } else if (status === 'EXPIRING_SOON') {
            return <Badge variant="warning" className="font-semibold">Expiring Soon</Badge>;
        } else {
            return <Badge variant="danger" className="font-semibold">Expired</Badge>;
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-gray-500 font-medium animate-pulse">Loading hospitals...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-200 pb-6">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight">Hospitals management</h1>
                    <p className="text-gray-500 mt-2 text-sm font-medium">
                        View and manage all registered hospitals
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={loadHospitals}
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

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex flex-col md:flex-row gap-4">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by name, ID, or city..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium"
                        />
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
                        {['ALL', 'ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'DELETED'].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setStatusFilter(filter)}
                                className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all whitespace-nowrap ${statusFilter === filter
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                                    }`}
                            >
                                {filter === 'ALL' ? 'All' : filter.charAt(0).toUpperCase() + filter.slice(1).toLowerCase().replace('_', ' ')}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                        Showing <span className="font-bold text-gray-900">{filteredHospitals.length}</span> of <span className="font-bold text-gray-900">{statusFilter === 'DELETED' ? deletedHospitals.length : hospitals.length}</span> {statusFilter === 'DELETED' ? 'deleted' : 'hospitals'}
                    </span>
                </div>
            </div>

            {/* Hospitals Grid */}
            {filteredHospitals.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        {statusFilter === 'DELETED' ? <Trash2 className="w-8 h-8 text-gray-400" /> : <Building2 className="w-8 h-8 text-gray-400" />}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {statusFilter === 'DELETED' ? 'No deleted hospitals found' : 'No hospitals found'}
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                        {statusFilter === 'DELETED' 
                            ? 'No hospitals have been deleted yet. Deleted hospitals will appear here for audit purposes.'
                            : searchTerm || statusFilter !== 'ALL'
                            ? 'Try adjusting your search or filters to find what you\'re looking for.'
                            : 'Get started by creating your first hospital in the system.'
                        }
                    </p>
                    {!searchTerm && statusFilter === 'ALL' && (
                        <Button
                            variant="primary"
                            onClick={() => navigate('/super-admin/hospitals/create')}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Create First Hospital
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredHospitals.map((hospital) => (
                        <div
                            key={hospital.hospitalId}
                            onClick={() => statusFilter === 'DELETED' ? null : navigate(`/super-admin/hospitals/${hospital.hospitalId}`)}
                            className={`group bg-white border border-gray-200 rounded-xl p-5 hover:shadow-xl hover:border-blue-200 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden ${statusFilter === 'DELETED' ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                            {/* Status Indicator Strip */}
                            <div className={`absolute top-0 left-0 w-1.5 h-full ${statusFilter === 'DELETED' ? 'bg-red-500' :
                                getSubscriptionStatus(hospital.subscription?.endDate) === 'ACTIVE' ? 'bg-emerald-500' :
                                getSubscriptionStatus(hospital.subscription?.endDate) === 'EXPIRING_SOON' ? 'bg-amber-500' : 'bg-red-500'
                                }`} />

                            <div className="pl-3">
                                {/* Header */}
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        {hospital.logoUrl ? (
                                            <img
                                                src={hospital.logoUrl}
                                                alt={hospital.name}
                                                className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                                <Building2 className="w-6 h-6 text-white" />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                                                {hospital.name}
                                            </h3>
                                            <p className="text-xs font-mono text-gray-500 mt-0.5">
                                                {hospital.hospitalId}
                                            </p>
                                        </div>
                                    </div>
                                    {getStatusBadge(hospital.subscription?.endDate, statusFilter === 'DELETED')}
                                </div>

                                {/* Info Grid */}
                                <div className="space-y-2 mb-4">
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span className="truncate">{hospital.city}, {hospital.state}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span className="truncate">{hospital.contact}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span className="truncate">{hospital.email}</span>
                                    </div>
                                </div>

                                {/* Footer */}
                                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs text-gray-500">
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>
                                            {statusFilter === 'DELETED' 
                                                ? `Deleted: ${formatDate(hospital.deletedAt || hospital.createdAt)}`
                                                : `Expires: ${formatDate(hospital.subscription?.endDate)}`
                                            }
                                        </span>
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                                        <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default HospitalsList;
