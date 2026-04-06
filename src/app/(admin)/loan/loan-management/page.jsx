'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Alert, Badge, Table, Spinner, ProgressBar
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

// Import API functions
import {
    fetchAllLoansAPI,
    fetchSingleLoanAPI,
    createLoanAPI,
    updateLoanAPI,
    deleteLoanAPI,
    downloadBulkTemplateAPI,
    uploadBulkLoansAPI,
    exportLoansPDFAPI,
    exportLoansExcelAPI,
    exportLoanPeriodsAPI,
    fetchSingleLoanExportApi,
    fetchUtilsAPI,
    fetchLoanPeriodicBreakdownAPI
} from './api';

// Import Components
import SearchableEmployeeDropdown from './components/SearchableEmployeeDropdown';
import CreateLoanModal from './components/CreateLoanModal';
import EditLoanModal from './components/EditLoanModal';
import DetailModal from './components/DetailModal';
import DeleteModal from './components/DeleteModal';
import ExportModal from './components/ExportModal';
import PeriodicExportModal from './components/PeriodicExportModal';
import BulkUploadModal from './components/BulkUploadModal';
import LoanBreakdownModal from './components/LoanBreakdownModal';

const LoanManagementPage = () => {
    const API_BASE_URL = BaseURL;

    // ==================== PERMISSIONS ====================
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-management', [
        'view', 'create', 'update', 'delete', 'export', 'excel_export', 'bulk_upload'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'),
        canBulkUpload: hasPermission('bulk_upload'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // ==================== STATE MANAGEMENT ====================
    const [loading, setLoading] = useState(true);
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);
    const [locations, setLocations] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    // const [statistics, setStatistics] = useState({});
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Filter states
    const [filters, setFilters] = useState({
        status: 'PENDING',
        employeeId: '',
        startDate: '',      
        endDate: '',       
        companyId: '',
        loanTypeId: ''
    });

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showPeriodicExportModal, setShowPeriodicExportModal] = useState(false);
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
    const [showBreakdownModal, setShowBreakdownModal] = useState(false);
    const [breakdownData, setBreakdownData] = useState(null);
    const [breakdownLoading, setBreakdownLoading] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        employee: '',
        loan_type: '',
        loan_amount: '',
        loan_date: new Date().toISOString().split('T')[0],
        total_installments: 1,
        interest_rate: 0,
        repayment_start_date: '',
        remarks: ''
    });

    const [formErrors, setFormErrors] = useState({});

    // Export states
    const [exportFilters, setExportFilters] = useState({
        company_id: '',
        employee_id: '',
        status: '',
        start_date: '',
        end_date: '',
        location_id: '',
        loan_type_id: ''
    });
    const [exportLoading, setExportLoading] = useState(false);

    // Periodic export states
    const [periodicExportFilters, setPeriodicExportFilters] = useState({
        company: '',
        status: '',
        employee_id: '',
        location_id: '',
        pay_period_id: ''
    });
    const [periodicExportLoading, setPeriodicExportLoading] = useState(false);
    const [periodicExportError, setPeriodicExportError] = useState('');
    const [periodicPayPeriods, setPeriodicPayPeriods] = useState([]);
    const [downloadingPDF, setDownloadingPDF] = useState(false);

    // Bulk upload states
    const [uploadLoading, setUploadLoading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Search
    const [searchTerm, setSearchTerm] = useState('');

    const today = new Date().toISOString().split('T')[0];

    // ==================== HELPER FUNCTIONS ====================
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'REJECTED': 'danger',
            'ACTIVE': 'primary',
            'COMPLETED': 'success'
        };
        return statusColors[status] || 'secondary';
    };

    const calculateInstallmentAmount = () => {
        if (formData.loan_amount && formData.total_installments) {
            return parseFloat(formData.loan_amount) / parseInt(formData.total_installments);
        }
        return 0;
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            loan_type: '',
            loan_amount: '',
            loan_date: new Date().toISOString().split('T')[0],
            interest_rate: 0,
            total_installments: 1,
            repayment_start_date: '', // ✅ Must be filled
            remarks: ''
        });
        setFormErrors({});
    };

    const clearFilters = () => {
        setFilters({ status: '', employeeId: '', startDate: '', endDate: '', companyId: '', loanTypeId: '' });
        setSearchTerm('');
        setCurrentPage(1);
    };

    const getFilteredLocations = (companyId = null) => {
        const targetCompanyId = companyId || exportFilters.company_id;
        if (!targetCompanyId) return [];
        return locations.filter(loc => String(loc.company) === String(targetCompanyId));
    };

    // ==================== API FUNCTIONS ====================
    const fetchLoans = useCallback(async () => {
        if (!filters.companyId) {
            setLoans([]);
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const filterParams = {
                status: filters.status !== 'null' ? filters.status : '',
                employee_id: filters.employeeId,
                start_date: filters.startDate,
                end_date: filters.endDate,
                company_id: filters.companyId, 
                loan_type_id: filters.loanTypeId,
            };

            const response = await fetchAllLoansAPI(filterParams);
            if (response.ok) {
                const data = await response.json();
                setLoans(data);
                console.log('Fetched loans:', data);
            } else {
                throw new Error('Failed to fetch loans');
            }
        } catch (error) {
            showAlert('Failed to fetch loans', 'danger');
        } finally {
            setLoading(false);
        }
    }, [filters.status, filters.employeeId, filters.startDate, filters.endDate, filters.companyId, filters.loanTypeId, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetchUtilsAPI();
            if (response.ok) {
                const data = await response.json();
                setEmployees(data.employees || []);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetchUtilsAPI()
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetchUtilsAPI()
            if (response.ok) {
                const data = await response.json();
                setLocations(data.locations || []);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL]);

    const fetchLoanTypes = useCallback(async () => {
        try {
            const response = await fetchUtilsAPI();
            if (response.ok) {
                const data = await response.json();
                setLoanTypes(data.loan_types || []);
            }
        } catch (error) {
            console.error('Error fetching loan types:', error);
        }
    }, []);

    const getCompanyInfo = (loan) => {
        // The company ID might be in loan.company or loan.employee.employee_company
        const companyId = loan.company || loan.employee?.employee_company;
        return companies.find(c => c.id === companyId);
    };

    const fetchPayPeriods = useCallback(async (companyId) => {
        if (!companyId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan/employee/utils/`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setPeriodicPayPeriods(data.pay_periods || []); // Note: pay_periods not payperiods
            }
        } catch (error) {
            console.error('Error fetching pay periods:', error);
        }
    }, [API_BASE_URL]);

    const fetchLoanDetail = async (loanId) => {
        try {
            const response = await fetchSingleLoanAPI(loanId);
            if (response.ok) {
                const data = await response.json();
                setSelectedLoan(data);
                return data;
            }
        } catch (error) {
            console.error('Error fetching loan detail:', error);
            showAlert('Failed to fetch loan details', 'danger');
        }
    };

     const handleDownloadIndividualPDF = async (loan) => {
        try {
            setDownloadingPDF(true);

            const response = await fetchSingleLoanExportApi(loan.id);

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Loan_${loan.employee_id}_${loan.employee_name}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('PDF downloaded successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to download PDF: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error downloading PDF:', error);
            showAlert('Failed to download PDF', 'danger');
        } finally {
            setDownloadingPDF(false);
        }
    };

    // const fetchInitialData = useCallback(async () => {
    //     try {
    //         setLoading(true);
    //         await Promise.all([
    //             fetchLoans(),
    //             fetchEmployees(),
    //             fetchCompanies(),
    //             fetchLoanTypes(),
    //             fetchLocations(),
    //             fetchStatistics()
    //         ]);
    //     } catch (error) {
    //         console.error('Error fetching initial data:', error);
    //         showAlert('Failed to load initial data', 'danger');
    //     } finally {
    //         setLoading(false);
    //     }
    // }, [fetchLoans, fetchEmployees, fetchCompanies, fetchLoanTypes, fetchLocations, fetchStatistics, showAlert]);

    // ==================== CRUD OPERATIONS ====================
    
    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchLoans(),
                fetchEmployees(),
                fetchCompanies(),
                fetchLoanTypes(),
                fetchLocations()
                // REMOVE: fetchStatistics() - doesn't exist
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchLoans, fetchEmployees, fetchCompanies, fetchLoanTypes, fetchLocations, showAlert]);


    const createLoan = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create loans', 'warning');
            return;
        }

        // ✅ ADD CLIENT-SIDE VALIDATION
        if (!formData.repayment_start_date) {
            setFormErrors({ repayment_start_date: 'Repayment start date is required' });
            return;
        }

        // ✅ Validate repayment_start_date is after loan_date
        if (formData.loan_date && formData.repayment_start_date) {
            if (new Date(formData.repayment_start_date) < new Date(formData.loan_date)) {
                setFormErrors({ repayment_start_date: 'Repayment start date cannot be before loan date' });
                return;
            }
        }

        try {
            setSubmitting(true);
            setFormErrors({});
            const response = await createLoanAPI(formData);

            if (response.ok) {
                showAlert('Loan created successfully', 'success');
                setShowCreateModal(false);
                resetForm();
                fetchLoans();
            } else {
                const error = await response.json();
                if (response.status === 400) {
                    if (typeof error === 'object' && !error.detail && !error.error && !error.message) {
                        setFormErrors(error);
                    } else {
                        const errorMessage = error.detail || error.error || error.message || 'Validation error occurred';
                        showAlert(errorMessage, 'danger');
                    }
                } else {
                    showAlert(error.error || 'Failed to create loan', 'danger');
                }
            }
        } catch (error) {
            console.error('Error creating loan:', error);
            showAlert('Failed to create loan', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateLoan = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loans', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            setFormErrors({});
            const response = await updateLoanAPI(selectedLoan.id, formData);

            if (response.ok) {
                showAlert('Loan updated successfully', 'success');
                setShowEditModal(false);
                resetForm();
                fetchLoans();
                // fetchStatistics();
            } else {
                const error = await response.json();
                if (response.status === 400) {
                    if (typeof error === 'object' && !error.detail && !error.error && !error.message) {
                        setFormErrors(error);
                    } else {
                        const errorMessage = error.detail || error.error || error.message || 'Validation error occurred';
                        showAlert(errorMessage, 'danger');
                    }
                } else {
                    showAlert(error.error || 'Failed to update loan', 'danger');
                }
            }
        } catch (error) {
            console.error('Error updating loan:', error);
            showAlert('Failed to update loan', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteLoan = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete loans', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await deleteLoanAPI(selectedLoan.id);

            if (response.ok || response.status === 204) {
                showAlert('Loan deleted successfully', 'success');
                setShowDeleteModal(false);
                fetchLoans();
                // fetchStatistics(); // Removed since fetchStatistics doesn't exist
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete loan', 'danger');
            }
        } catch (error) {
            console.error('Error deleting loan:', error);
            showAlert('Failed to delete loan', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

// ==================== EXPORT OPERATIONS ====================
    const downloadBulkTemplate = async () => {
        try {
            const response = await downloadBulkTemplateAPI();
            
            if (response.ok) {
                const blob = await response.blob();
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;
                
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Loan_Bulk_Upload_Template.xlsx';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) filename = filenameMatch[1];
                }
                
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);
                
                showAlert('Template downloaded successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to download template', 'danger');
            }
        } catch (error) {
            console.error('Error downloading template:', error);
            showAlert('Failed to download template', 'danger');
        }
    };

    const uploadBulkLoans = async (file) => {
        try {
            setUploadLoading(true);
            const response = await uploadBulkLoansAPI(file);
            
            if (response.ok) {
                const data = await response.json();
                setUploadResult(data);
                showAlert(data.message || 'Bulk upload completed', 'success');
                fetchLoans();
                // fetchStatistics();
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Failed to upload bulk loans');
            }
        } catch (error) {
            console.error('Error uploading bulk loans:', error);
            showAlert(error.message, 'danger');
            throw error;
        } finally {
            setUploadLoading(false);
        }
    };

    const exportLoansPDF = async () => {
        if (!exportFilters.company_id) {
            showAlert('Please select a company', 'warning');
            return;
        }

        try {
            setExportLoading(true);
            const response = await exportLoansPDFAPI(exportFilters);

            if (response.ok) {
                const blob = await response.blob();
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `Loans_Report_${new Date().getTime()}.pdf`;
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) filename = filenameMatch[1];
                }

                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);

                showAlert('PDF exported successfully', 'success');
                setShowExportModal(false);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to export PDF', 'danger');
            }
        } catch (error) {
            console.error('Error exporting PDF:', error);
            showAlert('Failed to export PDF', 'danger');
        } finally {
            setExportLoading(false);
        }
    };

    const exportLoansExcel = async () => {
        if (!exportFilters.company_id) {
            showAlert('Please select a company', 'warning');
            return;
        }

        try {
            setExportLoading(true);
            const response = await exportLoansExcelAPI(exportFilters);

            if (response.ok) {
                const blob = await response.blob();
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `Loans_Report_${new Date().getTime()}.xlsx`;
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) filename = filenameMatch[1];
                }

                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);

                showAlert('Excel exported successfully', 'success');
                setShowExportModal(false);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to export Excel', 'danger');
            }
        } catch (error) {
            console.error('Error exporting Excel:', error);
            showAlert('Failed to export Excel', 'danger');
        } finally {
            setExportLoading(false);
        }
    };

    const handlePeriodicExportPDF = async () => {
        if (!periodicExportFilters.company) {
            setPeriodicExportError('Please select a company');
            return;
        }

        try {
            setPeriodicExportLoading(true);
            setPeriodicExportError('');

            const filters = {
                company_id: periodicExportFilters.company,
                export_type: 'PDF',
                employee_id: periodicExportFilters.employee_id,
                status: periodicExportFilters.status,
                location_id: periodicExportFilters.location_id,
                pay_period_id: periodicExportFilters.pay_period_id
            };

            const response = await exportLoanPeriodsAPI(filters);

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Loan_Period_Details.pdf';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/"/g, '');
                    }
                }
                a.download = filename;

                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert('PDF exported successfully', 'success');
                setShowPeriodicExportModal(false);
            } else {
                const errorData = await response.json();
                setPeriodicExportError(errorData.error || 'Failed to export PDF');
            }
        } catch (error) {
            setPeriodicExportError('Error exporting PDF. Please try again.');
        } finally {
            setPeriodicExportLoading(false);
        }
    };

    const handlePeriodicExportExcel = async () => {
        if (!periodicExportFilters.company) {
            setPeriodicExportError('Please select a company');
            return;
        }

        try {
            setPeriodicExportLoading(true);
            setPeriodicExportError('');

            const filters = {
                company_id: periodicExportFilters.company,
                export_type: 'EXCEL',
                employee_id: periodicExportFilters.employee_id,
                status: periodicExportFilters.status,
                location_id: periodicExportFilters.location_id,
                pay_period_id: periodicExportFilters.pay_period_id
            };

            const response = await exportLoanPeriodsAPI(filters);

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Loan_Period_Details.xlsx';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/"/g, '');
                    }
                }
                a.download = filename;

                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert('Excel file exported successfully', 'success');
                setShowPeriodicExportModal(false);
            } else {
                const errorData = await response.json();
                setPeriodicExportError(errorData.error || 'Failed to export Excel');
            }
        } catch (error) {
            setPeriodicExportError('Error exporting Excel file. Please try again.');
        } finally {
            setPeriodicExportLoading(false);
        }
    };

    const handlePeriodicExportModalClose = () => {
        setShowPeriodicExportModal(false);
        setPeriodicExportError('');
        setPeriodicPayPeriods([]);
        setPeriodicExportFilters({
            company: '',
            status: '',
            employee_id: '',
            location_id: '',
            pay_period_id: ''
        });
    };

    // ==================== EVENT HANDLERS ====================
    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === "companyId") {
            setFilters(prev => ({
                ...prev,
                companyId: value,
                employeeId: ""
            }));
        } else {
            setFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEdit = async (loan) => {
        const loanDetail = await fetchLoanDetail(loan.id);
        if (loanDetail) {
            setFormData({
                employee: loanDetail.employee?.employee_id,
                loan_type: loanDetail.loan_type?.id,
                loan_amount: loanDetail.loan_amount,
                loan_date: loanDetail.loan_date,
                interest_rate: loanDetail.loan_type?.interest_rate || 0,
                total_installments: loanDetail.total_installments,
                repayment_start_date: loanDetail.repayment_start_date || '',
                remarks: loanDetail.remarks || ''
            });
            setShowEditModal(true);
        }
    };

    const handleLoanBreakdown = async (loan) => {
        try {
            setBreakdownLoading(true);
            setBreakdownData(null);
            setShowBreakdownModal(true);

            const response = await fetchLoanPeriodicBreakdownAPI(loan.id);
            const data = await response.json();
            setBreakdownData(data);
        } catch (error) {
            console.error('Error fetching loan breakdown:', error);
            showAlert('Failed to fetch loan breakdown', 'danger');
            setShowBreakdownModal(false);
        } finally {
            setBreakdownLoading(false);
        }
    };

    // ==================== FILTERED DATA & PAGINATION ====================
    const filteredLoans = useMemo(() => {
        let filtered = loans;

        if (filters.employeeId) {
            filtered = filtered.filter(loan => loan.employee === filters.employeeId);
        }

        if (filters.companyId) {
            filtered = filtered.filter(loan => String(loan.company_id) === String(filters.companyId));
        }

        if (filters.loanTypeId) {
            filtered = filtered.filter(loan => String(loan.loan_type) === String(filters.loanTypeId));
        }

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(loan =>
                loan.employee?.employee_first_name?.toLowerCase().includes(searchLower) ||
                loan.employee?.employee_last_name?.toLowerCase().includes(searchLower) ||
                loan.employee?.employee_id?.toLowerCase().includes(searchLower) ||
                loan.loan_type?.loan_name?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [loans, filters, searchTerm]);

    const totalPages = Math.ceil(filteredLoans.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredLoans.slice(start, end);
    }, [filteredLoans, currentPage, itemsPerPage]);

    // ==================== EFFECTS ====================
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [filters.status, filters.companyId, filters.startDate, filters.endDate, filters.loanTypeId, filters.employeeId, permissionsLoading, uiPermissions.canView, fetchInitialData]);

    useEffect(() => {
        if (periodicExportFilters.company && showPeriodicExportModal) {
            fetchPayPeriods(periodicExportFilters.company);
        } else {
            setPeriodicPayPeriods([]);
        }
    }, [periodicExportFilters.company, showPeriodicExportModal, fetchPayPeriods]);

    // ==================== LOADING STATES ====================
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Loan Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Loan Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading loan data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // ==================== RENDER ====================
    return (
        <PageAccessGuard featureName="loan-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Loan Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Employee Loans
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canExport && (
                                            <Button
                                                variant="info"
                                                onClick={() => setShowPeriodicExportModal(true)}
                                            >
                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                Export Periodic Breakdown
                                            </Button>
                                        )}
                                        {uiPermissions.canExport && (
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setExportFilters(prev => ({
                                                        ...prev,
                                                        company_id: filters.companyId || ''
                                                    }));
                                                    setShowExportModal(true);
                                                }}
                                            >
                                                <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                                                Export Report
                                            </Button>
                                        )}
                                        {uiPermissions.canBulkUpload && (
                                            <Button
                                                variant="outline-success"
                                                onClick={() => setShowBulkUploadModal(true)}
                                            >
                                                <IconifyIcon icon="solar:upload-square-broken" className="me-1" />
                                                Bulk Upload
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={() => setShowCreateModal(true)}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Loan
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3 mt-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
                                            <Form.Select
                                                name="companyId"
                                                value={filters.companyId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Companies</option>
                                                {companies.map((company) => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <SearchableEmployeeDropdown
                                                employees={employees}
                                                value={filters.employeeId}
                                                onChange={(e) => setFilters(prev => ({ ...prev, employeeId: e.target.value }))}
                                                placeholder="All Employees"
                                                name="employeeId"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Loan Type</Form.Label>
                                            <Form.Select
                                                name="loanTypeId"
                                                value={filters.loanTypeId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Types</option>
                                                {loanTypes.map((type) => (
                                                    <option key={type.id} value={type.id}>
                                                        {type.loan_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Start Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="startDate"
                                                value={filters.startDate}
                                                onChange={handleFilterChange}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>End Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="endDate"
                                                value={filters.endDate}
                                                onChange={handleFilterChange}
                                                min={filters.startDate || undefined}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                name="status"
                                                value={filters.status}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="PENDING">Pending</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="REJECTED">Rejected</option>
                                                <option value="ACTIVE">Active</option>
                                                <option value="COMPLETED">Completed</option>
                                                <option value="null">All Status</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <div className="d-grid">
                                                <Button
                                                    variant="outline-secondary"
                                                    onClick={clearFilters}
                                                    disabled={!filters.status && !filters.employeeId && !filters.startDate && !filters.endDate && !filters.companyId && !filters.loanTypeId && !searchTerm.trim()}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" />
                                                </Button>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {!filters.companyId ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">Select a Company</h5>
                                        <p className="text-muted">Please select a company from the filter above to view loans.</p>
                                    </div>
                                ) : currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Loans Found</h5>
                                        <p className="text-muted">
                                            {filteredLoans.length === 0
                                                ? 'No loans have been created yet.'
                                                : 'No loans match your current filters.'}
                                        </p>
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Loan
                                            </Button>
                                        )}
                                    </div>
                                ) :(
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Employee</th>
                                                        <th>Loan Type</th>
                                                        <th>Loan Amount</th>
                                                        <th>Interest Rate</th>
                                                        <th>Loan Date</th>
                                                        <th>Installments</th>
                                                        <th>Repayment Status</th>
                                                        <th>Status</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentData.map((loan) => (
                                                        <tr key={loan.id}>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">
                                                                        {loan.employee_name || 'N/A'}
                                                                    </div>
                                                                    <small className="text-muted">ID: {loan.employee}</small>
                                                                </div>
                                                            </td>
                                                            <td>{loan.loan_type_name || 'N/A'}</td>
                                                            <td className="fw-bold text-primary">{formatCurrency(loan.loan_amount)}</td>
                                                            <td>{loan.interest_rate}%</td>
                                                            <td>{formatDate(loan.loan_date)}</td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{loan.total_installments}</div>
                                                                    <small className="text-muted">
                                                                        {formatCurrency(loan.installment_amount)} per month
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div>Paid: {formatCurrency(loan.total_paid)}</div>
                                                                    <div className="text-warning">Remaining: {formatCurrency(loan.remaining_balance)}</div>
                                                                    <div className="mt-1">
                                                                        <ProgressBar
                                                                            now={loan.loan_amount > 0 ? ((loan.total_paid / loan.loan_amount) * 100) : 0}
                                                                            style={{ height: '6px' }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusColor(loan.status)}>
                                                                    {loan.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="light"
                                                                        title="View Details"
                                                                        size="sm"
                                                                        onClick={async () => {
                                                                            await fetchLoanDetail(loan.id);
                                                                            setShowDetailModal(true);
                                                                        }}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                    {uiPermissions.canView && (
                                                                        <Button
                                                                            variant="soft-info"
                                                                            title="Periodic Breakdown"
                                                                            size="sm"
                                                                            onClick={() => handleLoanBreakdown(loan)}
                                                                        >
                                                                            <IconifyIcon icon="solar:chart-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {loan.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            title="Edit"
                                                                            size="sm"
                                                                            onClick={() => handleEdit(loan)}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {loan.status === 'PENDING' && uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            title="Delete"
                                                                            size="sm"
                                                                            onClick={async () => {
                                                                                await fetchLoanDetail(loan.id);
                                                                                setShowDeleteModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canExport && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            onClick={() => handleDownloadIndividualPDF(loan)}
                                                                            disabled={downloadingPDF}
                                                                            size="sm"
                                                                            title="Download PDF"
                                                                        >
                                                                            <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <div className="d-flex justify-content-end mt-3">
                                                <nav>
                                                    <ul className="pagination">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </button>
                                                        </li>
                                                        {[...Array(totalPages)].map((_, index) => (
                                                            <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                                                                <button
                                                                    className="page-link"
                                                                    onClick={() => setCurrentPage(index + 1)}
                                                                >
                                                                    {index + 1}
                                                                </button>
                                                            </li>
                                                        ))}
                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Modals */}
                <CreateLoanModal
                    show={showCreateModal}
                    onHide={() => {
                        setShowCreateModal(false);
                        resetForm();
                    }}
                    employees={employees}
                    loanTypes={loanTypes}
                    formData={formData}
                    setFormData={setFormData}
                    formErrors={formErrors}
                    submitting={submitting}
                    onSubmit={createLoan}
                    handleFormChange={handleFormChange}
                    formatCurrency={formatCurrency}
                    calculateInstallmentAmount={calculateInstallmentAmount}
                    today={today}
                />

                <EditLoanModal
                    show={showEditModal}
                    onHide={() => {
                        setShowEditModal(false);
                        resetForm();
                    }}
                    employees={employees}
                    loanTypes={loanTypes}
                    formData={formData}
                    setFormData={setFormData}
                    formErrors={formErrors}
                    submitting={submitting}
                    onSubmit={updateLoan}
                    handleFormChange={handleFormChange}
                    formatCurrency={formatCurrency}
                    calculateInstallmentAmount={calculateInstallmentAmount}
                    today={today}
                />

                <DetailModal
                    show={showDetailModal}
                    onHide={() => setShowDetailModal(false)}
                    selectedLoan={selectedLoan}
                    companies={companies}
                    loanTypes={loanTypes}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    getStatusColor={getStatusColor}
                />

                <DeleteModal
                    show={showDeleteModal}
                    onHide={() => setShowDeleteModal(false)}
                    selectedLoan={selectedLoan}
                    submitting={submitting}
                    onConfirm={deleteLoan}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    getStatusColor={getStatusColor}
                />

                <ExportModal
                    show={showExportModal}
                    onHide={() => setShowExportModal(false)}
                    companies={companies}
                    employees={employees}
                    loanTypes={loanTypes}
                    locations={locations}
                    exportFilters={exportFilters}
                    setExportFilters={setExportFilters}
                    exportLoading={exportLoading}
                    onExportPDF={exportLoansPDF}
                    onExportExcel={exportLoansExcel}
                    canExportExcel={uiPermissions.canExportExcel}
                    getFilteredLocations={getFilteredLocations}
                    today={today}
                />

                <PeriodicExportModal
                    show={showPeriodicExportModal}
                    onHide={handlePeriodicExportModalClose}
                    companies={companies}
                    employees={employees}
                    locations={locations}
                    payPeriods={periodicPayPeriods}
                    periodicExportFilters={periodicExportFilters}
                    setPeriodicExportFilters={setPeriodicExportFilters}
                    periodicExportLoading={periodicExportLoading}
                    periodicExportError={periodicExportError}
                    setPeriodicExportError={setPeriodicExportError}
                    onExportPDF={handlePeriodicExportPDF}
                    onExportExcel={handlePeriodicExportExcel}
                    canExportExcel={uiPermissions.canExportExcel}
                    getFilteredLocations={getFilteredLocations}
                />

                <BulkUploadModal
                    show={showBulkUploadModal}
                    onHide={() => {
                        setShowBulkUploadModal(false);
                        setUploadResult(null);
                    }}
                    onDownloadTemplate={downloadBulkTemplate}
                    onUploadFile={uploadBulkLoans}
                    uploadLoading={uploadLoading}
                    uploadResult={uploadResult}
                    setUploadResult={setUploadResult}
                />
                <LoanBreakdownModal
                    show={showBreakdownModal}
                    onHide={() => {
                        setShowBreakdownModal(false);
                        setBreakdownData(null);
                    }}
                    breakdownData={breakdownData}
                    loading={breakdownLoading}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                />
            </>
        </PageAccessGuard>
    );
};

export default LoanManagementPage;