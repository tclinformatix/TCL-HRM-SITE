'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const WorkShiftsManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('workshifts', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const [showEmployeeSelectionModal, setShowEmployeeSelectionModal] = useState(false);
    const [showAssignmentConfirmationModal, setShowAssignmentConfirmationModal] = useState(false);
    const [assignmentConfirmationData, setAssignmentConfirmationData] = useState({
        effective_from: '',
        effective_to: '',
        is_current: true
    });

    const [employeeFilter, setEmployeeFilter] = useState({
        status: '' // '', 'assigned', 'unassigned', 'selected'
    });

    // Cache refs for API data
    const companiesCache = useRef(null);
    const departmentsCache = useRef(null);
    const locationsCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Enhanced loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        companies: false,
        departments: false,
        locations: false,
        workshifts: false,
        employees: false
    });

    const [tabValidationState, setTabValidationState] = useState({
        basic: false,
        assignment: false,
        location: false,
        departments: false
    });

    const [workshifts, setWorkshifts] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);

    // Employee assignment states
    const [employees, setEmployees] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Filter state for cascading dropdowns
    const [filteredFilterDepartments, setFilteredFilterDepartments] = useState([]);
    const [filteredFilterLocations, setFilteredFilterLocations] = useState([]);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showTimeSettingsModal, setShowTimeSettingsModal] = useState(false);
    const [showEmployeeAssignmentModal, setShowEmployeeAssignmentModal] = useState(false);

    const [filteredDepartments, setFilteredDepartments] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);

    // Form states
    const [selectedWorkshift, setSelectedWorkshift] = useState(null);
    const [formData, setFormData] = useState({
        company: [],
        selected_location: [], // Add this for proper hierarchy
        department: [],
        location: [],
        name: '',
        start_time: '',
        end_time: '',
        break_duration_minutes: 60,
        flexible_hours: false,
        grace_period_minutes: 15,
        is_night_shift: false,
        repeat_late_schedule: 0
    });

    // Employee assignment form data
    const [employeeAssignmentData, setEmployeeAssignmentData] = useState({
        workshift_id: '',
        employee_id_list: [],
        effective_from: '',
        effective_to: '',
        is_current: true,
        // Filter states for employee fetching
        company_id: '',
        location_id: '',
        department_id: ''
    });

    const [timeSettingsData, setTimeSettingsData] = useState({
        start_time: '',
        end_time: '',
        break_duration_minutes: 60,
        flexible_hours: false,
        grace_period_minutes: 15,
        is_night_shift: false,
        repeat_late_schedule: 0 // New field
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Optimized loading state setter
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Optimized alert function
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Optimized companies fetching with caching
    const fetchCompanies = useCallback(async () => {
        if (companiesCache.current) {
            setCompanies(companiesCache.current);
            return companiesCache.current;
        }

        try {
            updateLoadingState('companies', true);
            // console.log('Fetching companies...');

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
                // console.log('Companies fetched:', data.length, 'companies');
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
            const fallbackData = [
                { id: 1, name: 'TechCorp Ltd' },
                { id: 2, name: 'InnovateHub Inc' }
            ];
            setCompanies(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized departments fetching with caching
    const fetchDepartments = useCallback(async () => {
        if (departmentsCache.current) {
            setDepartments(departmentsCache.current);
            return departmentsCache.current;
        }

        try {
            updateLoadingState('departments', true);
            // console.log('Fetching departments...');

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
                // console.log('Departments fetched:', data.length, 'departments');
                return data;
            }
            throw new Error('Failed to fetch departments');
        } catch (error) {
            // console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
            const fallbackData = [
                { id: 1, name: 'IT Department', company: 1 },
                { id: 2, name: 'Operations', company: 1 }
            ];
            setDepartments(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('departments', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized locations fetching with caching
    const fetchLocations = useCallback(async () => {
        if (locationsCache.current) {
            setLocations(locationsCache.current);
            return locationsCache.current;
        }

        try {
            updateLoadingState('locations', true);
            // console.log('Fetching locations...');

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
                // console.log('Locations fetched:', data.length, 'locations');
                return data;
            }
            throw new Error('Failed to fetch locations');
        } catch (error) {
            // console.error('Error fetching locations:', error);
            showAlert('Failed to load locations', 'danger');
            const fallbackData = [
                { id: 1, name: 'Head Office', company: 1 },
                { id: 2, name: 'Branch Office', company: 1 }
            ];
            setLocations(fallbackData);
            return fallbackData;
        } finally {
            updateLoadingState('locations', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Fetch employees based on filters
    const fetchEmployees = useCallback(async (companyId, locationId = '', departmentId = '') => {
        if (!companyId) return;

        try {
            updateLoadingState('employees', true);
            const params = new URLSearchParams({ company_id: companyId });
            if (locationId) params.append('location_id', locationId);
            if (departmentId) params.append('department_id', departmentId);

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/fetch-employees-workschedule/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data.data || []);
                // console.log('Employees fetched:', data.data?.length || 0, 'employees');
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            setEmployees([]);
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Optimized workshifts fetching
    const fetchWorkshifts = useCallback(async () => {
        try {
            updateLoadingState('workshifts', true);
            // console.log('Fetching workshifts...');

            const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/get-workshifts/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setWorkshifts(Array.isArray(data) ? data : []);
                // console.log('Workshifts fetched:', Array.isArray(data) ? data.length : 0, 'workshifts');
            } else {
                throw new Error('Failed to fetch work shifts');
            }
        } catch (error) {
            // console.error('Error fetching workshifts:', error);
            showAlert('Failed to fetch work shifts', 'danger');
        } finally {
            updateLoadingState('workshifts', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Unified initial data fetching - ONLY ONCE
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) {
            // console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            // console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            const [companiesData, departmentsData, locationsData] = await Promise.all([
                fetchCompanies(),
                fetchDepartments(),
                fetchLocations()
            ]);

            // console.log('Initial data fetch completed successfully');
            await fetchWorkshifts();

        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchWorkshifts, updateLoadingState, showAlert]);

    // Initial data loading - ONLY ONCE
    useEffect(() => {
        // console.log('Component mounted, fetching initial data...');
        fetchInitialData();

        return () => {
            // console.log('Component unmounting, cleaning up...');
        };
    }, [fetchInitialData]);

    // Hierarchical filtering for filter dropdowns
    useEffect(() => {
        if (companyFilter) {
            const selectedCompanyObj = companies.find(c => c.name === companyFilter);
            if (selectedCompanyObj) {
                // Filter locations that belong to the selected company
                const filtered_locations = locations.filter(loc => loc.company === selectedCompanyObj.id);
                setFilteredFilterLocations(filtered_locations);

                // Filter departments based on company and location
                let filtered_departments = [];
                if (locationFilter) {
                    // If location is also selected, filter departments by both company and location
                    const selectedLocationObj = locations.find(l => l.name === locationFilter);
                    if (selectedLocationObj) {
                        filtered_departments = departments.filter(dept =>
                            dept.company === selectedCompanyObj.id &&
                            dept.location === selectedLocationObj.id
                        );
                    }
                } else {
                    // If no location selected, show all departments for the company
                    filtered_departments = departments.filter(dept => dept.company === selectedCompanyObj.id);
                }
                setFilteredFilterDepartments(filtered_departments);
            }
        } else {
            // No company selected, show all
            setFilteredFilterDepartments(departments);
            setFilteredFilterLocations(locations);
        }

        // Reset department and location filters when company changes
        if (companyFilter !== '' && !companyFilter) {
            setDepartmentFilter('');
            setLocationFilter('');
        }
    }, [companyFilter, locationFilter, departments, locations, companies]);

    // Handle location filter changes to update department options
    useEffect(() => {
        if (companyFilter && locationFilter) {
            const selectedCompanyObj = companies.find(c => c.name === companyFilter);
            const selectedLocationObj = locations.find(l => l.name === locationFilter);

            if (selectedCompanyObj && selectedLocationObj) {
                const filtered_departments = departments.filter(dept =>
                    dept.company === selectedCompanyObj.id &&
                    dept.location === selectedLocationObj.id
                );
                setFilteredFilterDepartments(filtered_departments);
            }

            // Reset department filter when location changes
            setDepartmentFilter('');
        }
    }, [locationFilter, companyFilter, departments, locations, companies]);

    // Form filtering logic for modal
    useEffect(() => {
        if (formData.company && formData.company.length > 0) {
            // Filter locations based on selected companies
            const filtered_locations = locations.filter(loc =>
                formData.company.includes(loc.company)
            );
            setFilteredLocations(filtered_locations);

            // Filter departments based on selected companies AND selected locations
            let filtered_departments = [];
            if (formData.selected_location && formData.selected_location.length > 0) {
                filtered_departments = departments.filter(dept =>
                    formData.company.includes(dept.company) &&
                    formData.selected_location.includes(dept.location)
                );
            } else {
                // If no location selected, show all departments for selected companies
                filtered_departments = departments.filter(dept =>
                    formData.company.includes(dept.company)
                );
            }
            setFilteredDepartments(filtered_departments);

            // REMOVED the formData update from here to prevent infinite loop
        } else {
            setFilteredDepartments([]);
            setFilteredLocations([]);
        }
    }, [formData.company, formData.selected_location, departments, locations]); // Keep only these dependencies

    // Clean up invalid selections when filtered data changes - SEPARATE to prevent loops
    useEffect(() => {
        if (filteredDepartments.length > 0 || filteredLocations.length > 0) {
            setFormData(prev => {
                const newFormData = { ...prev };
                let changed = false;

                // Clean up departments that are no longer valid
                const validDepartments = newFormData.department.filter(deptId =>
                    filteredDepartments.some(dept => dept.id === deptId)
                );
                if (validDepartments.length !== newFormData.department.length) {
                    newFormData.department = validDepartments;
                    changed = true;
                }

                // Clean up locations that are no longer valid
                const validLocations = newFormData.location.filter(locId =>
                    filteredLocations.some(loc => loc.id === locId)
                );
                if (validLocations.length !== newFormData.location.length) {
                    newFormData.location = validLocations;
                    changed = true;
                }

                // Clean up selected_location that are no longer valid
                const validSelectedLocations = newFormData.selected_location.filter(locId =>
                    filteredLocations.some(loc => loc.id === locId)
                );
                if (validSelectedLocations.length !== newFormData.selected_location.length) {
                    newFormData.selected_location = validSelectedLocations;
                    changed = true;
                }

                return changed ? newFormData : prev;
            });
        }
    }, [filteredDepartments, filteredLocations]);

    // Fetch employees when employee assignment filters change
    useEffect(() => {
        if (employeeAssignmentData.company_id) {
            fetchEmployees(
                employeeAssignmentData.company_id,
                employeeAssignmentData.location_id,
                employeeAssignmentData.department_id
            );
        }
    }, [employeeAssignmentData.company_id, employeeAssignmentData.location_id, employeeAssignmentData.department_id, fetchEmployees]);

    // Wrap validateTab in useCallback to prevent dependencies from changing on every render
    const validateTab = useCallback((tabKey, currentFormData = formData) => {
        switch (tabKey) {
            case 'basic':
                return !!(
                    currentFormData.name?.trim() &&
                    currentFormData.start_time &&
                    currentFormData.end_time &&
                    currentFormData.break_duration_minutes >= 0 &&
                    currentFormData.grace_period_minutes >= 0 &&
                    currentFormData.grace_period_minutes <= 120 &&
                    currentFormData.repeat_late_schedule >= 0
                    // (!currentFormData.is_night_shift ? currentFormData.start_time < currentFormData.end_time : true)
                );
            case 'assignment':
                return !!(currentFormData.company && currentFormData.company.length > 0);
            case 'location':
                return !!(currentFormData.selected_location && currentFormData.selected_location.length > 0);
            case 'departments':
                return !!(currentFormData.department && currentFormData.department.length > 0);
            default:
                return false;
        }
    }, [formData]);

    const updateTabValidationState = useCallback((currentFormData = formData) => {
        setTabValidationState({
            basic: validateTab('basic', currentFormData),
            assignment: validateTab('assignment', currentFormData),
            location: validateTab('location', currentFormData),
            departments: validateTab('departments', currentFormData)
        });
    }, [formData, validateTab]); // Now validateTab is stable

    // API Functions
    const createWorkshift = async (workshiftData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/create-workshift/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(workshiftData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create work shift');
        }

        return response.json();
    };

    const updateWorkshift = async (id, workshiftData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/${id}/update-workshift/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(workshiftData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update work shift');
        }

        return response.json();
    };

    const updateTimeSettings = async (id, timeData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/${id}/update-time-settings/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(timeData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update time settings');
        }

        return response.json();
    };

    const deleteWorkshift = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/${id}/delete-workshift/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to delete work shift');
        }
    };

    // Bulk assign employees to workshift
    const bulkAssignEmployees = async (assignmentData) => {
        const formData = new FormData();
        formData.append('workshift_id', assignmentData.workshift_id);
        formData.append('effective_from', assignmentData.effective_from);
        formData.append('effective_to', assignmentData.effective_to);
        formData.append('is_current', assignmentData.is_current);

        // Append employee IDs as array
        assignmentData.employee_id_list.forEach(employeeId => {
            formData.append('employee_id_list', employeeId);
        });

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/bulk-employee-workshift/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to assign employees');
        }

        return response.json();
    };

    const resetForm = () => {
        setFormData({
            company: [],
            selected_location: [],
            department: [],
            location: [],
            name: '',
            start_time: '',
            end_time: '',
            break_duration_minutes: 60,
            flexible_hours: false,
            grace_period_minutes: 15,
            is_night_shift: false,
            repeat_late_schedule: 0
        });
        setFormErrors({});
        setSelectedWorkshift(null);
        setFilteredDepartments([]);
        setFilteredLocations([]);
        setTabValidationState({
            basic: false,
            assignment: false,
            location: false,
            departments: false
        });
    };

    const resetTimeSettingsForm = () => {
        setTimeSettingsData({
            start_time: '',
            end_time: '',
            break_duration_minutes: 60,
            flexible_hours: false,
            grace_period_minutes: 15,
            is_night_shift: false,
            repeat_late_schedule: 0
        });
    };

    const resetEmployeeAssignmentForm = () => {
        setEmployeeAssignmentData({
            workshift_id: '',
            employee_id_list: [],
            effective_from: '',
            effective_to: '',
            is_current: true,
            company_id: '',
            location_id: '',
            department_id: ''
        });
        setEmployees([]);
        setSelectedEmployees([]);
        setEmployeeSearchTerm('');

        // Reset the employee filter state
        setEmployeeFilter({ status: '' });

        resetAssignmentConfirmationForm();
    };

    const is24HourShift = (startTime, endTime) => {
        return startTime && endTime && startTime === endTime;
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.name.trim()) {
            errors.name = 'Shift name is required';
        }

        if (!formData.start_time) {
            errors.start_time = 'Start time is required';
        }

        if (!formData.end_time) {
            errors.end_time = 'End time is required';
        }

        // if (formData.start_time && formData.end_time && !formData.is_night_shift) {
        //     if (formData.start_time >= formData.end_time) {
        //         errors.end_time = 'End time must be after start time for regular shifts';
        //     }
        // }

        if (formData.break_duration_minutes < 0) {
            errors.break_duration_minutes = 'Break duration cannot be negative';
        }

        if (formData.grace_period_minutes < 0 || formData.grace_period_minutes > 120) {
            errors.grace_period_minutes = 'Grace period must be between 0 and 120 minutes';
        }

        if (formData.repeat_late_schedule < 0) {
            errors.repeat_late_schedule = 'Repeat late schedule cannot be negative';
        }

        if (!formData.company || formData.company.length === 0) {
            errors.company = 'At least one company must be selected';
        }

        if (!formData.selected_location || formData.selected_location.length === 0) {
            errors.selected_location = 'At least one location must be selected';
        }

        if (!formData.department || formData.department.length === 0) {
            errors.department = 'At least one department must be selected';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create work shifts', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (workshift) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit work shifts', 'warning');
            return;
        }
        setSelectedWorkshift(workshift);
        const newFormData = {
            company: workshift.company || [],
            selected_location: workshift.location || [], // Initialize with location data
            department: workshift.department || [],
            location: workshift.location || [],
            name: workshift.name || '',
            start_time: workshift.start_time || '',
            end_time: workshift.end_time || '',
            break_duration_minutes: workshift.break_duration_minutes || 60,
            flexible_hours: workshift.flexible_hours || false,
            grace_period_minutes: workshift.grace_period_minutes || 15,
            is_night_shift: workshift.is_night_shift || false,
            repeat_late_schedule: workshift.repeat_late_schedule || 0
        };
        setFormData(newFormData);
        setFormErrors({});

        updateTabValidationState(newFormData);
        setShowEditModal(true);
    };

    const handleEmployeeAssignmentClick = (workshift) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to assign employee', 'warning');
            return;
        }
        setSelectedWorkshift(workshift);
        setEmployeeAssignmentData(prev => ({
            ...prev,
            workshift_id: workshift.id
        }));
        resetEmployeeAssignmentForm();
        setEmployeeAssignmentData(prev => ({
            ...prev,
            workshift_id: workshift.id
        }));
        setShowEmployeeSelectionModal(true); // Changed from setShowEmployeeAssignmentModal
    };

    const handleProceedToAssignment = () => {
        if (selectedEmployees.length === 0) {
            showAlert('Please select at least one employee', 'danger');
            return;
        }
        setShowEmployeeSelectionModal(false);
        setShowAssignmentConfirmationModal(true);
    };

    const handleAssignmentConfirmationChange = (e) => {
        const { name, value, type, checked } = e.target;
        setAssignmentConfirmationData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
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

    // Optimized name mapping functions
    const getCompanyNames = useCallback((companyIds) => {
        if (!companyIds || !Array.isArray(companyIds)) return [];
        return companyIds.map(id => {
            const company = companies.find(c => c.id === id);
            return company ? company.name : `Company ${id}`;
        }).filter(Boolean);
    }, [companies]);

    const getDepartmentNames = useCallback((departmentIds) => {
        if (!departmentIds || !Array.isArray(departmentIds)) return [];
        return departmentIds.map(id => {
            const dept = departments.find(d => d.id === id);
            return dept ? dept.name : `Department ${id}`;
        }).filter(Boolean);
    }, [departments]);

    const getLocationNames = useCallback((locationIds) => {
        if (!locationIds || !Array.isArray(locationIds)) return [];
        return locationIds.map(id => {
            const loc = locations.find(l => l.id === id);
            return loc ? loc.name : `Location ${id}`;
        }).filter(Boolean);
    }, [locations]);

    const handleViewClick = (workshift) => {
        setSelectedWorkshift(workshift);
        setShowViewModal(true);
    };

    const handleDeleteClick = (workshift) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete work shifts', 'warning');
            return;
        }
        setSelectedWorkshift(workshift);
        setShowDeleteModal(true);
    };

    const handleTimeSettingsClick = (workshift) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit time settings', 'warning');
            return;
        }
        setSelectedWorkshift(workshift);
        setTimeSettingsData({
            start_time: workshift.start_time || '',
            end_time: workshift.end_time || '',
            break_duration_minutes: workshift.break_duration_minutes || 60,
            flexible_hours: workshift.flexible_hours || false,
            grace_period_minutes: workshift.grace_period_minutes || 15,
            is_night_shift: workshift.is_night_shift || false,
            repeat_late_schedule: workshift.repeat_late_schedule || 0
        });
        setShowTimeSettingsModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        const newFormData = {
            ...formData,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        };
        setFormData(newFormData);

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }

        // Use setTimeout to prevent infinite loops
        setTimeout(() => {
            updateTabValidationState(newFormData);
        }, 0);
    };

    const handleTimeSettingsChange = (e) => {
        const { name, value, type, checked } = e.target;
        setTimeSettingsData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
        }));
    };

    const handleEmployeeAssignmentChange = (e) => {
        const { name, value, type, checked } = e.target;
        setEmployeeAssignmentData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleMultiSelectChange = (field, value) => {
        const newFormData = {
            ...formData,
            [field]: formData[field]?.includes(value)
                ? formData[field].filter(item => item !== value)
                : [...(formData[field] || []), value]
        };
        setFormData(newFormData);

        // Use setTimeout to prevent infinite loops
        setTimeout(() => {
            updateTabValidationState(newFormData);
        }, 0);
    };

    const handleEmployeeSelect = (employeeId) => {
        setSelectedEmployees(prev => {
            if (prev.includes(employeeId)) {
                return prev.filter(id => id !== employeeId);
            } else {
                return [...prev, employeeId];
            }
        });
    };

    const handleSelectAllEmployees = () => {
        const filteredEmployeeIds = filteredEmployees.map(emp => emp.employee.employee_id);

        // Check if all filtered employees are already selected
        const allFilteredSelected = filteredEmployeeIds.every(id => selectedEmployees.includes(id));

        if (allFilteredSelected) {
            // Deselect all filtered employees (keep others that were selected but not in current filter)
            const newSelection = selectedEmployees.filter(id => !filteredEmployeeIds.includes(id));
            setSelectedEmployees(newSelection);
        } else {
            // Add all filtered employees to selection (avoiding duplicates)
            const newSelection = [...new Set([...selectedEmployees, ...filteredEmployeeIds])];
            setSelectedEmployees(newSelection);
        }
    };

    // Filter employees based on search term
    const filteredEmployees = useMemo(() => {
        let filtered = employees;

        // Apply search filter
        if (employeeSearchTerm) {
            const searchLower = employeeSearchTerm.toLowerCase();
            filtered = filtered.filter(emp => {
                const employee = emp.employee;
                return (
                    employee.employee_id?.toLowerCase().includes(searchLower) ||
                    employee.employee_first_name?.toLowerCase().includes(searchLower) ||
                    employee.employee_middle_name?.toLowerCase().includes(searchLower) ||
                    employee.employee_last_name?.toLowerCase().includes(searchLower) ||
                    employee.employee_full_name?.toLowerCase().includes(searchLower)
                );
            });
        }

        // Apply status filter
        if (employeeFilter.status) {
            switch (employeeFilter.status) {
                case 'assigned':
                    // Employee has a valid work schedule with actual values and is current
                    filtered = filtered.filter(emp =>
                        emp.work_schedule &&
                        emp.work_schedule.workshift !== null &&
                        emp.work_schedule.effective_from !== null &&
                        emp.work_schedule.effective_to !== null &&
                        emp.work_schedule.is_current === true
                    );
                    break;
                case 'unassigned':
                    // Employee has no work_schedule OR work_schedule has null values OR is not current
                    filtered = filtered.filter(emp =>
                        !emp.work_schedule ||
                        emp.work_schedule.workshift === null ||
                        emp.work_schedule.effective_from === null ||
                        emp.work_schedule.effective_to === null ||
                        emp.work_schedule.is_current === false
                    );
                    break;
                case 'selected':
                    filtered = filtered.filter(emp => selectedEmployees.includes(emp.employee.employee_id));
                    break;
                default:
                    break;
            }
        }

        return filtered;
    }, [employees, employeeSearchTerm, employeeFilter.status, selectedEmployees]);

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createWorkshift(formData);
            setShowAddModal(false);
            resetForm();
            await fetchWorkshifts();
            showAlert('Work shift created successfully!', 'success');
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
            // console.log('Updating workshift with data:', formData);
            // console.log('Selected workshift ID:', selectedWorkshift.id);
            await updateWorkshift(selectedWorkshift.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchWorkshifts();
            showAlert('Work shift updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleTimeSettingsSubmit = async () => {
        setSubmitLoading(true);
        try {
            await updateTimeSettings(selectedWorkshift.id, timeSettingsData);
            setShowTimeSettingsModal(false);
            resetTimeSettingsForm();
            await fetchWorkshifts();
            showAlert('Time settings updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEmployeeAssignmentSubmit = async () => {
        if (!selectedWorkshift?.id || selectedEmployees.length === 0 ||
            !assignmentConfirmationData.effective_from || !assignmentConfirmationData.effective_to) {
            showAlert('Please fill all required fields and select at least one employee', 'danger');
            return;
        }

        // Validate date range
        if (new Date(assignmentConfirmationData.effective_from) >= new Date(assignmentConfirmationData.effective_to)) {
            showAlert('Effective To date must be after Effective From date', 'danger');
            return;
        }

        setSubmitLoading(true);
        try {
            const assignmentData = {
                workshift_id: selectedWorkshift.id,
                employee_id_list: selectedEmployees,
                effective_from: assignmentConfirmationData.effective_from,
                effective_to: assignmentConfirmationData.effective_to,
                is_current: assignmentConfirmationData.is_current
            };

            const result = await bulkAssignEmployees(assignmentData);
            setShowAssignmentConfirmationModal(false);
            resetEmployeeAssignmentForm();
            resetAssignmentConfirmationForm(); // New reset function

            showAlert(
                `Successfully assigned ${selectedEmployees.length} employees to workshift. ${result.errors?.length || 0} errors occurred.`,
                result.errors?.length > 0 ? 'warning' : 'success'
            );
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };


    const resetAssignmentConfirmationForm = () => {
        setAssignmentConfirmationData({
            effective_from: '',
            effective_to: '',
            is_current: true
        });
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteWorkshift(selectedWorkshift.id);
            setShowDeleteModal(false);
            await fetchWorkshifts();
            showAlert('Work shift deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedWorkshift(null);
        }
    };

    // Utility functions
    const formatTime = (timeString) => {
        if (!timeString) return 'N/A';
        try {
            const [hours, minutes] = timeString.split(':');
            const hour12 = parseInt(hours) % 12 || 12;
            const ampm = parseInt(hours) >= 12 ? 'PM' : 'AM';
            return `${hour12}:${minutes} ${ampm}`;
        } catch {
            return timeString;
        }
    };

    const calculateShiftDuration = (startTime, endTime, isNightShift) => {
        if (!startTime || !endTime) return 'N/A';

        try {
            const [startHours, startMinutes] = startTime.split(':').map(Number);
            const [endHours, endMinutes] = endTime.split(':').map(Number);

            let totalMinutes;

            if (isNightShift && endHours < startHours) {
                totalMinutes = (24 * 60) - (startHours * 60 + startMinutes) + (endHours * 60 + endMinutes);
            } else {
                totalMinutes = (endHours * 60 + endMinutes) - (startHours * 60 + startMinutes);
            }

            const hours = Math.floor(totalMinutes / 60);
            const minutes = totalMinutes % 60;

            return `${hours}h ${minutes}m`;
        } catch {
            return 'N/A';
        }
    };

    // Enhanced filtered workshifts with proper ID-based filtering
    const filteredWorkshifts = useMemo(() => {
        // console.log('Filtering workshifts:', {
        //     total: workshifts.length,
        //     searchTerm,
        //     companyFilter,
        //     departmentFilter,
        //     locationFilter
        // });

        return workshifts.filter(workshift => {
            // Search filter
            const matchesSearch = searchTerm === '' || (() => {
                const searchLower = searchTerm.toLowerCase();

                // Check workshift name
                if (workshift.name?.toLowerCase().includes(searchLower)) return true;

                // Check company names
                if (workshift.company && Array.isArray(workshift.company)) {
                    const companyNames = workshift.company.map(companyId => {
                        const company = companies.find(c => c.id === companyId);
                        return company?.name || '';
                    }).filter(Boolean);

                    if (companyNames.some(name => name.toLowerCase().includes(searchLower))) return true;
                }

                // Check department names
                if (workshift.department && Array.isArray(workshift.department)) {
                    const departmentNames = workshift.department.map(deptId => {
                        const dept = departments.find(d => d.id === deptId);
                        return dept?.name || '';
                    }).filter(Boolean);

                    if (departmentNames.some(name => name.toLowerCase().includes(searchLower))) return true;
                }

                // Check location names
                if (workshift.location && Array.isArray(workshift.location)) {
                    const locationNames = workshift.location.map(locId => {
                        const loc = locations.find(l => l.id === locId);
                        return loc?.name || '';
                    }).filter(Boolean);

                    if (locationNames.some(name => name.toLowerCase().includes(searchLower))) return true;
                }

                return false;
            })();

            // Company filter
            const matchesCompany = companyFilter === '' || (() => {
                if (!workshift.company || !Array.isArray(workshift.company)) return false;

                const selectedCompanyObj = companies.find(c => c.name === companyFilter);
                if (!selectedCompanyObj) return false;

                return workshift.company.includes(selectedCompanyObj.id);
            })();

            // Department filter
            const matchesDepartment = departmentFilter === '' || (() => {
                if (!workshift.department || !Array.isArray(workshift.department)) return false;

                const selectedDepartmentObj = departments.find(d => d.name === departmentFilter);
                if (!selectedDepartmentObj) return false;

                return workshift.department.includes(selectedDepartmentObj.id);
            })();

            // Location filter
            const matchesLocation = locationFilter === '' || (() => {
                if (!workshift.location || !Array.isArray(workshift.location)) return false;

                const selectedLocationObj = locations.find(l => l.name === locationFilter);
                if (!selectedLocationObj) return false;

                return workshift.location.includes(selectedLocationObj.id);
            })();

            const result = matchesSearch && matchesCompany && matchesDepartment && matchesLocation;

            return result;
        });
    }, [workshifts, searchTerm, companyFilter, departmentFilter, locationFilter, companies, departments, locations]);

    // Pagination
    const totalPages = Math.ceil(filteredWorkshifts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentWorkshifts = filteredWorkshifts.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, departmentFilter, locationFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setDepartmentFilter('');
        setLocationFilter('');
        setCurrentPage(1);

        // Reset filtered options to show all
        setFilteredFilterDepartments(departments);
        setFilteredFilterLocations(locations);
    };

    // Get unique values for filters from actual workshift data
    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(
            workshifts.flatMap(ws => {
                if (!ws.company || !Array.isArray(ws.company)) return [];
                return ws.company.map(companyId => {
                    const company = companies.find(c => c.id === companyId);
                    return company?.name;
                }).filter(Boolean);
            })
        )].sort();

        const departmentNames = [...new Set(
            workshifts.flatMap(ws => {
                if (!ws.department || !Array.isArray(ws.department)) return [];
                return ws.department.map(deptId => {
                    const dept = departments.find(d => d.id === deptId);
                    return dept?.name;
                }).filter(Boolean);
            })
        )].sort();

        const locationNames = [...new Set(
            workshifts.flatMap(ws => {
                if (!ws.location || !Array.isArray(ws.location)) return [];
                return ws.location.map(locId => {
                    const loc = locations.find(l => l.id === locId);
                    return loc?.name;
                }).filter(Boolean);
            })
        )].sort();

        return { companyNames, departmentNames, locationNames };
    }, [workshifts, companies, departments, locations]);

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
                            {!tabValidationState.assignment && <li className="text-danger fs-12">• Company Assignment required</li>}
                            {!tabValidationState.location && <li className="text-danger fs-12">• Location Assignment required</li>}
                            {!tabValidationState.departments && <li className="text-danger fs-12">• Department Assignment required</li>}
                        </ul>
                    </div>
                )}
            </div>
        );
    };

    // PERMISSION LOADING CHECK
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Work Shifts Management" />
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
                <PageTitle subName="Attendance Management" title="Work Shifts Management" />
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
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.departments ? 'primary' : 'success'}>
                                        Departments {loadingStates.departments ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.locations ? 'primary' : 'success'}>
                                        Locations {loadingStates.locations ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.workshifts ? 'primary' : 'success'}>
                                        Work Shifts {loadingStates.workshifts ? '...' : '✓'}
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
        <PageAccessGuard featureName="workshifts" requiredAction="view">
            <>
                <PageTitle subName="Attendance Management" title="Work Shifts Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">Work Shifts</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Work Shift
                                        </Button>
                                    )}
                                </div>

                                {/* Enhanced Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search work shifts..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => setLocationFilter(e.target.value)}
                                            disabled={!companyFilter}
                                        >
                                            <option value="">All Locations</option>
                                            {filteredFilterLocations.map(loc => (
                                                <option key={`loc-filter-${loc.id}`} value={loc.name}>
                                                    {loc.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                            disabled={!companyFilter}
                                        >
                                            <option value="">All Departments</option>
                                            {filteredFilterDepartments.map(dept => (
                                                <option key={`dept-filter-${dept.id}`} value={dept.name}>
                                                    {dept.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !departmentFilter && !locationFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>


                                {/* Enhanced Filter Summary */}
                                {(searchTerm || companyFilter || departmentFilter || locationFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredWorkshifts.length} of {workshifts.length} work shifts
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {departmentFilter}</span>}
                                            {locationFilter && <span className="ms-1">• Location: {locationFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentWorkshifts.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Work Shifts Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredWorkshifts.length === 0 && workshifts.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating work shifts for your company"
                                            }
                                        </p>
                                        {filteredWorkshifts.length === 0 && workshifts.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <Button variant="primary" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Work Shift
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Shift Name</th>
                                                    <th>Company</th>
                                                    <th>Department</th>
                                                    <th>Location</th>
                                                    <th>Time</th>
                                                    <th>Duration</th>
                                                    <th>Break</th>
                                                    <th>Grace Period</th>
                                                    <th>Late Schedule</th>
                                                    <th style={{ width: '180px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentWorkshifts.map((workshift, idx) => (
                                                    <tr key={`workshift-${workshift.id}-${idx}`}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className={`avatar-sm ${workshift.is_night_shift ? 'bg-dark' : 'bg-primary'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center`}>
                                                                    <IconifyIcon
                                                                        icon={workshift.is_night_shift ? "solar:moon-broken" : "solar:sun-broken"}
                                                                        className={`${workshift.is_night_shift ? 'text-dark' : 'text-primary'} fs-18`}
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {workshift.name}
                                                                    </span>
                                                                    <div className="d-flex gap-1 mt-1">
                                                                        {workshift.flexible_hours && (
                                                                            <Badge bg="info" className="fs-11">Flexible</Badge>
                                                                        )}
                                                                        {workshift.is_night_shift && (
                                                                            <Badge bg="dark" className="fs-11">Night</Badge>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {getCompanyNames(workshift.company)?.map((company, index) => (
                                                                    <Badge key={index} bg="secondary" className="fs-11">
                                                                        {company}
                                                                    </Badge>
                                                                ))}
                                                                {(!workshift.company || workshift.company.length === 0) && (
                                                                    <span className="text-muted fs-13">No companies assigned</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {workshift.department && workshift.department.map((deptId, index) => {
                                                                    const dept = departments.find(d => d.id === deptId);
                                                                    const company = companies.find(c => c.id === dept?.company);
                                                                    const location = locations.find(l => l.id === dept?.location);

                                                                    return dept ? (
                                                                        <div key={index} className="mb-1">
                                                                            <Badge bg="info" className="fs-11">
                                                                                {dept.name}
                                                                            </Badge>
                                                                            {/* <br />
                                                                            <small className="text-muted">
                                                                                {company?.name} - {location?.name}
                                                                            </small> */}
                                                                        </div>
                                                                    ) : null;
                                                                })}
                                                                {(!workshift.department || workshift.department.length === 0) && (
                                                                    <span className="text-muted fs-13">No departments</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {workshift.location && workshift.location.map((locId, index) => {
                                                                    const location = locations.find(l => l.id === locId);
                                                                    const company = companies.find(c => c.id === location?.company);

                                                                    return location ? (
                                                                        <div key={index} className="mb-1">
                                                                            <Badge bg="success" className="fs-11">
                                                                                {location.name}
                                                                            </Badge>
                                                                            {/* <br />
                                                                            <small className="text-muted">
                                                                                {company?.name}
                                                                            </small> */}
                                                                        </div>
                                                                    ) : null;
                                                                })}
                                                                {(!workshift.location || workshift.location.length === 0) && (
                                                                    <span className="text-muted fs-13">No locations</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column">
                                                                <span className="fs-13 text-dark">
                                                                    {formatTime(workshift.start_time)} - {formatTime(workshift.end_time)}
                                                                </span>
                                                                {workshift.is_night_shift && (
                                                                    <small className="text-muted">Night Shift</small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {calculateShiftDuration(workshift.start_time, workshift.end_time, workshift.is_night_shift)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="warning" className="fs-12">
                                                                {workshift.break_duration_minutes} min
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="success" className="fs-12">
                                                                {workshift.grace_period_minutes} min
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="danger" className="fs-12">
                                                                {workshift.repeat_late_schedule || 0}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Shift"
                                                                    onClick={() => handleViewClick(workshift)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-warning"
                                                                        size="sm"
                                                                        title="Assign Employees"
                                                                        onClick={() => handleEmployeeAssignmentClick(workshift)}
                                                                    >
                                                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        size="sm"
                                                                        title="Time Settings"
                                                                        onClick={() => handleTimeSettingsClick(workshift)}
                                                                    >
                                                                        <IconifyIcon icon="solar:clock-circle-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Shift"
                                                                        onClick={() => handleEditClick(workshift)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Shift"
                                                                        onClick={() => handleDeleteClick(workshift)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredWorkshifts.length)} of {filteredWorkshifts.length} work shifts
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

                {/* Employee Assignment Modal */}
                <Modal
                    show={showEmployeeSelectionModal}
                    onHide={() => setShowEmployeeSelectionModal(false)}
                    size="xl"
                    centered
                    backdrop="static"  // Prevents closing when clicking outside
                    keyboard={false}   // Prevents closing with Escape key
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Select Employees for Work Shift Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedWorkshift && (
                            <div>
                                <div className="mb-4 p-3 bg-light rounded">
                                    <h6 className="mb-1">Work Shift: {selectedWorkshift.name}</h6>
                                    <p className="text-muted mb-0">
                                        {formatTime(selectedWorkshift.start_time)} - {formatTime(selectedWorkshift.end_time)}
                                    </p>
                                </div>

                                <Form>
                                    {/* Employee Filters */}
                                    <h6 className="mb-3">Filter Employees</h6>
                                    <Row className="mb-4">
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    name="company_id"
                                                    value={employeeAssignmentData.company_id}
                                                    onChange={handleEmployeeAssignmentChange}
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
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Location (Optional)</Form.Label>
                                                <Form.Select
                                                    name="location_id"
                                                    value={employeeAssignmentData.location_id}
                                                    onChange={handleEmployeeAssignmentChange}
                                                    disabled={!employeeAssignmentData.company_id}
                                                >
                                                    <option value="">All Locations</option>
                                                    {locations
                                                        .filter(loc => loc.company == employeeAssignmentData.company_id)
                                                        .map(location => (
                                                            <option key={location.id} value={location.id}>
                                                                {location.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Department (Optional)</Form.Label>
                                                <Form.Select
                                                    name="department_id"
                                                    value={employeeAssignmentData.department_id}
                                                    onChange={handleEmployeeAssignmentChange}
                                                    disabled={!employeeAssignmentData.company_id}
                                                >
                                                    <option value="">All Departments</option>
                                                    {departments
                                                        .filter(dept => {
                                                            const companyMatch = dept.company == employeeAssignmentData.company_id;
                                                            const locationMatch = !employeeAssignmentData.location_id ||
                                                                dept.location == employeeAssignmentData.location_id;
                                                            return companyMatch && locationMatch;
                                                        })
                                                        .map(department => (
                                                            <option key={department.id} value={department.id}>
                                                                {department.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {/* Employee Search and Selection */}
                                    {employeeAssignmentData.company_id && (
                                        <>
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <div>
                                                    <h6 className="mb-1">Available Employees</h6>
                                                    <small className="text-muted">
                                                        {selectedEmployees.length} of {filteredEmployees.length} employees selected
                                                    </small>
                                                </div>
                                            </div>

                                            {/* Enhanced Filter and Search Controls */}
                                            <div className="mb-4">
                                                <Row className="g-3 align-items-end">
                                                    {/* Search Input */}
                                                    <Col md={6}>
                                                        <Form.Label className="fw-semibold mb-2">Search Employees</Form.Label>
                                                        <InputGroup>
                                                            <InputGroup.Text className="bg-light border-end-0">
                                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                                            </InputGroup.Text>
                                                            <Form.Control
                                                                type="text"
                                                                placeholder="Search by name or ID..."
                                                                value={employeeSearchTerm}
                                                                onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                                className="border-start-0 ps-0"
                                                            />
                                                            {employeeSearchTerm && (
                                                                <InputGroup.Text
                                                                    className="bg-light border-start-0 cursor-pointer"
                                                                    onClick={() => setEmployeeSearchTerm('')}
                                                                    style={{ cursor: 'pointer' }}
                                                                >
                                                                    <IconifyIcon icon="solar:close-circle-broken" className="text-muted" />
                                                                </InputGroup.Text>
                                                            )}
                                                        </InputGroup>
                                                    </Col>

                                                    {/* Status Filter */}
                                                    <Col md={4}>
                                                        <Form.Label className="fw-semibold mb-2">Filter by Status</Form.Label>
                                                        <Form.Select
                                                            value={employeeFilter.status}
                                                            onChange={(e) => setEmployeeFilter({ ...employeeFilter, status: e.target.value })}
                                                            className="form-select"
                                                        >
                                                            <option value="">All Employees</option>
                                                            <option value="assigned">Currently Assigned</option>
                                                            <option value="unassigned">Unassigned</option>
                                                            <option value="selected">Selected Only</option>
                                                        </Form.Select>
                                                    </Col>

                                                    {/* Select All Button */}
                                                    <Col md={2}>
                                                        <Button
                                                            variant={selectedEmployees.length === filteredEmployees.length ? "outline-danger" : "outline-primary"}
                                                            size="sm"
                                                            onClick={handleSelectAllEmployees}
                                                            className="w-100 d-flex align-items-center justify-content-center gap-1"
                                                            disabled={filteredEmployees.length === 0}
                                                        >
                                                            <IconifyIcon
                                                                icon={selectedEmployees.length === filteredEmployees.length
                                                                    ? "solar:close-square-broken"
                                                                    : "solar:check-square-broken"}
                                                            />
                                                            {selectedEmployees.length === filteredEmployees.length ? 'Deselect All' : 'Select All'}
                                                        </Button>
                                                    </Col>
                                                </Row>

                                                {/* Filter Status Indicators */}
                                                <div className="d-flex flex-wrap gap-2 mt-3">
                                                    <span className="badge bg-light text-dark border d-flex align-items-center gap-1">
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-12" />
                                                        Total: {employees.length}
                                                    </span>
                                                    <span className="badge bg-success-subtle text-success border border-success-subtle d-flex align-items-center gap-1">
                                                        <IconifyIcon icon="solar:check-circle-broken" className="fs-12" />
                                                        Assigned: {employees.filter(emp =>
                                                            emp.work_schedule &&
                                                            emp.work_schedule.workshift !== null &&
                                                            emp.work_schedule.effective_from !== null &&
                                                            emp.work_schedule.effective_to !== null &&
                                                            emp.work_schedule.is_current === true
                                                        ).length}
                                                    </span>
                                                    <span className="badge bg-warning-subtle text-warning border border-warning-subtle d-flex align-items-center gap-1">
                                                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-12" />
                                                        Unassigned: {employees.filter(emp =>
                                                            !emp.work_schedule ||
                                                            emp.work_schedule.workshift === null ||
                                                            emp.work_schedule.effective_from === null ||
                                                            emp.work_schedule.effective_to === null ||
                                                            emp.work_schedule.is_current === false
                                                        ).length}
                                                    </span>
                                                    {selectedEmployees.length > 0 && (
                                                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle d-flex align-items-center gap-1">
                                                            <IconifyIcon icon="solar:user-check-rounded-broken" className="fs-12" />
                                                            Selected: {selectedEmployees.length}
                                                        </span>
                                                    )}
                                                    {(employeeSearchTerm || employeeFilter.status) && (
                                                        <span className="badge bg-info-subtle text-info border border-info-subtle d-flex align-items-center gap-1">
                                                            <IconifyIcon icon="solar:filter-broken" className="fs-12" />
                                                            Filtered: {filteredEmployees.length}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Active Filters Display */}
                                                {(employeeSearchTerm || employeeFilter.status) && (
                                                    <div className="mt-2 d-flex flex-wrap gap-2 align-items-center">
                                                        <small className="text-muted fw-semibold">Active Filters:</small>
                                                        {employeeSearchTerm && (
                                                            <span className="badge bg-secondary d-flex align-items-center gap-1">
                                                                Search: &quot;{employeeSearchTerm}&quot;
                                                                <IconifyIcon
                                                                    icon="solar:close-circle-broken"
                                                                    className="fs-12 cursor-pointer"
                                                                    onClick={() => setEmployeeSearchTerm('')}
                                                                    style={{ cursor: 'pointer' }}
                                                                />
                                                            </span>
                                                        )}
                                                        {employeeFilter.status && (
                                                            <span className="badge bg-secondary d-flex align-items-center gap-1">
                                                                Status: {employeeFilter.status === 'assigned' ? 'Currently Assigned' :
                                                                    employeeFilter.status === 'unassigned' ? 'Unassigned' :
                                                                        employeeFilter.status === 'selected' ? 'Selected Only' : employeeFilter.status}
                                                                <IconifyIcon
                                                                    icon="solar:close-circle-broken"
                                                                    className="fs-12 cursor-pointer"
                                                                    onClick={() => setEmployeeFilter({ ...employeeFilter, status: '' })}
                                                                    style={{ cursor: 'pointer' }}
                                                                />
                                                            </span>
                                                        )}
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="p-0 text-decoration-none"
                                                            onClick={() => {
                                                                setEmployeeSearchTerm('');
                                                                setEmployeeFilter({ status: '' });
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                            Clear All Filters
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Selection Summary Bar - keep existing code */}
                                            {selectedEmployees.length > 0 && (
                                                <div className="bg-primary bg-opacity-10 border border-primary rounded p-3 mb-3">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-16" />
                                                            </div>
                                                            <div>
                                                                <span className="fw-semibold text-primary">
                                                                    {selectedEmployees.length} Employee{selectedEmployees.length !== 1 ? 's' : ''} Selected
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    Ready for work shift assignment
                                                                </small>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={() => setSelectedEmployees([])}
                                                        >
                                                            Clear Selection
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}

                                            {loadingStates.employees ? (
                                                <div className="text-center py-5">
                                                    <div className="spinner-border text-primary mb-3" role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                    <h6 className="text-muted">Loading employees...</h6>
                                                    <p className="text-muted mb-0">Please wait while we fetch employee data</p>
                                                </div>
                                            ) : filteredEmployees.length === 0 ? (
                                                <div className="text-center py-5">
                                                    <div className="avatar-xl bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted" />
                                                    </div>
                                                    <h6 className="text-muted mb-2">No employees found</h6>
                                                    <p className="text-muted mb-3">
                                                        {employees.length === 0
                                                            ? "Try adjusting your filter criteria to see available employees"
                                                            : employeeFilter.status
                                                                ? `No ${employeeFilter.status} employees found${employeeSearchTerm ? ` matching "${employeeSearchTerm}"` : ''}`
                                                                : employeeSearchTerm
                                                                    ? `No employees found matching "${employeeSearchTerm}"`
                                                                    : "Try adjusting your search term or filter settings"
                                                        }
                                                    </p>
                                                    <div className="d-flex gap-2 justify-content-center">
                                                        {employeeSearchTerm && (
                                                            <Button variant="outline-secondary" size="sm" onClick={() => setEmployeeSearchTerm('')}>
                                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                                Clear Search
                                                            </Button>
                                                        )}
                                                        {employeeFilter.status && (
                                                            <Button variant="outline-primary" size="sm" onClick={() => setEmployeeFilter({ status: '' })}>
                                                                <IconifyIcon icon="solar:filter-broken" className="me-1" />
                                                                Clear Filter
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="employee-list-container">
                                                    <div className="row g-3" style={{ maxHeight: '450px', overflowY: 'auto', paddingRight: '8px' }}>
                                                        {filteredEmployees.map((emp) => {
                                                            const isSelected = selectedEmployees.includes(emp.employee.employee_id);
                                                            const fullName = emp.employee.employee_full_name ||
                                                                `${emp.employee.employee_first_name || ''} ${emp.employee.employee_last_name || ''}`.trim() ||
                                                                'Unknown Name';

                                                            // Get initials for avatar
                                                            const getInitials = (name) => {
                                                                const names = name.split(' ');
                                                                if (names.length >= 2) {
                                                                    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
                                                                }
                                                                return name.substring(0, 2).toUpperCase();
                                                            };

                                                            return (
                                                                <div key={emp.employee.employee_id} className="col-12">
                                                                    <div
                                                                        className={`employee-card border-0 shadow-sm cursor-pointer transition-all border-light hover-shadow`}
                                                                        onClick={() => handleEmployeeSelect(emp.employee.employee_id)}
                                                                        style={{
                                                                            cursor: 'pointer',
                                                                            transition: 'all 0.2s ease',
                                                                            border: isSelected ? '2px solid var(--bs-primary)' : '1px solid var(--bs-border-color)'
                                                                        }}
                                                                    >
                                                                        <div className="card-body p-3">
                                                                            <div className="d-flex align-items-start gap-3">
                                                                                {/* Selection Checkbox */}
                                                                                <div className="mt-1">
                                                                                    <Form.Check
                                                                                        type="checkbox"
                                                                                        checked={isSelected}
                                                                                        onChange={() => { }}
                                                                                        className={`custom-checkbox ${isSelected ? 'checked' : ''}`}
                                                                                    />
                                                                                </div>


                                                                                {/* Employee Details */}
                                                                                <div className="flex-grow-1">
                                                                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                                                                        <div>
                                                                                            <h6 className={`mb-1 ${isSelected ? 'text-primary' : 'text-dark'}`}>
                                                                                                {fullName}
                                                                                            </h6>
                                                                                            <div className="d-flex gap-2 align-items-center">
                                                                                                <span className="badge bg-light text-dark border">
                                                                                                    <IconifyIcon icon="solar:id-card-broken" className="me-1" />
                                                                                                    {emp.employee.employee_id}
                                                                                                </span>
                                                                                                {emp.employee.employee_department_name && (
                                                                                                    <span className="badge bg-info-subtle text-info border border-info-subtle">
                                                                                                        <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                                                                        {emp.employee.employee_department_name}
                                                                                                    </span>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>

                                                                                        {/* Selection Status Icon */}
                                                                                        {isSelected && (
                                                                                            <div className="text-primary">
                                                                                                <IconifyIcon icon="solar:check-circle-bold" className="fs-20" />
                                                                                            </div>
                                                                                        )}
                                                                                    </div>

                                                                                    {/* Current Work Schedule Status */}
                                                                                    <div className="mt-2">
                                                                                        {emp.work_schedule &&
                                                                                            emp.work_schedule.workshift !== null &&
                                                                                            emp.work_schedule.effective_from !== null &&
                                                                                            emp.work_schedule.effective_to !== null &&
                                                                                            emp.work_schedule.is_current === true ? (
                                                                                            <div className="bg-success bg-opacity-10 border border-success-subtle rounded p-2">
                                                                                                <div className="d-flex justify-content-between align-items-start">
                                                                                                    <div className="flex-grow-1">
                                                                                                        <div className="d-flex align-items-center gap-2 mb-1">
                                                                                                            <IconifyIcon icon="solar:clock-circle-bold" className="text-success fs-14" />
                                                                                                            <span className="fw-semibold text-success fs-13">
                                                                                                                {emp.work_schedule.workshift_name || 'Current Work Shift'}
                                                                                                            </span>
                                                                                                        </div>
                                                                                                        <div className="d-flex flex-wrap gap-2 align-items-center">
                                                                                                            <small className="text-muted">
                                                                                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                                                                                {emp.work_schedule.effective_from ?
                                                                                                                    new Date(emp.work_schedule.effective_from).toLocaleDateString('en-US', {
                                                                                                                        month: 'short',
                                                                                                                        day: 'numeric',
                                                                                                                        year: 'numeric'
                                                                                                                    }) : 'N/A'}
                                                                                                            </small>
                                                                                                            <small className="text-muted">→</small>
                                                                                                            <small className="text-muted">
                                                                                                                {emp.work_schedule.effective_to ?
                                                                                                                    new Date(emp.work_schedule.effective_to).toLocaleDateString('en-US', {
                                                                                                                        month: 'short',
                                                                                                                        day: 'numeric',
                                                                                                                        year: 'numeric'
                                                                                                                    }) : 'N/A'}
                                                                                                            </small>
                                                                                                        </div>
                                                                                                    </div>
                                                                                                    <div className="ms-2">
                                                                                                        <span className="badge bg-success">
                                                                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                                                                            Active
                                                                                                        </span>
                                                                                                    </div>
                                                                                                </div>
                                                                                            </div>
                                                                                        ) : emp.work_schedule &&
                                                                                            (emp.work_schedule.workshift !== null ||
                                                                                                emp.work_schedule.effective_from !== null ||
                                                                                                emp.work_schedule.effective_to !== null) &&
                                                                                            emp.work_schedule.is_current === false ? (
                                                                                            // Has some schedule data but not currently active
                                                                                            <div className="bg-info bg-opacity-10 border border-info-subtle rounded p-2">
                                                                                                <div className="d-flex justify-content-between align-items-start">
                                                                                                    <div className="flex-grow-1">
                                                                                                        <div className="d-flex align-items-center gap-2 mb-1">
                                                                                                            <IconifyIcon icon="solar:clock-circle-broken" className="text-info fs-14" />
                                                                                                            <span className="fw-semibold text-info fs-13">
                                                                                                                {emp.work_schedule.workshift_name || 'Scheduled Work Shift'}
                                                                                                            </span>
                                                                                                        </div>
                                                                                                        <div className="d-flex flex-wrap gap-2 align-items-center">
                                                                                                            <small className="text-muted">
                                                                                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                                                                                {emp.work_schedule.effective_from ?
                                                                                                                    new Date(emp.work_schedule.effective_from).toLocaleDateString('en-US', {
                                                                                                                        month: 'short',
                                                                                                                        day: 'numeric',
                                                                                                                        year: 'numeric'
                                                                                                                    }) : 'N/A'}
                                                                                                            </small>
                                                                                                            <small className="text-muted">→</small>
                                                                                                            <small className="text-muted">
                                                                                                                {emp.work_schedule.effective_to ?
                                                                                                                    new Date(emp.work_schedule.effective_to).toLocaleDateString('en-US', {
                                                                                                                        month: 'short',
                                                                                                                        day: 'numeric',
                                                                                                                        year: 'numeric'
                                                                                                                    }) : 'N/A'}
                                                                                                            </small>
                                                                                                        </div>
                                                                                                    </div>
                                                                                                    <div className="ms-2">
                                                                                                        <span className="badge bg-info">
                                                                                                            <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                                                                            Scheduled
                                                                                                        </span>
                                                                                                    </div>
                                                                                                </div>
                                                                                            </div>
                                                                                        ) : (
                                                                                            // Truly unassigned (no work_schedule or all null values)
                                                                                            <div className="bg-warning bg-opacity-10 border border-warning-subtle rounded p-2">
                                                                                                <div className="d-flex align-items-center gap-2">
                                                                                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning fs-14" />
                                                                                                    <span className="fw-semibold text-warning fs-13">
                                                                                                        No Active Work Shift
                                                                                                    </span>
                                                                                                    <span className="badge bg-warning ms-auto">
                                                                                                        Unassigned
                                                                                                    </span>
                                                                                                </div>
                                                                                                <small className="text-muted mt-1 d-block">
                                                                                                    This employee needs a work shift assignment
                                                                                                </small>
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>

                                                    {/* Results Summary Footer */}
                                                    <div className="mt-3 p-3 bg-light rounded border">
                                                        <div className="d-flex justify-content-between align-items-center">
                                                            <small className="text-muted">
                                                                Showing {filteredEmployees.length} of {employees.length} employees
                                                                {employeeSearchTerm && ` matching "${employeeSearchTerm}"`}
                                                            </small>
                                                            <div className="d-flex gap-2">
                                                                <span className="badge bg-success">
                                                                    {filteredEmployees.filter(emp =>
                                                                        emp.work_schedule &&
                                                                        emp.work_schedule.workshift !== null &&
                                                                        emp.work_schedule.effective_from !== null &&
                                                                        emp.work_schedule.effective_to !== null &&
                                                                        emp.work_schedule.is_current === true
                                                                    ).length} Active Assignments
                                                                </span>
                                                                <span className="badge bg-info">
                                                                    {filteredEmployees.filter(emp =>
                                                                        emp.work_schedule &&
                                                                        (emp.work_schedule.workshift !== null ||
                                                                            emp.work_schedule.effective_from !== null ||
                                                                            emp.work_schedule.effective_to !== null) &&
                                                                        emp.work_schedule.is_current === false
                                                                    ).length} Scheduled
                                                                </span>
                                                                <span className="badge bg-warning">
                                                                    {filteredEmployees.filter(emp =>
                                                                        !emp.work_schedule ||
                                                                        (emp.work_schedule.workshift === null &&
                                                                            emp.work_schedule.effective_from === null &&
                                                                            emp.work_schedule.effective_to === null)
                                                                    ).length} Unassigned
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}

                                </Form>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEmployeeSelectionModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleProceedToAssignment}
                            disabled={selectedEmployees.length === 0 || !employeeAssignmentData.company_id}
                        >
                            <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                            Proceed with {selectedEmployees.length} Employee{selectedEmployees.length !== 1 ? 's' : ''} Selected
                        </Button>
                    </Modal.Footer>
                </Modal>
                <Modal
                    show={showAssignmentConfirmationModal}
                    onHide={() => setShowAssignmentConfirmationModal(false)}
                    size="lg"
                    centered
                    backdrop="static"  // Prevents closing when clicking outside
                    keyboard={false}   // Prevents closing with Escape key
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Confirm Work Shift Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedWorkshift && (
                            <div>
                                {/* Work Shift Details */}
                                <div className="mb-4 p-3 bg-primary bg-opacity-10 rounded border border-primary">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className={`avatar-md ${selectedWorkshift.is_night_shift ? 'bg-dark' : 'bg-primary'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center`}>
                                            <IconifyIcon
                                                icon={selectedWorkshift.is_night_shift ? "solar:moon-broken" : "solar:sun-broken"}
                                                className={`${selectedWorkshift.is_night_shift ? 'text-dark' : 'text-primary'} fs-24`}
                                            />
                                        </div>
                                        <div>
                                            <h6 className="mb-1 text-primary">Work Shift: {selectedWorkshift.name}</h6>
                                            <p className="text-muted mb-0">
                                                {formatTime(selectedWorkshift.start_time)} - {formatTime(selectedWorkshift.end_time)}
                                            </p>
                                            <small className="text-muted">
                                                Duration: {calculateShiftDuration(selectedWorkshift.start_time, selectedWorkshift.end_time, selectedWorkshift.is_night_shift)}
                                            </small>
                                        </div>
                                    </div>
                                </div>

                                {/* Assignment Details Form */}
                                <Form className="mb-4">
                                    <h6 className="mb-3">Assignment Details</h6>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="effective_from"
                                                    value={assignmentConfirmationData.effective_from}
                                                    onChange={handleAssignmentConfirmationChange}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Effective To <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    name="effective_to"
                                                    value={assignmentConfirmationData.effective_to}
                                                    onChange={handleAssignmentConfirmationChange}
                                                    min={assignmentConfirmationData.effective_from}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={12}>
                                            <Form.Check
                                                type="checkbox"
                                                name="is_current"
                                                checked={assignmentConfirmationData.is_current}
                                                onChange={handleAssignmentConfirmationChange}
                                                label="Set as Current Active Schedule"
                                                className="mb-3"
                                            />
                                            <Form.Text className="text-muted">
                                                If checked, this will become the active work schedule for the selected employees.
                                            </Form.Text>
                                        </Col>
                                    </Row>
                                </Form>

                                <hr />

                                {/* Selected Employees List */}
                                <div className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="mb-0">Selected Employees ({selectedEmployees.length})</h6>
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => {
                                                setShowAssignmentConfirmationModal(false);
                                                setShowEmployeeSelectionModal(true);
                                            }}
                                        >
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Modify Selection
                                        </Button>
                                    </div>

                                    <div className="border rounded p-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        {selectedEmployees.map((employeeId) => {
                                            const empData = employees.find(emp => emp.employee.employee_id === employeeId);
                                            if (!empData) return null;

                                            const emp = empData.employee;
                                            return (
                                                <div key={employeeId} className="p-3 mb-2 bg-light rounded border">
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div className="flex-grow-1">
                                                            <h6 className="mb-1 fs-14">
                                                                {emp.employee_full_name ||
                                                                    `${emp.employee_first_name || ''} ${emp.employee_last_name || ''}`.trim() ||
                                                                    'Unknown Name'}
                                                            </h6>
                                                            <div className="d-flex gap-2 align-items-center mb-2">
                                                                <small className="text-muted">ID: {emp.employee_id}</small>
                                                                {emp.employee_department_name && (
                                                                    <Badge bg="info" className="fs-11">
                                                                        {emp.employee_department_name}
                                                                    </Badge>
                                                                )}
                                                            </div>

                                                            {/* Show current assignment that will be replaced */}
                                                            {empData.work_schedule && (
                                                                <div className="bg-warning bg-opacity-10 p-2 rounded border border-warning">
                                                                    <small className="text-warning fw-semibold d-block">
                                                                        Will replace: {empData.work_schedule.workshift_name}
                                                                    </small>
                                                                    <small className="text-muted">
                                                                        Current period: {empData.work_schedule.effective_from ?
                                                                            new Date(empData.work_schedule.effective_from).toLocaleDateString() : 'N/A'} - {empData.work_schedule.effective_to ?
                                                                                new Date(empData.work_schedule.effective_to).toLocaleDateString() : 'N/A'}
                                                                    </small>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="text-danger p-0"
                                                            onClick={() => {
                                                                setSelectedEmployees(prev => prev.filter(id => id !== employeeId));
                                                            }}
                                                            title="Remove from selection"
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="fs-16" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Assignment Summary */}
                                {assignmentConfirmationData.effective_from && assignmentConfirmationData.effective_to && (
                                    <div className="bg-success bg-opacity-10 p-3 rounded border border-success">
                                        <h6 className="text-success mb-2">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            Assignment Summary
                                        </h6>
                                        <div className="row">
                                            <div className="col-md-6">
                                                <small className="text-muted d-block">Assignment Period:</small>
                                                <span className="fw-semibold">
                                                    {new Date(assignmentConfirmationData.effective_from).toLocaleDateString()} - {new Date(assignmentConfirmationData.effective_to).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="col-md-6">
                                                <small className="text-muted d-block">Status:</small>
                                                <Badge bg={assignmentConfirmationData.is_current ? 'success' : 'secondary'}>
                                                    {assignmentConfirmationData.is_current ? 'Active Schedule' : 'Scheduled Assignment'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="mt-2">
                                            <small className="text-muted d-block">Total Employees:</small>
                                            <span className="fw-semibold">{selectedEmployees.length} employee{selectedEmployees.length !== 1 ? 's' : ''} will be assigned</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            variant="secondary"
                            onClick={() => setShowAssignmentConfirmationModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="outline-primary"
                            onClick={() => {
                                setShowAssignmentConfirmationModal(false);
                                setShowEmployeeSelectionModal(true);
                            }}
                        >
                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                            Back to Selection
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleEmployeeAssignmentSubmit}
                            disabled={submitLoading || selectedEmployees.length === 0 || !assignmentConfirmationData.effective_from || !assignmentConfirmationData.effective_to}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Confirm Assignment ({selectedEmployees.length} Employee{selectedEmployees.length !== 1 ? 's' : ''})
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Add Work Shift Modal */}
                <Modal
                    show={showAddModal}
                    onHide={() => setShowAddModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Work Shift
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title="Basic Information">
                                <Form>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Shift Name <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleInputChange}
                                                    placeholder="e.g., Morning Shift, Night Shift"
                                                    isInvalid={!!formErrors.name}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.name}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Start Time <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="start_time"
                                                    value={formData.start_time}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.start_time}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.start_time}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>End Time <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="end_time"
                                                    value={formData.end_time}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.end_time}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.end_time}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {is24HourShift(formData.start_time, formData.end_time) && (
                                        <Row>
                                            <Col md={12}>
                                                <Alert variant="info" className="mb-3">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon icon="solar:info-circle-bold" className="me-2 fs-18" />
                                                        <div>
                                                            <strong>24-Hour Shift Detected</strong>
                                                            <p className="mb-0 mt-1">This work shift will operate as a continuous 24-hour shift since start and end times are the same.</p>
                                                        </div>
                                                    </div>
                                                </Alert>
                                            </Col>
                                        </Row>
                                    )}

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Break Duration (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="break_duration_minutes"
                                                    value={formData.break_duration_minutes}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    isInvalid={!!formErrors.break_duration_minutes}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.break_duration_minutes}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Grace Period (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="grace_period_minutes"
                                                    value={formData.grace_period_minutes}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="120"
                                                    isInvalid={!!formErrors.grace_period_minutes}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.grace_period_minutes}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Check Late Attendence Every (e.g. 2 hours)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="repeat_late_schedule"
                                                    value={formData.repeat_late_schedule}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    isInvalid={!!formErrors.repeat_late_schedule}
                                                />
                                                <Form.Text className="text-muted">
                                                    0 means disabled
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.repeat_late_schedule}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="flexible_hours"
                                                checked={formData.flexible_hours}
                                                onChange={handleInputChange}
                                                label="Flexible Hours"
                                                className="mb-3"
                                            />
                                        </Col>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="is_night_shift"
                                                checked={formData.is_night_shift}
                                                onChange={handleInputChange}
                                                label="Night Shift"
                                                className="mb-3"
                                            />
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="assignment" title="Company Assignment">
                                <div className="mb-3">
                                    <Form.Label>Select Companies <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose companies first</p>
                                </div>

                                <Row>
                                    {companies.map((company) => (
                                        <Col md={6} key={company.id} className="mb-3">
                                            <div
                                                className={`border rounded p-3 cursor-pointer h-100 ${formData.company?.includes(company.id)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('company', company.id)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:buildings-broken" className="fs-24 me-3 text-primary" />
                                                    <div>
                                                        <h6 className="mb-1">{company.name}</h6>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={formData.company?.includes(company.id) || false}
                                                            onChange={() => { }}
                                                            label="Assign to this company"
                                                            className="text-muted"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.company && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.company}</div>
                                )}
                            </Tab>

                            <Tab eventKey="location" title="Location Assignment">
                                <div className="mb-4">
                                    <div className="d-flex align-items-center mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                        <span className="text-muted">Select locations based on chosen companies</span>
                                    </div>

                                    {formData.company && formData.company.length === 0 && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                            Please select at least one company first to see available locations.
                                        </Alert>
                                    )}
                                </div>

                                {formData.company && formData.company.length > 0 && (
                                    <Form>
                                        <div className="mb-3">
                                            <Form.Label className="fw-semibold mb-3">
                                                <IconifyIcon icon="solar:map-point-broken" className="me-2" />
                                                Locations <span className="text-danger">*</span>
                                            </Form.Label>

                                            {filteredLocations.length === 0 ? (
                                                <div className="text-center py-4 border rounded bg-light">
                                                    <IconifyIcon icon="solar:map-point-broken" className="fs-48 text-muted mb-2" />
                                                    <p className="text-muted mb-2">No locations available for selected companies</p>
                                                    <small className="text-danger">At least one location is required</small>
                                                </div>
                                            ) : (
                                                <Row>
                                                    {filteredLocations.map((loc) => (
                                                        <Col md={6} key={loc.id} className="mb-3">
                                                            <div
                                                                className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.selected_location?.includes(loc.id)
                                                                    ? 'border-success bg-success bg-opacity-10 shadow-sm'
                                                                    : 'border-light-subtle hover-border-success'
                                                                    }`}
                                                                onClick={() => handleMultiSelectChange('selected_location', loc.id)}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                            >
                                                                <div className="d-flex align-items-center">
                                                                    <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.selected_location?.includes(loc.id)
                                                                        ? 'bg-success text-white'
                                                                        : 'bg-light-subtle text-success'
                                                                        }`}>
                                                                        <IconifyIcon icon="solar:map-point-broken" className="fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-1 fs-14">{loc.name}</h6>
                                                                        <div className="d-flex align-items-center">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={formData.selected_location?.includes(loc.id) || false}
                                                                                onChange={() => { }}
                                                                                className="me-2"
                                                                            />
                                                                            <small className="text-muted">
                                                                                {companies.find(c => c.id === loc.company)?.name || 'Unknown Company'}
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                    {formData.selected_location?.includes(loc.id) && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success fs-20" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                </Row>
                                            )}
                                        </div>
                                    </Form>
                                )}
                            </Tab>

                            <Tab eventKey="departments" title="Department Assignment">
                                <div className="mb-4">
                                    <div className="d-flex align-items-center mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                        <span className="text-muted">Departments are filtered based on selected companies and locations</span>
                                    </div>

                                    {(!formData.company || formData.company.length === 0) && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                            Please select companies and locations first to see available departments.
                                        </Alert>
                                    )}

                                    {formData.company && formData.company.length > 0 && (!formData.selected_location || formData.selected_location.length === 0) && (
                                        <Alert variant="info" className="mb-3">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            Select locations to see filtered departments.
                                        </Alert>
                                    )}
                                </div>

                                {formData.company && formData.company.length > 0 && formData.selected_location && formData.selected_location.length > 0 && (
                                    <Form>
                                        <div className="mb-4">
                                            <Form.Label className="fw-semibold mb-3">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                                Departments <span className="text-danger">*</span>
                                            </Form.Label>

                                            {filteredDepartments.length === 0 ? (
                                                <div className="text-center py-4 border rounded bg-light">
                                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-2" />
                                                    <p className="text-muted mb-2">No departments available for selected companies and locations</p>
                                                    <small className="text-danger">At least one department is required</small>
                                                </div>
                                            ) : (
                                                <Row>
                                                    {filteredDepartments.map((dept) => (
                                                        <Col md={6} key={dept.id} className="mb-3">
                                                            <div
                                                                className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.department?.includes(dept.id)
                                                                    ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                                                                    : 'border-light-subtle hover-border-primary'
                                                                    }`}
                                                                onClick={() => {
                                                                    handleMultiSelectChange('department', dept.id);
                                                                    // Also add to location array for final assignment
                                                                    if (!formData.location?.includes(dept.location)) {
                                                                        handleMultiSelectChange('location', dept.location);
                                                                    }
                                                                }}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                            >
                                                                <div className="d-flex align-items-center">
                                                                    <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.department?.includes(dept.id)
                                                                        ? 'bg-primary text-white'
                                                                        : 'bg-light-subtle text-primary'
                                                                        }`}>
                                                                        <IconifyIcon icon="solar:buildings-2-broken" className="fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-1 fs-14">{dept.name}</h6>
                                                                        <div className="d-flex align-items-center">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={formData.department?.includes(dept.id) || false}
                                                                                onChange={() => { }}
                                                                                className="me-2"
                                                                            />
                                                                            <small className="text-muted">
                                                                                {companies.find(c => c.id === dept.company)?.name || 'Unknown Company'}
                                                                                {dept.location && locations.find(l => l.id === dept.location) &&
                                                                                    ` - ${locations.find(l => l.id === dept.location).name}`
                                                                                }
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                    {formData.department?.includes(dept.id) && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-primary fs-20" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                </Row>
                                            )}
                                            {formErrors.department && (
                                                <div className="text-danger fs-13 mt-2">{formErrors.department}</div>
                                            )}
                                        </div>
                                    </Form>
                                )}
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
                                    Create Shift
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Work Shift Modal */}
                <Modal
                    show={showEditModal}
                    onHide={() => setShowEditModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Work Shift
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <Tabs defaultActiveKey="basic" className="mb-3">
                            <Tab eventKey="basic" title={
                                <TabHeader
                                    eventKey="basic"
                                    isValid={tabValidationState.basic}
                                    hasError={!!(formErrors.name || formErrors.start_time || formErrors.end_time || formErrors.break_duration_minutes || formErrors.grace_period_minutes || formErrors.repeat_late_schedule)}
                                >
                                    Basic Information
                                </TabHeader>
                            }>
                                <Form>
                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Shift Name <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleInputChange}
                                                    placeholder="e.g., Morning Shift, Night Shift"
                                                    isInvalid={!!formErrors.name}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.name}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Start Time <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="start_time"
                                                    value={formData.start_time}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.start_time}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.start_time}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>End Time <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="end_time"
                                                    value={formData.end_time}
                                                    onChange={handleInputChange}
                                                    isInvalid={!!formErrors.end_time}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.end_time}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {is24HourShift(formData.start_time, formData.end_time) && (
                                        <Row>
                                            <Col md={12}>
                                                <Alert variant="info" className="mb-3">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon icon="solar:info-circle-bold" className="me-2 fs-18" />
                                                        <div>
                                                            <strong>24-Hour Shift Detected</strong>
                                                            <p className="mb-0 mt-1">This work shift will operate as a continuous 24-hour shift since start and end times are the same.</p>
                                                        </div>
                                                    </div>
                                                </Alert>
                                            </Col>
                                        </Row>
                                    )}

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Break Duration (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="break_duration_minutes"
                                                    value={formData.break_duration_minutes}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    isInvalid={!!formErrors.break_duration_minutes}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.break_duration_minutes}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Grace Period (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="grace_period_minutes"
                                                    value={formData.grace_period_minutes}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    max="120"
                                                    isInvalid={!!formErrors.grace_period_minutes}
                                                />
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.grace_period_minutes}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Check Late Attendence Every (e.g. 2 hours)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="repeat_late_schedule"
                                                    value={formData.repeat_late_schedule}
                                                    onChange={handleInputChange}
                                                    min="0"
                                                    isInvalid={!!formErrors.repeat_late_schedule}
                                                />
                                                <Form.Text className="text-muted">
                                                    0 means disabled
                                                </Form.Text>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.repeat_late_schedule}
                                                </Form.Control.Feedback>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="flexible_hours"
                                                checked={formData.flexible_hours}
                                                onChange={handleInputChange}
                                                label="Flexible Hours"
                                                className="mb-3"
                                            />
                                        </Col>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="is_night_shift"
                                                checked={formData.is_night_shift}
                                                onChange={handleInputChange}
                                                label="Night Shift"
                                                className="mb-3"
                                            />
                                        </Col>
                                    </Row>
                                </Form>
                            </Tab>

                            <Tab eventKey="assignment" title={
                                <TabHeader
                                    eventKey="assignment"
                                    isValid={tabValidationState.assignment}
                                    hasError={!!formErrors.company}
                                >
                                    Company Assignment
                                </TabHeader>
                            }>
                                <div className="mb-3">
                                    <Form.Label>Select Companies <span className="text-danger">*</span></Form.Label>
                                    <p className="text-muted mb-3">Choose companies first</p>
                                </div>

                                <Row>
                                    {companies.map((company) => (
                                        <Col md={6} key={company.id} className="mb-3">
                                            <div
                                                className={`border rounded p-3 cursor-pointer h-100 ${formData.company?.includes(company.id)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light'
                                                    }`}
                                                onClick={() => handleMultiSelectChange('company', company.id)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:buildings-broken" className="fs-24 me-3 text-primary" />
                                                    <div>
                                                        <h6 className="mb-1">{company.name}</h6>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={formData.company?.includes(company.id) || false}
                                                            onChange={() => { }}
                                                            label="Assign to this company"
                                                            className="text-muted"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {formErrors.company && (
                                    <div className="text-danger fs-13 mt-2">{formErrors.company}</div>
                                )}
                            </Tab>

                            <Tab eventKey="location" title={
                                <TabHeader
                                    eventKey="location"
                                    isValid={tabValidationState.location}
                                    hasError={!!formErrors.selected_location}
                                >
                                    Location Assignment
                                </TabHeader>
                            }>
                                <div className="mb-4">
                                    <div className="d-flex align-items-center mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                        <span className="text-muted">Select locations based on chosen companies</span>
                                    </div>

                                    {formData.company && formData.company.length === 0 && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                            Please select at least one company first to see available locations.
                                        </Alert>
                                    )}
                                </div>

                                {formData.company && formData.company.length > 0 && (
                                    <Form>
                                        <div className="mb-3">
                                            <Form.Label className="fw-semibold mb-3">
                                                <IconifyIcon icon="solar:map-point-broken" className="me-2" />
                                                Locations <span className="text-danger">*</span>
                                            </Form.Label>

                                            {filteredLocations.length === 0 ? (
                                                <div className="text-center py-4 border rounded bg-light">
                                                    <IconifyIcon icon="solar:map-point-broken" className="fs-48 text-muted mb-2" />
                                                    <p className="text-muted mb-2">No locations available for selected companies</p>
                                                    <small className="text-danger">At least one location is required</small>
                                                </div>
                                            ) : (
                                                <Row>
                                                    {filteredLocations.map((loc) => (
                                                        <Col md={6} key={loc.id} className="mb-3">
                                                            <div
                                                                className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.selected_location?.includes(loc.id)
                                                                    ? 'border-success bg-success bg-opacity-10 shadow-sm'
                                                                    : 'border-light-subtle hover-border-success'
                                                                    }`}
                                                                onClick={() => handleMultiSelectChange('selected_location', loc.id)}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                            >
                                                                <div className="d-flex align-items-center">
                                                                    <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.selected_location?.includes(loc.id)
                                                                        ? 'bg-success text-white'
                                                                        : 'bg-light-subtle text-success'
                                                                        }`}>
                                                                        <IconifyIcon icon="solar:map-point-broken" className="fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-1 fs-14">{loc.name}</h6>
                                                                        <div className="d-flex align-items-center">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={formData.selected_location?.includes(loc.id) || false}
                                                                                onChange={() => { }}
                                                                                className="me-2"
                                                                            />
                                                                            <small className="text-muted">
                                                                                {companies.find(c => c.id === loc.company)?.name || 'Unknown Company'}
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                    {formData.selected_location?.includes(loc.id) && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success fs-20" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                </Row>
                                            )}
                                        </div>
                                    </Form>
                                )}
                            </Tab>

                            <Tab eventKey="departments" title={
                                <TabHeader
                                    eventKey="departments"
                                    isValid={tabValidationState.departments}
                                    hasError={!!formErrors.department}
                                >
                                    Department Assignment
                                </TabHeader>
                            }>
                                <div className="mb-4">
                                    <div className="d-flex align-items-center mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                        <span className="text-muted">Departments are filtered based on selected companies and locations</span>
                                    </div>

                                    {(!formData.company || formData.company.length === 0) && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                            Please select companies and locations first to see available departments.
                                        </Alert>
                                    )}

                                    {formData.company && formData.company.length > 0 && (!formData.selected_location || formData.selected_location.length === 0) && (
                                        <Alert variant="info" className="mb-3">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            Select locations to see filtered departments.
                                        </Alert>
                                    )}
                                </div>

                                {formData.company && formData.company.length > 0 && formData.selected_location && formData.selected_location.length > 0 && (
                                    <Form>
                                        <div className="mb-4">
                                            <Form.Label className="fw-semibold mb-3">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                                Departments <span className="text-danger">*</span>
                                            </Form.Label>

                                            {filteredDepartments.length === 0 ? (
                                                <div className="text-center py-4 border rounded bg-light">
                                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-2" />
                                                    <p className="text-muted mb-2">No departments available for selected companies and locations</p>
                                                    <small className="text-danger">At least one department is required</small>
                                                </div>
                                            ) : (
                                                <Row>
                                                    {filteredDepartments.map((dept) => (
                                                        <Col md={6} key={dept.id} className="mb-3">
                                                            <div
                                                                className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.department?.includes(dept.id)
                                                                    ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                                                                    : 'border-light-subtle hover-border-primary'
                                                                    }`}
                                                                onClick={() => {
                                                                    handleMultiSelectChange('department', dept.id);
                                                                    // Also add to location array for final assignment
                                                                    if (!formData.location?.includes(dept.location)) {
                                                                        handleMultiSelectChange('location', dept.location);
                                                                    }
                                                                }}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                            >
                                                                <div className="d-flex align-items-center">
                                                                    <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.department?.includes(dept.id)
                                                                        ? 'bg-primary text-white'
                                                                        : 'bg-light-subtle text-primary'
                                                                        }`}>
                                                                        <IconifyIcon icon="solar:buildings-2-broken" className="fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-1 fs-14">{dept.name}</h6>
                                                                        <div className="d-flex align-items-center">
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={formData.department?.includes(dept.id) || false}
                                                                                onChange={() => { }}
                                                                                className="me-2"
                                                                            />
                                                                            <small className="text-muted">
                                                                                {companies.find(c => c.id === dept.company)?.name || 'Unknown Company'}
                                                                                {dept.location && locations.find(l => l.id === dept.location) &&
                                                                                    ` - ${locations.find(l => l.id === dept.location).name}`
                                                                                }
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                    {formData.department?.includes(dept.id) && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-primary fs-20" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                </Row>
                                            )}
                                            {formErrors.department && (
                                                <div className="text-danger fs-13 mt-2">{formErrors.department}</div>
                                            )}
                                        </div>
                                    </Form>
                                )}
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
                                    Update Shift
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Time Settings Modal */}
                <Modal
                    show={showTimeSettingsModal}
                    onHide={() => setShowTimeSettingsModal(false)}
                    size="lg"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                            Update Time Settings
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedWorkshift && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Shift Name</label>
                                    <p className="text-muted mb-0">{selectedWorkshift.name}</p>
                                </div>

                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Start Time</Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="start_time"
                                                    value={timeSettingsData.start_time}
                                                    onChange={handleTimeSettingsChange}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>End Time</Form.Label>
                                                <Form.Control
                                                    type="time"
                                                    name="end_time"
                                                    value={timeSettingsData.end_time}
                                                    onChange={handleTimeSettingsChange}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Break Duration (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="break_duration_minutes"
                                                    value={timeSettingsData.break_duration_minutes}
                                                    onChange={handleTimeSettingsChange}
                                                    min="0"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Grace Period (minutes)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="grace_period_minutes"
                                                    value={timeSettingsData.grace_period_minutes}
                                                    onChange={handleTimeSettingsChange}
                                                    min="0"
                                                    max="120"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Repeat Late Schedule</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="repeat_late_schedule"
                                                    value={timeSettingsData.repeat_late_schedule}
                                                    onChange={handleTimeSettingsChange}
                                                    min="0"
                                                />
                                                <Form.Text className="text-muted">
                                                    Consecutive late arrivals allowed
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="flexible_hours"
                                                checked={timeSettingsData.flexible_hours}
                                                onChange={handleTimeSettingsChange}
                                                label="Flexible Hours"
                                                className="mb-3"
                                            />
                                        </Col>
                                        <Col md={6}>
                                            <Form.Check
                                                type="checkbox"
                                                name="is_night_shift"
                                                checked={timeSettingsData.is_night_shift}
                                                onChange={handleTimeSettingsChange}
                                                label="Night Shift"
                                                className="mb-3"
                                            />
                                        </Col>
                                    </Row>
                                </Form>

                                {timeSettingsData.start_time && timeSettingsData.end_time && (
                                    <div className="bg-light p-3 rounded mt-3">
                                        <label className="form-label fw-semibold">Preview</label>
                                        <div className="row">
                                            <div className="col-md-6">
                                                <small className="text-muted">Time Range:</small>
                                                <div>
                                                    <code className="text-primary">
                                                        {formatTime(timeSettingsData.start_time)} - {formatTime(timeSettingsData.end_time)}
                                                    </code>
                                                </div>
                                            </div>
                                            <div className="col-md-6">
                                                <small className="text-muted">Duration:</small>
                                                <div>
                                                    <Badge bg="info" className="fs-12">
                                                        {calculateShiftDuration(timeSettingsData.start_time, timeSettingsData.end_time, timeSettingsData.is_night_shift)}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowTimeSettingsModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleTimeSettingsSubmit}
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
                                    Update Time Settings
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Work Shift Modal */}
                <Modal
                    show={showViewModal}
                    onHide={() => setShowViewModal(false)}
                    size="lg"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Work Shift Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedWorkshift && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className={`avatar-xl ${selectedWorkshift.is_night_shift ? 'bg-dark' : 'bg-primary'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3`}>
                                        <IconifyIcon
                                            icon={selectedWorkshift.is_night_shift ? "solar:moon-broken" : "solar:sun-broken"}
                                            className={`${selectedWorkshift.is_night_shift ? 'text-dark' : 'text-primary'} fs-48`}
                                        />
                                    </div>
                                    <h4 className="mb-1">{selectedWorkshift.name}</h4>
                                    <p className="text-muted mb-0">
                                        {formatTime(selectedWorkshift.start_time)} - {formatTime(selectedWorkshift.end_time)}
                                    </p>
                                    {/* ADD THIS BLOCK */}
                                    {is24HourShift(selectedWorkshift.start_time, selectedWorkshift.end_time) && (
                                        <div className="mt-2">
                                            <Badge bg="info" className="fs-12">
                                                <IconifyIcon icon="solar:clock-circle-bold" className="me-1" />
                                                24-Hour Shift
                                            </Badge>
                                        </div>
                                    )}
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Duration</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-12">
                                                    {calculateShiftDuration(selectedWorkshift.start_time, selectedWorkshift.end_time, selectedWorkshift.is_night_shift)}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Break Duration</label>
                                            <p className="mb-0">
                                                <Badge bg="warning" className="fs-12">
                                                    {selectedWorkshift.break_duration_minutes} minutes
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Grace Period</label>
                                            <p className="mb-0">
                                                <Badge bg="success" className="fs-12">
                                                    {selectedWorkshift.grace_period_minutes} minutes
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Late Schedule</label>
                                            <p className="mb-0">
                                                <Badge bg="danger" className="fs-12">
                                                    {selectedWorkshift.repeat_late_schedule || 0} times
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Shift Type</label>
                                            <div className="d-flex flex-wrap gap-1">
                                                {selectedWorkshift.is_night_shift && (
                                                    <Badge bg="dark" className="fs-12">Night Shift</Badge>
                                                )}
                                                {selectedWorkshift.flexible_hours && (
                                                    <Badge bg="info" className="fs-12">Flexible Hours</Badge>
                                                )}
                                                {!selectedWorkshift.is_night_shift && !selectedWorkshift.flexible_hours && (
                                                    <Badge bg="primary" className="fs-12">Regular Shift</Badge>
                                                )}
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Assigned Companies</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {getCompanyNames(selectedWorkshift.company)?.map((company, index) => (
                                            <Badge key={index} bg="secondary" className="fs-12">
                                                {company}
                                            </Badge>
                                        )) || <span className="text-muted">None assigned</span>}
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Departments</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {getDepartmentNames(selectedWorkshift.department)?.length > 0 ? (
                                            getDepartmentNames(selectedWorkshift.department).map((dept, index) => (
                                                <Badge key={index} bg="info" className="fs-12">
                                                    {dept}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-muted">None assigned</span>
                                        )}
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Locations</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {getLocationNames(selectedWorkshift.location)?.length > 0 ? (
                                            getLocationNames(selectedWorkshift.location).map((location, index) => (
                                                <Badge key={index} bg="warning" className="fs-12">
                                                    {location}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-muted">None assigned</span>
                                        )}
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created At</label>
                                            <p className="text-muted mb-0">
                                                {selectedWorkshift.created_at ?
                                                    new Date(selectedWorkshift.created_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Unknown'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Updated</label>
                                            <p className="text-muted mb-0">
                                                {selectedWorkshift.updated_at ?
                                                    new Date(selectedWorkshift.updated_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    }) :
                                                    'Unknown'
                                                }
                                            </p>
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
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="warning"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEmployeeAssignmentClick(selectedWorkshift);
                                }}
                                className="me-2"
                            >
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                Assign Employees
                            </Button>
                        )}
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="info"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleTimeSettingsClick(selectedWorkshift);
                                }}
                                className="me-2"
                            >
                                <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                Time Settings
                            </Button>
                        )}
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedWorkshift);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Shift
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal
                    show={showDeleteModal}
                    onHide={() => setShowDeleteModal(false)}
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedWorkshift && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this work shift? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className={`avatar-md ${selectedWorkshift.is_night_shift ? 'bg-dark' : 'bg-primary'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center`}>
                                            <IconifyIcon
                                                icon={selectedWorkshift.is_night_shift ? "solar:moon-broken" : "solar:sun-broken"}
                                                className={`${selectedWorkshift.is_night_shift ? 'text-dark' : 'text-primary'} fs-24`}
                                            />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedWorkshift.name}</h6>
                                            <p className="text-muted mb-0">
                                                {formatTime(selectedWorkshift.start_time)} - {formatTime(selectedWorkshift.end_time)}
                                            </p>
                                        </div>
                                    </div>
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
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Shift
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                .employee-list-container {
                    position: relative;
                }

                .employee-card {
                    transition: all 0.3s ease;
                    position: relative;
                    overflow: hidden;
                }

                .employee-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1) !important;
                }

                .employee-card.border-primary {
                    box-shadow: 0 4px 15px rgba(13, 110, 253, 0.15) !important;
                }

                .hover-shadow:hover {
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1) !important;
                }

                .shadow-primary {
                    box-shadow: 0 4px 15px rgba(13, 110, 253, 0.15) !important;
                }

                .cursor-pointer {
                    cursor: pointer;
                }

                .transition-all {
                    transition: all 0.2s ease;
                }

                .custom-checkbox input[type="checkbox"] {
                    width: 1.2rem;
                    height: 1.2rem;
                    border-radius: 4px;
                    border: 2px solid #dee2e6;
                    background: white;
                    transition: all 0.2s ease;
                }

                .custom-checkbox input[type="checkbox"]:checked {
                    background-color: var(--bs-primary);
                    border-color: var(--bs-primary);
                }

                .custom-checkbox input[type="checkbox"]:hover {
                    border-color: var(--bs-primary);
                    box-shadow: 0 0 0 0.1rem rgba(13, 110, 253, 0.25);
                }

                .avatar-md {
                    width: 48px;
                    height: 48px;
                    font-size: 16px;
                    transition: all 0.2s ease;
                }

                .avatar-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 12px;
                }

                .avatar-xl {
                    width: 80px;
                    height: 80px;
                    font-size: 24px;
                }

                .badge {
                    font-size: 0.75rem;
                    font-weight: 500;
                    letter-spacing: 0.025em;
                }

                .bg-success-subtle {
                    background-color: rgba(25, 135, 84, 0.1) !important;
                }

                .text-success {
                    color: #198754 !important;
                }

                .border-success-subtle {
                    border-color: rgba(25, 135, 84, 0.2) !important;
                }

                .bg-warning-subtle {
                    background-color: rgba(255, 193, 7, 0.1) !important;
                }

                .border-warning-subtle {
                    border-color: rgba(255, 193, 7, 0.2) !important;
                }

                .bg-info-subtle {
                    background-color: rgba(13, 202, 240, 0.1) !important;
                }

                .text-info {
                    color: #0dcaf0 !important;
                }

                .border-info-subtle {
                    border-color: rgba(13, 202, 240, 0.2) !important;
                }

                /* Custom scrollbar for employee list */
                .employee-list-container .row {
                    scrollbar-width: thin;
                    scrollbar-color: #dee2e6 #f8f9fa;
                }

                .employee-list-container .row::-webkit-scrollbar {
                    width: 6px;
                }

                .employee-list-container .row::-webkit-scrollbar-track {
                    background: #f8f9fa;
                    border-radius: 3px;
                }

                .employee-list-container .row::-webkit-scrollbar-thumb {
                    background-color: #dee2e6;
                    border-radius: 3px;
                }

                .employee-list-container .row::-webkit-scrollbar-thumb:hover {
                    background-color: #adb5bd;
                }

                /* Improve form controls */
                .form-control:focus {
                    border-color: var(--bs-primary);
                    box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
                }

                .input-group-text {
                    transition: all 0.2s ease;
                }

                /* Animation for selection */
                @keyframes selectPulse {
                    0% {
                        transform: scale(1);
                    }
                    50% {
                        transform: scale(1.05);
                    }
                    100% {
                        transform: scale(1);
                    }
                }

                .employee-card.border-primary .avatar-md {
                    animation: selectPulse 0.3s ease;
                }

                /* Status indicators */
                .badge.bg-success {
                    background-color: #198754 !important;
                    color: white !important;
                }

                .badge.bg-warning {
                    background-color: #ffc107 !important;
                    color: #000 !important;
                }

                .badge.bg-info {
                    background-color: #0dcaf0 !important;
                    color: #000 !important;
                }

                .badge.bg-light {
                    background-color: #f8f9fa !important;
                    color: #495057 !important;
                }

                /* Responsive adjustments */
                @media (max-width: 768px) {
                    .employee-card .d-flex {
                        flex-direction: column;
                        align-items: flex-start !important;
                    }
                    
                    .employee-card .avatar-md {
                        width: 40px;
                        height: 40px;
                        font-size: 14px;
                    }
                    
                    .employee-card .flex-grow-1 {
                        width: 100%;
                        margin-top: 0.5rem;
                    }
                }

                /* Hover effects for better UX */
                .btn:hover {
                    transform: translateY(-1px);
                    transition: all 0.2s ease;
                }

                .card:hover .avatar-md {
                    transform: scale(1.05);
                }

                /* Loading animation */
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }

                .spinner-border {
                    animation: spin 1s linear infinite;
                }

                /* Filter button styles */
                .filter-btn {
                    transition: all 0.2s ease;
                    border-radius: 20px;
                    padding: 0.375rem 0.75rem;
                    font-size: 0.875rem;
                    font-weight: 500;
                    white-space: nowrap;
                }

                .filter-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
                }

                .filter-btn.btn-primary {
                    box-shadow: 0 2px 8px rgba(13, 110, 253, 0.3);
                }

                .filter-btn.btn-success {
                    box-shadow: 0 2px 8px rgba(25, 135, 84, 0.3);
                }

                .filter-btn.btn-warning {
                    box-shadow: 0 2px 8px rgba(255, 193, 7, 0.3);
                }

                .filter-btn.btn-info {
                    box-shadow: 0 2px 8px rgba(13, 202, 240, 0.3);
                }

                /* Improved badge spacing */
                .badge + .badge {
                    margin-left: 0.5rem;
                }

                /* Better focus states */
                .btn:focus,
                .form-control:focus,
                .form-select:focus {
                    outline: none;
                    box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
                }
            `}</style>

                <style jsx>{`
                .hover-border-primary:hover {
                    border-color: #0d6efd !important;
                }

                .hover-border-success:hover {
                    border-color: #198754 !important;
                }

                .transition-all {
                    transition: all 0.2s ease;
                }

                .cursor-pointer {
                    cursor: pointer;
                }


                /* Filter badge enhancements */
.badge.bg-success-subtle {
    background-color: rgba(25, 135, 84, 0.1) !important;
    color: #198754 !important;
}

.badge.bg-warning-subtle {
    background-color: rgba(255, 193, 7, 0.1) !important;
    color: #856404 !important;
}

.badge.bg-primary-subtle {
    background-color: rgba(13, 110, 253, 0.1) !important;
    color: #0d6efd !important;
}

.badge.bg-info-subtle {
    background-color: rgba(13, 202, 240, 0.1) !important;
    color: #055160 !important;
}

.border-success-subtle {
    border-color: rgba(25, 135, 84, 0.2) !important;
}

.border-warning-subtle {
    border-color: rgba(255, 193, 7, 0.2) !important;
}

.border-primary-subtle {
    border-color: rgba(13, 110, 253, 0.2) !important;
}

.border-info-subtle {
    border-color: rgba(13, 202, 240, 0.2) !important;
}

/* Filter controls styling */
.form-select:focus {
    border-color: #0d6efd;
    box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
}

/* Clickable filter badges */
.badge .fs-12[style*="cursor: pointer"]:hover {
    opacity: 0.7;
    transform: scale(1.1);
    transition: all 0.2s ease;
}

/* Filter summary animations */
.badge {
    transition: all 0.3s ease;
}

.badge:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* Enhanced input group styling */
.input-group-text.cursor-pointer:hover {
    background-color: #e9ecef !important;
    transform: scale(1.05);
    transition: all 0.2s ease;
}

/* Active filter indicator */
.badge.bg-secondary {
    background-color: #6c757d !important;
    color: white !important;
    position: relative;
    overflow: hidden;
}

.badge.bg-secondary::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    transition: left 0.5s;
}

.badge.bg-secondary:hover::before {
    left: 100%;
}

/* Status indicator improvements */
.badge.d-flex.align-items-center {
    padding: 0.375rem 0.75rem;
    font-size: 0.75rem;
    font-weight: 500;
    gap: 0.25rem;
}

/* Form label enhancements */
.form-label.fw-semibold {
    color: #495057;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
}

/* Button hover effects for filter controls */
.btn-outline-primary:hover,
.btn-outline-danger:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    transition: all 0.2s ease;
}

/* No results state improvements */
.avatar-xl.bg-light {
    border: 2px dashed #dee2e6;
    transition: all 0.3s ease;
}

.avatar-xl.bg-light:hover {
    border-color: #adb5bd;
    background-color: #f8f9fa !important;
}

/* Search input enhancements */
.input-group .form-control {
    border-left: none;
    padding-left: 0;
}

.input-group .form-control:focus {
    box-shadow: none;
    border-color: #0d6efd;
}

.input-group .input-group-text:first-child {
    border-right: none;
    background-color: #f8f9fa;
}

.input-group:focus-within .input-group-text {
    border-color: #0d6efd;
    background-color: #e7f1ff;
}

/* Filter section spacing */
.mb-4 .row.g-3 {
    margin-bottom: 1rem;
}

/* Responsive improvements */
@media (max-width: 768px) {
    .badge.d-flex.align-items-center {
        font-size: 0.7rem;
        padding: 0.25rem 0.5rem;
    }
    
    .form-label.fw-semibold {
        font-size: 0.8rem;
    }
    
    .input-group .form-control {
        font-size: 0.875rem;
    }
    
    .badge .fs-12 {
        font-size: 0.7rem !important;
    }
}

/* Loading state for filter section */
.filter-loading {
    opacity: 0.6;
    pointer-events: none;
    transition: opacity 0.3s ease;
}

/* Clear filters button styling */
.btn-link.text-decoration-none:hover {
    text-decoration: underline !important;
    color: #0d6efd !important;
}
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default WorkShiftsManagementPage;