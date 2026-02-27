import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, UserPlus, Filter, MoreVertical,
    Eye, Calendar, Activity, MapPin, Phone, Printer, Trash, LogOut,
    LayoutGrid, List, CalendarDays, ChevronRight, X, User, Building2
} from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { useAuth } from '../../contexts/AuthContext';
import { getPatients, deletePatient, dischargePatient } from '../../services/patientService';
import { Users } from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import FadeInSection from '../../components/common/FadeInSection';

const Patients = () => {
    const navigate = useNavigate();
    const { currentHospital } = useHospital();
    const { isReceptionist } = useAuth();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');
    const [filterStatus, setFilterStatus] = useState('ADMITTED');
    const [dateRange, setDateRange] = useState('all');
    const [viewMode, setViewMode] = useState('grid'); // grid or list
    const [selectedPatient, setSelectedPatient] = useState(null); // for quick look drawer

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchPatients();
        }
    }, [currentHospital?.hospitalId]);

    const fetchPatients = async () => {
        if (!currentHospital?.hospitalId) return; // Safety check

        try {
            setLoading(true);
            const data = await getPatients(currentHospital.hospitalId);
            // Sort by createdAt desc (newest first)
            const sortedData = data.sort((a, b) =>
                (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
            );
            setPatients(sortedData);
        } catch (err) {
            console.error(err);
            setError('Failed to fetch patients.');
        } finally {
            setLoading(false);
        }
    };

    const filteredPatients = patients.filter(patient => {
        // Search filter
        const matchesSearch =
            patient.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            patient.pid?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            patient.contact?.includes(searchTerm);

        // Department filter
        const matchesDep = filterDepartment ? patient.department === filterDepartment : true;

        // Status filter
        const matchesStatus = filterStatus === 'all' ? true : patient.status === filterStatus;

        // Date Range filter
        let matchesDate = true;
        if (dateRange !== 'all') {
            const now = new Date();
            const patientDate = patient.admissionDate?.seconds
                ? new Date(patient.admissionDate.seconds * 1000)
                : new Date();

            if (dateRange === 'today') {
                matchesDate = patientDate.toDateString() === now.toDateString();
            } else if (dateRange === 'week') {
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                matchesDate = patientDate >= weekAgo;
            } else if (dateRange === 'month') {
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                matchesDate = patientDate >= monthAgo;
            }
        }

        return matchesSearch && matchesDep && matchesStatus && matchesDate;
    });

    const departments = [...new Set(patients.map(p => p.department).filter(Boolean))];

    if (loading) return <div className="p-8 text-center text-gray-500">Loading patients...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-4 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Users className="w-6 h-6 text-blue-600" />
                        Patient Management
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Real-time overview of active and historical patient records.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {/* View Toggle */}
                    <div className="flex items-center bg-gray-100 p-1 rounded-lg mr-2">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            title="Grid View"
                        >
                            <LayoutGrid className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            title="List View"
                        >
                            <List className="w-5 h-5" />
                        </button>
                    </div>

                    <Button
                        variant="primary"
                        icon={UserPlus}
                        onClick={() => navigate(isReceptionist ? '/reception/patient/admission' : '/admin/patient/admission')}
                        className="bg-blue-600 hover:bg-blue-700 shadow-md"
                    >
                        New Admission
                    </Button>
                    <Button
                        variant="outline"
                        icon={Activity}
                        onClick={() => navigate(isReceptionist ? '/reception/patients/discharged' : '/admin/patients/discharged')}
                        className="border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm"
                    >
                        History
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-stretch xl:items-center transition-all hover:shadow-md">
                <div className="relative flex-grow md:max-w-md group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                        type="text"
                        placeholder="Search by Name, PID or Contact..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 flex-grow sm:flex-grow-0">
                        <Activity className="w-4 h-4 text-gray-500" />
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer outline-none min-w-[100px]"
                        >
                            <option value="all">All Status</option>
                            <option value="ADMITTED">Admitted</option>
                            <option value="DISCHARGED">Discharged</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 flex-grow sm:flex-grow-0">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <select
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer outline-none min-w-[120px]"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>

                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 flex-grow sm:flex-grow-0">
                        <CalendarDays className="w-4 h-4 text-gray-500" />
                        <select
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                            className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer outline-none min-w-[110px]"
                        >
                            <option value="all">Any Date</option>
                            <option value="today">Today</option>
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                        </select>
                    </div>

                    {(searchTerm || filterDepartment || filterStatus !== 'ADMITTED' || dateRange !== 'all') && (
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setFilterDepartment('');
                                setFilterStatus('ADMITTED');
                                setDateRange('all');
                            }}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Patient Views */}
            <FadeInSection delay={200}>
                {error ? (
                    <div className="p-12 text-center text-red-500 bg-red-50 rounded-xl border border-red-100">{error}</div>
                ) : filteredPatients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border-2 border-dashed border-gray-200 text-center">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                            <Users className="w-10 h-10 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">No patients found</h3>
                        <p className="text-gray-500 mt-2 max-w-sm mx-auto">
                            Adjust your filters or search terms to find what you're looking for.
                        </p>
                    </div>
                ) : viewMode === 'grid' ? (
                    /* GRID VIEW */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredPatients.map((patient) => (
                            <div
                                key={patient.id}
                                onClick={() => setSelectedPatient(patient)}
                                className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col cursor-pointer relative"
                            >
                                {/* Card Header */}
                                <div className="p-5 pb-3">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-600 font-bold text-xl shadow-inner border border-blue-50 overflow-hidden">
                                            {patient.photoUrl ? (
                                                <img src={patient.photoUrl} alt={patient.fullName} className="w-full h-full object-cover" />
                                            ) : (
                                                patient.fullName?.charAt(0)
                                            )}
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-blue-600 transition-colors truncate" title={patient.fullName}>
                                                {patient.fullName}
                                            </h3>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{patient.pid}</span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${patient.status === 'ADMITTED' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-100 text-gray-600 border-gray-200'
                                                    }`}>
                                                    {patient.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Info Rows */}
                                <div className="px-5 py-3 space-y-2 border-t border-gray-50 bg-gray-50/30 flex-grow">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-400 font-medium">DEPARTMENT</span>
                                        <span className="text-gray-700 font-semibold">{patient.department || 'General'}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-400 font-medium">BED LOCALITY</span>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(isReceptionist ? '/reception/beds' : '/admin/beds');
                                            }}
                                            className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                                        >
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                                            {patient.bedNumber || 'Allocating...'}
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-gray-400 font-medium">ADMITTED</span>
                                        <span className="text-gray-600">
                                            {patient.admissionDate?.seconds ? new Date(patient.admissionDate.seconds * 1000).toLocaleDateString() : 'Today'}
                                        </span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between bg-white">
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(isReceptionist ? `/reception/patients/${patient.id}` : `/admin/patients/${patient.id}`);
                                            }}
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            title="View Record"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={(e) => e.stopPropagation()}
                                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                            title="Print Summary"
                                        >
                                            <Printer className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {patient.status === 'ADMITTED' && (
                                            <button
                                                onClick={async (e) => {
                                                    e.stopPropagation();
                                                    if (window.confirm(`Discharge ${patient.fullName}?`)) {
                                                        try {
                                                            await dischargePatient(currentHospital.hospitalId, patient.id);
                                                            fetchPatients();
                                                        } catch (err) { alert('Failed to discharge'); }
                                                    }
                                                }}
                                                className="px-3 py-1.5 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded-lg text-xs font-bold transition-colors"
                                            >
                                                Discharge
                                            </button>
                                        )}
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                if (window.confirm(`Delete ${patient.fullName}?`)) {
                                                    try {
                                                        await deletePatient(currentHospital.hospitalId, patient.id);
                                                        fetchPatients();
                                                    } catch (err) { alert('Failed to delete'); }
                                                }
                                            }}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* PRO TABLE VIEW */
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/50 border-b border-gray-200">
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Patient Details</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Admission</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Locus / Bed</th>
                                        <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredPatients.map((patient) => (
                                        <tr
                                            key={patient.id}
                                            onClick={() => setSelectedPatient(patient)}
                                            className="hover:bg-blue-50/30 transition-colors cursor-pointer group"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold overflow-hidden">
                                                        {patient.photoUrl ? (
                                                            <img src={patient.photoUrl} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            patient.fullName?.charAt(0)
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-gray-900 group-hover:text-blue-700 transition-colors">{patient.fullName}</div>
                                                        <div className="text-xs text-gray-500 font-mono">{patient.pid} • {patient.age}Y • {patient.gender}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-700">{patient.department || 'General'}</div>
                                                <div className="text-xs text-gray-400">
                                                    {patient.admissionDate?.seconds ? new Date(patient.admissionDate.seconds * 1000).toLocaleDateString() : 'N/A'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${patient.status === 'ADMITTED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                    {patient.status}
                                                </span>
                                                <div className="text-xs font-bold text-blue-600 flex items-center gap-1">
                                                    <MapPin className="w-3 h-3" />
                                                    {patient.bedNumber || 'Unassigned'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            navigate(isReceptionist ? `/reception/patients/${patient.id}` : `/admin/patients/${patient.id}`);
                                                        }}
                                                        className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            if (window.confirm(`Delete ${patient.fullName}?`)) {
                                                                try {
                                                                    await deletePatient(currentHospital.hospitalId, patient.id);
                                                                    fetchPatients();
                                                                } catch (err) { alert('Failed to delete'); }
                                                            }
                                                        }}
                                                        className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                                                    >
                                                        <Trash className="w-4 h-4" />
                                                    </button>
                                                    <ChevronRight className="w-4 h-4 text-gray-300" />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </FadeInSection>

            {/* QUICK LOOK DRAWER */}
            {selectedPatient && (
                <div className="fixed inset-0 z-50 overflow-hidden">
                    <div
                        className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity"
                        onClick={() => setSelectedPatient(null)}
                    ></div>
                    <div className="absolute inset-y-0 right-0 max-w-lg w-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        {/* Drawer Header */}
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                <User className="w-5 h-5 text-blue-600" />
                                Patient Details
                            </h2>
                            <button
                                onClick={() => setSelectedPatient(null)}
                                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* Drawer Content */}
                        <div className="flex-grow overflow-y-auto p-6 space-y-8">
                            {/* Profile Part */}
                            <div className="flex flex-col items-center text-center">
                                <div className="w-32 h-32 rounded-3xl bg-blue-50 border-4 border-white shadow-lg flex items-center justify-center text-blue-600 font-bold text-4xl mb-4 overflow-hidden">
                                    {selectedPatient.photoUrl ? (
                                        <img src={selectedPatient.photoUrl} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        selectedPatient.fullName?.charAt(0)
                                    )}
                                </div>
                                <h3 className="text-2xl font-bold text-gray-900">{selectedPatient.fullName}</h3>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                        ID: {selectedPatient.pid}
                                    </span>
                                    <span className={`text-xs font-bold px-3 py-1 rounded-full border ${selectedPatient.status === 'ADMITTED' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                                        }`}>
                                        {selectedPatient.status}
                                    </span>
                                </div>
                            </div>

                            {/* Important Details Grid */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                                        <Activity className="w-4 h-4" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Age / Gender</span>
                                    </div>
                                    <div className="font-bold text-gray-700">{selectedPatient.age} Y • {selectedPatient.gender}</div>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                                        <Phone className="w-4 h-4" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Contact</span>
                                    </div>
                                    <div className="font-bold text-gray-700">{selectedPatient.contact}</div>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                                        <Building2 className="w-4 h-4" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Department</span>
                                    </div>
                                    <div className="font-bold text-gray-700">{selectedPatient.department || 'General'}</div>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                                        <MapPin className="w-4 h-4" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Current Bed</span>
                                    </div>
                                    <div className="font-bold text-blue-600">{selectedPatient.bedNumber || 'Unassigned'}</div>
                                </div>
                            </div>

                            {/* Medical Summary */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-gray-900 border-l-4 border-blue-500 pl-3">Clinical Brief</h4>
                                <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                                    <p className="text-sm text-gray-600 leading-relaxed italic">
                                        "Patient admitted with symptoms of {selectedPatient.department?.toLowerCase() || 'general health'} concerns. Currently monitored in {selectedPatient.bedNumber || 'admission area'}."
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Drawer Actions */}
                        <div className="p-6 border-t border-gray-100 bg-gray-50/50 grid grid-cols-2 gap-3">
                            <Button
                                variant="primary"
                                onClick={() => navigate(isReceptionist ? `/reception/patients/${selectedPatient.id}` : `/admin/patients/${selectedPatient.id}`)}
                                className="w-full bg-blue-600"
                            >
                                Open Full Profile
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => setSelectedPatient(null)}
                                className="w-full"
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div >
    );
};

export default Patients;
