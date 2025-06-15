'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

const WorkShiftsManagementPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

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
        department: [],
        location: [],
        name: '',
        start_time: '',
        end_time: '',
        break_duration_minutes: 60,
        flexible_hours: false,
        grace_period_minutes: 15,
        is_night_shift: false,
        repeat_late_schedule: 0 // New field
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
            console.log('Fetching companies...');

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
                console.log('Companies fetched:', data.length, 'companies');
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            console.error('Error fetching companies:', error);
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
            console.log('Fetching departments...');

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
                console.log('Departments fetched:', data.length, 'departments');
                return data;
            }
            throw new Error('Failed to fetch departments');
        } catch (error) {
            console.error('Error fetching departments:', error);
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
            console.log('Fetching locations...');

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
                console.log('Locations fetched:', data.length, 'locations');
                return data;
            }
            throw new Error('Failed to fetch locations');
        } catch (error) {
            console.error('Error fetching locations:', error);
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
                console.log('Employees fetched:', data.data?.length || 0, 'employees');
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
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
            console.log('Fetching workshifts...');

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
                console.log('Workshifts fetched:', Array.isArray(data) ? data.length : 0, 'workshifts');
            } else {
                throw new Error('Failed to fetch work shifts');
            }
        } catch (error) {
            console.error('Error fetching workshifts:', error);
            showAlert('Failed to fetch work shifts', 'danger');
        } finally {
            updateLoadingState('workshifts', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Unified initial data fetching - ONLY ONCE
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) {
            console.log('Initial data already fetched, skipping...');
            return;
        }

        try {
            console.log('Starting initial data fetch...');
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            const [companiesData, departmentsData, locationsData] = await Promise.all([
                fetchCompanies(),
                fetchDepartments(),
                fetchLocations()
            ]);

            console.log('Initial data fetch completed successfully');
            await fetchWorkshifts();

        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchWorkshifts, updateLoadingState, showAlert]);

    // Initial data loading - ONLY ONCE
    useEffect(() => {
        console.log('Component mounted, fetching initial data...');
        fetchInitialData();

        return () => {
            console.log('Component unmounting, cleaning up...');
        };
    }, []);

    // Hierarchical filtering for filter dropdowns
    useEffect(() => {
        if (companyFilter) {
            const companyId = companies.find(c => c.name === companyFilter)?.id;
            if (companyId) {
                const filtered_departments = departments.filter(dept => dept.company === companyId);
                const filtered_locations = locations.filter(loc => loc.company === companyId);
                setFilteredFilterDepartments(filtered_departments);
                setFilteredFilterLocations(filtered_locations);
            }
        } else {
            setFilteredFilterDepartments(departments);
            setFilteredFilterLocations(locations);
        }
        setDepartmentFilter('');
        setLocationFilter('');
    }, [companyFilter, departments, locations]);

    // Form filtering logic for modal
    useEffect(() => {
        if (formData.company && formData.company.length > 0) {
            const filtered_departments = departments.filter(dept =>
                formData.company.includes(dept.company)
            );
            const filtered_locations = locations.filter(loc =>
                formData.company.includes(loc.company)
            );
            setFilteredDepartments(filtered_departments);
            setFilteredLocations(filtered_locations);

            setFormData(prev => ({
                ...prev,
                department: prev.department.filter(deptId =>
                    filtered_departments.some(dept => dept.id === deptId)
                ),
                location: prev.location.filter(locId =>
                    filtered_locations.some(loc => loc.id === locId)
                )
            }));
        } else {
            setFilteredDepartments([]);
            setFilteredLocations([]);
            setFormData(prev => ({
                ...prev,
                department: [],
                location: []
            }));
        }
    }, [formData.company, departments, locations]);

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

    const validateTab = (tabKey, currentFormData = formData) => {
        switch (tabKey) {
            case 'basic':
                return !!(
                    currentFormData.name?.trim() &&
                    currentFormData.start_time &&
                    currentFormData.end_time &&
                    currentFormData.break_duration_minutes >= 0 &&
                    currentFormData.grace_period_minutes >= 0 &&
                    currentFormData.grace_period_minutes <= 120 &&
                    currentFormData.repeat_late_schedule >= 0 &&
                    (!currentFormData.is_night_shift ? currentFormData.start_time < currentFormData.end_time : true)
                );
            case 'assignment':
                return !!(currentFormData.company && currentFormData.company.length > 0);
            case 'departments':
                return !!(
                    currentFormData.department && currentFormData.department.length > 0 &&
                    currentFormData.location && currentFormData.location.length > 0
                );
            default:
                return false;
        }
    };

    const updateTabValidationState = (currentFormData = formData) => {
        setTabValidationState({
            basic: validateTab('basic', currentFormData),
            assignment: validateTab('assignment', currentFormData),
            departments: validateTab('departments', currentFormData)
        });
    };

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

        if (formData.start_time && formData.end_time && !formData.is_night_shift) {
            if (formData.start_time >= formData.end_time) {
                errors.end_time = 'End time must be after start time for regular shifts';
            }
        }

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

        if (!formData.department || formData.department.length === 0) {
            errors.department = 'At least one department must be selected';
        }

        if (!formData.location || formData.location.length === 0) {
            errors.location = 'At least one location must be selected';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (workshift) => {
        setSelectedWorkshift(workshift);
        const newFormData = {
            company: workshift.company || [],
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
        setShowEmployeeAssignmentModal(true);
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
        setSelectedWorkshift(workshift);
        setShowDeleteModal(true);
    };

    const handleTimeSettingsClick = (workshift) => {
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

        updateTabValidationState(newFormData);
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

        updateTabValidationState(newFormData);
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
        if (selectedEmployees.length === filteredEmployeeIds.length) {
            setSelectedEmployees([]);
        } else {
            setSelectedEmployees(filteredEmployeeIds);
        }
    };

    // Filter employees based on search term
    const filteredEmployees = useMemo(() => {
        if (!employeeSearchTerm) return employees;

        return employees.filter(emp => {
            const employee = emp.employee;
            const searchLower = employeeSearchTerm.toLowerCase();

            return (
                employee.employee_id?.toLowerCase().includes(searchLower) ||
                employee.employee_first_name?.toLowerCase().includes(searchLower) ||
                employee.employee_middle_name?.toLowerCase().includes(searchLower) ||
                employee.employee_last_name?.toLowerCase().includes(searchLower) ||
                employee.employee_full_name?.toLowerCase().includes(searchLower)
            );
        });
    }, [employees, employeeSearchTerm]);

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
            console.log('Updating workshift with data:', formData);
            console.log('Selected workshift ID:', selectedWorkshift.id);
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
        if (!employeeAssignmentData.workshift_id || selectedEmployees.length === 0 ||
            !employeeAssignmentData.effective_from || !employeeAssignmentData.effective_to) {
            showAlert('Please fill all required fields and select at least one employee', 'danger');
            return;
        }

        setSubmitLoading(true);
        try {
            const assignmentData = {
                workshift_id: employeeAssignmentData.workshift_id,
                employee_id_list: selectedEmployees,
                effective_from: employeeAssignmentData.effective_from,
                effective_to: employeeAssignmentData.effective_to,
                is_current: employeeAssignmentData.is_current
            };

            const result = await bulkAssignEmployees(assignmentData);
            setShowEmployeeAssignmentModal(false);
            resetEmployeeAssignmentForm();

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
        return workshifts.filter(workshift => {
            const matchesSearch = searchTerm === '' || (() => {
                const searchLower = searchTerm.toLowerCase();

                if (workshift.name?.toLowerCase().includes(searchLower)) return true;

                const companyNames = getCompanyNames(workshift.company);
                if (companyNames.some(name => name.toLowerCase().includes(searchLower))) return true;

                const departmentNames = getDepartmentNames(workshift.department);
                if (departmentNames.some(name => name.toLowerCase().includes(searchLower))) return true;

                const locationNames = getLocationNames(workshift.location);
                if (locationNames.some(name => name.toLowerCase().includes(searchLower))) return true;

                return false;
            })();

            const matchesCompany = companyFilter === '' || (() => {
                const selectedCompanyObj = companies.find(c => c.name === companyFilter);
                return selectedCompanyObj && workshift.company?.includes(selectedCompanyObj.id);
            })();

            const matchesDepartment = departmentFilter === '' || (() => {
                const selectedDepartmentObj = departments.find(d => d.name === departmentFilter);
                return selectedDepartmentObj && workshift.department?.includes(selectedDepartmentObj.id);
            })();

            const matchesLocation = locationFilter === '' || (() => {
                const selectedLocationObj = locations.find(l => l.name === locationFilter);
                return selectedLocationObj && workshift.location?.includes(selectedLocationObj.id);
            })();

            return matchesSearch && matchesCompany && matchesDepartment && matchesLocation;
        });
    }, [workshifts, searchTerm, companyFilter, departmentFilter, locationFilter, companies, departments, locations, getCompanyNames, getDepartmentNames, getLocationNames]);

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
        )];

        const departmentNames = [...new Set(
            workshifts.flatMap(ws => {
                if (!ws.department || !Array.isArray(ws.department)) return [];
                return ws.department.map(deptId => {
                    const dept = departments.find(d => d.id === deptId);
                    return dept?.name;
                }).filter(Boolean);
            })
        )];

        const locationNames = [...new Set(
            workshifts.flatMap(ws => {
                if (!ws.location || !Array.isArray(ws.location)) return [];
                return ws.location.map(locId => {
                    const loc = locations.find(l => l.id === locId);
                    return loc?.name;
                }).filter(Boolean);
            })
        )];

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
                            {!tabValidationState.departments && <li className="text-danger fs-12">• Departments & Locations required</li>}
                        </ul>
                    </div>
                )}
            </div>
        );
    };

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
                                <Button variant="primary" size="sm" onClick={handleAddClick}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Add Work Shift
                                </Button>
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
                                        value={departmentFilter}
                                        onChange={(e) => setDepartmentFilter(e.target.value)}
                                        disabled={!companyFilter}
                                    >
                                        <option value="">All Departments</option>
                                        {filteredFilterDepartments.map(dept => (
                                            <option key={dept.id} value={dept.name}>{dept.name}</option>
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
                                            <option key={loc.id} value={loc.name}>{loc.name}</option>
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
                                        {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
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
                                                <tr key={workshift.id}>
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
                                                            {getDepartmentNames(workshift.department)?.map((department, index) => (
                                                                <Badge key={index} bg="info" className="fs-11">
                                                                    {department}
                                                                </Badge>
                                                            ))}
                                                            {(!workshift.department || workshift.department.length === 0) && (
                                                                <span className="text-muted fs-13">No departments</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {getLocationNames(workshift.location)?.map((location, index) => (
                                                                <Badge key={index} bg="success" className="fs-11">
                                                                    {location}
                                                                </Badge>
                                                            ))}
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
                                                            <Button
                                                                variant="soft-warning"
                                                                size="sm"
                                                                title="Assign Employees"
                                                                onClick={() => handleEmployeeAssignmentClick(workshift)}
                                                            >
                                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="align-middle fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-info"
                                                                size="sm"
                                                                title="Time Settings"
                                                                onClick={() => handleTimeSettingsClick(workshift)}
                                                            >
                                                                <IconifyIcon icon="solar:clock-circle-broken" className="align-middle fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                title="Edit Shift"
                                                                onClick={() => handleEditClick(workshift)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                            </Button>
                                                            <Button
                                                                variant="soft-danger"
                                                                size="sm"
                                                                title="Delete Shift"
                                                                onClick={() => handleDeleteClick(workshift)}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                            </Button>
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
            <Modal show={showEmployeeAssignmentModal} onHide={() => setShowEmployeeAssignmentModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                        Assign Employees to Work Shift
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
                                {/* Assignment Details */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="effective_from"
                                                value={employeeAssignmentData.effective_from}
                                                onChange={handleEmployeeAssignmentChange}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Effective To <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="effective_to"
                                                value={employeeAssignmentData.effective_to}
                                                onChange={handleEmployeeAssignmentChange}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Form.Check
                                            type="checkbox"
                                            name="is_current"
                                            checked={employeeAssignmentData.is_current}
                                            onChange={handleEmployeeAssignmentChange}
                                            label="Set as Current Schedule"
                                        />
                                    </Col>
                                </Row>

                                <hr />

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
                                                    .filter(dept => dept.company == employeeAssignmentData.company_id)
                                                    .map(department => (
                                                        <option key={department.id} value={department.id}>
                                                            {department.name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Employee Search */}
                                {employeeAssignmentData.company_id && (
                                    <>
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h6 className="mb-0">Select Employees ({selectedEmployees.length} selected)</h6>
                                            <div className="d-flex gap-2">
                                                <InputGroup style={{ width: '300px' }}>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search employees..."
                                                        value={employeeSearchTerm}
                                                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={handleSelectAllEmployees}
                                                >
                                                    {selectedEmployees.length === filteredEmployees.length ? 'Deselect All' : 'Select All'}
                                                </Button>
                                            </div>
                                        </div>

                                        {loadingStates.employees ? (
                                            <div className="text-center py-4">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="mt-2 text-muted">Loading employees...</p>
                                            </div>
                                        ) : filteredEmployees.length === 0 ? (
                                            <div className="text-center py-4">
                                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted">No employees found</p>
                                                {employees.length === 0 ? (
                                                    <small className="text-muted">
                                                        Try adjusting your filter criteria
                                                    </small>
                                                ) : (
                                                    <small className="text-muted">
                                                        Try adjusting your search term
                                                    </small>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="border rounded p-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                {filteredEmployees.map((emp) => (
                                                    <div
                                                        key={emp.employee.employee_id}
                                                        className={`p-2 rounded mb-2 cursor-pointer ${selectedEmployees.includes(emp.employee.employee_id)
                                                                ? 'bg-primary bg-opacity-10 border border-primary'
                                                                : 'bg-light border'
                                                            }`}
                                                        onClick={() => handleEmployeeSelect(emp.employee.employee_id)}
                                                        style={{ cursor: 'pointer' }}
                                                    >
                                                        <div className="d-flex align-items-center">
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedEmployees.includes(emp.employee.employee_id)}
                                                                onChange={() => { }}
                                                                className="me-3"
                                                            />
                                                            <div className="flex-grow-1">
                                                                <div className="d-flex justify-content-between">
                                                                    <div>
                                                                        <h6 className="mb-1 fs-14">
                                                                            {emp.employee.employee_full_name ||
                                                                                `${emp.employee.employee_first_name || ''} ${emp.employee.employee_last_name || ''}`.trim() ||
                                                                                'Unknown Name'}
                                                                        </h6>
                                                                        <div className="d-flex gap-2 align-items-center">
                                                                            <small className="text-muted">
                                                                                ID: {emp.employee.employee_id}
                                                                            </small>
                                                                            {emp.employee.employee_department_name && (
                                                                                <Badge bg="info" className="fs-11">
                                                                                    {emp.employee.employee_department_name}
                                                                                </Badge>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-end">
                                                                        {emp.work_schedule && (
                                                                            <small className="text-success">
                                                                                Current: {emp.work_schedule.workshift_name}
                                                                            </small>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                            </Form>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEmployeeAssignmentModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleEmployeeAssignmentSubmit}
                        disabled={submitLoading || selectedEmployees.length === 0 || !employeeAssignmentData.effective_from || !employeeAssignmentData.effective_to}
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
                                Assign {selectedEmployees.length} Employee{selectedEmployees.length !== 1 ? 's' : ''}
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Add Work Shift Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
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
                                            <Form.Label>Repeat Late Schedule</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="repeat_late_schedule"
                                                value={formData.repeat_late_schedule}
                                                onChange={handleInputChange}
                                                min="0"
                                                isInvalid={!!formErrors.repeat_late_schedule}
                                            />
                                            <Form.Text className="text-muted">
                                                Number of consecutive late arrivals allowed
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
                                <p className="text-muted mb-3">Choose companies, departments, and locations for this shift (all required)</p>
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

                        <Tab eventKey="departments" title="Departments & Locations">
                            <div className="mb-4">
                                <div className="d-flex align-items-center mb-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                    <span className="text-muted">Departments and locations are filtered based on selected companies</span>
                                </div>

                                {formData.company && formData.company.length === 0 && (
                                    <Alert variant="warning" className="mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                        Please select at least one company first to see available departments and locations.
                                        All three fields (Company, Department, Location) are required.
                                    </Alert>
                                )}
                            </div>

                            {formData.company && formData.company.length > 0 && (
                                <Form>
                                    {/* Departments Section */}
                                    <div className="mb-4">
                                        <Form.Label className="fw-semibold mb-3">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                            Departments <span className="text-danger">*</span>
                                        </Form.Label>

                                        {filteredDepartments.length === 0 ? (
                                            <div className="text-center py-4 border rounded bg-light">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted mb-2">No departments available for selected companies</p>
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
                                                            onClick={() => handleMultiSelectChange('department', dept.id)}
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

                                    {/* Locations Section */}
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
                                                            className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.location?.includes(loc.id)
                                                                ? 'border-success bg-success bg-opacity-10 shadow-sm'
                                                                : 'border-light-subtle hover-border-success'
                                                                }`}
                                                            onClick={() => handleMultiSelectChange('location', loc.id)}
                                                            style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                        >
                                                            <div className="d-flex align-items-center">
                                                                <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.location?.includes(loc.id)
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
                                                                            checked={formData.location?.includes(loc.id) || false}
                                                                            onChange={() => { }}
                                                                            className="me-2"
                                                                        />
                                                                        <small className="text-muted">
                                                                            {companies.find(c => c.id === loc.company)?.name || 'Unknown Company'}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                                {formData.location?.includes(loc.id) && (
                                                                    <IconifyIcon icon="solar:check-circle-bold" className="text-success fs-20" />
                                                                )}
                                                            </div>
                                                        </div>
                                                    </Col>
                                                ))}
                                            </Row>
                                        )}
                                        {formErrors.location && (
                                            <div className="text-danger fs-13 mt-2">{formErrors.location}</div>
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
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="xl" centered>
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
                                            <Form.Label>Repeat Late Schedule</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="repeat_late_schedule"
                                                value={formData.repeat_late_schedule}
                                                onChange={handleInputChange}
                                                min="0"
                                                isInvalid={!!formErrors.repeat_late_schedule}
                                            />
                                            <Form.Text className="text-muted">
                                                Number of consecutive late arrivals allowed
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

                        {/* Same Company Assignment and Departments tabs as Add modal */}
                        <Tab eventKey="assignment" title={
                            <TabHeader
                                eventKey="assignment"
                                isValid={tabValidationState.assignment}
                                hasError={!!formErrors.company}
                            >
                                Company Assignment
                            </TabHeader>
                        }>
                            {/* Same content as Add modal */}
                            <div className="mb-3">
                                <Form.Label>Select Companies <span className="text-danger">*</span></Form.Label>
                                <p className="text-muted mb-3">Choose companies, departments, and locations for this shift (all required)</p>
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

                        <Tab eventKey="departments" title={
                            <TabHeader
                                eventKey="departments"
                                isValid={tabValidationState.departments}
                                hasError={!!(formErrors.department || formErrors.location)}
                            >
                                Departments & Locations
                            </TabHeader>
                        }>
                            {/* Same content as Add modal - departments and locations section */}
                            <div className="mb-4">
                                <div className="d-flex align-items-center mb-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="text-info me-2" />
                                    <span className="text-muted">Departments and locations are filtered based on selected companies</span>
                                </div>

                                {formData.company && formData.company.length === 0 && (
                                    <Alert variant="warning" className="mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                        Please select at least one company first to see available departments and locations.
                                        All three fields (Company, Department, Location) are required.
                                    </Alert>
                                )}
                            </div>

                            {formData.company && formData.company.length > 0 && (
                                <Form>
                                    {/* Same departments and locations content as Add modal */}
                                    <div className="mb-4">
                                        <Form.Label className="fw-semibold mb-3">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                            Departments <span className="text-danger">*</span>
                                        </Form.Label>

                                        {filteredDepartments.length === 0 ? (
                                            <div className="text-center py-4 border rounded bg-light">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted mb-2">No departments available for selected companies</p>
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
                                                            onClick={() => handleMultiSelectChange('department', dept.id)}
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
                                                            className={`border rounded-3 p-3 cursor-pointer transition-all ${formData.location?.includes(loc.id)
                                                                ? 'border-success bg-success bg-opacity-10 shadow-sm'
                                                                : 'border-light-subtle hover-border-success'
                                                                }`}
                                                            onClick={() => handleMultiSelectChange('location', loc.id)}
                                                            style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                                                        >
                                                            <div className="d-flex align-items-center">
                                                                <div className={`avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 ${formData.location?.includes(loc.id)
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
                                                                            checked={formData.location?.includes(loc.id) || false}
                                                                            onChange={() => { }}
                                                                            className="me-2"
                                                                        />
                                                                        <small className="text-muted">
                                                                            {companies.find(c => c.id === loc.company)?.name || 'Unknown Company'}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                                {formData.location?.includes(loc.id) && (
                                                                    <IconifyIcon icon="solar:check-circle-bold" className="text-success fs-20" />
                                                                )}
                                                            </div>
                                                        </div>
                                                    </Col>
                                                ))}
                                            </Row>
                                        )}
                                        {formErrors.location && (
                                            <div className="text-danger fs-13 mt-2">{formErrors.location}</div>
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
            <Modal show={showTimeSettingsModal} onHide={() => setShowTimeSettingsModal(false)} size="lg" centered>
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
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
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
                </Modal.Footer>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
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
            `}</style>
        </>
    );
};

export default WorkShiftsManagementPage;