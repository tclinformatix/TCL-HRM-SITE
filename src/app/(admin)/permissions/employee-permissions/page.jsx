'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Spinner, Accordion,
    Table, OverlayTrigger, Tooltip, Dropdown
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';
import useUrlFilter from '@/hooks/useUrlFilter';

const EmployeePermissionPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const patchUrl = useUrlFilter();

    const {
        permissions: pagePermissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-permissions', ['view', 'create', 'delete', 'location-permission']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canDelete: hasPermission('delete'),
        canAddLocationPermission: hasPermission('location-permission'),
        canManage: hasAnyPermission(['create', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Cache refs for API data
    const companiesCache = useRef(null);
    const departmentsCache = useRef(null);
    const locationsCache = useRef(null);
    const employeesCache = useRef(null);
    const featuresCache = useRef(null);
    const actionsCache = useRef(null);
    const permissionsCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        companies: false,
        departments: false,
        locations: false,
        employees: false,
        features: false,
        actions: false,
        permissions: false,
        userPermissions: false,
        userExtendedPermissions: false, // Add this line
        saving: false,
        savingExtended: false // Add this line
    });

    // Data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [features, setFeatures] = useState([]);
    const [actions, setActions] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [userPermissions, setUserPermissions] = useState([]);

    // Filter states
    const [selectedCompany, setSelectedCompany] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('company') || '';
        }
        return '';
    });
    const [selectedLocation, setSelectedLocation] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('location') || '';
        }
        return '';
    });
    const [selectedDepartment, setSelectedDepartment] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('department') || '';
        }
        return '';
    });
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('search') || '';
        }
        return '';
    });

    // UI states
    const [expandedFeatures, setExpandedFeatures] = useState(new Set());
    const [selectedPermissions, setSelectedPermissions] = useState(new Set());
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [showEmployeeList, setShowEmployeeList] = useState(true);

    // Modal states
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showRemoveModal, setShowRemoveModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [permissionsToRemove, setPermissionsToRemove] = useState([]);

    // Feature search and filtering
    const [featureSearchTerm, setFeatureSearchTerm] = useState('');
    const [permissionFilter, setPermissionFilter] = useState('all'); // all, granted, denied, none

    // Filtered data
    const filteredLocations = useMemo(() => {
        if (!selectedCompany) return [];
        return locations.filter(loc => loc.company.toString() === selectedCompany);
    }, [selectedCompany, locations]);

    const filteredDepartments = useMemo(() => {
        if (!selectedLocation) return [];
        return departments.filter(dept => dept.location.toString() === selectedLocation);
    }, [selectedLocation, departments]);

    const filteredEmployees = useMemo(() => {
        if (!selectedCompany) return [];
        let filtered = employees.filter(emp =>
            emp.company_id && emp.company_id.toString() === selectedCompany
        );

        if (selectedLocation) {
            filtered = filtered.filter(emp =>
                emp.location_id && emp.location_id.toString() === selectedLocation
            );
        }

        if (selectedDepartment) {
            filtered = filtered.filter(emp =>
                emp.department_id && emp.department_id.toString() === selectedDepartment
            );
        }

        if (employeeSearchTerm.trim()) {
            const searchLower = employeeSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(emp =>
                (emp.full_name && emp.full_name.toLowerCase().includes(searchLower)) ||
                (emp.employee_id && emp.employee_id.toLowerCase().includes(searchLower)) ||
                (emp.email && emp.email.toLowerCase().includes(searchLower)) ||
                (emp.formatted_name && emp.formatted_name.toLowerCase().includes(searchLower))
            );
        }

        return filtered;
    }, [selectedCompany, selectedLocation, selectedDepartment, employees, employeeSearchTerm]);

    // Extended permissions states
    const [userExtendedPermissions, setUserExtendedPermissions] = useState([]);
    const [selectedCompanies, setSelectedCompanies] = useState(new Set());
    const [selectedLocations, setSelectedLocations] = useState(new Set());
    const [expandedCompaniesForAccess, setExpandedCompaniesForAccess] = useState(new Set());
    const [extendedPermissionsError, setExtendedPermissionsError] = useState(null);
    const [companiesToRemove, setCompaniesToRemove] = useState(new Set());
    const [locationsToRemove, setLocationsToRemove] = useState(new Set());
    const [showCompanyAccessModal, setShowCompanyAccessModal] = useState(false);
    const [modalAlert, setModalAlert] = useState({ show: false, message: '', type: '' });

    // ADD modal-specific alert function
    const showModalAlert = useCallback((message, type) => {
        setModalAlert({ show: true, message, type });
        setTimeout(() => setModalAlert({ show: false, message: '', type: '' }), 5000);
    }, []);


    // Utility functions
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
    const fetchCompanies = useCallback(async () => {
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return companiesCache.current;
        }

        try {
            updateLoadingState('companies', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                companiesCache.current = data;
                setCompanies(data);
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            return [];
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchDepartments = useCallback(async () => {
        if (departmentsCache.current) {
            setDepartments(departmentsCache.current);
            return departmentsCache.current;
        }

        try {
            updateLoadingState('departments', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                departmentsCache.current = data;
                setDepartments(data);
                return data;
            }
            throw new Error('Failed to fetch departments');
        } catch (error) {
            // console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
            return [];
        } finally {
            updateLoadingState('departments', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchLocations = useCallback(async () => {
        if (locationsCache.current) {
            setLocations(locationsCache.current);
            return locationsCache.current;
        }

        try {
            updateLoadingState('locations', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                locationsCache.current = data;
                setLocations(data);
                return data;
            }
            throw new Error('Failed to fetch locations');
        } catch (error) {
            // console.error('Error fetching locations:', error);
            showAlert('Failed to load locations', 'danger');
            return [];
        } finally {
            updateLoadingState('locations', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            updateLoadingState('employees', true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                // Updated mapping to match actual API response structure
                const employeeData = data.map((emp, index) => ({
                    id: emp.employee_id || index, // Use employee_id as unique identifier
                    employee_id: emp.employee_id,
                    full_name: emp.employee_full_name,
                    email: emp.email || '', // Add email if available in your API
                    department_id: emp.employee_department,
                    location_id: emp.employee_working_location, // or employee_appointment_location
                    company_id: emp.employee_company,
                    is_active: emp.employee_status === 'Active',
                    // Additional fields you might want to keep
                    formatted_name: emp.employee_formatted_name,
                    company_name: emp.employee_company_name,
                    department_name: emp.employee_department_name,
                    designation_name: emp.employee_designation_name,
                    photo_url: emp.employee_photo_url,
                    first_name: emp.employee_first_name,
                    middle_name: emp.employee_middle_name,
                    last_name: emp.employee_last_name,
                    status: emp.employee_status,
                    joining_date: emp.employee_joining_date,
                    hiring_date: emp.employee_hiring_date,
                    termination_date: emp.employee_termination_date
                }));
                setEmployees(employeeData);
                return employeeData;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            // Remove or update mock fallback data to match new structure
            const mockEmployees = [];
            setEmployees(mockEmployees);
            return mockEmployees;
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchFeatures = useCallback(async () => {
        if (featuresCache.current) {
            setFeatures(featuresCache.current);
            return featuresCache.current;
        }

        try {
            updateLoadingState('features', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/feature/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                featuresCache.current = data;
                setFeatures(data);
                return data;
            }
            throw new Error('Failed to fetch features');
        } catch (error) {
            // console.error('Error fetching features:', error);
            showAlert('Failed to load features', 'danger');
            return [];
        } finally {
            updateLoadingState('features', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchActions = useCallback(async () => {
        if (actionsCache.current) {
            setActions(actionsCache.current);
            return actionsCache.current;
        }

        try {
            updateLoadingState('actions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/action/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                actionsCache.current = data;
                setActions(data);
                return data;
            }
            throw new Error('Failed to fetch actions');
        } catch (error) {
            // console.error('Error fetching actions:', error);
            showAlert('Failed to load actions', 'danger');
            return [];
        } finally {
            updateLoadingState('actions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchPermissions = useCallback(async () => {
        if (permissionsCache.current) {
            setPermissions(permissionsCache.current);
            return permissionsCache.current;
        }

        try {
            updateLoadingState('permissions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/permission/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                permissionsCache.current = data;
                setPermissions(data);
                return data;
            }
            throw new Error('Failed to fetch permissions');
        } catch (error) {
            // console.error('Error fetching permissions:', error);
            showAlert('Failed to load permissions', 'danger');
            return [];
        } finally {
            updateLoadingState('permissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchUserPermissions = useCallback(async (employeeId) => {
        if (!employeeId) return;

        try {
            updateLoadingState('userPermissions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/permission-check/user-permissions/${employeeId}/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setUserPermissions(data.permissions || []);
            } else {
                throw new Error('Failed to fetch user permissions');
            }
        } catch (error) {
            // console.error('Error fetching user permissions:', error);
            showAlert('Failed to load user permissions', 'danger');
            setUserPermissions([]);
        } finally {
            updateLoadingState('userPermissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchUserExtendedPermissions = useCallback(async (employeeId) => {
        if (!employeeId) return;

        try {
            updateLoadingState('userExtendedPermissions', true);
            setExtendedPermissionsError(null); // Clear previous errors

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-extended-permission/by-user/${employeeId}/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setUserExtendedPermissions(data || []);

                // Always include employee's working company and location as selected
                const employee = selectedEmployee;
                if (employee) {
                    const workingCompanyId = employee.company_id;
                    const workingLocationId = employee.location_id;

                    // Start with working company and location
                    const companyIds = new Set([workingCompanyId]);
                    const locationIds = new Set([workingLocationId]);

                    // Add existing permissions
                    if (data && data.length > 0) {
                        const extendedPerm = data[0];
                        extendedPerm.companies_detail?.forEach(c => companyIds.add(c.id));
                        extendedPerm.locations_detail?.forEach(l => locationIds.add(l.id));
                    }

                    setSelectedCompanies(companyIds);
                    setSelectedLocations(locationIds);
                }
            } else {
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: Failed to fetch company access settings`;
                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error fetching user extended permissions:', error);
            setExtendedPermissionsError(error.message);

            // Always include employee's working company and location even if fetch fails
            const employee = selectedEmployee;
            if (employee) {
                setSelectedCompanies(new Set([employee.company_id]));
                setSelectedLocations(new Set([employee.location_id]));
            }
            setUserExtendedPermissions([]);
        } finally {
            updateLoadingState('userExtendedPermissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, selectedEmployee]);

    const saveUserExtendedPermissions = useCallback(async () => {
        if (!selectedEmployee || !uiPermissions.canCreate) {
            showModalAlert('You do not have permission to manage company access', 'warning');
            return;
        }

        try {
            updateLoadingState('savingExtended', true);
            setExtendedPermissionsError(null); // Clear previous errors

            const requestData = {
                user_id: selectedEmployee.employee_id,
                company_ids: Array.from(selectedCompanies),
                location_ids: Array.from(selectedLocations)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-extended-permission/assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            if (response.ok) {
                const result = await response.json();
                showModalAlert('Company and location access updated successfully!', 'success');
                fetchUserExtendedPermissions(selectedEmployee.employee_id);
            } else {
                const errorData = await response.json().catch(() => ({}));
                let errorMessage = 'Failed to save company access settings';

                if (response.status === 400) {
                    errorMessage = errorData.error || errorData.message || `HTTP 400: Bad Request - ${JSON.stringify(errorData)}`;
                } else if (response.status === 403) {
                    errorMessage = 'You do not have permission to perform this action';
                } else if (response.status === 404) {
                    errorMessage = 'User or resource not found';
                } else {
                    errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
                }

                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error saving user extended permissions:', error);
            setExtendedPermissionsError(error.message);
            showModalAlert(error.message || 'Failed to save company access settings', 'danger');
        } finally {
            updateLoadingState('savingExtended', false);
        }
    }, [selectedEmployee, selectedCompanies, selectedLocations, API_BASE_URL, API_TOKEN, updateLoadingState, showModalAlert, uiPermissions.canCreate, fetchUserExtendedPermissions]);



    const removeUserExtendedPermissions = useCallback(async () => {
        if (!selectedEmployee || !uiPermissions.canDelete) {
            showModalAlert('You do not have permission to remove company access', 'warning');
            return;
        }

        if (companiesToRemove.size === 0 && locationsToRemove.size === 0) {
            showModalAlert('Please select companies or locations to remove', 'warning');
            return;
        }

        try {
            updateLoadingState('savingExtended', true);
            setExtendedPermissionsError(null);

            const requestData = {
                user_id: selectedEmployee.employee_id,
                company_ids: Array.from(companiesToRemove),
                location_ids: Array.from(locationsToRemove)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-extended-permission/remove/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            if (response.ok) {
                const result = await response.json();
                showModalAlert('Company and location access removed successfully!', 'success');
                setCompaniesToRemove(new Set());
                setLocationsToRemove(new Set());
                fetchUserExtendedPermissions(selectedEmployee.employee_id);
            } else {
                const errorData = await response.json().catch(() => ({}));
                let errorMessage = 'Failed to remove company access settings';

                if (response.status === 400) {
                    errorMessage = errorData.error || errorData.message || `HTTP 400: Bad Request - ${JSON.stringify(errorData)}`;
                } else if (response.status === 403) {
                    errorMessage = 'You do not have permission to perform this action';
                } else if (response.status === 404) {
                    errorMessage = 'User or extended permissions not found';
                } else {
                    errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
                }

                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error removing user extended permissions:', error);
            setExtendedPermissionsError(error.message);
            showModalAlert(error.message || 'Failed to remove company access settings', 'danger');
        } finally {
            updateLoadingState('savingExtended', false);
        }
    }, [selectedEmployee, companiesToRemove, locationsToRemove, API_BASE_URL, API_TOKEN, updateLoadingState, showModalAlert, uiPermissions.canDelete, fetchUserExtendedPermissions]);

    // Initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) return;

        try {
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            await Promise.all([
                fetchCompanies(),
                fetchDepartments(),
                fetchLocations(),
                fetchEmployees(),
                fetchFeatures(),
                fetchActions(),
                fetchPermissions()
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchEmployees, fetchFeatures, fetchActions, fetchPermissions, updateLoadingState, showAlert]);

    // Effect for initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            updateLoadingState('initial', false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView, updateLoadingState]);

    // Auto-select the first company once company choices are loaded
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const urlCompany = params.get('company');
        if (companies && companies.length > 0 && !selectedCompany && !urlCompany) {
            const firstCompanyId = companies[0].id.toString();
            setSelectedCompany(firstCompanyId);
            patchUrl('company', firstCompanyId);
        }
    }, [companies, selectedCompany, patchUrl]);

    //Effect for fectching permissions
    useEffect(() => {
        if (selectedEmployee?.employee_id) {
            fetchUserPermissions(selectedEmployee.employee_id);
            fetchUserExtendedPermissions(selectedEmployee.employee_id);
        } else {
            setUserPermissions([]);
            setUserExtendedPermissions([]);
            setSelectedCompanies(new Set());
            setSelectedLocations(new Set());
            setCompaniesToRemove(new Set());
            setLocationsToRemove(new Set());
            setExtendedPermissionsError(null);
        }
    }, [selectedEmployee, fetchUserPermissions, fetchUserExtendedPermissions]);


    // Sync employee from URL employee_id once employees are loaded
    useEffect(() => {
        if (employees.length > 0 && typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const urlEmployeeId = params.get('employee_id');
            if (urlEmployeeId && (!selectedEmployee || selectedEmployee.employee_id !== urlEmployeeId)) {
                const targetEmp = employees.find(emp => emp.employee_id === urlEmployeeId);
                if (targetEmp) {
                    setSelectedEmployee(targetEmp);
                    setShowEmployeeList(false);
                }
            }
        }
    }, [employees, selectedEmployee]);

    // Helper functions

    // Filter Sync Handlers
    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedLocation('');
        setSelectedDepartment('');
        setSelectedEmployee(null);
        setShowEmployeeList(true);
        patchUrl({ company: val }, ['location', 'department', 'employee_id']);
    };

    const handleLocationChange = (val) => {
        setSelectedLocation(val);
        setSelectedDepartment('');
        setSelectedEmployee(null);
        setShowEmployeeList(true);
        patchUrl({ location: val }, ['department', 'employee_id']);
    };

    const handleDepartmentChange = (val) => {
        setSelectedDepartment(val);
        setSelectedEmployee(null);
        setShowEmployeeList(true);
        patchUrl({ department: val }, ['employee_id']);
    };

    const handleSearchChange = (val) => {
        setEmployeeSearchTerm(val);
        patchUrl('search', val);
    };

    const toggleCompanySelection = useCallback((companyId) => {
        // Don't allow deselecting employee's working company
        if (selectedEmployee && selectedEmployee.company_id === companyId) {
            showModalAlert('Cannot deselect employee\'s working company', 'warning');
            return;
        }

        setExtendedPermissionsError(null); // Clear errors when user makes changes

        setSelectedCompanies(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
                // Remove all locations from this company (except working location)
                const companyLocations = locations.filter(loc => loc.company === companyId);
                companyLocations.forEach(loc => {
                    if (selectedEmployee && selectedEmployee.location_id !== loc.id) {
                        setSelectedLocations(prevLoc => {
                            const newLocSet = new Set(prevLoc);
                            newLocSet.delete(loc.id);
                            return newLocSet;
                        });
                    }
                });
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, [selectedEmployee, locations, showModalAlert]);

    const toggleLocationSelection = useCallback((locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        if (!location) return;

        // Don't allow deselecting employee's working location
        if (selectedEmployee && selectedEmployee.location_id === locationId) {
            showModalAlert('Cannot deselect employee\'s working location', 'warning');
            return;
        }

        setExtendedPermissionsError(null); // Clear errors when user makes changes

        setSelectedLocations(prev => {
            const newSet = new Set(prev);
            if (newSet.has(locationId)) {
                newSet.delete(locationId);
            } else {
                newSet.add(locationId);
                // Auto-select the parent company
                setSelectedCompanies(prevComp => {
                    const newCompSet = new Set(prevComp);
                    newCompSet.add(location.company);
                    return newCompSet;
                });
            }
            return newSet;
        });
    }, [selectedEmployee, locations, showModalAlert]);

    const toggleCompanyExpansionForAccess = useCallback((companyId) => {
        setExpandedCompaniesForAccess(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, []);

    const validateSelectionState = useCallback(() => {
        // Ensure all selected locations have their parent companies selected
        const locationsToUpdate = new Set();
        const companiesToAdd = new Set();

        selectedLocations.forEach(locationId => {
            const location = locations.find(loc => loc.id === locationId);
            if (location && !selectedCompanies.has(location.company)) {
                companiesToAdd.add(location.company);
            }
        });

        if (companiesToAdd.size > 0) {
            setSelectedCompanies(prev => {
                const newSet = new Set(prev);
                companiesToAdd.forEach(companyId => newSet.add(companyId));
                return newSet;
            });
        }
    }, [selectedLocations, selectedCompanies, locations]);

    // Add this useEffect after other useEffects:
    useEffect(() => {
        validateSelectionState();
    }, [selectedLocations, validateSelectionState]);

    const isEmployeeWorkingCompany = useCallback((companyId) => {
        return selectedEmployee && selectedEmployee.company_id === companyId;
    }, [selectedEmployee]);

    const isEmployeeWorkingLocation = useCallback((locationId) => {
        return selectedEmployee && selectedEmployee.location_id === locationId;
    }, [selectedEmployee]);

    const isCompanyCurrentlyAssigned = useCallback((companyId) => {
        if (!userExtendedPermissions.length) return false;
        const extendedPerm = userExtendedPermissions[0];
        return extendedPerm.companies_detail?.some(c => c.id === companyId) || false;
    }, [userExtendedPermissions]);

    const isLocationCurrentlyAssigned = useCallback((locationId) => {
        if (!userExtendedPermissions.length) return false;
        const extendedPerm = userExtendedPermissions[0];
        return extendedPerm.locations_detail?.some(l => l.id === locationId) || false;
    }, [userExtendedPermissions]);

    const toggleCompanyRemoval = useCallback((companyId) => {
        // Don't allow removing employee's working company
        if (selectedEmployee && selectedEmployee.company_id === companyId) {
            showModalAlert('Cannot remove employee\'s working company', 'warning');
            return;
        }

        setExtendedPermissionsError(null);

        setCompaniesToRemove(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, [selectedEmployee, showModalAlert]);

    const toggleLocationRemoval = useCallback((locationId) => {
        // Don't allow removing employee's working location
        if (selectedEmployee && selectedEmployee.location_id === locationId) {
            showModalAlert('Cannot remove employee\'s working location', 'warning');
            return;
        }

        setExtendedPermissionsError(null);

        setLocationsToRemove(prev => {
            const newSet = new Set(prev);
            if (newSet.has(locationId)) {
                newSet.delete(locationId);
            } else {
                newSet.add(locationId);
            }
            return newSet;
        });
    }, [selectedEmployee, showModalAlert]);

    const getFeatureHierarchy = useCallback(() => {
        const rootFeatures = features.filter(feature => !feature.parent_feature);

        const buildHierarchy = (parentFeature) => {
            const children = features.filter(feature => feature.parent_feature === parentFeature.id);
            return {
                ...parentFeature,
                children: children.map(child => buildHierarchy(child))
            };
        };

        return rootFeatures.map(root => buildHierarchy(root));
    }, [features]);

    const getFeaturePermissions = useCallback((featureId) => {
        return permissions.filter(permission =>
            permission.feature === featureId &&
            permission.company?.includes(parseInt(selectedCompany))
        );
    }, [permissions, selectedCompany]);

    const isPermissionAssignedToUser = useCallback((permissionId) => {
        const permission = permissions.find(p => p.id === permissionId);
        if (!permission) return false;

        // Check if user has any of the actions for this permission's feature
        return permission.actions_detail?.some(action => {
            return userPermissions.some(up =>
                up.permission_type === 'GRANT' &&
                up.feature === permission.feature_name &&
                up.action === action.name &&
                up.company_id?.toString() === selectedCompany
            );
        });
    }, [userPermissions, permissions, selectedCompany]);

    const toggleFeatureExpansion = useCallback((featureId) => {
        setExpandedFeatures(prev => {
            const newSet = new Set(prev);
            if (newSet.has(featureId)) {
                newSet.delete(featureId);
            } else {
                newSet.add(featureId);
            }
            return newSet;
        });
    }, []);

    const togglePermissionSelection = useCallback((permissionId) => {
        setSelectedPermissions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(permissionId)) {
                newSet.delete(permissionId);
            } else {
                newSet.add(permissionId);
            }
            return newSet;
        });
    }, []);

    const getFilteredFeatures = useCallback(() => {
        let filtered = features;

        if (featureSearchTerm.trim()) {
            const searchLower = featureSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(feature =>
                feature.name?.toLowerCase().includes(searchLower) ||
                feature.description?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [features, featureSearchTerm]);

    const shouldShowFeature = useCallback((feature) => {
        if (permissionFilter === 'all') return true;

        const featurePermissions = getFeaturePermissions(feature.id);
        if (featurePermissions.length === 0) return permissionFilter === 'none';

        let hasGranted = false;
        let hasDenied = false;
        let hasNone = false;

        featurePermissions.forEach(permission => {
            permission.actions_detail?.forEach(action => {
                const hasUserPermission = userPermissions.some(up =>
                    up.feature === permission.feature_name &&
                    up.action === action.name &&
                    up.company_id?.toString() === selectedCompany
                );

                if (hasUserPermission) {
                    const userPerm = userPermissions.find(up =>
                        up.feature === permission.feature_name &&
                        up.action === action.name &&
                        up.company_id?.toString() === selectedCompany
                    );
                    if (userPerm?.permission_type === 'GRANT') {
                        hasGranted = true;
                    } else if (userPerm?.permission_type === 'DENY') {
                        hasDenied = true;
                    }
                } else {
                    hasNone = true;
                }
            });
        });

        switch (permissionFilter) {
            case 'granted': return hasGranted;
            case 'denied': return hasDenied;
            case 'none': return hasNone && !hasGranted && !hasDenied;
            default: return true;
        }
    }, [permissionFilter, getFeaturePermissions, userPermissions, selectedCompany]);

    const getAssignedPermissionIds = useCallback(() => {
        return permissions
            .filter(permission => {
                return permission.actions_detail?.some(action => {
                    return userPermissions.some(up =>
                        up.permission_type === 'GRANT' &&
                        up.feature === permission.feature_name &&
                        up.action === action.name &&
                        up.company_id.toString() === selectedCompany
                    );
                });
            })
            .map(p => p.id);
    }, [userPermissions, permissions, selectedCompany]);

    const clearFilters = () => {
        const defaultCompany = companies && companies.length > 0 ? companies[0].id.toString() : '';
        setSelectedCompany(defaultCompany);
        setSelectedLocation('');
        setSelectedDepartment('');
        setSelectedEmployee(null);
        setEmployeeSearchTerm('');
        setUserPermissions([]);
        setUserExtendedPermissions([]);
        setSelectedPermissions(new Set());
        setSelectedCompanies(new Set());
        setSelectedLocations(new Set());
        setExpandedCompaniesForAccess(new Set());
        setExtendedPermissionsError(null);
        setCompaniesToRemove(new Set());
        setLocationsToRemove(new Set());
        setFeatureSearchTerm('');
        setPermissionFilter('all');
        setShowEmployeeList(true);
        setShowCompanyAccessModal(false); // Close modal when clearing filters
        patchUrl({ company: defaultCompany }, ['location', 'department', 'search', 'employee_id']);
    };

    const handleEmployeeSelect = (employee) => {
        setSelectedEmployee(employee);
        setShowEmployeeList(false);
        patchUrl('employee_id', employee.employee_id);
    };

    const handleChangeEmployee = () => {
        setShowEmployeeList(true);
        setSelectedEmployee(null);
        setUserPermissions([]);
        setUserExtendedPermissions([]);
        setSelectedPermissions(new Set());
        setSelectedCompanies(new Set());
        setSelectedLocations(new Set());
        setExpandedCompaniesForAccess(new Set());
        setExtendedPermissionsError(null);
        setCompaniesToRemove(new Set());
        setLocationsToRemove(new Set());
        setShowCompanyAccessModal(false); // Close modal when changing employee
        patchUrl({}, ['employee_id']);
    };

    const assignPermissions = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign permissions', 'warning');
            return;
        }
        if (!selectedEmployee || selectedPermissions.size === 0) {
            showAlert('Please select an employee and permissions to assign', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-permission/assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: selectedEmployee.employee_id, // Use employee_id instead of id
                    permission_ids: Array.from(selectedPermissions),
                    permission_type: 'GRANT',
                    reason: 'Permission assigned via employee permission management'
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(`Successfully assigned ${selectedPermissions.size} permission(s) to ${selectedEmployee.full_name}!`, 'success');
                setSelectedPermissions(new Set());
                setShowAssignModal(false);
                fetchUserPermissions(selectedEmployee.employee_id); // Use employee_id
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to assign permissions');
            }
        } catch (error) {
            // console.error('Error assigning permissions:', error);
            showAlert(error.message || 'Failed to assign permissions', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    };

    const removePermissions = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to remove permissions', 'warning');
            return;
        }
        if (!selectedEmployee || permissionsToRemove.length === 0) {
            showAlert('No permissions selected for removal', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-permission/remove/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: selectedEmployee.employee_id, // Use employee_id
                    permission_ids: permissionsToRemove
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert('Permissions removed successfully!', 'success');
                setPermissionsToRemove([]);
                setShowRemoveModal(false);
                fetchUserPermissions(selectedEmployee.employee_id); // Use employee_id
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to remove permissions');
            }
        } catch (error) {
            // console.error('Error removing permissions:', error);
            showAlert(error.message || 'Failed to remove permissions', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    };

    const bulkAssignPermissions = async (employeeIds, permissionIds) => {
        if (!employeeIds.length || !permissionIds.length) {
            showAlert('Please select employees and permissions', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-permission/bulk-assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_ids: employeeIds,
                    permission_ids: permissionIds,
                    permission_type: 'GRANT',
                    reason: 'Bulk permission assignment via employee permission management'
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(`Bulk assignment completed! ${result.success_count || 0} successful, ${result.error_count || 0} errors.`, 'success');
                setShowBulkAssignModal(false);
                // Refresh current employee permissions if selected
                if (selectedEmployee?.id) {
                    fetchUserPermissions(selectedEmployee.id);
                }
            } else {
                throw new Error('Failed to bulk assign permissions');
            }
        } catch (error) {
            // console.error('Error bulk assigning permissions:', error);
            showAlert('Failed to bulk assign permissions', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    };

    const renderCompanyLocationAccess = () => {
        if (!selectedEmployee) return null;

        const availableCompanies = companies.filter(company => company.is_active !== false);

        // Calculate counts for new assignments and removals
        const newCompaniesCount = Array.from(selectedCompanies).filter(companyId =>
            !isCompanyCurrentlyAssigned(companyId) && !isEmployeeWorkingCompany(companyId)
        ).length;

        const newLocationsCount = Array.from(selectedLocations).filter(locationId =>
            !isLocationCurrentlyAssigned(locationId) && !isEmployeeWorkingLocation(locationId)
        ).length;

        return (
            <div>
                {/* Summary Stats */}
                <div className="row mb-4">
                    <div className="col-md-6">
                        <div className="d-flex justify-content-between align-items-center p-4 bg-success bg-opacity-10 rounded border border-success">
                            <div>
                                <h5 className="text-success mb-2 fw-bold">New Access to Grant</h5>
                                <p className="mb-0 text-muted">Companies and locations that will be newly accessible</p>
                            </div>
                            <div className="text-center">
                                <div className="display-6 fw-bold text-success">{newCompaniesCount + newLocationsCount}</div>
                                <small className="text-success fw-medium">
                                    {newCompaniesCount} Companies • {newLocationsCount} Locations
                                </small>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-6">
                        <div className="d-flex justify-content-between align-items-center p-4 bg-danger bg-opacity-10 rounded border border-danger">
                            <div>
                                <h5 className="text-danger mb-2 fw-bold">Access to Revoke</h5>
                                <p className="mb-0 text-muted">Companies and locations that will be removed</p>
                            </div>
                            <div className="text-center">
                                <div className="display-6 fw-bold text-danger">{companiesToRemove.size + locationsToRemove.size}</div>
                                <small className="text-danger fw-medium">
                                    {companiesToRemove.size} Companies • {locationsToRemove.size} Locations
                                </small>
                            </div>
                        </div>
                    </div>
                </div>

                {availableCompanies.map(company => {
                    const isSelected = selectedCompanies.has(company.id);
                    const isCurrentlyAssigned = isCompanyCurrentlyAssigned(company.id);
                    const isWorkingCompany = isEmployeeWorkingCompany(company.id);
                    const isExpanded = expandedCompaniesForAccess.has(company.id);
                    const isSelectedForRemoval = companiesToRemove.has(company.id);
                    const companyLocations = locations.filter(loc =>
                        loc.company === company.id && loc.is_active !== false
                    );

                    return (
                        <div key={company.id} className="mb-3">
                            <div className={`card company-access-card ${isSelected ? 'border-success' : ''} ${isCurrentlyAssigned ? 'border-primary' : ''} ${isWorkingCompany ? 'border-warning' : ''} ${isSelectedForRemoval ? 'border-danger' : ''}`}>
                                <div
                                    className="card-header py-2 cursor-pointer"
                                    onClick={() => toggleCompanyExpansionForAccess(company.id)}
                                >
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center flex-grow-1">
                                            {/* Add/Remove Checkboxes */}
                                            <div className="d-flex align-items-center me-3">
                                                {/* Add Checkbox - only show if not currently assigned and not working company */}
                                                {!isCurrentlyAssigned && !isWorkingCompany && (
                                                    <div className="me-2">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input text-success"
                                                            checked={isSelected}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                toggleCompanySelection(company.id);
                                                            }}
                                                            disabled={uiPermissions.isReadOnly}
                                                            title="Add this company"
                                                        />
                                                        <small className="text-success d-block">Add</small>
                                                    </div>
                                                )}

                                                {/* Remove Checkbox - only show if currently assigned and not working company */}
                                                {isCurrentlyAssigned && !isWorkingCompany && uiPermissions.canDelete && (
                                                    <div className="me-2">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input text-danger"
                                                            checked={isSelectedForRemoval}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                toggleCompanyRemoval(company.id);
                                                            }}
                                                            title="Remove this company"
                                                        />
                                                        <small className="text-danger d-block">Remove</small>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="me-2">
                                                <i className={`fas ${isExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} text-primary`}></i>
                                            </div>
                                            <div className="flex-grow-1">
                                                <h5 className="mb-1 fw-semibold">{company.name}</h5>
                                                <small className="text-primary fw-medium">Click to expand locations</small>
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                            {isWorkingCompany && (
                                                <span className="badge bg-warning fs-11">
                                                    Working Company
                                                </span>
                                            )}
                                            {isCurrentlyAssigned && !isWorkingCompany && (
                                                <span className="badge bg-primary fs-11">
                                                    Currently Assigned
                                                </span>
                                            )}
                                            {isSelected && !isCurrentlyAssigned && !isWorkingCompany && (
                                                <span className="badge bg-success fs-11">
                                                    Selected to Add
                                                </span>
                                            )}
                                            {isSelectedForRemoval && (
                                                <span className="badge bg-danger fs-11">
                                                    Selected to Remove
                                                </span>
                                            )}
                                            <span className="badge bg-light text-dark fs-11">
                                                {companyLocations.length} locations
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {isExpanded && companyLocations.length > 0 && (
                                    <div className="card-body py-2 bg-light">
                                        <div className="ms-4">
                                            <h5 className="mb-3 text-dark fw-bold">
                                                <IconifyIcon icon="solar:map-point-wave-broken" className="me-2 text-primary" />
                                                Available Locations
                                            </h5>
                                            <div className="row g-2">
                                                {companyLocations.map(location => {
                                                    const isLocationSelected = selectedLocations.has(location.id);
                                                    const isLocationAssigned = isLocationCurrentlyAssigned(location.id);
                                                    const isWorkingLocation = isEmployeeWorkingLocation(location.id);
                                                    const isLocationSelectedForRemoval = locationsToRemove.has(location.id);

                                                    return (
                                                        <div className="col-md-6" key={location.id}>
                                                            <div className={`p-2 rounded border ${isLocationSelected ? 'border-success bg-success bg-opacity-10' : ''} ${isLocationAssigned ? 'border-primary bg-primary bg-opacity-10' : ''} ${isWorkingLocation ? 'border-warning bg-warning bg-opacity-10' : ''} ${isLocationSelectedForRemoval ? 'border-danger bg-danger bg-opacity-10' : ''}`}>
                                                                <div className="d-flex align-items-center">
                                                                    {/* Add/Remove Checkboxes for locations */}
                                                                    <div className="d-flex flex-column me-2">
                                                                        {/* Add Checkbox - only show if not assigned and not working location */}
                                                                        {!isLocationAssigned && !isWorkingLocation && (
                                                                            <div className="mb-1">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    className="form-check-input form-check-input-sm text-success"
                                                                                    checked={isLocationSelected}
                                                                                    onChange={() => toggleLocationSelection(location.id)}
                                                                                    disabled={(!isSelected && !isCurrentlyAssigned) || uiPermissions.isReadOnly}
                                                                                    title="Add this location"
                                                                                />
                                                                            </div>
                                                                        )}

                                                                        {/* Remove Checkbox - only show if assigned and not working location */}
                                                                        {isLocationAssigned && !isWorkingLocation && uiPermissions.canDelete && (
                                                                            <div>
                                                                                <input
                                                                                    type="checkbox"
                                                                                    className="form-check-input form-check-input-sm text-danger"
                                                                                    checked={isLocationSelectedForRemoval}
                                                                                    onChange={() => toggleLocationRemoval(location.id)}
                                                                                    title="Remove this location"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <div className="flex-grow-1">
                                                                        <div className="fw-medium fs-14">{location.name}</div>
                                                                        <div className="small text-muted">
                                                                            {location.city && `${location.city}, `}
                                                                            {location.country && location.country}
                                                                        </div>
                                                                        <div className="d-flex gap-1 mt-1">
                                                                            {isWorkingLocation && (
                                                                                <span className="badge bg-warning fs-10">
                                                                                    Working Location
                                                                                </span>
                                                                            )}
                                                                            {isLocationAssigned && !isWorkingLocation && (
                                                                                <span className="badge bg-primary fs-10">
                                                                                    Assigned
                                                                                </span>
                                                                            )}
                                                                            {isLocationSelected && !isLocationAssigned && !isWorkingLocation && (
                                                                                <span className="badge bg-success fs-10">
                                                                                    To Add
                                                                                </span>
                                                                            )}
                                                                            {isLocationSelectedForRemoval && (
                                                                                <span className="badge bg-danger fs-10">
                                                                                    To Remove
                                                                                </span>
                                                                            )}
                                                                            <span className="badge bg-light text-dark fs-10">
                                                                                {location.location_type || 'Office'}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}

                {availableCompanies.length === 0 && (
                    <div className="text-center py-4">
                        <i className="fas fa-building fs-48 text-muted mb-3"></i>
                        <h6 className="text-muted">No Companies Available</h6>
                        <p className="text-muted mb-0">No companies are configured in the system.</p>
                    </div>
                )}

                <div className="mt-4 p-4 bg-info bg-opacity-10 rounded border border-info">
                    <div className="d-flex align-items-start">
                        <IconifyIcon icon="solar:shield-check-broken" className="text-info me-3 fs-24 mt-1" />
                        <div>
                            <h5 className="text-info fw-bold mb-3">Access Control Guide</h5>
                            <div className="row">
                                <div className="col-md-6">
                                    <ul className="list-unstyled mb-0">
                                        <li className="mb-2">
                                            <span className="badge bg-primary me-2">CURRENT</span>
                                            <span className="fw-medium">Currently assigned access</span>
                                        </li>
                                        <li className="mb-2">
                                            <span className="badge bg-success me-2">TO ADD</span>
                                            <span className="fw-medium">New access to be granted</span>
                                        </li>
                                        <li className="mb-2">
                                            <span className="badge bg-danger me-2">TO REMOVE</span>
                                            <span className="fw-medium">Access to be revoked</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="col-md-6">
                                    <ul className="list-unstyled mb-0">
                                        <li className="mb-2">
                                            <span className="badge bg-warning me-2">WORKING</span>
                                            <span className="fw-medium">Employee&apos;s primary workplace (protected)</span>
                                        </li>
                                        <li className="mb-2">
                                            <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                            <span className="fw-medium">Auto-selection: Location → Company</span>
                                        </li>
                                        <li className="mb-2">
                                            <IconifyIcon icon="solar:close-circle-bold" className="text-danger me-2" />
                                            <span className="fw-medium">Auto-deselection: Company → Locations</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // Render permission actions for a feature
    const renderFeaturePermissions = (feature) => {
        if (!shouldShowFeature(feature)) return null;

        const featurePermissions = getFeaturePermissions(feature.id);

        if (featurePermissions.length === 0) return null;

        return (
            <div className="ms-4">
                {featurePermissions.map(permission => {
                    const isAssigned = isPermissionAssignedToUser(permission.id);
                    const isSelected = selectedPermissions.has(permission.id);

                    return (
                        <div key={permission.id} className="d-flex align-items-center justify-content-between py-2 px-3 mb-2 rounded border">
                            <div className="d-flex align-items-center flex-grow-1">
                                <span className="fw-medium me-2">{permission.permission_name}</span>
                                <div className="d-flex gap-1 me-2">
                                    {permission.actions_detail?.map(action => (
                                        <Badge key={action.id} bg="light" text="dark" className="fs-11">
                                            {action.display_name || action.name}
                                        </Badge>
                                    ))}
                                </div>
                                {/* Companies */}
                                {permission.company_names && permission.company_names.length > 0 && (
                                    <div className="d-flex gap-1 align-items-center">
                                        <small className="text-muted me-1">for:</small>
                                        {permission.company_names.map((companyName, index) => (
                                            <Badge key={index} bg="primary" className="fs-11">
                                                {companyName}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                                {permission.is_auto_generated && (
                                    <Badge bg="info" className="fs-11">Auto</Badge>
                                )}
                            </div>
                            {selectedEmployee && uiPermissions.canManage && (
                                <div className="d-flex align-items-center gap-2">
                                    {/* Status Indicator */}
                                    <div className="permission-status">
                                        {isAssigned ? (
                                            <div className="d-flex align-items-center text-success">
                                                <IconifyIcon icon="solar:check-circle-bold" className="fs-18 me-1" />
                                                <small className="fw-medium">Assigned</small>
                                            </div>
                                        ) : isSelected ? (
                                            <div className="d-flex align-items-center text-warning">
                                                <IconifyIcon icon="solar:clock-circle-bold" className="fs-18 me-1" />
                                                <small className="fw-medium">Selected</small>
                                            </div>
                                        ) : (
                                            <div className="d-flex align-items-center text-muted">
                                                <IconifyIcon icon="solar:minus-circle-broken" className="fs-18 me-1" />
                                                <small>Not Assigned</small>
                                            </div>
                                        )}
                                    </div>

                                    {/* Action Button */}
                                    {isAssigned ? (
                                        <Button
                                            variant="outline-danger"
                                            size="sm"
                                            onClick={() => {
                                                setPermissionsToRemove([permission.id]);
                                                setShowRemoveModal(true);
                                            }}
                                            title="Remove this permission"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                                        </Button>
                                    ) : (
                                        <Button
                                            variant={isSelected ? "success" : "outline-primary"}
                                            size="sm"
                                            onClick={() => togglePermissionSelection(permission.id)}
                                            title={isSelected ? "Remove from selection" : "Add to selection"}
                                        >
                                            <IconifyIcon
                                                icon={isSelected ? "solar:check-circle-bold" : "solar:add-circle-broken"}
                                                className="fs-14"
                                            />
                                        </Button>
                                    )}
                                </div>
                            )}
                            {selectedEmployee && uiPermissions.isReadOnly && (
                                <div className="permission-status">
                                    {isAssigned ? (
                                        <div className="d-flex align-items-center text-success">
                                            <IconifyIcon icon="solar:check-circle-bold" className="fs-18 me-1" />
                                            <small className="fw-medium">Assigned</small>
                                        </div>
                                    ) : (
                                        <div className="d-flex align-items-center text-muted">
                                            <IconifyIcon icon="solar:minus-circle-broken" className="fs-18 me-1" />
                                            <small>Not Assigned</small>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    // Render feature tree
    const renderFeatureTree = (featureHierarchy) => {
        return (
            <div>
                {featureHierarchy.map(feature => {
                    if (!shouldShowFeature(feature) &&
                        !(feature.children?.some(child => shouldShowFeature(child)))) {
                        return null;
                    }

                    return (
                        <div key={feature.id} className="mb-3">
                            <Card className={`feature-card ${feature.children?.length > 0 || getFeaturePermissions(feature.id).length > 0 ? 'parent-feature expandable-card' : 'leaf-feature'}`}>
                                <CardHeader
                                    className="py-1 cursor-pointer bg-light expandable-header"
                                    onClick={() => toggleFeatureExpansion(feature.id)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center flex-grow-1">
                                            <div className="d-flex align-items-center me-2">
                                                <div className="expand-arrow-container">
                                                    <IconifyIcon
                                                        icon={expandedFeatures.has(feature.id) ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                                        className="expand-arrow fs-20"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <h5 className="mb-1 fw-semibold">{feature.description}</h5>
                                                {feature.description && (
                                                    <small className="text-muted">{ }</small>
                                                )}
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                            {/* Permission Status Indicator */}
                                            {selectedEmployee && (() => {
                                                const featurePerms = getFeaturePermissions(feature.id);
                                                const assignedCount = featurePerms.filter(p =>
                                                    isPermissionAssignedToUser(p.id)
                                                ).length;

                                                if (assignedCount > 0) {
                                                    return (
                                                        <Badge bg="success" className="fs-11">
                                                            {assignedCount} assigned
                                                        </Badge>
                                                    );
                                                }
                                            })()}
                                            <Badge bg={feature.is_active ? 'success' : 'secondary'} className="fs-11">
                                                {feature.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </div>
                                    </div>
                                </CardHeader>

                                {/* Only show content when feature is expanded */}
                                {expandedFeatures.has(feature.id) && (
                                    <CardBody className="py-2">
                                        {/* Show feature's direct permissions only */}
                                        {((selectedEmployee && getFeaturePermissions(feature.id).length > 0)) && (
                                            <div className="mb-3">
                                                {renderFeaturePermissions(feature)}
                                            </div>
                                        )}

                                        {/* Show sub-features only when parent is expanded */}
                                        {feature.children?.length > 0 && (
                                            <div className="ps-3 border-start border-2">
                                                {renderFeatureTree(feature.children)}
                                            </div>
                                        )}
                                    </CardBody>
                                )}
                            </Card>
                        </div>
                    );
                })}
            </div>
        );
    };

    const featureHierarchy = useMemo(() => {
        const filteredFeatures = getFilteredFeatures();
        const rootFeatures = filteredFeatures.filter(feature => !feature.parent_feature);

        const buildHierarchy = (parentFeature) => {
            const children = filteredFeatures.filter(feature => feature.parent_feature === parentFeature.id);
            return {
                ...parentFeature,
                children: children.map(child => buildHierarchy(child))
            };
        };

        return rootFeatures.map(root => buildHierarchy(root));
    }, [getFilteredFeatures]);

    const assignedPermissionsCount = useMemo(() => {
        return userPermissions.filter(up =>
            up.permission_type === 'GRANT' &&
            up.company_id?.toString() === selectedCompany
        ).length;
    }, [userPermissions, selectedCompany]);

    const deniedPermissionsCount = useMemo(() => {
        return userPermissions.filter(up =>
            up.permission_type === 'DENY' &&
            up.company_id?.toString() === selectedCompany
        ).length;
    }, [userPermissions, selectedCompany]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Permission Management" title="Employee Permissions" />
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
                <PageTitle subName="Permission Management" title="Employee Permissions" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading permission management system...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.features ? 'primary' : 'success'}>
                                        Features {loadingStates.features ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.actions ? 'primary' : 'success'}>
                                        Actions {loadingStates.actions ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.permissions ? 'primary' : 'success'}>
                                        Permissions {loadingStates.permissions ? '...' : '✓'}
                                    </Badge>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-permissions" requiredAction="view">
            <>
                <PageTitle subName="Permission Management" title="Employee Permissions" />

                {/* Alert */}
                {alert.show && (
                    <Row className="mb-3">
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Page Header */}
                <Row className="mb-4">
                    <Col>
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <h4 className="mb-1">
                                    <IconifyIcon icon="solar:shield-broken" className="me-2" />
                                    Employee Permission Management
                                </h4>
                                <p className="text-muted mb-0">Manage employee permissions and access controls</p>
                            </div>
                            <Button variant="outline-secondary" onClick={clearFilters}>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Clear All Filters
                            </Button>
                        </div>
                    </Col>
                </Row>

                {/* Filters */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">Filter Employee</CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => handleCompanyChange(e.target.value)}
                                                disabled={loadingStates.companies}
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
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Location</Form.Label>
                                            <Form.Select
                                                value={selectedLocation}
                                                onChange={(e) => handleLocationChange(e.target.value)}
                                                disabled={!selectedCompany}
                                            >
                                                <option value="">All Locations</option>
                                                {filteredLocations.map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Department</Form.Label>
                                            <Form.Select
                                                value={selectedDepartment}
                                                onChange={(e) => handleDepartmentChange(e.target.value)}
                                                disabled={!selectedCompany || !selectedLocation}
                                            >
                                                <option value="">All Departments</option>
                                                {filteredDepartments.map(department => (
                                                    <option key={department.id} value={department.id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Search Employee</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Name, ID, or Email..."
                                                    value={employeeSearchTerm}
                                                    onChange={(e) => handleSearchChange(e.target.value)}
                                                    disabled={!selectedCompany}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Employee Selection or Selected Employee */}
                                {selectedCompany && (
                                    <div className="mt-4">
                                        {showEmployeeList ? (
                                            <>
                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <h6 className="mb-0">Select Employee</h6>
                                                    <Badge bg="info">{filteredEmployees.length} employees found</Badge>
                                                </div>
                                                {filteredEmployees.length === 0 ? (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:user-broken" className="fs-48 mb-2" />
                                                        <p>No employees found with current filters</p>
                                                    </div>
                                                ) : (
                                                    <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                                        <Table hover className="mb-0">
                                                            <thead className="bg-light sticky-top">
                                                                <tr>
                                                                    <th>Employee Details</th>
                                                                    <th>Department</th>
                                                                    <th>Status</th>
                                                                    <th>Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {filteredEmployees.map(employee => (
                                                                    <tr key={employee.id}>
                                                                        <td>
                                                                            <div className="d-flex align-items-center">
                                                                                <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 bg-light text-primary">
                                                                                    <IconifyIcon icon="solar:user-broken" />
                                                                                </div>
                                                                                <div>
                                                                                    <h6 className="mb-1 fs-14">{employee.full_name}</h6>
                                                                                    <small className="text-muted">ID: {employee.employee_id}</small>
                                                                                    {employee.email && (
                                                                                        <div className="small text-muted">{employee.email}</div>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <div>
                                                                                <div className="fw-medium">{employee.department_name || 'N/A'}</div>
                                                                                <small className="text-muted">{employee.designation_name || 'No designation'}</small>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={employee.is_active ? 'success' : 'secondary'} className="fs-11">
                                                                                {employee.is_active ? 'Active' : 'Inactive'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Button
                                                                                variant="outline-primary"
                                                                                size="sm"
                                                                                onClick={() => handleEmployeeSelect(employee)}
                                                                            >
                                                                                <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                                                Manage Permissions
                                                                            </Button>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            /* Selected Employee Summary */
                                            <div className="p-3 bg-primary bg-opacity-10 rounded border border-primary">
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <div className="d-flex align-items-center">
                                                        <div className="avatar-md rounded-circle d-flex align-items-center justify-content-center me-3 bg-primary text-white">
                                                            <IconifyIcon icon="solar:user-broken" className="fs-20" />
                                                        </div>
                                                        <div>
                                                            <h6 className="text-primary mb-1">Selected: {selectedEmployee.full_name}</h6>
                                                            <p className="mb-0 small text-muted">
                                                                ID: {selectedEmployee.employee_id} • {selectedEmployee.designation_name || 'No designation'}
                                                            </p>
                                                            <p className="mb-0 small text-muted">
                                                                {selectedEmployee.department_name || 'No department'} • {selectedEmployee.company_name || 'No company'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div className="text-center">
                                                            <div className="fw-bold text-success fs-20">{assignedPermissionsCount}</div>
                                                            <small className="text-muted">Granted</small>
                                                        </div>
                                                        <div className="text-center">
                                                            <div className="fw-bold text-danger fs-20">{deniedPermissionsCount}</div>
                                                            <small className="text-muted">Denied</small>
                                                        </div>
                                                        {uiPermissions.canAddLocationPermission && (
                                                            <Button
                                                                variant="info"
                                                                size="sm"
                                                                onClick={() => setShowCompanyAccessModal(true)}
                                                                className="fw-semibold"
                                                            >
                                                                <IconifyIcon icon="solar:buildings-3-broken" className="me-2" />
                                                                Manage Access Companies & Locations
                                                            </Button>
                                                        )}
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={handleChangeEmployee}
                                                        >
                                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                            Change Employee
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Permissions Management */}
                {selectedEmployee && !showEmployeeList && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <CardTitle as={'h5'} className="mb-0">
                                            Permissions
                                            {loadingStates.userPermissions && (
                                                <Spinner animation="border" size="sm" className="ms-2" />
                                            )}
                                        </CardTitle>
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="success"
                                                    size="sm"
                                                    onClick={() => setShowAssignModal(true)}
                                                    disabled={selectedPermissions.size === 0 || loadingStates.saving}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Assign Selected ({selectedPermissions.size})
                                                </Button>
                                            )}
                                            {/* <Button
                                            variant="outline-info"
                                            size="sm"
                                            onClick={() => setShowHistoryModal(true)}
                                            disabled={!selectedEmployee}
                                        >
                                            <IconifyIcon icon="solar:document-broken" className="me-1" />
                                            History
                                        </Button> */}
                                            <Dropdown>
                                                <Dropdown.Toggle variant="outline-secondary" size="sm">
                                                    <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                    Actions
                                                </Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <Dropdown.Item onClick={() => setExpandedFeatures(new Set(features.map(f => f.id)))}>
                                                        <IconifyIcon icon="solar:folder-open-broken" className="me-2" />
                                                        Expand All
                                                    </Dropdown.Item>
                                                    <Dropdown.Item onClick={() => setExpandedFeatures(new Set())}>
                                                        <IconifyIcon icon="solar:folder-broken" className="me-2" />
                                                        Collapse All
                                                    </Dropdown.Item>
                                                    {/* <Dropdown.Divider />
                                                <Dropdown.Item onClick={() => setSelectedPermissions(new Set())}>
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                    Clear Selection
                                                </Dropdown.Item> */}
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        </div>
                                    </div>

                                    {/* Search and Filter Controls */}
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search features..."
                                                    value={featureSearchTerm}
                                                    onChange={(e) => setFeatureSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Select
                                                value={permissionFilter}
                                                onChange={(e) => setPermissionFilter(e.target.value)}
                                            >
                                                <option value="all">All Features</option>
                                                <option value="granted">With Granted Permissions</option>
                                                <option value="denied">With Denied Permissions</option>
                                                <option value="none">Without Permissions</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={3}>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={() => {
                                                    setFeatureSearchTerm('');
                                                    setPermissionFilter('all');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        </Col>
                                    </Row>
                                </CardHeader>
                                <CardBody>
                                    {featureHierarchy.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Features Available</h5>
                                            <p className="text-muted">No features are configured for permission management.</p>
                                        </div>
                                    ) : (
                                        <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                                            {renderFeatureTree(featureHierarchy)}
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Company & Location Access Management */}
                {/* {selectedEmployee && !showEmployeeList && (
                    <Row className="mt-4">
                        <Col xl={12}>
                            {renderCompanyLocationAccess()}
                        </Col>
                    </Row>
                )} */}

                {/* Assign Permissions Modal */}
                <Modal show={showAssignModal} onHide={() => setShowAssignModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-broken" className="me-2" />
                            Assign Permissions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:user-broken" className="fs-48 text-primary mb-3" />
                            <h5>Assign Permissions to {selectedEmployee?.full_name}</h5>
                            <p className="text-muted">You are about to assign {selectedPermissions.size} permission(s) to this employee.</p>
                        </div>

                        <div className="bg-light rounded p-3">
                            <h6>Selected Permissions:</h6>
                            <ul className="list-unstyled">
                                {Array.from(selectedPermissions).map(permId => {
                                    const permission = permissions.find(p => p.id === permId);
                                    return (
                                        <li key={permId} className="mb-2">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span>{permission?.permission_name || `Permission ${permId}`}</span>
                                                <div className="d-flex gap-1">
                                                    {permission?.actions_detail?.map(action => (
                                                        <Badge key={action.id} bg="primary" className="fs-11">
                                                            {action.display_name || action.name}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={assignPermissions}
                            disabled={loadingStates.saving}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Confirm Assignment
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Remove Permissions Modal */}
                <Modal show={showRemoveModal} onHide={() => setShowRemoveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Remove Permissions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-warning mb-3" />
                            <h5>Remove Permissions from {selectedEmployee?.full_name}</h5>
                            <p className="text-muted">Are you sure you want to remove these permissions? This action cannot be undone.</p>
                        </div>

                        <div className="bg-light rounded p-3">
                            <h6>Permissions to Remove:</h6>
                            <ul className="list-unstyled">
                                {permissionsToRemove.map(permId => {
                                    const permission = permissions.find(p => p.id === permId);
                                    return (
                                        <li key={permId} className="mb-2">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span>{permission?.permission_name || `Permission ${permId}`}</span>
                                                <div className="d-flex gap-1">
                                                    {permission?.actions_detail?.map(action => (
                                                        <Badge key={action.id} bg="danger" className="fs-11">
                                                            {action.display_name || action.name}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRemoveModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={removePermissions}
                            disabled={loadingStates.saving}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Removing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Confirm Removal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Assignment Modal */}
                <Modal show={showBulkAssignModal} onHide={() => setShowBulkAssignModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                            Bulk Assign Permissions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-primary mb-3" />
                            <h5>Assign {selectedPermissions.size} permission(s) to multiple employees</h5>
                            <p className="text-muted">Select employees who should receive the selected permissions.</p>
                        </div>

                        <Row className="mb-4">
                            <Col md={6}>
                                <div className="bg-light rounded p-3">
                                    <h6>Selected Permissions ({selectedPermissions.size}):</h6>
                                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        {Array.from(selectedPermissions).map(permId => {
                                            const permission = permissions.find(p => p.id === permId);
                                            return (
                                                <div key={permId} className="mb-2">
                                                    <span className="fw-medium">{permission?.permission_name}</span>
                                                    <div className="d-flex gap-1 mt-1">
                                                        {permission?.actions_detail?.map(action => (
                                                            <Badge key={action.id} bg="primary" className="fs-11">
                                                                {action.display_name || action.name}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </Col>
                            <Col md={6}>
                                <div className="bg-light rounded p-3">
                                    <h6>Available Employees:</h6>
                                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        {filteredEmployees.map(employee => (
                                            <Form.Check
                                                key={employee.id}
                                                type="checkbox"
                                                id={`bulk-emp-${employee.id}`}
                                                label={`${employee.full_name} (${employee.employee_id})`}
                                                className="mb-2"
                                            />
                                        ))}
                                    </div>
                                </div>
                            </Col>
                        </Row>

                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            <strong>Note:</strong> This will assign the selected permissions to all checked employees.
                            Existing permissions will not be affected.
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            disabled={loadingStates.saving}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
                                    Bulk Assign
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Permission History Modal */}
                <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Permission History - {selectedEmployee?.full_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center py-5">
                            <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">Permission History</h5>
                            <p className="text-muted">Feature coming soon - this will show the complete audit trail of permission changes for this employee.</p>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>
                {/* Company & Location Access Modal */}
                <Modal
                    show={showCompanyAccessModal}
                    onHide={() => setShowCompanyAccessModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                >
                    <Modal.Header closeButton>
                        <Modal.Title className="fs-18">
                            <IconifyIcon icon="solar:buildings-3-broken" className="me-2" />
                            Manage Access Locations for {selectedEmployee?.full_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Modal Alert */}
                        {modalAlert.show && (
                            <Alert variant={modalAlert.type} dismissible onClose={() => setModalAlert({ show: false, message: '', type: '' })} className="mb-3">
                                {modalAlert.message}
                            </Alert>
                        )}

                        {/* Loading State */}
                        {loadingStates.userExtendedPermissions ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading company access settings...</p>
                            </div>
                        ) : (
                            <>
                                {/* Error Display */}
                                {extendedPermissionsError && (
                                    <Alert variant="danger" className="mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                        <strong>Error:</strong> {extendedPermissionsError}
                                    </Alert>
                                )}

                                {/* Company & Location Access Management */}
                                {renderCompanyLocationAccess()}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <div className="d-flex justify-content-between w-100">
                            <div className="d-flex gap-2">
                                {/* Save Access Settings Button */}
                                {(() => {
                                    const newCompaniesCount = Array.from(selectedCompanies).filter(companyId =>
                                        !isCompanyCurrentlyAssigned(companyId) && !isEmployeeWorkingCompany(companyId)
                                    ).length;
                                    const newLocationsCount = Array.from(selectedLocations).filter(locationId =>
                                        !isLocationCurrentlyAssigned(locationId) && !isEmployeeWorkingLocation(locationId)
                                    ).length;
                                    const newItemsCount = newCompaniesCount + newLocationsCount;

                                    return newItemsCount > 0 && uiPermissions.canCreate && (
                                        <Button
                                            variant="success"
                                            onClick={saveUserExtendedPermissions}
                                            disabled={loadingStates.savingExtended}
                                        >
                                            {loadingStates.savingExtended ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Save Access Settings ({newItemsCount})
                                                </>
                                            )}
                                        </Button>
                                    );
                                })()}

                                {/* Remove Selected Access Button */}
                                {(companiesToRemove.size > 0 || locationsToRemove.size > 0) && uiPermissions.canDelete && (
                                    <Button
                                        variant="danger"
                                        onClick={removeUserExtendedPermissions}
                                        disabled={loadingStates.savingExtended}
                                    >
                                        {loadingStates.savingExtended ? (
                                            <>
                                                <Spinner animation="border" size="sm" className="me-2" />
                                                Removing...
                                            </>
                                        ) : (
                                            <>
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                                Remove Selected Access ({companiesToRemove.size + locationsToRemove.size})
                                            </>
                                        )}
                                    </Button>
                                )}
                            </div>

                            {/* Close Button */}
                            <Button
                                variant="secondary"
                                onClick={() => setShowCompanyAccessModal(false)}
                                disabled={loadingStates.savingExtended}
                            >
                                Close
                            </Button>
                        </div>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                .cursor-pointer {
                    cursor: pointer;
                }
                
                .hover-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    border-color: #0d6efd !important;
                }

                .sticky-top {
                    position: sticky;
                    top: 0;
                    z-index: 10;
                }
                .feature-card {
                    border: 1px solid #e9ecef;
                    transition: all 0.2s ease;
                }
                
                .feature-card:hover {
                    border-color: #dee2e6;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                }
                
                .expandable-card .expandable-header:hover {
                    background-color: #f8f9fa !important;
                    border-bottom: 1px solid #dee2e6;
                }
                
                .expand-arrow-container {
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background-color: #e3f2fd;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s ease;
                }
                
                .expandable-header:hover .expand-arrow-container {
                    background-color: #2196f3;
                    transform: scale(1.1);
                }
                
                .expandable-header:hover .expand-arrow-container .expand-arrow {
                    color: white !important;
                }
                
                .expand-arrow {
                    color: #2196f3;
                    transition: all 0.2s ease;
                }
                
                .expand-indicator {
                    opacity: 0.7;
                    transition: opacity 0.2s ease;
                }
                
                .expandable-header:hover .expand-indicator {
                    opacity: 1;
                }
                
                .expandable-card {
                    position: relative;
                }
                
                .expandable-card::before {
                    content: '';
                    position: absolute;
                    left: -2px;
                    top: 0;
                    bottom: 0;
                    width: 4px;
                    background: linear-gradient(45deg, #2196f3, #1976d2);
                    border-radius: 2px;
                    opacity: 0;
                    transition: opacity 0.2s ease;
                }
                
                .expandable-card:hover::before {
                    opacity: 1;
                }
                
                .leaf-feature {
                    opacity: 0.95;
                }
                
                .leaf-feature .card-header {
                    background-color: #fafafa !important;
                }
                
                .border-start {
                    border-left: 2px solid #dee2e6 !important;
                }
                
                .avatar-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 14px;
                }
                
                .avatar-md {
                    width: 48px;
                    height: 48px;
                    font-size: 20px;
                }
                
                .fs-11 {
                    font-size: 0.75rem;
                }
                
                .fs-14 {
                    font-size: 0.875rem;
                }
                
                .fs-16 {
                    font-size: 1rem;
                }
                
                .fs-18 {
                    font-size: 1.125rem;
                }
                
                .fs-20 {
                    font-size: 1.25rem;
                }
                
                .fs-48 {
                    font-size: 3rem;
                }

                .bg-opacity-10 {
                    background-color: rgba(13, 110, 253, 0.1) !important;
                }
                    .permission-status {
    min-width: 100px;
    text-align: center;
}

.permission-status .d-flex {
    justify-content: center;
}

.fs-14 {
    font-size: 0.875rem;
}

.fs-18 {
    font-size: 1.125rem;
}

.expandable-card {
    position: relative;
}

.expandable-header {
    cursor: pointer !important;
}

.expandable-header:hover {
    background-color: #f8f9fa !important;
    border-bottom: 1px solid #dee2e6;
}

.expand-arrow-container {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background-color: #e3f2fd;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
}

.expandable-header:hover .expand-arrow-container {
    background-color: #2196f3;
    transform: scale(1.1);
}

.expandable-header:hover .expand-arrow-container .expand-arrow {
    color: white !important;
}

.expand-arrow {
    color: #2196f3;
    transition: all 0.2s ease;
}

.display-6 {
    font-size: 2.5rem;
}

.fs-24 {
    font-size: 1.5rem;
}

/* Enhanced company access button styling */
.btn-info.fw-semibold {
    font-weight: 600 !important;
    box-shadow: 0 2px 4px rgba(13, 202, 240, 0.2);
    border: none;
}

.btn-info.fw-semibold:hover {
    box-shadow: 0 4px 8px rgba(13, 202, 240, 0.3);
    transform: translateY(-1px);
}

/* Enhanced company cards */
.company-access-card {
    transition: all 0.3s ease;
    border-radius: 8px;
}

.company-access-card:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    transform: translateY(-2px);
}

.company-access-card .card-header {
    border-radius: 8px 8px 0 0;
    font-weight: 500;
}

/* Enhanced location cards */
.company-access-card .card-body .p-2.rounded {
    border-radius: 6px !important;
    transition: all 0.2s ease;
}

.company-access-card .card-body .p-2.rounded:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

/* Enhanced badges */
.badge.fs-11 {
    font-size: 0.7rem;
    padding: 0.35em 0.65em;
    font-weight: 500;
}

.badge.fs-10 {
    font-size: 0.65rem;
    padding: 0.3em 0.6em;
    font-weight: 500;
}

/* Enhanced info section */
.bg-info.bg-opacity-10 {
    background-color: rgba(13, 202, 240, 0.08) !important;
}

.border-info {
    border-color: rgba(13, 202, 240, 0.3) !important;
}

/* Enhanced summary cards */
.bg-success.bg-opacity-10 {
    background-color: rgba(25, 135, 84, 0.08) !important;
}

.bg-danger.bg-opacity-10 {
    background-color: rgba(220, 53, 69, 0.08) !important;
}

.border-success {
    border-color: rgba(25, 135, 84, 0.3) !important;
}

.border-danger {
    border-color: rgba(220, 53, 69, 0.3) !important;
}

/* Enhanced checkbox styling */
.form-check-input:checked {
    border-color: transparent;
}

.form-check-input.text-success:checked {
    background-color: #198754;
}

.form-check-input.text-danger:checked {
    background-color: #dc3545;
}

/* Enhanced modal styling */
.modal-title.fs-18 {
    font-size: 1.25rem;
    font-weight: 600;
}

/* Loading states */
.spinner-border {
    animation: spinner-border 0.75s linear infinite;
}

/* Responsive improvements */
@media (max-width: 768px) {
    .display-6 {
        font-size: 1.8rem;
    }
    
    .company-access-card .card-header {
        padding: 0.75rem;
    }
    
    .p-4 {
        padding: 1rem !important;
    }
}
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeePermissionPage;