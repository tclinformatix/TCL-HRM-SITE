'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Spinner, Table, Tabs, Tab,
    OverlayTrigger, Tooltip, Dropdown, ProgressBar, Accordion
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useRef } from 'react';

const UserRoleAssignmentPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Cache refs for API data
    const companiesCache = useRef(null);
    const departmentsCache = useRef(null);
    const locationsCache = useRef(null);
    const employeesCache = useRef(null);
    const rolesCache = useRef(null);
    const userRolesCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        companies: false,
        departments: false,
        locations: false,
        employees: false,
        roles: false,
        userRoles: false,
        rolePermissions: false,
        saving: false,
        deactivating: false
    });

    // Data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [roles, setRoles] = useState([]);
    const [userRoles, setUserRoles] = useState([]);
    const [selectedRolePermissions, setSelectedRolePermissions] = useState([]);

    // Filter states
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [roleSearchTerm, setRoleSearchTerm] = useState('');
    const [userRoleSearchTerm, setUserRoleSearchTerm] = useState('');

    // Wizard states
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedRoles, setSelectedRoles] = useState(new Set());
    const [assignmentForm, setAssignmentForm] = useState({
        effective_from: '',
        effective_to: '',
        reason: ''
    });

    // UI states
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [activeTab, setActiveTab] = useState('assign');

    // Modal states
    const [showAssignmentWizard, setShowAssignmentWizard] = useState(false);
    const [showUserRoleHistory, setShowUserRoleHistory] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);

    // Selected data for operations
    const [selectedUserRole, setSelectedUserRole] = useState(null);
    const [selectedEmployees, setSelectedEmployees] = useState(new Set());
    const [userRoleHistory, setUserRoleHistory] = useState([]);

    // Filtered data
    const [filteredDepartments, setFilteredDepartments] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [filteredRoles, setFilteredRoles] = useState([]);
    const [filteredUserRoles, setFilteredUserRoles] = useState([]);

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
            console.error('Error fetching companies:', error);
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
            console.error('Error fetching departments:', error);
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
            console.error('Error fetching locations:', error);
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
                const employeeData = data.map((emp, index) => ({
                    id: emp.employee_id || index,
                    employee_id: emp.employee_id,
                    full_name: emp.employee_full_name,
                    email: emp.email || '',
                    department_id: emp.employee_department,
                    location_id: emp.employee_working_location,
                    company_id: emp.employee_company,
                    is_active: emp.employee_status === 'Active',
                    formatted_name: emp.employee_formatted_name,
                    company_name: emp.employee_company_name,
                    department_name: emp.employee_department_name,
                    designation_name: emp.employee_designation_name,
                    photo_url: emp.employee_photo_url,
                    status: emp.employee_status,
                    joining_date: emp.employee_joining_date,
                }));
                setEmployees(employeeData);
                return employeeData;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            setEmployees([]);
            return [];
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchRoles = useCallback(async () => {
        try {
            updateLoadingState('roles', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                rolesCache.current = data;
                setRoles(data);
                return data;
            }
            throw new Error('Failed to fetch roles');
        } catch (error) {
            console.error('Error fetching roles:', error);
            showAlert('Failed to load roles', 'danger');
            return [];
        } finally {
            updateLoadingState('roles', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchUserRoles = useCallback(async () => {
        try {
            updateLoadingState('userRoles', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setUserRoles(data);
                return data;
            }
            throw new Error('Failed to fetch user roles');
        } catch (error) {
            console.error('Error fetching user roles:', error);
            showAlert('Failed to load user roles', 'danger');
            return [];
        } finally {
            updateLoadingState('userRoles', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchRolePermissions = useCallback(async (roleIds) => {
        if (!roleIds || roleIds.length === 0) {
            setSelectedRolePermissions([]);
            return;
        }

        try {
            updateLoadingState('rolePermissions', true);
            const permissionPromises = roleIds.map(roleId =>
                fetch(`${API_BASE_URL}/api/service_permission/role/${roleId}/permissions/`, {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                })
            );

            const responses = await Promise.all(permissionPromises);
            const permissionData = await Promise.all(
                responses.map(response => response.ok ? response.json() : { permissions: [] })
            );

            // Combine all permissions from all roles
            const allPermissions = permissionData.flatMap(data => data.permissions || []);
            setSelectedRolePermissions(allPermissions);
        } catch (error) {
            console.error('Error fetching role permissions:', error);
            setSelectedRolePermissions([]);
        } finally {
            updateLoadingState('rolePermissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

    const fetchUserRoleHistory = useCallback(async (userId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/by-user/${userId}/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setUserRoleHistory(data);
            }
        } catch (error) {
            console.error('Error fetching user role history:', error);
            setUserRoleHistory([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Role assignment operations
    const assignRolesToUser = useCallback(async () => {
        if (!selectedEmployee || selectedRoles.size === 0) {
            showAlert('Please select an employee and roles to assign', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const payload = {
                user_id: selectedEmployee.id,
                role_ids: Array.from(selectedRoles)
            };

            // Add dates if provided
            if (assignmentForm.effective_from) {
                payload.effective_from = assignmentForm.effective_from;
            }
            if (assignmentForm.effective_to) {
                payload.effective_to = assignmentForm.effective_to;
            }

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(
                    `Successfully assigned ${selectedRoles.size} role(s) to ${selectedEmployee.full_name}! ${result.auto_assigned_parent_permissions ? `${result.auto_assigned_parent_permissions} parent permissions auto-assigned.` : ''}`,
                    'success'
                );
                resetWizard();
                fetchUserRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to assign roles');
            }
        } catch (error) {
            console.error('Error assigning roles:', error);
            showAlert(error.message || 'Failed to assign roles', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [selectedEmployee, selectedRoles, assignmentForm, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles]);

    const assignRolesToMultipleUsers = useCallback(async () => {
        if (selectedEmployees.size === 0 || selectedRoles.size === 0) {
            showAlert('Please select employees and roles to assign', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const assignments = Array.from(selectedEmployees).map(employeeId => ({
                user_id: employeeId,
                role_ids: Array.from(selectedRoles),
                ...(assignmentForm.effective_from && { effective_from: assignmentForm.effective_from }),
                ...(assignmentForm.effective_to && { effective_to: assignmentForm.effective_to })
            }));

            const assignmentPromises = assignments.map(payload =>
                fetch(`${API_BASE_URL}/api/service_permission/user-role/assign/`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload)
                })
            );

            const responses = await Promise.all(assignmentPromises);
            const results = await Promise.all(responses.map(r => r.json()));

            const successCount = responses.filter(r => r.ok).length;
            const totalAutoAssigned = results.reduce((sum, result) =>
                sum + (result.auto_assigned_parent_permissions || 0), 0
            );

            showAlert(
                `Successfully assigned roles to ${successCount}/${selectedEmployees.size} users! ${totalAutoAssigned ? `${totalAutoAssigned} parent permissions auto-assigned.` : ''}`,
                successCount === selectedEmployees.size ? 'success' : 'warning'
            );

            setShowBulkAssignModal(false);
            setSelectedEmployees(new Set());
            setSelectedRoles(new Set());
            fetchUserRoles();
        } catch (error) {
            console.error('Error in bulk assignment:', error);
            showAlert('Failed to assign roles to users', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [selectedEmployees, selectedRoles, assignmentForm, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles]);

    const deactivateUserRole = useCallback(async () => {
        if (!selectedUserRole) {
            showAlert('No user role selected for deactivation', 'warning');
            return;
        }

        try {
            updateLoadingState('deactivating', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/${selectedUserRole.id}/deactivate/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                showAlert('User role deactivated successfully!', 'success');
                setShowDeactivateModal(false);
                setSelectedUserRole(null);
                fetchUserRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to deactivate user role');
            }
        } catch (error) {
            console.error('Error deactivating user role:', error);
            showAlert(error.message || 'Failed to deactivate user role', 'danger');
        } finally {
            updateLoadingState('deactivating', false);
        }
    }, [selectedUserRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles]);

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
                fetchRoles(),
                fetchUserRoles()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchEmployees, fetchRoles, fetchUserRoles, updateLoadingState, showAlert]);

    // Effects
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Effect for filtering departments and locations based on company
    useEffect(() => {
        if (selectedCompany) {
            const companyDepartments = departments.filter(dept => dept.company.toString() === selectedCompany);
            const companyLocations = locations.filter(loc => loc.company.toString() === selectedCompany);
            setFilteredDepartments(companyDepartments);
            setFilteredLocations(companyLocations);
        } else {
            setFilteredDepartments([]);
            setFilteredLocations([]);
        }
    }, [selectedCompany, departments, locations]);

    // Effect for filtering employees
    useEffect(() => {
        let filtered = employees;

        if (selectedCompany) {
            filtered = filtered.filter(emp =>
                emp.company_id && emp.company_id.toString() === selectedCompany
            );
        }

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
                (emp.email && emp.email.toLowerCase().includes(searchLower))
            );
        }

        setFilteredEmployees(filtered);
    }, [employees, selectedCompany, selectedLocation, selectedDepartment, employeeSearchTerm]);

    // Effect for filtering roles
    useEffect(() => {
        let filtered = roles.filter(role => role.is_active);

        if (roleSearchTerm.trim()) {
            const searchLower = roleSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(role =>
                role.name?.toLowerCase().includes(searchLower) ||
                role.description?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredRoles(filtered);
    }, [roles, roleSearchTerm]);

    // Effect for filtering user roles
    useEffect(() => {
        let filtered = userRoles;

        if (userRoleSearchTerm.trim()) {
            const searchLower = userRoleSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(userRole =>
                userRole.username?.toLowerCase().includes(searchLower) ||
                userRole.user_email?.toLowerCase().includes(searchLower) ||
                userRole.roles_names?.some(role => role.toLowerCase().includes(searchLower))
            );
        }

        setFilteredUserRoles(filtered);
    }, [userRoles, userRoleSearchTerm]);

    // Effect for fetching role permissions when roles are selected
    useEffect(() => {
        if (selectedRoles.size > 0) {
            fetchRolePermissions(Array.from(selectedRoles));
        } else {
            setSelectedRolePermissions([]);
        }
    }, [selectedRoles, fetchRolePermissions]);

    // Helper functions
    const resetWizard = () => {
        setCurrentStep(1);
        setSelectedEmployee(null);
        setSelectedRoles(new Set());
        setAssignmentForm({ effective_from: '', effective_to: '', reason: '' });
        setShowAssignmentWizard(false);
    };

    const nextStep = () => {
        if (currentStep < 4) {
            setCurrentStep(currentStep + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const toggleEmployeeSelection = useCallback((employeeId) => {
        setSelectedEmployees(prev => {
            const newSet = new Set(prev);
            if (newSet.has(employeeId)) {
                newSet.delete(employeeId);
            } else {
                newSet.add(employeeId);
            }
            return newSet;
        });
    }, []);

    const toggleRoleSelection = useCallback((roleId) => {
        setSelectedRoles(prev => {
            const newSet = new Set(prev);
            if (newSet.has(roleId)) {
                newSet.delete(roleId);
            } else {
                newSet.add(roleId);
            }
            return newSet;
        });
    }, []);

    const handleStartWizard = () => {
        resetWizard();
        setShowAssignmentWizard(true);
    };

    const handleViewUserHistory = async (userRole) => {
        setSelectedUserRole(userRole);
        await fetchUserRoleHistory(userRole.user);
        setShowUserRoleHistory(true);
    };

    const handleDeactivateUserRole = (userRole) => {
        setSelectedUserRole(userRole);
        setShowDeactivateModal(true);
    };

    const canProceedToNextStep = () => {
        switch (currentStep) {
            case 1: return selectedEmployee !== null;
            case 2: return selectedRoles.size > 0;
            case 3: return true; // Optional dates
            case 4: return true; // Review step
            default: return false;
        }
    };

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Role Management" title="User Role Assignment" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading user role assignment system...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.roles ? 'primary' : 'success'}>
                                        Roles {loadingStates.roles ? '...' : '✓'}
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
        <>
            <PageTitle subName="Role Management" title="User Role Assignment" />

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
                                <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                                User Role Assignment
                            </h4>
                            <p className="text-muted mb-0">Assign roles to users with advanced permission management</p>
                        </div>
                        <div className="d-flex gap-2">
                            <Button
                                variant="outline-primary"
                                onClick={() => setShowBulkAssignModal(true)}
                            >
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                Bulk Assign
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleStartWizard}
                            >
                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                Assign Roles
                            </Button>
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Main Content Tabs */}
            <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
                <Tab eventKey="assign" title={
                    <span>
                        <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                        Role Assignments
                    </span>
                }>
                    {/* Current User Role Assignments */}
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <CardTitle as={'h5'} className="mb-0">Current User Role Assignments</CardTitle>
                                        <div className="d-flex gap-3">
                                            <InputGroup style={{ width: '300px' }}>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search user roles..."
                                                    value={userRoleSearchTerm}
                                                    onChange={(e) => setUserRoleSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {filteredUserRoles.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:user-plus-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No User Roles Found</h5>
                                            <p className="text-muted">No user role assignments match the current search criteria.</p>
                                            <Button variant="primary" onClick={handleStartWizard}>
                                                <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                Assign First Role
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>User</th>
                                                        <th>Contact</th>
                                                        <th>Roles</th>
                                                        <th>Status</th>
                                                        <th>Assignment Period</th>
                                                        <th>Assigned By</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {filteredUserRoles.map(userRole => (
                                                        <tr key={userRole.id}>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-light text-primary">
                                                                        <IconifyIcon icon="solar:user-broken" />
                                                                    </div>
                                                                    <div>
                                                                        <h6 className="mb-0">{userRole.username}</h6>
                                                                        <small className="text-muted">ID: {userRole.user}</small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="text-muted small">
                                                                        {userRole.user_email || 'No email'}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {userRole.roles_names?.slice(0, 2).map((roleName, index) => (
                                                                        <Badge key={index} bg="primary" className="fs-11">
                                                                            {roleName}
                                                                        </Badge>
                                                                    ))}
                                                                    {userRole.roles_names?.length > 2 && (
                                                                        <Badge bg="info" className="fs-11">
                                                                            +{userRole.roles_names.length - 2} more
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex flex-column gap-1">
                                                                    <Badge bg={userRole.is_active ? 'success' : 'secondary'} className="fs-11">
                                                                        {userRole.is_active ? 'Active' : 'Inactive'}
                                                                    </Badge>
                                                                    {userRole.is_currently_active !== undefined && (
                                                                        <Badge bg={userRole.is_currently_active ? 'success' : 'warning'} className="fs-11">
                                                                            {userRole.is_currently_active ? 'Current' : 'Not Current'}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="small">
                                                                    <div>
                                                                        <strong>From:</strong> {new Date(userRole.effective_from).toLocaleDateString()}
                                                                    </div>
                                                                    <div>
                                                                        <strong>To:</strong> {userRole.effective_to ? new Date(userRole.effective_to).toLocaleDateString() : 'Permanent'}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <small className="text-muted">
                                                                    {userRole.assigned_by_username || 'System'}
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <OverlayTrigger
                                                                        placement="top"
                                                                        overlay={<Tooltip>View History</Tooltip>}
                                                                    >
                                                                        <Button
                                                                            variant="outline-info"
                                                                            size="sm"
                                                                            onClick={() => handleViewUserHistory(userRole)}
                                                                        >
                                                                            <IconifyIcon icon="solar:history-broken" />
                                                                        </Button>
                                                                    </OverlayTrigger>

                                                                    {userRole.is_active && (
                                                                        <OverlayTrigger
                                                                            placement="top"
                                                                            overlay={<Tooltip>Deactivate</Tooltip>}
                                                                        >
                                                                            <Button
                                                                                variant="outline-warning"
                                                                                size="sm"
                                                                                onClick={() => handleDeactivateUserRole(userRole)}
                                                                            >
                                                                                <IconifyIcon icon="solar:pause-broken" />
                                                                            </Button>
                                                                        </OverlayTrigger>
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
                            </Card>
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="employees" title={
                    <span>
                        <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                        Employees
                    </span>
                }>
                    {/* Employee Management for Bulk Operations */}
                    <Row className="mb-4">
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'} className="mb-0">Employee Filters</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <Row className="g-3">
                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>Company</Form.Label>
                                                <Form.Select
                                                    value={selectedCompany}
                                                    onChange={(e) => setSelectedCompany(e.target.value)}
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
                                                <Form.Label>Location</Form.Label>
                                                <Form.Select
                                                    value={selectedLocation}
                                                    onChange={(e) => setSelectedLocation(e.target.value)}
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
                                                    onChange={(e) => setSelectedDepartment(e.target.value)}
                                                    disabled={!selectedCompany}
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
                                                        placeholder="Name, ID, Email..."
                                                        value={employeeSearchTerm}
                                                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>

                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <CardTitle as={'h5'} className="mb-0">Employees</CardTitle>
                                        <div className="d-flex gap-2">
                                            <Badge bg="primary" className="me-2">
                                                {selectedEmployees.size} selected
                                            </Badge>
                                            <Badge bg="info">
                                                {filteredEmployees.length} total
                                            </Badge>
                                            {selectedEmployees.size > 0 && (
                                                <Button
                                                    variant="success"
                                                    size="sm"
                                                    onClick={() => setShowBulkAssignModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                                                    Assign Roles ({selectedEmployees.size})
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {filteredEmployees.length === 0 ? (
                                        <div className="text-center py-4 text-muted">
                                            <IconifyIcon icon="solar:user-broken" className="fs-48 mb-2" />
                                            <p>No employees found with current filters</p>
                                        </div>
                                    ) : (
                                        <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                                            <Row className="g-2">
                                                {filteredEmployees.map(employee => (
                                                    <Col md={6} lg={4} key={employee.id}>
                                                        <Card
                                                            className={`cursor-pointer border-2 ${selectedEmployees.has(employee.id)
                                                                ? 'border-primary bg-primary bg-opacity-10'
                                                                : 'border-light hover-card'
                                                                }`}
                                                            onClick={() => toggleEmployeeSelection(employee.id)}
                                                            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                                        >
                                                            <CardBody className="p-2">
                                                                <div className="d-flex align-items-center">
                                                                    <Form.Check
                                                                        type="checkbox"
                                                                        checked={selectedEmployees.has(employee.id)}
                                                                        onChange={() => toggleEmployeeSelection(employee.id)}
                                                                        className="me-2"
                                                                        onClick={(e) => e.stopPropagation()}
                                                                    />
                                                                    <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-light text-primary">
                                                                        <IconifyIcon icon="solar:user-broken" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-0 fs-14">{employee.full_name}</h6>
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <small className="text-muted">ID: {employee.employee_id}</small>
                                                                            <Badge bg={employee.is_active ? 'success' : 'secondary'} className="fs-11">
                                                                                {employee.is_active ? 'Active' : 'Inactive'}
                                                                            </Badge>
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            {employee.designation_name} • {employee.department_name}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </CardBody>
                                                        </Card>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </Tab>
            </Tabs>

            {/* Assignment Wizard Modal */}
            <Modal show={showAssignmentWizard} onHide={resetWizard} size="xl" centered backdrop="static">
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                        Role Assignment Wizard
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {/* Progress Bar */}
                    <div className="mb-4">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="small fw-medium">Step {currentStep} of 4</span>
                            <span className="small text-muted">{Math.round((currentStep / 4) * 100)}% Complete</span>
                        </div>
                        <ProgressBar now={(currentStep / 4) * 100} className="mb-3" />

                        <div className="d-flex justify-content-between">
                            <div className={`text-center ${currentStep >= 1 ? 'text-primary' : 'text-muted'}`}>
                                <IconifyIcon icon="solar:user-broken" className="fs-20 mb-1" />
                                <div className="small">Select Employee</div>
                            </div>
                            <div className={`text-center ${currentStep >= 2 ? 'text-primary' : 'text-muted'}`}>
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-20 mb-1" />
                                <div className="small">Choose Roles</div>
                            </div>
                            <div className={`text-center ${currentStep >= 3 ? 'text-primary' : 'text-muted'}`}>
                                <IconifyIcon icon="solar:calendar-broken" className="fs-20 mb-1" />
                                <div className="small">Set Dates</div>
                            </div>
                            <div className={`text-center ${currentStep >= 4 ? 'text-primary' : 'text-muted'}`}>
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-20 mb-1" />
                                <div className="small">Review & Confirm</div>
                            </div>
                        </div>
                    </div>

                    {/* Step 1: Select Employee */}
                    {currentStep === 1 && (
                        <div>
                            <h5 className="mb-3">
                                <IconifyIcon icon="solar:user-broken" className="me-2" />
                                Step 1: Select Employee
                            </h5>

                            {/* Employee Search */}
                            <Row className="mb-3">
                                <Col md={6}>
                                    <InputGroup>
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
                                </Col>
                                <Col md={6}>
                                    <Form.Select
                                        value={selectedCompany}
                                        onChange={(e) => setSelectedCompany(e.target.value)}
                                    >
                                        <option value="">All Companies</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                            </Row>

                            {selectedEmployee && (
                                <Alert variant="info" className="mb-3">
                                    <div className="d-flex align-items-center">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                        <div>
                                            <strong>Selected Employee:</strong> {selectedEmployee.full_name}
                                            <br />
                                            <small>{selectedEmployee.designation_name} • {selectedEmployee.department_name}</small>
                                        </div>
                                    </div>
                                </Alert>
                            )}

                            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <Row className="g-2">
                                    {filteredEmployees.slice(0, 20).map(employee => (
                                        <Col md={6} key={employee.id}>
                                            <Card
                                                className={`cursor-pointer border-2 ${selectedEmployee?.id === employee.id
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light hover-card'
                                                    }`}
                                                onClick={() => setSelectedEmployee(employee)}
                                                style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                            >
                                                <CardBody className="p-3">
                                                    <div className="d-flex align-items-center">
                                                        <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 bg-light text-primary">
                                                            <IconifyIcon icon="solar:user-broken" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <h6 className="mb-1">{employee.full_name}</h6>
                                                            <div className="text-muted small">
                                                                {employee.designation_name}
                                                            </div>
                                                            <div className="text-muted small">
                                                                {employee.department_name} • {employee.company_name}
                                                            </div>
                                                        </div>
                                                        {selectedEmployee?.id === employee.id && (
                                                            <IconifyIcon icon="solar:check-circle-broken" className="text-primary fs-20" />
                                                        )}
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    ))}
                                </Row>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Select Roles */}
                    {currentStep === 2 && (
                        <div>
                            <h5 className="mb-3">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                Step 2: Choose Roles for {selectedEmployee?.full_name}
                            </h5>

                            {/* Role Search */}
                            <Row className="mb-3">
                                <Col md={6}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search roles..."
                                            value={roleSearchTerm}
                                            onChange={(e) => setRoleSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={6}>
                                    <div className="text-end">
                                        <Badge bg="primary" className="me-2">
                                            {selectedRoles.size} roles selected
                                        </Badge>
                                    </div>
                                </Col>
                            </Row>

                            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <Row className="g-2">
                                    {filteredRoles.map(role => (
                                        <Col md={6} key={role.id}>
                                            <Card
                                                className={`cursor-pointer border-2 ${selectedRoles.has(role.id)
                                                    ? 'border-primary bg-primary bg-opacity-10'
                                                    : 'border-light hover-card'
                                                    }`}
                                                onClick={() => toggleRoleSelection(role.id)}
                                                style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                            >
                                                <CardBody className="p-3">
                                                    <div className="d-flex align-items-center">
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedRoles.has(role.id)}
                                                            onChange={() => toggleRoleSelection(role.id)}
                                                            className="me-3"
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 bg-light text-primary">
                                                            <IconifyIcon icon="solar:users-group-rounded-broken" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <h6 className="mb-1">{role.name}</h6>
                                                            <div className="d-flex align-items-center gap-2 mb-1">
                                                                <small className="text-muted">
                                                                    {role.permissions_count || 0} permissions
                                                                </small>
                                                                {role.is_system_role && (
                                                                    <Badge bg="warning" className="fs-11">System</Badge>
                                                                )}
                                                            </div>
                                                            {role.description && (
                                                                <div className="text-muted small">
                                                                    {role.description}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    ))}
                                </Row>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Set Effective Dates */}
                    {currentStep === 3 && (
                        <div>
                            <h5 className="mb-3">
                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                Step 3: Set Assignment Dates (Optional)
                            </h5>

                            <Row>
                                <Col md={6}>
                                    <Card className="h-100">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                                                Effective From
                                            </h6>
                                            <Form.Group>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={assignmentForm.effective_from}
                                                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, effective_from: e.target.value }))}
                                                />
                                                <Form.Text className="text-muted">
                                                    When should this role assignment become active? Leave empty to start immediately.
                                                </Form.Text>
                                            </Form.Group>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <Card className="h-100">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:calendar-remove-broken" className="me-2" />
                                                Effective To
                                            </h6>
                                            <Form.Group>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={assignmentForm.effective_to}
                                                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, effective_to: e.target.value }))}
                                                />
                                                <Form.Text className="text-muted">
                                                    When should this role assignment expire? Leave empty for permanent assignment.
                                                </Form.Text>
                                            </Form.Group>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            <Row className="mt-3">
                                <Col>
                                    <Card>
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                                Assignment Reason (Optional)
                                            </h6>
                                            <Form.Group>
                                                <Form.Control
                                                    as="textarea"
                                                    rows={3}
                                                    placeholder="Enter reason for this role assignment..."
                                                    value={assignmentForm.reason}
                                                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, reason: e.target.value }))}
                                                />
                                            </Form.Group>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        </div>
                    )}

                    {/* Step 4: Review and Confirm */}
                    {currentStep === 4 && (
                        <div>
                            <h5 className="mb-3">
                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                Step 4: Review & Confirm Assignment
                            </h5>

                            <Row>
                                <Col md={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:user-broken" className="me-2" />
                                                Employee Details
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            {selectedEmployee && (
                                                <div>
                                                    <div className="d-flex align-items-center mb-3">
                                                        <div className="avatar-md rounded-circle d-flex align-items-center justify-content-center me-3 bg-light text-primary">
                                                            <IconifyIcon icon="solar:user-broken" />
                                                        </div>
                                                        <div>
                                                            <h6 className="mb-1">{selectedEmployee.full_name}</h6>
                                                            <div className="text-muted small">ID: {selectedEmployee.employee_id}</div>
                                                        </div>
                                                    </div>
                                                    <div className="border-top pt-3">
                                                        <div className="row">
                                                            <div className="col-6">
                                                                <div className="small text-muted">Company</div>
                                                                <div className="fw-medium">{selectedEmployee.company_name}</div>
                                                            </div>
                                                            <div className="col-6">
                                                                <div className="small text-muted">Department</div>
                                                                <div className="fw-medium">{selectedEmployee.department_name}</div>
                                                            </div>
                                                            <div className="col-6 mt-2">
                                                                <div className="small text-muted">Designation</div>
                                                                <div className="fw-medium">{selectedEmployee.designation_name}</div>
                                                            </div>
                                                            <div className="col-6 mt-2">
                                                                <div className="small text-muted">Status</div>
                                                                <Badge bg={selectedEmployee.is_active ? 'success' : 'secondary'}>
                                                                    {selectedEmployee.is_active ? 'Active' : 'Inactive'}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col md={6}>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                                Selected Roles ({selectedRoles.size})
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                {Array.from(selectedRoles).map(roleId => {
                                                    const role = roles.find(r => r.id === roleId);
                                                    return role ? (
                                                        <div key={roleId} className="d-flex align-items-center mb-2 p-2 bg-light rounded">
                                                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-primary text-white">
                                                                <IconifyIcon icon="solar:users-group-rounded-broken" />
                                                            </div>
                                                            <div className="flex-grow-1">
                                                                <div className="fw-medium">{role.name}</div>
                                                                <div className="small text-muted">
                                                                    {role.permissions_count || 0} permissions
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : null;
                                                })}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Assignment Details */}
                            <Row className="mt-3">
                                <Col>
                                    <Card>
                                        <CardHeader>
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                Assignment Details
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <Row>
                                                <Col md={4}>
                                                    <div className="small text-muted">Effective From</div>
                                                    <div className="fw-medium">
                                                        {assignmentForm.effective_from
                                                            ? new Date(assignmentForm.effective_from).toLocaleString()
                                                            : 'Immediately'
                                                        }
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="small text-muted">Effective To</div>
                                                    <div className="fw-medium">
                                                        {assignmentForm.effective_to
                                                            ? new Date(assignmentForm.effective_to).toLocaleString()
                                                            : 'Permanent'
                                                        }
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="small text-muted">Auto Permissions</div>
                                                    <div className="fw-medium text-info">
                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                        Parent permissions will be auto-assigned
                                                    </div>
                                                </Col>
                                            </Row>
                                            {assignmentForm.reason && (
                                                <div className="mt-3 pt-3 border-top">
                                                    <div className="small text-muted">Reason</div>
                                                    <div className="fw-medium">{assignmentForm.reason}</div>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Permission Preview */}
                            {loadingStates.rolePermissions ? (
                                <Card className="mt-3">
                                    <CardBody className="text-center py-4">
                                        <Spinner animation="border" size="sm" />
                                        <p className="mt-2 mb-0">Loading permission preview...</p>
                                    </CardBody>
                                </Card>
                            ) : selectedRolePermissions.length > 0 && (
                                <Card className="mt-3">
                                    <CardHeader>
                                        <h6 className="mb-0">
                                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                            Permission Preview ({selectedRolePermissions.length} permissions)
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                            <Row className="g-2">
                                                {selectedRolePermissions.slice(0, 12).map(permission => (
                                                    <Col md={6} key={permission.id}>
                                                        <div className="border rounded p-2">
                                                            <div className="small fw-medium">{permission.permission_name}</div>
                                                            <div className="d-flex gap-1 mt-1">
                                                                {permission.actions_detail?.map(action => (
                                                                    <Badge key={action.id} bg="primary" className="fs-11">
                                                                        {action.display_name}
                                                                    </Badge>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </Col>
                                                ))}
                                            </Row>
                                            {selectedRolePermissions.length > 12 && (
                                                <div className="text-center mt-2">
                                                    <small className="text-muted">
                                                        And {selectedRolePermissions.length - 12} more permissions...
                                                    </small>
                                                </div>
                                            )}
                                        </div>
                                    </CardBody>
                                </Card>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <div className="d-flex justify-content-between w-100">
                        <div>
                            {currentStep > 1 && (
                                <Button variant="outline-secondary" onClick={prevStep}>
                                    <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                                    Previous
                                </Button>
                            )}
                        </div>
                        <div className="d-flex gap-2">
                            <Button variant="secondary" onClick={resetWizard}>
                                Cancel
                            </Button>
                            {currentStep < 4 ? (
                                <Button
                                    variant="primary"
                                    onClick={nextStep}
                                    disabled={!canProceedToNextStep()}
                                >
                                    Next
                                    <IconifyIcon icon="solar:alt-arrow-right-broken" className="ms-1" />
                                </Button>
                            ) : (
                                <Button
                                    variant="success"
                                    onClick={assignRolesToUser}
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
                            )}
                        </div>
                    </div>
                </Modal.Footer>
            </Modal>

            {/* Bulk Assignment Modal */}
            <Modal show={showBulkAssignModal} onHide={() => setShowBulkAssignModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                        Bulk Role Assignment
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="mb-4">
                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            You are about to assign roles to {selectedEmployees.size} employee(s).
                        </Alert>
                    </div>

                    {/* Role Selection */}
                    <div className="mb-4">
                        <h6 className="mb-3">Select Roles to Assign</h6>
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            <Row className="g-2">
                                {filteredRoles.map(role => (
                                    <Col md={6} key={role.id}>
                                        <Card
                                            className={`cursor-pointer border-2 ${selectedRoles.has(role.id)
                                                ? 'border-primary bg-primary bg-opacity-10'
                                                : 'border-light hover-card'
                                                }`}
                                            onClick={() => toggleRoleSelection(role.id)}
                                            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                        >
                                            <CardBody className="p-2">
                                                <div className="d-flex align-items-center">
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={selectedRoles.has(role.id)}
                                                        onChange={() => toggleRoleSelection(role.id)}
                                                        className="me-2"
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                    <div className="flex-grow-1">
                                                        <h6 className="mb-0 fs-14">{role.name}</h6>
                                                        <small className="text-muted">
                                                            {role.permissions_count || 0} permissions
                                                        </small>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </div>
                    </div>

                    {/* Assignment Dates */}
                    <Row className="mb-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Effective From</Form.Label>
                                <Form.Control
                                    type="datetime-local"
                                    value={assignmentForm.effective_from}
                                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, effective_from: e.target.value }))}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Effective To</Form.Label>
                                <Form.Control
                                    type="datetime-local"
                                    value={assignmentForm.effective_to}
                                    onChange={(e) => setAssignmentForm(prev => ({ ...prev, effective_to: e.target.value }))}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowBulkAssignModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="success"
                        onClick={assignRolesToMultipleUsers}
                        disabled={loadingStates.saving || selectedRoles.size === 0}
                    >
                        {loadingStates.saving ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Assigning...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                Assign to {selectedEmployees.size} Employee(s)
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* User Role History Modal */}
            <Modal show={showUserRoleHistory} onHide={() => setShowUserRoleHistory(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:history-broken" className="me-2" />
                        Role Assignment History - {selectedUserRole?.username}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {userRoleHistory.length === 0 ? (
                        <div className="text-center py-4">
                            <IconifyIcon icon="solar:history-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">No History Found</h5>
                            <p className="text-muted">No role assignment history available for this user.</p>
                        </div>
                    ) : (
                        <div>
                            <div className="mb-3">
                                <Badge bg="info" className="me-2">
                                    {userRoleHistory.length} Assignment(s)
                                </Badge>
                            </div>
                            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                {userRoleHistory.map((assignment, index) => (
                                    <Card key={index} className="mb-3">
                                        <CardBody>
                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                <div>
                                                    <h6 className="mb-1">Assignment #{assignment.id}</h6>
                                                    <div className="d-flex gap-2">
                                                        <Badge bg={assignment.is_active ? 'success' : 'secondary'}>
                                                            {assignment.is_active ? 'Active' : 'Inactive'}
                                                        </Badge>
                                                        {assignment.is_currently_active && (
                                                            <Badge bg="primary">Current</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                                <small className="text-muted">
                                                    Created: {new Date(assignment.created_at).toLocaleDateString()}
                                                </small>
                                            </div>

                                            <div className="mb-2">
                                                <strong>Roles:</strong>
                                                <div className="d-flex flex-wrap gap-1 mt-1">
                                                    {assignment.roles_names?.map((roleName, idx) => (
                                                        <Badge key={idx} bg="primary" className="fs-11">
                                                            {roleName}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="row">
                                                <div className="col-6">
                                                    <small className="text-muted">Effective From:</small>
                                                    <div>{new Date(assignment.effective_from).toLocaleString()}</div>
                                                </div>
                                                <div className="col-6">
                                                    <small className="text-muted">Effective To:</small>
                                                    <div>
                                                        {assignment.effective_to
                                                            ? new Date(assignment.effective_to).toLocaleString()
                                                            : 'Permanent'
                                                        }
                                                    </div>
                                                </div>
                                            </div>

                                            {assignment.assigned_by_username && (
                                                <div className="mt-2 pt-2 border-top">
                                                    <small className="text-muted">
                                                        Assigned by: {assignment.assigned_by_username}
                                                    </small>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowUserRoleHistory(false)}>
                        Close
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Deactivate User Role Modal */}
            <Modal show={showDeactivateModal} onHide={() => setShowDeactivateModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pause-broken" className="me-2" />
                        Deactivate User Role
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center mb-4">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-warning mb-3" />
                        <h5>Deactivate User Role Assignment</h5>
                        <p className="text-muted">
                            Are you sure you want to deactivate this user role assignment? The user will lose access to permissions associated with these roles.
                        </p>
                    </div>

                    {selectedUserRole && (
                        <div className="bg-light rounded p-3">
                            <h6>Assignment Details:</h6>
                            <ul className="list-unstyled mb-0">
                                <li><strong>User:</strong> {selectedUserRole.username}</li>
                                <li><strong>Email:</strong> {selectedUserRole.user_email || 'No email'}</li>
                                <li><strong>Roles:</strong> {selectedUserRole.roles_names?.join(', ')}</li>
                                <li><strong>Effective From:</strong> {new Date(selectedUserRole.effective_from).toLocaleString()}</li>
                                <li><strong>Assigned By:</strong> {selectedUserRole.assigned_by_username || 'System'}</li>
                            </ul>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeactivateModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="warning"
                        onClick={deactivateUserRole}
                        disabled={loadingStates.deactivating}
                    >
                        {loadingStates.deactivating ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Deactivating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:pause-broken" className="me-1" />
                                Deactivate
                            </>
                        )}
                    </Button>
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
                
                .fs-20 {
                    font-size: 1.25rem;
                }
                
                .fs-48 {
                    font-size: 3rem;
                }

                .bg-opacity-10 {
                    background-color: rgba(13, 110, 253, 0.1) !important;
                }
            `}</style>
        </>
    );
};

export default UserRoleAssignmentPage;