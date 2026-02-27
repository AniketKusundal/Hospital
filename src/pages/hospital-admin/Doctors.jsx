import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus, Search, Stethoscope, Phone, Filter, MoreVertical,
    Edit, Trash2, Eye, X, Clock, Mail, MapPin, Calendar,
    GraduationCap, Award, ExternalLink, FileText
} from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { getEmployees, deleteEmployee } from '../../services/employeeService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import FadeInSection from '../../components/common/FadeInSection';

const Doctors = () => {
    const navigate = useNavigate();
    const { currentHospital } = useHospital();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('All');

    const [selectedDoctor, setSelectedDoctor] = useState(null);

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchDoctors();
        }
    }, [currentHospital]);

    const fetchDoctors = async () => {
        setLoading(true);
        try {
            const allStaff = await getEmployees(currentHospital.hospitalId);
            const doctorList = allStaff.filter(emp => emp.role === 'DOCTOR');
            setDoctors(doctorList);
        } catch (error) {
            console.error("Failed to fetch doctors", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (window.confirm("Are you sure you want to delete this doctor? This action cannot be undone.")) {
            try {
                await deleteEmployee(id);
                setDoctors(prev => prev.filter(d => d.id !== id));
            } catch (error) {
                console.error("Failed to delete", error);
                alert("Failed to delete doctor.");
            }
        }
    };

    const filteredDoctors = doctors.filter(doc => {
        const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc.department?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = departmentFilter === 'All' || doc.department === departmentFilter;
        return matchesSearch && matchesDept;
    });

    const departments = ['All', ...new Set(doctors.map(d => d.department).filter(Boolean))];

    const getInitials = (name) => {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-500 pb-6">
            {/* Header */}
            <FadeInSection>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-200 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Doctors Directory</h1>
                        <p className="text-gray-500 mt-2 text-sm font-medium">Manage specialist profiles and assignments</p>
                    </div>
                    <Button
                        variant="primary"
                        onClick={() => navigate('/admin/doctors/add')}
                        className="bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow-md transition-all px-3 py-1.5 rounded-lg font-bold text-xs flex items-center"
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        Add Doctor
                    </Button>
                </div>
            </FadeInSection>

            {/* Controls */}
            <FadeInSection delay={100}>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
                    <div className="relative flex-1 max-w-md group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                        <input
                            type="text"
                            placeholder="Search by name, department..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm font-medium"
                        />
                    </div>
                    <div className="grid grid-cols-2 sm:flex items-center gap-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mr-2 hidden sm:block">Department:</span>
                        <select
                            value={departmentFilter}
                            onChange={(e) => setDepartmentFilter(e.target.value)}
                            className="col-span-2 sm:col-auto px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 uppercase"
                        >
                            {departments.map(dept => (
                                <option key={dept} value={dept}>{dept}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </FadeInSection>

            {/* Grid */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent shadow-lg"></div>
                    <p className="mt-4 text-gray-500 font-medium">Loading medical team...</p>
                </div>
            ) : filteredDoctors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredDoctors.map((doc, index) => (
                        <FadeInSection key={doc.id} delay={index * 50}>
                            <div
                                onClick={() => setSelectedDoctor(doc)}
                                className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg hover:border-blue-200 transition-all duration-300 overflow-hidden cursor-pointer group flex flex-col h-full relative"
                            >
                                {/* Compact Status Badge */}
                                <div className="absolute top-3 right-3 z-10">
                                    <div className={`w-2 h-2 rounded-full ${doc.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'} shadow-[0_0_8px_rgba(16,185,129,0.5)]`} />
                                </div>

                                <div className="p-4 flex gap-4">
                                    {/* Avatar Column */}
                                    <div className="shrink-0">
                                        <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-xl font-black text-blue-600 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-inner overflow-hidden">
                                            {doc.profilePhoto ? (
                                                <img src={doc.profilePhoto} alt={doc.name} className="w-full h-full object-cover" />
                                            ) : (
                                                getInitials(doc.name)
                                            )}
                                        </div>
                                    </div>

                                    {/* Info Column */}
                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <h3 className="text-base font-black text-gray-900 line-clamp-1 group-hover:text-blue-600 transition-colors leading-tight">
                                            {doc.name}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-600 border border-blue-100">
                                                {doc.department}
                                            </span>
                                        </div>
                                        <p className="text-gray-400 text-[10px] flex items-center gap-1 mt-1.5 font-bold uppercase tracking-wide">
                                            <GraduationCap className="w-3 h-3" />
                                            {doc.qualification}
                                        </p>
                                    </div>
                                </div>

                                <div className="px-4 pb-4 grid grid-cols-2 gap-2 mt-auto">
                                    <div className="flex items-center text-[11px] text-gray-600 rounded-lg bg-gray-50/80 p-2 group-hover:bg-blue-50/50 transition-colors border border-transparent group-hover:border-blue-100">
                                        <Phone className="w-3 h-3 mr-2 text-blue-500 shrink-0" />
                                        <span className="font-bold truncate">{doc.contact}</span>
                                    </div>
                                    <div className="flex items-center text-[11px] text-gray-600 rounded-lg bg-gray-50/80 p-2 group-hover:bg-blue-50/50 transition-colors border border-transparent group-hover:border-blue-100">
                                        <Award className="w-3 h-3 mr-2 text-orange-500 shrink-0" />
                                        <span className="font-bold truncate">{doc.experience || 0} YRS EXP</span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="px-4 py-2.5 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); navigate(`/admin/doctors/edit/${doc.id}`); }}
                                        className="text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 uppercase tracking-wider"
                                    >
                                        <Edit className="w-3 h-3" /> Edit Profile
                                    </button>
                                    <button
                                        onClick={(e) => handleDelete(doc.id, e)}
                                        className="text-[10px] font-bold text-gray-400 hover:text-red-600 flex items-center gap-1 uppercase tracking-wider"
                                    >
                                        <Trash2 className="w-3 h-3" /> Delete
                                    </button>
                                </div>
                            </div>
                        </FadeInSection>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-gray-200 opacity-75 hover:opacity-100 transition-opacity">
                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-blue-50/50">
                        <Stethoscope className="w-10 h-10 text-blue-500" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900">No Doctors Found</h3>
                    <p className="text-gray-500 mt-2 max-w-sm mx-auto mb-8">
                        {searchTerm || departmentFilter !== 'All'
                            ? "Try adjusting your search or filters to find what you're looking for."
                            : "Get started by adding professionals to your medical team."}
                    </p>
                    <Button variant="outline" onClick={() => navigate('/admin/doctors/add')}>
                        Add First Doctor
                    </Button>
                </div>
            )}

            {/* Premium View Details Modal */}
            {selectedDoctor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="relative">
                            <div className="h-24 bg-gradient-to-br from-blue-600 to-indigo-700"></div>
                            <button
                                onClick={() => setSelectedDoctor(null)}
                                className="absolute top-4 right-4 p-2 bg-white/10 text-white rounded-full hover:bg-white/20 backdrop-blur-md transition-colors border border-white/20"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="absolute -bottom-12 left-6 flex items-end">
                                <div className="p-1 bg-white rounded-2xl shadow-xl">
                                    <div className="w-24 h-24 rounded-xl bg-gray-100 flex items-center justify-center text-4xl font-black text-gray-400 border-2 border-white overflow-hidden">
                                        {selectedDoctor.profilePhoto ? (
                                            <img src={selectedDoctor.profilePhoto} alt={selectedDoctor.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-gray-400">{getInitials(selectedDoctor.name)}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-14 px-6 pb-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-black text-gray-900 leading-tight">{selectedDoctor.name}</h2>
                                    <p className="text-blue-600 font-bold text-sm mt-0.5 uppercase tracking-wide">{selectedDoctor.department}</p>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${selectedDoctor.isActive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}>
                                    {selectedDoctor.isActive ? 'Active' : 'Offline'}
                                </span>
                            </div>

                            <div className="mt-6 grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black mb-1">Expertise</p>
                                    <div className="flex items-center gap-2 text-gray-800 text-xs font-bold truncate">
                                        <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                                        {selectedDoctor.qualification}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black mb-1">Practice</p>
                                    <div className="flex items-center gap-2 text-gray-800 text-xs font-bold">
                                        <Award className="w-3.5 h-3.5 text-orange-500" />
                                        {selectedDoctor.experience} Years Exp
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 col-span-2">
                                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black mb-2">Verification Identity</p>
                                    <div className="grid grid-cols-1 gap-2">
                                        {[
                                            { label: 'Aadhaar', number: selectedDoctor.aadhaarNumber, url: selectedDoctor.aadhaarDocUrl },
                                            { label: 'PAN', number: selectedDoctor.panNumber, url: selectedDoctor.panDocUrl },
                                            { label: 'Voter ID', number: selectedDoctor.voterId, url: selectedDoctor.voterIdDocUrl },
                                            { label: 'DL', number: selectedDoctor.drivingLicense, url: selectedDoctor.dlDocUrl }
                                        ].filter(id => id.number).map((item, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100 shadow-sm group/doc">
                                                <div className="flex flex-col">
                                                    <span className="text-[8px] text-gray-400 uppercase font-bold">{item.label}</span>
                                                    <span className="text-xs font-black text-gray-900 tabular-nums tracking-tighter">{item.number}</span>
                                                </div>
                                                {item.url && (
                                                    <a
                                                        href={item.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                        title={`View ${item.label} Document`}
                                                    >
                                                        <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 col-span-2">
                                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black mb-2">Connectivity</p>
                                    <div className="grid grid-cols-1 gap-2">
                                        <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                                            <Phone className="w-3.5 h-3.5 text-blue-500" />
                                            {selectedDoctor.contact}
                                        </div>
                                        {selectedDoctor.email && (
                                            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                                                <Mail className="w-3.5 h-3.5 text-purple-500" />
                                                <span className="truncate">{selectedDoctor.email}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex gap-2">
                                <Button
                                    className="flex-1 bg-gray-900 text-white hover:bg-black text-[11px] font-black h-9 rounded-lg"
                                    onClick={() => navigate(`/admin/doctors/edit/${selectedDoctor.id}`)}
                                >
                                    <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit Profile
                                </Button>
                                <Button
                                    variant="outline"
                                    className="h-9 px-4 text-[11px] font-black rounded-lg"
                                    onClick={() => setSelectedDoctor(null)}
                                >
                                    Close
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Doctors;
