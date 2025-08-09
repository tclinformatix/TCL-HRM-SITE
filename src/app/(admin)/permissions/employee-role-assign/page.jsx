'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Spinner, Table, Tabs, Tab,
    OverlayTrigger, Tooltip, ListGroup
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const UserRoleAssignmentPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Hook for employee-role-assign permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-role-assign', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Cache refs for API data
    const companiesCache = useRef(null);
    const departmentsCache = useRef(null);
    const locationsCache = useRef(null);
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
        saving: false,
        deactivating: false,
        activating: false,
        deleting: false
    });

    // Data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [roles, setRoles] = useState([]);
    const [userRoles, setUserRoles] = useState([]);

    // Filter states for roles
    const [roleFilters, setRoleFilters] = useState({
        search: ''
    });

    // Filter states for user roles view
    const [userRoleFilters, setUserRoleFilters] = useState({
        company: '',
        location: '',
        department: '',
        userSearch: '',
        roleSearch: '',
        status: 'all' // all, active, inactive
    });

    // Role assignment modal states
    const [selectedRole, setSelectedRole] = useState(null);
    const [showRoleAssignmentModal, setShowRoleAssignmentModal] = useState(false);
    const [assignedEmployees, setAssignedEmployees] = useState([]);
    const [unassignedEmployees, setUnassignedEmployees] = useState([]);
    const [employeeFilters, setEmployeeFilters] = useState({
        company: '',
        location: '',
        department: '',
        search: ''
    });

    // UI states
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [activeTab, setActiveTab] = useState('assign');

    // Modal states
    const [showUserRoleHistory, setShowUserRoleHistory] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [showActivateModal, setShowActivateModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    // Add these new state variables after the existing ones
    const [selectedAssignedEmployees, setSelectedAssignedEmployees] = useState(new Set());
    const [selectedUnassignedEmployees, setSelectedUnassignedEmployees] = useState(new Set());
    const [modalError, setModalError] = useState({ show: false, message: '', type: '' });


    // Selected data for operations
    const [selectedUserRole, setSelectedUserRole] = useState(null);
    const [userRoleHistory, setUserRoleHistory] = useState([]);
    const [pendingChanges, setPendingChanges] = useState({
        toAssign: [],
        toRemove: []
    });

    // Filtered data
    const [filteredRoles, setFilteredRoles] = useState([]);
    const [filteredUserRoles, setFilteredUserRoles] = useState([]);
    const [filteredAssignedEmployees, setFilteredAssignedEmployees] = useState([]);
    const [filteredUnassignedEmployees, setFilteredUnassignedEmployees] = useState([]);

    // Employee-Role mapping
    const [employeeRoleMap, setEmployeeRoleMap] = useState(new Map());

    // Add these selection handler functions
    const handleSelectAssignedEmployee = (employeeId, isSelected) => {
        setSelectedAssignedEmployees(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(employeeId);
            } else {
                newSet.delete(employeeId);
            }
            return newSet;
        });
    };

    const handleSelectUnassignedEmployee = (employeeId, isSelected) => {
        setSelectedUnassignedEmployees(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(employeeId);
            } else {
                newSet.delete(employeeId);
            }
            return newSet;
        });
    };

    const handleSelectAllAssigned = (selectAll) => {
        if (selectAll) {
            setSelectedAssignedEmployees(new Set(filteredAssignedEmployees.map(emp => emp.employee.id)));
        } else {
            setSelectedAssignedEmployees(new Set());
        }
    };

    const handleSelectAllUnassigned = (selectAll) => {
        if (selectAll) {
            setSelectedUnassignedEmployees(new Set(filteredUnassignedEmployees.map(emp => emp.employee.id)));
        } else {
            setSelectedUnassignedEmployees(new Set());
        }
    };

    const moveSelectedToAssigned = () => {
        const selectedEmpIds = Array.from(selectedUnassignedEmployees);
        const employeesToMove = filteredUnassignedEmployees.filter(emp => selectedEmpIds.includes(emp.employee.id));

        // Move employees from unassigned to assigned
        setUnassignedEmployees(prev => prev.filter(emp => !selectedEmpIds.includes(emp.employee.id)));

        const newAssignedEmployees = employeesToMove.map(empData => ({
            ...empData,
            assignedRole: {
                id: selectedRole.id,
                name: selectedRole.name,
                userRoleId: null
            },
            isActive: false
        }));

        setAssignedEmployees(prev => [...prev, ...newAssignedEmployees]);

        // Track changes
        const newAssignments = employeesToMove.map(emp => emp.employee);
        setPendingChanges(prev => ({
            toAssign: [...prev.toAssign.filter(emp => !selectedEmpIds.includes(emp.id)), ...newAssignments],
            toRemove: prev.toRemove.filter(emp => !selectedEmpIds.includes(emp.id))
        }));

        setHasChanges(true);
        setSelectedUnassignedEmployees(new Set());
    };

    const moveSelectedToUnassigned = () => {
        const selectedEmpIds = Array.from(selectedAssignedEmployees);
        const employeesToMove = filteredAssignedEmployees.filter(emp => selectedEmpIds.includes(emp.employee.id));

        // Move employees from assigned to unassigned
        setAssignedEmployees(prev => prev.filter(emp => !selectedEmpIds.includes(emp.employee.id)));

        const newUnassignedEmployees = employeesToMove.map(empData => ({
            employee: empData.employee,
            assignedRole: null,
            userRoleId: null,
            isActive: false
        }));

        setUnassignedEmployees(prev => [...prev, ...newUnassignedEmployees]);

        // Track changes - add employees to removal list if they had existing role assignments
        const newRemovals = employeesToMove.map(empData => ({
            ...empData.employee,
            userRoleId: empData.userRoleId
        })).filter(emp => emp.userRoleId);

        setPendingChanges(prev => ({
            toAssign: prev.toAssign.filter(emp => !selectedEmpIds.includes(emp.id)),
            toRemove: [...prev.toRemove.filter(emp => !selectedEmpIds.includes(emp.id)), ...newRemovals]
        }));

        setHasChanges(true);
        setSelectedAssignedEmployees(new Set());
    };

    // Utility functions
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const handleDeleteUserRole = (userRole) => {
        setSelectedUserRole(userRole);
        setShowDeleteModal(true);
    };

    const handleDragStart = (e, employee, source) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({
            employee: employee,
            source: source // 'assigned' or 'unassigned'
        }));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e, targetZone) => {
        e.preventDefault();
        const data = JSON.parse(e.dataTransfer.getData('text/plain'));
        const { employee, source } = data;

        if (source === targetZone) return; // No change if dropped in same zone

        if (source === 'unassigned' && targetZone === 'assigned') {
            // Move from unassigned to assigned
            setUnassignedEmployees(prev => prev.filter(emp => emp.employee.id !== employee.id));
            setAssignedEmployees(prev => [...prev, {
                employee: employee,
                assignedRole: {
                    id: selectedRole.id,
                    name: selectedRole.name,
                    userRoleId: null
                },
                userRoleId: null,
                isActive: false
            }]);

            // Track change
            setPendingChanges(prev => ({
                toAssign: [...prev.toAssign.filter(emp => emp.id !== employee.id), employee],
                toRemove: prev.toRemove.filter(emp => emp.id !== employee.id)
            }));
            setHasChanges(true);
        } else if (source === 'assigned' && targetZone === 'unassigned') {
            // Move from assigned to unassigned
            const assignedEmp = assignedEmployees.find(emp => emp.employee.id === employee.id);
            setAssignedEmployees(prev => prev.filter(emp => emp.employee.id !== employee.id));
            setUnassignedEmployees(prev => [...prev, {
                employee: employee,
                assignedRole: null,
                userRoleId: null,
                isActive: false
            }]);

            // Track change - add the employee to removal list with their role information
            setPendingChanges(prev => ({
                toAssign: prev.toAssign.filter(emp => emp.id !== employee.id),
                toRemove: [...prev.toRemove.filter(emp => emp.id !== employee.id), {
                    ...employee,
                    userRoleId: assignedEmp?.userRoleId
                }]
            }));
            setHasChanges(true);
        }
    };

    const handleCloseRoleAssignmentModal = () => {
        setShowRoleAssignmentModal(false);
        setModalError({ show: false, message: '', type: '' });
        setSelectedAssignedEmployees(new Set());
        setSelectedUnassignedEmployees(new Set());
        if (hasChanges) {
            setPendingChanges({ toAssign: [], toRemove: [] });
            setHasChanges(false);
        }
    };

    const resetChanges = () => {
        setPendingChanges({ toAssign: [], toRemove: [] });
        setHasChanges(false);
        setSelectedAssignedEmployees(new Set());
        setSelectedUnassignedEmployees(new Set());
        setModalError({ show: false, message: '', type: '' }); // Clear modal errors
        // Refresh modal data
        if (selectedRole) {
            updateRoleAssignmentModal(selectedRole);
        }
    };

    const saveChanges = async () => {
        if (!uiPermissions.canManage) {
            setModalError({ show: true, message: 'You do not have permission to modify role assignments', type: 'warning' });
            return;
        }

        if (!selectedRole || !hasChanges) return;

        try {
            updateLoadingState('saving', true);
            setModalError({ show: false, message: '', type: '' }); // Clear any existing errors

            // Process removals first using the new remove-roles endpoint
            for (const employee of pendingChanges.toRemove) {
                const payload = {
                    user_id: employee.employee_id || employee.id,
                    role_ids: [selectedRole.id]
                };

                const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/remove-roles/`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(`Failed to remove role from ${employee.full_name || employee.employee_id}: ${errorData.error || response.statusText}`);
                }
            }

            // Process assignments using the new add-roles endpoint
            for (const employee of pendingChanges.toAssign) {
                const payload = {
                    user_id: employee.employee_id || employee.id,
                    role_ids: [selectedRole.id]
                };

                const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/add-roles/`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(`Failed to assign role to ${employee.full_name || employee.employee_id}: ${errorData.error || response.statusText}`);
                }
            }

            // Success - show page-level success alert and close modal
            showAlert('Role assignments updated successfully!', 'success');

            // Refresh data and reset changes
            await fetchUserRoles();
            setPendingChanges({ toAssign: [], toRemove: [] });
            setHasChanges(false);
            setSelectedAssignedEmployees(new Set());
            setSelectedUnassignedEmployees(new Set());
            setModalError({ show: false, message: '', type: '' });

            // Close the modal after successful save
            setShowRoleAssignmentModal(false);

        } catch (error) {
            console.error('Error saving changes:', error);
            // Show error in modal instead of page-level alert
            setModalError({
                show: true,
                message: error.message || 'Failed to save role assignments. Please try again.',
                type: 'danger'
            });
        } finally {
            updateLoadingState('saving', false);
        }
    };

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

    // Add this debug logging to your fetchEmployees function (replace the existing one)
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
                // console.log('🔄 Raw employee data received:', data.slice(0, 3)); // Log first 3 employees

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
            // console.error('Error fetching employees:', error);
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
                setRoles(data);
                return data;
            }
            throw new Error('Failed to fetch roles');
        } catch (error) {
            // console.error('Error fetching roles:', error);
            showAlert('Failed to load roles', 'danger');
            return [];
        } finally {
            updateLoadingState('roles', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Add this debug logging to your fetchUserRoles function (replace the existing one)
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
            // console.error('Error fetching user roles:', error);
            showAlert('Failed to load user roles', 'danger');
            return [];
        } finally {
            updateLoadingState('userRoles', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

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
            // console.error('Error fetching user role history:', error);
            setUserRoleHistory([]);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Updated buildEmployeeRoleMap function to handle multiple roles per employee with debugging
    const buildEmployeeRoleMap = useCallback(() => {
        const empRoleMap = new Map();

        // console.log('🔄 Building employee role map...');
        // console.log('📊 Total employees:', employees.length);
        // console.log('📊 Total user roles:', userRoles.length);

        // Initialize map with all employees as unassigned
        employees.forEach(emp => {
            empRoleMap.set(emp.id, {
                employee: emp,
                assignedRoles: [], // Array to hold multiple roles
                userRoleRecords: [], // Array to hold user role records
                isActive: false
            });
        });

        // Process user roles and mark assigned employees with their roles
        userRoles.forEach((userRole, index) => {
            if (userRole.roles_names && userRole.roles_names.length > 0) {
                // Match userRole.username with employee.employee_id or employee.id
                let employee =
                    employees.find(emp => emp.employee_id === userRole.username) ||
                    employees.find(emp => emp.id === userRole.username) ||
                    employees.find(emp => emp.employee_id?.toString() === userRole.username?.toString()) ||
                    employees.find(emp => emp.id?.toString() === userRole.username?.toString());

                if (employee && userRole.role && userRole.role.length > 0) {
                    const existingEmpData = empRoleMap.get(employee.id);

                    // Add all roles from this userRole to the employee
                    userRole.role.forEach((roleId, index) => {
                        const roleName = userRole.roles_names[index];
                        if (roleName) {
                            existingEmpData.assignedRoles.push({
                                id: parseInt(roleId),
                                name: roleName,
                                userRoleId: userRole.id,
                                isActive: userRole.is_active,
                                isCurrentlyActive: userRole.is_currently_active
                            });
                        }
                    });

                    // Store the user role record for reference
                    existingEmpData.userRoleRecords.push(userRole);
                    existingEmpData.isActive = userRole.is_active || existingEmpData.isActive;

                    empRoleMap.set(employee.id, existingEmpData);
                } else if (!employee) {
                    // console.log(`❌ No employee found for username: ${userRole.username}`);
                }
            }
        });

        setEmployeeRoleMap(empRoleMap);
        return empRoleMap;
    }, [employees, userRoles]);

    // Updated updateRoleAssignmentModal function to handle multiple roles per employee with debugging
    const updateRoleAssignmentModal = useCallback((role) => {
        const empRoleMap = buildEmployeeRoleMap();

        const assigned = [];
        const unassigned = [];

        // console.log('📊 Processing employees from role map...');

        empRoleMap.forEach((empData, empId) => {
            // console.log(`👤 Processing employee: ${empData.employee.full_name} (${empData.employee.employee_id})`);
            // console.log(`   Assigned roles:`, empData.assignedRoles.map(r => `${r.name}(${r.id})`));

            // Check if employee has the selected role
            const hasSelectedRole = empData.assignedRoles.some(assignedRole => {
                const match = parseInt(assignedRole.id) === parseInt(role.id);
                // console.log(`   🔍 Checking role ${assignedRole.name}(${assignedRole.id}) vs ${role.name}(${role.id}): ${match}`);
                return match;
            });

            // console.log(`   ✅ Has selected role: ${hasSelectedRole}`);

            if (hasSelectedRole) {
                // Find the specific role assignment for this role
                const roleAssignment = empData.assignedRoles.find(assignedRole =>
                    parseInt(assignedRole.id) === parseInt(role.id)
                );

                // Find the user role record that contains this role
                const userRoleRecord = empData.userRoleRecords.find(record =>
                    record.role.some(roleId => parseInt(roleId) === parseInt(role.id))
                );

                const assignedEmployee = {
                    employee: empData.employee,
                    assignedRole: roleAssignment,
                    userRoleId: roleAssignment?.userRoleId || (userRoleRecord?.id),
                    isActive: roleAssignment?.isActive || false,
                    isCurrentlyActive: roleAssignment?.isCurrentlyActive || false
                };

                assigned.push(assignedEmployee);
            } else {
                // Employee doesn't have this role, so they're available for assignment
                const unassignedEmployee = {
                    employee: empData.employee,
                    assignedRole: null,
                    userRoleId: null,
                    isActive: false
                };

                unassigned.push(unassignedEmployee);
            }
        });

        // console.log('👥 Assigned employees:', assigned.map(a => a.employee.full_name));
        // console.log('👥 Unassigned employees:', unassigned.map(u => u.employee.full_name));

        setAssignedEmployees(assigned);
        setUnassignedEmployees(unassigned);
    }, [buildEmployeeRoleMap]);

    // Assignment operations
    const assignRoleToEmployee = useCallback(async (employeeId, roleId) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign roles', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);

            // Find the employee to get the correct user ID for the API
            const employee = employees.find(emp => emp.id === employeeId);
            if (!employee) {
                throw new Error('Employee not found');
            }

            // Use employee_id (which matches userRole.username) as user_id for the API call
            const payload = {
                user_id: employee.employee_id, // This should match the username field
                role_ids: [roleId]
            };

            // console.log('Adding role payload:', payload);
            // console.log('Employee data:', employee);

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/add-roles/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                // console.log('Assignment result:', result);
                showAlert(`Successfully assigned role to employee!`, 'success');

                // Refresh data
                await fetchUserRoles();

                // Update the modal data immediately
                if (selectedRole && selectedRole.id === roleId) {
                    setTimeout(() => {
                        updateRoleAssignmentModal(selectedRole);
                    }, 100);
                }
            } else {
                const errorData = await response.json();
                // console.error('Assignment error:', errorData);
                throw new Error(errorData.error || 'Failed to assign role');
            }
        } catch (error) {
            // console.error('Error assigning role:', error);
            showAlert(error.message || 'Failed to assign role', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles, selectedRole, employees, updateRoleAssignmentModal, uiPermissions.canCreate]);

    // Updated removeRoleFromEmployee function to use new API endpoint
    const removeRoleFromEmployee = useCallback(async (employeeId, roleId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to remove role assignments', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);

            // Find the employee to get the correct user ID for the API
            const employee = employees.find(emp => emp.id === employeeId);
            if (!employee) {
                throw new Error('Employee not found');
            }

            const payload = {
                user_id: employee.employee_id, // This should match the username field
                role_ids: [roleId]
            };

            // console.log('Removing role payload:', payload);
            // console.log('Employee data:', employee);

            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/remove-roles/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                // console.log('Removal result:', result);
                showAlert('Successfully removed role from employee!', 'success');

                // Refresh data
                await fetchUserRoles();

                // Update the modal data immediately
                if (selectedRole) {
                    setTimeout(() => {
                        updateRoleAssignmentModal(selectedRole);
                    }, 100);
                }
            } else {
                const errorData = await response.json();
                // console.error('Removal error:', errorData);
                throw new Error(errorData.error || 'Failed to remove role');
            }
        } catch (error) {
            showAlert(error.message || 'Failed to remove role', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles, selectedRole, employees, updateRoleAssignmentModal, uiPermissions.canDelete]);

    const activateUserRole = useCallback(async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to activate user roles', 'warning');
            return;
        }

        if (!selectedUserRole) {
            showAlert('No user role selected for activation', 'warning');
            return;
        }

        try {
            updateLoadingState('activating', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/${selectedUserRole.id}/activate/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                showAlert('User role activated successfully!', 'success');
                setShowActivateModal(false);
                setSelectedUserRole(null);
                fetchUserRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to activate user role');
            }
        } catch (error) {
            // console.error('Error activating user role:', error);
            showAlert(error.message || 'Failed to activate user role', 'danger');
        } finally {
            updateLoadingState('activating', false);
        }
    }, [selectedUserRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles, uiPermissions.canUpdate]);

    const deactivateUserRole = useCallback(async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to deactivate user roles', 'warning');
            return;
        }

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
            // console.error('Error deactivating user role:', error);
            showAlert(error.message || 'Failed to deactivate user role', 'danger');
        } finally {
            updateLoadingState('deactivating', false);
        }
    }, [selectedUserRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles, uiPermissions.canUpdate]);

    const deleteUserRole = useCallback(async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete user roles', 'warning');
            return;
        }

        if (!selectedUserRole) {
            showAlert('No user role selected for deletion', 'warning');
            return;
        }

        try {
            updateLoadingState('deleting', true);

            // Find the employee to get the correct user ID
            const employee = employees.find(emp =>
                emp.employee_id === selectedUserRole.username ||
                emp.id === selectedUserRole.username ||
                emp.employee_id?.toString() === selectedUserRole.username?.toString() ||
                emp.id?.toString() === selectedUserRole.username?.toString()
            );

            if (!employee) {
                throw new Error('Employee not found for user role deletion');
            }

            // Get all role IDs from the selected user role
            const roleIds = selectedUserRole.role || [];

            if (roleIds.length === 0) {
                throw new Error('No roles found to remove');
            }

            const payload = {
                user_id: employee.employee_id, // Use employee_id as user_id
                role_ids: roleIds // Remove all roles
            };


            const response = await fetch(`${API_BASE_URL}/api/service_permission/user-role/remove-roles/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('User role deleted successfully!', 'success');
                setShowDeleteModal(false);
                setSelectedUserRole(null);
                await fetchUserRoles();

                // Update the modal data immediately if role assignment modal is open
                if (selectedRole) {
                    setTimeout(() => {
                        updateRoleAssignmentModal(selectedRole);
                    }, 100);
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to delete user role');
            }
        } catch (error) {
            // console.error('Error deleting user role:', error);
            showAlert(error.message || 'Failed to delete user role', 'danger');
        } finally {
            updateLoadingState('deleting', false);
        }
    }, [selectedUserRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchUserRoles, selectedRole, updateRoleAssignmentModal, employees, uiPermissions.canDelete]);

    // Updated handleRoleClick function with debugging
    const handleRoleClick = useCallback((role) => {
        if (!uiPermissions.canManage) {
            showAlert('You do not have permission to manage role assignments', 'warning');
            return;
        }

        setSelectedRole(role);
        setEmployeeFilters({ company: '', location: '', department: '', search: '' });
        setPendingChanges({ toAssign: [], toRemove: [] });
        setHasChanges(false);
        setSelectedAssignedEmployees(new Set());
        setSelectedUnassignedEmployees(new Set());
        setModalError({ show: false, message: '', type: '' }); // Clear any existing modal errors

        // Use a timeout to ensure the role is set before updating the modal
        setTimeout(() => {
            updateRoleAssignmentModal(role);
            setShowRoleAssignmentModal(true);
        }, 100);
    }, [uiPermissions.canManage, showAlert, updateRoleAssignmentModal]);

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
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchCompanies, fetchDepartments, fetchLocations, fetchEmployees, fetchRoles, fetchUserRoles, updateLoadingState, showAlert]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    // Effect to build employee-role mapping when data changes
    useEffect(() => {
        buildEmployeeRoleMap();
    }, [buildEmployeeRoleMap]);

    // Effect for filtering roles
    useEffect(() => {
        let filtered = roles.filter(role => role.is_active);

        if (roleFilters.search.trim()) {
            const searchLower = roleFilters.search.toLowerCase().trim();
            filtered = filtered.filter(role =>
                role.name?.toLowerCase().includes(searchLower) ||
                role.description?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredRoles(filtered);
    }, [roles, roleFilters.search]);

    // Effect for filtering user roles (for management view)
    useEffect(() => {
        let filtered = userRoles;

        // Apply status filter
        if (userRoleFilters.status !== 'all') {
            if (userRoleFilters.status === 'active') {
                filtered = filtered.filter(userRole => userRole.is_active);
            } else if (userRoleFilters.status === 'inactive') {
                filtered = filtered.filter(userRole => !userRole.is_active);
            }
        }

        // Apply search filters
        if (userRoleFilters.userSearch.trim()) {
            const searchLower = userRoleFilters.userSearch.toLowerCase().trim();
            filtered = filtered.filter(userRole =>
                userRole.username?.toLowerCase().includes(searchLower) ||
                userRole.user_email?.toLowerCase().includes(searchLower)
            );
        }

        if (userRoleFilters.roleSearch.trim()) {
            const searchLower = userRoleFilters.roleSearch.toLowerCase().trim();
            filtered = filtered.filter(userRole =>
                userRole.roles_names?.some(role => role.toLowerCase().includes(searchLower))
            );
        }

        // Apply company/department/location filters
        if (userRoleFilters.company || userRoleFilters.location || userRoleFilters.department) {
            filtered = filtered.filter(userRole => {
                // Find employee by matching username with employee_id
                const employee = employees.find(emp => emp.employee_id === userRole.username || emp.id === userRole.username);
                if (!employee) return false;

                if (userRoleFilters.company && employee.company_id?.toString() !== userRoleFilters.company) return false;
                if (userRoleFilters.location && employee.location_id?.toString() !== userRoleFilters.location) return false;
                if (userRoleFilters.department && employee.department_id?.toString() !== userRoleFilters.department) return false;

                return true;
            });
        }

        setFilteredUserRoles(filtered);
    }, [userRoles, userRoleFilters, employees]);

    // Effect for filtering employees in role assignment modal
    useEffect(() => {
        // Filter assigned employees
        let filteredAssigned = assignedEmployees;

        if (employeeFilters.company) {
            filteredAssigned = filteredAssigned.filter(empData =>
                empData.employee.company_id?.toString() === employeeFilters.company
            );
        }

        if (employeeFilters.location) {
            filteredAssigned = filteredAssigned.filter(empData =>
                empData.employee.location_id?.toString() === employeeFilters.location
            );
        }

        if (employeeFilters.department) {
            filteredAssigned = filteredAssigned.filter(empData =>
                empData.employee.department_id?.toString() === employeeFilters.department
            );
        }

        if (employeeFilters.search.trim()) {
            const searchLower = employeeFilters.search.toLowerCase().trim();
            filteredAssigned = filteredAssigned.filter(empData =>
                empData.employee.full_name?.toLowerCase().includes(searchLower) ||
                empData.employee.employee_id?.toLowerCase().includes(searchLower) ||
                empData.employee.email?.toLowerCase().includes(searchLower)
            );
        }

        // Filter unassigned employees
        let filteredUnassigned = unassignedEmployees;

        if (employeeFilters.company) {
            filteredUnassigned = filteredUnassigned.filter(empData =>
                empData.employee.company_id?.toString() === employeeFilters.company
            );
        }

        if (employeeFilters.location) {
            filteredUnassigned = filteredUnassigned.filter(empData =>
                empData.employee.location_id?.toString() === employeeFilters.location
            );
        }

        if (employeeFilters.department) {
            filteredUnassigned = filteredUnassigned.filter(empData =>
                empData.employee.department_id?.toString() === employeeFilters.department
            );
        }

        if (employeeFilters.search.trim()) {
            const searchLower = employeeFilters.search.toLowerCase().trim();
            filteredUnassigned = filteredUnassigned.filter(empData =>
                empData.employee.full_name?.toLowerCase().includes(searchLower) ||
                empData.employee.employee_id?.toLowerCase().includes(searchLower) ||
                empData.employee.email?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredAssignedEmployees(filteredAssigned);
        setFilteredUnassignedEmployees(filteredUnassigned);
    }, [assignedEmployees, unassignedEmployees, employeeFilters]);

    // Helper functions
    const handleViewUserHistory = async (userRole) => {
        setSelectedUserRole(userRole);
        await fetchUserRoleHistory(userRole.user);
        setShowUserRoleHistory(true);
    };

    const handleActivateUserRole = (userRole) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to activate user roles', 'warning');
            return;
        }

        setSelectedUserRole(userRole);
        setShowActivateModal(true);
    };

    const handleDeactivateUserRole = (userRole) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to deactivate user roles', 'warning');
            return;
        }

        setSelectedUserRole(userRole);
        setShowDeactivateModal(true);
    };

    // Get user role status display info
    const getUserRoleStatusInfo = (userRole) => {
        if (!userRole.is_active) {
            return {
                variant: 'secondary',
                text: 'Inactive',
                icon: 'solar:pause-broken'
            };
        }

        if (userRole.is_currently_active) {
            return {
                variant: 'success',
                text: 'Active',
                icon: 'solar:play-broken'
            };
        }

        return {
            variant: 'warning',
            text: 'Scheduled',
            icon: 'solar:clock-circle-broken'
        };
    };

    // Updated getRoleAssignmentCount function to handle multiple roles per employee with debugging
    const getRoleAssignmentCount = (roleId) => {

        const matchingUserRoles = userRoles.filter(ur => {
            const isActive = ur.is_active;
            const hasRoles = ur.role && ur.role.length > 0;
            const hasThisRole = hasRoles && ur.role.some(userRoleId => parseInt(userRoleId) === parseInt(roleId));

            return isActive && hasRoles && hasThisRole;
        });

        return matchingUserRoles.length;
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Role Management" title="User Role Assignment" />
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
        <PageAccessGuard featureName="employee-role-assign" requiredAction="view">
            <>
                <PageTitle subName="Role Management" title="Employee Role Assignment" />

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
                {/* <Row className="mb-4">
                    <Col>
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <h4 className="mb-1">
                                    <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                                    User Role Assignment
                                </h4>
                                <p className="text-muted mb-0">Assign roles to users and manage role assignments (One employee = One role)</p>
                            </div>
                        </div>
                    </Col>
                </Row> */}

                {/* Main Content Tabs */}
                <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
                    <Tab eventKey="assign" title={
                        <span>
                            <IconifyIcon icon="solar:shield-user-broken" className="me-2" />
                            Role Assignment ({filteredRoles.length} roles)
                        </span>
                    }>
                        {/* Role Search */}
                        <Row className="mb-4">
                            <Col xl={12}>
                                <Card>
                                    <CardBody>
                                        <Row className="align-items-end">
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label>Search Roles</Form.Label>
                                                    <InputGroup>
                                                        <InputGroup.Text>
                                                            <IconifyIcon icon="solar:magnifer-broken" />
                                                        </InputGroup.Text>
                                                        <Form.Control
                                                            type="text"
                                                            placeholder="Search roles by name or description..."
                                                            value={roleFilters.search}
                                                            onChange={(e) => setRoleFilters(prev => ({ ...prev, search: e.target.value }))}
                                                        />
                                                    </InputGroup>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <div className="text-end">
                                                    <Badge bg="info" className="me-2">
                                                        {filteredRoles.length} roles available
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Roles List */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h5'} className="mb-0">Available Roles</CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        {filteredRoles.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:shield-user-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Roles Found</h5>
                                                <p className="text-muted">No roles match the current search criteria.</p>
                                            </div>
                                        ) : (
                                            <Row className="g-3">
                                                {filteredRoles.map(role => {
                                                    const assignmentCount = getRoleAssignmentCount(role.id);
                                                    return (
                                                        <Col md={6} lg={4} key={role.id}>
                                                            <Card
                                                                className={uiPermissions.canManage ? "cursor-pointer hover-card border-2" : "border-2"}
                                                                onClick={uiPermissions.canManage ? () => handleRoleClick(role) : undefined}
                                                                style={uiPermissions.canManage ? { cursor: 'pointer', transition: 'all 0.2s' } : {}}
                                                            >
                                                                <CardBody className="p-4">
                                                                    <div className="d-flex align-items-start mb-3">
                                                                        <div className="avatar-lg rounded-circle d-flex align-items-center justify-content-center me-3 bg-primary text-white">
                                                                            <IconifyIcon icon="solar:shield-user-broken" className="fs-24" />
                                                                        </div>
                                                                        <div className="flex-grow-1">
                                                                            <h5 className="mb-1">{role.name}</h5>
                                                                            <div className="d-flex gap-2 mb-2">
                                                                                <Badge bg="info" className="fs-11">
                                                                                    {role.permissions_count || 0} permissions
                                                                                </Badge>
                                                                                {role.is_system_role && (
                                                                                    <Badge bg="warning" className="fs-11">System</Badge>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    <div className="d-flex justify-content-between align-items-center">
                                                                        <div>
                                                                            <div className="text-primary fw-bold fs-20">{assignmentCount}</div>
                                                                            <small className="text-muted">Assigned Employees</small>
                                                                        </div>
                                                                        {uiPermissions.canManage && (
                                                                            <Button
                                                                                variant="outline-primary"
                                                                                size="sm"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleRoleClick(role);
                                                                                }}
                                                                            >
                                                                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
                                                                                Manage
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </CardBody>
                                                            </Card>
                                                        </Col>
                                                    );
                                                })}
                                            </Row>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </Tab>

                    <Tab eventKey="manage" title={
                        <span>
                            <IconifyIcon icon="solar:settings-linear" className="me-2" />
                            Manage Assignments ({filteredUserRoles.length})
                        </span>
                    }>
                        {/* User Role Management Filters */}
                        <Row className="mb-4">
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h6'} className="mb-0">Assignment Filters</CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        <Row className="g-3">
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Company</Form.Label>
                                                    <Form.Select
                                                        value={userRoleFilters.company}
                                                        onChange={(e) => setUserRoleFilters(prev => ({ ...prev, company: e.target.value, location: '', department: '' }))}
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
                                                    <Form.Label>Location</Form.Label>
                                                    <Form.Select
                                                        value={userRoleFilters.location}
                                                        onChange={(e) => setUserRoleFilters(prev => ({ ...prev, location: e.target.value }))}
                                                        disabled={!userRoleFilters.company}
                                                    >
                                                        <option value="">All Locations</option>
                                                        {locations.filter(loc => loc.company.toString() === userRoleFilters.company).map(location => (
                                                            <option key={location.id} value={location.id}>
                                                                {location.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Department</Form.Label>
                                                    <Form.Select
                                                        value={userRoleFilters.department}
                                                        onChange={(e) => setUserRoleFilters(prev => ({ ...prev, department: e.target.value }))}
                                                        disabled={!userRoleFilters.company || !userRoleFilters.location}
                                                    >
                                                        <option value="">All Departments</option>
                                                        {departments.filter(dept => {
                                                            // Filter by company first
                                                            if (userRoleFilters.company && dept.company.toString() !== userRoleFilters.company) return false;
                                                            // Then filter by location
                                                            if (userRoleFilters.location && dept.location.toString() !== userRoleFilters.location) return false;
                                                            return true;
                                                        }).map(department => (
                                                            <option key={department.id} value={department.id}>
                                                                {department.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Status</Form.Label>
                                                    <Form.Select
                                                        value={userRoleFilters.status}
                                                        onChange={(e) => setUserRoleFilters(prev => ({ ...prev, status: e.target.value }))}
                                                    >
                                                        <option value="all">All Status</option>
                                                        <option value="active">Active Only</option>
                                                        <option value="inactive">Inactive Only</option>
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Search User</Form.Label>
                                                    <InputGroup>
                                                        <InputGroup.Text>
                                                            <IconifyIcon icon="solar:magnifer-broken" />
                                                        </InputGroup.Text>
                                                        <Form.Control
                                                            type="text"
                                                            placeholder="Name, email..."
                                                            value={userRoleFilters.userSearch}
                                                            onChange={(e) => setUserRoleFilters(prev => ({ ...prev, userSearch: e.target.value }))}
                                                        />
                                                    </InputGroup>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Search Role</Form.Label>
                                                    <InputGroup>
                                                        <InputGroup.Text>
                                                            <IconifyIcon icon="solar:magnifer-broken" />
                                                        </InputGroup.Text>
                                                        <Form.Control
                                                            type="text"
                                                            placeholder="Role name..."
                                                            value={userRoleFilters.roleSearch}
                                                            onChange={(e) => setUserRoleFilters(prev => ({ ...prev, roleSearch: e.target.value }))}
                                                        />
                                                    </InputGroup>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Current User Role Assignments */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <CardTitle as={'h5'} className="mb-0">Current User Role Assignments</CardTitle>
                                            <div className="d-flex gap-2">
                                                <Badge bg="info">{filteredUserRoles.length} assignments</Badge>
                                                <Badge bg="success">
                                                    {filteredUserRoles.filter(ur => ur.is_active).length} active
                                                </Badge>
                                                <Badge bg="secondary">
                                                    {filteredUserRoles.filter(ur => !ur.is_active).length} inactive
                                                </Badge>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardBody>
                                        {filteredUserRoles.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:user-plus-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No User Roles Found</h5>
                                                <p className="text-muted">No user role assignments match the current filter criteria.</p>
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <Table striped hover>
                                                    <thead>
                                                        <tr>
                                                            <th>User</th>
                                                            <th>Contact</th>
                                                            <th>Company & Department</th>
                                                            <th>Role</th>
                                                            <th>Status</th>
                                                            <th>Assignment Period</th>
                                                            <th>Assigned By</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {filteredUserRoles.map(userRole => {
                                                            const statusInfo = getUserRoleStatusInfo(userRole);
                                                            const employee = employees.find(emp => emp.employee_id === userRole.username || emp.id === userRole.username);

                                                            return (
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
                                                                        {employee && (
                                                                            <div>
                                                                                <div className="fw-medium">{employee.company_name}</div>
                                                                                <small className="text-muted">
                                                                                    {employee.department_name} • {employee.designation_name}
                                                                                </small>
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex flex-wrap gap-1">
                                                                            {userRole.roles_names?.map((roleName, index) => (
                                                                                <Badge
                                                                                    key={index}
                                                                                    bg="primary"
                                                                                    className="fs-11"
                                                                                    title={`Role ID: ${userRole.role[index]}`}
                                                                                >
                                                                                    {roleName}
                                                                                </Badge>
                                                                            ))}
                                                                            {userRole.roles_names?.length > 1 && (
                                                                                <Badge bg="info" className="fs-11">
                                                                                    {userRole.roles_names.length} roles
                                                                                </Badge>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <Badge bg={statusInfo.variant} className="fs-11 d-flex align-items-center gap-1">
                                                                                <IconifyIcon icon={statusInfo.icon} className="fs-12" />
                                                                                {statusInfo.text}
                                                                            </Badge>
                                                                            {userRole.is_currently_active !== undefined && userRole.is_active && (
                                                                                <Badge bg={userRole.is_currently_active ? 'success' : 'warning'} className="fs-11">
                                                                                    {userRole.is_currently_active ? 'Current' : 'Future'}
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

                                                                            {userRole.is_active ? (
                                                                                uiPermissions.canUpdate && (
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
                                                                                )
                                                                            ) : (
                                                                                uiPermissions.canUpdate && (
                                                                                    <OverlayTrigger
                                                                                        placement="top"
                                                                                        overlay={<Tooltip>Activate</Tooltip>}
                                                                                    >
                                                                                        <Button
                                                                                            variant="outline-success"
                                                                                            size="sm"
                                                                                            onClick={() => handleActivateUserRole(userRole)}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:play-broken" />
                                                                                        </Button>
                                                                                    </OverlayTrigger>
                                                                                )
                                                                            )}
                                                                            {uiPermissions.canDelete && (
                                                                                <OverlayTrigger
                                                                                    placement="top"
                                                                                    overlay={<Tooltip>Delete All Role Assignments</Tooltip>}
                                                                                >
                                                                                    <Button
                                                                                        variant="outline-danger"
                                                                                        size="sm"
                                                                                        onClick={() => handleDeleteUserRole(userRole)}
                                                                                        title={`Will remove all ${userRole.roles_names?.length || 0} role(s) from this user`}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                                    </Button>
                                                                                </OverlayTrigger>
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
                                </Card>
                            </Col>
                        </Row>
                    </Tab>
                </Tabs>

                {/* Role Assignment Modal */}
                <Modal show={showRoleAssignmentModal} onHide={handleCloseRoleAssignmentModal} size="xl" centered backdrop="static">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-user-broken" className="me-2" />
                            Manage Role Assignment: {selectedRole?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRole && (
                            <>
                                {/* Role Info */}
                                <Row className="mb-4">
                                    <Col>
                                        <Card>
                                            <CardBody>
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-lg rounded-circle d-flex align-items-center justify-content-center me-3 bg-primary text-white">
                                                        <IconifyIcon icon="solar:shield-user-broken" className="fs-24" />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <h5 className="mb-1">{selectedRole.name}</h5>
                                                        {selectedRole.description && (
                                                            <p className="text-muted mb-2">{selectedRole.description}</p>
                                                        )}
                                                        <div className="d-flex gap-2">
                                                            <Badge bg="info">{selectedRole.permissions_count || 0} permissions</Badge>
                                                            <Badge bg="success">{assignedEmployees.length} assigned</Badge>
                                                            <Badge bg="warning">{unassignedEmployees.length} available</Badge>
                                                            {selectedRole.is_system_role && <Badge bg="danger">System Role</Badge>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Employee Filters */}
                                <Row className="mb-4">
                                    <Col>
                                        <Card>
                                            <CardHeader>
                                                <h6 className="mb-0">
                                                    <IconifyIcon icon="solar:filter-broken" className="me-2" />
                                                    Employee Filters
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row className="g-3">
                                                    <Col md={3}>
                                                        <Form.Group>
                                                            <Form.Label>Company</Form.Label>
                                                            <Form.Select
                                                                value={employeeFilters.company}
                                                                onChange={(e) => setEmployeeFilters(prev => ({
                                                                    ...prev,
                                                                    company: e.target.value,
                                                                    location: '',
                                                                    department: ''
                                                                }))}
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
                                                                value={employeeFilters.location}
                                                                onChange={(e) => setEmployeeFilters(prev => ({
                                                                    ...prev,
                                                                    location: e.target.value,
                                                                    department: '' // Reset department when location changes
                                                                }))}
                                                                disabled={!employeeFilters.company}
                                                            >
                                                                <option value="">All Locations</option>
                                                                {locations.filter(loc => loc.company.toString() === employeeFilters.company).map(location => (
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
                                                                value={employeeFilters.department}
                                                                onChange={(e) => setEmployeeFilters(prev => ({ ...prev, department: e.target.value }))}
                                                                disabled={!employeeFilters.company || !employeeFilters.location}
                                                            >
                                                                <option value="">All Departments</option>
                                                                {departments.filter(dept => {
                                                                    // Filter by company first
                                                                    if (employeeFilters.company && dept.company.toString() !== employeeFilters.company) return false;
                                                                    // Then filter by location
                                                                    if (employeeFilters.location && dept.location.toString() !== employeeFilters.location) return false;
                                                                    return true;
                                                                }).map(department => (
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
                                                                    value={employeeFilters.search}
                                                                    onChange={(e) => setEmployeeFilters(prev => ({ ...prev, search: e.target.value }))}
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
                                    {/* Assigned Employees */}
                                    <Col md={5}>
                                        <Card className="h-100">
                                            <CardHeader>
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:user-check-broken" className="me-2" />
                                                        Assigned Employees ({filteredAssignedEmployees.length})
                                                    </h6>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <Form.Check
                                                            type="checkbox"
                                                            label="Select All"
                                                            checked={selectedAssignedEmployees.size === filteredAssignedEmployees.length && filteredAssignedEmployees.length > 0}
                                                            onChange={(e) => handleSelectAllAssigned(e.target.checked)}
                                                            className="fs-12"
                                                        />
                                                        <Badge bg="primary" className="fs-11">
                                                            {selectedAssignedEmployees.size} selected
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardBody>
                                                <div style={{ maxHeight: '300px', overflowY: 'auto', minHeight: '200px' }}>
                                                    {filteredAssignedEmployees.length === 0 ? (
                                                        <div className="text-center py-4 text-muted">
                                                            <IconifyIcon icon="solar:user-broken" className="fs-32 mb-2" />
                                                            <p>No assigned employees</p>
                                                        </div>
                                                    ) : (
                                                        <ListGroup>
                                                            {filteredAssignedEmployees.map(empData => (
                                                                <ListGroup.Item
                                                                    key={empData.employee.id}
                                                                    className="d-flex align-items-center p-3"
                                                                >
                                                                    <Form.Check
                                                                        type="checkbox"
                                                                        checked={selectedAssignedEmployees.has(empData.employee.id)}
                                                                        onChange={(e) => handleSelectAssignedEmployee(empData.employee.id, e.target.checked)}
                                                                        className="me-3"
                                                                    />
                                                                    <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-success text-white">
                                                                        <IconifyIcon icon="solar:user-check-broken" />
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <h6 className="mb-1">{empData.employee.full_name}</h6>
                                                                        <div className="small text-muted">
                                                                            ID: {empData.employee.employee_id} • {empData.employee.designation_name}
                                                                        </div>
                                                                        <div className="small text-muted">
                                                                            {empData.employee.department_name} • {empData.employee.company_name}
                                                                        </div>
                                                                        {/* Show role assignment status */}
                                                                        {empData.assignedRole && (
                                                                            <div className="mt-1">
                                                                                <Badge bg="primary" className="fs-11 me-1">
                                                                                    {empData.assignedRole.name}
                                                                                </Badge>
                                                                                {empData.isActive && (
                                                                                    <Badge bg={empData.isCurrentlyActive ? 'success' : 'warning'} className="fs-11">
                                                                                        {empData.isCurrentlyActive ? 'Currently Active' : 'Scheduled'}
                                                                                    </Badge>
                                                                                )}
                                                                                {!empData.isActive && (
                                                                                    <Badge bg="secondary" className="fs-11">
                                                                                        Inactive
                                                                                    </Badge>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <div className="ms-2">
                                                                        {pendingChanges.toRemove.some(emp => emp.id === empData.employee.id) && (
                                                                            <Badge bg="warning" className="fs-11">Pending Removal</Badge>
                                                                        )}
                                                                    </div>
                                                                </ListGroup.Item>
                                                            ))}
                                                        </ListGroup>
                                                    )}
                                                </div>
                                                {/* <div className="mt-3 d-flex justify-content-between align-items-center">
                                                    <Button
                                                        variant="outline-danger"
                                                        size="sm"
                                                        onClick={moveSelectedToUnassigned}
                                                        disabled={selectedAssignedEmployees.size === 0}
                                                    >
                                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                                        Remove Selected ({selectedAssignedEmployees.size})
                                                    </Button>
                                                </div> */}
                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col md={2}>
                                        <div className="d-flex flex-column align-items-center justify-content-center h-100 gap-3">
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={moveSelectedToAssigned}
                                                disabled={selectedUnassignedEmployees.size === 0}
                                                className="d-flex align-items-center gap-1"
                                            >
                                                <IconifyIcon icon="solar:arrow-left-broken" />
                                                Assign ({selectedUnassignedEmployees.size})
                                            </Button>
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={moveSelectedToUnassigned}
                                                disabled={selectedAssignedEmployees.size === 0}
                                                className="d-flex align-items-center gap-1"
                                            >
                                                <IconifyIcon icon="solar:arrow-right-broken" />
                                                Remove ({selectedAssignedEmployees.size})
                                            </Button>
                                            <small className="text-muted text-center">Select employees and use buttons to move</small>
                                        </div>
                                    </Col>

                                    {/* Unassigned Employees */}
                                    <Col md={5}>
                                        <Card className="h-100">
                                            <CardHeader>
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                                                        Available Employees ({filteredUnassignedEmployees.length})
                                                    </h6>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <Form.Check
                                                            type="checkbox"
                                                            label="Select All"
                                                            checked={selectedUnassignedEmployees.size === filteredUnassignedEmployees.length && filteredUnassignedEmployees.length > 0}
                                                            onChange={(e) => handleSelectAllUnassigned(e.target.checked)}
                                                            className="fs-12"
                                                        />
                                                        <Badge bg="primary" className="fs-11">
                                                            {selectedUnassignedEmployees.size} selected
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardBody>
                                                <div style={{ maxHeight: '300px', overflowY: 'auto', minHeight: '200px' }}>
                                                    {filteredUnassignedEmployees.length === 0 ? (
                                                        <div className="text-center py-4 text-muted">
                                                            <IconifyIcon icon="solar:user-broken" className="fs-32 mb-2" />
                                                            <p>No available employees</p>
                                                        </div>
                                                    ) : (
                                                        <ListGroup>
                                                            {filteredUnassignedEmployees.map(empData => {
                                                                // Get employee's current roles from the employee role map
                                                                const empRoleData = employeeRoleMap.get(empData.employee.id);
                                                                const currentRoles = empRoleData?.assignedRoles || [];
                                                                const hasOtherRoles = currentRoles.length > 0;

                                                                return (
                                                                    <ListGroup.Item
                                                                        key={empData.employee.id}
                                                                        className="d-flex align-items-center p-3"
                                                                    >
                                                                        <Form.Check
                                                                            type="checkbox"
                                                                            checked={selectedUnassignedEmployees.has(empData.employee.id)}
                                                                            onChange={(e) => handleSelectUnassignedEmployee(empData.employee.id, e.target.checked)}
                                                                            className="me-3"
                                                                        />
                                                                        <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-light text-primary">
                                                                            <IconifyIcon icon="solar:user-broken" />
                                                                        </div>
                                                                        <div className="flex-grow-1">
                                                                            <h6 className="mb-1">{empData.employee.full_name}</h6>
                                                                            <div className="small text-muted">
                                                                                ID: {empData.employee.employee_id} • {empData.employee.designation_name}
                                                                            </div>
                                                                            <div className="small text-muted">
                                                                                {empData.employee.department_name} • {empData.employee.company_name}
                                                                            </div>
                                                                            {/* Show current roles if any */}
                                                                            {hasOtherRoles && (
                                                                                <div className="mt-1">
                                                                                    <small className="text-muted">Current roles: </small>
                                                                                    {currentRoles.map((role, index) => (
                                                                                        <Badge key={index} bg="outline-secondary" className="fs-11 me-1">
                                                                                            {role.name}
                                                                                        </Badge>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                            {!hasOtherRoles && (
                                                                                <div className="mt-1">
                                                                                    <Badge bg="light" text="dark" className="fs-11">
                                                                                        No roles assigned
                                                                                    </Badge>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="ms-2">
                                                                            {pendingChanges.toAssign.some(emp => emp.id === empData.employee.id) && (
                                                                                <Badge bg="success" className="fs-11">Pending Assignment</Badge>
                                                                            )}
                                                                        </div>
                                                                    </ListGroup.Item>
                                                                );
                                                            })}
                                                        </ListGroup>
                                                    )}
                                                </div>
                                                {/* <div className="mt-3 d-flex justify-content-between align-items-center">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={moveSelectedToAssigned}
                                                        disabled={selectedUnassignedEmployees.size === 0}
                                                    >
                                                        <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                                        Assign Selected ({selectedUnassignedEmployees.size})
                                                    </Button>
                                                </div> */}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <div className="w-100">
                            {/* Error Display */}
                            {modalError.show && (
                                <div className="mb-3">
                                    <Alert variant={modalError.type} className="mb-0" dismissible onClose={() => setModalError({ show: false, message: '', type: '' })}>
                                        <div className="d-flex align-items-center">
                                            <IconifyIcon
                                                icon={modalError.type === 'danger' ? 'solar:danger-triangle-broken' :
                                                    modalError.type === 'warning' ? 'solar:info-circle-broken' :
                                                        'solar:check-circle-broken'}
                                                className="me-2"
                                            />
                                            {modalError.message}
                                        </div>
                                    </Alert>
                                </div>
                            )}

                            {/* Footer Controls */}
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    {hasChanges && (
                                        <div className="d-flex align-items-center gap-2">
                                            <Badge bg="warning" className="fs-11">
                                                {pendingChanges.toAssign.length} to assign, {pendingChanges.toRemove.length} to remove
                                            </Badge>
                                        </div>
                                    )}
                                </div>
                                <div className="d-flex gap-2">
                                    {hasChanges && (
                                        <Button variant="outline-secondary" onClick={resetChanges}>
                                            Reset Changes
                                        </Button>
                                    )}
                                    <Button variant="secondary" onClick={handleCloseRoleAssignmentModal}>
                                        Close
                                    </Button>
                                    {hasChanges && uiPermissions.canManage && (
                                        <Button
                                            variant="primary"
                                            onClick={saveChanges}
                                            disabled={loadingStates.saving}
                                        >
                                            {loadingStates.saving ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                                    Save Changes
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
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
                                    {userRoleHistory.map((assignment, index) => {
                                        const statusInfo = getUserRoleStatusInfo(assignment);
                                        return (
                                            <Card key={index} className="mb-3">
                                                <CardBody>
                                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                                        <div>
                                                            <h6 className="mb-1">Assignment #{assignment.id}</h6>
                                                            <div className="d-flex gap-2">
                                                                <Badge bg={statusInfo.variant} className="d-flex align-items-center gap-1">
                                                                    <IconifyIcon icon={statusInfo.icon} className="fs-12" />
                                                                    {statusInfo.text}
                                                                </Badge>
                                                                {assignment.is_currently_active && assignment.is_active && (
                                                                    <Badge bg="primary">Current</Badge>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <small className="text-muted">
                                                            Created: {new Date(assignment.created_at).toLocaleDateString()}
                                                        </small>
                                                    </div>

                                                    <div className="mb-2">
                                                        <strong>Role:</strong>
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
                                        );
                                    })}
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

                {/* Activate User Role Modal */}
                <Modal show={showActivateModal} onHide={() => setShowActivateModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:play-broken" className="me-2" />
                            Activate User Role
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                            <h5>Activate User Role Assignment</h5>
                            <p className="text-muted">
                                Are you sure you want to activate this user role assignment?
                            </p>
                        </div>

                        {selectedUserRole && (
                            <div className="bg-light rounded p-3">
                                <h6>Assignment Details:</h6>
                                <ul className="list-unstyled mb-0">
                                    <li><strong>User:</strong> {selectedUserRole.username}</li>
                                    <li><strong>Email:</strong> {selectedUserRole.user_email || 'No email'}</li>
                                    <li><strong>Role:</strong> {selectedUserRole.roles_names?.join(', ')}</li>
                                    <li><strong>Assigned By:</strong> {selectedUserRole.assigned_by_username || 'System'}</li>
                                </ul>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowActivateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={activateUserRole}
                            disabled={loadingStates.activating}
                        >
                            {loadingStates.activating ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Activating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:play-broken" className="me-1" />
                                    Activate
                                </>
                            )}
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
                                Are you sure you want to deactivate this user role assignment?
                            </p>
                        </div>

                        {selectedUserRole && (
                            <div className="bg-light rounded p-3">
                                <h6>Assignment Details:</h6>
                                <ul className="list-unstyled mb-0">
                                    <li><strong>User:</strong> {selectedUserRole.username}</li>
                                    <li><strong>Email:</strong> {selectedUserRole.user_email || 'No email'}</li>
                                    <li><strong>Role:</strong> {selectedUserRole.roles_names?.join(', ')}</li>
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

                {/* Delete User Role Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                            Delete User Role Assignment
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                            <h5>Delete User Role Assignment</h5>
                            <p className="text-muted">
                                Are you sure you want to permanently delete this user role assignment? This action cannot be undone.
                            </p>
                        </div>

                        {selectedUserRole && (
                            <div className="bg-light rounded p-3">
                                <h6>Assignment Details:</h6>
                                <ul className="list-unstyled mb-0">
                                    <li><strong>User:</strong> {selectedUserRole.username}</li>
                                    <li><strong>Email:</strong> {selectedUserRole.user_email || 'No email'}</li>
                                    <li><strong>Role:</strong> {selectedUserRole.roles_names?.join(', ')}</li>
                                    <li><strong>Assigned By:</strong> {selectedUserRole.assigned_by_username || 'System'}</li>
                                </ul>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={deleteUserRole}
                            disabled={loadingStates.deleting}
                        >
                            {loadingStates.deleting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Delete Permanently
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

                .draggable-item {
                    cursor: move;
                    transition: all 0.2s ease;
                }
                
                .draggable-item:hover {
                    background-color: #f8f9fa;
                    transform: scale(1.02);
                }
                
                .drop-zone {
                    border: 2px dashed transparent;
                    border-radius: 8px;
                    transition: all 0.3s ease;
                }
                
                .drop-zone.drag-over {
                    border-color: #0d6efd;
                    background-color: rgba(13, 110, 253, 0.1);
                }
                
                .assigned-zone.drag-over {
                    border-color: #198754;
                    background-color: rgba(25, 135, 84, 0.1);
                }
                
                .unassigned-zone.drag-over {
                    border-color: #dc3545;
                    background-color: rgba(220, 53, 69, 0.1);
                }
                
                .drag-handle {
                    opacity: 0.5;
                    cursor: grab;
                }
                
                .drag-handle:active {
                    cursor: grabbing;
                }
                
                .drop-hint {
                    border: 2px dashed #dee2e6;
                    border-radius: 8px;
                    margin: 10px;
                    padding: 20px;
                }
                
                .avatar-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 14px;
                }
                
                .avatar-lg {
                    width: 64px;
                    height: 64px;
                    font-size: 24px;
                }
                
                .fs-11 {
                    font-size: 0.75rem;
                }
                
                .fs-12 {
                    font-size: 0.8rem;
                }
                
                .fs-20 {
                    font-size: 1.25rem;
                }
                
                .fs-24 {
                    font-size: 1.5rem;
                }
                
                .fs-32 {
                    font-size: 2rem;
                }
                
                .fs-48 {
                    font-size: 3rem;
                }
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default UserRoleAssignmentPage;