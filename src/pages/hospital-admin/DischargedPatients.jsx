import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Filter, Eye, Activity, Phone, Printer, ArrowLeft, History,
    CalendarDays, ChevronRight, User, X, Building2, MapPin
} from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { useAuth } from '../../contexts/AuthContext';
import { getPatients } from '../../services/patientService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import FadeInSection from '../../components/common/FadeInSection';

const DischargedPatients = () => {
    const navigate = useNavigate();
    const { currentHospital } = useHospital();
    const { isReceptionist } = useAuth();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchPatients();
        }
    }, [currentHospital?.hospitalId]);

    const fetchPatients = async () => {
        if (!currentHospital?.hospitalId) return;
        try {
            setLoading(true);
            const data = await getPatients(currentHospital.hospitalId);
            // Filter only discharged patients and sort by dischargeDate
            const dischargedData = data
                .filter(p => p.status === 'DISCHARGED')
                .sort((a, b) => (b.dischargeDate?.seconds || 0) - (a.dischargeDate?.seconds || 0));

            setPatients(dischargedData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const filteredPatients = patients.filter(patient => {
        const matchesSearch =
            patient.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            patient.pid?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            patient.contact?.includes(searchTerm);

        const matchesDep = filterDepartment ? patient.department === filterDepartment : true;

        return matchesSearch && matchesDep;
    });

    const departments = [...new Set(patients.map(p => p.department).filter(Boolean))];

    if (loading) return <div className="p-8 text-center text-gray-500">Loading discharged history...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <History className="w-6 h-6 text-gray-400" />
                        Discharge Registry
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Archive of all successfully discharged patient records.</p>
                </div>
                <Button
                    variant="outline"
                    icon={ArrowLeft}
                    onClick={() => navigate(isReceptionist ? '/reception/patients' : '/admin/patients')}
                    className="border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm"
                >
                    Back to Active
                </Button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-4 justify-between items-center transition-all hover:shadow-md">
                <div className="relative w-full md:max-w-md group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                        type="text"
                        placeholder="Search archives by Name, PID or Contact..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400"
                    />
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <select
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer outline-none w-full md:w-auto"
                        >
                            <option value="">All Departments</option>
                            {departments.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* Patient Grid */}
            <FadeInSection delay={200}>
                {filteredPatients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border-2 border-dashed border-gray-200 text-center">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                            <History className="w-8 h-8 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">No discharged patients found</h3>
                        <p className="text-gray-500 mt-2">
                            Patients removed from the active list will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPatients.map((patient) => (
                            <div key={patient.id} className="group bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col grayscale hover:grayscale-0">
                                {/* Card Header */}
                                <div className="p-6 pb-4 flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-2xl shadow-inner overflow-hidden">
                                                {patient.photoUrl ? (
                                                    <img src={patient.photoUrl} alt={patient.fullName} className="w-full h-full object-cover opacity-80" />
                                                ) : (
                                                    patient.fullName?.charAt(0)
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-lg leading-tight line-clamp-1">
                                                {patient.fullName}
                                            </h3>
                                            <p className="text-xs font-medium text-gray-400 mt-1 uppercase tracking-in-wide flex items-center gap-1">
                                                PID: <span className="text-gray-600 font-mono bg-gray-100 px-1.5 py-0.5 rounded">{patient.pid}</span>
                                            </p>
                                            <span className="inline-block mt-1 px-2 py-0.5 text-[11px] font-bold rounded-full border bg-gray-100 text-gray-600 border-gray-200">
                                                DISCHARGED
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Card Body */}
                                <div className="px-6 py-4 border-t border-gray-50 bg-gray-50/50 flex-grow grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                                    <div className="flex flex-col">
                                        <span className="text-xs text-gray-400 font-medium uppercase mb-0.5">Department</span>
                                        <span className="text-gray-700 font-semibold truncate">{patient.department || '-'}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-gray-400 font-medium uppercase mb-0.5">Discharged On</span>
                                        <span className="text-gray-700 font-medium">
                                            {patient.dischargeDate?.seconds
                                                ? new Date(patient.dischargeDate.seconds * 1000).toLocaleDateString()
                                                : 'N/A'}
                                        </span>
                                    </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div className="p-4 border-t border-gray-100 grid grid-cols-2 gap-2 bg-white">
                                    <button
                                        onClick={() => navigate(isReceptionist ? `/reception/patients/${patient.id}` : `/admin/patients/${patient.id}`)}
                                        className="flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                    >
                                        <Eye className="w-4 h-4" />
                                        View Record
                                    </button>
                                    <button
                                        onClick={() => navigate(isReceptionist ? `/reception/patients/${patient.id}` : `/admin/patients/${patient.id}`)}
                                        className="flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                                    >
                                        <Printer className="w-4 h-4" />
                                        Print Summary
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </FadeInSection>
        </div>
    );
};

export default DischargedPatients;
