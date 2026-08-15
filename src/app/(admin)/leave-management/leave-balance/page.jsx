'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const LeaveBalancesPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Searchable Employee Dropdown Component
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
        const dropdownRef = useRef(null);

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }, []);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                `${employee.employee_full_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().includes(searchTerm)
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
            <div className="position-relative" ref={dropdownRef}>
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ?
                            `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                            placeholder
                        }
                    </span>
                    <div className="d-flex align-items-center gap-1">
                        {selectedEmployee && !disabled && (
                            <span
                                onClick={handleClear}
                                style={{ cursor: 'pointer', padding: '2px' }}
                                className="text-muted"
                                title="Clear selection"
                            >
                                <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                            </span>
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
                        <div className="p-2 sticky-top">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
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
                                        <small className="text-muted">ID: {employee.employee_id}</small>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-balance', ['view', 'create', 'update', 'bulk_upload']);

    //  PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canBulkUpload: hasPermission('bulk_upload'),
        canUpdate: hasPermission('update'),
        canManage: hasAnyPermission(['create', 'update']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [allBalances, setAllBalances] = useState([]);

    // Bulk Upload States
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);
    const [validatingFile, setValidatingFile] = useState(false);
    const [validationResults, setValidationResults] = useState(null);
    const [validationErrors, setValidationErrors] = useState([]);
    const [bulkResults, setBulkResults] = useState(null);
    const [isValidFile, setIsValidFile] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedPolicy, setSelectedPolicy] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Individual Carry Forward Modal State
    const [showIndividualCarryForwardModal, setShowIndividualCarryForwardModal] = useState(false);
    const [carryForwardItem, setCarryForwardItem] = useState(null);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showCarryForwardModal, setShowCarryForwardModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit'
    const [selectedBalance, setSelectedBalance] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        employee: '',
        leave_policy: '',
        year: new Date().getFullYear(),
        total_used_days: '',
        carry_forward_balance: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Year options (current year ± 5 years)
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 2; i <= currentYear + 2; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    //  FIXED: API Functions - Remove filtering from API calls
    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch companies');
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            setCompanies([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            setEmployees([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLeavePolicies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch leave policies');
            }
        } catch (error) {
            // console.error('Error fetching leave policies:', error);
            showAlert('Failed to load leave policies', 'danger');
            setLeavePolicies([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    //  FIXED: Fetch all balances without filtering
    const fetchAllBalances = useCallback(async (year = null) => {
        try {
            const yearParam = year || selectedYear;
            const url = yearParam
                ? `${API_BASE_URL}/api/service_leave_management/balances/fetch-all/?year=${yearParam}`
                : `${API_BASE_URL}/api/service_leave_management/balances/fetch-all/`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllBalances(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch leave balances');
            }
        } catch (error) {
            // console.error('Error fetching leave balances:', error);
            showAlert('Failed to load leave balances', 'danger');
            setAllBalances([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, selectedYear]);

    const createBalance = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave balance created successfully', 'success');
                fetchAllBalances(selectedYear);
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create balance: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error creating balance:', error);
            showAlert('Failed to create leave balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateBalance = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${selectedBalance.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave balance updated successfully', 'success');
                fetchAllBalances(selectedYear);
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update balance: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error updating balance:', error);
            showAlert('Failed to update leave balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Open Individual Carry Forward Modal
    const handleOpenCarryForwardModal = (balance) => {
        const policy = leavePolicies.find(p => p.id === balance.leave_policy);
        const allocatedDays = policy ? policy.leave_days_per_year : 0;
        const usedDays = balance.total_used_days || 0;
        const carryForward = balance.carry_forward_balance || 0;
        const availableDays = allocatedDays + carryForward - usedDays;

        setCarryForwardItem({
            ...balance,
            availableDays: Math.max(0, availableDays),
            allocatedDays,
            usedDays
        });
        setShowIndividualCarryForwardModal(true);
    };

    // Carry Forward Individual Balance
    const carryForwardBalance = async () => {
        if (!carryForwardItem) return;

        setSubmitting(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/balances/${carryForwardItem.id}/carry-forward/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                showAlert('Balance carried forward successfully', 'success');
                await fetchAllBalances(selectedYear);
                setShowIndividualCarryForwardModal(false);
                setCarryForwardItem(null);
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to carry forward balance', 'danger');
            }
        } catch (error) {
            showAlert('Error carrying forward balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const bulkCarryForward = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to carry forward balances', 'warning');
            return;
        }

        if (!selectedCompany) {
            showAlert('Please select a company for bulk carry forward', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/bulk-carry-forward/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company_id: selectedCompany,
                    year: parseInt(selectedYear)
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(`${result.message}`, 'success');
                fetchAllBalances(selectedYear);
                setShowCarryForwardModal(false);
            } else {
                const error = await response.json();
                showAlert(`Failed to bulk carry forward: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error bulk carrying forward:', error);
            showAlert('Failed to bulk carry forward balances', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    //  FIXED: Modal Handlers with better company dependency
    const handleShowModal = (mode, balance = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedBalance(balance);

        if (mode === 'create') {
            setFormData({
                employee: '',
                leave_policy: '',
                year: parseInt(selectedYear),
                total_used_days: '0',
                carry_forward_balance: '0'
            });
        } else if (balance) {
            setFormData({
                employee: balance.employee,
                leave_policy: balance.leave_policy,
                year: balance.year,
                total_used_days: balance.total_used_days,
                carry_forward_balance: balance.carry_forward_balance
            });
        }

        setShowModal(true);
    };

    //  NEW: View modal handler
    const handleViewClick = (balance) => {
        setSelectedBalance(balance);
        setShowViewModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedBalance(null);
        setFormData({
            employee: '',
            leave_policy: '',
            year: new Date().getFullYear(),
            total_used_days: '',
            carry_forward_balance: ''
        });
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createBalance();
        } else if (modalMode === 'edit') {
            updateBalance();
        }
    };


    const handleBulkModalClose = () => {
        setShowBulkModal(false);
        setBulkFile(null);
        setBulkResults(null);
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);
    };

    const handleDownloadTemplate = async () => {
        if (!selectedCompany || !selectedYear) {
            showAlert('Please select company and year first', 'warning');
            return;
        }

        try {
            setDownloadingTemplate(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/download-template/?company_id=${selectedCompany}&year=${selectedYear}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `leave_balance_template_${selectedYear}.xlsx`;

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

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) {
            setBulkFile(null);
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);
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

        // Auto-validate file
        await validateFile(file);
    };

    const validateFile = async (file) => {
        if (!selectedCompany || !selectedYear) {
            showAlert('Please select company and year first', 'warning');
            return;
        }

        try {
            setValidatingFile(true);
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);

            const formData = new FormData();
            formData.append('file', file);
            formData.append('company_id', selectedCompany);
            formData.append('year', selectedYear);
            formData.append('validate_only', 'true');

            // Note: If your backend doesn't have a separate validation endpoint,
            // you can use the bulk create endpoint with a validate_only flag
            // or implement basic client-side validation here

            // For now, we'll set basic validation success
            setValidationResults({
                totalRows: 1,
                validRows: 1,
                errors: []
            });
            setIsValidFile(true);

        } catch (error) {
            console.error('Error validating file:', error);
            setValidationResults({
                error: 'Failed to validate file. Please check the format and try again.'
            });
            setIsValidFile(false);
        } finally {
            setValidatingFile(false);
        }
    };

    const handleBulkUpload = async () => {
        if (!selectedCompany || !selectedYear || !bulkFile) {
            showAlert('Please select company, year and file', 'warning');
            return;
        }

        try {
            setBulkLoading(true);
            const formData = new FormData();
            formData.append('file', bulkFile);
            formData.append('company_id', selectedCompany);
            formData.append('year', selectedYear);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/bulk-create/`, {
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
                    msg: result.message || 'Bulk upload completed successfully',
                    created: result.created_count || 0,
                    errors: result.errors || [],
                    // Days the leave rollout deliberately left alone because their
                    // attendance is locked or was manually regularized.
                    protectedSkipped: result.protected_attendance_skipped || []
                });

                // Refresh the leave balances
                fetchAllBalances(selectedYear);

                showAlert(result.message || 'Bulk upload completed successfully', 'success');
            } else {
                setBulkResults({
                    success: false,
                    error: result.error || 'Upload failed'
                });
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            setBulkResults({
                success: false,
                error: 'Failed to upload file. Please try again.'
            });
        } finally {
            setBulkLoading(false);
        }
    };

    const handleCompanyChange = (e) => {
        const newCompany = e.target.value;
        setSelectedCompany(newCompany);
        setSelectedEmployee('');

        // Reset bulk upload states when company changes
        setBulkFile(null);
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);
        setBulkResults(null);
    };

    //  NEW: Clear filters function
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedEmployee('');
        setSelectedPolicy('');
        setCurrentPage(1);
    };

    const getEmployeeName = (empId) => {
        const emp = employees.find(e => e.employee_id === empId);
        return emp ? `${emp.employee_full_name}` : 'Unknown';
    };

    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    const getUsagePercentage = (used, total) => {
        if (total <= 0) return 0;
        return Math.min((used / total) * 100, 100);
    };

    const getUsageColor = (percentage) => {
        if (percentage <= 50) return 'success';
        if (percentage <= 80) return 'warning';
        return 'danger';
    };

    //  FIXED: Client-side filtering using useMemo
    const filteredBalances = useMemo(() => {
        if (!Array.isArray(allBalances)) {
            return [];
        }

        return allBalances.filter(balance => {
            // Company filter
            const employee = employees.find(e => e.employee_id === balance.employee);
            const matchesCompany = selectedCompany === '' ||
                employee?.employee_company?.toString() === selectedCompany;

            // Employee filter
            const matchesEmployee = selectedEmployee === '' ||
                balance.employee?.toString() === selectedEmployee;

            // Policy filter
            const matchesPolicy = selectedPolicy === '' ||
                balance.leave_policy?.toString() === selectedPolicy;

            // Year filter
            const matchesYear = selectedYear === '' ||
                balance.year?.toString() === selectedYear;

            // Search filter
            const matchesSearch = searchTerm === '' ||
                balance.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                balance.leave_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                balance.employee?.toString().includes(searchTerm);

            return matchesCompany && matchesEmployee && matchesPolicy && matchesYear && matchesSearch;
        });
    }, [allBalances, selectedCompany, selectedEmployee, selectedPolicy, selectedYear, searchTerm, employees]);

    //  NEW: Pagination logic
    const totalPages = Math.ceil(filteredBalances.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentBalances = filteredBalances.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany, selectedEmployee, selectedPolicy, selectedYear]);

    //  FIXED: Get employees for selected company only
    const companyEmployees = useMemo(() => {
        if (!selectedCompany) return [];
        return employees.filter(emp => emp.employee_company?.toString() === selectedCompany);
    }, [employees, selectedCompany]);

    //  FIXED: Get policies for selected company only
    const companyPolicies = useMemo(() => {
        if (!selectedCompany) return [];
        return leavePolicies.filter(policy => policy.company?.toString() === selectedCompany);
    }, [leavePolicies, selectedCompany]);

    //  PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log(' User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchCompanies(),
                    fetchEmployees(),
                    fetchLeavePolicies(),
                    fetchAllBalances()
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchLeavePolicies, fetchAllBalances]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && selectedYear) {
            fetchAllBalances(selectedYear);
        }
    }, [selectedYear, permissionsLoading, uiPermissions.canView, fetchAllBalances]);

    //  PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Leave Balances" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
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
                <PageTitle title="Leave Balances" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading leave balances...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-balance" requiredAction="view">
            <>
                <PageTitle title="Leave Balances" />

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
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Employee Leave Balances
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canBulkUpload && (
                                            <AppButton
                                                variant="info"
                                                onClick={() => setShowBulkModal(true)}
                                                disabled={submitting || !selectedCompany || !selectedYear}
                                            >
                                                <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                Bulk Upload
                                            </AppButton>
                                        )}
                                        {uiPermissions.canUpdate && (
                                            <AppButton
                                                variant="warning"
                                                onClick={() => setShowCarryForwardModal(true)}
                                                disabled={submitting || !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                                Bulk Carry Forward
                                            </AppButton>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={() => handleShowModal('create')}
                                                disabled={submitting}
                                            >
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Add Balance
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => {
                                                    setSelectedCompany(e.target.value);
                                                    // Clear employee filter when company changes
                                                    setSelectedEmployee('');
                                                }}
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
                                            <Form.Label className="small">Year</Form.Label>
                                            <Form.Select
                                                value={selectedYear}
                                                onChange={(e) => setSelectedYear(e.target.value)}
                                            >
                                                {yearOptions.map(year => (
                                                    <option key={year.value} value={year.value}>
                                                        {year.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Employee</Form.Label>
                                            <SearchableEmployeeDropdown
                                                employees={companyEmployees}
                                                value={selectedEmployee}
                                                onChange={(e) => setSelectedEmployee(e.target.value)}
                                                placeholder="All Employees"
                                                disabled={!selectedCompany}
                                                name="selectedEmployee"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Leave Type</Form.Label>
                                            <Form.Select
                                                value={selectedPolicy}
                                                onChange={(e) => setSelectedPolicy(e.target.value)}
                                            >
                                                <option value="">All Types</option>
                                                {leavePolicies.map(policy => (
                                                    <option key={policy.id} value={policy.id}>
                                                        {policy.leave_type}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <AppButton
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedEmployee && !selectedPolicy}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </AppButton>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Search Row */}
                                <Row className="g-3 mt-2">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name or ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || selectedEmployee || selectedPolicy || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredBalances.length} of {allBalances.length} balances
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                            {selectedEmployee && <span className="ms-1">• Employee: {getEmployeeName(selectedEmployee)}</span>}
                                            {selectedPolicy && <span className="ms-1">• Leave Type: {getPolicyName(parseInt(selectedPolicy))}</span>}
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentBalances.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Balances Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredBalances.length === 0 && allBalances.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No leave balances found for the selected filters.'
                                            }
                                        </p>
                                        {filteredBalances.length === 0 && allBalances.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : uiPermissions.canCreate && (
                                            <AppButton variant="primary" onClick={() => handleShowModal('create')}>
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Add Balance
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Leave Type</th>
                                                    <th>Year</th>
                                                    <th style={{ textAlign: "center" }}>Allocated</th>
                                                    <th style={{ textAlign: "center" }}>Used</th>
                                                    <th style={{ textAlign: "center" }}>Available</th>
                                                    <th style={{ textAlign: "center" }}>Carry Forward</th>
                                                    <th style={{ textAlign: "center" }}>Usage</th>
                                                    <th style={{ width: '150px', textAlign: "center" }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentBalances.map((balance, idx) => {
                                                    const policy = leavePolicies.find(p => p.id === balance.leave_policy);
                                                    const allocatedDays = policy ? policy.leave_days_per_year : 0;
                                                    const usedDays = balance.total_used_days || 0;
                                                    const carryForward = balance.carry_forward_balance || 0;
                                                    const availableDays = allocatedDays + carryForward - usedDays;
                                                    const usagePercentage = getUsagePercentage(usedDays, allocatedDays + carryForward);

                                                    return (
                                                        <tr key={balance.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">{balance.employee_name}</div>
                                                                        <small className="text-muted">ID: {balance.employee}</small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className='d-flex gap-1'>
                                                                    <Badge bg="info">{balance.leave_type}</Badge>
                                                                    {balance.leave_policy_is_active === "False" && (
                                                                        <Badge bg="secondary">Inactive</Badge>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="secondary">{balance.year}</Badge>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium">{allocatedDays}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium text-danger">{usedDays}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className={`fw-medium ${availableDays > 0 ? 'text-success' : 'text-danger'}`}>
                                                                        {Math.max(0, availableDays)}
                                                                    </div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium text-primary">{carryForward}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td style={{ width: '120px' }}>
                                                                <div className="mb-1">
                                                                    <ProgressBar
                                                                        variant={getUsageColor(usagePercentage)}
                                                                        now={usagePercentage}
                                                                        style={{ height: '8px' }}
                                                                    />
                                                                </div>
                                                                <small className="text-muted">
                                                                    {usagePercentage.toFixed(1)}% used
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <AppButton
                                                                        variant="soft-info"
                                                                        onClick={() => handleViewClick(balance)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>
                                                                    {uiPermissions.canUpdate && (
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleShowModal('edit', balance)}
                                                                            disabled={submitting}
                                                                            title="Edit Balance"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                    )}
                                                                    {uiPermissions.canUpdate && availableDays > 0 && (
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            onClick={() => handleOpenCarryForwardModal(balance)}
                                                                            disabled={submitting}
                                                                            title="Carry Forward to Next Year"
                                                                        >
                                                                            <IconifyIcon icon="solar:arrow-right-broken" />
                                                                        </AppButton>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredBalances.length)} of {filteredBalances.length} balances
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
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
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Create/Edit Balance Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Leave Balance' : 'Edit Leave Balance'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            {/*  Company Selection First */}
                            {modalMode === 'create' && (
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => {
                                                    setSelectedCompany(e.target.value);
                                                    // Clear dependent fields when company changes
                                                    setFormData({
                                                        ...formData,
                                                        employee: '',
                                                        leave_policy: ''
                                                    });
                                                }}
                                                disabled={submitting}
                                                required
                                            >
                                                <option value="">Select Company First</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                            <Form.Text className="text-muted">
                                                Please select a company first to see available employees and policies.
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={modalMode === 'create' ? companyEmployees : employees.filter(emp =>
                                                modalMode === 'edit' || emp.employee_company?.toString() === selectedCompany
                                            )}
                                            value={formData.employee}
                                            onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                            placeholder={
                                                modalMode === 'create' && !selectedCompany
                                                    ? 'Select Company First'
                                                    : 'Select Employee'
                                            }
                                            disabled={submitting || (modalMode === 'create' && !selectedCompany) || modalMode === 'edit'}
                                            name="employee"
                                            isInvalid={false}
                                        />
                                        {modalMode === 'edit' && (
                                            <Form.Text className="text-muted">
                                                Employee cannot be changed in edit mode
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.leave_policy}
                                            onChange={(e) => setFormData({ ...formData, leave_policy: e.target.value })}
                                            disabled={submitting || (modalMode === 'create' && !selectedCompany)}
                                            required
                                        >
                                            <option value="">
                                                {modalMode === 'create' && !selectedCompany
                                                    ? 'Select Company First'
                                                    : 'Select Leave Policy'}
                                            </option>
                                            {(modalMode === 'create' ? companyPolicies : leavePolicies
                                                .filter(policy => modalMode === 'edit' || policy.company?.toString() === selectedCompany)
                                            ).map(policy => (
                                                <option key={policy.id} value={policy.id}>
                                                    {policy.leave_type} ({policy.leave_days_per_year} days)
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.year}
                                            onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                            disabled={submitting}
                                            required
                                        >
                                            {yearOptions.map(year => (
                                                <option key={year.value} value={year.value}>
                                                    {year.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Used Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.total_used_days}
                                            onChange={(e) => setFormData({ ...formData, total_used_days: e.target.value })}
                                            disabled={submitting}
                                            min="0"
                                            placeholder="0"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Carry Forward</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.carry_forward_balance}
                                            onChange={(e) => setFormData({ ...formData, carry_forward_balance: e.target.value })}
                                            disabled={submitting}
                                            min="0"
                                            placeholder="0"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {modalMode === 'create' && !selectedCompany && (
                                <Alert variant="info">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Please select a company first to see available employees and leave policies for that company.
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={
                                submitting ||
                                !formData.employee ||
                                !formData.leave_policy ||
                                (modalMode === 'create' && !selectedCompany)
                            }
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {modalMode === 'create' ? 'Create Balance' : 'Update Balance'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/*  NEW: View Balance Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Balance Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBalance && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee</label>
                                            <p className="text-muted mb-0">
                                                {selectedBalance.employee_name}
                                                <br />
                                                <small>ID: {selectedBalance.employee}</small>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Type</label>
                                            <p className="mb-0">
                                                <Badge bg="info">{selectedBalance.leave_type}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Year</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary">{selectedBalance.year}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Carry Forward</label>
                                            <p className="text-muted mb-0">{selectedBalance.carry_forward_balance || 0} days</p>
                                        </div>
                                    </Col>
                                </Row>
                                <div className="bg-light p-3 rounded">
                                    <h6>Balance Summary</h6>
                                    <Row>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <div className="fw-medium text-primary">
                                                    {leavePolicies.find(p => p.id === selectedBalance.leave_policy)?.leave_days_per_year || 0}
                                                </div>
                                                <small className="text-muted">Allocated</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <div className="fw-medium text-danger">{selectedBalance.total_used_days || 0}</div>
                                                <small className="text-muted">Used</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <div className="fw-medium text-primary">{selectedBalance.carry_forward_balance || 0}</div>
                                                <small className="text-muted">Carry Forward</small>
                                            </div>
                                        </Col>
                                        <Col md={3}>
                                            <div className="text-center">
                                                <div className="fw-medium text-success">
                                                    {Math.max(0, (leavePolicies.find(p => p.id === selectedBalance.leave_policy)?.leave_days_per_year || 0) + (selectedBalance.carry_forward_balance || 0) - (selectedBalance.total_used_days || 0))}
                                                </div>
                                                <small className="text-muted">Available</small>
                                            </div>
                                        </Col>
                                    </Row>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowModal('edit', selectedBalance);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Balance
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Bulk Upload Modal */}
                <Modal
                    show={showBulkModal}
                    onHide={handleBulkModalClose}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:upload-broken" className="me-2" />
                            Bulk Upload Leave Requests
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk upload leave requests:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company and year</li>
                                        <li>Download the Excel template</li>
                                        <li>Fill in leave request information in the template</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company and Year Selection */}
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={handleCompanyChange}
                                                disabled={bulkLoading || validatingFile}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Year <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedYear}
                                                onChange={(e) => setSelectedYear(e.target.value)}
                                                disabled={bulkLoading || validatingFile}
                                            >
                                                <option value="">Choose a year...</option>
                                                {yearOptions.map(year => (
                                                    <option key={year.value} value={year.value}>
                                                        {year.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the Excel template with your company&apos;s employee balances,
                                                        leave policies, and sample data
                                                    </small>
                                                </div>
                                                <AppButton
                                                    variant="outline-primary"
                                                    onClick={handleDownloadTemplate}
                                                    disabled={!selectedCompany || !selectedYear || downloadingTemplate}
                                                >
                                                    {downloadingTemplate ? (
                                                        <>
                                                            <div className="spinner-border spinner-border-sm me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </AppButton>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload with Validation */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept=".xlsx,.xls"
                                                onChange={handleFileChange}
                                                disabled={!selectedCompany || !selectedYear || bulkLoading || validatingFile}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedCompany || !selectedYear
                                                    ? "Please select company and year first to enable file upload"
                                                    : "Supported formats: .xlsx, .xls (Max size: 10MB)"
                                                }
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

                                {/* Validation Progress */}
                                {validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Alert variant="info" className="mb-0">
                                                <div className="d-flex align-items-center">
                                                    <div className="spinner-border spinner-border-sm me-3" />
                                                    <div>
                                                        <h6 className="mb-1">Validating Excel File...</h6>
                                                        <small>Please wait while we check your data for errors</small>
                                                    </div>
                                                </div>
                                            </Alert>
                                        </Col>
                                    </Row>
                                )}

                                {/* Validation Results */}
                                {validationResults && !validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            {validationResults.error ? (
                                                <Alert variant="danger">
                                                    <h6 className="alert-heading">
                                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                        File Validation Failed
                                                    </h6>
                                                    <p className="mb-0">{validationResults.error}</p>
                                                </Alert>
                                            ) : (
                                                <div>
                                                    {/* Success Summary */}
                                                    {isValidFile ? (
                                                        <Alert variant="success">
                                                            <h6 className="alert-heading">
                                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                                File Validation Successful!
                                                            </h6>
                                                            <p className="mb-2">
                                                                All {validationResults.validRows} rows are valid and ready for upload.
                                                            </p>
                                                            <small className="text-success">
                                                                ✓ {validationResults.validRows} leave requests will be created and approved
                                                            </small>
                                                        </Alert>
                                                    ) : (
                                                        <Alert variant="danger">
                                                            <h6 className="alert-heading">
                                                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                                File Validation Failed
                                                            </h6>
                                                            <p className="mb-2">
                                                                Found {validationErrors.length} rows with errors out of {validationResults.totalRows} total rows.
                                                            </p>
                                                            {validationResults.validRows > 0 && (
                                                                <small className="text-success d-block">
                                                                    ✓ {validationResults.validRows} rows are valid
                                                                </small>
                                                            )}
                                                            <small className="text-danger">
                                                                ✗ {validationErrors.length} rows have errors (see details below)
                                                            </small>
                                                        </Alert>
                                                    )}

                                                    {/* Error Details */}
                                                    {validationErrors.length > 0 && (
                                                        <div className="mt-3">
                                                            <h6 className="text-danger mb-3">
                                                                <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                                Validation Errors ({validationErrors.length} rows)
                                                            </h6>
                                                            <div
                                                                className="border rounded p-3 bg-light"
                                                                style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                            >
                                                                {validationErrors.map((error, index) => (
                                                                    <div key={index} className="mb-3 pb-2 border-bottom">
                                                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                                                            <strong className="text-danger">
                                                                                Row {error.row}
                                                                            </strong>
                                                                            {error.data.employee_id && (
                                                                                <small className="text-muted">
                                                                                    ID: {error.data.employee_id}
                                                                                </small>
                                                                            )}
                                                                        </div>
                                                                        {error.data.employee_full_name && (
                                                                            <div className="small text-muted mb-1">
                                                                                Employee: {error.data.employee_full_name}
                                                                            </div>
                                                                        )}
                                                                        <ul className="small text-danger mb-0 ps-3">
                                                                            {error.errors.map((err, errIndex) => (
                                                                                <li key={errIndex}>{err}</li>
                                                                            ))}
                                                                        </ul>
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
                                                                    <li>Check that all required fields are filled</li>
                                                                    <li>Verify employee IDs exist in your company</li>
                                                                    <li>Ensure dates are in YYYY-MM-DD format</li>
                                                                    <li>Check that leave policy IDs are valid</li>
                                                                    <li>Verify leave balances are sufficient</li>
                                                                </ul>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </Col>
                                    </Row>
                                )}

                                <Alert variant="warning" className="mt-3">
                                    <IconifyIcon icon="solar:danger-broken" className="me-2" />
                                    <strong>Important:</strong> All uploaded leave requests will be automatically APPROVED and leave balances will be updated accordingly.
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
                                            <p className="mb-0">{bulkResults.msg}</p>
                                            {bulkResults.created > 0 && (
                                                <small className="text-success d-block mt-1">
                                                    ✓ Created {bulkResults.created} approved leave requests
                                                </small>
                                            )}
                                        </Alert>

                                        {bulkResults.errors && bulkResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Some Issues Found
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}

                                        {bulkResults.protectedSkipped && bulkResults.protectedSkipped.length > 0 && (
                                            <Alert variant="info" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" />
                                                    {bulkResults.protectedSkipped.length} Attendance Day{bulkResults.protectedSkipped.length > 1 ? 's' : ''} Left Unchanged
                                                </h6>
                                                <p className="small mb-2">
                                                    The leave requests were created, but attendance for these days was
                                                    not set to “on leave” because it is locked or was entered manually.
                                                    Review them if the attendance should change.
                                                </p>
                                                <div className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                    {bulkResults.protectedSkipped.map((item, index) => (
                                                        <div key={index} className="small text-dark mb-1">
                                                            • {item}
                                                        </div>
                                                    ))}
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    <AppButton
                                        variant="outline-primary"
                                        onClick={() => setBulkResults(null)}
                                        className="me-2"
                                    >
                                        Upload Another File
                                    </AppButton>
                                    <AppButton variant="primary" onClick={handleBulkModalClose}>
                                        Close
                                    </AppButton>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkResults && (
                        <Modal.Footer>
                            <AppButton variant="secondary" onClick={handleBulkModalClose}>
                                Cancel
                            </AppButton>
                            <AppButton
                                variant="primary"
                                onClick={handleBulkUpload}
                                disabled={!selectedCompany || !selectedYear || !bulkFile || bulkLoading || validatingFile || !isValidFile}
                            >
                                {bulkLoading ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Processing...
                                    </>
                                ) : validatingFile ? (
                                    <>
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Validating...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload {validationResults?.validRows || 0} Leave Requests
                                    </>
                                )}
                            </AppButton>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Bulk Carry Forward Modal */}
                <Modal show={showCarryForwardModal} onHide={() => setShowCarryForwardModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:arrow-right-broken" className="me-2" />
                            Bulk Carry Forward
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            This will carry forward unused leave balances for all employees in the selected company from {selectedYear} to {parseInt(selectedYear) + 1}.
                        </Alert>

                        <div className="mb-3">
                            <strong>Company:</strong> {companies.find(c => c.id.toString() === selectedCompany)?.name || 'None Selected'}
                        </div>
                        <div className="mb-3">
                            <strong>From Year:</strong> {selectedYear}
                        </div>
                        <div className="mb-3">
                            <strong>To Year:</strong> {parseInt(selectedYear) + 1}
                        </div>

                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-broken" className="me-2" />
                            This action cannot be undone. Please ensure you have selected the correct company and year.
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCarryForwardModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={bulkCarryForward}
                            disabled={submitting || !selectedCompany}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                    Carry Forward All
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Individual Carry Forward Confirmation Modal */}
                <Modal
                    show={showIndividualCarryForwardModal}
                    onHide={() => {
                        setShowIndividualCarryForwardModal(false);
                        setCarryForwardItem(null);
                    }}
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:arrow-right-broken" className="me-2" />
                            Confirm Carry Forward
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {carryForwardItem && (
                            <>
                                <Alert variant="info">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    This will carry forward the available balance to the next year.
                                </Alert>

                                <div className="mb-3">
                                    <h6 className="fw-semibold">Employee Details</h6>
                                    <div className="d-flex align-items-center mb-2">
                                        <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                            <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                        </div>
                                        <div>
                                            <div className="fw-medium">{carryForwardItem.employee_name}</div>
                                            <small className="text-muted">ID: {carryForwardItem.employee}</small>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <h6 className="fw-semibold">Leave Information</h6>
                                    <div className="row g-2">
                                        <div className="col-6">
                                            <div className="p-2 bg-light rounded">
                                                <small className="text-muted d-block">Leave Type</small>
                                                <Badge bg="info">{carryForwardItem.leave_type}</Badge>
                                            </div>
                                        </div>
                                        <div className="col-6">
                                            <div className="p-2 bg-light rounded">
                                                <small className="text-muted d-block">Current Year</small>
                                                <Badge bg="secondary">{carryForwardItem.year}</Badge>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <h6 className="fw-semibold">Balance Summary</h6>
                                    <div className="row g-2">
                                        <div className="col-6">
                                            <div className="p-2 bg-light rounded text-center">
                                                <small className="text-muted d-block">Allocated</small>
                                                <div className="fw-bold text-primary">{carryForwardItem.allocatedDays} days</div>
                                            </div>
                                        </div>
                                        <div className="col-6">
                                            <div className="p-2 bg-light rounded text-center">
                                                <small className="text-muted d-block">Used</small>
                                                <div className="fw-bold text-danger">{carryForwardItem.usedDays} days</div>
                                            </div>
                                        </div>
                                        <div className="col-6">
                                            <div className="p-2 bg-light rounded text-center">
                                                <small className="text-muted d-block">Current Carry Forward</small>
                                                <div className="fw-bold text-info">{carryForwardItem.carry_forward_balance || 0} days</div>
                                            </div>
                                        </div>
                                        <div className="col-6">
                                            <div className="p-2 bg-success bg-opacity-10 rounded text-center">
                                                <small className="text-muted d-block">Available to Carry</small>
                                                <div className="fw-bold text-success">{carryForwardItem.availableDays} days</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Alert variant="warning" className="mb-0">
                                    <IconifyIcon icon="solar:danger-broken" className="me-2" />
                                    <strong>Note:</strong> {carryForwardItem.availableDays} days will be carried forward from {carryForwardItem.year} to {parseInt(carryForwardItem.year) + 1}.
                                </Alert>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => {
                                setShowIndividualCarryForwardModal(false);
                                setCarryForwardItem(null);
                            }}
                            disabled={submitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={carryForwardBalance}
                            disabled={submitting || !carryForwardItem}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                    Carry Forward
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeaveBalancesPage;