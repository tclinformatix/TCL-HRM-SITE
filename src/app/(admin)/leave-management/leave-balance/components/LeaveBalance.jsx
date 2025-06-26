'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';

const LeaveBalanceManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const employeesCache = useRef(null);
    const policiesCache = useRef(null);
    const initialDataFetched = useRef(false);
    const [companies, setCompanies] = useState([]);
    const [companySearchTerm, setCompanySearchTerm] = useState('');
    const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);

    // Enhanced loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        employees: false,
        policies: false,
        balances: false,
        companies: false // Add this line
    });

    const [tabValidationState, setTabValidationState] = useState({
        basic: false,
        details: false
    });

    const [balances, setBalances] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [policies, setPolicies] = useState([]);

    const [searchTerm, setSearchTerm] = useState('');
    const [yearFilter, setYearFilter] = useState(new Date().getFullYear().toString());
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Search states for filters
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);

    // Form employee search states
    const [formEmployeeSearchTerm, setFormEmployeeSearchTerm] = useState('');
    const [showFormEmployeeDropdown, setShowFormEmployeeDropdown] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCarryForwardModal, setShowCarryForwardModal] = useState(false);
    const [showBulkCarryForwardModal, setShowBulkCarryForwardModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedBalance, setSelectedBalance] = useState(null);
    const [formData, setFormData] = useState({
        employee: '',
        leave_policy: '',
        year: new Date().getFullYear(),
        total_used_days: 0,
        carry_forward_balance: 0
    });
    const [bulkCarryForwardData, setBulkCarryForwardData] = useState({
        company_id: '',
        company_name: '',
        year: new Date().getFullYear()
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-balance', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Optimized loading state setter
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const fetchCompanies = useCallback(async () => {
        try {
            updateLoadingState('companies', true);
            console.log('Fetching companies...');

            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                let companies = [];
                if (Array.isArray(data)) {
                    companies = data;
                } else if (data.results && Array.isArray(data.results)) {
                    companies = data.results;
                } else if (data.data && Array.isArray(data.data)) {
                    companies = data.data;
                }
                setCompanies(companies);
                console.log('Companies fetched:', companies.length, 'companies');
                return companies;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            const fallbackData = [];
            setCompanies(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);




    // Helper function to safely get nested values
    const safeGet = useCallback((obj, path, defaultValue = 'N/A') => {
        try {
            const value = path.split('.').reduce((current, key) => current?.[key], obj);
            return value !== null && value !== undefined ? value : defaultValue;
        } catch {
            return defaultValue;
        }
    }, []);

    // Calculate allocated days for a balance
    const calculateAllocatedDays = useCallback((balance) => {
        try {
            // Find the corresponding policy
            const policy = policies.find(p => p.id === balance.leave_policy || p.id === parseInt(balance.leave_policy));
            if (policy) {
                return policy.leave_days_per_year + (balance.carry_forward_balance || 0);
            }
            return balance.available_balance + balance.total_used_days;
        } catch {
            return 'N/A';
        }
    }, [policies]);

    // Optimized employees fetching with caching
    const fetchEmployees = useCallback(async () => {
        if (employeesCache.current) {
            setEmployees(employeesCache.current);
            return employeesCache.current;
        }

        try {
            updateLoadingState('employees', true);
            console.log('Fetching employees...');

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                let employees = [];
                if (Array.isArray(data)) {
                    employees = data;
                } else if (data.results && Array.isArray(data.results)) {
                    employees = data.results;
                } else if (data.data && Array.isArray(data.data)) {
                    employees = data.data;
                }
                employeesCache.current = employees;
                setEmployees(employees);
                console.log('Employees fetched:', employees.length, 'employees');
                return employees;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            const fallbackData = [];
            setEmployees(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized policies fetching with caching
    const fetchPolicies = useCallback(async () => {
        if (policiesCache.current) {
            setPolicies(policiesCache.current);
            return policiesCache.current;
        }

        try {
            updateLoadingState('policies', true);
            console.log('Fetching leave policies...');

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const policies = Array.isArray(data) ? data : (data.results || data.data || []);
                policiesCache.current = policies;
                setPolicies(policies);
                console.log('Policies fetched:', policies.length, 'policies');
                return policies;
            }
            throw new Error('Failed to fetch policies');
        } catch (error) {
            console.error('Error fetching policies:', error);
            showAlert('Failed to load policies', 'danger');
            const fallbackData = [];
            setPolicies(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('policies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized balances fetching
    const fetchBalances = useCallback(async () => {
        try {
            updateLoadingState('balances', true);
            console.log('Fetching leave balances...');

            const url = new URL(`${API_BASE_URL}/api/service_leave_management/balances/fetch-all/`);
            if (yearFilter) {
                url.searchParams.append('year', yearFilter);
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
                const balanceList = Array.isArray(data) ? data : (data.results || data.data || []);
                setBalances(balanceList);
                console.log('Balances fetched:', balanceList.length, 'balances');
            } else {
                throw new Error('Failed to fetch leave balances');
            }
        } catch (error) {
            console.error('Error fetching balances:', error);
            showAlert('Failed to fetch leave balances', 'danger');
        } finally {
            updateLoadingState('balances', false);
        }
    }, [API_BASE_URL, API_TOKEN, yearFilter, updateLoadingState, showAlert]);

    // Unified initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) {
            console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            // Fetch basic data first
            await Promise.all([
                fetchEmployees(),
                fetchPolicies(),
                fetchCompanies() // Add this line
            ]);

            // Then fetch balances
            await fetchBalances();

            console.log('Initial data fetch completed successfully');
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchEmployees, fetchPolicies, fetchCompanies, fetchBalances, updateLoadingState, showAlert]);

    // Initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            updateLoadingState('initial', false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Refetch balances when year filter changes
    useEffect(() => {
        if (!loadingStates.initial && API_TOKEN) {
            fetchBalances();
        }
    }, [yearFilter, fetchBalances, loadingStates.initial, API_TOKEN]);

    const validateTab = (tabKey, currentFormData = formData) => {
        switch (tabKey) {
            case 'basic':
                return !!(
                    currentFormData.employee &&
                    currentFormData.leave_policy &&
                    currentFormData.year
                );
            case 'details':
                return !!(
                    currentFormData.total_used_days >= 0 &&
                    currentFormData.carry_forward_balance >= 0
                );
            default:
                return false;
        }
    };

    const updateTabValidationState = (currentFormData = formData) => {
        setTabValidationState({
            basic: validateTab('basic', currentFormData),
            details: validateTab('details', currentFormData)
        });
    };

    // API Functions
    const createBalance = async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create leave balance');
        }

        return response.json();
    };

    const updateBalance = async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update leave balance');
        }

        return response.json();
    };

    const carryForwardBalance = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${id}/carry-forward/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to carry forward balance');
        }

        return response.json();
    };

    const bulkCarryForward = async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/bulk-carry-forward/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to bulk carry forward');
        }

        return response.json();
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            leave_policy: '',
            year: new Date().getFullYear(),
            total_used_days: 0,
            carry_forward_balance: 0
        });
        setFormErrors({});
        setSelectedBalance(null);
        setFormEmployeeSearchTerm('');
        setShowFormEmployeeDropdown(false);
        setTabValidationState({
            basic: false,
            details: false
        });
    };

    const resetBulkCarryForwardForm = () => {
        setBulkCarryForwardData({
            company_id: '',
            company_name: '',
            year: new Date().getFullYear()
        });
        setCompanySearchTerm('');
        setShowCompanyDropdown(false);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) errors.employee = 'Employee is required';
        if (!formData.leave_policy) errors.leave_policy = 'Leave policy is required';
        if (!formData.year) errors.year = 'Year is required';
        if (formData.total_used_days < 0) errors.total_used_days = 'Used days cannot be negative';
        if (formData.carry_forward_balance < 0) errors.carry_forward_balance = 'Carry forward balance cannot be negative';

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const validateBulkCarryForwardForm = () => {
        const errors = {};
        if (!bulkCarryForwardData.company_id) errors.company_id = 'Company is required';
        if (!bulkCarryForwardData.year) errors.year = 'Year is required';

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Add filtered companies for search
    const filteredCompanies = useMemo(() => {
        return companies.filter(company => {
            const companyName = (company.company_name || company.name || '').toLowerCase();
            const companyId = (company.company_id || company.id || '').toString().toLowerCase();
            const searchLower = companySearchTerm.toLowerCase();
            return companyName.includes(searchLower) || companyId.includes(searchLower);
        });
    }, [companies, companySearchTerm]);

    // Add company selection handler
    const handleCompanySelect = (company) => {
        const companyId = company.company_id || company.id;
        const companyName = company.company_name || company.name || '';

        setBulkCarryForwardData({
            ...bulkCarryForwardData,
            company_id: companyId,
            company_name: companyName
        });
        setCompanySearchTerm(companyName);
        setShowCompanyDropdown(false);

        // Clear error
        if (formErrors.company_id) {
            setFormErrors(prev => ({ ...prev, company_id: '' }));
        }
    };

    // Add clear company selection handler
    const clearCompanySelection = () => {
        setBulkCarryForwardData({
            ...bulkCarryForwardData,
            company_id: '',
            company_name: ''
        });
        setCompanySearchTerm('');
        setShowCompanyDropdown(false);
    };

    // Helper function to get employee name by ID
    const getEmployeeNameById = (employeeId) => {
        const employee = employees.find(emp =>
            emp.employee_id === employeeId ||
            emp.id === employeeId ||
            emp.employee_id === employeeId.toString() ||
            emp.id === employeeId.toString()
        );
        if (employee) {
            return `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim();
        }
        return '';
    };

    // Helper function to get policy name by ID
    const getPolicyNameById = (policyId) => {
        const policy = policies.find(pol =>
            pol.id === policyId ||
            pol.id === policyId.toString()
        );
        return policy ? policy.leave_type : '';
    };

    // Modal Handlers
    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (balance) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }
        setSelectedBalance(balance);
        const newFormData = {
            employee: balance.employee || '',
            leave_policy: balance.leave_policy || '',
            year: balance.year,
            total_used_days: balance.total_used_days,
            carry_forward_balance: balance.carry_forward_balance
        };
        setFormData(newFormData);
        setFormErrors({});
        // Set the employee search term for edit mode
        setFormEmployeeSearchTerm(getEmployeeNameById(balance.employee));
        updateTabValidationState(newFormData);
        setShowEditModal(true);
    };

    const handleViewClick = (balance) => {
        setSelectedBalance(balance);
        setShowViewModal(true);
    };

    const handleCarryForwardClick = (balance) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to carry forward leave balances', 'warning');
            return;
        }
        setSelectedBalance(balance);
        setShowCarryForwardModal(true);
    };

    const handleBulkCarryForwardClick = () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to perform bulk carry forward', 'warning');
            return;
        }
        resetBulkCarryForwardForm();
        setShowBulkCarryForwardModal(true);
    };

    const TabHeader = ({ eventKey, children, isValid, hasError }) => (
        <div className="d-flex align-items-center">
            {children}
            {isValid ? (
                <span className="ms-2 text-success">
                    <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                </span>
            ) : hasError ? (
                <span className="ms-2 text-danger">
                    <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                </span>
            ) : (
                <span className="ms-2 text-warning">
                    <IconifyIcon icon="solar:clock-circle-broken" className="fs-16" />
                </span>
            )}
        </div>
    );

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        const newFormData = {
            ...formData,
            [name]: type === 'number' ? parseInt(value) || 0 : value
        };
        setFormData(newFormData);

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }

        // Update tab validation state
        updateTabValidationState(newFormData);
    };

    const handleCreateSubmit = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createBalance(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchBalances();
            showAlert('Leave balance created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateBalance(selectedBalance.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchBalances();
            showAlert('Leave balance updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCarryForwardSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to carry forward leave balances', 'warning');
            return;
        }
        setSubmitLoading(true);
        try {
            await carryForwardBalance(selectedBalance.id);
            setShowCarryForwardModal(false);
            setSelectedBalance(null);
            await fetchBalances();
            showAlert('Leave balance carried forward successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkCarryForwardSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to perform bulk carry forward', 'warning');
            return;
        }
        if (!validateBulkCarryForwardForm()) return;

        setSubmitLoading(true);
        try {
            const result = await bulkCarryForward(bulkCarryForwardData);
            setShowBulkCarryForwardModal(false);
            resetBulkCarryForwardForm();
            await fetchBalances();
            showAlert(result.message || 'Bulk carry forward completed successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // Filtered employees for filter dropdown
    const filteredEmployees = useMemo(() => {
        return employees.filter(employee => {
            const fullName = `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.toLowerCase();
            const employeeId = (employee.employee_id || employee.id || '').toString().toLowerCase();
            const searchLower = employeeSearchTerm.toLowerCase();
            return fullName.includes(searchLower) || employeeId.includes(searchLower);
        });
    }, [employees, employeeSearchTerm]);

    // Filtered employees for form dropdown
    const filteredFormEmployees = useMemo(() => {
        return employees.filter(employee => {
            const fullName = `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.toLowerCase();
            const employeeId = (employee.employee_id || employee.id || '').toString().toLowerCase();
            const searchLower = formEmployeeSearchTerm.toLowerCase();
            return fullName.includes(searchLower) || employeeId.includes(searchLower);
        });
    }, [employees, formEmployeeSearchTerm]);

    // Handle employee selection for filter
    const handleEmployeeSelect = (employee) => {
        setEmployeeFilter(employee.employee_id || employee.id);
        setEmployeeSearchTerm(`${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim());
        setShowEmployeeDropdown(false);
    };

    // Handle employee selection for form
    const handleFormEmployeeSelect = (employee) => {
        const employeeId = employee.employee_id || employee.id;
        const employeeName = `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim();

        const newFormData = {
            ...formData,
            employee: employeeId
        };
        setFormData(newFormData);
        setFormEmployeeSearchTerm(employeeName);
        setShowFormEmployeeDropdown(false);

        // Clear error and update validation
        if (formErrors.employee) {
            setFormErrors(prev => ({ ...prev, employee: '' }));
        }
        updateTabValidationState(newFormData);
    };

    // Clear employee filter
    const clearEmployeeFilter = () => {
        setEmployeeFilter('');
        setEmployeeSearchTerm('');
        setShowEmployeeDropdown(false);
    };

    // Clear form employee selection
    const clearFormEmployee = () => {
        const newFormData = { ...formData, employee: '' };
        setFormData(newFormData);
        setFormEmployeeSearchTerm('');
        setShowFormEmployeeDropdown(false);
        updateTabValidationState(newFormData);
    };

    // Enhanced filtered balances
    const filteredBalances = useMemo(() => {
        return balances.filter(balance => {
            const employeeName = (balance.employee_name || '').toLowerCase();
            const employeeId = (balance.employee || '').toLowerCase();
            const leaveType = (balance.leave_type || '').toLowerCase();

            const matchesSearch = searchTerm === '' ||
                employeeName.includes(searchTerm.toLowerCase()) ||
                employeeId.includes(searchTerm.toLowerCase()) ||
                leaveType.includes(searchTerm.toLowerCase());

            const matchesEmployee = employeeFilter === '' || employeeId === employeeFilter.toLowerCase();
            const matchesLeaveType = leaveTypeFilter === '' || balance.leave_type === leaveTypeFilter;

            return matchesSearch && matchesEmployee && matchesLeaveType;
        });
    }, [balances, searchTerm, employeeFilter, leaveTypeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredBalances.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentBalances = filteredBalances.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, yearFilter, employeeFilter, leaveTypeFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setYearFilter(new Date().getFullYear().toString());
        setEmployeeFilter('');
        setLeaveTypeFilter('');
        setEmployeeSearchTerm('');
        setShowEmployeeDropdown(false);
        setCurrentPage(1);
    };

    // Generate year options
    const generateYearOptions = () => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 5; i <= currentYear + 2; i++) {
            years.push(i);
        }
        return years;
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const leaveTypes = [...new Set(balances.map(balance =>
            balance.leave_type || ''
        ).filter(Boolean))];

        return { leaveTypes };
    }, [balances]);

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid Date';
        }
    };

    const CompletionSummary = () => {
        const completedTabs = Object.values(tabValidationState).filter(Boolean).length;
        const totalTabs = Object.keys(tabValidationState).length;
        const isComplete = completedTabs === totalTabs;

        return (
            <div className={`p-3 rounded mb-3 ${isComplete ? 'bg-success bg-opacity-10 border border-success' : 'bg-warning bg-opacity-10 border border-warning'}`}>
                <div className="d-flex align-items-center justify-content-between">
                    <div>
                        <h6 className={`mb-1 ${isComplete ? 'text-success' : 'text-warning'}`}>
                            <IconifyIcon icon={isComplete ? "solar:check-circle-bold" : "solar:info-circle-broken"} className="me-2" />
                            Form Completion Status
                        </h6>
                        <small className="text-muted">
                            {completedTabs} of {totalTabs} sections completed
                        </small>
                    </div>
                    <div className="text-end">
                        <div className={`badge ${isComplete ? 'bg-success' : 'bg-warning'} fs-12`}>
                            {Math.round((completedTabs / totalTabs) * 100)}%
                        </div>
                    </div>
                </div>

                {!isComplete && (
                    <div className="mt-2">
                        <small className="text-muted">Required sections:</small>
                        <ul className="list-unstyled mb-0 mt-1">
                            {!tabValidationState.basic && <li className="text-danger fs-12">• Basic Information incomplete</li>}
                            {!tabValidationState.details && <li className="text-danger fs-12">• Balance Details incomplete</li>}
                        </ul>
                    </div>
                )}
            </div>
        );
    };

    // Refresh all data
    const handleRefresh = async () => {
        initialDataFetched.current = false;
        await fetchInitialData();
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Balance Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Balance Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading system data...</span>
                                </div>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.policies ? 'primary' : 'success'}>
                                        Policies {loadingStates.policies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.balances ? 'primary' : 'success'}>
                                        Balances {loadingStates.balances ? '...' : '✓'}
                                    </Badge>
                                </div>
                                <small className="text-muted d-block mt-2">
                                    Please wait while we load your data...
                                </small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Leave Management" title="Leave Balance Management" />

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

            <Row>
                <Col xl={12}>
                    <Card>
                        <CardHeader className="border-bottom">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <CardTitle as={'h4'} className="mb-0">Leave Balances</CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleCreateClick}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Balance
                                        </Button>
                                    )}
                                    {uiPermissions.canUpdate && (
                                        <Button
                                            variant="outline-success"
                                            size="sm"
                                            onClick={handleBulkCarryForwardClick}
                                        >
                                            <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                            Bulk Carry Forward
                                        </Button>
                                    )}
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={handleRefresh}
                                        disabled={loadingStates.initial}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Refresh
                                    </Button>
                                    <Badge bg="info" className="fs-12">
                                        Total: {balances.length}
                                    </Badge>
                                </div>
                            </div>

                            {/* Enhanced Search and Filters */}
                            <Row className="g-3">
                                <Col md={3}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search balances..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={yearFilter}
                                        onChange={(e) => setYearFilter(e.target.value)}
                                    >
                                        <option value="">All Years</option>
                                        {generateYearOptions().map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    {/* Searchable Employee Filter */}
                                    <div className="position-relative">
                                        <InputGroup>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search employees..."
                                                value={employeeSearchTerm}
                                                onChange={(e) => {
                                                    setEmployeeSearchTerm(e.target.value);
                                                    setShowEmployeeDropdown(true);
                                                    if (!e.target.value) {
                                                        clearEmployeeFilter();
                                                    }
                                                }}
                                                onFocus={() => setShowEmployeeDropdown(true)}
                                                className="pe-4"
                                            />
                                            {employeeFilter && (
                                                <Button
                                                    variant="link"
                                                    size="sm"
                                                    className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                                    style={{ right: '8px' }}
                                                    onClick={clearEmployeeFilter}
                                                >
                                                    <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                                </Button>
                                            )}
                                        </InputGroup>

                                        {/* Employee Dropdown */}
                                        {showEmployeeDropdown && (
                                            <>
                                                <div
                                                    className="position-fixed top-0 start-0 w-100 h-100"
                                                    style={{ zIndex: 1040 }}
                                                    onClick={() => setShowEmployeeDropdown(false)}
                                                />
                                                <div
                                                    className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                                    style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                                >
                                                    {filteredEmployees.length === 0 ? (
                                                        <div className="p-3 text-muted text-center">
                                                            <small>No employees found</small>
                                                        </div>
                                                    ) : (
                                                        filteredEmployees.map((employee) => (
                                                            <div
                                                                key={employee.employee_id || employee.id}
                                                                className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                                style={{ cursor: 'pointer' }}
                                                                onClick={() => handleEmployeeSelect(employee)}
                                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                            >
                                                                <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                                                </div>
                                                                <div className="flex-grow-1">
                                                                    <div className="fw-medium fs-13">
                                                                        {employee.employee_first_name} {employee.employee_last_name}
                                                                    </div>
                                                                    {(employee.employee_id || employee.id) && (
                                                                        <div className="text-muted fs-11">
                                                                            ID: {employee.employee_id || employee.id}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={leaveTypeFilter}
                                        onChange={(e) => setLeaveTypeFilter(e.target.value)}
                                    >
                                        <option value="">All Leave Types</option>
                                        {filterOptions.leaveTypes.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={clearFilters}
                                        disabled={!searchTerm && !yearFilter && !employeeFilter && !leaveTypeFilter}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Clear
                                    </Button>
                                </Col>
                            </Row>

                            {/* Enhanced Filter Summary */}
                            {(searchTerm || yearFilter || employeeFilter || leaveTypeFilter) && (
                                <div className="mt-3">
                                    <small className="text-muted">
                                        Showing {filteredBalances.length} of {balances.length} balances
                                        {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                        {yearFilter && <span className="ms-1">• Year: {yearFilter}</span>}
                                        {employeeFilter && <span className="ms-1">• Employee: {employeeSearchTerm || 'Selected'}</span>}
                                        {leaveTypeFilter && <span className="ms-1">• Type: {leaveTypeFilter}</span>}
                                    </small>
                                </div>
                            )}
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentBalances.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:calendar-mark-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Leave Balances Found</h5>
                                    <p className="text-muted mb-3">
                                        {filteredBalances.length === 0 && balances.length > 0
                                            ? "Try adjusting your search or filter criteria"
                                            : "Get started by creating leave balances for your employees"
                                        }
                                    </p>
                                    {filteredBalances.length === 0 && balances.length > 0 ? (
                                        <Button variant="outline-primary" onClick={clearFilters}>
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear Filters
                                        </Button>
                                    ) : (
                                        <>
                                            {uiPermissions.canCreate && (
                                                <Button variant="primary" onClick={handleCreateClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Balance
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
                                                <th>Leave Type</th>
                                                <th>Year</th>
                                                <th>Allocated</th>
                                                <th>Used</th>
                                                <th>Available</th>
                                                <th>Carry Forward</th>
                                                <th>Updated</th>
                                                <th style={{ width: '150px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentBalances.map((balance, idx) => {
                                                const employeeName = balance.employee_name || 'N/A';
                                                const employeeId = balance.employee || 'N/A';
                                                const leaveType = balance.leave_type || 'N/A';
                                                const allocatedDays = calculateAllocatedDays(balance);

                                                return (
                                                    <tr key={balance.id || idx}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon
                                                                        icon="solar:user-broken"
                                                                        className="text-primary fs-18"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {employeeName}
                                                                    </span>
                                                                    <div className="small text-muted">
                                                                        ID: {employeeId}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {leaveType}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary" className="fs-12">
                                                                {balance.year}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-12">
                                                                {allocatedDays} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="danger" className="fs-12">
                                                                {balance.total_used_days} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="success" className="fs-12">
                                                                {balance.available_balance} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="warning" className="fs-12">
                                                                {balance.carry_forward_balance} days
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {formatDate(balance.updated_at)}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Balance"
                                                                    onClick={() => handleViewClick(balance)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit"
                                                                        onClick={() => handleEditClick(balance)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Carry Forward"
                                                                        onClick={() => handleCarryForwardClick(balance)}
                                                                    >
                                                                        <IconifyIcon icon="solar:arrow-right-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredBalances.length)} of {filteredBalances.length} balances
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

            {/* Create Modal */}
            <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Create Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Tabs defaultActiveKey="basic" className="mb-3">
                        <Tab eventKey="basic" title="Basic Information">
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={formEmployeeSearchTerm}
                                                        onChange={(e) => {
                                                            setFormEmployeeSearchTerm(e.target.value);
                                                            setShowFormEmployeeDropdown(true);
                                                            if (!e.target.value) {
                                                                clearFormEmployee();
                                                            }
                                                        }}
                                                        onFocus={() => setShowFormEmployeeDropdown(true)}
                                                        isInvalid={!!formErrors.employee}
                                                        className="pe-4"
                                                    />
                                                    {formData.employee && (
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                                            style={{ right: '8px' }}
                                                            onClick={clearFormEmployee}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                                        </Button>
                                                    )}
                                                </InputGroup>

                                                {/* Form Employee Dropdown */}
                                                {showFormEmployeeDropdown && (
                                                    <>
                                                        <div
                                                            className="position-fixed top-0 start-0 w-100 h-100"
                                                            style={{ zIndex: 1040 }}
                                                            onClick={() => setShowFormEmployeeDropdown(false)}
                                                        />
                                                        <div
                                                            className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                                            style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                                        >
                                                            {filteredFormEmployees.length === 0 ? (
                                                                <div className="p-3 text-muted text-center">
                                                                    <small>No employees found</small>
                                                                </div>
                                                            ) : (
                                                                filteredFormEmployees.map((employee) => (
                                                                    <div
                                                                        key={employee.employee_id || employee.id}
                                                                        className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                                        style={{ cursor: 'pointer' }}
                                                                        onClick={() => handleFormEmployeeSelect(employee)}
                                                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                                    >
                                                                        <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                                                        </div>
                                                                        <div className="flex-grow-1">
                                                                            <div className="fw-medium fs-13">
                                                                                {employee.employee_first_name} {employee.employee_last_name}
                                                                            </div>
                                                                            {(employee.employee_id || employee.id) && (
                                                                                <div className="text-muted fs-11">
                                                                                    ID: {employee.employee_id || employee.id}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.employee}
                                            </Form.Control.Feedback>
                                            {formData.employee && (
                                                <Form.Text className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getEmployeeNameById(formData.employee)} (ID: {formData.employee})
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="leave_policy"
                                                value={formData.leave_policy}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.leave_policy}
                                            >
                                                <option value="">Select Leave Policy</option>
                                                {policies.map(policy => (
                                                    <option
                                                        key={policy.id}
                                                        value={policy.id}
                                                    >
                                                        {policy.leave_type} - {policy.leave_days_per_year} days/year {policy.is_paid ? '(Paid)' : '(Unpaid)'}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.leave_policy}
                                            </Form.Control.Feedback>
                                            {formData.leave_policy && (
                                                <Form.Text className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getPolicyNameById(formData.leave_policy)} (ID: {formData.leave_policy})
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="year"
                                                value={formData.year}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.year}
                                            >
                                                {generateYearOptions().map(year => (
                                                    <option key={year} value={year}>{year}</option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.year}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        </Tab>

                        <Tab eventKey="details" title="Balance Details">
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Total Used Days</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="total_used_days"
                                                min="0"
                                                value={formData.total_used_days}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.total_used_days}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.total_used_days}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Carry Forward Balance</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="carry_forward_balance"
                                                min="0"
                                                value={formData.carry_forward_balance}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.carry_forward_balance}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.carry_forward_balance}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <div className="bg-light rounded-3 p-3">
                                    <h6 className="mb-2">Balance Summary</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Employee:</small>
                                            <div>{formData.employee ? getEmployeeNameById(formData.employee) : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Leave Type:</small>
                                            <div>{formData.leave_policy ? getPolicyNameById(formData.leave_policy) : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Year:</small>
                                            <div>{formData.year}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Used Days:</small>
                                            <div>{formData.total_used_days} days</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Carry Forward:</small>
                                            <div>{formData.carry_forward_balance} days</div>
                                        </div>
                                    </div>
                                </div>
                            </Form>
                        </Tab>
                    </Tabs>
                    <CompletionSummary />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleCreateSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Creating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Create Balance
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Edit Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Tabs defaultActiveKey="basic" className="mb-3">
                        <Tab eventKey="basic" title={
                            <TabHeader
                                eventKey="basic"
                                isValid={tabValidationState.basic}
                                hasError={!!(formErrors.employee || formErrors.leave_policy || formErrors.year)}
                            >
                                Basic Information
                            </TabHeader>
                        }>
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={formEmployeeSearchTerm}
                                                disabled
                                                className="bg-light"
                                            />
                                            <Form.Text className="text-muted">
                                                Employee information cannot be changed in edit mode
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="leave_policy"
                                                value={formData.leave_policy}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.leave_policy}
                                                disabled
                                            >
                                                <option value="">Select Leave Policy</option>
                                                {policies.map(policy => (
                                                    <option
                                                        key={policy.id}
                                                        value={policy.id}
                                                    >
                                                        {policy.leave_type} - {policy.leave_days_per_year} days/year {policy.is_paid ? '(Paid)' : '(Unpaid)'}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.leave_policy}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Leave policy cannot be changed in edit mode
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="year"
                                                value={formData.year}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.year}
                                                disabled
                                            >
                                                {generateYearOptions().map(year => (
                                                    <option key={year} value={year}>{year}</option>
                                                ))}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.year}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Year cannot be changed in edit mode
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        </Tab>

                        <Tab eventKey="details" title={
                            <TabHeader
                                eventKey="details"
                                isValid={tabValidationState.details}
                                hasError={!!(formErrors.total_used_days || formErrors.carry_forward_balance)}
                            >
                                Balance Details
                            </TabHeader>
                        }>
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Total Used Days</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="total_used_days"
                                                min="0"
                                                value={formData.total_used_days}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.total_used_days}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.total_used_days}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Carry Forward Balance</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="carry_forward_balance"
                                                min="0"
                                                value={formData.carry_forward_balance}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.carry_forward_balance}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.carry_forward_balance}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <div className="bg-light rounded-3 p-3">
                                    <h6 className="mb-2">Balance Summary</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Employee:</small>
                                            <div>{formData.employee ? getEmployeeNameById(formData.employee) : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Leave Type:</small>
                                            <div>{formData.leave_policy ? getPolicyNameById(formData.leave_policy) : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Year:</small>
                                            <div>{formData.year}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Used Days:</small>
                                            <div>{formData.total_used_days} days</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Carry Forward:</small>
                                            <div>{formData.carry_forward_balance} days</div>
                                        </div>
                                    </div>
                                </div>
                            </Form>
                        </Tab>
                    </Tabs>
                    <CompletionSummary />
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
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Updating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Update Balance
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:eye-broken" className="me-2" />
                        Leave Balance Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedBalance && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon
                                        icon="solar:calendar-mark-broken"
                                        className="text-primary fs-48"
                                    />
                                </div>
                                <h4 className="mb-1">{selectedBalance.leave_type || 'N/A'}</h4>
                                <p className="text-muted mb-0">
                                    {selectedBalance.employee_name || 'N/A'}
                                </p>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee ID</label>
                                        <p className="text-muted mb-0">{selectedBalance.employee || 'N/A'}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Year</label>
                                        <p className="text-muted mb-0">{selectedBalance.year}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Allocated Days</label>
                                        <p className="mb-0">
                                            <Badge bg="primary" className="fs-12">
                                                {calculateAllocatedDays(selectedBalance)} days
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Used Days</label>
                                        <p className="mb-0">
                                            <Badge bg="danger" className="fs-12">
                                                {selectedBalance.total_used_days} days
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Available Balance</label>
                                        <p className="mb-0">
                                            <Badge bg="success" className="fs-12">
                                                {selectedBalance.available_balance} days
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Carry Forward</label>
                                        <p className="mb-0">
                                            <Badge bg="warning" className="fs-12">
                                                {selectedBalance.carry_forward_balance} days
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Created</label>
                                        <p className="text-muted mb-0">{formatDate(selectedBalance.created_at)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Last Updated</label>
                                        <p className="text-muted mb-0">{formatDate(selectedBalance.updated_at)}</p>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                        Close
                    </Button>
                    <div className="d-flex gap-2">
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="success"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleCarryForwardClick(selectedBalance);
                                }}
                            >
                                <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                Carry Forward
                            </Button>
                        )}
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedBalance);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Balance
                            </Button>
                        )}
                    </div>
                </Modal.Footer>
            </Modal>

            {/* Carry Forward Modal */}
            <Modal show={showCarryForwardModal} onHide={() => setShowCarryForwardModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-success">
                        <IconifyIcon icon="solar:arrow-right-broken" className="me-2" />
                        Carry Forward Leave Balance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedBalance && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon
                                        icon="solar:arrow-right-broken"
                                        className="text-success fs-48"
                                    />
                                </div>
                                <h5 className="mb-1">Carry Forward Balance</h5>
                                <p className="text-muted mb-0">
                                    Process leave balance carry forward
                                </p>
                            </div>

                            <div className="bg-light p-3 rounded mb-3">
                                <div className="text-center">
                                    <h6 className="mb-1">
                                        {selectedBalance.employee_name || 'N/A'}
                                    </h6>
                                    <p className="text-muted mb-0">
                                        {selectedBalance.leave_type || 'N/A'} • {selectedBalance.year}
                                    </p>
                                    <p className="mb-0">
                                        <strong>Available Balance: {selectedBalance.available_balance} days</strong>
                                    </p>
                                </div>
                            </div>

                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                This will carry forward the unused leave balance to the next year according to the policy's carry forward limits.
                            </Alert>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCarryForwardModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleCarryForwardSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                Carry Forward
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Bulk Carry Forward Modal */}
            <Modal show={showBulkCarryForwardModal} onHide={() => setShowBulkCarryForwardModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-success">
                        <IconifyIcon icon="solar:arrow-right-broken" className="me-2" />
                        Bulk Carry Forward
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center mb-4">
                        <div className="avatar-xl bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                            <IconifyIcon
                                icon="solar:arrow-right-broken"
                                className="text-success fs-48"
                            />
                        </div>
                        <h5 className="mb-1">Bulk Carry Forward</h5>
                        <p className="text-muted mb-0">
                            Process carry forward for all employees in a company
                        </p>
                    </div>

                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <div className="position-relative">
                                <InputGroup>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search and select company..."
                                        value={companySearchTerm}
                                        onChange={(e) => {
                                            setCompanySearchTerm(e.target.value);
                                            setShowCompanyDropdown(true);
                                            if (!e.target.value) {
                                                clearCompanySelection();
                                            }
                                        }}
                                        onFocus={() => setShowCompanyDropdown(true)}
                                        isInvalid={!!formErrors.company_id}
                                        className="pe-4"
                                    />
                                    {bulkCarryForwardData.company_id && (
                                        <Button
                                            variant="link"
                                            size="sm"
                                            className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                            style={{ right: '8px' }}
                                            onClick={clearCompanySelection}
                                        >
                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                        </Button>
                                    )}
                                </InputGroup>

                                {/* Company Dropdown */}
                                {showCompanyDropdown && (
                                    <>
                                        <div
                                            className="position-fixed top-0 start-0 w-100 h-100"
                                            style={{ zIndex: 1040 }}
                                            onClick={() => setShowCompanyDropdown(false)}
                                        />
                                        <div
                                            className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                            style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                        >
                                            {filteredCompanies.length === 0 ? (
                                                <div className="p-3 text-muted text-center">
                                                    <small>No companies found</small>
                                                </div>
                                            ) : (
                                                filteredCompanies.map((company) => (
                                                    <div
                                                        key={company.company_id || company.id}
                                                        className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                        style={{ cursor: 'pointer' }}
                                                        onClick={() => handleCompanySelect(company)}
                                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                    >
                                                        <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                            <IconifyIcon icon="solar:buildings-2-broken" className="text-success fs-12" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <div className="fw-medium fs-13">
                                                                {company.company_name || company.name || 'Unnamed Company'}
                                                            </div>
                                                            {(company.company_id || company.id) && (
                                                                <div className="text-muted fs-11">
                                                                    ID: {company.company_id || company.id}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                            <Form.Control.Feedback type="invalid">
                                {formErrors.company_id}
                            </Form.Control.Feedback>
                            {bulkCarryForwardData.company_id && (
                                <Form.Text className="text-success">
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Selected: {bulkCarryForwardData.company_name} (ID: {bulkCarryForwardData.company_id})
                                </Form.Text>
                            )}
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={bulkCarryForwardData.year}
                                onChange={(e) => setBulkCarryForwardData({ ...bulkCarryForwardData, year: parseInt(e.target.value) })}
                                isInvalid={!!formErrors.year}
                            >
                                {generateYearOptions().map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">
                                {formErrors.year}
                            </Form.Control.Feedback>
                        </Form.Group>

                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            This will carry forward all leave balances for all employees in the selected company from the specified year to the next year.
                        </Alert>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowBulkCarryForwardModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleBulkCarryForwardSubmit}
                        disabled={submitLoading}
                    >
                        {submitLoading ? (
                            <>
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Processing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                Bulk Carry Forward
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Custom Styles */}
            <style jsx>{`
                .hover-bg-light:hover {
                    background-color: #f8f9fa !important;
                }
                
                .cursor-pointer {
                    cursor: pointer;
                }
            `}</style>
        </>
    );
};

export default LeaveBalanceManagementPage;