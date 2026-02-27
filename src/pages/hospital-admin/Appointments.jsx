import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, User, ChevronRight, Search, Filter, Plus, X, Check, MoreVertical, UserPlus, Printer, HeartPulse } from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { useAuth } from '../../contexts/AuthContext';
import { getEmployees } from '../../services/employeeService';
import { getPatients } from '../../services/patientService';
import { getAppointments, createAppointment, updateAppointmentStatus } from '../../services/appointmentService';
import { formatDateForInput } from '../../utils/dateUtils';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import FadeInSection from '../../components/common/FadeInSection';

const Appointments = () => {
    const { currentHospital } = useHospital();
    const { isHospitalAdmin, isReceptionist } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [appointments, setAppointments] = useState([]);
    const [doctors, setDoctors] = useState([]); // Dynamic Doctors List
    const [patients, setPatients] = useState([]); // Dynamic Patients List
    const [showModal, setShowModal] = useState(false);
    const [showActionMenu, setShowActionMenu] = useState(false);

    // Permission Checks
    const receptionSettings = currentHospital?.receptionSettings || {};
    const canSchedule = isHospitalAdmin || (isReceptionist && receptionSettings.canScheduleAppointments !== false);
    const canAdmit = isHospitalAdmin || (isReceptionist && receptionSettings.canManageAdmissions !== false);

    // Filter State
    const [dateFilter, setDateFilter] = useState('today'); // 'today', 'upcoming', 'yesterday', 'recent', 'all'
    const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL', 'SCHEDULED', 'COMPLETED', 'CANCELLED'
    const [selectedDate, setSelectedDate] = useState(formatDateForInput(new Date()));
    const [searchQuery, setSearchQuery] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch Doctors & Patients
            const [allStaff, allPatients] = await Promise.all([
                getEmployees(currentHospital.hospitalId),
                getPatients(currentHospital.hospitalId)
            ]);

            const docList = allStaff.filter(emp => emp.role === 'DOCTOR');
            setDoctors(docList);
            setPatients(allPatients);

            if (docList) setDoctors(docList);
            setPatients(allPatients);

            // Fetch all appointments (no date filter)
            const allData = await getAppointments(currentHospital.hospitalId, null);

            // Filter based on dateFilter
            const today = formatDateForInput(new Date());
            const yesterday = formatDateForInput(new Date(Date.now() - 86400000));
            const sevenDaysAgo = formatDateForInput(new Date(Date.now() - 7 * 86400000));

            let filtered = allData;
            if (dateFilter === 'today') {
                filtered = allData.filter(a => a.appointmentDate === today);
            } else if (dateFilter === 'upcoming') {
                filtered = allData.filter(a => a.appointmentDate >= today);
            } else if (dateFilter === 'yesterday') {
                filtered = allData.filter(a => a.appointmentDate === yesterday);
            } else if (dateFilter === 'recent') {
                filtered = allData.filter(a => a.appointmentDate >= sevenDaysAgo);
            }
            // 'all' shows everything

            setAppointments(filtered);
        } catch (error) {
            console.error("Failed to fetch data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchData();
        }
    }, [currentHospital, dateFilter]);

    // Form State
    const [newAppt, setNewAppt] = useState({
        patientName: '',
        patientPhone: '',
        patientEmail: '',
        age: '',
        gender: 'Male',
        address: '',
        doctorName: '', // Will be set to first doctor in effect if available
        appointmentDate: formatDateForInput(new Date()),
        timeSlot: '09:00',
        reason: '',
        symptoms: ''
    });

    // Auto-fill patient details if name matches partial or exact
    const handlePatientNameChange = (e) => {
        const name = e.target.value;
        setNewAppt(prev => ({ ...prev, patientName: name }));

        // Find exact match to auto-fill phone
        const existingPatient = patients.find(p => p.patientName?.toLowerCase() === name.toLowerCase());
        if (existingPatient) {
            setNewAppt(prev => ({
                ...prev,
                patientName: existingPatient.patientName,
                patientPhone: existingPatient.contactNumber || prev.patientPhone,
                patientEmail: existingPatient.email || prev.patientEmail,
                age: existingPatient.age || prev.age,
                gender: existingPatient.gender || prev.gender,
                address: existingPatient.address || prev.address
            }));
        }
    };

    // Handle phone number with +91 prefix and 10-digit validation for appointments
    const handleApptPhoneChange = (e) => {
        let value = e.target.value;

        // Remove all non-digit characters except +
        value = value.replace(/[^\d+]/g, '');

        // Ensure it starts with +91
        if (!value.startsWith('+91')) {
            value = '+91' + value.replace(/^\+?91?/, '');
        }

        // Limit to +91 + 10 digits
        if (value.length > 13) {
            value = value.slice(0, 13);
        }

        setNewAppt(prev => ({ ...prev, patientPhone: value }));
    };

    // Set default doctor when list loads
    useEffect(() => {
        if (doctors.length > 0 && !newAppt.doctorName) {
            setNewAppt(prev => ({ ...prev, doctorName: `${doctors[0].name} (${doctors[0].specialization})` }));
        }
    }, [doctors]);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await createAppointment({
                ...newAppt,
                // Ensure doctor name is selected if not changed
                doctorName: newAppt.doctorName || (doctors.length > 0 ? `${doctors[0].name} (${doctors[0].specialization})` : 'Unassigned'),
                hospitalId: currentHospital.hospitalId
            });
            setShowModal(false);
            fetchData(); // Refresh list
            setNewAppt({
                patientName: '',
                patientPhone: '',
                patientEmail: '',
                age: '',
                gender: 'Male',
                address: '',
                doctorName: doctors.length > 0 ? `${doctors[0].name} (${doctors[0].specialization})` : '',
                appointmentDate: formatDateForInput(new Date()),
                timeSlot: '09:00',
                reason: '',
                symptoms: ''
            });
            alert('Appointment Booked Successfully!');
        } catch (error) {
            alert('Failed to book appointment');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'SCHEDULED': return 'bg-blue-100 text-blue-700 border border-blue-200';
            case 'COMPLETED': return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
            case 'CANCELLED': return 'bg-red-100 text-red-700 border border-red-200';
            case 'ADMITTED': return 'bg-purple-100 text-purple-700 border border-purple-200';
            default: return 'bg-gray-100 text-gray-700 border border-gray-200';
        }
    };

    // Details Modal State
    const [selectedAppt, setSelectedAppt] = useState(null);

    const handleStatusUpdate = async (apptId, newStatus) => {
        try {
            await updateAppointmentStatus(currentHospital.hospitalId, apptId, newStatus);
            // Update local state and selected appt
            setAppointments(prev => prev.map(a =>
                a.id === apptId ? { ...a, status: newStatus } : a
            ));
            if (selectedAppt?.id === apptId) {
                setSelectedAppt(prev => ({ ...prev, status: newStatus }));
            }
        } catch (error) {
            console.error(error);
            alert("Failed to update status");
        }
    };

    const handlePrintReceipt = (appt) => {
        const printWindow = window.open('', '_blank');
        const hospital = currentHospital;

        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Appointment Receipt - ${hospital.name}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { 
                        font-family: Arial, sans-serif; 
                        padding: 30px; 
                        max-width: 210mm;
                        margin: 0 auto;
                    }
                    .invoice-container {
                        border: 2px solid #2563eb;
                        border-radius: 8px;
                        overflow: hidden;
                    }
                    .header { 
                        background: #2563eb;
                        color: white;
                        padding: 25px 30px;
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-start;
                    }
                    .hospital-name { 
                        font-size: 22px; 
                        font-weight: bold; 
                        margin-bottom: 3px;
                    }
                    .invoice-title {
                        font-size: 24px;
                        font-weight: bold;
                        text-align: right;
                    }
                    .content {
                        padding: 30px;
                    }
                    .info-section {
                        display: flex;
                        justify-content: space-between;
                        margin-bottom: 30px;
                    }
                    .info-block {
                        flex: 1;
                    }
                    .info-title {
                        font-size: 11px;
                        font-weight: bold;
                        color: #2563eb;
                        margin-bottom: 8px;
                    }
                    .info-text {
                        font-size: 11px;
                        line-height: 1.6;
                        color: #333;
                    }
                    .details-table {
                        width: 100%;
                        margin: 20px 0;
                        border-collapse: collapse;
                    }
                    .details-table thead {
                        background: #f3f4f6;
                        border-bottom: 2px solid #2563eb;
                    }
                    .details-table th {
                        padding: 12px;
                        text-align: left;
                        font-size: 11px;
                        font-weight: 600;
                        color: #2563eb;
                    }
                    .details-table td {
                        padding: 15px 12px;
                        font-size: 12px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    .footer {
                        background: #2563eb;
                        color: white;
                        padding: 15px 30px;
                        text-align: center;
                        font-size: 10px;
                        margin-top: 30px;
                    }
                    @media print {
                        body { padding: 0; }
                        @page { margin: 10mm; }
                    }
                </style>
            </head>
            <body>
                <div class="invoice-container">
                    <div class="header">
                        <div>
                            <div class="hospital-name">${hospital.name}</div>
                            <div style="font-size: 10px; margin-top: 5px;">
                                ${hospital.address || ''}<br>
                                ${hospital.phone || ''}
                            </div>
                        </div>
                        <div>
                            <div class="invoice-title">APPOINTMENT</div>
                            <div class="invoice-number" style="font-size: 11px; text-align: right; margin-top: 5px;">Receipt #: APPT-${appt.id?.slice(-6) || Date.now().toString().slice(-6)}</div>
                        </div>
                    </div>

                    <div class="content">
                        <div class="info-section">
                            <div class="info-block">
                                <div class="info-title">Patient Details</div>
                                <div class="info-text">
                                    <strong>Name:</strong> ${appt.patientName}<br>
                                    <strong>Phone:</strong> ${appt.patientPhone || appt.contactNumber || 'N/A'}<br>
                                    <strong>Age/Gender:</strong> ${appt.age || 'N/A'} / ${appt.gender || 'N/A'}
                                </div>
                            </div>
                            <div class="info-block" style="text-align: right;">
                                <div class="info-title">Appointment Details</div>
                                <div class="info-text">
                                    <strong>Date:</strong> ${appt.appointmentDate}<br>
                                    <strong>Time:</strong> ${appt.timeSlot}<br>
                                    <strong>Doctor:</strong> ${appt.doctorName}
                                </div>
                            </div>
                        </div>

                        <table class="details-table">
                            <thead>
                                <tr>
                                    <th>Description</th>
                                    <th style="text-align: right;">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>
                                        <strong>OPD Consultation</strong><br>
                                        <span style="color: #666; font-size: 11px;">${appt.reason || 'General Checkup'}</span>
                                    </td>
                                    <td style="text-align: right; font-weight: bold; color: ${appt.status === 'COMPLETED' ? 'green' : 'blue'};">${appt.status}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div class="footer">
                        This is a computer-generated receipt from ${hospital.name} | For queries, contact ${hospital.phone || 'hospital administration'}
                    </div>
                </div>
                
                <script>window.onload = function() { window.print(); };</script>
            </body>
            </html>
        `;

        printWindow.document.write(printContent);
        printWindow.document.close();
    };

    // Filter appointments based on status and search query
    const filteredAppointments = appointments.filter(appt => {
        // Status Filter
        if (statusFilter !== 'ALL' && appt.status !== statusFilter) return false;

        // Search Query Filter
        if (!searchQuery.trim()) return true;

        const query = searchQuery.toLowerCase();
        return (
            appt.patientName?.toLowerCase().includes(query) ||
            appt.doctorName?.toLowerCase().includes(query) ||
            appt.patientPhone?.toLowerCase().includes(query) ||
            appt.reason?.toLowerCase().includes(query)
        );
    });

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto">
            {/* Header Section */}
            <FadeInSection>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-200 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Appointments</h1>
                        <p className="text-gray-500 mt-2 text-sm font-medium">
                            Manage patient schedules, visits, and doctor availability.
                        </p>
                    </div>
                    <div className="flex gap-3">
                        {canSchedule && (
                            <div className="relative z-20">
                                <Button
                                    variant="primary"
                                    onClick={() => setShowActionMenu(!showActionMenu)}
                                    className="relative bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all px-4 py-2 rounded-xl font-semibold text-sm flex items-center"
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    New Appointment
                                    <ChevronRight className={`w-3.5 h-3.5 ml-2 transition-transform duration-200 ${showActionMenu ? 'rotate-90' : ''}`} />
                                </Button>

                                {showActionMenu && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() => setShowActionMenu(false)}
                                        />
                                        <div className="absolute right-0 mt-3 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                            <button
                                                onClick={() => {
                                                    setShowModal(true);
                                                    setShowActionMenu(false);
                                                }}
                                                className="w-full px-5 py-4 text-left hover:bg-blue-50 transition-colors flex items-center gap-4 group"
                                            >
                                                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                                                    <Calendar className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900">Book Appointment</p>
                                                    <p className="text-xs text-gray-500 font-medium">Schedule a patient visit</p>
                                                </div>
                                            </button>
                                            {canAdmit && (
                                                <button
                                                    onClick={() => {
                                                        navigate(isReceptionist ? '/reception/patient/admission' : '/admin/patient/admission');
                                                        setShowActionMenu(false);
                                                    }}
                                                    className="w-full px-5 py-4 text-left hover:bg-purple-50 transition-colors flex items-center gap-4 group border-t border-gray-50"
                                                >
                                                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform">
                                                        <UserPlus className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-gray-900">Record Admission</p>
                                                        <p className="text-xs text-gray-500 font-medium">Admit a new patient</p>
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </FadeInSection>

            <FadeInSection delay={200}>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {[
                        { label: 'Today', value: appointments.filter(a => a.appointmentDate === selectedDate && a.status === 'SCHEDULED').length, icon: Clock, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100' },
                        { label: 'Scheduled', value: appointments.filter(a => a.status === 'SCHEDULED').length, icon: Calendar, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100' },
                        { label: 'Completed', value: appointments.filter(a => a.status === 'COMPLETED').length, icon: Check, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' },
                        { label: 'Cancelled', value: appointments.filter(a => a.status === 'CANCELLED').length, icon: X, color: 'red', bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100' }
                    ].map((stat, index) => (
                        <Card key={index} className={`p-4 border ${stat.border} shadow-sm hover:shadow-md transition-all duration-200 bg-white`}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className={`text-xs font-bold uppercase tracking-wider ${stat.text} mb-1`}>{stat.label}</p>
                                    <h3 className="text-2xl font-black text-gray-900">{stat.value}</h3>
                                </div>
                                <div className={`p-3 rounded-xl ${stat.bg} ${stat.text}`}>
                                    <stat.icon className="w-6 h-6" />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </FadeInSection>

            {/* Controls Toolbar */}
            <FadeInSection delay={400}>
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search patient, doctor..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm font-medium"
                            />
                        </div>

                        {/* Date Filters */}
                        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                            {['today', 'upcoming', 'yesterday', 'recent', 'all'].map((filter) => (
                                <button
                                    key={filter}
                                    onClick={() => setDateFilter(filter)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all whitespace-nowrap ${dateFilter === filter
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                                        } ${filter === 'all' ? 'col-span-2 sm:col-span-1' : ''}`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Status Filters */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-4 border-t border-gray-100">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Filter by Status:</span>
                        <div className="grid grid-cols-2 sm:flex items-center gap-2">
                            {[
                                { id: 'ALL', label: 'All Status' },
                                { id: 'SCHEDULED', label: 'Scheduled' },
                                { id: 'COMPLETED', label: 'Completed' },
                                { id: 'CANCELLED', label: 'Cancelled' }
                            ].map((stat) => (
                                <button
                                    key={stat.id}
                                    onClick={() => setStatusFilter(stat.id)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border ${statusFilter === stat.id
                                        ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-sm'
                                        : 'bg-transparent border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50 uppercase'
                                        }`}
                                >
                                    {stat.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </FadeInSection>

            {/* Appointments Grid */}
            <div className="min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
                        <p className="text-gray-500 font-medium animate-pulse">Loading appointments...</p>
                    </div>
                ) : filteredAppointments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-96 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 text-center p-8">
                        <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                            {searchQuery ? <Search className="w-8 h-8 text-gray-400" /> : <Calendar className="w-8 h-8 text-gray-400" />}
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">
                            {searchQuery ? 'No matches found' : 'No appointments found'}
                        </h3>
                        <p className="text-gray-500 text-sm max-w-xs mx-auto mb-6">
                            {searchQuery
                                ? `We couldn't find any appointments matching "${searchQuery}"`
                                : `No appointments found for the selected filter.`
                            }
                        </p>
                        {searchQuery ? (
                            <Button variant="outline" size="sm" onClick={() => setSearchQuery('')}>Clear Search</Button>
                        ) : (
                            <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                                <Plus className="w-4 h-4 mr-2" />
                                Schedule First Appointment
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredAppointments.map((appt, index) => (
                            <FadeInSection key={appt.id} delay={index * 50}>
                                <div
                                    onClick={() => setSelectedAppt(appt)}
                                    className="group bg-white border border-gray-200 rounded-xl p-5 hover:shadow-lg hover:border-blue-200 transition-all duration-300 cursor-pointer relative overflow-hidden"
                                >
                                    {/* Status Indicator Strip */}
                                    <div className={`absolute top-0 left-0 w-1.5 h-full ${appt.status === 'COMPLETED' ? 'bg-emerald-500' :
                                        appt.status === 'CANCELLED' ? 'bg-red-500' :
                                            appt.status === 'ADMITTED' ? 'bg-purple-500' : 'bg-blue-500'
                                        }`} />

                                    <div className="flex justify-between items-start mb-4 pl-3">
                                        <div>
                                            <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                                                {appt.patientName}
                                            </h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${getStatusColor(appt.status)}`}>
                                                    {appt.status}
                                                </span>
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    Today
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-lg font-black text-gray-900 leading-none">{appt.timeSlot}</div>
                                            <div className="text-[11px] items-center gap-1 text-gray-400 mt-1 uppercase font-bold tracking-wider">Time Slot</div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 pl-3 border-t border-gray-100 pt-3">
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <User className="w-4 h-4 text-gray-400" />
                                            <span className="truncate">{appt.doctorName}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <MapPin className="w-4 h-4 text-gray-400" />
                                            <span className="truncate">{appt.contactNumber || appt.patientPhone || 'No contact info'}</span>
                                        </div>
                                    </div>

                                    <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                                        <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                                            <ChevronRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </div>
                            </FadeInSection>
                        ))}
                    </div>
                )}
            </div>

            {/* Enhanced Modal for New Appointment */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto p-8 bg-white relative animate-fadeIn shadow-2xl">
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-2 transition-all"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                    <Calendar className="w-6 h-6" />
                                </div>
                                Book New Appointment
                            </h2>
                            <p className="text-gray-500 mt-2 ml-13">Fill in patient details and schedule appointment</p>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-6">
                            {/* Patient Information Section */}
                            <div className="bg-gradient-to-br from-blue-50 to-white p-6 rounded-xl border border-blue-100">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <User className="w-5 h-5 text-blue-600" />
                                    Patient Information
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="md:col-span-2">
                                        <Input
                                            label="Patient Name"
                                            value={newAppt.patientName}
                                            onChange={handlePatientNameChange}
                                            list="patient-list"
                                            required
                                            placeholder="Search existing or enter new patient"
                                        />
                                        <datalist id="patient-list">
                                            {patients.map(p => (
                                                <option key={p.id} value={p.patientName}>{p.contactNumber}</option>
                                            ))}
                                        </datalist>
                                    </div>
                                    <Input
                                        label="Mobile Number"
                                        value={newAppt.patientPhone}
                                        onChange={handleApptPhoneChange}
                                        placeholder="Enter Mobile Number"
                                        required
                                    />
                                    <Input
                                        label="Email (Optional)"
                                        type="email"
                                        value={newAppt.patientEmail}
                                        onChange={(e) => setNewAppt({ ...newAppt, patientEmail: e.target.value })}
                                        placeholder="patient@email.com"
                                    />
                                    <Input
                                        label="Age"
                                        type="number"
                                        value={newAppt.age}
                                        onChange={(e) => setNewAppt({ ...newAppt, age: e.target.value })}
                                        placeholder="Enter age"
                                        required
                                    />
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Gender <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                            value={newAppt.gender}
                                            onChange={(e) => setNewAppt({ ...newAppt, gender: e.target.value })}
                                            required
                                        >
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <Input
                                            label="Address (Optional)"
                                            value={newAppt.address}
                                            onChange={(e) => setNewAppt({ ...newAppt, address: e.target.value })}
                                            placeholder="Enter patient address"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Appointment Details Section */}
                            <div className="bg-gradient-to-br from-purple-50 to-white p-6 rounded-xl border border-purple-100">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-purple-600" />
                                    Appointment Details
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Input
                                        label="Appointment Date"
                                        type="date"
                                        value={newAppt.appointmentDate}
                                        onChange={(e) => setNewAppt({ ...newAppt, appointmentDate: e.target.value })}
                                        required
                                    />
                                    <Input
                                        label="Time Slot"
                                        type="time"
                                        value={newAppt.timeSlot}
                                        onChange={(e) => setNewAppt({ ...newAppt, timeSlot: e.target.value })}
                                        required
                                    />
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Assign Doctor <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all hover:border-blue-400"
                                            value={newAppt.doctorName}
                                            onChange={(e) => setNewAppt({ ...newAppt, doctorName: e.target.value })}
                                            required
                                        >
                                            <option value="">Select Doctor</option>
                                            {doctors.map(doc => (
                                                <option key={doc.id} value={`${doc.name} (${doc.specialization})`}>
                                                    {doc.name} - {doc.specialization}
                                                </option>
                                            ))}
                                        </select>
                                        {doctors.length === 0 && (
                                            <p className="mt-1 text-xs text-amber-600">No doctors available. Please add doctors first.</p>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Reason for Visit <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                                            rows="2"
                                            value={newAppt.reason}
                                            onChange={(e) => setNewAppt({ ...newAppt, reason: e.target.value })}
                                            placeholder="Brief reason for appointment"
                                            required
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Symptoms (Optional)
                                        </label>
                                        <textarea
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                                            rows="3"
                                            value={newAppt.symptoms}
                                            onChange={(e) => setNewAppt({ ...newAppt, symptoms: e.target.value })}
                                            placeholder="Describe any symptoms..."
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 hover:bg-gray-50"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all"
                                >
                                    <Calendar className="w-4 h-4 mr-2" />
                                    Book Appointment
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}

            {/* Appointment Details Modal */}
            {selectedAppt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <Card className="w-full max-w-md p-0 bg-white relative animate-in fade-in zoom-in-95 duration-200 overflow-hidden shadow-2xl">
                        {/* Modal Header */}
                        <div className="bg-gray-50 px-5 py-3 border-b border-gray-100 flex justify-between items-start">
                            <div className="pr-8">
                                <div className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide mb-1.5 ${getStatusColor(selectedAppt.status)}`}>
                                    {selectedAppt.status}
                                </div>
                                <h2 className="text-xl font-black text-gray-900 leading-tight">{selectedAppt.patientName}</h2>
                                <p className="text-gray-500 font-medium text-xs mt-0.5 flex items-center gap-1.5">
                                    <MapPin className="w-3 h-3" />
                                    {selectedAppt.patientPhone || 'No contact provided'}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedAppt(null)}
                                className="text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full p-2 transition-all">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Scheduled For</label>
                                    <div className="flex items-center gap-2 text-gray-900 font-semibold text-sm">
                                        <Calendar className="w-3.5 h-3.5 text-blue-500" />
                                        {selectedAppt.appointmentDate}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Time Slot</label>
                                    <div className="flex items-center gap-2 text-gray-900 font-bold text-base">
                                        <Clock className="w-3.5 h-3.5 text-blue-500" />
                                        {selectedAppt.timeSlot}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Assigned Doctor</label>
                                <div className="flex items-center gap-2.5 p-2.5 bg-blue-50 rounded-lg border border-blue-100">
                                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                                        Dr
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-900 text-xs">{selectedAppt.doctorName}</p>
                                        <p className="text-[10px] text-blue-600 font-medium">Specialist</p>
                                    </div>
                                </div>
                            </div>

                            {selectedAppt.reason && (
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reason for Visit</label>
                                    <div className="bg-gray-50 p-3 rounded-lg text-gray-700 text-xs leading-relaxed border border-gray-100">
                                        {selectedAppt.reason}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-5 py-2 bg-white border-t border-gray-100">
                            <Button
                                variant="outline"
                                className="w-full border-blue-200 text-blue-600 hover:bg-blue-50 text-[10px] py-1.5"
                                onClick={() => handlePrintReceipt(selectedAppt)}
                            >
                                <Printer className="w-3 h-3 mr-1.5" />
                                Print Appointment Receipt
                            </Button>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 grid grid-cols-2 gap-2.5">
                            {selectedAppt.status !== 'COMPLETED' && selectedAppt.status !== 'CANCELLED' && (
                                <>
                                    <Button
                                        variant="primary"
                                        className="bg-emerald-600 hover:bg-emerald-700 shadow-md text-xs py-2"
                                        onClick={() => handleStatusUpdate(selectedAppt.id, 'COMPLETED')}
                                    >
                                        <Check className="w-3.5 h-3.5 mr-1.5" />
                                        Mark Completed
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="border-red-200 text-red-600 hover:bg-red-50 text-xs py-2"
                                        onClick={() => {
                                            if (window.confirm('Are you sure you want to cancel this appointment?')) {
                                                handleStatusUpdate(selectedAppt.id, 'CANCELLED');
                                            }
                                        }}
                                    >
                                        <X className="w-3.5 h-3.5 mr-1.5" />
                                        Cancel Booking
                                    </Button>
                                </>
                            )}
                            {(selectedAppt.status === 'COMPLETED' || selectedAppt.status === 'CANCELLED') && (
                                <Button variant="outline" onClick={() => setSelectedAppt(null)} className="col-span-2 py-2 text-xs">
                                    Close Details
                                </Button>
                            )}
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default Appointments;
