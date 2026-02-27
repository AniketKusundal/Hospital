import { useState, useEffect } from 'react';
import { Building2, Lock, Save, CheckCircle, Database, Download, Upload, AlertTriangle, FileSpreadsheet, Key, User, Mail, RefreshCw } from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { useAuth } from '../../contexts/AuthContext';
import { updateHospital } from '../../services/hospitalService';
import { updateUserPassword } from '../../services/authService';
import { getEmployees, reLinkEmployeeAccount } from '../../services/employeeService';
import { exportHospitalData, downloadDataAsJson, downloadDataAsExcel, importHospitalData } from '../../services/dataManagementService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';

const HospitalProfile = () => {
    const { currentHospital, refreshHospital } = useHospital();
    const { currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState('general');
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [importFile, setImportFile] = useState(null);

    // Receptionist Management State
    const [receptionists, setReceptionists] = useState([]);
    const [fetchingStaff, setFetchingStaff] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);
    const [selectedReceptionist, setSelectedReceptionist] = useState(null);
    const [resetForm, setResetForm] = useState({ email: '', password: '' });

    // Form States
    const [generalData, setGeneralData] = useState({
        name: '',
        email: '',
        contact: '',
        address: '',
        city: '',
        state: '',
        logoUrl: ''
    });

    const [passwordData, setPasswordData] = useState({
        newPassword: '',
        confirmPassword: ''
    });


    useEffect(() => {
        if (currentHospital) {
            setGeneralData({
                name: currentHospital.name || '',
                email: currentHospital.email || '',
                contact: currentHospital.contact || '',
                address: currentHospital.address || '',
                city: currentHospital.city || '',
                state: currentHospital.state || '',
                logoUrl: currentHospital.logoUrl || ''
            });

        }
    }, [currentHospital]);

    // Fetch receptionists when tab is active
    useEffect(() => {
        if (activeTab === 'receptionists' && currentHospital?.hospitalId) {
            fetchReceptionists();
        }
    }, [activeTab, currentHospital?.hospitalId]);

    const fetchReceptionists = async () => {
        setFetchingStaff(true);
        try {
            const data = await getEmployees(currentHospital.hospitalId);
            const filtered = data.filter(emp => emp.role === 'RECEPTIONIST');
            setReceptionists(filtered);
        } catch (error) {
            console.error('Failed to fetch receptionists:', error);
        } finally {
            setFetchingStaff(false);
        }
    };

    const openResetModal = (emp) => {
        setSelectedReceptionist(emp);
        setResetForm({ email: emp.email || '', password: '' });
        setShowResetModal(true);
    };

    const handleResetSubmit = async (e) => {
        e.preventDefault();
        if (resetForm.password.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }

        setLoading(true);
        try {
            await reLinkEmployeeAccount(selectedReceptionist.id, resetForm.email, resetForm.password);
            setSuccessMessage(`Credentials updated for ${selectedReceptionist.name}!`);
            setShowResetModal(false);
            fetchReceptionists();
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            console.error('Reset failed:', error);
            alert('Failed to update credentials: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGeneralSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await updateHospital(currentHospital.hospitalId, generalData);
            await refreshHospital();
            setSuccessMessage('Hospital details updated successfully!');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            console.error(error);
            alert('Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert("Passwords don't match");
            return;
        }
        if (passwordData.newPassword.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }

        setLoading(true);
        try {
            await updateUserPassword(currentUser, passwordData.newPassword);
            setSuccessMessage('Password updated successfully!');
            setPasswordData({ newPassword: '', confirmPassword: '' });
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            console.error(error);
            alert('Failed to update password. You may need to re-login.');
        } finally {
            setLoading(false);
        }
    };


    const handleExportJson = async () => {
        setLoading(true);
        try {
            const data = await exportHospitalData(currentHospital.hospitalId);
            const filename = `hospital_backup_${currentHospital.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.json`;
            downloadDataAsJson(data, filename);
            setSuccessMessage('Data exported as JSON successfully!');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            console.error('Export failed:', error);
            alert('Failed to export data');
        } finally {
            setLoading(false);
        }
    };

    const handleExportExcel = async () => {
        setLoading(true);
        try {
            const data = await exportHospitalData(currentHospital.hospitalId);
            const filename = `hospital_data_${currentHospital.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.xlsx`;
            downloadDataAsExcel(data, filename);
            setSuccessMessage('Data exported as Excel successfully!');
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            console.error('Export Excel failed:', error);
            alert('Failed to export Excel data');
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async () => {
        if (!importFile) return;

        if (!window.confirm('WARNING: Importing data will merge with existing records. This action cannot be undone. Are you sure you want to proceed?')) {
            return;
        }

        setLoading(true);
        const reader = new FileReader();

        reader.onload = async (e) => {
            try {
                const json = JSON.parse(e.target.result);
                const result = await importHospitalData(json, currentHospital.hospitalId);
                setSuccessMessage(`Import successful! Processed ${result.count} records.`);
                setImportFile(null);
                setTimeout(() => setSuccessMessage(''), 5000);
                await refreshHospital();
            } catch (err) {
                console.error('Import failed:', err);
                alert('Import failed: ' + err.message);
            } finally {
                setLoading(false);
            }
        };

        reader.onerror = () => {
            alert('Failed to read file');
            setLoading(false);
        };

        reader.readAsText(importFile);
    };

    return (
        <div className="space-y-4">
            <h1 className="text-xl font-bold text-gray-900">Hospital Settings & Profile</h1>

            {/* Success Notification */}
            {successMessage && (
                <div className="bg-green-50 text-green-800 p-4 rounded-lg flex items-center gap-2 animate-fadeIn border border-green-200">
                    <CheckCircle className="w-5 h-5" />
                    {successMessage}
                </div>
            )}

            {/* Tabs */}
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit overflow-x-auto">
                <button
                    onClick={() => setActiveTab('general')}
                    className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeTab === 'general' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <Building2 className="w-3.5 h-3.5 mr-1.5" />
                    General Details
                </button>
                <button
                    onClick={() => setActiveTab('receptionists')}
                    className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeTab === 'receptionists' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <User className="w-3.5 h-3.5 mr-1.5" />
                    Receptionists
                </button>
                <button
                    onClick={() => setActiveTab('security')}
                    className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeTab === 'security' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <Lock className="w-3.5 h-3.5 mr-1.5" />
                    Security
                </button>
                <button
                    onClick={() => setActiveTab('data')}
                    className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${activeTab === 'data' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <Database className="w-3.5 h-3.5 mr-1.5" />
                    Data Management
                </button>
            </div>

            {/* Content */}
            <Card className="p-6">
                {activeTab === 'general' && (
                    <form onSubmit={handleGeneralSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Hospital Name"
                                value={generalData.name}
                                onChange={(e) => setGeneralData({ ...generalData, name: e.target.value })}
                            />
                            <Input
                                label="Contact Number"
                                value={generalData.contact}
                                onChange={(e) => setGeneralData({ ...generalData, contact: e.target.value })}
                            />
                            <Input
                                label="Email Address"
                                value={generalData.email}
                                onChange={(e) => setGeneralData({ ...generalData, email: e.target.value })}
                            />
                            <Input
                                label="Logo URL"
                                value={generalData.logoUrl}
                                onChange={(e) => setGeneralData({ ...generalData, logoUrl: e.target.value })}
                                placeholder="https://example.com/logo.png"
                            />
                            <Input
                                label="Address"
                                value={generalData.address}
                                onChange={(e) => setGeneralData({ ...generalData, address: e.target.value })}
                                className="md:col-span-2"
                            />
                            <div className="grid grid-cols-2 gap-4 md:col-span-2">
                                <Input
                                    label="City"
                                    value={generalData.city}
                                    onChange={(e) => setGeneralData({ ...generalData, city: e.target.value })}
                                />
                                <Input
                                    label="State"
                                    value={generalData.state}
                                    onChange={(e) => setGeneralData({ ...generalData, state: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" variant="primary" loading={loading}>
                                <Save className="w-4 h-4 mr-2" />
                                Save Changes
                            </Button>
                        </div>
                    </form>
                )}


                {activeTab === 'security' && (
                    <form onSubmit={handlePasswordSubmit} className="space-y-6">
                        <div className="max-w-md">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">Change Admin Password</h3>
                            <div className="space-y-4">
                                <Input
                                    label="New Password"
                                    type="password"
                                    value={passwordData.newPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                />
                                <Input
                                    label="Confirm New Password"
                                    type="password"
                                    value={passwordData.confirmPassword}
                                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                />
                            </div>
                            <div className="mt-6">
                                <Button type="submit" variant="primary" loading={loading}>
                                    Update Password
                                </Button>
                            </div>
                        </div>
                    </form>
                )}

                {activeTab === 'data' && (
                    <div className="space-y-8">
                        <div>
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Data Management</h3>
                            <p className="text-gray-500 mb-6">Export your hospital data for backup or import to restore from a file.</p>
                        </div>

                        {/* Export Section */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 hover:shadow-md transition-shadow duration-300">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h4 className="font-bold text-gray-900 flex items-center gap-2">
                                        <Download className="w-5 h-5 text-blue-600" />
                                        Export Data
                                    </h4>
                                    <p className="text-sm text-gray-600 mt-1 max-w-xl">
                                        Download a complete backup of your hospital's data. You can choose between JSON (for backup/import) or Excel (for reporting).
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button variant="outline" onClick={handleExportJson} loading={loading} className="hover:scale-105 transition-transform">
                                        <Database className="w-4 h-4 mr-2" />
                                        Export JSON
                                    </Button>
                                    <Button variant="primary" onClick={handleExportExcel} loading={loading} className="hover:scale-105 transition-transform">
                                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                                        Export Excel
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Import Section */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 hover:shadow-md transition-shadow duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h4 className="font-bold text-gray-900 flex items-center gap-2">
                                        <Upload className="w-5 h-5 text-orange-600" />
                                        Import Data
                                    </h4>
                                    <p className="text-sm text-gray-600 mt-1 max-w-xl">
                                        Restore your hospital data from a previously exported **JSON** backup file.
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white p-3 rounded-lg border border-gray-200">
                                <div className="flex items-center gap-2 mb-4 text-orange-700 bg-orange-50 p-3 rounded-lg text-sm">
                                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                                    <p>
                                        <strong>Warning:</strong> Importing data will merge with existing records. If a record with the same ID exists, it will be overwritten. This action cannot be undone.
                                    </p>
                                </div>

                                <div className="flex items-center gap-4">
                                    <input
                                        type="file"
                                        accept=".json"
                                        onChange={(e) => setImportFile(e.target.files[0])}
                                        className="block w-full text-sm text-gray-500
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-full file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-blue-50 file:text-blue-700
                                            hover:file:bg-blue-100
                                        "
                                    />
                                    <Button
                                        variant="outline"
                                        onClick={handleImport}
                                        disabled={!importFile}
                                        loading={loading}
                                        className={!importFile ? 'opacity-50 cursor-not-allowed' : ''}
                                    >
                                        Start Import
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'receptionists' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-medium text-gray-900">Receptionist Accounts</h3>
                                <p className="text-sm text-gray-500">View login IDs and reset passwords for receptionists.</p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={fetchReceptionists}
                                loading={fetchingStaff}
                            >
                                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                                Refresh
                            </Button>
                        </div>

                        {fetchingStaff ? (
                            <div className="py-12 text-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                <p className="text-gray-500 mt-2 text-sm">Loading receptionists...</p>
                            </div>
                        ) : receptionists.length === 0 ? (
                            <div className="py-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
                                <User className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                                <p className="text-gray-500 font-medium">No receptionists found</p>
                                <p className="text-xs text-gray-400">Add staff members with the role RECEPTIONIST to see them here.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {receptionists.map((rec) => (
                                    <div key={rec.id} className="p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-all duration-300">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-purple-50 rounded-lg border border-purple-100">
                                                    <User className="w-5 h-5 text-purple-600" />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-900">{rec.name}</h4>
                                                    <p className="text-xs font-semibold text-purple-600 uppercase">Receptionist</p>
                                                </div>
                                            </div>
                                            <Badge variant={rec.isActive ? 'success' : 'danger'}>
                                                {rec.isActive ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </div>

                                        <div className="space-y-2 mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                            <div className="flex items-center gap-2 text-sm">
                                                <Mail className="w-4 h-4 text-gray-400" />
                                                <span className="text-gray-500">Login ID (Email):</span>
                                                <span className="font-mono text-gray-900 break-all">{rec.email}</span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => openResetModal(rec)}
                                            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-sm hover:shadow-md"
                                        >
                                            <Key className="w-4 h-4" />
                                            Reset Password
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </Card>

            {/* Reset Password Modal */}
            {showResetModal && selectedReceptionist && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
                    <Card className="w-full max-w-md p-8 animate-in zoom-in-95 duration-200 shadow-2xl relative">
                        <button
                            onClick={() => setShowResetModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <span className="text-2xl">&times;</span>
                        </button>

                        <div className="mb-6">
                            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Recover Credentials</h2>
                            <p className="text-sm text-gray-500 mt-1">Updating login for <span className="font-bold text-gray-700">{selectedReceptionist.name}</span></p>
                        </div>

                        <form onSubmit={handleResetSubmit} className="space-y-5">
                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-700">Login ID (Email)</label>
                                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 font-mono text-sm break-all">
                                    {resetForm.email}
                                </div>
                                <p className="text-[11px] text-gray-400">The Login ID is fixed and cannot be changed here.</p>
                            </div>

                            <Input
                                label="New Password"
                                type="password"
                                value={resetForm.password}
                                onChange={(e) => setResetForm({ ...resetForm, password: e.target.value })}
                                required
                                minLength={6}
                                placeholder="Min 6 characters"
                            />

                            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex gap-3 text-amber-800 text-xs">
                                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                <p>This will update the login credentials. The staff member will need these new details to access their account.</p>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => setShowResetModal(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="flex-1 bg-purple-600 hover:bg-purple-700 shadow-purple-200"
                                    loading={loading}
                                >
                                    Update Login
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default HospitalProfile;
