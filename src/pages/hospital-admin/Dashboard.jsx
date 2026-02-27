import { useState, useEffect } from 'react';
import { Users, IndianRupee, UserPlus, Activity, Filter, Calendar, Stethoscope, Clock, CheckCircle, XCircle, CalendarClock, Wallet, TrendingUp, ChevronRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import FadeInSection from '../../components/common/FadeInSection';
import { useHospital } from '../../contexts/HospitalContext';
import { getEmployees } from '../../services/employeeService';
import { getPatients } from '../../services/patientService';
import { getAppointments } from '../../services/appointmentService';
import { getExpenses } from '../../services/expenseService';
import { formatDateForInput } from '../../utils/dateUtils';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip
} from 'recharts';

const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden cursor-default">
        <div className={`absolute top-0 right-0 w-16 h-16 bg-${color}-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-125 transition-transform duration-500`}></div>

        <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0">
                <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-0.5 group-hover:text-blue-600 transition-colors">{value}</h3>
                <p className="text-[11px] font-bold text-gray-500 tracking-wide group-hover:text-gray-700 transition-colors">{title}</p>
            </div>

            <div className={`shrink-0 p-2 rounded-lg bg-${color}-50 text-${color}-600 group-hover:rotate-12 group-hover:bg-${color}-100 transition-all duration-300`}>
                <Icon className="w-5 h-5" />
            </div>
        </div>
    </div>
);

const HospitalDashboard = () => {
    const { currentHospital, loading: hospitalLoading } = useHospital();
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalPatients: 0,
        monthlyIncome: 0,
        newAdmissions: 0,
        totalStaff: 0,
        totalDoctors: 0,
        todayAppointments: 0,
        upcomingAppointments: 0,
        completedAppointments: 0,
        cancelledAppointments: 0,
        totalExpenses: 0
    });
    const [filter, setFilter] = useState('monthly');
    const [pieData, setPieData] = useState([]);
    const [todayAppointments, setTodayAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    const COLORS = ['#3b82f6', '#14b8a6', '#6366f1', '#f43f5e', '#0ea5e9']; // Blue, Teal, Indigo, Rose, Sky

    // Initial data fetch
    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchDashboardData();
        }
    }, [currentHospital, filter]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const hid = currentHospital.hospitalId;

            // Fetch Real Data
            // 1. Patients
            const patientsList = await getPatients(hid);
            const patients = patientsList.map(p => ({
                ...p,
                createdAt: p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt || Date.now())
            }));

            // 2. Staff
            const staff = await getEmployees(hid);

            // 3. Appointments - Fetch all appointments
            const today = formatDateForInput(new Date());
            const allAppointments = await getAppointments(hid);
            const todayAppts = await getAppointments(hid, today);

            // Calculate appointment stats
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const todayEnd = new Date(todayStart);
            todayEnd.setDate(todayEnd.getDate() + 1);

            const todayCount = allAppointments.filter(a => {
                const apptDate = new Date(a.appointmentDate);
                return apptDate >= todayStart && apptDate < todayEnd;
            }).length;

            const upcomingCount = allAppointments.filter(a => {
                const apptDate = new Date(a.appointmentDate);
                return apptDate >= todayEnd && a.status === 'SCHEDULED';
            }).length;

            const completedCount = allAppointments.filter(a => a.status === 'COMPLETED').length;
            const cancelledCount = allAppointments.filter(a => a.status === 'CANCELLED').length;

            // Store today's appointments for display
            setTodayAppointments(todayAppts.slice(0, 2)); // Show only first 2

            // --- FILTERING ---
            let startDate = new Date();

            // Adjust start date based on filter
            if (filter === 'daily') {
                startDate.setHours(0, 0, 0, 0);
            } else if (filter === 'weekly') {
                startDate.setDate(now.getDate() - 7);
            } else if (filter === 'monthly') {
                startDate.setDate(1); // Start of this month
                startDate.setHours(0, 0, 0, 0);
            } else if (filter === 'yearly') {
                startDate.setMonth(0, 1); // Start of this year
                startDate.setHours(0, 0, 0, 0);
            } else {
                startDate = new Date(0); // All time
            }

            const filteredPatients = patients.filter(p => p.createdAt >= startDate);

            // --- STATS CALCULATION ---
            // Calculate Revenue: Sum of admissionFee where paymentStatus is COLLECTED
            const income = filteredPatients.reduce((sum, p) => {
                if (p.paymentStatus === 'COLLECTED') {
                    return sum + (Number(p.admissionFee) || 0);
                }
                return sum;
            }, 0);


            // Calculate Doctors count
            const doctorsCount = staff.filter(s => s.role?.toUpperCase() === 'DOCTOR').length;

            // 4. Fetch Expenses
            const allExpenses = await getExpenses(hid);
            const expenses = allExpenses.map(e => ({
                ...e,
                date: e.date?.toDate ? e.date.toDate() : new Date(e.date || Date.now())
            }));

            // Filter expenses by date range
            const filteredExpenses = expenses.filter(e => e.date >= startDate);

            // Calculate total expenses
            const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

            setStats({
                totalPatients: filteredPatients.length,
                monthlyIncome: income,
                totalStaff: staff.length,
                totalDoctors: doctorsCount,
                todayAppointments: todayCount,
                upcomingAppointments: upcomingCount,
                completedAppointments: completedCount,
                cancelledAppointments: cancelledCount,
                totalExpenses: totalExpenses
            });

            // --- PIE DATA (Staff) ---
            const roles = {};
            staff.forEach(s => {
                // Normalize role: fallback to 'OTHER' if missing, uppercase and replace _ with space
                const roleName = (s.role || 'OTHER').toUpperCase().replace('_', ' ');
                roles[roleName] = (roles[roleName] || 0) + 1;
            });

            // Map to pie chart format
            const calculatedPieData = Object.keys(roles).map(r => ({
                name: r,
                value: roles[r]
            })).sort((a, b) => b.value - a.value); // Sort by quantity

            setPieData(calculatedPieData);

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
            setLastUpdated(new Date());
        }
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 18) return 'Good Afternoon';
        return 'Good Evening';
    };

    if (hospitalLoading || loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="relative">
                    <div className="w-12 h-12 border-3 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                    <div className="mt-4 text-gray-500 font-medium animate-pulse text-sm">Loading Dashboard...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[1600px] mx-auto space-y-5 pb-10">
            {/* Header Section */}
            <FadeInSection>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="px-2.5 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[11px] font-bold uppercase tracking-wider">
                                {currentHospital?.name ? currentHospital.name.charAt(0).toUpperCase() + currentHospital.name.slice(1).toLowerCase() : 'Hospital admin'}
                            </span>
                        </div>
                        <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                            {getGreeting()}, admin <span className="text-2xl">👋</span>
                        </h1>
                        <p className="text-gray-500 font-medium text-sm mt-0.5">
                            Daily hospital activity overview
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-1.5 shadow-sm hover:shadow-md transition-shadow">
                            <Calendar className="w-3.5 h-3.5 text-gray-400 mr-2" />
                            <select
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="bg-transparent border-none text-xs font-semibold text-gray-700 focus:ring-0 cursor-pointer outline-none"
                            >
                                <option value="daily">Today's Data</option>
                                <option value="weekly">This Week</option>
                                <option value="monthly">This Month</option>
                                <option value="yearly">This Year</option>
                                <option value="overall">All Time</option>
                            </select>
                        </div>

                        <Button
                            variant="primary"
                            onClick={() => navigate('/admin/appointments')}
                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg rounded-lg py-2 px-4 text-xs"
                        >
                            <CalendarClock className="w-3.5 h-3.5 mr-1.5" />
                            New Appointment
                        </Button>

                        <button
                            onClick={() => fetchDashboardData()}
                            className="p-2 text-gray-500 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-blue-600 transition-colors"
                            title="Refresh data"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </FadeInSection>

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <FadeInSection delay={100}>
                    <StatCard title="Total patients" value={stats.totalPatients} icon={Users} color="blue" />
                </FadeInSection>
                <FadeInSection delay={200}>
                    <StatCard title="Revenue" value={`₹${stats.monthlyIncome.toLocaleString()}`} icon={IndianRupee} color="teal" />
                </FadeInSection>
                <FadeInSection delay={300}>
                    <StatCard title="Expenses" value={`₹${stats.totalExpenses.toLocaleString()}`} icon={Wallet} color="rose" />
                </FadeInSection>
                <FadeInSection delay={400}>
                    <StatCard title="Doctors" value={stats.totalDoctors} icon={Stethoscope} color="sky" />
                </FadeInSection>
                <FadeInSection delay={500}>
                    <StatCard title="Total staff" value={stats.totalStaff} icon={Activity} color="indigo" />
                </FadeInSection>
            </div>


            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-5">
                {/* Today's Appointments List - Enhanced */}
                {todayAppointments.length > 0 && (
                    <FadeInSection delay={700}>
                        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-base font-bold text-gray-900">Today's appointments</h3>
                                    <p className="text-xs text-gray-500">Upcoming visits for today</p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate('/admin/appointments')}
                                    className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 text-xs"
                                >
                                    View All
                                    <ChevronRight className="w-3 h-3 ml-1" />
                                </Button>
                            </div>
                            <div className="space-y-3">
                                {todayAppointments.map((appt) => (
                                    <div
                                        key={appt.id}
                                        className="group flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-gray-50 border border-transparent hover:border-blue-100 hover:bg-white hover:shadow-sm rounded-lg transition-all cursor-pointer"
                                        onClick={() => navigate('/admin/appointments')}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-base shadow-sm group-hover:scale-105 transition-transform">
                                                {appt.patientName.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 text-sm group-hover:text-blue-600 transition-colors">{appt.patientName}</h4>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="flex items-center text-[11px] text-gray-500 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                                                        <Stethoscope className="w-2.5 h-2.5 mr-1" />
                                                        {appt.doctorName}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between sm:block sm:text-right pl-[52px] sm:pl-0 mt-2 sm:mt-0">
                                            <p className="font-bold text-gray-900 text-sm">{appt.timeSlot}</p>
                                            <span className={`inline-block mt-0.5 text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${appt.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-700' :
                                                appt.status === 'COMPLETED' ? 'bg-teal-100 text-teal-700' :
                                                    appt.status === 'ADMITTED' ? 'bg-indigo-100 text-indigo-700' :
                                                        'bg-rose-100 text-rose-700'
                                                }`}>
                                                {appt.status.charAt(0).toUpperCase() + appt.status.slice(1).toLowerCase()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </FadeInSection>
                )}
            </div>

            {/* Full Width Appointments Status Overview & Staff Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Appointment Summary Cards */}
                <FadeInSection delay={800}>
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-auto lg:h-[360px] flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-4">Appointments status overview</h3>
                        <div className="grid grid-cols-2 gap-3 flex-1">
                            <div className="p-3 bg-blue-50 rounded-lg text-center hover:bg-blue-100 transition-colors flex flex-col justify-center">
                                <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1.5" />
                                <div className="text-xl font-black text-gray-900">{stats.todayAppointments}</div>
                                <div className="text-[11px] font-bold text-blue-600 tracking-wide">Today</div>
                            </div>
                            <div className="p-3 bg-indigo-50 rounded-lg text-center hover:bg-indigo-100 transition-colors flex flex-col justify-center">
                                <CalendarClock className="w-5 h-5 text-indigo-600 mx-auto mb-1.5" />
                                <div className="text-xl font-black text-gray-900">{stats.upcomingAppointments}</div>
                                <div className="text-[11px] font-bold text-indigo-600 tracking-wide">Upcoming</div>
                            </div>
                            <div className="p-3 bg-teal-50 rounded-lg text-center hover:bg-teal-100 transition-colors flex flex-col justify-center">
                                <CheckCircle className="w-5 h-5 text-teal-600 mx-auto mb-1.5" />
                                <div className="text-xl font-black text-gray-900">{stats.completedAppointments}</div>
                                <div className="text-[11px] font-bold text-teal-600 tracking-wide">Done</div>
                            </div>
                            <div className="p-3 bg-rose-50 rounded-lg text-center hover:bg-rose-100 transition-colors flex flex-col justify-center">
                                <XCircle className="w-5 h-5 text-rose-600 mx-auto mb-1.5" />
                                <div className="text-xl font-black text-gray-900">{stats.cancelledAppointments}</div>
                                <div className="text-[11px] font-bold text-rose-600 tracking-wide">Cancelled</div>
                            </div>
                        </div>
                    </div>
                </FadeInSection>

                {/* Staff Distribution */}
                <FadeInSection delay={900}>
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-auto lg:h-[360px] flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-2">Staff distribution</h3>
                        <div className="flex-1 w-full flex flex-col md:flex-row items-center justify-between gap-6 px-4">
                            {/* Chart Area - Set explicit height and remove flex conflicts for stable rendering */}
                            <div className="h-[320px] md:h-64 w-full relative mb-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={pieData}
                                            innerRadius="0"
                                            outerRadius="85%"
                                            paddingAngle={0}
                                            dataKey="value"
                                            cx="50%"
                                            cy="50%"
                                            isAnimationActive={true}
                                        >
                                            {pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                            itemStyle={{ fontWeight: 'bold' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Legend Area - Right Side - Grid for mobile */}
                            <div className="w-full md:w-auto flex-shrink-0 grid grid-cols-2 md:grid-cols-1 gap-3 min-w-[180px]">
                                {pieData.map((item, index) => (
                                    <div key={item.name} className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-lg border border-gray-100">
                                        <div
                                            className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                        />
                                        <div className="flex items-center justify-between flex-1 gap-2 min-w-0">
                                            <span className="text-[10px] font-bold text-gray-700 truncate">
                                                {item.name.charAt(0).toUpperCase() + item.name.slice(1).toLowerCase().replace('_', ' ')}
                                            </span>
                                            <span className="text-xs font-black text-gray-900 bg-white px-1.5 py-0.5 rounded shadow-sm border border-gray-50">
                                                {item.value}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </FadeInSection>
            </div>
        </div>
    );
};

export default HospitalDashboard;
