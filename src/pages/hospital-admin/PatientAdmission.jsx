import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    User, Calendar, Phone, MapPin, HeartPulse,
    Upload, AlertCircle, CheckCircle, FileText,
    Activity, Users, UserPlus, Printer, X, Bed
} from 'lucide-react';
import { useHospital } from '../../contexts/HospitalContext';
import { admitPatient, uploadPatientPhoto, getPatientById, updatePatient } from '../../services/patientService';
import { createAppointment } from '../../services/appointmentService';
import { getAllBeds, allocateBed, getBedByPatientId, transferBed, getWards } from '../../services/bedService';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import FadeInSection from '../../components/common/FadeInSection';

const PatientAdmission = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const { isReceptionist } = useAuth();
    const { currentHospital } = useHospital();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(!!id);
    const [error, setError] = useState('');
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [allBeds, setAllBeds] = useState([]);
    const [wards, setWards] = useState([]);
    const [currentBed, setCurrentBed] = useState(null);
    const [selectedWardId, setSelectedWardId] = useState('');
    const [selectedBedId, setSelectedBedId] = useState('');

    const [formData, setFormData] = useState({
        // Personal
        fullName: '',
        age: '',
        gender: 'MALE',
        bloodGroup: '',
        dob: '', // Added DOB
        contact: '',
        email: '',
        address: '',

        // Medical History (New)
        allergies: 'No',
        currentMedications: '',
        pastSurgeries: '',
        chronicConditions: '',

        // Insurance (New)
        insuranceCompany: '',
        policyNumber: '',
        groupNumber: '',

        // Emergency
        emergencyName: '',
        emergencyRelation: '',
        emergencyContact: '',

        // Admission Details
        admissionType: 'EMERGENCY',
        department: '',
        symptoms: '',
        bedType: 'GENERAL',

        // Billing
        admissionFee: '',
        paymentStatus: 'PENDING'
    });

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchData();
        }
        if (id) {
            fetchPatientData(id);
        }
    }, [id, currentHospital]);

    const fetchData = async () => {
        try {
            const [bedsData, wardsData] = await Promise.all([
                getAllBeds(currentHospital.hospitalId),
                getWards(currentHospital.hospitalId)
            ]);
            setAllBeds(bedsData);
            setWards(wardsData);

            // Set first ward as default if none selected
            if (wardsData.length > 0 && !selectedWardId) {
                setSelectedWardId(wardsData[0].id);
            }
        } catch (error) {
            console.error("Error fetching beds/wards", error);
        }
    };

    const fetchPatientData = async (patientId) => {
        try {
            setFetching(true);
            const data = await getPatientById(currentHospital.hospitalId, patientId);
            setFormData(prev => ({ ...prev, ...data }));
            if (data.photoUrl) {
                setPhotoPreview(data.photoUrl);
            }

            // Fetch current bed if exists
            const bed = await getBedByPatientId(currentHospital.hospitalId, patientId);
            if (bed) {
                setCurrentBed(bed);
                setSelectedWardId(bed.wardId);
                setSelectedBedId(bed.id);
            }
        } catch (err) {
            console.error(err);
            setError('Failed to load patient details.');
        } finally {
            setFetching(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        // VALIDATION: Restrict phone numbers to 10 digits and numbers only
        if (name === 'contact' || name === 'emergencyContact') {
            const numericValue = value.replace(/\D/g, ''); // Remove non-digits
            if (numericValue.length > 10) return; // Prevent more than 10 digits
            setFormData(prev => ({ ...prev, [name]: numericValue }));
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Auto-calculate age from DOB
    useEffect(() => {
        if (formData.dob) {
            const birthDate = new Date(formData.dob);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();

            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }

            if (age >= 0 && age !== formData.age) {
                setFormData(prev => ({ ...prev, age: age.toString() }));
            }
        }
    }, [formData.dob]);

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setPhotoFile(file);
            const url = URL.createObjectURL(file);
            setPhotoPreview(url);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            let photoUrl = formData.photoUrl || '';
            if (photoFile) {
                photoUrl = await uploadPatientPhoto(photoFile, formData.fullName, currentHospital.hospitalId);
            }

            const patientData = {
                ...formData,
                photoUrl,
                hospitalId: currentHospital.hospitalId,
                age: Number(formData.age),
                admissionFee: Number(formData.admissionFee) || 0,
                paymentStatus: formData.paymentStatus
            };

            let patientId = id;
            let patientName = formData.fullName;
            const isEdit = !!id;

            if (isEdit) {
                await updatePatient(currentHospital.hospitalId, id, patientData);
                alert('Patient updated successfully');
            } else {
                const newPatient = await admitPatient(patientData);
                patientId = newPatient.id;
            }

            // Handle Bed Allocation/Transfer
            if (selectedBedId && (!currentBed || currentBed.id !== selectedBedId)) {
                if (currentBed) {
                    // Transfer
                    await transferBed(currentHospital.hospitalId, currentBed.id, selectedBedId, patientId, patientName);
                } else {
                    // New Allocation
                    await allocateBed(currentHospital.hospitalId, selectedBedId, patientId, patientName);
                }
            }

            navigate(isReceptionist ? '/reception/patients' : '/admin/patients');
        } catch (err) {
            console.error(err);
            setError('Failed to save patient details.');
        } finally {
            setLoading(false);
        }
    };

    if (fetching) return <div className="p-12 text-center text-gray-500">Loading patient details...</div>;

    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const admissionTypes = ['EMERGENCY', 'OPD', 'PLANNED', 'REFERRAL'];
    const bedTypes = ['GENERAL', 'SEMI_PRIVATE', 'PRIVATE', 'ICU', 'NICU'];
    const departments = ['Cardiology', 'Neurology', 'Orthopedics', 'General Medicine', 'Pediatrics', 'Gynecology', 'Trauma'];

    return (
        <div className="max-w-5xl mx-auto pb-12 px-4 md:px-6 animate-in fade-in duration-500 print:max-w-none print:p-0">

            {/* Styles for Printing */}
            <style>
                {`
                    @media print {
                        @page { size: A4; margin: 10mm; }
                        body { background: white; -webkit-print-color-adjust: exact; }
                        .no-print { display: none !important; }
                        .print-only { display: block !important; }
                        .print-layout { 
                            border: none !important; 
                            box-shadow: none !important; 
                            padding: 0 !important;
                            margin: 0 !important;
                        }
                        input, select, textarea { 
                            border: none !important; 
                            border-bottom: 1px solid #ccc !important; 
                            border-radius: 0 !important; 
                            padding: 4px 0 !important;
                            background: transparent !important;
                            box-shadow: none !important;
                        }
                        label { color: #2563eb !important; font-weight: 700 !important; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; }
                        h2 { color: #2563eb !important; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; margin-bottom: 12px; font-size: 1.1rem; }
                        .card-section { break-inside: avoid; margin-bottom: 20px; }
                        .print-header { display: flex !important; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px; }
                        .print-footer { position: fixed; bottom: 0; left: 0; right: 0; display: block !important; }
                    }
                    .print-only { display: none; }
                `}
            </style>

            {/* SCREEN Header */}
            <div className="mb-4 flex justify-between items-center no-print">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2">
                        <UserPlus className="w-6 h-6 md:w-8 md:h-8 text-blue-600" />
                        Patient Admission
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">Detailed registration and admission form.</p>
                </div>
                <Button
                    variant="outline"
                    onClick={handlePrint}
                    className="py-1.5 px-3 text-xs border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all shadow-sm"
                >
                    <Printer className="w-3.5 h-3.5 mr-2" />
                    Print Form
                </Button>
            </div>

            {/* PRINT Header: Branding Pattern matching reference */}
            <div className="print-header print-only relative overflow-hidden">
                <div className="flex justify-between items-start w-full">
                    <div>
                        <h1 className="text-3xl font-extrabold text-blue-600 uppercase tracking-tight flex items-center gap-2">
                            {currentHospital?.name || 'HOSPITAL NAME'}
                        </h1>
                        <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-1">ADMISSION FORM</p>
                    </div>
                    <div className="text-right">
                        <div className="flex items-center justify-end gap-2 mb-2">
                            {/* Optional Logo Placeholder */}
                            <HeartPulse className="w-6 h-6 text-green-500" />
                            <h3 className="text-xl font-bold text-blue-600">{currentHospital?.name || 'Hospital Name'}</h3>
                        </div>
                        <p className="text-sm text-gray-600">{currentHospital?.contact || '+123-456-7890'}</p>
                        <p className="text-sm text-gray-600">{currentHospital?.email}</p>
                        <p className="text-sm text-gray-600 max-w-[200px] ml-auto">{currentHospital?.address}</p>
                    </div>
                </div>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 animate-in slide-in-from-top-2 no-print">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8 print:space-y-4">
                {/* 1. Personal Information */}
                <FadeInSection>
                    <Card className="p-5 md:p-8 shadow-md border-t-4 border-t-blue-500 print:shadow-none print:border-0 print:p-0 card-section">
                        <h2 className="text-lg md:text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600">
                            <User className="w-5 h-5 text-blue-500 print:hidden" />
                            PATIENT INFORMATION
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:gap-4 print:text-sm">
                            <Input
                                label="Full Name"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                required
                                placeholder="John Doe"
                                helperText="Enter patient's full legal name"
                            />
                            <Input
                                label="Email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="patient@example.com"
                                helperText="Optional: Required for digital reports"
                            />

                            <Input
                                label="Phone Number"
                                name="contact"
                                value={formData.contact}
                                onChange={handleChange}
                                required
                                placeholder="10 digit mobile number"
                                maxLength={10}
                                helperText="Exactly 10 digits required"
                            />
                            <Input
                                label="Date of Birth"
                                name="dob"
                                type="date"
                                value={formData.dob}
                                onChange={handleChange}
                                helperText="Age will be calculated automatically"
                            />

                            <div className="md:col-span-1">
                                <Input
                                    label="Calculated Age"
                                    name="age"
                                    type="number"
                                    value={formData.age}
                                    onChange={handleChange}
                                    required
                                    placeholder="Age"
                                    readOnly
                                    className="bg-gray-50 border-blue-100"
                                />
                            </div>

                            <div className="md:col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group</label>
                                <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white print:border-none print:appearance-none print:px-0">
                                    <option value="">Select Group</option>
                                    {bloodGroups.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                <input
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white print:border-b print:border-t-0 print:border-x-0"
                                    placeholder="Full Address"
                                />
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                    <select name="gender" value={formData.gender} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white print:border-none print:appearance-none print:px-0">
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </Card>
                </FadeInSection>

                {/* 2. Medical History */}
                <FadeInSection delay={100}>
                    <Card className="p-5 md:p-8 shadow-md border-t-4 border-t-green-500 print:shadow-none print:border-0 print:p-0 card-section">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600">
                            <HeartPulse className="w-5 h-5 text-green-500 print:hidden" />
                            MEDICAL HISTORY
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:gap-4 print:text-sm">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Allergies?</label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="allergies" value="Yes" checked={formData.allergies === 'Yes'} onChange={handleChange} className="text-blue-600 focus:ring-blue-500" /> Yes
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="allergies" value="No" checked={formData.allergies === 'No'} onChange={handleChange} className="text-blue-600 focus:ring-blue-500" /> No
                                    </label>
                                </div>
                            </div>
                            <Input label="Current Medications" name="currentMedications" value={formData.currentMedications} onChange={handleChange} placeholder="List current meds" />
                            <Input label="Past Surgeries" name="pastSurgeries" value={formData.pastSurgeries} onChange={handleChange} placeholder="List surgeries" />
                            <Input label="Chronic Conditions" name="chronicConditions" value={formData.chronicConditions} onChange={handleChange} placeholder="Diabetes, BP..." />
                        </div>
                    </Card>
                </FadeInSection>

                {/* 3. Insurance Details */}
                <FadeInSection delay={200}>
                    <Card className="p-5 md:p-8 shadow-md border-t-4 border-t-indigo-500 print:shadow-none print:border-0 print:p-0 card-section">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600">
                            <FileText className="w-5 h-5 text-indigo-500 print:hidden" />
                            INSURANCE DETAILS
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:gap-4 print:text-sm">
                            <Input label="Insurance Company" name="insuranceCompany" value={formData.insuranceCompany} onChange={handleChange} placeholder="Provider Name" />
                            <Input label="Policy Number" name="policyNumber" value={formData.policyNumber} onChange={handleChange} placeholder="Policy #" />
                            <Input label="Group Number" name="groupNumber" value={formData.groupNumber} onChange={handleChange} placeholder="Group #" />
                        </div>
                    </Card>
                </FadeInSection>

                {/* 4. Admission & Emergency */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:block print:gap-0">
                    <FadeInSection delay={300} className="h-full">
                        <Card className="p-5 md:p-8 h-full shadow-md border-t-4 border-t-red-500 print:shadow-none print:border-0 print:p-0 card-section">
                            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600">
                                <Phone className="w-5 h-5 text-red-500 print:hidden" />
                                EMERGENCY CONTACT
                            </h2>
                            <div className="space-y-4">
                                <Input label="Emergency Name" name="emergencyName" value={formData.emergencyName} onChange={handleChange} required placeholder="Full Name" />
                                <Input label="Relation" name="emergencyRelation" value={formData.emergencyRelation} onChange={handleChange} required placeholder="Relation" />
                                <Input
                                    label="Emergency Contact"
                                    name="emergencyContact"
                                    value={formData.emergencyContact}
                                    onChange={handleChange}
                                    required
                                    placeholder="10 digit number"
                                    maxLength={10}
                                />
                            </div>
                        </Card>
                    </FadeInSection>

                    <FadeInSection delay={400} className="h-full">
                        <Card className="p-5 md:p-8 h-full shadow-md border-t-4 border-t-yellow-500 print:shadow-none print:border-0 print:p-0 card-section">
                            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600">
                                <Activity className="w-5 h-5 text-yellow-500 print:hidden" />
                                ADMISSION DETAILS
                            </h2>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                                        <select name="department" value={formData.department} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white print:border-none print:px-0">
                                            <option value="">Select</option>
                                            {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Admission Type</label>
                                        <select name="admissionType" value={formData.admissionType} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white print:border-none print:px-0">
                                            {admissionTypes.map(t => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <Input label="Symptoms" name="symptoms" value={formData.symptoms} onChange={handleChange} placeholder="Main complaints" />

                                <div className="pt-4 border-t border-gray-100">
                                    <label className="block text-sm font-bold text-gray-900 mb-2">Billing Information</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input
                                            label="Admission Fee (₹)"
                                            name="admissionFee"
                                            type="number"
                                            value={formData.admissionFee}
                                            onChange={handleChange}
                                            placeholder="0.00" />

                                        <div className="flex items-end pb-2">
                                            <label className="flex items-center gap-3 cursor-pointer p-3 border border-gray-200 rounded-lg w-full bg-gray-50 hover:bg-white transition-colors text-xs">
                                                <input
                                                    type="checkbox"
                                                    name="paymentStatus"
                                                    checked={formData.paymentStatus === 'COLLECTED'}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, paymentStatus: e.target.checked ? 'COLLECTED' : 'PENDING' }))}
                                                    className="w-4 h-4 text-green-600 rounded focus:ring-green-500 border-gray-300"
                                                />
                                                <span className={`font-medium ${formData.paymentStatus === 'COLLECTED' ? 'text-green-700' : 'text-gray-600'}`}>
                                                    {formData.paymentStatus === 'COLLECTED' ? 'Payment Collected' : 'Mark Collected'}
                                                </span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </FadeInSection>
                </div>

                {/* hospital Bed Allocation */}
                <FadeInSection delay={500}>
                    <Card className="p-5 md:p-8 shadow-md border-t-4 border-t-blue-600 mb-8 print:shadow-none print:border-0 print:p-0 card-section">
                        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 print:text-blue-600 uppercase">
                            <Bed className="w-5 h-5 text-blue-600 print:hidden" />
                            Hospital Bed Allocation
                        </h2>

                        {/* Ward Selection Pills */}
                        <div className="mb-6">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Select Ward</p>
                            <div className="flex flex-wrap gap-2 text-wrap">
                                {wards.map(ward => (
                                    <button
                                        key={ward.id}
                                        type="button"
                                        onClick={() => setSelectedWardId(ward.id)}
                                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${selectedWardId === ward.id
                                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                            : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600'
                                            }`}
                                    >
                                        {ward.name}
                                        <span className={`ml-2 text-xs opacity-70`}>({ward.type})</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Bed Allocation Grid */}
                        <div>
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Select Bed (Click to Allocate)</p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
                                {allBeds
                                    .filter(bed => bed.wardId === selectedWardId)
                                    .map(bed => {
                                        const isSelected = selectedBedId === bed.id;
                                        const isCurrent = currentBed?.id === bed.id;
                                        const isOccupied = (bed.status === 'Occupied' || bed.status === 'Cleaning' || bed.status === 'Maintenance') && !isCurrent;
                                        const isCleaning = bed.status === 'Cleaning';
                                        const isMaintenance = bed.status === 'Maintenance';

                                        return (
                                            <button
                                                key={bed.id}
                                                type="button"
                                                onClick={() => {
                                                    if (!isOccupied) setSelectedBedId(bed.id);
                                                }}
                                                disabled={isOccupied}
                                                className={`relative p-3 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 group ${isSelected
                                                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-100 shadow-sm'
                                                    : isCurrent
                                                        ? 'border-blue-400 bg-blue-50/30'
                                                        : isOccupied
                                                            ? (isCleaning ? 'border-yellow-100 bg-yellow-50/50 cursor-not-allowed' : isMaintenance ? 'border-orange-100 bg-orange-50/50 cursor-not-allowed' : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed')
                                                            : 'border-green-100 hover:border-green-400 hover:bg-green-50/50 bg-white'
                                                    }`}
                                            >
                                                <Bed className={`w-5 h-5 ${isSelected ? 'text-blue-600' : isOccupied ? (isCleaning ? 'text-yellow-600' : isMaintenance ? 'text-orange-600' : 'text-gray-400') : 'text-green-600'
                                                    }`} />
                                                <span className={`text-sm font-bold ${isSelected ? 'text-blue-700' : isOccupied ? 'text-gray-500' : 'text-gray-900'
                                                    }`}>
                                                    {bed.bedNumber}
                                                </span>

                                                {isOccupied && !isCleaning && !isMaintenance && (
                                                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                                    </span>
                                                )}
                                                {isCleaning && (
                                                    <span className="text-[9px] font-bold text-yellow-700 uppercase">Cleaning</span>
                                                )}
                                                {isMaintenance && (
                                                    <span className="text-[9px] font-bold text-orange-700 uppercase">Service</span>
                                                )}
                                                {isCurrent && !isSelected && (
                                                    <span className="text-[10px] font-bold text-blue-600 uppercase">Current</span>
                                                )}
                                                {isSelected && (
                                                    <div className="absolute -top-2 -right-2 bg-blue-600 text-white rounded-full p-0.5 shadow-sm">
                                                        <CheckCircle className="w-3.5 h-3.5" />
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                            </div>

                            {allBeds.filter(bed => bed.wardId === selectedWardId).length === 0 && (
                                <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                    <Bed className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500 font-medium">No beds found in this ward.</p>
                                    <p className="text-xs text-gray-400 mt-1">Please add beds to this ward in Bed Management.</p>
                                </div>
                            )}

                            {/* Legend */}
                            <div className="mt-8 flex flex-wrap gap-6 text-[12px] font-semibold text-gray-600 border-t border-gray-50 pt-6">
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-white border-2 border-green-200"></div>
                                    <span>Available</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-gray-100 border-2 border-gray-200 opacity-60"></div>
                                    <span>Occupied</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-blue-50/50 border-2 border-blue-600"></div>
                                    <span>Selected</span>
                                </div>
                            </div>
                        </div>
                    </Card>
                </FadeInSection>

                {/* 5. Patient Photo */}
                <FadeInSection delay={600}>
                    <Card className="p-5 md:p-8 shadow-md border-t-4 border-t-purple-500 print:hidden">
                        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Upload className="w-5 h-5 text-purple-500" />
                            Patient Photo
                        </h2>
                        <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-6 bg-gray-50 hover:bg-gray-100 transition-colors">
                            {photoPreview ? (
                                <div className="relative">
                                    <img src={photoPreview} alt="Preview" className="w-32 h-32 object-cover rounded-full shadow-md border-4 border-white" />
                                    <button type="button" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }} className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"><X className="w-4 h-4" /></button>
                                </div>
                            ) : (
                                <label className="cursor-pointer flex flex-col items-center">
                                    <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-3">
                                        <Upload className="w-8 h-8" />
                                    </div>
                                    <span className="text-sm font-medium text-blue-600 hover:text-blue-700">Click to upload photo</span>
                                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoChange} />
                                </label>
                            )}
                        </div>
                    </Card>
                </FadeInSection>

                {/* Footer Signature Section for Print */}
                <div className="print-only mt-12 pt-12">
                    <h2 className="text-blue-600 font-bold uppercase text-lg mb-8 border-b-2 border-gray-200 pb-2">CONSENT AND SIGNATURE</h2>
                    <div className="grid grid-cols-2 gap-20">
                        <div className="border-t border-gray-400 pt-2">
                            <p className="font-bold text-gray-800">Patient Signature</p>
                            <p className="text-sm text-gray-500">Date: _______________</p>
                        </div>
                        <div className="border-t border-gray-400 pt-2">
                            <p className="font-bold text-gray-800">Hospital Authority</p>
                            <p className="text-sm text-gray-500">Date: {new Date().toLocaleDateString()}</p>
                        </div>
                    </div>
                    {/* Decorative Footer Curve */}
                    <div className="fixed bottom-0 right-0 w-64 h-64 pointer-events-none overflow-hidden">
                        <div className="absolute bottom-0 right-0 w-full h-full bg-blue-600 rounded-tl-full opacity-20 transform translate-x-1/2 translate-y-1/2"></div>
                        <div className="absolute bottom-0 right-0 w-3/4 h-3/4 bg-green-500 rounded-tl-full opacity-20 transform translate-x-1/2 translate-y-1/2"></div>
                    </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex justify-end pt-6 border-t border-gray-200 no-print">
                    <button
                        type="button"
                        className="mr-4 py-2 px-5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 shadow-sm transition-colors"
                        onClick={() => navigate(isReceptionist ? '/reception/dashboard' : '/admin/dashboard')}
                    >
                        Cancel
                    </button>
                    <Button
                        type="submit"
                        variant="primary"
                        className="py-1.5 px-6 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5"
                        loading={loading}
                    >
                        {loading ? 'Saving...' : (id ? 'Update Patient' : 'Admit Patient')}
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default PatientAdmission;
