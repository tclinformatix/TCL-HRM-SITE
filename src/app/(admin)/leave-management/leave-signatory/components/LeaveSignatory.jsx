'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';

const LeaveSignatoryComponent = () => {
    const API_BASE_URL = BaseURL;

    // Cache refs for API data
    const employeesCache = useRef(null);
    const departmentsCache = useRef(null);
    const policiesCache = useRef(null);
    const companiesCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Enhanced loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        signatories: false,
        employees: false,
        departments: false,
        policies: false,
        companies: false
    });

    const [tabValidationState, setTabValidationState] = useState({
        basic: false,
        details: false
    });

    // State management
    const [API_TOKEN, setApiToken] = useState('');
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);

    const [searchTerm, setSearchTerm] = useState('');
    const [policyFilter, setPolicyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [layerFilter, setLayerFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Search states for dropdowns
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [departmentSearchTerm, setDepartmentSearchTerm] = useState('');
    const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);

    // Form employee search states
    const [formEmployeeSearchTerm, setFormEmployeeSearchTerm] = useState('');
    const [showFormEmployeeDropdown, setShowFormEmployeeDropdown] = useState(false);
    const [formDepartmentSearchTerm, setFormDepartmentSearchTerm] = useState('');
    const [showFormDepartmentDropdown, setShowFormDepartmentDropdown] = useState(false);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedSignatory, setSelectedSignatory] = useState(null);
    const [formData, setFormData] = useState({
        company_leave_policy: '',
        signatory_layer: 1,
        signatory_department: '',
        signatory: ''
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
    } = usePagePermissions('leave-signatory', ['view', 'create', 'update', 'delete']);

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

    // Initialize API token on client side
    useEffect(() => {
        const initializeToken = () => {
            if (typeof window !== 'undefined') {
                try {
                    const token = localStorage.getItem('access_token') || '';
                    setApiToken(token);
                } catch (error) {
                    console.error('Error accessing localStorage:', error);
                    setApiToken('');
                }
            }
        };

        const timeout = setTimeout(initializeToken, 50);
        return () => clearTimeout(timeout);
    }, []);

    // Helper functions to get names by ID - Enhanced to handle different ID formats
    const getLeavePolicyById = useCallback((policyId) => {
        if (!policyId) return null;
        return leavePolicies.find(policy =>
            policy.id == policyId ||
            policy.policy_id == policyId
        );
    }, [leavePolicies]);

    const getDepartmentById = useCallback((departmentId) => {
        if (!departmentId) return null;
        return departments.find(dept =>
            dept.id == departmentId ||
            dept.department_id == departmentId
        );
    }, [departments]);

    const getEmployeeById = useCallback((employeeId) => {
        if (!employeeId) return null;
        return employees.find(emp =>
            emp.id == employeeId ||
            emp.employee_id == employeeId ||
            emp.emp_id == employeeId ||
            emp.user_id == employeeId
        );
    }, [employees]);

    const getCompanyById = useCallback((companyId) => {
        if (!companyId) return null;
        return companies.find(comp =>
            comp.id == companyId ||
            comp.company_id == companyId
        );
    }, [companies]);

    // Enhanced employee name display with multiple field support
    const getEmployeeDisplayName = useCallback((employee) => {
        if (!employee) return 'Unknown Employee';

        const firstName = employee.employee_first_name || employee.first_name || employee.fname || employee.firstName || '';
        const lastName = employee.employee_last_name || employee.last_name || employee.lname || employee.lastName || '';
        const fullName = employee.full_name || employee.name || '';

        if (fullName) return fullName;
        if (firstName || lastName) return `${firstName} ${lastName}`.trim();
        if (employee.username) return employee.username;
        if (employee.email) return employee.email;

        return 'Unknown Employee';
    }, []);

    const getEmployeeId = useCallback((employee) => {
        if (!employee) return '';
        return employee.employee_id || employee.emp_id || employee.id || employee.user_id || '';
    }, []);

    // Optimized data fetching functions
    const fetchSignatoryLayers = useCallback(async (policyId = null) => {
        try {
            updateLoadingState('signatories', true);
            let url = `${API_BASE_URL}/api/service_leave_management/signatory-layers/fetch-all/`;
            if (policyId) {
                url += `?policy_id=${policyId}`;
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
                const layers = Array.isArray(data) ? data : (data.results || data.data || []);
                setSignatoryLayers(layers);
                console.log('Signatory layers fetched:', layers.length);
            } else {
                console.error('Failed to fetch signatory layers:', response.status, response.statusText);
                setSignatoryLayers([]);
                if (response.status !== 401) {
                    showAlert('Failed to fetch signatory layers', 'danger');
                }
            }
        } catch (error) {
            console.error('Error fetching signatory layers:', error);
            setSignatoryLayers([]);
            showAlert('Error connecting to server', 'danger');
        } finally {
            updateLoadingState('signatories', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchLeavePolicies = useCallback(async () => {
        if (policiesCache.current) {
            setLeavePolicies(policiesCache.current);
            return;
        }

        try {
            updateLoadingState('policies', true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const policies = Array.isArray(data) ? data : (data.results || data.data || []);
                policiesCache.current = policies;
                setLeavePolicies(policies);
                console.log('Leave policies fetched:', policies.length);
            } else {
                console.error('Failed to fetch leave policies:', response.status);
                setLeavePolicies([]);
            }
        } catch (error) {
            console.error('Error fetching leave policies:', error);
            setLeavePolicies([]);
        } finally {
            updateLoadingState('policies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

    const fetchDepartments = useCallback(async () => {
        if (departmentsCache.current) {
            setDepartments(departmentsCache.current);
            return;
        }

        try {
            updateLoadingState('departments', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const departments = Array.isArray(data) ? data : (data.results || data.data || []);
                departmentsCache.current = departments;
                setDepartments(departments);
                console.log('Departments fetched:', departments.length);
            } else {
                console.error('Failed to fetch departments:', response.status);
                setDepartments([]);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            setDepartments([]);
        } finally {
            updateLoadingState('departments', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

    const fetchEmployees = useCallback(async () => {
        if (employeesCache.current) {
            setEmployees(employeesCache.current);
            return;
        }

        try {
            updateLoadingState('employees', true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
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
                } else if (data.employees && Array.isArray(data.employees)) {
                    employees = data.employees;
                } else if (data.employee_list && Array.isArray(data.employee_list)) {
                    employees = data.employee_list;
                }
                employeesCache.current = employees;
                setEmployees(employees);
                console.log('Employees fetched:', employees.length);
            } else {
                console.error('Failed to fetch employees:', response.status);
                setEmployees([]);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            setEmployees([]);
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

    const fetchCompanies = useCallback(async () => {
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return;
        }

        try {
            updateLoadingState('companies', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const companies = Array.isArray(data) ? data : (data.results || data.data || []);
                companiesCache.current = companies;
                setCompanies(companies);
                console.log('Companies fetched:', companies.length);
            } else {
                console.error('Failed to fetch companies:', response.status);
                setCompanies([]);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            setCompanies([]);
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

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
                fetchLeavePolicies(),
                fetchDepartments(),
                fetchEmployees(),
                fetchCompanies()
            ]);

            // Then fetch signatory layers
            await fetchSignatoryLayers();

            console.log('Initial data fetch completed successfully');
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchLeavePolicies, fetchDepartments, fetchEmployees, fetchCompanies, fetchSignatoryLayers, updateLoadingState, showAlert]);

    // Fetch data when token is available
    useEffect(() => {
        if (API_TOKEN && !permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (API_TOKEN && !permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission, skipping data load');
            updateLoadingState('initial', false);
        } else if (!API_TOKEN) {
            updateLoadingState('initial', false);
        }
    }, [API_TOKEN, fetchInitialData, permissionsLoading, uiPermissions.canView]);

    // API Functions
    const createSignatoryLayer = async (layerData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(layerData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to create signatory layer (${response.status}): ${errorText}`);
        }

        return response.json();
    };

    const updateSignatoryLayer = async (layerId, layerData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${layerId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(layerData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to update signatory layer (${response.status}): ${errorText}`);
        }

        return response.json();
    };

    const deleteSignatoryLayer = async (layerId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${layerId}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to delete signatory layer (${response.status}): ${errorText}`);
        }

        return true;
    };

    const validateTab = (tabKey, currentFormData = formData) => {
        switch (tabKey) {
            case 'basic':
                return !!(
                    currentFormData.company_leave_policy &&
                    currentFormData.signatory_layer &&
                    currentFormData.signatory_layer >= 1
                );
            case 'details':
                return !!(
                    currentFormData.signatory_department &&
                    currentFormData.signatory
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

    const resetForm = () => {
        setFormData({
            company_leave_policy: '',
            signatory_layer: 1,
            signatory_department: '',
            signatory: ''
        });
        setFormErrors({});
        setSelectedSignatory(null);
        setFormEmployeeSearchTerm('');
        setShowFormEmployeeDropdown(false);
        setFormDepartmentSearchTerm('');
        setShowFormDepartmentDropdown(false);
        setTabValidationState({
            basic: false,
            details: false
        });
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company_leave_policy) {
            errors.company_leave_policy = 'Leave policy is required';
        }

        const layerValue = formData.signatory_layer === '' ? 1 : formData.signatory_layer;
        if (!layerValue || layerValue < 1) {
            errors.signatory_layer = 'Signatory layer must be at least 1';
        }

        if (!formData.signatory_department) {
            errors.signatory_department = 'Signatory department is required';
        }

        if (!formData.signatory) {
            errors.signatory = 'Signatory employee is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (signatory) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }
        setSelectedSignatory(signatory);
        const newFormData = {
            company_leave_policy: signatory.company_leave_policy || '',
            signatory_layer: signatory.signatory_layer || 1,
            signatory_department: signatory.signatory_department || '',
            signatory: signatory.signatory || ''
        };
        setFormData(newFormData);
        setFormErrors({});

        // Set search terms for edit mode
        const employee = getEmployeeById(signatory.signatory);
        const department = getDepartmentById(signatory.signatory_department);
        setFormEmployeeSearchTerm(getEmployeeDisplayName(employee));
        setFormDepartmentSearchTerm(department?.name || '');

        updateTabValidationState(newFormData);
        setShowEditModal(true);
    };

    const handleViewClick = (signatory) => {
        setSelectedSignatory(signatory);
        setShowViewModal(true);
    };

    const handleDeleteClick = (signatory) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }
        setSelectedSignatory(signatory);
        setShowDeleteModal(true);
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
        const { name, value, type, checked } = e.target;

        const newFormData = {
            ...formData,
            [name]: type === 'checkbox' ? checked : type === 'number' ? (value === '' ? '' : parseInt(value) || '') : value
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

    const handleAddSubmit = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const submitData = {
                ...formData,
                signatory_layer: formData.signatory_layer === '' ? 1 : formData.signatory_layer
            };
            await createSignatoryLayer(submitData);
            setShowAddModal(false);
            resetForm();
            await fetchSignatoryLayers();
            showAlert('Signatory layer created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const submitData = {
                ...formData,
                signatory_layer: formData.signatory_layer === '' ? 1 : formData.signatory_layer
            };
            await updateSignatoryLayer(selectedSignatory.id, submitData);
            setShowEditModal(false);
            resetForm();
            await fetchSignatoryLayers();
            showAlert('Signatory layer updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }
        setSubmitLoading(true);
        try {
            await deleteSignatoryLayer(selectedSignatory.id);
            setShowDeleteModal(false);
            await fetchSignatoryLayers();
            showAlert('Signatory layer deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedSignatory(null);
        }
    };

    // Filtered employees for form dropdown
    const filteredFormEmployees = useMemo(() => {
        return employees.filter(employee => {
            const fullName = getEmployeeDisplayName(employee).toLowerCase();
            const employeeId = getEmployeeId(employee).toString().toLowerCase();
            const searchLower = formEmployeeSearchTerm.toLowerCase();
            return fullName.includes(searchLower) || employeeId.includes(searchLower);
        });
    }, [employees, formEmployeeSearchTerm, getEmployeeDisplayName, getEmployeeId]);

    // Filtered departments for form dropdown
    const filteredFormDepartments = useMemo(() => {
        return departments.filter(department => {
            const name = (department.name || '').toLowerCase();
            const company = getCompanyById(department.company || department.company_id);
            const companyName = (company?.name || '').toLowerCase();
            const searchLower = formDepartmentSearchTerm.toLowerCase();
            return name.includes(searchLower) || companyName.includes(searchLower);
        });
    }, [departments, formDepartmentSearchTerm, getCompanyById]);

    // Handle employee selection for form
    const handleFormEmployeeSelect = (employee) => {
        const employeeId = getEmployeeId(employee);
        const employeeName = getEmployeeDisplayName(employee);

        const newFormData = {
            ...formData,
            signatory: employeeId
        };
        setFormData(newFormData);
        setFormEmployeeSearchTerm(employeeName);
        setShowFormEmployeeDropdown(false);

        // Clear error and update validation
        if (formErrors.signatory) {
            setFormErrors(prev => ({ ...prev, signatory: '' }));
        }
        updateTabValidationState(newFormData);
    };

    // Handle department selection for form
    const handleFormDepartmentSelect = (department) => {
        const departmentId = department.id || department.department_id;
        const departmentName = department.name;

        const newFormData = {
            ...formData,
            signatory_department: departmentId
        };
        setFormData(newFormData);
        setFormDepartmentSearchTerm(departmentName);
        setShowFormDepartmentDropdown(false);

        // Clear error and update validation
        if (formErrors.signatory_department) {
            setFormErrors(prev => ({ ...prev, signatory_department: '' }));
        }
        updateTabValidationState(newFormData);
    };

    // Clear form employee selection
    const clearFormEmployee = () => {
        const newFormData = { ...formData, signatory: '' };
        setFormData(newFormData);
        setFormEmployeeSearchTerm('');
        setShowFormEmployeeDropdown(false);
        updateTabValidationState(newFormData);
    };

    // Clear form department selection
    const clearFormDepartment = () => {
        const newFormData = { ...formData, signatory_department: '' };
        setFormData(newFormData);
        setFormDepartmentSearchTerm('');
        setShowFormDepartmentDropdown(false);
        updateTabValidationState(newFormData);
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const layers = [...new Set(signatoryLayers.map(layer => layer.signatory_layer).filter(Boolean))];
        return { layers };
    }, [signatoryLayers]);

    // Filter and search
    const filteredSignatoryLayers = useMemo(() => {
        return signatoryLayers.filter(layer => {
            const leavePolicy = getLeavePolicyById(layer.company_leave_policy);
            const department = getDepartmentById(layer.signatory_department);
            const employee = getEmployeeById(layer.signatory);

            const matchesSearch = searchTerm === '' ||
                leavePolicy?.leave_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                department?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                getEmployeeDisplayName(employee)?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesPolicy = policyFilter === '' || layer.company_leave_policy == policyFilter;
            const matchesDepartment = departmentFilter === '' || layer.signatory_department == departmentFilter;
            const matchesLayer = layerFilter === '' || layer.signatory_layer.toString() === layerFilter;

            return matchesSearch && matchesPolicy && matchesDepartment && matchesLayer;
        });
    }, [signatoryLayers, searchTerm, policyFilter, departmentFilter, layerFilter, getLeavePolicyById, getDepartmentById, getEmployeeById, getEmployeeDisplayName]);

    // Pagination
    const totalPages = Math.ceil(filteredSignatoryLayers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSignatoryLayers = filteredSignatoryLayers.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, policyFilter, departmentFilter, layerFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setPolicyFilter('');
        setDepartmentFilter('');
        setLayerFilter('');
        setCurrentPage(1);
    };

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
                            {!tabValidationState.details && <li className="text-danger fs-12">• Signatory Details incomplete</li>}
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
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />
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
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />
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
                                    <Badge bg={loadingStates.policies ? 'primary' : 'success'}>
                                        Policies {loadingStates.policies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.departments ? 'primary' : 'success'}>
                                        Departments {loadingStates.departments ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.signatories ? 'primary' : 'success'}>
                                        Signatories {loadingStates.signatories ? '...' : '✓'}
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
            <PageTitle subName="Leave Management" title="Leave Signatory Management" />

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
                                <CardTitle as={'h4'} className="mb-0">Leave Signatory Layers</CardTitle>
                                <div className="d-flex gap-2 align-items-center">
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleAddClick}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Signatory Layer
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
                                        Total: {signatoryLayers.length}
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
                                            placeholder="Search signatory layers..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={policyFilter}
                                        onChange={(e) => setPolicyFilter(e.target.value)}
                                    >
                                        <option value="">All Policies</option>
                                        {leavePolicies.map(policy => (
                                            <option key={policy.id} value={policy.id}>
                                                {policy.leave_type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={departmentFilter}
                                        onChange={(e) => setDepartmentFilter(e.target.value)}
                                    >
                                        <option value="">All Departments</option>
                                        {departments.map(department => {
                                            const company = getCompanyById(department.company || department.company_id);
                                            return (
                                                <option key={department.id} value={department.id}>
                                                    {department.name} - {company?.name || 'Unknown Company'}
                                                </option>
                                            );
                                        })}
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <Form.Select
                                        value={layerFilter}
                                        onChange={(e) => setLayerFilter(e.target.value)}
                                    >
                                        <option value="">All Layers</option>
                                        {filterOptions.layers.map(layer => (
                                            <option key={layer} value={layer}>
                                                Layer {layer}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Button
                                        variant="outline-secondary"
                                        className="w-100"
                                        onClick={clearFilters}
                                        disabled={!searchTerm && !policyFilter && !departmentFilter && !layerFilter}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Clear Filters
                                    </Button>
                                </Col>
                            </Row>

                            {/* Enhanced Filter Summary */}
                            {(searchTerm || policyFilter || departmentFilter || layerFilter) && (
                                <div className="mt-3">
                                    <small className="text-muted">
                                        Showing {filteredSignatoryLayers.length} of {signatoryLayers.length} signatory layers
                                        {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                        {policyFilter && <span className="ms-1">• Policy: {getLeavePolicyById(policyFilter)?.leave_type}</span>}
                                        {departmentFilter && <span className="ms-1">• Department: {getDepartmentById(departmentFilter)?.name} ({getCompanyById(getDepartmentById(departmentFilter)?.company || getDepartmentById(departmentFilter)?.company_id)?.name || 'Unknown Company'})</span>}
                                        {layerFilter && <span className="ms-1">• Layer: {layerFilter}</span>}
                                    </small>
                                </div>
                            )}
                        </CardHeader>

                        <CardBody className="p-0">
                            {currentSignatoryLayers.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:people-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Signatory Layers Found</h5>
                                    <p className="text-muted mb-3">
                                        {!API_TOKEN ? (
                                            "Please ensure you're logged in to view signatory layers"
                                        ) : filteredSignatoryLayers.length === 0 && signatoryLayers.length > 0 ? (
                                            "Try adjusting your search or filter criteria"
                                        ) : (
                                            "Get started by adding your first signatory layer"
                                        )}
                                    </p>
                                    {API_TOKEN && (
                                        filteredSignatoryLayers.length === 0 && signatoryLayers.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Signatory Layer
                                                    </Button>
                                                )}
                                            </>
                                        )
                                    )}
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>#</th>
                                                <th>Leave Policy</th>
                                                <th>Layer</th>
                                                <th>Department</th>
                                                <th>Signatory</th>
                                                <th>Company</th>
                                                <th style={{ width: '150px' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentSignatoryLayers.map((layer, idx) => {
                                                const leavePolicy = getLeavePolicyById(layer.company_leave_policy);
                                                const department = getDepartmentById(layer.signatory_department);
                                                const employee = getEmployeeById(layer.signatory);
                                                const company = leavePolicy ? getCompanyById(leavePolicy.company) : null;

                                                return (
                                                    <tr key={layer.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon
                                                                        icon="solar:document-text-broken"
                                                                        className="text-info fs-18"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {leavePolicy?.leave_type || 'Unknown Policy'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-12">
                                                                Layer {layer.signatory_layer}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <span className="text-dark fw-medium">
                                                                    {department?.name || 'Unknown Department'}
                                                                </span>
                                                                <div className="small text-muted">
                                                                    {getCompanyById(department?.company || department?.company_id)?.name || 'Unknown Company'}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-success fs-12" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-13">
                                                                        {getEmployeeDisplayName(employee)}
                                                                    </span>
                                                                    {getEmployeeId(employee) && (
                                                                        <div className="small text-muted">
                                                                            ID: {getEmployeeId(employee)}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {company?.name || 'Unknown Company'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Signatory Layer"
                                                                    onClick={() => handleViewClick(layer)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Signatory Layer"
                                                                        onClick={() => handleEditClick(layer)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Signatory Layer"
                                                                        onClick={() => handleDeleteClick(layer)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="align-middle fs-16" />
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredSignatoryLayers.length)} of {filteredSignatoryLayers.length} signatory layers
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

            {/* Add Signatory Layer Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                        Add New Signatory Layer
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Tabs defaultActiveKey="basic" className="mb-3">
                        <Tab eventKey="basic" title="Basic Information">
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="company_leave_policy"
                                                value={formData.company_leave_policy}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.company_leave_policy}
                                            >
                                                <option value="">Select Leave Policy</option>
                                                {leavePolicies.map(policy => {
                                                    const company = getCompanyById(policy.company);
                                                    return (
                                                        <option key={policy.id} value={policy.id}>
                                                            {company?.name} - {policy.leave_type}
                                                        </option>
                                                    );
                                                })}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.company_leave_policy}
                                            </Form.Control.Feedback>
                                            {formData.company_leave_policy && (
                                                <Form.Text className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getLeavePolicyById(formData.company_leave_policy)?.leave_type} (ID: {formData.company_leave_policy})
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Layer <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="signatory_layer"
                                                value={formData.signatory_layer}
                                                onChange={handleInputChange}
                                                min="1"
                                                placeholder="Enter layer number (default: 1)"
                                                isInvalid={!!formErrors.signatory_layer}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.signatory_layer}
                                            </Form.Control.Feedback>
                                            <Form.Text className="text-muted">
                                                Higher numbers indicate higher approval layers
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        </Tab>

                        <Tab eventKey="details" title="Signatory Details">
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Department <span className="text-danger">*</span></Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select department..."
                                                        value={formDepartmentSearchTerm}
                                                        onChange={(e) => {
                                                            setFormDepartmentSearchTerm(e.target.value);
                                                            setShowFormDepartmentDropdown(true);
                                                            if (!e.target.value) {
                                                                clearFormDepartment();
                                                            }
                                                        }}
                                                        onFocus={() => setShowFormDepartmentDropdown(true)}
                                                        isInvalid={!!formErrors.signatory_department}
                                                        className="pe-4"
                                                    />
                                                    {formData.signatory_department && (
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="position-absolute top-50 end-0 translate-middle-y border-0 p-1 z-3"
                                                            style={{ right: '8px' }}
                                                            onClick={clearFormDepartment}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-14 text-muted" />
                                                        </Button>
                                                    )}
                                                </InputGroup>

                                                {/* Form Department Dropdown */}
                                                {showFormDepartmentDropdown && (
                                                    <>
                                                        <div
                                                            className="position-fixed top-0 start-0 w-100 h-100"
                                                            style={{ zIndex: 1040 }}
                                                            onClick={() => setShowFormDepartmentDropdown(false)}
                                                        />
                                                        <div
                                                            className="position-absolute w-100 bg-white border rounded shadow-lg mt-1"
                                                            style={{ maxHeight: '200px', overflowY: 'auto', zIndex: 1041 }}
                                                        >
                                                            {filteredFormDepartments.length === 0 ? (
                                                                <div className="p-3 text-muted text-center">
                                                                    <small>No departments found</small>
                                                                </div>
                                                            ) : (
                                                                filteredFormDepartments.map((department) => {
                                                                    const company = getCompanyById(department.company || department.company_id);
                                                                    return (
                                                                        <div
                                                                            key={department.id}
                                                                            className="d-flex align-items-center p-2 border-bottom cursor-pointer hover-bg-light"
                                                                            style={{ cursor: 'pointer' }}
                                                                            onClick={() => handleFormDepartmentSelect(department)}
                                                                            onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                                            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                                        >
                                                                            <div className="avatar-xs bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                                <IconifyIcon icon="solar:buildings-2-broken" className="text-info fs-12" />
                                                                            </div>
                                                                            <div className="flex-grow-1">
                                                                                <div className="fw-medium fs-13">
                                                                                    {department.name}
                                                                                </div>
                                                                                <div className="text-muted fs-11">
                                                                                    Company: {company?.name || 'Unknown Company'}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.signatory_department}
                                            </Form.Control.Feedback>
                                            {formData.signatory_department && (
                                                <Form.Text className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getDepartmentById(formData.signatory_department)?.name}
                                                    ({getCompanyById(getDepartmentById(formData.signatory_department)?.company || getDepartmentById(formData.signatory_department)?.company_id)?.name || 'Unknown Company'})
                                                    (ID: {formData.signatory_department})
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Employee <span className="text-danger">*</span></Form.Label>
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
                                                        isInvalid={!!formErrors.signatory}
                                                        className="pe-4"
                                                    />
                                                    {formData.signatory && (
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
                                                                        key={getEmployeeId(employee)}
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
                                                                                {getEmployeeDisplayName(employee)}
                                                                            </div>
                                                                            {getEmployeeId(employee) && (
                                                                                <div className="text-muted fs-11">
                                                                                    ID: {getEmployeeId(employee)}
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
                                                {formErrors.signatory}
                                            </Form.Control.Feedback>
                                            {formData.signatory && (
                                                <Form.Text className="text-success">
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Selected: {getEmployeeDisplayName(getEmployeeById(formData.signatory))} (ID: {formData.signatory})
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <div className="bg-light rounded-3 p-3">
                                    <h6 className="mb-2">Signatory Summary</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Leave Policy:</small>
                                            <div>{formData.company_leave_policy ? getLeavePolicyById(formData.company_leave_policy)?.leave_type : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Layer:</small>
                                            <div>Layer {formData.signatory_layer}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Department:</small>
                                            <div>
                                                {formData.signatory_department ? (
                                                    <>
                                                        {getDepartmentById(formData.signatory_department)?.name}
                                                        <small className="text-muted d-block">
                                                            {getCompanyById(getDepartmentById(formData.signatory_department)?.company || getDepartmentById(formData.signatory_department)?.company_id)?.name || 'Unknown Company'}
                                                        </small>
                                                    </>
                                                ) : 'Not selected'}
                                            </div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Employee:</small>
                                            <div>{formData.signatory ? getEmployeeDisplayName(getEmployeeById(formData.signatory)) : 'Not selected'}</div>
                                        </div>
                                    </div>
                                </div>
                            </Form>
                        </Tab>
                    </Tabs>
                    <CompletionSummary />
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
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Creating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Create Signatory Layer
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
                        Edit Signatory Layer
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Tabs defaultActiveKey="basic" className="mb-3">
                        <Tab eventKey="basic" title={
                            <TabHeader
                                eventKey="basic"
                                isValid={tabValidationState.basic}
                                hasError={!!(formErrors.company_leave_policy || formErrors.signatory_layer)}
                            >
                                Basic Information
                            </TabHeader>
                        }>
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="company_leave_policy"
                                                value={formData.company_leave_policy}
                                                onChange={handleInputChange}
                                                isInvalid={!!formErrors.company_leave_policy}
                                            >
                                                <option value="">Select Leave Policy</option>
                                                {leavePolicies.map(policy => {
                                                    const company = getCompanyById(policy.company);
                                                    return (
                                                        <option key={policy.id} value={policy.id}>
                                                            {company?.name} - {policy.leave_type}
                                                        </option>
                                                    );
                                                })}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.company_leave_policy}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Layer <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="signatory_layer"
                                                value={formData.signatory_layer}
                                                onChange={handleInputChange}
                                                min="1"
                                                placeholder="Enter layer number (default: 1)"
                                                isInvalid={!!formErrors.signatory_layer}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.signatory_layer}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        </Tab>

                        <Tab eventKey="details" title={
                            <TabHeader
                                eventKey="details"
                                isValid={tabValidationState.details}
                                hasError={!!(formErrors.signatory_department || formErrors.signatory)}
                            >
                                Signatory Details
                            </TabHeader>
                        }>
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Department <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={formDepartmentSearchTerm}
                                                disabled
                                                className="bg-light"
                                            />
                                            <Form.Text className="text-muted">
                                                Department information can be changed by selecting a new one
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Signatory Employee <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={formEmployeeSearchTerm}
                                                disabled
                                                className="bg-light"
                                            />
                                            <Form.Text className="text-muted">
                                                Employee information can be changed by selecting a new one
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <div className="bg-light rounded-3 p-3">
                                    <h6 className="mb-2">Signatory Summary</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Leave Policy:</small>
                                            <div>{formData.company_leave_policy ? getLeavePolicyById(formData.company_leave_policy)?.leave_type : 'Not selected'}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted d-block mb-1">Layer:</small>
                                            <div>Layer {formData.signatory_layer}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Department:</small>
                                            <div>
                                                {formData.signatory_department ? (
                                                    <>
                                                        {getDepartmentById(formData.signatory_department)?.name}
                                                        <small className="text-muted d-block">
                                                            {getCompanyById(getDepartmentById(formData.signatory_department)?.company || getDepartmentById(formData.signatory_department)?.company_id)?.name || 'Unknown Company'}
                                                        </small>
                                                    </>
                                                ) : 'Not selected'}
                                            </div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted d-block mb-1">Employee:</small>
                                            <div>{formData.signatory ? getEmployeeDisplayName(getEmployeeById(formData.signatory)) : 'Not selected'}</div>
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
                                Update Signatory Layer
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
                        Signatory Layer Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedSignatory && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon
                                        icon="solar:people-broken"
                                        className="text-info fs-48"
                                    />
                                </div>
                                <h4 className="mb-1">Layer {selectedSignatory.signatory_layer}</h4>
                                <p className="text-muted mb-0">
                                    {getLeavePolicyById(selectedSignatory.company_leave_policy)?.leave_type || 'Unknown Policy'}
                                </p>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Leave Policy</label>
                                        <p className="text-muted mb-0">
                                            {getLeavePolicyById(selectedSignatory.company_leave_policy)?.leave_type || 'Unknown Policy'}
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Signatory Layer</label>
                                        <p className="mb-0">
                                            <Badge bg="primary" className="fs-12">Layer {selectedSignatory.signatory_layer}</Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Department</label>
                                        <p className="text-muted mb-0">
                                            {getDepartmentById(selectedSignatory.signatory_department)?.name || 'Unknown Department'}
                                            <br />
                                            <small className="text-muted">
                                                Company: {getCompanyById(getDepartmentById(selectedSignatory.signatory_department)?.company || getDepartmentById(selectedSignatory.signatory_department)?.company_id)?.name || 'Unknown Company'}
                                            </small>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Signatory Employee</label>
                                        <p className="text-muted mb-0">
                                            {getEmployeeDisplayName(getEmployeeById(selectedSignatory.signatory))}
                                            {getEmployeeId(getEmployeeById(selectedSignatory.signatory)) &&
                                                ` (${getEmployeeId(getEmployeeById(selectedSignatory.signatory))})`
                                            }
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            <div className="mb-3">
                                <label className="form-label fw-semibold">Company</label>
                                <p className="text-muted mb-0">
                                    {(() => {
                                        const leavePolicy = getLeavePolicyById(selectedSignatory.company_leave_policy);
                                        const company = leavePolicy ? getCompanyById(leavePolicy.company) : null;
                                        return company?.name || 'Unknown Company';
                                    })()}
                                </p>
                            </div>

                            {(selectedSignatory.created_at || selectedSignatory.updated_at) && (
                                <Row>
                                    {selectedSignatory.created_at && (
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Created</label>
                                                <p className="text-muted mb-0">{formatDate(selectedSignatory.created_at)}</p>
                                            </div>
                                        </Col>
                                    )}
                                    {selectedSignatory.updated_at && (
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Last Updated</label>
                                                <p className="text-muted mb-0">{formatDate(selectedSignatory.updated_at)}</p>
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                        Close
                    </Button>
                    {uiPermissions.canUpdate && (
                        <Button
                            variant="primary"
                            onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedSignatory);
                            }}
                        >
                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                            Edit Signatory Layer
                        </Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        Confirm Delete
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedSignatory && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon
                                        icon="solar:trash-bin-minimalistic-broken"
                                        className="text-danger fs-48"
                                    />
                                </div>
                                <h5 className="mb-1">Delete Signatory Layer</h5>
                                <p className="text-muted mb-0">
                                    This action cannot be undone
                                </p>
                            </div>

                            <div className="bg-light p-3 rounded mb-3">
                                <div className="text-center">
                                    <h6 className="mb-1">
                                        {getLeavePolicyById(selectedSignatory.company_leave_policy)?.leave_type} - Layer {selectedSignatory.signatory_layer}
                                    </h6>
                                    <p className="text-muted mb-0">
                                        {getDepartmentById(selectedSignatory.signatory_department)?.name}
                                        ({getCompanyById(getDepartmentById(selectedSignatory.signatory_department)?.company || getDepartmentById(selectedSignatory.signatory_department)?.company_id)?.name || 'Unknown Company'}) •
                                        {getEmployeeDisplayName(getEmployeeById(selectedSignatory.signatory))}
                                    </p>
                                </div>
                            </div>

                            <Alert variant="warning" className="mb-0">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                Are you sure you want to delete this signatory layer? This action cannot be undone.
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
                                <div className="spinner-border spinner-border-sm me-2" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                Deleting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                Delete Signatory Layer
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

export default LeaveSignatoryComponent;