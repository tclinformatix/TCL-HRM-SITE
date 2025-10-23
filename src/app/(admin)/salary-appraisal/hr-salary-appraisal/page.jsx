'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal, Nav, Tabs, Tab
} from 'react-bootstrap';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const HRSalaryAppraisalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-salary-appraisal', ['view', 'create', 'update', 'delete', 'approve']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState(null);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [calculatedFinalSalary, setCalculatedFinalSalary] = useState(0);
    const [filteredDesignations, setFilteredDesignations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [activeTab, setActiveTab] = useState('appraisals'); // 'appraisals' or 'requests'
    const [appraisals, setAppraisals] = useState([]);
    const [incrementRequests, setIncrementRequests] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedType, setSelectedType] = useState('');
    const [selectedAppliedStatus, setSelectedAppliedStatus] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company_id: '',
        employee_id: '',
        appraisal_type: 'increment',
        change_by: '',
        effective_from: '',
        effective_to: '',
        final_designation_id: '',
        final_salary_structure_id: ''
    });

    // Approve Form States
    const [approveData, setApproveData] = useState({
        approve: true,
        effective_from: '',
        effective_to: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const resetForm = () => {
        setFormData({
            company_id: '',
            employee_id: '',
            appraisal_type: 'increment',
            change_by: '',
            effective_from: '',
            effective_to: '',
            final_designation_id: '',
            final_salary_structure_id: ''
        });
        setSelectedEmployeeDetails(null);
        setEmployeeSearchTerm('');
        setCalculatedFinalSalary(0);
        setFilteredDesignations(designations);
    };

    // API Functions
    const fetchEmployeeDetails = useCallback(async (employeeId) => {
        if (!employeeId) {
            setSelectedEmployeeDetails(null);
            return;
        }
        try {
            // Fetch employee's current salary structure assignment
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-current-assignment/?employee_id=${employeeId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();

                // Set employee details with salary structure info
                setSelectedEmployeeDetails({
                    employee_id: data.employee.employee_id,
                    name: data.employee.full_name,
                    current_salary: parseFloat(data.base_salary),
                    custom_base_salary: data.custom_base_salary ? parseFloat(data.custom_base_salary) : null,
                    department: data.employee.department || null,
                    designation: {
                        id: data.employee.designation_id || null,
                        title: data.employee.employee_status || 'N/A'
                    },
                    location: data.employee.location || null,
                    salary_structure: {
                        id: data.salary_structure.id,
                        structure_name: data.structure_name,
                        base_salary: parseFloat(data.base_salary)
                    },
                    company_name: data.company_name,
                    effective_from: data.effective_from,
                    effective_to: data.effective_to,
                    assignment_id: data.id,
                    is_active: data.is_active
                });

                // Filter designations by department if available
                if (data.employee.department?.id) {
                    const deptDesignations = designations.filter(
                        d => d.department?.id === data.employee.department.id
                    );
                    setFilteredDesignations(deptDesignations.length > 0 ? deptDesignations : designations);
                } else {
                    setFilteredDesignations(designations);
                }
            } else if (response.status === 404) {
                showAlert('No active salary structure found for this employee', 'warning');
                setSelectedEmployeeDetails(null);
                setFilteredDesignations(designations);
            } else {
                throw new Error('Failed to fetch employee salary details');
            }
        } catch (error) {
            console.error('Error fetching employee details:', error);
            showAlert('Failed to load employee salary information', 'danger');
            setSelectedEmployeeDetails(null);
            setFilteredDesignations(designations);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, designations]);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAppraisals = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (selectedType) params.append('appraisal_type', selectedType);
            if (selectedAppliedStatus) params.append('is_applied', selectedAppliedStatus);

            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-appraisals/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAppraisals(data.results || []);
            } else {
                throw new Error('Failed to fetch appraisals');
            }
        } catch (error) {
            showAlert('Failed to load salary appraisals', 'danger');
            setAppraisals([]);
        }
    }, [API_BASE_URL, API_TOKEN, selectedType, selectedAppliedStatus, showAlert]);

    const fetchIncrementRequests = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-salary-increment-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setIncrementRequests(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch increment requests');
            }
        } catch (error) {
            showAlert('Failed to load increment requests', 'danger');
            setIncrementRequests([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async (companyId) => {
        if (!companyId) {
            setEmployees([]);
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/?company_id=${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSalaryStructures = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDesignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDesignations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const createAppraisal = async () => {
        if (!formData.company_id || !formData.employee_id || !formData.change_by || !formData.effective_from) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/create-appraisal/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(result.success || 'Salary appraisal created successfully', 'success');
                await fetchAppraisals();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to create appraisal', 'danger');
            }
        } catch (error) {
            showAlert('Failed to create salary appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateAppraisal = async () => {
        if (!selectedItem) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/update-appraisal/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(result.success || 'Salary appraisal updated successfully', 'success');
                await fetchAppraisals();
                setShowEditModal(false);
                setSelectedItem(null);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to update appraisal', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update salary appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteAppraisal = async () => {
        if (!selectedItem) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/delete-appraisal/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Salary appraisal deleted successfully', 'success');
                await fetchAppraisals();
                setShowDeleteModal(false);
                setSelectedItem(null);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete appraisal', 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete salary appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const approveIncrementRequest = async () => {
        if (!selectedItem) return;

        if (!approveData.effective_from) {
            showAlert('Effective from date is required', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(approveData)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(result.success || 'Salary increment approved successfully', 'success');
                await fetchIncrementRequests();
                setShowApproveModal(false);
                setSelectedItem(null);
                setApproveData({ approve: true, effective_from: '', effective_to: '' });
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to approve increment', 'danger');
            }
        } catch (error) {
            showAlert('Failed to approve salary increment', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    // Helper function to parse change_by
    const parseChangeBy = useCallback((changeBy) => {
        if (!changeBy) return { value: 0, isPercentage: false };
        const str = changeBy.toString();
        const isPercentage = str.includes('%');
        const value = parseFloat(str.replace('%', '').trim()) || 0;
        return { value, isPercentage };
    }, []);

    // Calculate change amount
    const calculateChangeAmount = useCallback((currentSalary, changeBy) => {
        const { value, isPercentage } = parseChangeBy(changeBy);
        if (isPercentage) {
            return (parseFloat(currentSalary) * value) / 100;
        }
        return value;
    }, [parseChangeBy]);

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

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp => emp.employee_id?.toString() === value.toString());
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                employee.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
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

        return (
            <div className="position-relative">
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
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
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
                                placeholder="Search employees by name or ID..."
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

    const handleShowCreateModal = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create appraisals', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleShowEditModal = async (appraisal) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit appraisals', 'warning');
            return;
        }

        setSelectedItem(appraisal);

        // Fetch employee details first to get current salary for conversion
        if (appraisal.employee?.id) {
            await fetchEmployeeDetails(appraisal.employee.id);
        }

        // Convert change_by from percentage to amount if it contains %
        let changeByValue = appraisal.change_by || '';
        if (changeByValue && appraisal.current_salary) {
            const changeAmount = calculateChangeAmount(appraisal.current_salary, changeByValue);
            changeByValue = changeAmount.toString();
        }

        setFormData({
            company_id: appraisal.company?.id || '',
            employee_id: appraisal.employee?.id || '',
            appraisal_type: appraisal.appraisal_type || 'increment',
            change_by: changeByValue,
            effective_from: appraisal.effective_from || '',
            effective_to: appraisal.effective_to || '',
            final_designation_id: appraisal.final_designation?.id || '',
            final_salary_structure_id: appraisal.final_salary_structure?.id || ''
        });
        setEmployeeSearchTerm('');
        setShowEditModal(true);
    };

    const handleShowDeleteModal = (appraisal) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete appraisals', 'warning');
            return;
        }
        setSelectedItem(appraisal);
        setShowDeleteModal(true);
    };

    const handleShowDetailsModal = (item) => {
        setSelectedItem(item);
        setShowDetailsModal(true);
    };

    const handleShowApproveModal = (request) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve requests', 'warning');
            return;
        }
        setSelectedItem(request);
        setApproveData({ approve: true, effective_from: '', effective_to: '' });
        setShowApproveModal(true);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setSelectedType('');
        setSelectedAppliedStatus('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
    };

    const getAppraisalTypeBadge = (type) => {
        return type?.toLowerCase() === 'increment' ? 'success' : 'danger';
    };

    // Filtered data
    const filteredAppraisals = useMemo(() => {
        let filtered = appraisals.filter(appraisal => {
            const matchesSearch = searchTerm === '' ||
                appraisal.employee?.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                appraisal.employee?.name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = selectedCompany === '' ||
                appraisal.company?.id?.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });

        filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return filtered;
    }, [appraisals, searchTerm, selectedCompany]);

    const filteredRequests = useMemo(() => {
        return incrementRequests.filter(request => {
            const matchesSearch = searchTerm === '' ||
                request.employee?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                request.employee_name?.toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }, [incrementRequests, searchTerm]);

    // Pagination
    const currentData = activeTab === 'appraisals' ? filteredAppraisals : filteredRequests;
    const totalPages = Math.ceil(currentData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = currentData.slice(startIndex, endIndex);

    // Effects
    useEffect(() => {
        if (selectedEmployeeDetails && formData.change_by) {
            const currentSalary = parseFloat(selectedEmployeeDetails.current_salary || 0);
            const changeAmount = calculateChangeAmount(currentSalary, formData.change_by);

            let finalSalary = currentSalary;
            if (formData.appraisal_type === 'increment') {
                finalSalary = currentSalary + changeAmount;
            } else {
                finalSalary = currentSalary - changeAmount;
            }

            setCalculatedFinalSalary(finalSalary);
        } else {
            setCalculatedFinalSalary(0);
        }
    }, [selectedEmployeeDetails, formData.change_by, formData.appraisal_type, calculateChangeAmount]);

    // Fetch employee details when employee is selected
    useEffect(() => {
        if (formData.employee_id) {
            fetchEmployeeDetails(formData.employee_id);
        } else {
            setSelectedEmployeeDetails(null);
            setFilteredDesignations(designations);
        }
    }, [formData.employee_id, fetchEmployeeDetails, designations]);

    // Filter designations based on employee's department
    useEffect(() => {
        if (selectedEmployeeDetails && selectedEmployeeDetails.employee_department) {
            const employeeDepartmentId = selectedEmployeeDetails.employee_department;
            const filtered = designations.filter(designation =>
                designation.department === employeeDepartmentId
            );
            setFilteredDesignations(filtered);
        }
    }, [selectedEmployeeDetails, designations]);

    // Initialize filtered designations
    useEffect(() => {
        setFilteredDesignations(designations);
    }, [designations]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany, selectedType, selectedAppliedStatus, activeTab]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchAppraisals(),
                    fetchIncrementRequests(),
                    fetchCompanies(),
                    fetchSalaryStructures(),
                    fetchDesignations(),
                    fetchDepartments(),
                    fetchLocations()
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAppraisals, fetchIncrementRequests, fetchCompanies, fetchSalaryStructures, fetchDesignations, fetchDepartments, fetchLocations]);

    useEffect(() => {
        if (formData.company_id) {
            fetchEmployees(formData.company_id);
        }
    }, [formData.company_id, fetchEmployees]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="HR Management" />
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
                <PageTitle subName="Salary Appraisal" title="HR Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="hr-salary-appraisal" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="HR Appraisal Management" />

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

                {/* Quick Stats */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:chart-2-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{appraisals.length}</h4>
                                <small className="text-muted">Total Appraisals</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">
                                    {incrementRequests.filter(r => r.status === 'Approved' && !r.hr_approved).length}
                                </h4>
                                <small className="text-muted">Pending HR Approval</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">
                                    {appraisals.filter(a => a.is_applied).length}
                                </h4>
                                <small className="text-muted">Applied</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:calendar-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">
                                    {appraisals.filter(a => !a.is_applied).length}
                                </h4>
                                <small className="text-muted">Scheduled</small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Salary Appraisal Management
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" onClick={handleShowCreateModal}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Create Appraisal
                                        </Button>
                                    )}
                                </div>

                                {/* Tabs */}
                                <Nav variant="tabs" activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3">
                                    <Nav.Item>
                                        <Nav.Link eventKey="appraisals">
                                            <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                            Appraisals ({appraisals.length})
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link eventKey="requests">
                                            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                            Increment Requests ({incrementRequests.filter(r => r.status === 'Approved' && !r.hr_approved).length})
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    {activeTab === 'appraisals' && (
                                        <>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label className="small">Type</Form.Label>
                                                    <Form.Select
                                                        value={selectedType}
                                                        onChange={(e) => setSelectedType(e.target.value)}
                                                    >
                                                        <option value="">All Types</option>
                                                        <option value="increment">Increment</option>
                                                        <option value="decrement">Decrement</option>
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label className="small">Status</Form.Label>
                                                    <Form.Select
                                                        value={selectedAppliedStatus}
                                                        onChange={(e) => setSelectedAppliedStatus(e.target.value)}
                                                    >
                                                        <option value="">All Status</option>
                                                        <option value="true">Applied</option>
                                                        <option value="false">Scheduled</option>
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                        </>
                                    )}
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany && !selectedType && !selectedAppliedStatus}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentItems.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:chart-2-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Data Found</h5>
                                        <p className="text-muted">
                                            {activeTab === 'appraisals'
                                                ? 'No salary appraisals found.'
                                                : 'No increment requests pending HR approval.'}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Company</th>
                                                    {activeTab === 'appraisals' ? (
                                                        <>
                                                            <th>Type</th>
                                                            <th>Current Salary</th>
                                                            <th>Change</th>
                                                            <th>Final Salary</th>
                                                            <th>Effective From</th>
                                                            <th>Status</th>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <th>Current Salary</th>
                                                            <th>Increment</th>
                                                            <th>Final Salary</th>
                                                            <th>Request Status</th>
                                                            <th>HR Approved</th>
                                                        </>
                                                    )}
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentItems.map((item, idx) => (
                                                    <tr key={item.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">
                                                                {activeTab === 'appraisals'
                                                                    ? item.employee?.name
                                                                    : item.employee_name}
                                                            </div>
                                                            <small className="text-muted">
                                                                {activeTab === 'appraisals'
                                                                    ? item.employee?.id
                                                                    : item.employee}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            {activeTab === 'appraisals'
                                                                ? item.company?.name
                                                                : companies.find(c => c.id === item.company)?.name || 'N/A'}
                                                        </td>
                                                        {activeTab === 'appraisals' ? (
                                                            <>
                                                                <td>
                                                                    <Badge bg={getAppraisalTypeBadge(item.appraisal_type)}>
                                                                        {item.appraisal_type?.toUpperCase()}
                                                                    </Badge>
                                                                </td>
                                                                <td>৳{formatCurrency(item.current_salary)}</td>
                                                                <td>
                                                                    <span className={item.appraisal_type === 'increment' ? 'text-success' : 'text-danger'}>
                                                                        {item.appraisal_type === 'increment' ? '+' : '-'}৳{formatCurrency(calculateChangeAmount(item.current_salary, item.change_by))}
                                                                    </span>
                                                                </td>
                                                                <td className="fw-medium">৳{formatCurrency(item.final_salary)}</td>
                                                                <td>
                                                                    <small>{item.effective_from || 'N/A'}</small>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={item.is_applied ? 'success' : 'warning'}>
                                                                        {item.is_applied ? 'Applied' : 'Scheduled'}
                                                                    </Badge>
                                                                </td>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <td>৳{formatCurrency(item.current_salary)}</td>
                                                                <td className="text-success">+৳{formatCurrency(item.final_increment || item.increment_by)}</td>
                                                                <td className="fw-medium">৳{formatCurrency(item.final_salary || item.employee_requested_final_salary)}</td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(item.status)}>
                                                                        {item.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={item.hr_approved ? 'success' : 'warning'}>
                                                                        {item.hr_approved ? 'Yes' : 'Pending'}
                                                                    </Badge>
                                                                </td>
                                                            </>
                                                        )}
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetailsModal(item)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {activeTab === 'appraisals' ? (
                                                                    <>
                                                                        {uiPermissions.canUpdate && !item.is_applied && (
                                                                            <Button
                                                                                variant="soft-primary"
                                                                                size="sm"
                                                                                onClick={() => handleShowEditModal(item)}
                                                                                title="Edit"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && !item.is_applied && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                onClick={() => handleShowDeleteModal(item)}
                                                                                title="Delete"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        {uiPermissions.canApprove && item.status === 'Approved' && !item.hr_approved && (
                                                                            <Button
                                                                                variant="soft-success"
                                                                                size="sm"
                                                                                onClick={() => handleShowApproveModal(item)}
                                                                                title="Approve & Schedule"
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, currentData.length)} of {currentData.length} items
                                        </div>
                                        <nav>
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

                {/* Create Appraisal Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.company_id}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                company_id: e.target.value,
                                                employee_id: ''
                                            }))}
                                            disabled={submitting}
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
                                        <Form.Label>
                                            Employee <span className="text-danger">*</span>
                                        </Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee_id}
                                            onChange={(e) => setFormData(prev => ({ ...prev, employee_id: e.target.value }))}
                                            placeholder="Select Employee"
                                            disabled={submitting || !formData.company_id}
                                            name="employee_id"
                                        />
                                        {!formData.company_id && (
                                            <Form.Text className="text-muted">
                                                Select a company first
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Employee Information Card - Show after employee selection */}
                            {selectedEmployeeDetails && (
                                <Card className="border mb-3 bg-light">
                                    <CardBody>
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                                Current Employee Information
                                            </h6>
                                            {selectedEmployeeDetails.is_active ? (
                                                <Badge bg="success">Active Assignment</Badge>
                                            ) : (
                                                <Badge bg="warning">Inactive Assignment</Badge>
                                            )}
                                        </div>
                                        <Row>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted">Employee Name</small>
                                                    <div className="fw-medium">{selectedEmployeeDetails.name}</div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Employee ID</small>
                                                    <div className="fw-medium">{selectedEmployeeDetails.employee_id}</div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Location</small>
                                                    <div className="fw-medium">
                                                        {selectedEmployeeDetails.location?.name || 'N/A'}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted">Department</small>
                                                    <div className="fw-medium">
                                                        {selectedEmployeeDetails.department?.name || 'N/A'}
                                                    </div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Current Designation</small>
                                                    <div className="fw-medium">
                                                        {selectedEmployeeDetails.designation?.title || 'N/A'}
                                                    </div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Effective Period</small>
                                                    <div className="fw-medium">
                                                        {selectedEmployeeDetails.effective_from
                                                            ? new Date(selectedEmployeeDetails.effective_from).toLocaleDateString()
                                                            : 'N/A'}
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted">Current Salary Structure</small>
                                                    <div className="fw-medium">
                                                        {selectedEmployeeDetails.salary_structure?.structure_name || 'N/A'}
                                                    </div>
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Current Base Salary</small>
                                                    <div className="fw-medium text-primary fs-5">
                                                        ৳{formatCurrency(selectedEmployeeDetails.current_salary || 0)}
                                                    </div>
                                                </div>
                                                {selectedEmployeeDetails.custom_base_salary && (
                                                    <div className="mb-2">
                                                        <small className="text-muted">Custom Salary</small>
                                                        <div className="fw-medium">
                                                            ৳{formatCurrency(selectedEmployeeDetails.custom_base_salary)}
                                                        </div>
                                                    </div>
                                                )}
                                            </Col>
                                        </Row>

                                        {!selectedEmployeeDetails.is_active && (
                                            <Alert variant="warning" className="mb-0 mt-3">
                                                <small>
                                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                                    <strong>Warning:</strong> This employee does not have an active salary structure assignment.
                                                </small>
                                            </Alert>
                                        )}
                                    </CardBody>
                                </Card>
                            )}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Appraisal Type <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.appraisal_type}
                                            onChange={(e) => setFormData(prev => ({ ...prev, appraisal_type: e.target.value }))}
                                            disabled={submitting}
                                        >
                                            <option value="increment">Increment</option>
                                            <option value="decrement">Decrement</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Change Amount (৳) <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.change_by}
                                            onChange={(e) => setFormData(prev => ({ ...prev, change_by: e.target.value }))}
                                            placeholder="Enter amount"
                                            min="0"
                                            step="0.01"
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            {/* Salary Calculation Preview */}
                            {selectedEmployeeDetails && formData.change_by && (
                                <Card className="border mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                            Salary Calculation Preview
                                        </h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Current Salary</small>
                                                    <h5 className="mb-0">
                                                        ৳{formatCurrency(selectedEmployeeDetails.current_salary || 0)}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">
                                                        {formData.appraisal_type === 'increment' ? 'Increment' : 'Decrement'}
                                                    </small>
                                                    <h5 className={`mb-0 ${formData.appraisal_type === 'increment' ? 'text-success' : 'text-danger'}`}>
                                                        {formData.appraisal_type === 'increment' ? '+' : '-'}৳{formatCurrency(formData.change_by)}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center p-3 border rounded bg-primary bg-opacity-10">
                                                    <small className="text-muted d-block mb-2">Final Salary</small>
                                                    <h5 className="mb-0 text-primary">
                                                        ৳{formatCurrency(calculatedFinalSalary)}
                                                    </h5>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            )}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Effective From <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={formData.effective_from}
                                            onChange={(e) => setFormData(prev => ({ ...prev, effective_from: e.target.value }))}
                                            disabled={submitting}
                                            min={new Date().toISOString().split('T')[0]}
                                        />
                                        <Form.Text className="text-muted">
                                            Date when appraisal takes effect
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Effective To (Optional)</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={formData.effective_to}
                                            onChange={(e) => setFormData(prev => ({ ...prev, effective_to: e.target.value }))}
                                            disabled={submitting}
                                            min={formData.effective_from}
                                        />
                                        <Form.Text className="text-muted">
                                            Leave blank for indefinite
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Designation (Optional)</Form.Label>
                                        <Form.Select
                                            value={formData.final_designation_id}
                                            onChange={(e) => setFormData(prev => ({ ...prev, final_designation_id: e.target.value }))}
                                            disabled={submitting}
                                        >
                                            <option value="">No change</option>
                                            {filteredDesignations.map(designation => (
                                                <option key={designation.id} value={designation.id}>
                                                    {designation.title}
                                                    {designation.department?.name && ` (${designation.department.name})`}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Salary Structure (Optional)</Form.Label>
                                        <Form.Select
                                            value={formData.final_salary_structure_id}
                                            onChange={(e) => setFormData(prev => ({ ...prev, final_salary_structure_id: e.target.value }))}
                                            disabled={submitting}
                                        >
                                            <option value="">No change</option>
                                            {salaryStructures.map(structure => (
                                                <option key={structure.id} value={structure.id}>
                                                    {structure.structure_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Alert variant="info" className="mb-0">
                                <small>
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Note:</strong> If effective date is today, the appraisal will be applied immediately.
                                    Otherwise, it will be scheduled for the specified date.
                                </small>
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createAppraisal}
                            disabled={submitting || !formData.company_id || !formData.employee_id || !formData.change_by || !formData.effective_from}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Appraisal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Appraisal Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-broken" className="me-2" />
                            Edit Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <Form>
                                <Alert variant="warning" className="mb-3">
                                    <small>
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                        Editing Employee: <strong>{selectedItem.employee?.name}</strong>
                                    </small>
                                </Alert>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Appraisal Type <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={formData.appraisal_type}
                                                onChange={(e) => setFormData(prev => ({ ...prev, appraisal_type: e.target.value }))}
                                                disabled={submitting}
                                            >
                                                <option value="increment">Increment</option>
                                                <option value="decrement">Decrement</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Change Amount (৳) <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="number"
                                                value={formData.change_by}
                                                onChange={(e) => setFormData(prev => ({ ...prev, change_by: e.target.value }))}
                                                placeholder="Enter amount"
                                                min="0"
                                                step="0.01"
                                                disabled={submitting}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Effective From <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={formData.effective_from}
                                                onChange={(e) => setFormData(prev => ({ ...prev, effective_from: e.target.value }))}
                                                disabled={submitting}
                                                min={new Date().toISOString().split('T')[0]}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Effective To (Optional)</Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={formData.effective_to}
                                                onChange={(e) => setFormData(prev => ({ ...prev, effective_to: e.target.value }))}
                                                disabled={submitting}
                                                min={formData.effective_from}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Designation (Optional)</Form.Label>
                                            <Form.Select
                                                value={formData.final_designation_id}
                                                onChange={(e) => setFormData(prev => ({ ...prev, final_designation_id: e.target.value }))}
                                                disabled={submitting}
                                            >
                                                <option value="">No change</option>
                                                {filteredDesignations.map(designation => (
                                                    <option key={designation.id} value={designation.id}>
                                                        {designation.title}
                                                        {designation.department?.name && ` (${designation.department.name})`}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Final Salary Structure (Optional)</Form.Label>
                                            <Form.Select
                                                value={formData.final_salary_structure_id}
                                                onChange={(e) => setFormData(prev => ({ ...prev, final_salary_structure_id: e.target.value }))}
                                                disabled={submitting}
                                            >
                                                <option value="">No change</option>
                                                {salaryStructures.map(structure => (
                                                    <option key={structure.id} value={structure.id}>
                                                        {structure.structure_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={updateAppraisal}
                            disabled={submitting || !formData.change_by || !formData.effective_from}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Appraisal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Appraisal Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone.
                                </Alert>

                                <p>Are you sure you want to delete this salary appraisal?</p>

                                <div className="bg-light p-3 rounded">
                                    <div className="mb-2">
                                        <strong>Employee:</strong> {selectedItem.employee?.name} ({selectedItem.employee?.id})
                                    </div>
                                    <div className="mb-2">
                                        <strong>Type:</strong>{' '}
                                        <Badge bg={getAppraisalTypeBadge(selectedItem.appraisal_type)}>
                                            {selectedItem.appraisal_type?.toUpperCase()}
                                        </Badge>
                                    </div>
                                    <div className="mb-2">
                                        <strong>Change Amount:</strong> ৳{formatCurrency(selectedItem.change_by)}
                                    </div>
                                    <div className="mb-2">
                                        <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem.final_salary)}
                                    </div>
                                    <div>
                                        <strong>Effective From:</strong> {selectedItem.effective_from || 'N/A'}
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={deleteAppraisal} disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            {activeTab === 'appraisals' ? 'Appraisal Details' : 'Increment Request Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div>
                                {activeTab === 'appraisals' ? (
                                    <>
                                        <Card className="border mb-3">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Employee Information</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Employee:</strong> {selectedItem.employee?.name}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Employee ID:</strong> {selectedItem.employee?.id}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Company:</strong> {selectedItem.company?.name}
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Type:</strong>{' '}
                                                            <Badge bg={getAppraisalTypeBadge(selectedItem.appraisal_type)}>
                                                                {selectedItem.appraisal_type?.toUpperCase()}
                                                            </Badge>
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Status:</strong>{' '}
                                                            <Badge bg={selectedItem.is_applied ? 'success' : 'warning'}>
                                                                {selectedItem.is_applied ? 'Applied' : 'Scheduled'}
                                                            </Badge>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>

                                        <Card className="border mb-3">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Salary Details</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">Current Salary</small>
                                                            <h5 className="mb-0">৳{formatCurrency(selectedItem.current_salary)}</h5>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">Change Amount</small>
                                                            <h5 className={`mb-0 ${selectedItem.appraisal_type === 'increment' ? 'text-success' : 'text-danger'}`}>
                                                                {selectedItem.appraisal_type === 'increment' ? '+' : '-'}৳{formatCurrency(calculateChangeAmount(selectedItem.current_salary, selectedItem.change_by))}
                                                            </h5>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">Final Salary</small>
                                                            <h5 className="mb-0 text-primary">৳{formatCurrency(selectedItem.final_salary)}</h5>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>

                                        <Card className="border mb-3">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Additional Information</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Current Designation:</strong>{' '}
                                                            {selectedItem.current_designation?.title || 'N/A'}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Final Designation:</strong>{' '}
                                                            {selectedItem.final_designation?.title || 'No change'}
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Current Structure:</strong>{' '}
                                                            {selectedItem.current_salary_structure?.name || 'N/A'}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Final Structure:</strong>{' '}
                                                            {selectedItem.final_salary_structure?.name || 'No change'}
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>

                                        <Card className="border">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Timeline</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Effective From:</strong> {selectedItem.effective_from || 'N/A'}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Effective To:</strong> {selectedItem.effective_to || 'Ongoing'}
                                                </div>
                                                {selectedItem.is_applied && selectedItem.applied_at && (
                                                    <div className="mb-2">
                                                        <strong>Applied At:</strong> {new Date(selectedItem.applied_at).toLocaleString()}
                                                    </div>
                                                )}
                                                <div className="mb-2">
                                                    <strong>Created:</strong> {new Date(selectedItem.created_at).toLocaleString()}
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </>
                                ) : (
                                    <>
                                        <Card className="border mb-3">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Request Information</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>Employee:</strong> {selectedItem.employee_name}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Employee ID:</strong> {selectedItem.employee}
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Status:</strong>{' '}
                                                            <Badge bg={getStatusBadge(selectedItem.status)}>
                                                                {selectedItem.status}
                                                            </Badge>
                                                        </div>
                                                    </Col>
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <strong>HR Approved:</strong>{' '}
                                                            <Badge bg={selectedItem.hr_approved ? 'success' : 'warning'}>
                                                                {selectedItem.hr_approved ? 'Yes' : 'Pending'}
                                                            </Badge>
                                                        </div>
                                                        <div className="mb-2">
                                                            <strong>Created:</strong>{' '}
                                                            {new Date(selectedItem.created_at).toLocaleDateString()}
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>

                                        <Card className="border">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">Salary Information</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">Current Salary</small>
                                                            <h5 className="mb-0">৳{formatCurrency(selectedItem.current_salary)}</h5>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">Requested Increment</small>
                                                            <h5 className="mb-0 text-success">
                                                                +৳{formatCurrency(selectedItem.increment_by)}
                                                            </h5>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center p-3 border rounded">
                                                            <small className="text-muted d-block mb-2">
                                                                {selectedItem.final_salary ? 'Final Salary' : 'Expected Salary'}
                                                            </small>
                                                            <h5 className="mb-0 text-primary">
                                                                ৳{formatCurrency(selectedItem.final_salary || selectedItem.employee_requested_final_salary)}
                                                            </h5>
                                                        </div>
                                                    </Col>
                                                </Row>

                                                {selectedItem.final_increment && selectedItem.final_increment !== selectedItem.increment_by && (
                                                    <Alert variant="info" className="mt-3 mb-0">
                                                        <small>
                                                            <strong>Note:</strong> Final approved increment (৳{formatCurrency(selectedItem.final_increment)})
                                                            differs from requested amount.
                                                        </small>
                                                    </Alert>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approve Increment Request Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve & Schedule Salary Increment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <div>
                                <Alert variant="success" className="mb-3">
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                    <strong>Approved Request:</strong> This salary increment request has been approved by all signatory layers.
                                </Alert>

                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Request Summary</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Employee:</strong> {selectedItem.employee_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Employee ID:</strong> {selectedItem.employee}
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Current Salary:</strong> ৳{formatCurrency(selectedItem.current_salary)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem.final_salary)}
                                                </div>
                                            </Col>
                                        </Row>
                                        <div className="mt-2">
                                            <strong>Increment Amount:</strong>{' '}
                                            <span className="text-success">+৳{formatCurrency(selectedItem.final_increment || selectedItem.increment_by)}</span>
                                        </div>
                                    </CardBody>
                                </Card>

                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>
                                                    Effective From <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={approveData.effective_from}
                                                    onChange={(e) => setApproveData(prev => ({ ...prev, effective_from: e.target.value }))}
                                                    disabled={submitting}
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                                <Form.Text className="text-muted">
                                                    Date when increment takes effect
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Effective To (Optional)</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={approveData.effective_to}
                                                    onChange={(e) => setApproveData(prev => ({ ...prev, effective_to: e.target.value }))}
                                                    disabled={submitting}
                                                    min={approveData.effective_from}
                                                />
                                                <Form.Text className="text-muted">
                                                    Leave blank for indefinite
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Alert variant="info" className="mb-0">
                                        <small>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            <strong>Note:</strong> If effective date is today, the increment will be applied immediately.
                                            Otherwise, it will be scheduled for automatic application on the specified date.
                                        </small>
                                    </Alert>
                                </Form>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApproveModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={approveIncrementRequest}
                            disabled={submitting || !approveData.effective_from}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve & Schedule
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-24 { font-size: 1.5rem; }
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default HRSalaryAppraisalPage;