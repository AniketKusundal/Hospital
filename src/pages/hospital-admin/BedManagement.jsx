import { useState, useEffect } from 'react';
import { useHospital } from '../../contexts/HospitalContext';
import {
    Bed, Plus, Edit2, Trash2, Search, Filter, X, Building2,
    CheckCircle, Clock, AlertCircle, Wrench, Users, TrendingUp,
    ArrowRightLeft, Home
} from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import {
    createWard, getWards, updateWard, deleteWard,
    createBed, getAllBeds, getBeds, deleteBed,
    updateBedStatus, allocateBed, releaseBed, transferBed,
    getBedStatistics
} from '../../services/bedService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import FadeInSection from '../../components/common/FadeInSection';

const BedManagement = () => {
    const { currentHospital } = useHospital();
    const [activeTab, setActiveTab] = useState('wards'); // wards, beds, dashboard
    const [loading, setLoading] = useState(false);

    // Ward state
    const [wards, setWards] = useState([]);
    const [showWardModal, setShowWardModal] = useState(false);
    const [editingWard, setEditingWard] = useState(null);
    const [wardForm, setWardForm] = useState({
        name: '',
        type: 'General',
        building: 'Main Building',
        floor: 1,
        // Bed Generation
        startBedNumber: 101,
        bedCount: 0
    });

    // Bed state
    const [beds, setBeds] = useState([]);
    const [showBedModal, setShowBedModal] = useState(false);
    const [bedForm, setBedForm] = useState({
        bedNumber: '',
        wardId: ''
    });
    const [filterWard, setFilterWard] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchBed, setSearchBed] = useState('');

    // Statistics
    const [stats, setStats] = useState({
        total: 0,
        available: 0,
        occupied: 0,
        cleaning: 0,
        maintenance: 0,
        occupancyRate: 0
    });

    const [currentTime, setCurrentTime] = useState(Date.now());

    // Timer to update current time every second
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Auto-update cleaning beds to available after 5 minutes
    useEffect(() => {
        if (activeTab === 'dashboard' || activeTab === 'beds') {
            const checkCleaningBeds = async () => {
                const now = Date.now();
                const timeout = 5 * 60 * 1000; // 5 minutes in ms

                const cleaningBedsToUpdate = beds.filter(bed => {
                    if (bed.status !== 'Cleaning' || !bed.statusUpdatedAt) return false;
                    const updatedAt = bed.statusUpdatedAt.seconds
                        ? bed.statusUpdatedAt.seconds * 1000
                        : bed.statusUpdatedAt;
                    return (now - updatedAt) >= timeout;
                });

                if (cleaningBedsToUpdate.length > 0) {
                    console.log(`Auto-updating ${cleaningBedsToUpdate.length} cleaned beds to Available`);
                    for (const bed of cleaningBedsToUpdate) {
                        try {
                            await updateBedStatus(currentHospital.hospitalId, bed.id, 'Available');
                        } catch (err) {
                            console.error(`Failed to auto-update bed ${bed.bedNumber}:`, err);
                        }
                    }
                    fetchBeds();
                    fetchStatistics();
                }
            };

            const interval = setInterval(checkCleaningBeds, 10000); // Check every 10 seconds
            return () => clearInterval(interval);
        }
    }, [beds, activeTab, currentHospital?.hospitalId]);

    const getOccupancyColor = (rate) => {
        if (rate >= 90) return { text: 'text-red-600', bg: 'bg-red-500' };
        if (rate >= 70) return { text: 'text-orange-600', bg: 'bg-orange-500' };
        if (rate >= 50) return { text: 'text-yellow-600', bg: 'bg-yellow-500' };
        return { text: 'text-green-600', bg: 'bg-green-500' };
    };

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchWards();
            fetchBeds();
            fetchStatistics();
        }
    }, [currentHospital]);

    const fetchWards = async () => {
        try {
            setLoading(true);
            const data = await getWards(currentHospital.hospitalId);
            setWards(data);
        } catch (error) {
            console.error('Error fetching wards:', error);
            alert('Failed to fetch wards');
        } finally {
            setLoading(false);
        }
    };

    const fetchBeds = async () => {
        try {
            setLoading(true);
            const data = await getAllBeds(currentHospital.hospitalId);
            setBeds(data);
        } catch (error) {
            console.error('Error fetching beds:', error);
            alert('Failed to fetch beds');
        } finally {
            setLoading(false);
        }
    };

    const fetchStatistics = async () => {
        try {
            const data = await getBedStatistics(currentHospital.hospitalId);
            setStats(data);
        } catch (error) {
            console.error('Error fetching statistics:', error);
        }
    };

    // Ward handlers
    const handleWardSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            let wardId;
            if (editingWard) {
                await updateWard(currentHospital.hospitalId, editingWard.id, {
                    name: wardForm.name,
                    type: wardForm.type,
                    floor: wardForm.floor,
                    building: wardForm.building
                });
                wardId = editingWard.id;
            } else {
                const newWard = await createWard(currentHospital.hospitalId, {
                    name: wardForm.name,
                    type: wardForm.type,
                    floor: wardForm.floor,
                    building: wardForm.building
                });
                wardId = newWard.id;

                // Auto-create beds if count > 0
                if (wardForm.bedCount > 0) {
                    const start = parseInt(wardForm.startBedNumber);
                    const count = parseInt(wardForm.bedCount);
                    const bedPromises = [];

                    for (let i = 0; i < count; i++) {
                        bedPromises.push(createBed(currentHospital.hospitalId, wardId, {
                            bedNumber: `${start + i}`
                        }));
                    }
                    await Promise.all(bedPromises);
                    fetchBeds(); // Refresh beds after adding
                }
            }
            setShowWardModal(false);
            setWardForm({ name: '', type: 'General', floor: 1, building: 'Main Building', startBedNumber: 101, bedCount: 0 });
            setEditingWard(null);
            fetchWards();
        } catch (error) {
            console.error('Error saving ward:', error);
            alert(error.message || 'Failed to save ward');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteWard = async (wardId) => {
        if (!confirm('Are you sure you want to delete this ward? All beds must be deleted first.')) return;
        try {
            setLoading(true);
            await deleteWard(currentHospital.hospitalId, wardId);
            fetchWards();
            fetchBeds();
        } catch (error) {
            console.error('Error deleting ward:', error);
            alert(error.message || 'Failed to delete ward');
        } finally {
            setLoading(false);
        }
    };

    // Bed handlers
    const handleBedSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            await createBed(currentHospital.hospitalId, bedForm.wardId, { bedNumber: bedForm.bedNumber });
            setShowBedModal(false);
            setBedForm({ bedNumber: '', wardId: '' });
            fetchBeds();
            fetchWards();
            fetchStatistics();
        } catch (error) {
            console.error('Error creating bed:', error);
            alert(error.message || 'Failed to create bed');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteBed = async (bedId) => {
        if (!confirm('Are you sure you want to delete this bed?')) return;
        try {
            setLoading(true);
            await deleteBed(currentHospital.hospitalId, bedId);
            fetchBeds();
            fetchWards();
            fetchStatistics();
        } catch (error) {
            console.error('Error deleting bed:', error);
            alert(error.message || 'Failed to delete bed');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (bedId, newStatus) => {
        try {
            setLoading(true);
            await updateBedStatus(currentHospital.hospitalId, bedId, newStatus);
            fetchBeds();
            fetchStatistics();
        } catch (error) {
            console.error('Error updating bed status:', error);
            alert(error.message || 'Failed to update bed status');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Available': return 'text-green-600 bg-green-50';
            case 'Occupied': return 'text-red-600 bg-red-50';
            case 'Cleaning': return 'text-yellow-600 bg-yellow-50';
            case 'Maintenance': return 'text-orange-600 bg-orange-50';
            default: return 'text-gray-600 bg-gray-50';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Available': return CheckCircle;
            case 'Occupied': return Users;
            case 'Cleaning': return Clock;
            case 'Maintenance': return Wrench;
            default: return AlertCircle;
        }
    };

    const filteredBeds = beds.filter(bed => {
        const matchesWard = filterWard === 'all' || bed.wardId === filterWard;
        const matchesStatus = filterStatus === 'all' || bed.status === filterStatus;
        const matchesSearch = bed.bedNumber.toLowerCase().includes(searchBed.toLowerCase()) ||
            bed.wardName?.toLowerCase().includes(searchBed.toLowerCase()) ||
            bed.patientName?.toLowerCase().includes(searchBed.toLowerCase());
        return matchesWard && matchesStatus && matchesSearch;
    });

    const chartData = [
        { name: 'Available', value: stats.available, color: '#10b981' },
        { name: 'Occupied', value: stats.occupied, color: '#ef4444' },
        { name: 'Cleaning', value: stats.cleaning, color: '#f59e0b' },
        { name: 'Maintenance', value: stats.maintenance, color: '#f97316' }
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Bed Management</h1>
                    <p className="text-gray-600 mt-1">Manage wards, beds, and track occupancy</p>
                </div>
            </div>

            {/* Tabs */}
            {/* Tabs */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1 mb-6">
                <nav className="flex space-x-1">
                    {[
                        { id: 'wards', label: 'Wards', icon: Building2 },
                        { id: 'beds', label: 'Beds', icon: Bed },
                        { id: 'dashboard', label: 'Occupancy Dashboard', icon: TrendingUp }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center justify-center gap-2 flex-1 py-3 px-4 rounded-md font-medium text-sm transition-all duration-200 ${activeTab === tab.id
                                ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100'
                                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 border border-transparent'
                                }`}
                        >
                            <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`} />
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Wards Tab */}
            {activeTab === 'wards' && (
                <FadeInSection className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-900">Wards</h2>
                        <Button
                            onClick={() => {
                                setShowWardModal(true);
                                setEditingWard(null);
                                setWardForm({ name: '', type: 'General', floor: 1, startBedNumber: 101, bedCount: 0 });
                            }}
                            icon={Plus}
                        >
                            Add Ward
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {wards.map(ward => {
                            const wardBeds = beds.filter(b => b.wardId === ward.id);
                            const wardOccupied = wardBeds.filter(b => b.status === 'Occupied').length;
                            const wardOccupancyRate = wardBeds.length > 0
                                ? Math.round((wardOccupied / wardBeds.length) * 100)
                                : 0;

                            const getOccupancyColor = (rate) => {
                                if (rate >= 90) return { text: 'text-red-600', bg: 'bg-red-500' };
                                if (rate >= 70) return { text: 'text-orange-600', bg: 'bg-orange-500' };
                                if (rate >= 50) return { text: 'text-yellow-600', bg: 'bg-yellow-500' };
                                return { text: 'text-green-600', bg: 'bg-green-500' };
                            };
                            const occupancyColor = getOccupancyColor(wardOccupancyRate);

                            return (
                                <div key={ward.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden group">
                                    <div className="p-5">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                                                        {ward.name}
                                                    </h3>
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100`}>
                                                        {ward.type}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 text-sm text-gray-500 mt-2">
                                                    <div className="flex items-center gap-1.5" title="Building">
                                                        <Building2 className="w-4 h-4 text-gray-400" />
                                                        <span className="font-medium text-gray-700">{ward.building || 'Main Block'}</span>
                                                    </div>
                                                    <span className="text-gray-300">|</span>
                                                    <div className="flex items-center gap-1.5" title="Floor">
                                                        <TrendingUp className="w-4 h-4 text-gray-400" />
                                                        <span className="font-medium text-gray-700">Floor {ward.floor}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => {
                                                        setEditingWard(ward);
                                                        setWardForm({
                                                            name: ward.name,
                                                            type: ward.type,
                                                            floor: ward.floor,
                                                            building: ward.building || 'Main Building',
                                                            startBedNumber: 101,
                                                            bedCount: 0
                                                        });
                                                        setShowWardModal(true);
                                                    }}
                                                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Edit Ward"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteWard(ward.id)}
                                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Ward"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>


                                    </div>

                                    <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-between items-center hover:bg-blue-50 transition-colors cursor-pointer group/footer"
                                        onClick={() => {
                                            setActiveTab('beds');
                                            setFilterWard(ward.id);
                                        }}
                                    >
                                        <div className="text-xs text-gray-500 font-medium group-hover/footer:text-blue-700">
                                            {ward.totalBeds === 0 ? 'No beds' : `${ward.totalBeds} Total Beds`}
                                        </div>
                                        <div className="text-sm font-medium text-blue-600 flex items-center gap-1 group-hover/footer:translate-x-1 transition-transform">
                                            View Beds <ArrowRightLeft className="w-3.5 h-3.5" />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {wards.length === 0 && (
                        <div className="text-center py-12 bg-gray-50 rounded-lg">
                            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600">No wards created yet</p>
                            <Button onClick={() => setShowWardModal(true)} className="mt-4" icon={Plus}>
                                Create First Ward
                            </Button>
                        </div>
                    )}
                </FadeInSection>
            )}

            {/* Beds Tab */}
            {activeTab === 'beds' && (
                <FadeInSection className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-900">Beds</h2>
                        <Button
                            onClick={() => setShowBedModal(true)}
                            icon={Plus}
                            disabled={wards.length === 0}
                        >
                            Add Bed
                        </Button>
                    </div>

                    {/* Filters */}
                    <Card className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Input
                                label="Search"
                                placeholder="Search by bed number, ward, or patient..."
                                value={searchBed}
                                onChange={(e) => setSearchBed(e.target.value)}
                                icon={Search}
                            />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Ward</label>
                                <select
                                    value={filterWard}
                                    onChange={(e) => setFilterWard(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="all">All Wards</option>
                                    {wards.map(ward => (
                                        <option key={ward.id} value={ward.id}>{ward.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                <select
                                    value={filterStatus}
                                    onChange={(e) => setFilterStatus(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="all">All Status</option>
                                    <option value="Available">Available</option>
                                    <option value="Occupied">Occupied</option>
                                    <option value="Cleaning">Cleaning</option>
                                    <option value="Maintenance">Maintenance</option>
                                </select>
                            </div>
                        </div>
                    </Card>

                    {/* Beds Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredBeds.map(bed => {
                            const StatusIcon = getStatusIcon(bed.status);
                            const isOccupied = bed.status === 'Occupied';

                            return (
                                <div key={bed.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
                                    {/* Card Header */}
                                    <div className="p-4 border-b border-gray-50 flex justify-between items-start bg-gray-50/50">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-lg font-bold text-gray-900">{bed.bedNumber}</h3>
                                                {isOccupied && (
                                                    <span className="flex h-2 w-2 rounded-full bg-red-500 ring-2 ring-red-100"></span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-0.5 font-medium uppercase tracking-wide">{bed.wardName}</p>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteBed(bed.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            disabled={isOccupied}
                                            title={isOccupied ? "Cannot delete occupied bed" : "Delete Bed"}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Card Body */}
                                    <div className="p-4 flex-1 flex flex-col justify-center">
                                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium w-fit mb-3 ${getStatusColor(bed.status)}`}>
                                            <StatusIcon className="w-4 h-4" />
                                            <span>{bed.status}</span>
                                            {bed.status === 'Cleaning' && bed.statusUpdatedAt && (
                                                <span className="text-xs font-bold ml-1 px-1.5 py-0.5 bg-yellow-200 text-yellow-800 rounded animate-pulse">
                                                    {(() => {
                                                        const updatedAt = bed.statusUpdatedAt.seconds
                                                            ? bed.statusUpdatedAt.seconds * 1000
                                                            : bed.statusUpdatedAt;
                                                        const elapsed = Math.floor((currentTime - updatedAt) / 1000);
                                                        const remaining = Math.max(0, (5 * 60) - elapsed);
                                                        const mins = Math.floor(remaining / 60);
                                                        const secs = remaining % 60;
                                                        return remaining > 0
                                                            ? `${mins}:${secs.toString().padStart(2, '0')} left`
                                                            : 'Ready Post 0 Min';
                                                    })()}
                                                </span>
                                            )}
                                        </div>

                                        {bed.patientName ? (
                                            <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                                                <p className="text-xs text-blue-600 font-semibold uppercase mb-1">Patient</p>
                                                <p className="font-medium text-gray-900 truncate" title={bed.patientName}>
                                                    {bed.patientName}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="text-center py-2 text-gray-400 text-sm italic">
                                                Empty Bed
                                            </div>
                                        )}
                                    </div>

                                    {/* Card Footer - Status Action */}
                                    {!isOccupied && (
                                        <div className="p-3 bg-gray-50 border-t border-gray-100">
                                            <select
                                                value={bed.status}
                                                onChange={(e) => handleStatusChange(bed.id, e.target.value)}
                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white cursor-pointer hover:border-gray-300 transition-colors"
                                            >
                                                <option value="Available">Mark Available</option>
                                                <option value="Cleaning">Mark Cleaning</option>
                                                <option value="Maintenance">Mark Maintenance</option>
                                            </select>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {filteredBeds.length === 0 && (
                        <div className="text-center py-12 bg-gray-50 rounded-lg">
                            <Bed className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600">
                                {beds.length === 0 ? 'No beds created yet' : 'No beds match your filters'}
                            </p>
                        </div>
                    )}
                </FadeInSection>
            )}

            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
                <FadeInSection className="space-y-6">
                    {/* Statistics Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        <Card className="p-4 border-l-4 border-blue-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Beds</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
                                </div>
                                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                                    <Bed className="w-5 h-5 text-blue-600" />
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4 border-l-4 border-green-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Available</p>
                                    <p className="text-2xl font-bold text-green-600 mt-1">{stats.available}</p>
                                </div>
                                <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center group-hover:bg-green-100 transition-colors">
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4 border-l-4 border-red-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Occupied</p>
                                    <p className="text-2xl font-bold text-red-600 mt-1">{stats.occupied}</p>
                                </div>
                                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center group-hover:bg-red-100 transition-colors">
                                    <Users className="w-5 h-5 text-red-600" />
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4 border-l-4 border-yellow-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cleaning</p>
                                    <p className="text-2xl font-bold text-yellow-600 mt-1">{stats.cleaning}</p>
                                </div>
                                <div className="w-10 h-10 bg-yellow-50 rounded-xl flex items-center justify-center group-hover:bg-yellow-100 transition-colors">
                                    <Clock className="w-5 h-5 text-yellow-600" />
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4 border-l-4 border-orange-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Maintenance</p>
                                    <p className="text-2xl font-bold text-orange-600 mt-1">{stats.maintenance}</p>
                                </div>
                                <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center group-hover:bg-orange-100 transition-colors">
                                    <Wrench className="w-5 h-5 text-orange-600" />
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4 border-l-4 border-purple-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-default group">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Occupancy</p>
                                    <p className="text-2xl font-bold text-purple-600 mt-1">{stats.occupancyRate}%</p>
                                </div>
                                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center group-hover:bg-purple-100 transition-colors">
                                    <TrendingUp className="w-5 h-5 text-purple-600" />
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Chart */}
                    <Card className="p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-6">Bed Status Distribution</h3>
                        {stats.total > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ name, value }) => `${name}: ${value}`}
                                        outerRadius={100}
                                        fill="#8884d8"
                                        dataKey="value"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="text-center py-12">
                                <p className="text-gray-600">No bed data available</p>
                            </div>
                        )}
                    </Card>

                    {/* Ward Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {wards.map(ward => {
                            const wardBeds = beds.filter(b => b.wardId === ward.id);
                            const wardOccupied = wardBeds.filter(b => b.status === 'Occupied').length;
                            const wardOccupancyRate = wardBeds.length > 0
                                ? Math.round((wardOccupied / wardBeds.length) * 100)
                                : 0;
                            const occupancyColor = getOccupancyColor(wardOccupancyRate);

                            return (
                                <div key={ward.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden group">
                                    <div className="p-5">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                                                        {ward.name}
                                                    </h3>
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100`}>
                                                        {ward.type}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 text-sm text-gray-500 mt-2">
                                                    <div className="flex items-center gap-1.5" title="Building">
                                                        <Building2 className="w-4 h-4 text-gray-400" />
                                                        <span className="font-medium text-gray-700">{ward.building || 'Main Block'}</span>
                                                    </div>
                                                    <span className="text-gray-300">|</span>
                                                    <div className="flex items-center gap-1.5" title="Floor">
                                                        <TrendingUp className="w-4 h-4 text-gray-400" />
                                                        <span className="font-medium text-gray-700">Floor {ward.floor}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => {
                                                        setEditingWard(ward);
                                                        setWardForm({
                                                            name: ward.name,
                                                            type: ward.type,
                                                            floor: ward.floor,
                                                            building: ward.building || 'Main Building',
                                                            startBedNumber: 101,
                                                            bedCount: 0
                                                        });
                                                        setShowWardModal(true);
                                                    }}
                                                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Edit Ward"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteWard(ward.id)}
                                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Ward"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-3 mt-4">
                                            <div className="flex items-end justify-between text-sm">
                                                <span className="text-gray-600 font-medium">Occupancy</span>
                                                <div className="text-right">
                                                    <span className={`text-lg font-bold ${occupancyColor.text}`}>
                                                        {wardOccupancyRate}%
                                                    </span>
                                                    <span className="text-gray-400 text-xs ml-1">
                                                        ({wardOccupied}/{ward.totalBeds || 0} Beds)
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${occupancyColor.bg}`}
                                                    style={{ width: `${wardOccupancyRate}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-between items-center hover:bg-blue-50 transition-colors cursor-pointer group/footer"
                                        onClick={() => {
                                            setActiveTab('beds');
                                            setFilterWard(ward.id);
                                        }}
                                    >
                                        <div className="text-xs text-gray-500 font-medium group-hover/footer:text-blue-700">
                                            {ward.totalBeds === 0 ? 'No beds' : `${ward.totalBeds} Total Beds`}
                                        </div>
                                        <div className="text-sm font-medium text-blue-600 flex items-center gap-1 group-hover/footer:translate-x-1 transition-transform">
                                            View Beds <ArrowRightLeft className="w-3.5 h-3.5" />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </FadeInSection>
            )}

            {/* Ward Modal */}
            {
                showWardModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-md p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900">
                                    {editingWard ? 'Edit Ward' : 'Add New Ward'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowWardModal(false);
                                        setEditingWard(null);
                                    }}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <form onSubmit={handleWardSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <Input
                                            label="Ward Name"
                                            required
                                            value={wardForm.name}
                                            onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                                            placeholder="e.g., ICU"
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <Input
                                            label="Building Name/Block"
                                            required
                                            value={wardForm.building}
                                            onChange={(e) => setWardForm({ ...wardForm, building: e.target.value })}
                                            placeholder="e.g., Main Building"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Floor Number"
                                            type="number"
                                            required
                                            min="0"
                                            value={wardForm.floor}
                                            onChange={(e) => setWardForm({ ...wardForm, floor: parseInt(e.target.value) })}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Ward Type</label>
                                        <select
                                            required
                                            value={wardForm.type}
                                            onChange={(e) => setWardForm({ ...wardForm, type: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                        >
                                            <option value="General">General</option>
                                            <option value="ICU">ICU</option>
                                            <option value="Private">Private</option>
                                            <option value="Emergency">Emergency</option>
                                            <option value="Maternity">Maternity</option>
                                            <option value="Pediatric">Pediatric</option>
                                        </select>
                                    </div>
                                </div>

                                {!editingWard && (
                                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Add Beds</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <Input
                                                label="Total Beds"
                                                type="number"
                                                min="0"
                                                max="50"
                                                value={wardForm.bedCount}
                                                onChange={(e) => setWardForm({ ...wardForm, bedCount: e.target.value })}
                                                placeholder="0"
                                            />
                                            <Input
                                                label="Starting Number"
                                                type="number"
                                                value={wardForm.startBedNumber}
                                                onChange={(e) => setWardForm({ ...wardForm, startBedNumber: e.target.value })}
                                                placeholder="101"
                                                helperText="Sequence starts from this no."
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="flex gap-3 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setShowWardModal(false);
                                            setEditingWard(null);
                                        }}
                                        className="flex-1"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
                                        disabled={loading}
                                    >
                                        {editingWard ? 'Update' : 'Create'}
                                    </Button>
                                </div>
                            </form>
                        </Card>
                    </div>
                )
            }

            {/* Bed Modal */}
            {
                showBedModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <Card className="w-full max-w-md p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900">Add New Bed</h2>
                                <button
                                    onClick={() => setShowBedModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <form onSubmit={handleBedSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Ward</label>
                                    <select
                                        required
                                        value={bedForm.wardId}
                                        onChange={(e) => setBedForm({ ...bedForm, wardId: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="">Choose a ward...</option>
                                        {wards.map(ward => (
                                            <option key={ward.id} value={ward.id}>{ward.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <Input
                                    label="Bed Number"
                                    required
                                    value={bedForm.bedNumber}
                                    onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value })}
                                    placeholder="e.g., ICU-101"
                                />

                                <div className="flex gap-3 pt-4">
                                    <Button type="submit" className="flex-1" disabled={loading}>
                                        Create Bed
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowBedModal(false)}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        </Card>
                    </div>
                )
            }
        </div >
    );
};

export default BedManagement;
