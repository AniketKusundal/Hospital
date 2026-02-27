import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus, Search, Stethoscope, User, Users, ShieldCheck,
    Mail, Phone, Calendar, Grid, List, Edit, Key, UserCog,
    Activity, Clock, CheckCircle, XCircle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useHospital } from '../../contexts/HospitalContext';
import { getEmployees, toggleEmployeeStatus, reLinkEmployeeAccount } from '../../services/employeeService';
import { resetUserPassword } from '../../services/authService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import FadeInSection from '../../components/common/FadeInSection';

const StaffManagement = () => {
    const navigate = useNavigate();
    const { isReceptionist } = useAuth();
    const { currentHospital } = useHospital();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'list'
    const [selectedRole, setSelectedRole] = useState('all'); // 'all', 'NURSE', 'RECEPTIONIST', etc.

    useEffect(() => {
        loadEmployees();
    }, [currentHospital?.hospitalId, isReceptionist]);

    const loadEmployees = async () => {
        if (!currentHospital?.hospitalId) return;
        try {
            const data = await getEmployees(currentHospital.hospitalId);
            // Filter out doctors as they have their own section
            const filteredData = data.filter(emp => emp.role !== 'DOCTOR');
            setEmployees(filteredData);
        } catch (error) {
            console.error('Failed to load employees:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusToggle = async (id, currentStatus) => {
        // Prevent receptionists from toggling status of other receptionists
        // We need to find the employee to check their role, or rely on UI disabling.
        // For safety, let's find the employee in the state.
        const targetEmp = employees.find(e => e.id === id);
        if (isReceptionist && targetEmp?.role === 'RECEPTIONIST') return;

        try {
            await toggleEmployeeStatus(id, currentStatus);
            await loadEmployees();
        } catch (error) {
            console.error('Failed to toggle status:', error);
        }
    };

    const [showCredModal, setShowCredModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [credForm, setCredForm] = useState({ email: '', password: '' });

    const openCredModal = (emp) => {
        setSelectedEmployee(emp);
        setCredForm({ email: emp.email || '', password: '' });
        setShowCredModal(true);
    };

    const handleCredentialUpdate = async (e) => {
        e.preventDefault();
        try {
            if (window.confirm("This will update the staff member's login. Proceed?")) {
                await reLinkEmployeeAccount(selectedEmployee.id, credForm.email, credForm.password);
                alert("Login credentials updated successfully!");
                setShowCredModal(false);
                loadEmployees();
            }
        } catch (err) {
            console.error(err);
            if (err.code === 'auth/email-already-in-use') {
                alert("Error: This email is already linked to an account.\\n\\nTo reuse this email:\\n1. Go to Firebase Console > Authentication.\\n2. Delete the old user manually.\\n3. Try again here.");
            } else {
                alert("Failed to update credentials. " + err.message);
            }
        }
    };

    const getRoleIcon = (role, size = 'w-5 h-5') => {
        switch (role) {
            case 'NURSE': return <User className={size} />;
            case 'RECEPTIONIST': return <ShieldCheck className={size} />;
            case 'ADMIN': return <UserCog className={size} />;
            default: return <Users className={size} />;
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'NURSE': return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: 'text-green-600' };
            case 'RECEPTIONIST': return { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', icon: 'text-purple-600' };
            case 'ADMIN': return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: 'text-blue-600' };
            default: return { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', icon: 'text-gray-600' };
        }
    };

    const filteredEmployees = employees.filter(emp => {
        const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.email?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = selectedRole === 'all' || emp.role === selectedRole;
        return matchesSearch && matchesRole;
    });

    // Get role statistics
    const roleStats = {
        all: employees.length,
        NURSE: employees.filter(e => e.role === 'NURSE').length,
        RECEPTIONIST: employees.filter(e => e.role === 'RECEPTIONIST').length,
        ADMIN: employees.filter(e => e.role === 'ADMIN').length,
    };

    const activeCount = employees.filter(e => e.isActive).length;
    const inactiveCount = employees.length - activeCount;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
                    <p className="text-gray-500">Manage nurses, receptionists, and support staff</p>
                </div>
                <Button
                    variant="primary"
                    onClick={() => navigate('/admin/staff/add')}
                    className="bg-blue-600 hover:bg-blue-700 shadow-sm"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Staff
                </Button>
            </div>

            {/* Statistics Cards */}
            <FadeInSection>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                    <Card className="p-5 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">Total Staff</p>
                                <h3 className="text-3xl font-bold text-gray-900 mt-1">{employees.length}</h3>
                            </div>
                            <div className="p-3 bg-blue-100 rounded-xl">
                                <Users className="w-6 h-6 text-blue-600" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-5 bg-gradient-to-br from-green-50 to-white border-green-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">Active</p>
                                <h3 className="text-3xl font-bold text-gray-900 mt-1">{activeCount}</h3>
                            </div>
                            <div className="p-3 bg-green-100 rounded-xl">
                                <CheckCircle className="w-6 h-6 text-green-600" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-5 bg-gradient-to-br from-orange-50 to-white border-orange-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">Inactive</p>
                                <h3 className="text-3xl font-bold text-gray-900 mt-1">{inactiveCount}</h3>
                            </div>
                            <div className="p-3 bg-orange-100 rounded-xl">
                                <XCircle className="w-6 h-6 text-orange-600" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-5 bg-gradient-to-br from-purple-50 to-white border-purple-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">Nurses</p>
                                <h3 className="text-3xl font-bold text-gray-900 mt-1">{roleStats.NURSE}</h3>
                            </div>
                            <div className="p-3 bg-purple-100 rounded-xl">
                                <User className="w-6 h-6 text-purple-600" />
                            </div>
                        </div>
                    </Card>
                </div>
            </FadeInSection>

            {/* Filters and View Toggle */}
            <Card className="p-4">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    {/* Search */}
                    <div className="relative flex-1 max-w-md w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            placeholder="Search by name, role, or email..."
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Role Filter */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            onClick={() => setSelectedRole('all')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedRole === 'all'
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            All ({roleStats.all})
                        </button>
                        <button
                            onClick={() => setSelectedRole('NURSE')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedRole === 'NURSE'
                                ? 'bg-green-600 text-white shadow-md'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            Nurses ({roleStats.NURSE})
                        </button>
                        {!isReceptionist && (
                            <button
                                onClick={() => setSelectedRole('RECEPTIONIST')}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedRole === 'RECEPTIONIST'
                                    ? 'bg-purple-600 text-white shadow-md'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                            >
                                Receptionists ({roleStats.RECEPTIONIST})
                            </button>
                        )}
                    </div>

                    {/* View Toggle */}
                    <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => setViewMode('cards')}
                            className={`p-2 rounded-md transition-all ${viewMode === 'cards'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                                }`}
                            title="Card View"
                        >
                            <Grid className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-md transition-all ${viewMode === 'list'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                                }`}
                            title="List View"
                        >
                            <List className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </Card>

            {/* Content */}
            <FadeInSection delay={200}>
                {loading ? (
                    <Card className="p-12 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="text-gray-500 mt-4">Loading staff...</p>
                    </Card>
                ) : filteredEmployees.length === 0 ? (
                    <Card className="p-12 text-center">
                        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No staff found</h3>
                        <p className="text-gray-500">Try adjusting your search or filters</p>
                    </Card>
                ) : viewMode === 'cards' ? (
                    /* Card View */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredEmployees.map((employee) => {
                            const colors = getRoleColor(employee.role);
                            return (
                                <Card key={employee.id} className={`p-5 ${colors.bg} border ${colors.border} hover:shadow-lg transition-all duration-200`}>
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-12 h-12 ${colors.bg} rounded-xl border-2 ${colors.border} flex items-center justify-center overflow-hidden shrink-0`}>
                                                {employee.profilePhoto ? (
                                                    <img src={employee.profilePhoto} alt={employee.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    getRoleIcon(employee.role, 'w-6 h-6 ' + colors.icon)
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-900 text-lg line-clamp-1" title={employee.name}>{employee.name}</h3>
                                                <p className={`text-sm font-medium ${colors.text}`}>{employee.role}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleStatusToggle(employee.id, employee.isActive)}
                                            disabled={isReceptionist}
                                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${employee.isActive
                                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                                                } ${isReceptionist ? 'opacity-75 cursor-not-allowed' : ''}`}
                                        >
                                            {employee.isActive ? 'Active' : 'Inactive'}
                                        </button>
                                    </div>

                                    <div className="space-y-2 mb-4">
                                        {employee.email && (
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                                                <span className="truncate">{employee.email}</span>
                                            </div>
                                        )}
                                        {employee.contact && (
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                                                <span>{employee.contact}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                                            <span>Joined {new Date(employee.joinDate).toLocaleDateString()}</span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 pt-3 border-t border-gray-200">
                                        {!isReceptionist && employee.role === 'RECEPTIONIST' && (
                                            <button
                                                onClick={() => openCredModal(employee)}
                                                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-purple-600 bg-white border border-purple-200 rounded-lg hover:bg-purple-50 transition-all"
                                            >
                                                <Key className="w-4 h-4" />
                                                Password
                                            </button>
                                        )}
                                        <button
                                            onClick={() => navigate(`/admin/staff/edit/${employee.id}`)}
                                            disabled={isReceptionist && employee.role === 'RECEPTIONIST'}
                                            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-all ${isReceptionist && employee.role === 'RECEPTIONIST' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        >
                                            <Edit className="w-4 h-4" />
                                            Edit
                                        </button>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                ) : (
                    /* List View */
                    <Card className="overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Join Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-white">
                                    {filteredEmployees.map((employee) => {
                                        const colors = getRoleColor(employee.role);
                                        return (
                                            <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 ${colors.bg} rounded-lg`}>
                                                            {getRoleIcon(employee.role, 'w-5 h-5 ' + colors.icon)}
                                                        </div>
                                                        <div>
                                                            <div className="font-medium text-gray-900">{employee.name}</div>
                                                            {employee.email && <div className="text-xs text-gray-500">{employee.email}</div>}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${colors.bg} ${colors.text} border ${colors.border}`}>
                                                        {employee.role}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {employee.contact}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(employee.joinDate).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <button
                                                        onClick={() => handleStatusToggle(employee.id, employee.isActive)}
                                                        disabled={isReceptionist}
                                                        className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${employee.isActive
                                                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                                                            } ${isReceptionist ? 'opacity-75 cursor-not-allowed' : ''}`}
                                                    >
                                                        {employee.isActive ? 'Active' : 'Inactive'}
                                                    </button>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex gap-2 justify-end">
                                                        {!isReceptionist && employee.role === 'RECEPTIONIST' && (
                                                            <button
                                                                onClick={() => openCredModal(employee)}
                                                                className="text-purple-600 hover:text-purple-800 text-xs font-bold border border-purple-200 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 transition-all shadow-sm"
                                                            >
                                                                Change Password
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => navigate(`/admin/staff/edit/${employee.id}`)}
                                                            disabled={isReceptionist && employee.role === 'RECEPTIONIST'}
                                                            className={`text-blue-600 hover:text-blue-900 font-medium ${isReceptionist && employee.role === 'RECEPTIONIST' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                        >
                                                            Edit
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </FadeInSection>

            {/* Credential Update Modal */}
            {showCredModal && selectedEmployee && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 animate-in zoom-in-50 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Change Password</h2>
                                <p className="text-sm text-gray-500 mt-1">Update login credentials for {selectedEmployee.name}</p>
                            </div>
                            <button
                                onClick={() => setShowCredModal(false)}
                                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-2 transition-all"
                            >
                                <span className="text-2xl">&times;</span>
                            </button>
                        </div>

                        <div className="mb-6 p-4 bg-blue-50 text-blue-800 text-sm rounded-lg border border-blue-200">
                            <strong>💡 Tip:</strong> Enter a new password. If updating email, ensure it's unique.
                        </div>

                        <form onSubmit={handleCredentialUpdate} className="space-y-5">
                            <Input
                                label="Email Address"
                                type="email"
                                value={credForm.email}
                                onChange={(e) => setCredForm({ ...credForm, email: e.target.value })}
                                required
                                placeholder="new.email@hospital.com"
                            />

                            <Input
                                label="New Password"
                                type="password"
                                value={credForm.password}
                                onChange={(e) => setCredForm({ ...credForm, password: e.target.value })}
                                required
                                placeholder="Enter new password (min 6 characters)"
                                minLength={6}
                            />

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCredModal(false)}
                                    className="flex-1 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                                >
                                    Update Login
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffManagement;
