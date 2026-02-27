import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Upload, X, Building2, Shield, UserPlus, Search, MapPin, Loader2, AlertCircle } from 'lucide-react';
import { createHospital, checkHospitalUniqueness } from '../../services/hospitalService';
import { createUserAccount, checkAccountUniqueness } from '../../services/authService';
import { calculateEndDate, formatDateForInput } from '../../utils/dateUtils';
import { isValidEmail, isValidPhone, isValidPassword, isValidFileSize, isValidImageType } from '../../utils/validators';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const SUBSCRIPTION_PLANS = [
    { id: '3_MONTHS', label: '3 MONTHS', duration: 3, price: 4000, color: 'from-blue-500 to-indigo-500' },
    { id: '6_MONTHS', label: '6 MONTHS', duration: 6, price: 6500, color: 'from-purple-500 to-pink-500' },
    { id: 'YEARLY', label: 'YEARLY', duration: 12, price: 10000, color: 'from-emerald-500 to-teal-500' },
];

const CreateHospital = () => {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [logoPreview, setLogoPreview] = useState(null);
    const [errors, setErrors] = useState({});

    // PIN Code State
    const [pinLoading, setPinLoading] = useState(false);
    const [villages, setVillages] = useState([]);

    const [formData, setFormData] = useState({
        // Step 1: Hospital Details
        name: '',
        logo: null,
        address: '',
        pincode: '',
        village: '',
        city: '',
        district: '',
        state: '',
        contact: '',
        email: '',

        // Step 2: Subscription
        selectedPlan: SUBSCRIPTION_PLANS[2], // Yearly default
        subscriptionStartDate: formatDateForInput(new Date()),
        subscriptionEndDate: formatDateForInput(calculateEndDate(new Date(), 12)),

        // Step 3: Hospital Admin
        adminName: '',
        adminEmail: '',
        adminPassword: '',
        adminConfirmPassword: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;

        // Contact number limit to 10 characters
        if (name === 'contact') {
            const numericValue = value.replace(/\D/g, '').slice(0, 10);
            setFormData({ ...formData, [name]: numericValue });
            return;
        }

        // Pincode logic
        if (name === 'pincode') {
            const numericValue = value.replace(/\D/g, '').slice(0, 6);
            setFormData({ ...formData, [name]: numericValue });
            if (numericValue.length === 6) {
                fetchLocationData(numericValue);
            }
            return;
        }

        setFormData({ ...formData, [name]: value });

        // Clear error for this field
        if (errors[name]) {
            setErrors({ ...errors, [name]: '' });
        }

        // Auto-calculate end date when start date changes
        if (name === 'subscriptionStartDate') {
            const months = formData.selectedPlan.duration;
            const endDate = calculateEndDate(new Date(value), months);
            setFormData(prev => ({
                ...prev,
                subscriptionStartDate: value,
                subscriptionEndDate: formatDateForInput(endDate),
            }));
        }
    };

    const fetchLocationData = async (pin) => {
        setPinLoading(true);
        try {
            const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
            const data = await response.json();

            if (data[0].Status === "Success") {
                const postOffices = data[0].PostOffice;
                const info = postOffices[0];

                setFormData(prev => ({
                    ...prev,
                    state: info.State,
                    district: info.District,
                    city: info.Block === "NA" ? info.District : info.Block,
                }));

                const villageList = postOffices.map(po => po.Name).sort();
                setVillages(villageList);
                if (villageList.length > 0) {
                    setFormData(prev => ({ ...prev, village: villageList[0] }));
                }
            } else {
                setErrors(prev => ({ ...prev, pincode: 'Invalid PIN Code' }));
                setVillages([]);
            }
        } catch (error) {
            console.error("PIN fetch error:", error);
            setErrors(prev => ({ ...prev, pincode: 'Failed to fetch location' }));
        } finally {
            setPinLoading(false);
        }
    };

    const handlePlanSelect = (plan) => {
        const endDate = calculateEndDate(new Date(formData.subscriptionStartDate), plan.duration);
        setFormData({
            ...formData,
            selectedPlan: plan,
            subscriptionEndDate: formatDateForInput(endDate)
        });
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file
        if (!isValidImageType(file)) {
            setErrors({ ...errors, logo: 'Please upload a valid image (JPG, PNG, WebP)' });
            return;
        }

        if (!isValidFileSize(file, 2)) {
            setErrors({ ...errors, logo: 'Image size must be less than 2MB' });
            return;
        }

        setFormData({ ...formData, logo: file });
        setErrors({ ...errors, logo: '' });

        // Preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setLogoPreview(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const removeLogo = () => {
        setFormData({ ...formData, logo: null });
        setLogoPreview(null);
    };

    const validateStep1 = async () => {
        const newErrors = {};

        if (!formData.name.trim()) newErrors.name = 'Hospital name is required';
        if (!formData.address.trim()) newErrors.address = 'Address is required';
        if (!formData.pincode.trim() || formData.pincode.length !== 6) newErrors.pincode = 'Valid PIN Code is required';
        if (!formData.city.trim()) newErrors.city = 'City is required';
        if (!formData.state.trim()) newErrors.state = 'State is required';

        if (!formData.contact.trim()) {
            newErrors.contact = 'Contact number is required';
        } else if (formData.contact.length !== 10) {
            newErrors.contact = 'Contact must be 10 digits';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!isValidEmail(formData.email)) {
            newErrors.email = 'Invalid email address';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return false;
        }

        // Uniqueness Checks
        setLoading(true);
        try {
            const uniqueness = await checkHospitalUniqueness(formData.email, formData.contact);
            if (!uniqueness.unique) {
                if (uniqueness.field === 'email') newErrors.email = 'This email is already registered';
                if (uniqueness.field === 'contact') newErrors.contact = 'This contact is already registered';
                setErrors(newErrors);
                setLoading(false);
                return false;
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
        return true;
    };

    const validateStep3 = async () => {
        const newErrors = {};

        if (!formData.adminName.trim()) newErrors.adminName = 'Admin name is required';
        if (!formData.adminEmail.trim()) {
            newErrors.adminEmail = 'Admin email is required';
        } else if (!isValidEmail(formData.adminEmail)) {
            newErrors.adminEmail = 'Invalid email address';
        }
        if (!formData.adminPassword) {
            newErrors.adminPassword = 'Password is required';
        } else if (!isValidPassword(formData.adminPassword)) {
            newErrors.adminPassword = 'Password must be at least 8 characters with letters and numbers';
        }
        if (formData.adminPassword !== formData.adminConfirmPassword) {
            newErrors.adminConfirmPassword = 'Passwords do not match';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return false;
        }

        // Account Uniqueness Check
        setLoading(true);
        try {
            const isEmailUnique = await checkAccountUniqueness(formData.adminEmail);
            if (!isEmailUnique) {
                newErrors.adminEmail = 'This email is already taken';
                setErrors(newErrors);
                setLoading(false);
                return false;
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
        return true;
    };

    const handleNext = async () => {
        if (currentStep === 1) {
            const isValid = await validateStep1();
            if (!isValid) return;
        }

        if (currentStep < 3) {
            setCurrentStep(currentStep + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleSubmit = async () => {
        if (!(await validateStep3())) return;

        setLoading(true);
        try {
            // Step 1: Create hospital
            const { hospitalId } = await createHospital(
                {
                    name: formData.name,
                    address: formData.address,
                    pincode: formData.pincode,
                    village: formData.village,
                    city: formData.city,
                    district: formData.district,
                    state: formData.state,
                    contact: formData.contact,
                    email: formData.email,
                    plan: formData.selectedPlan.id,
                    amount: formData.selectedPlan.price,
                    subscriptionStartDate: formData.subscriptionStartDate,
                    subscriptionEndDate: formData.subscriptionEndDate,
                    createdBy: currentUser.uid,
                },
                formData.logo
            );

            // Step 2: Create hospital admin account
            await createUserAccount(formData.adminEmail, formData.adminPassword, {
                name: formData.adminName,
                role: 'HOSPITAL_ADMIN',
                hospitalId: hospitalId,
                createdBy: currentUser.uid,
            });

            // Success - navigate to hospital details
            navigate(`/super-admin/hospitals/${hospitalId}`, {
                state: { message: 'Hospital created successfully!' }
            });
        } catch (error) {
            console.error('Error creating hospital:', error);
            setErrors({ submit: error.message || 'Failed to create hospital. Please try again.' });
            setLoading(false);
        }
    };

    const steps = [
        { number: 1, title: 'IDENTITY', icon: Building2, description: 'Basic information' },
        { number: 2, title: 'ACTIVATION', icon: Shield, description: 'Plan details' },
        { number: 3, title: 'ADMIN ACCOUNT', icon: UserPlus, description: 'Create login' },
    ];

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Back Button */}
            <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/super-admin')}
                className="hover:bg-gray-100 transition-colors text-gray-600"
            >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
            </Button>

            {/* Hero Header */}
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white relative overflow-hidden shadow-xl shadow-blue-100">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24 blur-3xl"></div>

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-4">
                    <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center shadow-2xl">
                        <Building2 className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight">Registration Hub</h1>
                        <p className="text-blue-100 text-sm font-medium opacity-80">Empower a new healthcare facility with modern management</p>
                    </div>
                </div>
            </div>

            {/* Progress Stepper */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                    {steps.map((step, index) => (
                        <div key={step.number} className="flex items-center flex-1">
                            <div className="flex flex-col items-center flex-1">
                                <div
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all duration-500 ${currentStep > step.number
                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                                        : currentStep === step.number
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-105'
                                            : 'bg-gray-100 text-gray-400'
                                        }`}
                                >
                                    {currentStep > step.number ? (
                                        <Check className="w-5 h-5 stroke-[3px]" />
                                    ) : (
                                        <step.icon className={`w-5 h-5 ${currentStep === step.number ? 'animate-pulse' : ''}`} />
                                    )}
                                </div>
                                <div className="text-center mt-2">
                                    <p className={`text-[11px] font-bold tracking-tight transition-colors ${currentStep >= step.number ? 'text-gray-900' : 'text-gray-400'}`}>
                                        Step {step.number}
                                    </p>
                                    <p className={`text-[11px] font-bold transition-colors ${currentStep >= step.number ? 'text-gray-500' : 'text-gray-300'}`}>
                                        {step.title}
                                    </p>
                                </div>
                            </div>
                            {index < steps.length - 1 && (
                                <div className={`h-1 flex-1 mx-2 rounded-full transition-all duration-500 ${currentStep > step.number ? 'bg-emerald-500' : 'bg-gray-200'
                                    }`} />
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Form Card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-200/50 overflow-hidden">
                <div className="p-6 md:p-8">
                    {errors.submit && (
                        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg flex items-center gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            <p className="text-red-800 font-bold">{errors.submit}</p>
                        </div>
                    )}

                    {/* Step 1: Hospital Details */}
                    {currentStep === 1 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <h3 className="text-lg font-black text-gray-900 tracking-tight flex items-center gap-2">
                                    <span className="w-1 h-6 bg-blue-600 rounded-full inline-block"></span>
                                    Hospital information
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5 font-medium">Please provide the registered details of the facility.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border border-gray-100 p-6 rounded-2xl bg-gray-50/50">
                                <div className="space-y-4 md:col-span-2">
                                    <Input
                                        label="Hospital name"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        error={errors.name}
                                        placeholder="City General Hospital"
                                        required
                                    />

                                    {/* Logo Upload */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-2 tracking-wider">
                                            Institutional logo
                                        </label>
                                        {logoPreview ? (
                                            <div className="relative inline-block group">
                                                <img
                                                    src={logoPreview}
                                                    alt="Logo preview"
                                                    className="w-32 h-32 object-cover rounded-xl border-2 border-white shadow-xl ring-1 ring-blue-100"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={removeLogo}
                                                    className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 shadow-xl transition-all hover:scale-110 active:scale-90"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-blue-200 border-dashed rounded-xl cursor-pointer bg-white hover:bg-blue-50 transition-all group shadow-inner">
                                                <div className="flex flex-col items-center">
                                                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-blue-100 transition-all duration-300">
                                                        <Upload className="w-5 h-5 text-blue-600" />
                                                    </div>
                                                    <p className="text-xs font-bold text-gray-700">Drop institutional logo</p>
                                                    <p className="text-[11px] text-gray-400 mt-1 uppercase tracking-tight">SVG, PNG, JPG (max 2MB)</p>
                                                </div>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleLogoChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        )}
                                        {errors.logo && <p className="mt-2 text-xs text-red-600 font-bold">{errors.logo}</p>}
                                    </div>
                                </div>

                                <div className="md:col-span-2">
                                    <Input
                                        label="Street address / area"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        error={errors.address}
                                        placeholder="Building Name, Street, Landmark"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:col-span-2">
                                    <div className="relative">
                                        <Input
                                            label="Pin code"
                                            labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                            name="pincode"
                                            value={formData.pincode}
                                            onChange={handleChange}
                                            error={errors.pincode}
                                            placeholder="6-digit PIN"
                                            required
                                            maxLength={6}
                                        />
                                        {pinLoading && (
                                            <div className="absolute right-3 top-[32px]">
                                                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                                            </div>
                                        )}
                                    </div>

                                    {villages.length > 0 ? (
                                        <div className="space-y-1">
                                            <label className="block text-xs font-bold text-gray-700 tracking-wider">Village / Post office</label>
                                            <select
                                                name="village"
                                                value={formData.village}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900 text-sm"
                                            >
                                                {villages.map(v => <option key={v} value={v}>{v}</option>)}
                                            </select>
                                        </div>
                                    ) : (
                                        <Input
                                            label="Village"
                                            labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                            name="village"
                                            value={formData.village}
                                            onChange={handleChange}
                                            placeholder="Auto-fetched"
                                            readOnly
                                        />
                                    )}

                                    <Input
                                        label="District"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="district"
                                        value={formData.district}
                                        onChange={handleChange}
                                        placeholder="District"
                                        readOnly
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:col-span-2">
                                    <Input
                                        label="City"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        error={errors.city}
                                        placeholder="City Name"
                                        required
                                    />
                                    <Input
                                        label="State"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleChange}
                                        error={errors.state}
                                        placeholder="State Name"
                                        required
                                        readOnly
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:col-span-2">
                                    <Input
                                        label="Contact number"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="contact"
                                        value={formData.contact}
                                        onChange={handleChange}
                                        error={errors.contact}
                                        placeholder="10-digit Mobile Number"
                                        required
                                        maxLength={10}
                                        helpText="Only 10 digits allowed"
                                    />
                                    <Input
                                        label="Hospital email"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        error={errors.email}
                                        placeholder="official@hospital.com"
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Subscription */}
                    {currentStep === 2 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="text-center max-w-2xl mx-auto">
                                <h3 className="text-xl font-black text-gray-900 tracking-tight">Select subscription plan</h3>
                                <p className="text-xs text-gray-500 mt-1 font-medium">Choose a flexible plan that suits the facility's requirements.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                {SUBSCRIPTION_PLANS.map((plan) => (
                                    <div
                                        key={plan.id}
                                        onClick={() => handlePlanSelect(plan)}
                                        className={`relative p-6 rounded-2xl border-2 transition-all duration-300 cursor-pointer group ${formData.selectedPlan.id === plan.id
                                            ? 'border-blue-600 bg-blue-50 shadow-xl shadow-blue-100 scale-102 z-10'
                                            : 'border-gray-100 hover:border-gray-300 bg-white hover:shadow-lg'
                                            }`}
                                    >
                                        {formData.selectedPlan.id === plan.id && (
                                            <div className="absolute top-3 right-3 bg-blue-600 text-white p-1 rounded-full">
                                                <Check className="w-3 h-3" />
                                            </div>
                                        )}
                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${plan.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform shadow-md`}>
                                            <Shield className="w-6 h-6" />
                                        </div>
                                        <h4 className="text-lg font-black text-gray-900 mb-0.5">{plan.label}</h4>
                                        <p className="text-[11px] font-bold text-gray-400 tracking-widest mb-3">Subscription</p>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-2xl font-black text-gray-900">₹{plan.price.toLocaleString()}</span>
                                            <span className="text-[11px] font-bold text-gray-400">/ Total</span>
                                        </div>

                                        <div className="mt-4 space-y-2">
                                            <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
                                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                Full Feature Access
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
                                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                24/7 Support
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="max-w-xl mx-auto space-y-5 pt-4 border border-gray-100 p-6 rounded-2xl bg-gray-50/50">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <Input
                                        label="Cycle start date"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        type="date"
                                        name="subscriptionStartDate"
                                        value={formData.subscriptionStartDate}
                                        onChange={handleChange}
                                        required
                                        className="font-bold border-blue-200 text-sm"
                                    />

                                    <Input
                                        label="Cycle end date"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        type="date"
                                        name="subscriptionEndDate"
                                        value={formData.subscriptionEndDate}
                                        disabled
                                        className="bg-gray-100 font-bold opacity-70 text-sm"
                                        helperText={`Plan Duration: ${formData.selectedPlan.label}`}
                                    />
                                </div>

                                <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-blue-100 shadow-sm">
                                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                                        <ArrowRight className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-blue-600 tracking-widest mb-0.5">Activation summary</p>
                                        <p className="text-xs text-gray-900 font-bold leading-tight">
                                            Activating <span className="text-blue-600">{formData.selectedPlan.label}</span> plan
                                            until <span className="text-blue-600">{new Date(formData.subscriptionEndDate).toLocaleDateString()}</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Admin Account */}
                    {currentStep === 3 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <h3 className="text-lg font-black text-gray-900 tracking-tight flex items-center gap-2">
                                    <span className="w-1 h-6 bg-orange-500 rounded-full inline-block"></span>
                                    Administrative access
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5 font-medium">Create a primary administrator account to manage this facility.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border border-gray-100 p-6 rounded-2xl bg-gray-50/50">
                                <div className="md:col-span-2">
                                    <Input
                                        label="Primary admin name"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        name="adminName"
                                        value={formData.adminName}
                                        onChange={handleChange}
                                        error={errors.adminName}
                                        placeholder="Dr. John Doe / Hospital Manager"
                                        required
                                    />
                                </div>

                                <Input
                                    label="Administrative email (Login ID)"
                                    labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                    type="email"
                                    name="adminEmail"
                                    value={formData.adminEmail}
                                    onChange={handleChange}
                                    error={errors.adminEmail}
                                    placeholder="admin@hospital-domain.com"
                                    helperText="Used for system authentication"
                                    required
                                />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:col-span-2">
                                    <Input
                                        label="Secure password"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        type="password"
                                        name="adminPassword"
                                        value={formData.adminPassword}
                                        onChange={handleChange}
                                        error={errors.adminPassword}
                                        placeholder="••••••••"
                                        helperText="Min 8 chars, letters & numbers"
                                        required
                                    />

                                    <Input
                                        label="Verify password"
                                        labelClassName="text-xs font-bold tracking-wider text-gray-700"
                                        type="password"
                                        name="adminConfirmPassword"
                                        value={formData.adminConfirmPassword}
                                        onChange={handleChange}
                                        error={errors.adminConfirmPassword}
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2 bg-orange-50 border border-orange-200 p-4 rounded-xl flex gap-3">
                                    <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center text-white shrink-0 mt-0.5">
                                        <UserPlus className="w-4 h-4" />
                                    </div>
                                    <p className="text-[11px] text-orange-900 font-medium leading-relaxed">
                                        <strong>Admin Credentials Required:</strong> The email provided here will be the official login for this hospital's dashboard. Ensure it is unique and accessible to the facility manager.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Footer */}
                <div className="bg-gray-50/50 px-8 py-6 border-t border-gray-100 flex justify-between items-center">
                    <Button
                        variant="outline"
                        onClick={handleBack}
                        disabled={currentStep === 1 || loading}
                        className="px-6 py-2 rounded-lg font-bold border-gray-200 hover:bg-white hover:border-gray-300 transition-all text-gray-700 text-sm"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 mr-2" />
                        Previous
                    </Button>

                    {currentStep < 3 ? (
                        <Button
                            variant="primary"
                            onClick={handleNext}
                            loading={loading}
                            className="px-8 py-2 rounded-lg font-black bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 uppercase tracking-tighter text-sm"
                        >
                            Continue
                            <ArrowRight className="w-3.5 h-3.5 ml-2" />
                        </Button>
                    ) : (
                        <Button
                            variant="success"
                            onClick={handleSubmit}
                            loading={loading}
                            disabled={loading}
                            className="px-10 py-2 rounded-lg font-black bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-200 uppercase tracking-tighter text-sm"
                        >
                            <Check className="w-4 h-4 mr-2 stroke-[3px]" />
                            Finalize registration
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreateHospital;
