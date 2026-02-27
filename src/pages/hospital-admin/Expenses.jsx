import { useState, useEffect } from 'react';
import {
    IndianRupee, TrendingUp, Calendar, Filter, Plus, Trash, Search, DollarSign,
    CreditCard, Tag, FileText, Edit, X, Wallet, Printer, Clock, AlertCircle, CheckCircle
} from 'lucide-react';
import FadeInSection from '../../components/common/FadeInSection';
import { useHospital } from '../../contexts/HospitalContext';
import { addExpense, getExpenses, deleteExpense, updateExpense } from '../../services/expenseService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';

const Expenses = () => {
    const { currentHospital } = useHospital();
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [timeFilter, setTimeFilter] = useState('monthly');
    const [editingExpense, setEditingExpense] = useState(null);
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        amount: '',
        category: 'Operational',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'Cash',
        description: '',
        status: 'PAID',
        vendor: '',
        invoiceNumber: ''
    });

    useEffect(() => {
        if (currentHospital?.hospitalId) {
            fetchExpenses();
        }
    }, [currentHospital?.hospitalId]);

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const data = await getExpenses(currentHospital.hospitalId);
            const sorted = data.sort((a, b) =>
                (b.date?.seconds || new Date(b.date).getTime()) - (a.date?.seconds || new Date(a.date).getTime())
            );
            setExpenses(sorted);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingExpense) {
                await updateExpense(editingExpense.id, {
                    ...formData,
                    amount: Number(formData.amount)
                });
            } else {
                await addExpense({
                    ...formData,
                    amount: Number(formData.amount),
                    hospitalId: currentHospital.hospitalId
                });
            }
            setShowModal(false);
            setEditingExpense(null);
            resetForm();
            fetchExpenses();
        } catch (err) {
            alert(editingExpense ? 'Failed to update expense' : 'Failed to add expense');
        }
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);
        setFormData({
            title: expense.title || '',
            amount: expense.amount || '',
            category: expense.category || 'Operational',
            date: expense.date?.seconds
                ? new Date(expense.date.seconds * 1000).toISOString().split('T')[0]
                : new Date(expense.date).toISOString().split('T')[0],
            paymentMethod: expense.paymentMethod || 'Cash',
            description: expense.description || '',
            status: expense.status || 'PAID',
            vendor: expense.vendor || '',
            invoiceNumber: expense.invoiceNumber || ''
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this expense record?')) {
            try {
                await deleteExpense(id);
                setExpenses(prev => prev.filter(e => e.id !== id));
            } catch (err) {
                alert('Failed to delete');
            }
        }
    };

    const resetForm = () => {
        setFormData({
            title: '',
            amount: '',
            category: 'Operational',
            date: new Date().toISOString().split('T')[0],
            paymentMethod: 'Cash',
            description: '',
            status: 'PAID',
            vendor: '',
            invoiceNumber: ''
        });
    };

    const handlePrintReport = () => {
        const printWindow = window.open('', '_blank');
        const hospital = currentHospital;

        const getTimeFilterLabel = () => {
            switch (timeFilter) {
                case 'daily': return 'Today';
                case 'weekly': return 'This Week';
                case 'monthly': return 'This Month';
                case 'yearly': return 'This Year';
                case 'custom':
                    if (customStartDate && customEndDate) {
                        return `${new Date(customStartDate).toLocaleDateString()} - ${new Date(customEndDate).toLocaleDateString()}`;
                    } else if (customStartDate) {
                        return `From ${new Date(customStartDate).toLocaleDateString()}`;
                    } else if (customEndDate) {
                        return `Until ${new Date(customEndDate).toLocaleDateString()}`;
                    }
                    return 'Custom Range';
                default: return 'All Time';
            }
        };

        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Expense Report - ${hospital.name}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { 
                        font-family: Arial, sans-serif; 
                        padding: 30px; 
                        max-width: 210mm;
                        margin: 0 auto;
                    }
                    .invoice-container {
                        border: 2px solid #1e40af;
                        border-radius: 8px;
                        overflow: hidden;
                    }
                    .header { 
                        background: #1e40af;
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
                    .invoice-number {
                        font-size: 11px;
                        text-align: right;
                        margin-top: 5px;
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
                        color: #1e40af;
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
                        border-bottom: 2px solid #1e40af;
                    }
                    .details-table th {
                        padding: 12px;
                        text-align: left;
                        font-size: 11px;
                        font-weight: 600;
                        color: #1e40af;
                    }
                    .details-table th:first-child {
                        text-align: center;
                        width: 40px;
                    }
                    .details-table th:last-child {
                        text-align: right;
                    }
                    .details-table td {
                        padding: 12px;
                        font-size: 11px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    .details-table td:first-child {
                        text-align: center;
                        color: #666;
                        font-weight: 600;
                    }
                    .details-table td:last-child {
                        text-align: right;
                        font-weight: 600;
                    }
                    .total-section {
                        margin-top: 30px;
                        padding: 20px;
                        background: #f9fafb;
                        border-radius: 8px;
                    }
                    .total-row {
                        display: flex;
                        justify-content: space-between;
                        padding: 8px 0;
                        font-size: 12px;
                    }
                    .total-row.grand {
                        border-top: 2px solid #1e40af;
                        padding-top: 12px;
                        margin-top: 8px;
                        font-size: 16px;
                        font-weight: bold;
                        color: #1e40af;
                    }
                    .footer {
                        background: #1e40af;
                        color: white;
                        padding: 15px 30px;
                        text-align: center;
                        font-size: 10px;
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
                                ${hospital.phone ? `Phone: ${hospital.phone}` : ''}
                            </div>
                        </div>
                        <div>
                            <div class="invoice-title">EXPENSE REPORT</div>
                            <div class="invoice-number">Report #: EXP-${Date.now().toString().slice(-6)}</div>
                        </div>
                    </div>

                    <div class="content">
                        <div class="info-section">
                            <div class="info-block">
                                <div class="info-title">Report Period</div>
                                <div class="info-text">
                                    <strong>Period:</strong> ${getTimeFilterLabel()}<br>
                                    <strong>Generated:</strong> ${new Date().toLocaleDateString()}
                                </div>
                            </div>
                            <div class="info-block" style="text-align: right;">
                                <div class="info-title">Summary</div>
                                <div class="info-text">
                                    <strong>Total Records:</strong> ${filteredExpenses.length}<br>
                                    <strong>Total Amount:</strong> ₹${totalExpenses.toLocaleString()}
                                </div>
                            </div>
                        </div>

                        <table class="details-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Description</th>
                                    <th>Category</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${filteredExpenses.map((ex, index) => `
                                    <tr>
                                        <td>${index + 1}</td>
                                        <td>
                                            <strong>${ex.title}</strong>
                                            ${ex.vendor ? `<br><span style="color: #999; font-size: 10px;">Vendor: ${ex.vendor}</span>` : ''}
                                        </td>
                                        <td>${ex.category}</td>
                                        <td>${ex.date?.seconds ? new Date(ex.date.seconds * 1000).toLocaleDateString() : new Date(ex.date).toLocaleDateString()}</td>
                                        <td>₹${Number(ex.amount).toLocaleString()}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>

                        <div class="total-section">
                            <div class="total-row">
                                <span>Paid Amount:</span>
                                <span style="color: green;">₹${paidExpenses.toLocaleString()}</span>
                            </div>
                            <div class="total-row">
                                <span>Pending Amount:</span>
                                <span style="color: orange;">₹${pendingExpenses.toLocaleString()}</span>
                            </div>
                            <div class="total-row grand">
                                <span>Total Amount:</span>
                                <span>₹${totalExpenses.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    <div class="footer">
                        This is a computer-generated report from ${hospital.name} | For queries, contact ${hospital.phone || 'hospital administration'}
                    </div>
                </div>
                
                <script>window.onload = function() { window.print(); };</script>
            </body>
            </html>
        `;

        printWindow.document.write(printContent);
        printWindow.document.close();
    };

    const handlePrintSingleExpense = (expense) => {
        const printWindow = window.open('', '_blank');
        const hospital = currentHospital;

        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Expense Receipt - ${hospital.name}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { 
                        font-family: Arial, sans-serif; 
                        padding: 30px; 
                        max-width: 210mm;
                        margin: 0 auto;
                    }
                    .invoice-container {
                        border: 2px solid #1e40af;
                        border-radius: 8px;
                        overflow: hidden;
                    }
                    .header { 
                        background: #1e40af;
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
                    .invoice-number {
                        font-size: 11px;
                        text-align: right;
                        margin-top: 5px;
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
                        color: #1e40af;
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
                        border-bottom: 2px solid #1e40af;
                    }
                    .details-table th {
                        padding: 12px;
                        text-align: left;
                        font-size: 11px;
                        font-weight: 600;
                        color: #1e40af;
                    }
                    .details-table td {
                        padding: 15px 12px;
                        font-size: 12px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    .total-section {
                        margin-top: 30px;
                        text-align: right;
                    }
                    .total-row {
                        display: flex;
                        justify-content: flex-end;
                        gap: 100px;
                        padding: 8px 0;
                        font-size: 12px;
                    }
                    .total-row.grand {
                        border-top: 2px solid #1e40af;
                        padding-top: 12px;
                        margin-top: 8px;
                        font-size: 16px;
                        font-weight: bold;
                    }
                    .footer {
                        background: #1e40af;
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
                                ${hospital.phone ? `Phone: ${hospital.phone}` : ''}
                            </div>
                        </div>
                        <div>
                            <div class="invoice-title">EXPENSE</div>
                            <div class="invoice-number">Receipt #: EXP-${expense.id?.slice(-6) || Date.now().toString().slice(-6)}</div>
                        </div>
                    </div>

                    <div class="content">
                        <div class="info-section">
                            <div class="info-block">
                                <div class="info-title">Expense Information</div>
                                <div class="info-text">
                                    <strong>Date:</strong> ${expense.date?.seconds ? new Date(expense.date.seconds * 1000).toLocaleDateString() : new Date(expense.date).toLocaleDateString()}<br>
                                    <strong>Category:</strong> ${expense.category}<br>
                                    ${expense.vendor ? `<strong>Vendor:</strong> ${expense.vendor}<br>` : ''}
                                    ${expense.invoiceNumber ? `<strong>Invoice #:</strong> ${expense.invoiceNumber}` : ''}
                                </div>
                            </div>
                            <div class="info-block" style="text-align: right;">
                                <div class="info-title">Payment Information</div>
                                <div class="info-text">
                                    <strong>Payment Method:</strong> ${expense.paymentMethod || 'Cash'}<br>
                                    <strong>Status:</strong> <span style="color: ${expense.status === 'PAID' ? 'green' : 'orange'}; font-weight: bold;">${expense.status}</span><br>
                                    <strong>Generated:</strong> ${new Date().toLocaleDateString()}
                                </div>
                            </div>
                        </div>

                        <table class="details-table">
                            <thead>
                                <tr>
                                    <th>Item Description</th>
                                    <th style="text-align: right;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>
                                        <strong>${expense.title}</strong>
                                        ${expense.description ? `<br><span style="color: #666; font-size: 11px;">${expense.description}</span>` : ''}
                                    </td>
                                    <td style="text-align: right; font-weight: bold;">₹${Number(expense.amount).toLocaleString()}</td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="total-section">
                            <div class="total-row grand">
                                <span>Total Amount:</span>
                                <span>₹${Number(expense.amount).toLocaleString()}</span>
                            </div>
                        </div>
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

    const getFilteredByTime = (expenses) => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - 7);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        return expenses.filter(ex => {
            const expenseDate = ex.date?.seconds
                ? new Date(ex.date.seconds * 1000)
                : new Date(ex.date);

            switch (timeFilter) {
                case 'daily':
                    return expenseDate >= startOfDay;
                case 'weekly':
                    return expenseDate >= startOfWeek;
                case 'monthly':
                    return expenseDate >= startOfMonth;
                case 'yearly':
                    return expenseDate >= startOfYear;
                case 'custom':
                    if (!customStartDate && !customEndDate) return true;
                    const start = customStartDate ? new Date(customStartDate) : new Date(0);
                    const end = customEndDate ? new Date(customEndDate) : new Date();
                    end.setHours(23, 59, 59, 999);
                    return expenseDate >= start && expenseDate <= end;
                default:
                    return true;
            }
        });
    };

    const timeFilteredExpenses = getFilteredByTime(expenses);
    const filteredExpenses = timeFilteredExpenses.filter(ex => {
        const matchesSearch = ex.title?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCat = filterCategory ? ex.category === filterCategory : true;
        return matchesSearch && matchesCat;
    });

    const totalExpenses = timeFilteredExpenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
    const paidExpenses = timeFilteredExpenses.filter(ex => ex.status === 'PAID').reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
    const pendingExpenses = timeFilteredExpenses.filter(ex => ex.status === 'PENDING').reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);

    const categories = ['Operational', 'Salary', 'Equipment', 'Maintenance', 'Utilities', 'Medical Supplies', 'Other'];

    if (loading) return <div className="p-8 text-center text-gray-500">Loading expenses...</div>;

    return (
        <FadeInSection className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Expense Management</h1>
                    <p className="text-gray-500">Track and manage hospital expenditures</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handlePrintReport}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-lg hover:bg-blue-50 transition-all"
                    >
                        <Printer className="w-4 h-4" />
                        Print
                    </button>
                    <button
                        onClick={() => {
                            setEditingExpense(null);
                            resetForm();
                            setShowModal(true);
                        }}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Add Expense
                    </button>
                </div>
            </div>

            {/* Time Filter */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { value: 'daily', label: 'Today' },
                        { value: 'weekly', label: 'This Week' },
                        { value: 'monthly', label: 'This Month' },
                        { value: 'yearly', label: 'This Year' },
                        { value: 'all', label: 'All Time' },
                        { value: 'custom', label: 'Custom Range' }
                    ].map(filter => (
                        <button
                            key={filter.value}
                            onClick={() => setTimeFilter(filter.value)}
                            className={`px-3 py-1.5 rounded-md font-medium text-xs transition-all whitespace-nowrap ${timeFilter === filter.value
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'text-gray-600 hover:bg-gray-100'
                                }`}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>

                {timeFilter === 'custom' && (
                    <div className="flex items-center gap-3 pt-2 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">From:</label>
                            <input
                                type="date"
                                value={customStartDate}
                                onChange={(e) => setCustomStartDate(e.target.value)}
                                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">To:</label>
                            <input
                                type="date"
                                value={customEndDate}
                                onChange={(e) => setCustomEndDate(e.target.value)}
                                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                        </div>
                        {(customStartDate || customEndDate) && (
                            <button
                                onClick={() => {
                                    setCustomStartDate('');
                                    setCustomEndDate('');
                                }}
                                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                            >
                                Clear Dates
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6">
                <Card className="p-6 bg-gradient-to-br from-red-50 to-white border-red-100">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-100 text-red-600 rounded-xl">
                            <IndianRupee className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Total Expenses</p>
                            <h3 className="text-2xl font-bold text-gray-900">₹{totalExpenses.toLocaleString()}</h3>
                        </div>
                    </div>
                </Card>
                <Card className="p-6 bg-gradient-to-br from-green-50 to-white border-green-100">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-green-100 text-green-600 rounded-xl">
                            <Wallet className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Paid</p>
                            <h3 className="text-2xl font-bold text-gray-900">₹{paidExpenses.toLocaleString()}</h3>
                        </div>
                    </div>
                </Card>
                <Card className="p-6 bg-gradient-to-br from-orange-50 to-white border-orange-100">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-orange-100 text-orange-600 rounded-xl">
                            <Calendar className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Pending</p>
                            <h3 className="text-2xl font-bold text-gray-900">₹{pendingExpenses.toLocaleString()}</h3>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Filters & List */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative w-full md:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search expenses..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    />
                </div>
                <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                >
                    <option value="">All Categories</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>

            {/* Expense List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Desktop Table */}
                <table className="w-full text-sm text-left text-gray-500 hidden md:table">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th className="px-6 py-3" style={{ width: '60px' }}>#</th>
                            <th className="px-6 py-3">Expense Title</th>
                            <th className="px-6 py-3">Category</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Amount</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredExpenses.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                                    No expenses found.
                                </td>
                            </tr>
                        ) : (
                            filteredExpenses.map((ex, index) => (
                                <tr key={ex.id} className="bg-white border-b hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 font-semibold text-gray-400">
                                        {index + 1}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="font-medium text-gray-900">{ex.title}</p>
                                            {ex.vendor && <p className="text-xs text-gray-500">Vendor: {ex.vendor}</p>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded border border-blue-200">
                                            {ex.category}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {ex.date?.seconds
                                            ? new Date(ex.date.seconds * 1000).toLocaleDateString()
                                            : new Date(ex.date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 font-bold text-gray-900">
                                        ₹{Number(ex.amount).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${ex.status === 'PAID'
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-yellow-100 text-yellow-700'
                                            }`}>
                                            {ex.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => handlePrintSingleExpense(ex)}
                                                className="text-purple-500 hover:text-purple-700 p-2 hover:bg-purple-50 rounded-lg transition-colors"
                                                title="Print receipt"
                                            >
                                                <Printer className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleEdit(ex)}
                                                className="text-blue-500 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg transition-colors"
                                                title="Edit expense"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(ex.id)}
                                                className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete expense"
                                            >
                                                <Trash className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4 p-4">
                    {filteredExpenses.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                            No expenses found.
                        </div>
                    ) : (
                        filteredExpenses.map((ex) => (
                            <div key={ex.id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h3 className="font-medium text-gray-900">{ex.title}</h3>
                                        <p className="text-xs text-gray-500">{ex.vendor ? `Vendor: ${ex.vendor}` : 'No Vendor'}</p>
                                    </div>
                                    <span className="font-bold text-gray-900">₹{Number(ex.amount).toLocaleString()}</span>
                                </div>
                                <div className="flex flex-wrap gap-2 mb-3">
                                    <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded border border-blue-200">
                                        {ex.category}
                                    </span>
                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${ex.status === 'PAID'
                                        ? 'bg-green-100 text-green-800 border-green-200'
                                        : 'bg-yellow-100 text-yellow-800 border-yellow-200'
                                        }`}>
                                        {ex.status}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
                                    <div className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {ex.date?.seconds
                                            ? new Date(ex.date.seconds * 1000).toLocaleDateString()
                                            : new Date(ex.date).toLocaleDateString()}
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handlePrintSingleExpense(ex)}
                                            className="text-gray-400 hover:text-blue-600 p-1"
                                        >
                                            <Printer className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleEdit(ex)}
                                            className="text-gray-400 hover:text-blue-600 p-1"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(ex.id)}
                                            className="text-gray-400 hover:text-red-600 p-1"
                                        >
                                            <Trash className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Add/Edit Expense Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 animate-in zoom-in-50 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                        <IndianRupee className="w-6 h-6" />
                                    </div>
                                    {editingExpense ? 'Edit Expense' : 'Add New Expense'}
                                </h2>
                                <p className="text-gray-500 mt-1 ml-13">
                                    {editingExpense ? 'Update expense details' : 'Record a new hospital expense'}
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setEditingExpense(null);
                                    resetForm();
                                }}
                                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-2 transition-all"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Expense Details Section */}
                            <div className="bg-gradient-to-br from-blue-50 to-white p-6 rounded-xl border border-blue-100">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-blue-600" />
                                    Expense Details
                                </h3>
                                <div className="space-y-4">
                                    <Input
                                        label="Expense Title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        required
                                        placeholder="e.g. Monthly Electricity Bill"
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input
                                            label="Amount (₹)"
                                            type="number"
                                            value={formData.amount}
                                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                            required
                                            placeholder="0.00"
                                        />
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Date <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                value={formData.date}
                                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Category <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={formData.category}
                                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            >
                                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Status <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={formData.status}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            >
                                                <option value="PAID">Paid</option>
                                                <option value="PENDING">Pending</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Details Section */}
                            <div className="bg-gradient-to-br from-purple-50 to-white p-6 rounded-xl border border-purple-100">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-purple-600" />
                                    Payment Details
                                </h3>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Payment Method
                                            </label>
                                            <select
                                                value={formData.paymentMethod}
                                                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            >
                                                <option value="Cash">Cash</option>
                                                <option value="Bank Transfer">Bank Transfer</option>
                                                <option value="UPI">UPI</option>
                                                <option value="Card">Card</option>
                                                <option value="Cheque">Cheque</option>
                                            </select>
                                        </div>
                                        <Input
                                            label="Invoice Number (Optional)"
                                            value={formData.invoiceNumber}
                                            onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                            placeholder="INV-001"
                                        />
                                    </div>

                                    <Input
                                        label="Vendor/Supplier (Optional)"
                                        value={formData.vendor}
                                        onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                                        placeholder="Enter vendor name"
                                    />

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description (Optional)
                                        </label>
                                        <textarea
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all h-24 resize-none"
                                            placeholder="Add additional details about this expense..."
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowModal(false);
                                        setEditingExpense(null);
                                        resetForm();
                                    }}
                                    className="flex-1 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 shadow-lg"
                                >
                                    <IndianRupee className="w-4 h-4 mr-2" />
                                    {editingExpense ? 'Update Expense' : 'Save Expense'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </FadeInSection>
    );
};

export default Expenses;
