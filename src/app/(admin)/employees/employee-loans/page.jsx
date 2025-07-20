'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const EmployeeLoanPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showActivateModal, setShowActivateModal] = useState(false);
    const [showSummaryModal, setShowSummaryModal] = useState(false);

    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [showCreateEmployeeDropdown, setShowCreateEmployeeDropdown] = useState(false);
    const [showEditEmployeeDropdown, setShowEditEmployeeDropdown] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [createEmployeeSearchTerm, setCreateEmployeeSearchTerm] = useState('');
    const [editEmployeeSearchTerm, setEditEmployeeSearchTerm] = useState('');

    // Form states - Updated to match backend model
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [loanDetail, setLoanDetail] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        employee: '',
        loan_type: '',
        loan_amount: '',
        interest_rate: '',
        loan_date: new Date().toISOString().split('T')[0],
        repayment_start_date: new Date().toISOString().split('T')[0],
        total_installments: '',
        installment_amount: '',
        remarks: ''
    });

    const [bulkFormCompany, setBulkFormCompany] = useState('');
    const [bulkFormData, setBulkFormData] = useState([{
        employee: '',
        loan_type: '',
        loan_amount: '',
        interest_rate: '',
        loan_date: new Date().toISOString().split('T')[0],
        repayment_start_date: new Date().toISOString().split('T')[0],
        total_installments: '',
        installment_amount: '',
        remarks: ''
    }]);

    const [rejectData, setRejectData] = useState({
        remarks: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-loans', [
        'view', 'create', 'update', 'delete', 'approve', 'reject'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        canProcess: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchLoanTypes = useCallback(async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                // Filter loan types by company - use the correct field name
                const filteredTypes = data.filter(type => type.company?.toString() === companyId.toString());
                setLoanTypes(filteredTypes);
            }
        } catch (error) {
            // console.error('Error fetching loan types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLoans = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoans(data);
            } else {
                throw new Error('Failed to fetch employee loans');
            }
        } catch (error) {
            // console.error('Error fetching loans:', error);
            showAlert('Failed to fetch employee loans', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            // Fetch companies
            const companiesResponse = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (companiesResponse.ok) {
                const companiesData = await companiesResponse.json();
                setCompanies(companiesData);

                // Set first company as default
                if (companiesData.length > 0) {
                    setCompanyFilter(companiesData[0].id.toString());
                    // Fetch loan types for first company
                    await fetchLoanTypes(companiesData[0].id);
                }
            }

            // Fetch employees
            const employeesResponse = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (employeesResponse.ok) {
                const employeesData = await employeesResponse.json();
                setEmployees(employeesData.filter(emp => emp.employee_status === 'Active'));
            }
        } catch (error) {
            // console.error('Error fetching related data:', error);
        }
    }, [API_BASE_URL, API_TOKEN, fetchLoanTypes]);

    const fetchSummary = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/summary/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSummary(data);
            }
        } catch (error) {
            // console.error('Error fetching summary:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchRelatedData();
                await fetchLoans();
                await fetchSummary();
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchRelatedData, fetchLoans, fetchSummary]);

    useEffect(() => {
        if (companyFilter) {
            fetchLoanTypes(companyFilter);
        }
    }, [companyFilter, fetchLoanTypes]);

    useEffect(() => {
        if (bulkFormCompany) {
            fetchLoanTypes(bulkFormCompany);
            // Clear all employee and loan type selections when company changes
            setBulkFormData(prev => prev.map(item => ({
                ...item,
                employee: '',
                loan_type: ''
            })));
        }
    }, [bulkFormCompany, fetchLoanTypes]);

    useEffect(() => {
        if (formData.company) {
            fetchLoanTypes(formData.company);
        }
    }, [formData.company, fetchLoanTypes]);



    const fetchLoanDetail = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/fetch-loan-detail/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoanDetail(data);
                setShowDetailModal(true);
            }
        } catch (error) {
            // console.error('Error fetching loan detail:', error);
            showAlert('Failed to fetch loan details', 'danger');
        }
    };

    const createLoan = async (loanData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create loan');
        }

        return response.json();
    };

    const updateLoan = async (id, loanData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(loanData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update loan');
        }

        return response.json();
    };

    const deleteLoan = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete loan');
        }
    };

    const approveLoan = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/approve/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to approve loan');
        }

        return response.json();
    };

    const rejectLoan = async (id, remarks) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/reject/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ remarks }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to reject loan');
        }

        return response.json();
    };

    const activateLoan = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/activate/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to activate loan');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_first_name} ${employee.employee_last_name} (${employee.employee_id})` : '';
    };

    const handleEmployeeSelect = (employeeId, type) => {
        if (type === 'filter') {
            setEmployeeFilter(employeeId);
            setEmployeeSearchTerm('');
            setShowEmployeeDropdown(false);
        } else if (type === 'create') {
            setFormData(prev => ({ ...prev, employee: employeeId }));
            setCreateEmployeeSearchTerm('');
            setShowCreateEmployeeDropdown(false);
        } else if (type === 'edit') {
            setFormData(prev => ({ ...prev, employee: employeeId }));
            setEditEmployeeSearchTerm('');
            setShowEditEmployeeDropdown(false);
        }
    };

    const getFilteredEmployees = (searchTerm) => {
        if (!searchTerm.trim()) return employees;
        const searchLower = searchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

    // Updated reset form to match backend fields
    const resetForm = () => {
        setFormData({
            company: companyFilter || '',
            employee: '',
            loan_type: '',
            loan_amount: '',
            interest_rate: '',
            loan_date: new Date().toISOString().split('T')[0],
            repayment_start_date: new Date().toISOString().split('T')[0],
            total_installments: '',
            installment_amount: '',
            remarks: ''
        });
        setFormErrors({});
        setSelectedLoan(null);
        setCreateEmployeeSearchTerm('');
        setEditEmployeeSearchTerm('');
    };

    // Updated validation to match backend fields
    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.loan_type) {
            errors.loan_type = 'Loan type is required';
        }
        if (!formData.loan_amount || formData.loan_amount <= 0) {
            errors.loan_amount = 'Loan amount must be greater than zero';
        }
        if (!formData.interest_rate || formData.interest_rate < 0) {
            errors.interest_rate = 'Interest rate must be zero or greater';
        }
        if (!formData.installment_amount || formData.installment_amount <= 0) {
            errors.installment_amount = 'Installment amount must be greater than zero';
        }
        if (!formData.total_installments || formData.total_installments <= 0) {
            errors.total_installments = 'Total installments must be greater than zero';
        }
        if (!formData.loan_date) {
            errors.loan_date = 'Loan date is required';
        }
        if (!formData.repayment_start_date) {
            errors.repayment_start_date = 'Repayment start date is required';
        }
        if (formData.loan_date && formData.repayment_start_date &&
            new Date(formData.repayment_start_date) < new Date(formData.loan_date)) {
            errors.repayment_start_date = 'Repayment start date must be after loan date';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create loans', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    // Updated edit handler to match backend fields
    const handleEditClick = (loan) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loans', 'warning');
            return;
        }

        const employee = employees.find(emp => emp.employee_id === loan.employee);

        setSelectedLoan(loan);
        setFormData({
            company: employee?.employee_company?.toString() || '',
            employee: loan.employee,
            loan_type: loan.loan_type,
            loan_amount: loan.loan_amount,
            interest_rate: loan.interest_rate,
            loan_date: loan.loan_date,
            repayment_start_date: loan.repayment_start_date,
            total_installments: loan.total_installments,
            installment_amount: loan.installment_amount,
            remarks: loan.remarks || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (loan) => {
        setSelectedLoan(loan);
        setShowViewModal(true);
    };

    const handleDetailClick = (loan) => {
        setSelectedLoan(loan);
        fetchLoanDetail(loan.id);
    };

    const handleDeleteClick = (loan) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        setShowDeleteModal(true);
    };

    const handleApproveClick = (loan) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        setShowApproveModal(true);
    };

    const handleRejectClick = (loan) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        setRejectData({ remarks: '' });
        setShowRejectModal(true);
    };

    const handleActivateClick = (loan) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to activate loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        setShowActivateModal(true);
    };

    const handleSummaryClick = () => {
        setShowSummaryModal(true);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createLoan(formData);
            setShowAddModal(false);
            resetForm();
            await fetchLoans();
            await fetchSummary();
            showAlert('Employee loan created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateLoan(selectedLoan.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchLoans();
            showAlert('Employee loan updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteLoan(selectedLoan.id);
            setShowDeleteModal(false);
            await fetchLoans();
            await fetchSummary();
            showAlert('Employee loan deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLoan(null);
        }
    };

    const handleApproveConfirm = async () => {
        setSubmitLoading(true);
        try {
            await approveLoan(selectedLoan.id);
            setShowApproveModal(false);
            await fetchLoans();
            await fetchSummary();
            showAlert('Loan approved successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLoan(null);
        }
    };

    const handleRejectConfirm = async () => {
        if (!rejectData.remarks.trim()) {
            showAlert('Rejection remarks are required', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await rejectLoan(selectedLoan.id, rejectData.remarks);
            setShowRejectModal(false);
            await fetchLoans();
            await fetchSummary();
            showAlert('Loan rejected successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLoan(null);
        }
    };

    const handleActivateConfirm = async () => {
        setSubmitLoading(true);
        try {
            await activateLoan(selectedLoan.id);
            setShowActivateModal(false);
            await fetchLoans();
            await fetchSummary();
            showAlert('Loan activated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedLoan(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredLoans = useMemo(() => {
        return loans.filter(loan => {
            const matchesSearch = searchTerm === '' ||
                loan.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                loan.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesEmployee = employeeFilter === '' || loan.employee.toString() === employeeFilter;
            const matchesStatus = statusFilter === '' || loan.status === statusFilter;

            // Fix company filtering - check employee's company
            let matchesCompany = true;
            if (companyFilter) {
                const employee = employees.find(emp => emp.employee_id === loan.employee);
                matchesCompany = employee ? employee.employee_company?.toString() === companyFilter : false;
            }

            return matchesSearch && matchesEmployee && matchesStatus && matchesCompany;
        });
    }, [loans, searchTerm, employeeFilter, statusFilter, companyFilter, employees]);

    const getFilteredEmployeesForPage = (searchTerm) => {
        let filteredEmps = employees;

        // Filter by company in main page - use employee_company field
        if (companyFilter) {
            filteredEmps = employees.filter(emp => emp.employee_company?.toString() === companyFilter);
        }

        if (!searchTerm.trim()) return filteredEmps;
        const searchLower = searchTerm.toLowerCase();
        return filteredEmps.filter(employee =>
            `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

    // Add bulk form handlers
    const handleBulkInputChange = (index, field, value) => {
        setBulkFormData(prev => prev.map((item, i) =>
            i === index ? { ...item, [field]: value } : item
        ));
    };

    const addBulkRow = () => {
        setBulkFormData(prev => [...prev, {
            employee: '',
            loan_type: '',
            loan_amount: '',
            interest_rate: '',
            loan_date: new Date().toISOString().split('T')[0],
            repayment_start_date: new Date().toISOString().split('T')[0],
            total_installments: '',
            installment_amount: '',
            remarks: ''
        }]);
    };

    const removeBulkRow = (index) => {
        if (bulkFormData.length > 1) {
            setBulkFormData(prev => prev.filter((_, i) => i !== index));
        }
    };

    // Pagination
    const totalPages = Math.ceil(filteredLoans.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLoans = filteredLoans.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, employeeFilter, statusFilter, companyFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'ACTIVE': 'success',
            'COMPLETED': 'primary',
            'REJECTED': 'danger',
            'CANCELLED': 'secondary'
        };
        return <Badge bg={statusColors[status] || 'secondary'} className="fs-12">{status}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const calculateProgress = (loan) => {
        if (!loan.total_paid || !loan.loan_amount) return 0;
        return Math.min((loan.total_paid / loan.loan_amount) * 100, 100);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Employee Loan Management" />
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
                <PageTitle subName="Payroll Management" title="Employee Loan Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading loans...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-loans" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Employee Loan Management" />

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

                {/* Stats Cards */}
                {summary && (
                    <Row className="mb-4">
                        <Col md={2}>
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{summary.total_loans}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Loans</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={2}>
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{summary.active_loans}</h4>
                                    <p className="text-muted mb-0 fs-12">Active Loans</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={2}>
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:medal-star-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">{summary.completed_loans}</h4>
                                    <p className="text-muted mb-0 fs-12">Completed</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={2}>
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-warning fs-24 mb-2" />
                                    <h6 className="mb-1 text-warning">৳{formatCurrency(summary.total_loan_amount)}</h6>
                                    <p className="text-muted mb-0 fs-12">Total Amount</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={2}>
                            <Card className="border-0 bg-danger bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-danger fs-24 mb-2" />
                                    <h6 className="mb-1 text-danger">৳{formatCurrency(summary.total_outstanding)}</h6>
                                    <p className="text-muted mb-0 fs-12">Outstanding</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={2}>
                            <Card className="border-0 bg-secondary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:hand-money-broken" className="text-secondary fs-24 mb-2" />
                                    <h6 className="mb-1 text-secondary">৳{formatCurrency(summary.total_paid)}</h6>
                                    <p className="text-muted mb-0 fs-12">Total Paid</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Employee Loans
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        <Button variant="outline-info" size="sm" onClick={handleSummaryClick}>
                                            <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                            Summary
                                        </Button>
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Loan
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
                                            <Form.Select
                                                value={companyFilter}
                                                onChange={(e) => setCompanyFilter(e.target.value)}
                                            >
                                                <option value="">All Companies</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={employeeFilter ? getEmployeeName(employeeFilter) : employeeSearchTerm}
                                                        onChange={(e) => {
                                                            setEmployeeSearchTerm(e.target.value);
                                                            if (employeeFilter) {
                                                                setEmployeeFilter('');
                                                            }
                                                        }}
                                                        onFocus={() => setShowEmployeeDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowEmployeeDropdown(false), 200)}
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showEmployeeDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            <div
                                                                className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                onClick={() => handleEmployeeSelect('', 'filter')}
                                                            >
                                                                <em>All Employees</em>
                                                            </div>
                                                            {getFilteredEmployeesForPage(employeeSearchTerm).map(employee => (
                                                                <div
                                                                    key={employee.employee_id}
                                                                    className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                    onClick={() => handleEmployeeSelect(employee.employee_id, 'filter')}
                                                                >
                                                                    {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search loans..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                            >
                                                <option value="">All Status</option>
                                                <option value="PENDING">Pending</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="ACTIVE">Active</option>
                                                <option value="COMPLETED">Completed</option>
                                                <option value="REJECTED">Rejected</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !employeeFilter && !statusFilter}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || employeeFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLoans.length} of {loans.length} loans
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id.toString() === employeeFilter)?.employee_first_name} {employees.find(e => e.employee_id.toString() === employeeFilter)?.employee_last_name}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLoans.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Loans Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLoans.length === 0 && loans.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating employee loans"
                                            }
                                        </p>
                                        {filteredLoans.length === 0 && loans.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Loan
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee</th>
                                                    <th>Loan Details</th>
                                                    <th>Amount & Progress</th>
                                                    <th>Installment</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '250px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLoans.map((loan, idx) => (
                                                    <tr key={loan.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {loan.employee_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        ID: {loan.employee}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium text-dark">
                                                                    {loan.loan_type_name}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    Loan Date: {new Date(loan.loan_date).toLocaleDateString()}
                                                                </small>
                                                                <br />
                                                                <small className="text-muted">
                                                                    Repayment Start: {new Date(loan.repayment_start_date).toLocaleDateString()}
                                                                </small>
                                                                <br />
                                                                <small className="text-info">
                                                                    Interest: {loan.interest_rate}%
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(loan.loan_amount)}
                                                                </div>
                                                                <div className="d-flex align-items-center gap-2 mt-1">
                                                                    <div className="flex-grow-1">
                                                                        <ProgressBar
                                                                            now={calculateProgress(loan)}
                                                                            style={{ height: '6px' }}
                                                                            variant={loan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                                        />
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {calculateProgress(loan).toFixed(1)}%
                                                                    </small>
                                                                </div>
                                                                <small className="text-success">
                                                                    Paid: ৳{formatCurrency(loan.total_paid || 0)}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(loan.installment_amount)}
                                                                </div>
                                                                <small className="text-muted">
                                                                    {loan.total_installments} installments
                                                                </small>
                                                                <br />
                                                                <small className="text-warning">
                                                                    Remaining: ৳{formatCurrency(loan.remaining_balance || 0)}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(loan.status)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                <Button
                                                                    variant="outline-primary"
                                                                    size="sm"
                                                                    onClick={() => handleViewClick(loan)}
                                                                    className="d-flex align-items-center"
                                                                    title="View loan details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                    <span className="d-none d-xl-inline">View</span>
                                                                </Button>

                                                                <Dropdown>
                                                                    <Dropdown.Toggle
                                                                        variant="outline-secondary"
                                                                        size="sm"
                                                                        className="d-flex align-items-center"
                                                                    >
                                                                        <IconifyIcon icon="solar:menu-dots-broken" className="me-1" />
                                                                        <span className="d-none d-xl-inline">More</span>
                                                                    </Dropdown.Toggle>

                                                                    <Dropdown.Menu align="end">
                                                                        {loan.status === 'PENDING' && uiPermissions.canProcess && (
                                                                            <>
                                                                                <Dropdown.Item onClick={() => handleApproveClick(loan)}>
                                                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-2 text-success" />
                                                                                    Approve Loan
                                                                                </Dropdown.Item>
                                                                                <Dropdown.Item onClick={() => handleRejectClick(loan)}>
                                                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2 text-danger" />
                                                                                    Reject Loan
                                                                                </Dropdown.Item>
                                                                                <Dropdown.Divider />
                                                                            </>
                                                                        )}

                                                                        {loan.status === 'APPROVED' && uiPermissions.canProcess && (
                                                                            <>
                                                                                <Dropdown.Item onClick={() => handleActivateClick(loan)}>
                                                                                    <IconifyIcon icon="solar:play-circle-broken" className="me-2 text-info" />
                                                                                    Activate Loan
                                                                                </Dropdown.Item>
                                                                                <Dropdown.Divider />
                                                                            </>
                                                                        )}

                                                                        {loan.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                            <>
                                                                                <Dropdown.Item onClick={() => handleEditClick(loan)}>
                                                                                    <IconifyIcon icon="solar:pen-2-broken" className="me-2 text-primary" />
                                                                                    Edit Loan
                                                                                </Dropdown.Item>
                                                                                <Dropdown.Divider />
                                                                            </>
                                                                        )}

                                                                        {(['PENDING', 'REJECTED'].includes(loan.status)) && uiPermissions.canDelete && (
                                                                            <Dropdown.Item
                                                                                onClick={() => handleDeleteClick(loan)}
                                                                                className="text-danger"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                                                                                Delete Loan
                                                                            </Dropdown.Item>
                                                                        )}
                                                                    </Dropdown.Menu>
                                                                </Dropdown>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLoans.length)} of {filteredLoans.length} loans
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </Button>
                                                </li>

                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        pageNum = totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </Button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Add Loan Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Employee Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company First</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.company}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formData.company && (
                            <>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={formData.employee ? getEmployeeName(formData.employee) : createEmployeeSearchTerm}
                                                        onChange={(e) => {
                                                            setCreateEmployeeSearchTerm(e.target.value);
                                                            if (formData.employee) {
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                            }
                                                        }}
                                                        onFocus={() => setShowCreateEmployeeDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowCreateEmployeeDropdown(false), 200)}
                                                        isInvalid={!!formErrors.employee}
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showCreateEmployeeDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            {employees
                                                                .filter(emp => emp.employee_company?.toString() === formData.company)
                                                                .filter(employee =>
                                                                    !createEmployeeSearchTerm.trim() ||
                                                                    `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase()) ||
                                                                    employee.employee_id.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase())
                                                                )
                                                                .map(employee => (
                                                                    <div
                                                                        key={employee.employee_id}
                                                                        className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                        onClick={() => handleEmployeeSelect(employee.employee_id, 'create')}
                                                                    >
                                                                        {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                                    </div>
                                                                ))}
                                                            {employees
                                                                .filter(emp => emp.employee_company?.toString() === formData.company)
                                                                .filter(employee =>
                                                                    !createEmployeeSearchTerm.trim() ||
                                                                    `${employee.employee_first_name} ${employee.employee_last_name}`.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase()) ||
                                                                    employee.employee_id.toLowerCase().includes(createEmployeeSearchTerm.toLowerCase())
                                                                ).length === 0 && (
                                                                    <div className="py-2 px-3 text-muted">
                                                                        <em>No employees found for this company</em>
                                                                    </div>
                                                                )}
                                                        </div>
                                                    </div>
                                                )}
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.employee}
                                                </Form.Control.Feedback>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="loan_type"
                                                value={formData.loan_type}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.loan_type}
                                            >
                                                <option value="">Select Loan Type</option>
                                                {loanTypes.map(type => (
                                                    <option key={type.id} value={type.id}>
                                                        {type.loan_name} (Max: ৳{formatCurrency(type.max_loan_amount)})
                                                    </option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.loan_type}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="loan_amount"
                                                value={formData.loan_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.loan_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.loan_amount}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="interest_rate"
                                                value={formData.interest_rate}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.interest_rate}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.interest_rate}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Loan Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="loan_date"
                                                value={formData.loan_date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.loan_date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.loan_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Repayment Start Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="repayment_start_date"
                                                value={formData.repayment_start_date}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.repayment_start_date}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.repayment_start_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Installment Amount <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="installment_amount"
                                                value={formData.installment_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.installment_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.installment_amount}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="total_installments"
                                                value={formData.total_installments}
                                                onChange={handleInputChange}
                                                placeholder="0"
                                                min="1"
                                                isInvalid={!!formErrors.total_installments}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.total_installments}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Remarks</Form.Label>
                                            <Form.Control
                                                as="textarea"
                                                rows={3}
                                                name="remarks"
                                                value={formData.remarks}
                                                onChange={handleInputChange}
                                                placeholder="Additional remarks..."
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </>
                        )}

                        {!formData.company && (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">Please select a company first</h6>
                                <p className="text-muted mb-0">Employee and loan type options will appear after selecting a company.</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading || !formData.company}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Loan Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Employee Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={companies.find(c => c.id.toString() === formData.company)?.name || 'N/A'}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Company cannot be changed
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedLoan ? getEmployeeName(selectedLoan.employee) : ''}
                                        disabled
                                    />
                                    <Form.Text className="text-muted">
                                        Employee cannot be changed after creation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="loan_type"
                                        value={formData.loan_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan_type}
                                    >
                                        <option value="">Select Loan Type</option>
                                        {loanTypes.map(type => (
                                            <option key={type.id} value={type.id}>
                                                {type.loan_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="loan_amount"
                                        value={formData.loan_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.loan_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="interest_rate"
                                        value={formData.interest_rate}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.interest_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.interest_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Installment Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="installment_amount"
                                        value={formData.installment_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.installment_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.installment_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="loan_date"
                                        value={formData.loan_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.loan_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Repayment Start Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="repayment_start_date"
                                        value={formData.repayment_start_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.repayment_start_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.repayment_start_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Installment Amount <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="installment_amount"
                                        value={formData.installment_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.installment_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.installment_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="total_installments"
                                        value={formData.total_installments}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        min="1"
                                        isInvalid={!!formErrors.total_installments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.total_installments}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Additional remarks..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Loan Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Loan Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <Row>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Employee Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Employee:</strong> {selectedLoan.employee_name}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Employee ID:</strong> {selectedLoan.employee}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Loan Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Type:</strong> {selectedLoan.loan_type_name}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Amount:</strong> ৳{formatCurrency(selectedLoan.loan_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Interest Rate:</strong> {selectedLoan.interest_rate}%
                                            </div>
                                            <div className="mb-2">
                                                <strong>Status:</strong> {getStatusBadge(selectedLoan.status)}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border mt-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Repayment Details</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Installment Amount:</strong> ৳{formatCurrency(selectedLoan.installment_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Number of Installments:</strong> {selectedLoan.total_installments}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Start Date:</strong> {new Date(selectedLoan.repayment_start_date).toLocaleDateString()}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border mt-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Payment Progress</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Total Paid:</strong> ৳{formatCurrency(selectedLoan.total_paid || 0)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Remaining Balance:</strong> ৳{formatCurrency(selectedLoan.remaining_balance || 0)}
                                            </div>
                                            <div className="mt-2">
                                                <ProgressBar
                                                    now={calculateProgress(selectedLoan)}
                                                    style={{ height: '8px' }}
                                                    variant={selectedLoan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                />
                                                <small className="text-muted">
                                                    {calculateProgress(selectedLoan).toFixed(1)}% completed
                                                </small>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                {selectedLoan.purpose && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Purpose</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0">{selectedLoan.purpose}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                                {selectedLoan.guarantor_details && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Guarantor Details</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0">{selectedLoan.guarantor_details}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                                {selectedLoan.remarks && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Remarks</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0">{selectedLoan.remarks}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Loan Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                    <h5 className="text-danger">Confirm Deletion</h5>
                                </div>
                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Type: <strong>{selectedLoan.loan_type_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Status: <Badge bg={getStatusBadge(selectedLoan.status).props.bg}>{selectedLoan.status}</Badge></div>
                                </div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Warning!</strong> This action cannot be undone. Only pending or rejected loans can be deleted.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approve Loan Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <div className="mb-3">
                                <div className="bg-light p-3 rounded">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Installments: <strong>{selectedLoan.number_of_installments} × ৳{formatCurrency(selectedLoan.installment_amount)}</strong></div>
                                </div>
                            </div>
                        )}
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Approval Notes</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            placeholder="Add approval notes or conditions..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApproveModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleApproveConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Reject Loan Modal */}
                <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Reject Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <div className="mb-3">
                                <div className="bg-light p-3 rounded">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Installments: <strong>{selectedLoan.number_of_installments} × ৳{formatCurrency(selectedLoan.installment_amount)}</strong></div>
                                </div>
                            </div>
                        )}

                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Rejection Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="remarks"
                                            value={rejectData.remarks}
                                            onChange={(e) => setRejectData({ remarks: e.target.value })}
                                            placeholder="Please specify the reason for rejection..."
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRejectModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleRejectConfirm}
                            disabled={submitLoading || !rejectData.remarks.trim()}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Rejecting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Reject Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Activate Loan Modal */}
                <Modal show={showActivateModal} onHide={() => setShowActivateModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:play-circle-broken" className="me-2" />
                            Activate Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-48 mb-2" />
                                    <h5 className="text-success">Activate Loan</h5>
                                </div>
                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Installments: <strong>{selectedLoan.number_of_installments} × ৳{formatCurrency(selectedLoan.installment_amount)}</strong></div>
                                </div>
                                <Alert variant="info">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    This will mark the loan as active and begin the repayment schedule.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowActivateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleActivateConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Activating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:play-circle-broken" className="me-1" />
                                    Activate Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Summary Modal */}
                <Modal show={showSummaryModal} onHide={() => setShowSummaryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                            Loan Summary
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {summary && (
                            <Row>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Overview</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Total Loans:</strong> {summary.total_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Active Loans:</strong> {summary.active_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Completed Loans:</strong> {summary.completed_loans}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Financial Summary</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2">
                                                <strong>Total Loan Amount:</strong> ৳{formatCurrency(summary.total_loan_amount)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Total Outstanding:</strong> ৳{formatCurrency(summary.total_outstanding)}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Total Paid:</strong> ৳{formatCurrency(summary.total_paid)}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowSummaryModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }
                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }
                    .fs-12 { font-size: 0.75rem; }
                    .fs-15 { font-size: 0.9375rem; }
                    .fs-18 { font-size: 1.125rem; }
                    .fs-24 { font-size: 1.5rem; }
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard >
    );
};

export default EmployeeLoanPage;