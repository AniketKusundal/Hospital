import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, AlertCircle, ShieldCheck, Upload, User, FileText } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useHospital } from '../../contexts/HospitalContext';
import { createEmployee, createReceptionist, getEmployeeById, updateEmployee, checkEmployeeUniqueness } from '../../services/employeeService';
import { uploadFile } from '../../services/uploadService';
import { isValidEmail, isValidPassword, isValidPhone } from '../../utils/validators';
import { formatDateForInput } from '../../utils/dateUtils';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';

const AddStaff = ({ initialRole, lockRole }) => {
    const navigate = useNavigate();
    const { id } = useParams(); // Get staff ID for editing
    const { isReceptionist } = useAuth();
    const { currentHospital } = useHospital();
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(!!id);
    const [error, setError] = useState('');
    const isEditMode = !!id;

    const [formData, setFormData] = useState({
        name: '',
        role: initialRole || 'NURSE',
        gender: 'MALE',
        contact: '',
        email: '',
        department: '',
        specialization: '',
        experience: '',
        shift: 'MORNING',
        salary: '',
        joinDate: formatDateForInput(new Date()),
        password: '',
        confirmPassword: '',
        profilePhoto: '',
        aadhaarNumber: '',
        panNumber: '',
        voterId: '',
        drivingLicense: ''
    });

    const [files, setFiles] = useState({
        photo: null,
        aadhaar: null,
        pan: null,
        voterId: null,
        dl: null
    });

    const [fileNames, setFileNames] = useState({
        photo: '',
        aadhaar: '',
        pan: '',
        voterId: '',
        dl: ''
    });

    const [formErrors, setFormErrors] = useState({});

    // Load existing staff data if editing
    useEffect(() => {
        const loadStaffData = async () => {
            if (id) {
                try {
                    setLoadingData(true);
                    const staffData = await getEmployeeById(currentHospital.hospitalId, id);

                    // SECURITY CHECK: If user is receptionist, they cannot edit another receptionist
                    if (isReceptionist && staffData.role === 'RECEPTIONIST') {
                        setError('You do not have permission to edit other receptionist accounts.');
                        setLoadingData(false);
                        return;
                    }

                    setFormData({
                        name: staffData.name || '',
                        role: staffData.role || 'NURSE',
                        gender: staffData.gender || 'MALE',
                        contact: staffData.contact || '',
                        email: staffData.email || '',
                        department: staffData.department || '',
                        specialization: staffData.specialization || '',
                        experience: staffData.experience || '',
                        shift: staffData.shift || 'MORNING',
                        salary: staffData.salary || '',
                        joinDate: staffData.joinDate ? formatDateForInput(new Date(staffData.joinDate)) : formatDateForInput(new Date()),
                        password: '',
                        confirmPassword: '',
                        profilePhoto: staffData.profilePhoto || '',
                        aadhaarNumber: staffData.aadhaarNumber || '',
                        panNumber: staffData.panNumber || '',
                        voterId: staffData.voterId || '',
                        drivingLicense: staffData.drivingLicense || ''
                    });
                } catch (err) {
                    console.error('Failed to load staff data:', err);
                    setError('Failed to load staff data');
                } finally {
                    setLoadingData(false);
                }
            }
        };
        loadStaffData();
    }, [id, isReceptionist, currentHospital.hospitalId]);

    useEffect(() => {
        if (initialRole && !id) {
            setFormData(prev => ({ ...prev, role: initialRole }));
        }
    }, [initialRole, id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleFileChange = (e) => {
        const { name, files: selectedFiles } = e.target;
        if (selectedFiles && selectedFiles[0]) {
            const file = selectedFiles[0];
            setFiles(prev => ({ ...prev, [name]: file }));
            setFileNames(prev => ({ ...prev, [name]: file.name }));
            if (formErrors[name + 'Doc']) setFormErrors(prev => ({ ...prev, [name + 'Doc']: '' }));
        }
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.name.trim()) errors.name = 'Name is required';
        if (!formData.contact.trim()) errors.contact = 'Contact is required';
        else if (!isValidPhone(formData.contact)) errors.contact = 'Invalid phone number';
        if (!formData.salary) errors.salary = 'Salary is required';
        if (!formData.department.trim()) errors.department = 'Department is required';

        if (formData.role === 'RECEPTIONIST' && !isEditMode) {
            // Only validate email/password for new receptionists
            if (!formData.email.trim()) errors.email = 'Email represents username';
            else if (!isValidEmail(formData.email)) errors.email = 'Invalid email address';

            if (!formData.password) errors.password = 'Password is required';
            else if (!isValidPassword(formData.password)) errors.password = 'Min 8 chars, letters & numbers';

            if (formData.password !== formData.confirmPassword) errors.confirmPassword = 'Passwords do not match';
        }

        // Identity & Verification Requirements
        if (!formData.aadhaarNumber.trim()) errors.aadhaarNumber = 'Aadhaar Card number is required';
        if (!formData.panNumber.trim()) errors.panNumber = 'PAN Card number is required';

        if (!isEditMode) { // Only require files for new entries
            if (!files.photo) errors.photoDoc = 'Profile photo is required';
            if (!files.aadhaar) errors.aadhaarDoc = 'Aadhaar Card document is required';
            if (!files.pan) errors.panDoc = 'PAN Card document is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleReset = () => {
        setFormData({
            name: '',
            role: initialRole || 'NURSE',
            gender: 'MALE',
            contact: '',
            email: '',
            department: '',
            specialization: '',
            experience: '',
            shift: 'MORNING',
            salary: '',
            joinDate: formatDateForInput(new Date()),
            password: '',
            confirmPassword: '',
            profilePhoto: '',
            aadhaarNumber: '',
            panNumber: '',
            voterId: '',
            drivingLicense: ''
        });
        setFiles({ photo: null, aadhaar: null, pan: null, voterId: null, dl: null });
        setFileNames({ photo: '', aadhaar: '', pan: '', voterId: '', dl: '' });
        setFormErrors({});
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        setLoading(true);
        setError('');

        try {
            // Check for uniqueness
            const { emailExists, contactExists } = await checkEmployeeUniqueness(
                currentHospital.hospitalId, // Add hospitalId as first parameter
                formData.email,
                formData.contact,
                id // exclude current ID if editing
            );

            if (emailExists && formData.email) {
                setError('A staff member with this email already exists.');
                setLoading(false);
                return;
            }

            if (contactExists) {
                setError('A staff member with this contact number already exists.');
                setLoading(false);
                return;
            }

            // Upload Files
            let photoUrl = formData.profilePhoto;
            let aadhaarDocUrl = formData.aadhaarDocUrl;
            let panDocUrl = formData.panDocUrl;
            let voterIdDocUrl = formData.voterIdDocUrl;
            let dlDocUrl = formData.dlDocUrl;

            if (files.photo) photoUrl = await uploadFile(files.photo, 'employees/photos');
            if (files.aadhaar) aadhaarDocUrl = await uploadFile(files.aadhaar, 'employees/documents/aadhaar');
            if (files.pan) panDocUrl = await uploadFile(files.pan, 'employees/documents/pan');
            if (files.voterId) voterIdDocUrl = await uploadFile(files.voterId, 'employees/documents/voter');
            if (files.dl) dlDocUrl = await uploadFile(files.dl, 'employees/documents/dl');

            const baseData = {
                name: formData.name,
                role: formData.role,
                gender: formData.gender,
                contact: formData.contact,
                department: formData.department,
                specialization: formData.specialization,
                experience: formData.experience,
                shift: formData.shift,
                salary: Number(formData.salary),
                joinDate: formData.joinDate,
                hospitalId: currentHospital.hospitalId,
                // Identity & Verification
                profilePhoto: photoUrl,
                aadhaarNumber: formData.aadhaarNumber,
                aadhaarDocUrl,
                panNumber: formData.panNumber,
                panDocUrl,
                voterId: formData.voterId,
                voterIdDocUrl,
                drivingLicense: formData.drivingLicense,
                dlDocUrl
            };

            if (isEditMode) {
                // Update existing staff
                await updateEmployee(currentHospital.hospitalId, id, baseData);
            } else {
                // Create new staff
                if (formData.role === 'RECEPTIONIST') {
                    await createReceptionist(baseData, formData.email, formData.password);
                } else {
                    await createEmployee(baseData);
                }
            }

            navigate(isReceptionist ? '/reception/staff' : '/admin/staff');
        } catch (err) {
            console.error('Submit error:', err);
            if (err.code === 'auth/email-already-in-use') {
                setError('This email is already registered.');
            } else {
                setError(err.message || 'Failed to add staff member');
            }
        } finally {
            setLoading(false);
        }
    };

    const roles = [
        { value: 'NURSE', label: 'Nurse' },
        { value: 'RECEPTIONIST', label: 'Receptionist' },
        { value: 'PHARMACIST', label: 'Pharmacist' },
        { value: 'LAB_TECHNICIAN', label: 'Lab Tech' },
        { value: 'ACCOUNTANT', label: 'Accountant' },
        { value: 'HR', label: 'HR Manager' },
        { value: 'WARD_BOY', label: 'Ward Boy' },
        { value: 'WARD_GIRL', label: 'Ward Girl' },
        { value: 'SECURITY', label: 'Security' },
        { value: 'DRIVER', label: 'Driver' },
        { value: 'CLEANER', label: 'Cleaner' },
        { value: 'OTHER', label: 'Other' }
    ];

    const shifts = ['MORNING', 'EVENING', 'NIGHT', 'ROTATIONAL'];
    const genders = ['MALE', 'FEMALE', 'OTHER'];

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header Section */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        {isEditMode ? 'Edit Staff Member' : (lockRole ? `Create New ${initialRole && initialRole.charAt(0) + initialRole.slice(1).toLowerCase()}` : 'Add New Staff Member')}
                    </h1>
                    <p className="text-gray-500 mt-1">{isEditMode ? 'Update employee profile details' : 'Fill in the details to create a new employee profile'}</p>
                </div>
                <Button
                    variant="outline"
                    onClick={() => navigate(isReceptionist ? '/reception/staff' : '/admin/staff')}
                    className="group border-gray-300 hover:border-blue-600 hover:text-blue-600 transition-all duration-300"
                >
                    <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                    Back to staff list
                </Button>
            </div>

            <Card className="p-8 shadow-lg border-t-4 border-t-blue-600">
                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-800">{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">
                    {/* Role Selection */}
                    {!lockRole && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3 tracking-wider">
                                Role selection <span className="text-red-500">*</span>
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {roles.filter(r => r.value !== 'RECEPTIONIST' || !isReceptionist).map((role) => (
                                    <div
                                        key={role.value}
                                        onClick={() => setFormData(prev => ({ ...prev, role: role.value }))}
                                        className={`cursor-pointer border rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${formData.role === role.value
                                            ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                                            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50'
                                            }`}
                                    >
                                        <span>{role.label}</span>
                                        {formData.role === role.value && <Check className="w-3.5 h-3.5 text-white" />}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Section: Personal Info */}
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
                            Personal information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input
                                label="Full Name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                error={formErrors.name}
                                placeholder="e.g. Dr. John Doe"
                                required
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none border-gray-300 bg-white"
                                >
                                    {genders.map(g => <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>)}
                                </select>
                            </div>

                            <Input
                                label="Contact Number"
                                name="contact"
                                value={formData.contact}
                                onChange={handleChange}
                                error={formErrors.contact}
                                placeholder="+91 9876543210"
                                required
                            />
                            <Input
                                label="Email (Optional)"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="staff@hospital.com"
                                type="email"
                            />
                        </div>
                    </div>

                    {/* Section: Identity & Verification */}
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-6 bg-purple-600 rounded-full"></span>
                            Identity & Verification
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            {/* Profile Photo Upload */}
                            <div className="md:col-span-2 bg-gray-50 p-4 rounded-xl border-2 border-dashed border-gray-200">
                                <label className="block text-sm font-bold text-gray-700 mb-2">Profile Photo <span className="text-red-500">*</span></label>
                                <div className="flex items-center gap-4">
                                    <div className="w-20 h-20 rounded-xl bg-white border-2 border-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                                        {files.photo ? (
                                            <img src={URL.createObjectURL(files.photo)} alt="Preview" className="w-full h-full object-cover" />
                                        ) : formData.profilePhoto ? (
                                            <img src={formData.profilePhoto} alt="Current" className="w-full h-full object-cover" />
                                        ) : (
                                            <User className="w-8 h-8 text-gray-300" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <input
                                            type="file"
                                            name="photo"
                                            onChange={handleFileChange}
                                            accept="image/*"
                                            className="hidden"
                                            id="photo-upload"
                                        />
                                        <label
                                            htmlFor="photo-upload"
                                            className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer transition-all shadow-sm"
                                        >
                                            <Upload className="w-4 h-4 mr-2" />
                                            {files.photo ? 'Change Photo' : 'Upload Photo'}
                                        </label>
                                        <p className="mt-1 text-[10px] text-gray-500 font-medium">JPG, PNG or GIF. Max 5MB.</p>
                                        {formErrors.photoDoc && <p className="text-xs text-red-500 mt-1 font-bold">{formErrors.photoDoc}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Aadhaar Card */}
                            <div className="space-y-4">
                                <Input
                                    label="Aadhaar Card Number"
                                    name="aadhaarNumber"
                                    value={formData.aadhaarNumber}
                                    onChange={handleChange}
                                    error={formErrors.aadhaarNumber}
                                    placeholder="12-digit Aadhaar Number"
                                    required
                                />
                                <div className="relative">
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Aadhaar Document <span className="text-red-500">*</span></label>
                                    <input
                                        type="file"
                                        name="aadhaar"
                                        onChange={handleFileChange}
                                        className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                    />
                                    {formErrors.aadhaarDoc && <p className="text-xs text-red-500 mt-1 font-bold">{formErrors.aadhaarDoc}</p>}
                                </div>
                            </div>

                            {/* PAN Card */}
                            <div className="space-y-4">
                                <Input
                                    label="PAN Card Number"
                                    name="panNumber"
                                    value={formData.panNumber}
                                    onChange={handleChange}
                                    error={formErrors.panNumber}
                                    placeholder="10-digit PAN Number"
                                    required
                                />
                                <div className="relative">
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">PAN Document <span className="text-red-500">*</span></label>
                                    <input
                                        type="file"
                                        name="pan"
                                        onChange={handleFileChange}
                                        className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                    />
                                    {formErrors.panDoc && <p className="text-xs text-red-500 mt-1 font-bold">{formErrors.panDoc}</p>}
                                </div>
                            </div>

                            {/* Voter ID */}
                            <div className="space-y-4">
                                <Input
                                    label="Voter ID"
                                    name="voterId"
                                    value={formData.voterId}
                                    onChange={handleChange}
                                    placeholder="Voter ID Number"
                                />
                                <div className="relative">
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Voter ID Document</label>
                                    <input
                                        type="file"
                                        name="voterId"
                                        onChange={handleFileChange}
                                        className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100 cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* Driving License */}
                            <div className="space-y-4">
                                <Input
                                    label="Driving License"
                                    name="drivingLicense"
                                    value={formData.drivingLicense}
                                    onChange={handleChange}
                                    placeholder="Driving License Number"
                                />
                                <div className="relative">
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">DL Document</label>
                                    <input
                                        type="file"
                                        name="dl"
                                        onChange={handleFileChange}
                                        className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100 cursor-pointer"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Section: Professional Info */}
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-6 bg-green-500 rounded-full"></span>
                            Professional details
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <Input
                                label="Department"
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                error={formErrors.department}
                                placeholder="e.g. Cardiology"
                                required
                            />

                            {formData.role === 'DOCTOR' && (
                                <Input
                                    label="Specialization"
                                    name="specialization"
                                    value={formData.specialization}
                                    onChange={handleChange}
                                    placeholder="e.g. Heart Surgeon"
                                />
                            )}

                            <Input
                                label="Experience (Years)"
                                name="experience"
                                value={formData.experience}
                                onChange={handleChange}
                                placeholder="e.g. 5"
                                type="number"
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
                                <select
                                    name="shift"
                                    value={formData.shift}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none border-gray-300 bg-white"
                                >
                                    {shifts.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                                </select>
                            </div>

                            <Input
                                label="Joining Date"
                                name="joinDate"
                                type="date"
                                value={formData.joinDate}
                                onChange={handleChange}
                                required
                            />
                            <Input
                                label="Monthly Salary"
                                name="salary"
                                type="number"
                                value={formData.salary}
                                onChange={handleChange}
                                error={formErrors.salary}
                                prefix="₹"
                                required
                            />
                        </div>
                    </div>

                    {/* Receptionist Login Logic */}
                    {formData.role === 'RECEPTIONIST' && (
                        <div className="mt-6 bg-indigo-50 p-6 rounded-xl border border-indigo-100">
                            <h3 className="text-lg font-semibold text-indigo-900 mb-4 flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                Login credentials
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Input
                                    label="Login Email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    error={formErrors.email}
                                    placeholder="reception@hospital.com"
                                    className="bg-white"
                                    required
                                />
                                <div className="space-y-4">
                                    <Input
                                        label="Password"
                                        name="password"
                                        type="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        error={formErrors.password}
                                        className="bg-white"
                                        required
                                    />
                                    <Input
                                        label="Confirm Password"
                                        name="confirmPassword"
                                        type="password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        error={formErrors.confirmPassword}
                                        className="bg-white"
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end pt-6 border-t border-gray-100">
                        <div className="flex gap-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleReset}
                                className="w-32 hover:bg-gray-100 hover:text-gray-900 border-gray-300"
                            >
                                Reset form
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                loading={loading}
                                disabled={loading}
                                className="w-48 bg-blue-600 hover:bg-blue-700"
                            >
                                {loading ? 'Creating...' : 'Create employee'}
                            </Button>
                        </div>
                    </div>
                </form>
            </Card>
        </div>
    );
};

export default AddStaff;
