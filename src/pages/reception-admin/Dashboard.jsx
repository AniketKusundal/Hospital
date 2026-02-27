import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, Users, Activity, Clock,
    Plus, UserPlus, FileText, CheckCircle,
    ChevronRight, ArrowUpRight, TrendingUp, Search
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useHospital } from '../../contexts/HospitalContext';
import { getAppointments } from '../../services/appointmentService';
import { getPatients } from '../../services/patientService';

const StatCard = ({ title, value, icon: Icon, color, onClick }) => (
    <div
        onClick={onClick}
        className="bg-white rounded-2xl p-4 border border-gray-100 shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden"
    >
        <div className={`absolute top-0 right-0 w-16 h-16 bg-${color}-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-125 transition-transform duration-500`}></div>
        <div className="relative z-10 flex items-center justify-between">
            <div className="min-w-0">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 group-hover:text-gray-900 transition-colors">{title}</p>
                <h3 className={`text-2xl font-black text-${color}-600 group-hover:scale-105 transition-transform origin-left`}>{value}</h3>
            </div>
            <div className={`p-2.5 rounded-xl bg-${color}-50 text-${color}-600 group-hover:rotate-12 group-hover:bg-${color}-100 transition-all duration-300`}>
                <Icon className="w-6 h-6" />
            </div>
        </div>
    </div>
);

const ReceptionDashboard = () => {
    const { currentHospital } = useHospital();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [recentPatients, setRecentPatients] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            loadDashboardData();
        }
    }, [currentHospital?.hospitalId]);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            const todayStr = new Date().toISOString().split('T')[0];
            const [appts, patients] = await Promise.all([
                getAppointments(currentHospital.hospitalId, todayStr),
                getPatients(currentHospital.hospitalId)
            ]);

            setAppointments(appts || []);
            // Sort patients by creation date desc
            const sortedPatients = (patients || []).sort((a, b) =>
                (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
            ).slice(0, 5);
            setRecentPatients(sortedPatients);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const stats = {
        today: appointments.length,
        scheduled: appointments.filter(a => a.status === 'SCHEDULED').length,
        completed: appointments.filter(a => a.status === 'COMPLETED').length,
        admitted: recentPatients.filter(p => p.status === 'ADMITTED').length
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <p className="text-gray-500 font-medium animate-pulse">Initializing reception console...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
            {/* Elegant Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-100 pb-8">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[11px] font-bold uppercase tracking-widest border border-blue-100">
                            Reception Console
                        </span>
                        <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
                    </div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight">Main desk hub</h1>
                    <p className="text-gray-500 text-sm font-medium flex items-center gap-2">
                        Welcome back! You have <span className="text-blue-600 font-bold">{stats.scheduled} scheduled</span> appointments for today.
                    </p>
                </div>
                <div className="flex gap-3">
                    <Button
                        onClick={() => navigate('/reception/appointments')}
                        className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200 group px-6"
                    >
                        <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform" />
                        Book Appointment
                    </Button>
                </div>
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Total Today"
                    value={stats.today}
                    icon={Calendar}
                    color="blue"
                    onClick={() => navigate('/reception/appointments')}
                />
                <StatCard
                    title="Scheduled"
                    value={stats.scheduled}
                    icon={Clock}
                    color="amber"
                    onClick={() => navigate('/reception/appointments')}
                />
                <StatCard
                    title="Completed"
                    value={stats.completed}
                    icon={CheckCircle}
                    color="emerald"
                    onClick={() => navigate('/reception/appointments')}
                />
                <StatCard
                    title="Active Patients"
                    value={stats.admitted}
                    icon={Users}
                    color="indigo"
                    onClick={() => navigate('/reception/patients')}
                />
            </div>

            {/* Main Content Feed - Streamlined */}
            <div className="grid grid-cols-1 gap-8">
                {/* Full Width Column: Appointments & Patients */}
                <div className="space-y-8">
                    {/* Today's Schedule Card */}
                    <Card className="overflow-hidden border-none shadow-xl shadow-gray-100/50">
                        <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gradient-to-r from-gray-50/50 to-white">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900">Today's schedule</h3>
                                    <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Live View</p>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="md"
                                className="text-sm font-bold hover:scale-105 hover:bg-blue-50 hover:text-blue-700 transition-all duration-300"
                                onClick={() => navigate('/reception/appointments')}
                            >
                                View full list
                            </Button>
                        </div>
                        <div className="p-0">
                            {appointments.length === 0 ? (
                                <div className="p-16 text-center">
                                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <Calendar className="w-10 h-10 text-gray-300" />
                                    </div>
                                    <p className="text-gray-600 font-bold text-lg mb-6">No appointments for today</p>
                                    <Button
                                        variant="primary"
                                        className="py-3 px-8 text-sm font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-700 hover:scale-110 active:scale-95 transition-all duration-300 shadow-lg shadow-blue-200"
                                        onClick={() => navigate('/reception/appointments')}
                                    >
                                        Book your first one
                                    </Button>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-50">
                                    {appointments.slice(0, 8).map((appt) => (
                                        <div key={appt.id} className="group p-4 hover:bg-blue-50/30 transition-all flex items-center justify-between cursor-pointer" onClick={() => navigate('/reception/appointments')}>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-xl border border-gray-100 flex flex-col items-center justify-center shadow-sm group-hover:border-blue-200 transition-colors">
                                                    <span className="text-[11px] font-black text-gray-400 uppercase leading-none mb-1">Time</span>
                                                    <span className="text-sm font-black text-gray-900">{appt.timeSlot}</span>
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{appt.patientName}</h4>
                                                    <p className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mt-0.5">
                                                        <Activity className="w-3 h-3" />
                                                        {appt.doctorName}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4 text-right">
                                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${appt.status === 'SCHEDULED' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                                                    appt.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                                        'bg-gray-50 text-gray-600 border border-gray-100'
                                                    }`}>
                                                    {appt.status}
                                                </span>
                                                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-1 group-hover:text-blue-600 transition-all" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </Card>

                    {/* Recently Registered Patients */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between px-2">
                            <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                <Users className="w-5 h-5 text-gray-400" />
                                Recently registered
                            </h3>
                            <button className="text-xs font-bold text-blue-600 hover:text-blue-700 uppercase tracking-widest" onClick={() => navigate('/reception/patients')}>
                                See all
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {recentPatients.length === 0 ? (
                                <p className="text-gray-500 text-sm italic col-span-full py-8 text-center bg-white rounded-2xl border border-dashed border-gray-200 shadow-sm">No recent patients registered</p>
                            ) : (
                                recentPatients.map(p => (
                                    <div
                                        key={p.id}
                                        className="bg-white p-5 rounded-2xl border border-gray-100 shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group"
                                        onClick={() => navigate(`/reception/patients/${p.id}`)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-sm group-hover:rotate-6 transition-transform shadow-lg shadow-blue-200">
                                                {p.fullName?.charAt(0)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-black text-gray-900 truncate group-hover:text-blue-600 transition-colors uppercase text-sm tracking-tight mb-0.5">{p.fullName}</p>
                                                <div className="flex items-center gap-2">
                                                    <span className="p-1 bg-gray-50 rounded-md text-[10px] text-gray-400 font-black tracking-widest uppercase border border-gray-100">{p.pid}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReceptionDashboard;