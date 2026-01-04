'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`
                .toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm) ||
            employee.employee_designation_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [employees, searchTerm]);

    const handleSelect = (employee) => {
        setSelectedEmployee(employee);
        onChange({
            target: {
                name: name,
                value: employee.employee_id
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setSelectedEmployee(null);
        onChange({
            target: {
                name: name,
                value: ''
            }
        });
        setSearchTerm('');
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? (
                        <div>
                            <div>{selectedEmployee.employee_full_name} (ID: {selectedEmployee.employee_id})</div>
                            {selectedEmployee.employee_designation_name && (
                                <small className="text-muted">{selectedEmployee.employee_designation_name}</small>
                            )}
                        </div>
                    ) : placeholder}
                </span>
                <div className="d-flex align-items-center gap-2">
                    {selectedEmployee && !disabled && (
                        <IconifyIcon
                            icon="solar:close-circle-broken"
                            className="text-danger"
                            style={{ cursor: 'pointer', fontSize: '18px' }}
                            onClick={handleClear}
                        />
                    )}
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>
            </div>

            {isOpen && !disabled && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search by name, ID, or designation..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        filteredEmployees.map(employee => (
                            <button
                                key={employee.employee_id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(employee)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">
                                        {employee.employee_full_name}
                                    </div>
                                    <small className="text-muted">
                                        ID: {employee.employee_id}
                                        {employee.employee_designation_name && (
                                            <> • {employee.employee_designation_name}</>
                                        )}
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

const EmployeeLoanPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('PENDING');
    const [companyFilter, setCompanyFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const [employeeSpecificLoanAmounts, setEmployeeSpecificLoanAmounts] = useState({});

    // Export states
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [exportError, setExportError] = useState('');
    const [exportLoanTypes, setExportLoanTypes] = useState([]);
    const [exportFilters, setExportFilters] = useState({
        company: '',
        status: '',
        start_date: '',
        end_date: '',
        employee_id: '',
        loan_type_id: '',
        location_id: '',
        detailed_breakdown: false
    });

    const [showPeriodicExportModal, setShowPeriodicExportModal] = useState(false);
    const [periodicExportLoading, setPeriodicExportLoading] = useState(false);
    const [periodicExportError, setPeriodicExportError] = useState('');
    const [periodicExportFilters, setPeriodicExportFilters] = useState({
        company: '',
        status: '',
        employee_id: '',
        location_id: '',
        pay_period_id: ''
    });
    const [payPeriods, setPayPeriods] = useState([]);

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
    const [showEligibilityModal, setShowEligibilityModal] = useState(false);

    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [showCreateEmployeeDropdown, setShowCreateEmployeeDropdown] = useState(false);
    const [showEditEmployeeDropdown, setShowEditEmployeeDropdown] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [createEmployeeSearchTerm, setCreateEmployeeSearchTerm] = useState('');
    const [editEmployeeSearchTerm, setEditEmployeeSearchTerm] = useState('');

    // Bulk Upload States - Add after existing modal states
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [bulkResults, setBulkResults] = useState(null);

    // Form states - Updated to match backend model
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [loanDetail, setLoanDetail] = useState(null);
    const [eligibilityData, setEligibilityData] = useState(null);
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

    const [approvalData, setApprovalData] = useState({
        remarks: '',
        repayment_start_date: '',
        custom_interest_rate: '',
        custom_installments: ''
    });

    const [rejectData, setRejectData] = useState({
        rejection_reason: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [eligibilityLoading, setEligibilityLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-loans', [
        'view', 'approve', 'reject', 'create', 'update', 'delete', 'bulk_upload', 'export', 'excel_export'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canBulkUpload: hasPermission('bulk_upload'),
        canExportPDF: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        canProcess: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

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
            // Build URL with status filter if present
            let url = `${API_BASE_URL}/api/service_payroll/employee-loans/fetch-all/`;
            if (statusFilter !== 'null') {
                url += `?status=${statusFilter}`;
            }

            const response = await fetch(url, {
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
    }, [API_BASE_URL, API_TOKEN, showAlert, statusFilter]);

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
    }, [API_BASE_URL, API_TOKEN]);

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

    // Add this function after the existing API functions
    const fetchEmployeeSpecificLoanAmounts = useCallback(async (employeeId) => {
        if (!employeeId || loanTypes.length === 0) return;

        try {
            const amounts = {};

            // For each loan type, check eligibility to get employee-specific max amount
            for (const loanType of loanTypes) {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/check-eligibility/`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${API_TOKEN}`,
                        },
                        body: JSON.stringify({
                            employee_id: employeeId,
                            loan_type_id: String(loanType.id),
                            requested_amount: 1 // Minimal amount just to get the max limit
                        }),
                    });

                    if (response.ok) {
                        const data = await response.json();
                        amounts[loanType.id] = data.details?.max_loan_amount || loanType.max_loan_amount;
                    }
                } catch (error) {
                    // Fallback to original amount if API fails
                    amounts[loanType.id] = loanType.max_loan_amount;
                }
            }

            setEmployeeSpecificLoanAmounts(amounts);
        } catch (error) {
            console.error('Error fetching employee-specific loan amounts:', error);
        }
    }, [API_BASE_URL, API_TOKEN, loanTypes]);

    const checkEligibility = async (employeeId, loanTypeId, requestedAmount) => {
        try {
            setEligibilityLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/check-eligibility/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    employee_id: employeeId,
                    loan_type_id: String(loanTypeId),
                    requested_amount: requestedAmount
                }),
            });

            if (response.ok) {
                const data = await response.json();
                setEligibilityData(data);
                setShowEligibilityModal(true);
            } else {
                const errorData = await response.json();
                showAlert(errorData.error, 'danger');
            }
        } catch (error) {
            showAlert('Failed to check eligibility', 'danger');
        } finally {
            setEligibilityLoading(false);
        }
    };

    const fetchPayPeriods = useCallback(async (companyId) => {
        if (!companyId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/utils/?company_id=${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data.payperiods || []);
            }
        } catch (error) {
            console.error('Error fetching pay periods:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Track initial load
    const isInitialLoad = useRef(true);

    // Initial data load - runs ONCE on mount
    useEffect(() => {
        if (!isInitialLoad.current && statusFilter) {
            fetchLoans();
        } else if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchRelatedData();
                await fetchSummary();
                await fetchLoans();
                isInitialLoad.current = false; // Mark initial load as complete
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchRelatedData, fetchSummary, fetchLoans, statusFilter]);

    useEffect(() => {
        if (companyFilter) {
            fetchLoanTypes(companyFilter);
        }
    }, [companyFilter, fetchLoanTypes]);

    useEffect(() => {
        if (formData.company) {
            fetchLoanTypes(formData.company);
        }
    }, [formData.company, fetchLoanTypes]);

    useEffect(() => {
        if (exportFilters.company && showExportModal) {
            const fetchExportLoanTypes = async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/fetch-all/`, {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    });
                    if (response.ok) {
                        const data = await response.json();
                        const filteredTypes = data.filter(type => type.company?.toString() === exportFilters.company.toString());
                        setExportLoanTypes(filteredTypes);
                    }
                } catch (error) {
                    console.error('Error fetching loan types:', error);
                }
            };
            fetchExportLoanTypes();
        } else {
            setExportLoanTypes([]);
        }
    }, [API_BASE_URL, API_TOKEN, exportFilters.company, showExportModal]);

    useEffect(() => {
        if (formData.employee && formData.company) {
            fetchEmployeeSpecificLoanAmounts(formData.employee);
        }
    }, [formData.employee, formData.company, fetchEmployeeSpecificLoanAmounts]);

    useEffect(() => {
        if (periodicExportFilters.company && showPeriodicExportModal) {
            fetchPayPeriods(periodicExportFilters.company);
        } else {
            setPayPeriods([]);
        }
    }, [periodicExportFilters.company, showPeriodicExportModal, fetchPayPeriods]);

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

    const approveLoan = async (id, approvalData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/approve/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(approvalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to approve loan');
        }

        return response.json();
    };

    const rejectLoan = async (id, rejectionReason) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/${id}/reject/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ rejection_reason: rejectionReason }),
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

    // ==================== EXPORT FUNCTIONS ====================

    const handleExportPDF = async () => {
        if (!exportFilters.company) {
            setExportError('Please select a company');
            return;
        }

        try {
            setExportLoading(true);
            setExportError('');

            const params = new URLSearchParams();
            params.append('company_id', exportFilters.company);

            if (exportFilters.employee_id) params.append('employee_id', exportFilters.employee_id);
            if (exportFilters.status) params.append('status', exportFilters.status);
            if (exportFilters.start_date) params.append('start_date', exportFilters.start_date);
            if (exportFilters.end_date) params.append('end_date', exportFilters.end_date);
            if (exportFilters.location_id) params.append('location_id', exportFilters.location_id);
            if (exportFilters.loan_type_id) params.append('loan_type_id', exportFilters.loan_type_id);
            params.append('detailed_breakdown', exportFilters.detailed_breakdown);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-loans/export-pdf/?${params.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Employee_Loans.pdf';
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
                setShowExportModal(false);
            } else {
                const errorData = await response.json();
                setExportError(errorData.error || 'Failed to export PDF');
            }
        } catch (error) {
            setExportError('Error exporting PDF. Please try again.');
        } finally {
            setExportLoading(false);
        }
    };

    const handleExportExcel = async () => {
        if (!exportFilters.company) {
            setExportError('Please select a company');
            return;
        }

        try {
            setExportLoading(true);
            setExportError('');

            const params = new URLSearchParams();
            params.append('company_id', exportFilters.company);

            if (exportFilters.employee_id) params.append('employee_id', exportFilters.employee_id);
            if (exportFilters.status) params.append('status', exportFilters.status);
            if (exportFilters.start_date) params.append('start_date', exportFilters.start_date);
            if (exportFilters.end_date) params.append('end_date', exportFilters.end_date);
            if (exportFilters.location_id) params.append('location_id', exportFilters.location_id);
            if (exportFilters.loan_type_id) params.append('loan_type_id', exportFilters.loan_type_id);
            if (exportFilters.detailed_breakdown) params.append('detailed_breakdown', exportFilters.detailed_breakdown);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-loans/export-excel/?${params.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Employee_Loans.xlsx';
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
                setShowExportModal(false);
            } else {
                const errorData = await response.json();
                setExportError(errorData.error || 'Failed to export Excel');
            }
        } catch (error) {
            setExportError('Error exporting Excel file. Please try again.');
        } finally {
            setExportLoading(false);
        }
    };

    const handleExportModalClose = () => {
        setShowExportModal(false);
        setExportError('');
        setExportLoanTypes([]);
        setExportFilters({
            company: '',
            status: '',
            start_date: '',
            end_date: '',
            employee_id: '',
            loan_type_id: '',
            location_id: ''
        });
    };

    const handlePeriodicExportPDF = async () => {
        if (!periodicExportFilters.company) {
            setPeriodicExportError('Please select a company');
            return;
        }

        try {
            setPeriodicExportLoading(true);
            setPeriodicExportError('');

            const params = new URLSearchParams();
            params.append('company_id', periodicExportFilters.company);
            params.append('export_type', 'PDF');

            if (periodicExportFilters.employee_id) params.append('employee_id', periodicExportFilters.employee_id);
            if (periodicExportFilters.status) params.append('status', periodicExportFilters.status);
            if (periodicExportFilters.location_id) params.append('location_id', periodicExportFilters.location_id);
            if (periodicExportFilters.pay_period_id) params.append('pay_period_id', periodicExportFilters.pay_period_id);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-loans/export-employee-loan-periods/?${params.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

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

            const params = new URLSearchParams();
            params.append('company_id', periodicExportFilters.company);
            params.append('export_type', 'EXCEL');

            if (periodicExportFilters.employee_id) params.append('employee_id', periodicExportFilters.employee_id);
            if (periodicExportFilters.status) params.append('status', periodicExportFilters.status);
            if (periodicExportFilters.location_id) params.append('location_id', periodicExportFilters.location_id);
            if (periodicExportFilters.pay_period_id) params.append('pay_period_id', periodicExportFilters.pay_period_id);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-loans/export-employee-loan-periods/?${params.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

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
        setPayPeriods([]);
        setPeriodicExportFilters({
            company: '',
            status: '',
            employee_id: '',
            location_id: '',
            pay_period_id: ''
        });
    };


    // ==================== HELPER FUNCTIONS ====================

    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    // Update the handleEmployeeSelect function
    const handleEmployeeSelect = (employeeId, type) => {
        if (type === 'filter') {
            setEmployeeFilter(employeeId);
            setEmployeeSearchTerm('');
            setShowEmployeeDropdown(false);
        } else if (type === 'create') {
            setFormData(prev => ({ ...prev, employee: employeeId, loan_type: '' })); // Reset loan type
            setCreateEmployeeSearchTerm('');
            setShowCreateEmployeeDropdown(false);
            // Fetch employee-specific loan amounts
            if (employeeId) {
                fetchEmployeeSpecificLoanAmounts(employeeId);
            }
        } else if (type === 'edit') {
            setFormData(prev => ({ ...prev, employee: employeeId, loan_type: '' })); // Reset loan type
            setEditEmployeeSearchTerm('');
            setShowEditEmployeeDropdown(false);
            // Fetch employee-specific loan amounts
            if (employeeId) {
                fetchEmployeeSpecificLoanAmounts(employeeId);
            }
        }
    };

    const getFilteredEmployees = (searchTerm) => {
        if (!searchTerm.trim()) return employees;
        const searchLower = searchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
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
            remarks: ''
        });
        setFormErrors({});
        setSelectedLoan(null);
        setCreateEmployeeSearchTerm('');
        setEditEmployeeSearchTerm('');
    };

    const resetApprovalForm = () => {
        setApprovalData({
            remarks: '',
            repayment_start_date: '',
            custom_interest_rate: '',
            custom_installments: ''
        });
    };

    // Update the validateForm function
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
        } else if (formData.loan_type && formData.employee) {
            // Check against employee-specific max amount
            const maxAmount = employeeSpecificLoanAmounts[formData.loan_type];
            if (maxAmount && parseFloat(formData.loan_amount) > parseFloat(maxAmount)) {
                errors.loan_amount = `Loan amount cannot exceed ৳${formatCurrency(maxAmount)} for this employee`;
            }
        }
        if (!formData.interest_rate || formData.interest_rate < 0) {
            errors.interest_rate = 'Interest rate must be zero or greater';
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

        // Validate decimal places for loan amount
        if (formData.loan_amount && formData.loan_amount.toString().includes('.')) {
            const decimalPart = formData.loan_amount.toString().split('.')[1];
            if (decimalPart && decimalPart.length > 2) {
                errors.loan_amount = 'Loan amount cannot have more than 2 decimal places';
            }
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
    const handleEditClick = async (loan) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loans', 'warning');
            return;
        }

        const employee = employees.find(emp => emp.employee_id.toString() === loan.employee.toString());
        const companyId = employee?.employee_company?.toString() || '';

        setSelectedLoan(loan);

        // First set the form data
        setFormData({
            company: companyId,
            employee: loan.employee,
            loan_type: loan.loan_type,
            loan_amount: loan.loan_amount,
            interest_rate: String(loan.interest_rate), // Convert to string
            loan_date: loan.loan_date,
            repayment_start_date: loan.repayment_start_date,
            total_installments: loan.total_installments,
            remarks: loan.remarks || ''
        });
        setFormErrors({});

        // Fetch loan types for the company
        if (companyId) {
            await fetchLoanTypes(companyId);
        }

        // Fetch employee-specific loan amounts
        if (loan.employee && companyId) {
            await fetchEmployeeSpecificLoanAmounts(loan.employee);
        }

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

    const handleApproveClick = async (loan) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        resetApprovalForm();
        // Set default repayment start date to loan date + 1 month
        const loanDate = new Date(loan.loan_date);
        loanDate.setMonth(loanDate.getMonth() + 1);
        setApprovalData(prev => ({
            ...prev,
            repayment_start_date: loanDate.toISOString().split('T')[0]
        }));

        // Check eligibility for this loan
        await checkEligibility(loan.employee, loan.loan_type, loan.loan_amount);
        setShowApproveModal(true);
    };

    const handleRejectClick = async (loan) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject loans', 'warning');
            return;
        }
        setSelectedLoan(loan);
        setRejectData({ rejection_reason: '' });

        // Check eligibility for this loan
        await checkEligibility(loan.employee, loan.loan_type, loan.loan_amount);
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

    const handleEligibilityClick = (loan) => {
        checkEligibility(loan.employee, loan.loan_type, loan.loan_amount);
    };


    // Bulk Upload Functions
    const handleDownloadLoanTemplate = async () => {
        try {
            setDownloadingTemplate(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/download-template/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `Employee_Loan_Template_${new Date().toISOString().split('T')[0]}.xlsx`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                    if (filenameMatch) {
                        filename = filenameMatch[1];
                    }
                }

                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('Template downloaded successfully', 'success');
            } else {
                throw new Error('Failed to download template');
            }
        } catch (error) {
            console.error('Error downloading template:', error);
            showAlert('Failed to download template', 'danger');
        } finally {
            setDownloadingTemplate(false);
        }
    };

    const handleBulkFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) {
            setBulkFile(null);
            return;
        }

        // Basic file validation
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            showAlert('File size should not exceed 10MB', 'danger');
            e.target.value = '';
            return;
        }

        const allowedTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel'
        ];
        if (!allowedTypes.includes(file.type)) {
            showAlert('Please select a valid Excel file (.xlsx or .xls)', 'danger');
            e.target.value = '';
            return;
        }

        setBulkFile(file);
    };

    const handleBulkLoanUpload = async () => {
        if (!bulkFile) {
            showAlert('Please select a file to upload', 'warning');
            return;
        }

        try {
            setBulkLoading(true);
            const formData = new FormData();
            formData.append('file', bulkFile);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/upload-bulk-loans/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                setBulkResults({
                    success: true,
                    message: result.message || 'Bulk upload completed successfully',
                    summary: result.summary || {},
                    created_loans: result.created_loans || [],
                    failed_rows: result.failed_rows || []
                });

                // Refresh the loans list
                await fetchLoans();
                await fetchSummary();

                showAlert(result.message || 'Bulk upload completed successfully', 'success');
            } else {
                setBulkResults({
                    success: false,
                    error: result.error || 'Upload failed'
                });
                showAlert(result.error || 'Upload failed', 'danger');
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            setBulkResults({
                success: false,
                error: 'Failed to upload file. Please try again.'
            });
            showAlert('Failed to upload file. Please try again.', 'danger');
        } finally {
            setBulkLoading(false);
        }
    };

    const handleBulkUploadModalClose = () => {
        setShowBulkUploadModal(false);
        setBulkFile(null);
        setBulkResults(null);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        // Handle decimal formatting for loan_amount and installment_amount
        if ((name === 'loan_amount' || name === 'installment_amount') && type === 'number') {
            const inputValue = e.target.value;
            if (inputValue.includes('.')) {
                const parts = inputValue.split('.');
                if (parts.length > 2) {
                    e.target.value = inputValue.slice(0, -1);
                    return;
                }
                if (parts[1] && parts[1].length > 2) {
                    e.target.value = parts[0] + '.' + parts[1].slice(0, 2);
                }
            }
        }

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : e.target.value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // Handle loan type change - add after handleInputChange
    const handleLoanTypeChange = (loanTypeId) => {
        const loanType = loanTypes.find(type => type.id.toString() === loanTypeId);

        setFormData(prev => ({
            ...prev,
            loan_type: loanTypeId,
            interest_rate: loanType ? String(loanType.interest_rate) : '',
            loan_amount: '', // Clear amount when loan type changes
            installment_amount: '' // Clear installment when loan type changes
        }));

        // Clear errors when loan type changes
        if (formErrors.loan_amount || formErrors.loan_type || formErrors.installment_amount) {
            setFormErrors(prev => ({
                ...prev,
                loan_amount: '',
                loan_type: '',
                installment_amount: ''
            }));
        }
    };

    const handleApprovalInputChange = (e) => {
        const { name, value } = e.target;
        setApprovalData(prev => ({
            ...prev,
            [name]: value
        }));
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
            await approveLoan(selectedLoan.id, approvalData);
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
        if (!rejectData.rejection_reason.trim()) {
            showAlert('Rejection reason is required', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await rejectLoan(selectedLoan.id, rejectData.rejection_reason);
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
                loan.employee?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                loan.loan_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesEmployee = employeeFilter === '' || loan.employee.toString() === employeeFilter;

            // Fix company filtering - check employee's company
            let matchesCompany = true;
            if (companyFilter) {
                const employee = employees.find(emp => emp.employee_id === loan.employee);
                matchesCompany = employee ? employee.employee_company?.toString() === companyFilter : false;
            }

            return matchesSearch && matchesEmployee && matchesCompany;
        });
    }, [loans, searchTerm, employeeFilter, companyFilter, employees]);

    const getFilteredEmployeesForPage = (searchTerm) => {
        let filteredEmps = employees;

        // Filter by company in main page - use employee_company field
        if (companyFilter) {
            filteredEmps = employees.filter(emp => emp.employee_company?.toString() === companyFilter);
        }

        if (!searchTerm.trim()) return filteredEmps;
        const searchLower = searchTerm.toLowerCase();
        return filteredEmps.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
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
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{summary.pending_loans}</h4>
                                    <p className="text-muted mb-0 fs-12">Pending</p>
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
                                        {(uiPermissions.canExportPDF || uiPermissions.canExportExcel) && (
                                            <>
                                                <Button
                                                    variant="info"
                                                    onClick={() => setShowPeriodicExportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                    Export Periodic Breakdown
                                                </Button>
                                                <Button
                                                    variant="success"
                                                    onClick={() => setShowExportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                                                    Export
                                                </Button>
                                            </>
                                        )}
                                        {uiPermissions.canBulkUpload && (
                                            <Button variant="info" onClick={() => setShowBulkUploadModal(true)}>
                                                <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                Bulk Upload
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Loan
                                            </Button>
                                        )}
                                        <Button variant="outline-info" onClick={handleSummaryClick}>
                                            <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                            Summary
                                        </Button>
                                    </div>
                                    <Modal show={showPeriodicExportModal} onHide={handlePeriodicExportModalClose} centered size="lg">
                                        <Modal.Header closeButton>
                                            <Modal.Title>
                                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                Export Loan Periodic Breakdown
                                            </Modal.Title>
                                        </Modal.Header>
                                        <Modal.Body>
                                            {periodicExportError && (
                                                <Alert variant="danger" dismissible onClose={() => setPeriodicExportError('')}>
                                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                    {periodicExportError}
                                                </Alert>
                                            )}

                                            <Alert variant="info" className="mb-3">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                This report shows past repayments and upcoming payment schedules for each employee loan.
                                            </Alert>

                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                        <Form.Select
                                                            value={periodicExportFilters.company}
                                                            onChange={(e) => setPeriodicExportFilters({
                                                                ...periodicExportFilters,
                                                                company: e.target.value,
                                                                pay_period_id: ''
                                                            })}
                                                            required
                                                            isInvalid={!periodicExportFilters.company && periodicExportError}
                                                        >
                                                            <option value="">Select Company</option>
                                                            {companies.map(company => (
                                                                <option key={company.id} value={company.id}>
                                                                    {company.name}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Employee</Form.Label>
                                                        <SearchableEmployeeDropdown
                                                            employees={employees}
                                                            value={periodicExportFilters.employee_id}
                                                            onChange={(e) => setPeriodicExportFilters({ ...periodicExportFilters, employee_id: e.target.value })}
                                                            placeholder="All Employees"
                                                            name="employee_id"
                                                        />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Status</Form.Label>
                                                        <Form.Select
                                                            value={periodicExportFilters.status}
                                                            onChange={(e) => setPeriodicExportFilters({ ...periodicExportFilters, status: e.target.value })}
                                                        >
                                                            <option value="">All Status</option>
                                                            <option value="PENDING">Pending</option>
                                                            <option value="APPROVED">Approved</option>
                                                            <option value="ACTIVE">Active</option>
                                                            <option value="COMPLETED">Completed</option>
                                                            <option value="REJECTED">Rejected</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Pay Period</Form.Label>
                                                        <Form.Select
                                                            value={periodicExportFilters.pay_period_id}
                                                            onChange={(e) => setPeriodicExportFilters({ ...periodicExportFilters, pay_period_id: e.target.value })}
                                                            disabled={!periodicExportFilters.company}
                                                        >
                                                            <option value="">All Periods</option>
                                                            {payPeriods.map(period => (
                                                                <option key={period.id} value={period.id}>
                                                                    {period.period_name}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                        <Form.Text className="text-muted">
                                                            Show repayments up to selected period
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </Modal.Body>
                                        <Modal.Footer>
                                            <Button variant="secondary" onClick={handlePeriodicExportModalClose} disabled={periodicExportLoading}>
                                                Cancel
                                            </Button>
                                            {uiPermissions.canExportPDF && (
                                                <Button
                                                    variant="danger"
                                                    onClick={handlePeriodicExportPDF}
                                                    disabled={periodicExportLoading || !periodicExportFilters.company}
                                                >
                                                    {periodicExportLoading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Exporting...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                                            Export PDF
                                                        </>
                                                    )}
                                                </Button>
                                            )}
                                            {uiPermissions.canExportExcel && (
                                                <Button
                                                    variant="success"
                                                    onClick={handlePeriodicExportExcel}
                                                    disabled={periodicExportLoading || !periodicExportFilters.company}
                                                >
                                                    {periodicExportLoading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Exporting...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:file-check-broken" className="me-1" />
                                                            Export Excel
                                                        </>
                                                    )}
                                                </Button>
                                            )}
                                        </Modal.Footer>
                                    </Modal>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">

                                    <Col md={4}>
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
                                    <Col md={4}>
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                value={statusFilter}
                                                onChange={(e) => {
                                                    setStatusFilter(e.target.value);
                                                }}
                                            >
                                                <option value="PENDING">Pending</option>
                                                <option value="null">All Status</option>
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
                                                Clear Search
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
                                            {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id.toString() === employeeFilter)?.employee_full_name}</span>}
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
                                            {filteredLoans.length === 0 && "Try adjusting your search or filter criteria"}
                                        </p>
                                        {filteredLoans.length === 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Search
                                            </Button>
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
                                                    <th style={{ width: '280px' }}>Actions</th>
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
                                                                    Loan Date: {formatDate(loan.loan_date)}
                                                                </small>
                                                                <br />
                                                                <small className="text-muted">
                                                                    Repayment Start: {formatDate(loan.repayment_start_date)}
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
                                                                    variant="soft-primary"

                                                                    onClick={() => handleViewClick(loan)}
                                                                    className="d-flex align-items-center"
                                                                    title="View loan details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>

                                                                {loan.status === 'PENDING' && (
                                                                    <Button
                                                                        variant="soft-info"

                                                                        onClick={() => handleEligibilityClick(loan)}
                                                                        className="d-flex align-items-center"
                                                                        title="Check eligibility"
                                                                        disabled={eligibilityLoading}
                                                                    >
                                                                        {eligibilityLoading ? (
                                                                            <Spinner animation="border" size='sm' />
                                                                        ) : (
                                                                            <IconifyIcon icon="solar:shield-check-broken" />
                                                                        )}
                                                                    </Button>
                                                                )}

                                                                {loan.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-secondary"
                                                                        onClick={() => handleEditClick(loan)}
                                                                        className="d-flex align-items-center"
                                                                        title="Edit Loan"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </Button>
                                                                )}

                                                                {loan.status === 'PENDING' && uiPermissions.canProcess && (
                                                                    <>
                                                                        <Button
                                                                            variant="soft-success"
                                                                            onClick={() => handleApproveClick(loan)}
                                                                            className="d-flex align-items-center"
                                                                            title="Approve Loan"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="soft-warning"
                                                                            onClick={() => handleRejectClick(loan)}
                                                                            className="d-flex align-items-center"
                                                                            title="Reject Loan"
                                                                        >
                                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                                        </Button>
                                                                    </>
                                                                )}

                                                                {loan.status === 'APPROVED' && uiPermissions.canApprove && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleActivateClick(loan)}
                                                                        className="d-flex align-items-center"
                                                                        title="Activate Loan"
                                                                    >
                                                                        <IconifyIcon icon="solar:play-circle-broken" />
                                                                    </Button>
                                                                )}

                                                                {loan.status === 'PENDING' && uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(loan)}
                                                                        className="d-flex align-items-center"
                                                                        title="Delete Loan"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                    </Button>
                                                                )}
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

                {/* Approve Loan Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Eligibility Status */}
                        {eligibilityData && (
                            <Alert variant={eligibilityData.eligible ? 'success' : 'danger'} className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon
                                        icon={eligibilityData.eligible ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className="me-2 fs-18"
                                    />
                                    <div>
                                        <strong>Eligibility Status: {eligibilityData.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}</strong>
                                        {!eligibilityData.eligible && eligibilityData.checks && (
                                            <div className="mt-1">
                                                <small>
                                                    Failed checks: {eligibilityData.checks.filter(c => !c.passed).map(c => c.check).join(', ')}
                                                </small>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Alert>
                        )}

                        {selectedLoan && (
                            <div className="mb-3">
                                <div className="bg-light p-3 rounded">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Loan Type: <strong>{selectedLoan.loan_type_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Requested Installments: <strong>{selectedLoan.total_installments}</strong></div>
                                    <div>Default Interest Rate: <strong>{selectedLoan.interest_rate}%</strong></div>
                                </div>
                            </div>
                        )}
                        <Form>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Repayment Start Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="repayment_start_date"
                                            value={approvalData.repayment_start_date}
                                            onChange={handleApprovalInputChange}
                                        />
                                        <Form.Text className="text-muted">
                                            When should the repayment schedule begin?
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Custom Interest Rate (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="custom_interest_rate"
                                            value={approvalData.custom_interest_rate}
                                            onChange={handleApprovalInputChange}
                                            placeholder="Leave blank to use default"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                        />
                                        <Form.Text className="text-muted">
                                            Override the default interest rate if needed
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Custom Installments</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="custom_installments"
                                            value={approvalData.custom_installments}
                                            onChange={handleApprovalInputChange}
                                            placeholder="Leave blank to use requested"
                                            min="1"
                                        />
                                        <Form.Text className="text-muted">
                                            Override the number of installments if needed
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    {/* Show calculated installment amount */}
                                    {selectedLoan && (
                                        <Form.Group>
                                            <Form.Label>Estimated Monthly Installment</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={`৳${formatCurrency(
                                                    (selectedLoan.loan_amount *
                                                        (1 + (approvalData.custom_interest_rate || selectedLoan.interest_rate) / 100)) /
                                                    (approvalData.custom_installments || selectedLoan.total_installments)
                                                )}`}
                                                disabled
                                                className="bg-light"
                                            />
                                            <Form.Text className="text-muted">
                                                This will be the final installment amount
                                            </Form.Text>
                                        </Form.Group>
                                    )}
                                </Col>
                            </Row>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Approval Notes</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="remarks"
                                            value={approvalData.remarks}
                                            onChange={handleApprovalInputChange}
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
                            disabled={submitLoading || !approvalData.repayment_start_date}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" className="me-1" />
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
                        {/* Eligibility Status */}
                        {eligibilityData && (
                            <Alert variant={eligibilityData.eligible ? 'success' : 'danger'} className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon
                                        icon={eligibilityData.eligible ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className="me-2 fs-18"
                                    />
                                    <div>
                                        <strong>Eligibility Status: {eligibilityData.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}</strong>
                                        {!eligibilityData.eligible && eligibilityData.checks && (
                                            <div className="mt-1">
                                                <small>
                                                    Failed checks: {eligibilityData.checks.filter(c => !c.passed).map(c => c.check).join(', ')}
                                                </small>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Alert>
                        )}

                        {selectedLoan && (
                            <div className="mb-3">
                                <div className="bg-light p-3 rounded">
                                    <h6>Loan Details</h6>
                                    <div>Employee: <strong>{selectedLoan.employee_name}</strong></div>
                                    <div>Amount: <strong>৳{formatCurrency(selectedLoan.loan_amount)}</strong></div>
                                    <div>Installments: <strong>{selectedLoan.total_installments} × ৳{formatCurrency(selectedLoan.installment_amount)}</strong></div>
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
                                            name="rejection_reason"
                                            value={rejectData.rejection_reason}
                                            onChange={(e) => setRejectData({ rejection_reason: e.target.value })}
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
                            disabled={submitLoading || !rejectData.rejection_reason.trim()}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" className="me-1" />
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
                                                <strong>Pending Loans:</strong> {summary.pending_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Approved Loans:</strong> {summary.approved_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Active Loans:</strong> {summary.active_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Completed Loans:</strong> {summary.completed_loans}
                                            </div>
                                            <div className="mb-2">
                                                <strong>Rejected Loans:</strong> {summary.rejected_loans}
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

                {/* Eligibility Check Modal */}
                <Modal show={showEligibilityModal} onHide={() => setShowEligibilityModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                            Loan Eligibility Check
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {eligibilityData && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon
                                        icon={eligibilityData.eligible ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className={`fs-48 mb-2 ${eligibilityData.eligible ? 'text-success' : 'text-danger'}`}
                                    />
                                    <h5 className={eligibilityData.eligible ? 'text-success' : 'text-danger'}>
                                        {eligibilityData.eligible ? 'Eligible' : 'Not Eligible'}
                                    </h5>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <Card className="border">
                                            <CardHeader>
                                                <h6 className="mb-0">Employee Details</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Employee ID:</strong> {eligibilityData.details.employee_id}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Employment Duration:</strong> {eligibilityData.details.employment_days} days
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Active Loans:</strong> {eligibilityData.details.active_loans_count}
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="border">
                                            <CardHeader>
                                                <h6 className="mb-0">Loan Request</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Loan Type:</strong> {eligibilityData.details.loan_type}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Requested Amount:</strong> ৳{formatCurrency(eligibilityData.details.requested_amount)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Max Allowed:</strong> ৳{formatCurrency(eligibilityData.details.max_loan_amount || 0)}
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {eligibilityData.checks && eligibilityData.checks.length > 0 && (
                                    <Card className="border mt-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Eligibility Checks</h6>
                                        </CardHeader>
                                        <CardBody>
                                            {eligibilityData.checks.map((check, idx) => (
                                                <div key={idx} className="mb-2 d-flex align-items-center">
                                                    <IconifyIcon
                                                        icon={check.passed ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                                        className={`me-2 ${check.passed ? 'text-success' : 'text-danger'}`}
                                                    />
                                                    <div>
                                                        <strong>{check.check}:</strong> {check.message}
                                                    </div>
                                                </div>
                                            ))}
                                        </CardBody>
                                    </Card>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEligibilityModal(false)}>
                            Close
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
                                                <strong>Start Date:</strong> {formatDate(selectedLoan.repayment_start_date)}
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
                                {selectedLoan.remarks && (
                                    <Col md={12}>
                                        <Card className="border mt-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Remarks</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                    {selectedLoan.remarks}
                                                </p>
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

                {/* Add Loan Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create New Loan
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleInputChange}
                                            placeholder="Select Employee"
                                            name="employee"
                                            isInvalid={!!formErrors.employee}
                                            disabled={!formData.company}
                                        />
                                        {formErrors.employee && (
                                            <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                                {formErrors.employee}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="loan_type"
                                            value={formData.loan_type}
                                            onChange={(e) => handleLoanTypeChange(e.target.value)}
                                            isInvalid={!!formErrors.loan_type}
                                            disabled={!formData.employee}
                                        >
                                            <option value="">Select Loan Type</option>
                                            {loanTypes.map(type => {
                                                const maxAmount = employeeSpecificLoanAmounts[type.id] || type.max_loan_amount;
                                                return (
                                                    <option key={type.id} value={type.id}>
                                                        {type.loan_name} (Max: ৳{formatCurrency(maxAmount)})
                                                    </option>
                                                );
                                            })}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.loan_type}
                                        </Form.Control.Feedback>
                                        {!formData.employee && (
                                            <Form.Text className="text-muted">
                                                Please select an employee first
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Interest Rate (%)</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.loan_type && formData.interest_rate !== '' ? `${formData.interest_rate}%` : 'Select loan type first'}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">
                                            Interest rate is automatically set based on loan type
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                name="loan_amount"
                                                value={formData.loan_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                isInvalid={!!formErrors.loan_amount}
                                                step="0.01"
                                                min="0"
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.loan_amount}
                                            </Form.Control.Feedback>
                                        </InputGroup>
                                        {formData.loan_type && (
                                            <Form.Text className="text-muted">
                                                Maximum eligible: ৳{formatCurrency(employeeSpecificLoanAmounts[formData.loan_type] || loanTypes.find(t => t.id.toString() === formData.loan_type)?.max_loan_amount || 0)}
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_installments"
                                            value={formData.total_installments}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            isInvalid={!!formErrors.total_installments}
                                            min="1"
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.total_installments}
                                        </Form.Control.Feedback>
                                        {formData.loan_type && loanTypes.find(t => t.id.toString() === formData.loan_type) && (
                                            <Form.Text className="text-muted">
                                                Maximum period: {loanTypes.find(t => t.id.toString() === formData.loan_type).max_repayment_period_months} months
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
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
                                    <Form.Group>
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

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    {/* Show calculated installment amount */}
                                    {formData.loan_amount && formData.total_installments && formData.interest_rate && (
                                        <Form.Group>
                                            <Form.Label>Estimated Monthly Installment</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>৳</InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    value={formatCurrency(
                                                        (parseFloat(formData.loan_amount) * (1 + parseFloat(formData.interest_rate) / 100)) /
                                                        parseInt(formData.total_installments)
                                                    )}
                                                    disabled
                                                    className="bg-light"
                                                />
                                            </InputGroup>
                                            <Form.Text className="text-muted">
                                                Auto-calculated based on amount, interest rate, and installments
                                            </Form.Text>
                                        </Form.Group>
                                    )}
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleInputChange}
                                            placeholder="Add any remarks..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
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
                            <IconifyIcon icon="solar:pen-broken" className="me-2" />
                            Edit Loan Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.company}
                                        >
                                            <option value="">Select Company</option>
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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleInputChange}
                                            placeholder="Select Employee"
                                            name="employee"
                                            isInvalid={!!formErrors.employee}
                                            disabled={!formData.company}
                                        />
                                        {formErrors.employee && (
                                            <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                                {formErrors.employee}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="loan_type"
                                            value={formData.loan_type}
                                            onChange={(e) => handleLoanTypeChange(e.target.value)}
                                            isInvalid={!!formErrors.loan_type}
                                            disabled={!formData.employee}
                                        >
                                            <option value="">Select Loan Type</option>
                                            {loanTypes.map(type => {
                                                const maxAmount = employeeSpecificLoanAmounts[type.id] || type.max_loan_amount;
                                                return (
                                                    <option key={type.id} value={type.id}>
                                                        {type.loan_name} (Max: ৳{formatCurrency(maxAmount)})
                                                    </option>
                                                );
                                            })}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.loan_type}
                                        </Form.Control.Feedback>
                                        {!formData.employee && (
                                            <Form.Text className="text-muted">
                                                Please select an employee first
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Interest Rate (%)</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.loan_type && formData.interest_rate !== '' ? `${formData.interest_rate}%` : 'Select loan type first'}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">
                                            Interest rate is automatically set based on loan type
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                name="loan_amount"
                                                value={formData.loan_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                isInvalid={!!formErrors.loan_amount}
                                                step="0.01"
                                                min="0"
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.loan_amount}
                                            </Form.Control.Feedback>
                                        </InputGroup>
                                        {formData.loan_type && (
                                            <Form.Text className="text-muted">
                                                Maximum eligible: ৳{formatCurrency(employeeSpecificLoanAmounts[formData.loan_type] || loanTypes.find(t => t.id.toString() === formData.loan_type)?.max_loan_amount || 0)}
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_installments"
                                            value={formData.total_installments}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            isInvalid={!!formErrors.total_installments}
                                            min="1"
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.total_installments}
                                        </Form.Control.Feedback>
                                        {formData.loan_type && loanTypes.find(t => t.id.toString() === formData.loan_type) && (
                                            <Form.Text className="text-muted">
                                                Maximum period: {loanTypes.find(t => t.id.toString() === formData.loan_type).max_repayment_period_months} months
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row className="g-3 mt-2">
                                <Col md={6}>
                                    <Form.Group>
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
                                    <Form.Group>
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

                            <Row className="g-3 mt-2">
                                {formData.loan_amount && formData.total_installments && formData.interest_rate && (
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>Estimated Monthly Installment</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>৳</InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    value={formatCurrency(
                                                        (parseFloat(formData.loan_amount) * (1 + parseFloat(formData.interest_rate) / 100)) /
                                                        parseInt(formData.total_installments)
                                                    )}
                                                    disabled
                                                    className="bg-light"
                                                />
                                            </InputGroup>
                                            <Form.Text className="text-muted">
                                                Auto-calculated based on amount, interest rate, and installments
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                )}
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleInputChange}
                                            placeholder="Add any remarks..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                    Update Loan
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Loan Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLoan && (
                            <div>
                                <Alert variant="warning" className="mb-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 fs-18" />
                                        <div>
                                            <strong>Warning!</strong> This action cannot be undone.
                                        </div>
                                    </div>
                                </Alert>
                                <p>Are you sure you want to delete this loan request?</p>
                                <div className="bg-light p-3 rounded">
                                    <div><strong>Employee:</strong> {selectedLoan.employee_name}</div>
                                    <div><strong>Loan Type:</strong> {selectedLoan.loan_type_name}</div>
                                    <div><strong>Amount:</strong> ৳{formatCurrency(selectedLoan.loan_amount)}</div>
                                    <div><strong>Status:</strong> {getStatusBadge(selectedLoan.status)}</div>
                                </div>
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
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                    Delete Loan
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
                                <Alert variant="info" className="mb-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-18" />
                                        <div>
                                            Activating this loan will begin the repayment schedule and start deductions from the employee&apos;s salary.
                                        </div>
                                    </div>
                                </Alert>
                                <p>Are you sure you want to activate this loan?</p>
                                <div className="bg-light p-3 rounded">
                                    <div><strong>Employee:</strong> {selectedLoan.employee_name}</div>
                                    <div><strong>Loan Type:</strong> {selectedLoan.loan_type_name}</div>
                                    <div><strong>Amount:</strong> ৳{formatCurrency(selectedLoan.loan_amount)}</div>
                                    <div><strong>Installment:</strong> ৳{formatCurrency(selectedLoan.installment_amount)}</div>
                                    <div><strong>Total Installments:</strong> {selectedLoan.total_installments}</div>
                                    <div><strong>Repayment Start:</strong> {formatDate(selectedLoan.repayment_start_date)}</div>
                                </div>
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

                {/* Bulk Upload Modal */}
                <Modal
                    show={showBulkUploadModal}
                    onHide={handleBulkUploadModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:upload-broken" className="me-2" />
                            Bulk Upload Employee Loans
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk upload employee loans:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Download the Excel template</li>
                                        <li>Fill in loan information for employees (FIXED loan types only)</li>
                                        <li>Upload the completed file</li>
                                        <li>All loans will be automatically approved upon upload</li>
                                    </ol>
                                </Alert>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the Excel template with available FIXED loan types and sample data
                                                    </small>
                                                </div>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleDownloadLoanTemplate}
                                                    disabled={downloadingTemplate}
                                                >
                                                    {downloadingTemplate ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept=".xlsx,.xls"
                                                onChange={handleBulkFileChange}
                                                disabled={bulkLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                Supported formats: .xlsx, .xls (Max size: 10MB)
                                            </Form.Text>

                                            {/* File Selection Status */}
                                            {bulkFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkFile.name} ({(bulkFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-broken" className="me-2" />
                                    <strong>Important:</strong> All uploaded loans will be automatically APPROVED. Only FIXED loan types are supported for bulk upload.
                                </Alert>
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {!bulkResults.success ? (
                                    <Alert variant="danger">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                            Upload Failed
                                        </h6>
                                        <p className="mb-0">{bulkResults.error}</p>
                                    </Alert>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <p className="mb-0">{bulkResults.message}</p>
                                        </Alert>

                                        {/* Summary */}
                                        {bulkResults.summary && (
                                            <div className="bg-light p-3 rounded mb-3">
                                                <h6 className="mb-3">Upload Summary</h6>
                                                <Row>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <div className="fw-medium text-primary fs-4">
                                                                {bulkResults.summary.total_processed || 0}
                                                            </div>
                                                            <small className="text-muted">Total Processed</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <div className="fw-medium text-success fs-4">
                                                                {bulkResults.summary.successful || 0}
                                                            </div>
                                                            <small className="text-muted">Successful</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <div className="fw-medium text-danger fs-4">
                                                                {bulkResults.summary.failed || 0}
                                                            </div>
                                                            <small className="text-muted">Failed</small>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </div>
                                        )}

                                        {/* Created Loans */}
                                        {bulkResults.created_loans && bulkResults.created_loans.length > 0 && (
                                            <div className="mb-3">
                                                <h6 className="text-success mb-2">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                    Successfully Created Loans ({bulkResults.created_loans.length})
                                                </h6>
                                                <div
                                                    className="border rounded p-3 bg-light"
                                                    style={{ maxHeight: '200px', overflowY: 'auto' }}
                                                >
                                                    {bulkResults.created_loans.map((loan, index) => (
                                                        <div key={index} className="mb-2 pb-2 border-bottom">
                                                            <div className="d-flex justify-content-between align-items-start">
                                                                <div>
                                                                    <strong>Row {loan.row}</strong>
                                                                    <div className="small text-muted">
                                                                        Employee: {loan.employee_id} |
                                                                        Loan Type: {loan.loan_type} |
                                                                        Amount: ৳{formatCurrency(loan.loan_amount)}
                                                                    </div>
                                                                </div>
                                                                <Badge bg="success">Created</Badge>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Failed Rows */}
                                        {bulkResults.failed_rows && bulkResults.failed_rows.length > 0 && (
                                            <div className="mb-3">
                                                <h6 className="text-danger mb-2">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Failed Rows ({bulkResults.failed_rows.length})
                                                </h6>
                                                <div
                                                    className="border rounded p-3 bg-light"
                                                    style={{ maxHeight: '250px', overflowY: 'auto' }}
                                                >
                                                    {bulkResults.failed_rows.map((failure, index) => (
                                                        <div key={index} className="mb-3 pb-2 border-bottom">
                                                            <div className="d-flex justify-content-between align-items-start mb-1">
                                                                <strong className="text-danger">Row {failure.row}</strong>
                                                                {failure.employee_id && (
                                                                    <small className="text-muted">ID: {failure.employee_id}</small>
                                                                )}
                                                            </div>
                                                            <div className="small text-danger">
                                                                {failure.error}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="mt-3 p-3 bg-warning bg-opacity-10 rounded">
                                                    <h6 className="text-warning mb-2">
                                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                        How to fix these errors:
                                                    </h6>
                                                    <ul className="small mb-0">
                                                        <li>Download a fresh template to ensure correct format</li>
                                                        <li>Verify all employee IDs exist in your company</li>
                                                        <li>Ensure loan type codes are correct (FIXED types only)</li>
                                                        <li>Check that loan amounts don&apos;t exceed maximum limits</li>
                                                        <li>Verify dates are in YYYY-MM-DD format</li>
                                                        <li>Ensure installments don&apos;t exceed maximum period</li>
                                                        <li>Check for duplicate active loans</li>
                                                    </ul>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => {
                                            setBulkResults(null);
                                            setBulkFile(null);
                                        }}
                                        className="me-2"
                                    >
                                        Upload Another File
                                    </Button>
                                    <Button variant="primary" onClick={handleBulkUploadModalClose}>
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkResults && (
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleBulkUploadModalClose}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleBulkLoanUpload}
                                disabled={!bulkFile || bulkLoading}
                            >
                                {bulkLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Loans
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal>

                <Modal show={showExportModal} onHide={handleExportModalClose} centered size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2" />
                            Export Employee Loans
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {exportError && (
                            <Alert variant="danger" dismissible onClose={() => setExportError('')}>
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {exportError}
                            </Alert>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={exportFilters.company}
                                        onChange={(e) => setExportFilters({
                                            ...exportFilters,
                                            company: e.target.value,
                                            loan_type_id: '' // Reset loan type when company changes
                                        })}
                                        required
                                        isInvalid={!exportFilters.company && exportError}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={exportFilters.status}
                                        onChange={(e) => setExportFilters({ ...exportFilters, status: e.target.value })}
                                    >
                                        <option value="">All Status</option>
                                        <option value="PENDING">Pending</option>
                                        <option value="APPROVED">Approved</option>
                                        <option value="REJECTED">Rejected</option>
                                        <option value="ACTIVE">Active</option>
                                        <option value="COMPLETED">Completed</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={exportFilters.start_date}
                                        onChange={(e) => setExportFilters({ ...exportFilters, start_date: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={exportFilters.end_date}
                                        onChange={(e) => setExportFilters({ ...exportFilters, end_date: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <SearchableEmployeeDropdown
                                        employees={employees}
                                        value={exportFilters.employee_id}
                                        onChange={(e) => setExportFilters({ ...exportFilters, employee_id: e.target.value })}
                                        placeholder="All Employees"
                                        name="employee_id"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Loan Type</Form.Label>
                                    <Form.Select
                                        value={exportFilters.loan_type_id}
                                        onChange={(e) => setExportFilters({ ...exportFilters, loan_type_id: e.target.value })}
                                        disabled={!exportFilters.company}
                                    >
                                        <option value="">All Loan Types</option>
                                        {exportLoanTypes.map(type => (
                                            <option key={type.id} value={type.id}>
                                                {type.loan_name} (Max Loan: ৳{type.max_loan_amount})
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        id="detailed-breakdown"
                                        label="Detailed Breakdown"
                                        checked={exportFilters.detailed_breakdown}
                                        onChange={(e) =>
                                            setExportFilters({
                                                ...exportFilters,
                                                detailed_breakdown: e.target.checked,
                                            })
                                        }
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleExportModalClose} disabled={exportLoading}>
                            Cancel
                        </Button>
                        {uiPermissions.canExportPDF && (
                            <Button
                                variant="danger"
                                onClick={handleExportPDF}
                                disabled={exportLoading || !exportFilters.company}
                            >
                                {exportLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                        Export PDF
                                    </>
                                )}
                            </Button>
                        )}
                        {uiPermissions.canExportExcel && (
                            <Button
                                variant="success"
                                onClick={handleExportExcel}
                                disabled={exportLoading || !exportFilters.company}
                            >
                                {exportLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:file-check-broken" className="me-1" />
                                        Export Excel
                                    </>
                                )}
                            </Button>
                        )}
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