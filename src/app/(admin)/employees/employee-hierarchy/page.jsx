'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Tab, Tabs, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import Image from 'next/image';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeHierarchyManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permission Management
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-hierarchy', ['view', 'create', 'update', 'delete', 'analysis']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAnalysis: hasPermission('analysis'),
        canManage: hasAnyPermission(),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [hierarchies, setHierarchies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [analytics, setAnalytics] = useState({});
    const [hierarchyTree, setHierarchyTree] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);

    // Add these pan-related state variables
    const [isPanning, setIsPanning] = useState(false);
    const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [lastPanOffset, setLastPanOffset] = useState({ x: 0, y: 0 });


    // Pan event handlers
    const handlePanStart = (e) => {
        setIsPanning(true);
        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;

        setDragStart({
            x: clientX - panOffset.x,
            y: clientY - panOffset.y
        });
    };

    const handlePanMove = (e) => {
        if (!isPanning) return;

        e.preventDefault();
        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;

        const newOffset = {
            x: clientX - dragStart.x,
            y: clientY - dragStart.y
        };

        setPanOffset(newOffset);
    };

    const handlePanEnd = () => {
        setIsPanning(false);
        setLastPanOffset(panOffset);
    };

    // Reset pan position
    const resetPan = () => {
        setPanOffset({ x: 0, y: 0 });
        setLastPanOffset({ x: 0, y: 0 });
    };

    // Zoom functions (optional)
    const handleWheel = (e) => {
        e.preventDefault();
        // You can add zoom functionality here if needed
    };


    // Add these state variables with other filter states
    const [locationFilter, setLocationFilter] = useState('');
    const [locations, setLocations] = useState([]);

    // Add this enhanced SearchableEmployeeDropdown component
    const EnhancedSearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        isInvalid = false,
        name = "employee",
        showDetails = true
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
                `${employee.employee_first_name} ${employee.employee_last_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().includes(searchTerm) ||
                employee.employee_company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_department_name?.toLowerCase().includes(searchTerm.toLowerCase())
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
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                    style={{ cursor: 'pointer', minHeight: '38px' }}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ? (
                            showDetails ? (
                                <div>
                                    <div className="fw-medium">
                                        {selectedEmployee.employee_first_name} {selectedEmployee.employee_last_name} ({selectedEmployee.employee_id})
                                    </div>
                                    <small className="text-muted">
                                        {selectedEmployee.employee_company_name} • {selectedEmployee.employee_department_name}
                                    </small>
                                </div>
                            ) : (
                                `${selectedEmployee.employee_first_name} ${selectedEmployee.employee_last_name} (${selectedEmployee.employee_id})`
                            )
                        ) : placeholder}
                    </span>
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>

                {isOpen && (
                    <div
                        className="dropdown-menu show w-100 shadow-lg"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1050,
                            maxHeight: '400px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search by name, ID, company, or department..."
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
                                    className="dropdown-item p-3"
                                    onClick={() => handleSelect(employee)}
                                >
                                    <div className="d-flex align-items-start">
                                        <div className="me-3">
                                            <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:user-broken" className="text-muted fs-14" />
                                            </div>
                                        </div>
                                        <div className="flex-grow-1">
                                            <div className="fw-medium mb-1">
                                                {employee.employee_first_name} {employee.employee_last_name}
                                            </div>
                                            <div className="text-muted fs-12 mb-1">ID: {employee.employee_id}</div>
                                            {showDetails && (
                                                <div className="text-muted fs-11">
                                                    <div>{employee.employee_company_name || ''}</div>
                                                    <div>{employee.employee_department_name || ''}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    // Loading States
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        hierarchies: false,
        employees: false,
        companies: false,
        departments: false,
        analytics: false,
        tree: false
    });

    // Modal States
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);
    const [showTreeModal, setShowTreeModal] = useState(false);
    const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);

    // Form States
    const [selectedHierarchy, setSelectedHierarchy] = useState(null);
    const [formData, setFormData] = useState({
        employee: '',
        manager: '',
        hierarchy_level: 1,
        is_active: true
    });

    // Bulk Update State
    const [bulkUpdateData, setBulkUpdateData] = useState({
        hierarchy_updates: []
    });

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [levelFilter, setLevelFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [managerFilter, setManagerFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Hierarchy Tree View State
    const [selectedEmployeeForTree, setSelectedEmployeeForTree] = useState('');
    const [treeViewMode, setTreeViewMode] = useState('all');

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Cache refs
    const initialDataFetched = useRef(false);

    // Helper Functions
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
    const fetchHierarchies = useCallback(async () => {
        try {
            updateLoadingState('hierarchies', true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setHierarchies(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch hierarchies');
            }
        } catch (error) {
            console.error('Error fetching hierarchies:', error);
            showAlert('Failed to fetch hierarchies', 'danger');
        } finally {
            updateLoadingState('hierarchies', false);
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
                setEmployees(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to fetch employees', 'danger');
        } finally {
            updateLoadingState('employees', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchCompanies = useCallback(async () => {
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
                setCompanies(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch companies');
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to fetch companies', 'danger');
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchLocations = useCallback(async () => {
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
                setLocations(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch locations');
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
            showAlert('Failed to fetch locations', 'danger');
        } finally {
            updateLoadingState('locations', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchDepartments = useCallback(async () => {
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
                setDepartments(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch departments');
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            showAlert('Failed to fetch departments', 'danger');
        } finally {
            updateLoadingState('departments', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchHierarchyTree = useCallback(async () => {
        try {
            updateLoadingState('tree', true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/hierarchy-tree/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Hierarchy tree data:', data); // Debug log

                // Set the entire data object (same structure as filter-hierarchy API)
                setHierarchyTree(data);

                // Set tree metadata for all companies view
                setAnalytics(prev => ({
                    ...prev,
                    tree_metadata: {
                        filters_applied: data.filters_applied,
                        total_employees_in_tree: data.total_employees_in_tree
                    }
                }));
            } else {
                throw new Error('Failed to fetch hierarchy tree');
            }
        } catch (error) {
            console.error('Error fetching hierarchy tree:', error);
            showAlert('Failed to fetch hierarchy tree', 'danger');
        } finally {
            updateLoadingState('tree', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchFilteredHierarchyTree = useCallback(async (companyId, locationId = '', departmentId = '', employeeId = '') => {
        try {
            updateLoadingState('tree', true);

            let url = `${API_BASE_URL}/api/employee/employee-hierarchy/filter-hierarchy/?company=${companyId}`;
            if (locationId) url += `&location=${locationId}`;
            if (departmentId) url += `&department=${departmentId}`;
            if (employeeId) url += `&employee=${employeeId}`;

            console.log('Fetching filtered tree from:', url); // Debug log

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Filtered hierarchy tree data:', data); // Debug log
                setHierarchyTree(data); // Set the entire response object

                // Set tree metadata if available
                setAnalytics(prev => ({
                    ...prev,
                    tree_metadata: {
                        filters_applied: data.filters_applied,
                        total_employees_in_tree: data.total_employees_in_tree
                    }
                }));
            } else {
                throw new Error('Failed to fetch filtered hierarchy tree');
            }
        } catch (error) {
            console.error('Error fetching filtered hierarchy tree:', error);
            showAlert('Failed to fetch hierarchy tree', 'danger');
        } finally {
            updateLoadingState('tree', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchAnalytics = useCallback(async () => {
        if (!uiPermissions.canAnalysis) return;

        try {
            updateLoadingState('analytics', true);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/analytics/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAnalytics(data);
            } else {
                throw new Error('Failed to fetch analytics');
            }
        } catch (error) {
            console.error('Error fetching analytics:', error);
            showAlert('Failed to fetch analytics', 'danger');
        } finally {
            updateLoadingState('analytics', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, uiPermissions.canAnalysis]);

    // CRUD Operations
    const createHierarchy = async (hierarchyData) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(hierarchyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create hierarchy');
        }

        return response.json();
    };

    const updateHierarchy = async (id, hierarchyData) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(hierarchyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update hierarchy');
        }

        return response.json();
    };

    const deleteHierarchy = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete hierarchy');
        }
    };

    const deactivateHierarchy = async (hierarchyId) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/deactivate/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ pk: hierarchyId }), // Changed from employee_id to pk
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to deactivate hierarchy');
        }

        return response.json();
    };

    const bulkUpdateHierarchies = async (bulkData) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/bulk-update/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(bulkData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk update hierarchies');
        }

        return response.json();
    };

    const handleViewModeChange = (newMode) => {
        setTreeViewMode(newMode);
        setHierarchyTree([]); // Clear existing tree data
        setSelectedCompany(''); // Reset filters
        setLocationFilter('');
        setDepartmentFilter('');
        setSelectedEmployeeForTree('');

        // Clear analytics tree metadata
        setAnalytics(prev => ({
            ...prev,
            tree_metadata: null
        }));
    };

    const handleTreeViewClick = () => {
        setShowTreeModal(true);
        setTreeViewMode('all'); // Reset to All Companies View
        setHierarchyTree([]); // Clear existing tree data
        setSelectedCompany('');
        setLocationFilter('');
        setDepartmentFilter('');
        setSelectedEmployeeForTree('');

        // Clear tree metadata
        setAnalytics(prev => ({
            ...prev,
            tree_metadata: null
        }));
    };

    // Initial Data Fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) return;

        try {
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            await Promise.all([
                fetchHierarchies(),
                fetchEmployees(),
                fetchCompanies(),
                fetchDepartments(),
                fetchLocations(), // Add this
                fetchHierarchyTree(),
                fetchAnalytics()
            ]);

        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchHierarchies, fetchEmployees, fetchCompanies, fetchDepartments, fetchLocations, fetchHierarchyTree, fetchAnalytics, updateLoadingState, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView]);

    // Form Handlers
    const resetForm = () => {
        setFormData({
            employee: '',
            manager: '',
            hierarchy_level: 1,
            is_active: true
        });
        setFormErrors({});
        setSelectedHierarchy(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }

        if (formData.hierarchy_level < 1) {
            errors.hierarchy_level = 'Hierarchy level must be at least 1';
        }

        if (formData.employee === formData.manager) {
            errors.manager = 'Employee cannot report to themselves';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // Modal Handlers
    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create hierarchies', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (hierarchy) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit hierarchies', 'warning');
            return;
        }
        setSelectedHierarchy(hierarchy);
        setFormData({
            employee: hierarchy.employee || '',
            manager: hierarchy.manager || '',
            hierarchy_level: hierarchy.hierarchy_level || 1,
            is_active: hierarchy.is_active !== undefined ? hierarchy.is_active : true
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleBulkUpdate = async () => {
        if (bulkUpdateData.hierarchy_updates.length === 0) {
            showAlert('Please add at least one hierarchy update', 'warning');
            return;
        }

        // Validate that all rows have employee selected
        const invalidRows = bulkUpdateData.hierarchy_updates.filter(update => !update.employee_id);
        if (invalidRows.length > 0) {
            showAlert('Please select an employee for all rows', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-hierarchy/bulk-update/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(bulkUpdateData)
            });

            if (response.ok) {
                const result = await response.json();
                setShowBulkUpdateModal(false);
                setBulkUpdateData({ hierarchy_updates: [] });
                await fetchHierarchies();
                await fetchHierarchyTree();
                showAlert(result.message || 'Bulk update completed successfully!', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to update hierarchies: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to update hierarchies', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleViewClick = (hierarchy) => {
        setSelectedHierarchy(hierarchy);
        setShowViewModal(true);
    };

    const handleDeleteClick = (hierarchy) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete hierarchies', 'warning');
            return;
        }
        setSelectedHierarchy(hierarchy);
        setShowDeleteModal(true);
    };

    // CRUD Submit Handlers
    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createHierarchy(formData);
            setShowAddModal(false);
            resetForm();
            await fetchHierarchies();
            await fetchHierarchyTree();
            showAlert('Hierarchy created successfully!', 'success');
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
            await updateHierarchy(selectedHierarchy.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchHierarchies();
            await fetchHierarchyTree();
            showAlert('Hierarchy updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteHierarchy(selectedHierarchy.id);
            setShowDeleteModal(false);
            await fetchHierarchies();
            await fetchHierarchyTree();
            showAlert('Hierarchy deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedHierarchy(null);
        }
    };

    const handleDeactivateClick = (hierarchy) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to deactivate hierarchies', 'warning');
            return;
        }
        setSelectedHierarchy(hierarchy);
        setShowDeactivateModal(true);
    };

    const handleDeactivateConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deactivateHierarchy(selectedHierarchy.id); // Pass hierarchy ID, not employee ID
            setShowDeactivateModal(false);
            await fetchHierarchies();
            await fetchHierarchyTree();
            showAlert('Hierarchy deactivated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedHierarchy(null);
        }
    };

    // Utility Functions
    const getEmployeeName = useCallback((employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? employee.employee_full_name || `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim() : employeeId;
    }, [employees]); // Add employees dependency

    const getEmployeeDetails = useCallback((employeeId) => {
        return employees.find(emp => emp.employee_id === employeeId);
    }, [employees]); // Add employees dependency

    // Filter Logic
    const filteredHierarchies = useMemo(() => {
        return hierarchies.filter(hierarchy => {
            const employee = getEmployeeDetails(hierarchy.employee);

            const matchesSearch = searchTerm === '' ||
                getEmployeeName(hierarchy.employee).toLowerCase().includes(searchTerm.toLowerCase()) ||
                getEmployeeName(hierarchy.manager || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                hierarchy.employee?.toString().includes(searchTerm) ||
                hierarchy.manager?.toString().includes(searchTerm) ||
                hierarchy.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                hierarchy.manager_full_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesLevel = levelFilter === '' || hierarchy.hierarchy_level.toString() === levelFilter;
            const matchesStatus = statusFilter === '' || hierarchy.is_active.toString() === statusFilter;
            const matchesManager = managerFilter === '' || hierarchy.manager === managerFilter;
            const matchesCompany = selectedCompany === '' || employee?.employee_company?.toString() === selectedCompany;
            const matchesLocation = locationFilter === '' ||
                employee?.employee_appointment_location?.toString() === locationFilter ||
                employee?.employee_working_location?.toString() === locationFilter;
            const matchesDepartment = departmentFilter === '' || employee?.employee_department?.toString() === departmentFilter;

            return matchesSearch && matchesLevel && matchesStatus && matchesManager && matchesCompany && matchesLocation && matchesDepartment;
        });
    }, [hierarchies, searchTerm, levelFilter, statusFilter, managerFilter, selectedCompany, locationFilter, departmentFilter, getEmployeeName, getEmployeeDetails]);

    // Pagination
    const totalPages = Math.ceil(filteredHierarchies.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentHierarchies = filteredHierarchies.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, levelFilter, statusFilter, managerFilter, selectedCompany, locationFilter, departmentFilter]);

    useEffect(() => {
        if (showTreeModal) {
            resetPan();
        }
    }, [showTreeModal]);

    const clearFilters = () => {
        setSearchTerm('');
        setLevelFilter('');
        setStatusFilter('');
        setManagerFilter('');
        setSelectedCompany('');
        setLocationFilter('');
        setDepartmentFilter('');
        setCurrentPage(1);
    };

    // Tree Visualization Component
    const HierarchyTreeVisualizer = () => {
        // Handle different response structures
        const getTreeData = () => {
            if (!hierarchyTree) return [];

            console.log('HierarchyTree data:', hierarchyTree); // Debug log

            // Handle employee-specific response (different structure)
            if (hierarchyTree.tree_data && hierarchyTree.tree_data.employee_id && hierarchyTree.tree_data.employee_details) {
                const data = hierarchyTree.tree_data;
                const employeeData = data.employee_details;
                const upwardChain = data.upward_chain || [];
                const downwardTree = data.downward_tree || [];

                // Build the complete tree with upward chain pointing to employee_details, then to downward tree
                if (upwardChain.length > 0) {
                    // Build from top manager down to employee_details
                    let rootNode = {
                        ...upwardChain[0],
                        is_active: true,
                        subordinates: []
                    };

                    let currentNode = rootNode;

                    // Chain the upward managers
                    for (let i = 1; i < upwardChain.length; i++) {
                        const nextManager = {
                            ...upwardChain[i],
                            is_active: true,
                            subordinates: []
                        };
                        currentNode.subordinates = [nextManager];
                        currentNode = nextManager;
                    }

                    // Add the main employee as subordinate of the last manager
                    const mainEmployee = {
                        ...employeeData,
                        is_active: true,
                        subordinates: downwardTree.map(sub => ({
                            ...sub,
                            subordinates: sub.subordinates || []
                        }))
                    };

                    currentNode.subordinates = [mainEmployee];

                    return [rootNode];
                } else {
                    // No upward chain, employee_details is the root
                    return [{
                        ...employeeData,
                        is_active: true,
                        subordinates: downwardTree.map(sub => ({
                            ...sub,
                            subordinates: sub.subordinates || []
                        }))
                    }];
                }
            }

            // Handle All Companies View & Company Specific View (both have tree_data array)
            if (hierarchyTree.tree_data && Array.isArray(hierarchyTree.tree_data)) {
                return hierarchyTree.tree_data;
            }

            // Handle direct array response (fallback)
            if (Array.isArray(hierarchyTree)) {
                return hierarchyTree;
            }

            // Handle single tree_data object
            if (hierarchyTree.tree_data && !Array.isArray(hierarchyTree.tree_data)) {
                return [hierarchyTree.tree_data];
            }

            return [];
        };

        const treeData = getTreeData();

        if (!treeData.length) {
            return (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:hierarchy-square-2-broken" className="fs-48 text-muted mb-3" />
                    <h6 className="text-muted">No hierarchy data available</h6>
                    <p className="text-muted mb-0">Create some hierarchy relationships to see the tree view</p>
                </div>
            );
        }

        const renderTreeNode = (node, x, y, level = 0, isMainEmployee = false) => {
            const nodeWidth = 260;
            const nodeHeight = 100;
            const cornerRadius = 12;

            return (
                <g key={`tree-node-${node.employee_id}-${level}-${x}-${y}-${Math.random()}`}>
                    {/* Node background with different styling for main employee */}
                    <rect
                        x={x}
                        y={y}
                        width={nodeWidth}
                        height={nodeHeight}
                        rx={cornerRadius}
                        ry={cornerRadius}
                        fill={isMainEmployee ? "#f0f9ff" : "#ffffff"}
                        stroke={isMainEmployee ? "#3b82f6" : "#d1d5db"}
                        strokeWidth={isMainEmployee ? "3" : "2"}
                        className="tree-node"
                    />

                    {/* Employee photo/avatar */}
                    <circle
                        cx={x + 40}
                        cy={y + nodeHeight / 2}
                        r="25"
                        fill={isMainEmployee ? "#dbeafe" : "#f3f4f6"}
                        stroke={isMainEmployee ? "#3b82f6" : "#d1d5db"}
                        strokeWidth="2"
                    />

                    {/* Employee photo with fallback */}
                    {node.employee_photo && node.employee_photo !== "https://hrm-api.tclinformatix.com/media_files/default.jpg" ? (
                        <>
                            <circle
                                cx={x + 40}
                                cy={y + nodeHeight / 2}
                                r="25"
                                fill="#f3f4f6"
                                stroke={isMainEmployee ? "#3b82f6" : "#d1d5db"}
                                strokeWidth="2"
                            />
                            <foreignObject
                                x={x + 15}
                                y={y + nodeHeight / 2 - 25}
                                width="50"
                                height="50"
                            >
                                <div style={{
                                    width: '50px',
                                    height: '50px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: '#f3f4f6'
                                }}>
                                    <Image
                                        src={node.employee_photo}
                                        alt={node.employee_name}
                                        width={50}
                                        height={50}
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover'
                                        }}
                                        onError={(e) => {
                                            e.target.style.display = 'none';
                                            e.target.parentNode.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:20px;">👤</div>';
                                        }}
                                        unoptimized={true} // Add this if images are from external domain
                                    />
                                </div>
                            </foreignObject>
                        </>
                    ) : (
                        <text
                            x={x + 40}
                            y={y + nodeHeight / 2 + 6}
                            textAnchor="middle"
                            fontSize="20"
                            fill={isMainEmployee ? "#3b82f6" : "#6b7280"}
                        >
                            👤
                        </text>
                    )}

                    {/* Employee name */}
                    <text
                        x={x + 80}
                        y={y + nodeHeight / 2 - 15}
                        textAnchor="start"
                        fontSize="14"
                        fontWeight="600"
                        fill="#111827"
                    >
                        {node.employee_name && node.employee_name.length > 22 ?
                            node.employee_name.substring(0, 22) + '...' :
                            node.employee_name || 'Unknown'}
                    </text>

                    {/* Employee ID */}
                    <text
                        x={x + 80}
                        y={y + nodeHeight / 2 - 2}
                        textAnchor="start"
                        fontSize="12"
                        fill="#6b7280"
                    >
                        ID: {node.employee_id}
                    </text>

                    {/* Hierarchy level and designation */}
                    <text
                        x={x + 80}
                        y={y + nodeHeight / 2 + 12}
                        textAnchor="start"
                        fontSize="11"
                        fill="#6b7280"
                    >
                        Level {node.hierarchy_level} • {(node.designation && node.designation.length > 15) ?
                            node.designation.substring(0, 15) + '...' :
                            node.designation || 'N/A'}
                    </text>

                    {/* Department */}
                    <text
                        x={x + 80}
                        y={y + nodeHeight / 2 + 25}
                        textAnchor="start"
                        fontSize="10"
                        fill="#9ca3af"
                    >
                        {(node.department_name && node.department_name.length > 20) ?
                            node.department_name.substring(0, 20) + '...' :
                            node.department_name || node.employee_department_name || 'Unknown Dept'}
                    </text>

                    {/* Subordinate count badge */}
                    {((node.total_subordinates > 0) ||
                        (node.total_subordinates_count > 0) ||
                        (node.direct_subordinates_count > 0) ||
                        (node.subordinates && node.subordinates.length > 0)) && (
                            <>
                                <circle
                                    cx={x + nodeWidth - 25}
                                    cy={y + 25}
                                    r="15"
                                    fill="#10b981"
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                />
                                <text
                                    x={x + nodeWidth - 25}
                                    y={y + 30}
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight="600"
                                    fill="#ffffff"
                                >
                                    {node.total_subordinates ||
                                        node.total_subordinates_count ||
                                        node.direct_subordinates_count ||
                                        node.subordinates?.length || 0}
                                </text>
                            </>
                        )}

                    {/* Status indicator */}
                    <rect
                        x={x + nodeWidth - 15}
                        y={y + nodeHeight - 15}
                        width="10"
                        height="10"
                        fill={node.is_active !== false ? "#10b981" : "#ef4444"}
                        rx="2"
                    />

                    {/* Main employee indicator */}
                    {isMainEmployee && (
                        <g>
                            <circle
                                cx={x + 15}
                                cy={y + 15}
                                r="8"
                                fill="#fbbf24"
                                stroke="#ffffff"
                                strokeWidth="2"
                            />
                            <text
                                x={x + 15}
                                y={y + 19}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#ffffff"
                            >
                                ⭐
                            </text>
                        </g>
                    )}
                </g>
            );
        };

        const renderConnectionLine = (fromX, fromY, toX, toY, nodeWidth, nodeHeight) => {
            // Start from child (subordinate) node - top center
            const startX = fromX + nodeWidth / 2;
            const startY = fromY; // Top of child node

            // End at parent (manager) node - bottom center  
            const endX = toX + nodeWidth / 2;
            const endY = toY + nodeHeight; // Bottom of parent node

            const midY = startY - (startY - endY) / 2;

            return (
                <g key={`connection-${startX}-${startY}-${endX}-${endY}-${Math.random()}`}>
                    {/* Connection line from child to parent */}
                    <path
                        d={`M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`}
                        stroke="#94a3b8"
                        strokeWidth="2"
                        fill="none"
                        markerEnd="url(#arrowhead)"
                    />
                </g>
            );
        };

        const buildTreeLayout = (nodes) => {
            if (!nodes.length) return { nodePositions: [], connections: [] };

            const nodePositions = [];
            const connections = [];
            const nodeWidth = 280;
            const nodeHeight = 120;
            const levelHeight = 180;
            const minHorizontalGap = 40; // Minimum gap between nodes
            const leftPadding = 50;

            // First pass: calculate the width needed for each level
            const levelWidths = {};
            const levelNodeCounts = {};

            const calculateLevelWidths = (nodes, level = 0) => {
                if (!levelNodeCounts[level]) {
                    levelNodeCounts[level] = 0;
                }

                nodes.forEach(node => {
                    levelNodeCounts[level]++;
                    if (node.subordinates && node.subordinates.length > 0) {
                        calculateLevelWidths(node.subordinates, level + 1);
                    }
                });
            };

            calculateLevelWidths(nodes);

            // Calculate total width needed for each level
            Object.keys(levelNodeCounts).forEach(level => {
                const nodeCount = levelNodeCounts[level];
                levelWidths[level] = (nodeCount * nodeWidth) + ((nodeCount - 1) * minHorizontalGap);
            });

            // Find the maximum width to center everything
            const maxLevelWidth = Math.max(...Object.values(levelWidths));
            const treeStartX = leftPadding + (maxLevelWidth - (levelWidths[0] || nodeWidth)) / 2;

            // Recursive function to position nodes
            const positionNode = (node, level = 0, parentX = null, siblingIndex = 0, siblingsCount = 1) => {
                let x;

                if (level === 0) {
                    // Root level - center distribution
                    const totalWidth = levelWidths[level] || nodeWidth;
                    const startX = treeStartX;
                    if (siblingsCount === 1) {
                        x = startX;
                    } else {
                        const spacing = (totalWidth - nodeWidth) / (siblingsCount - 1);
                        x = startX + (siblingIndex * spacing);
                    }
                } else if (parentX !== null) {
                    // Child nodes - distribute under parent
                    if (siblingsCount === 1) {
                        // Single child - center under parent
                        x = parentX + (nodeWidth / 2) - (nodeWidth / 2);
                    } else {
                        // Multiple children - distribute evenly
                        const totalChildrenWidth = (siblingsCount * nodeWidth) + ((siblingsCount - 1) * minHorizontalGap);
                        const startX = parentX + (nodeWidth / 2) - (totalChildrenWidth / 2);
                        x = startX + (siblingIndex * (nodeWidth + minHorizontalGap));
                    }
                } else {
                    x = leftPadding;
                }

                // Ensure minimum left padding
                x = Math.max(leftPadding, x);

                const y = 50 + level * levelHeight;

                // Check for main employee (for employee-specific view)
                let isMainEmployee = false;
                if (hierarchyTree.tree_data && hierarchyTree.tree_data.employee_details) {
                    isMainEmployee = node.employee_id === hierarchyTree.tree_data.employee_details.employee_id;
                }

                const position = {
                    ...node,
                    x: x,
                    y: y,
                    level: level,
                    isMainEmployee: isMainEmployee
                };

                nodePositions.push(position);

                // Position subordinates
                if (node.subordinates && node.subordinates.length > 0) {
                    node.subordinates.forEach((subordinate, index) => {
                        const childPosition = positionNode(
                            subordinate,
                            level + 1,
                            x,
                            index,
                            node.subordinates.length
                        );

                        // Add connection from child to parent (arrow points from subordinate to manager)
                        connections.push({
                            fromX: childPosition.x,  // Start from child
                            fromY: childPosition.y,  // Start from child  
                            toX: x,                  // End at parent
                            toY: y                   // End at parent
                        });
                    });
                }

                return position;
            };

            // Position all root nodes
            nodes.forEach((node, index) => {
                positionNode(node, 0, null, index, nodes.length);
            });

            return { nodePositions, connections };
        };

        const { nodePositions, connections } = buildTreeLayout(treeData);

        // Calculate SVG dimensions with proper padding
        const padding = 100;
        const leftPadding = 50;
        const rightPadding = 50;
        const minWidth = 1200;
        const minHeight = 800;

        const minX = nodePositions.length > 0 ? Math.min(...nodePositions.map(n => n.x)) : leftPadding;
        const maxX = nodePositions.length > 0 ? Math.max(...nodePositions.map(n => n.x + 280)) : minWidth;
        const maxY = nodePositions.length > 0 ? Math.max(...nodePositions.map(n => n.y + 120)) : minHeight;

        // Calculate proper SVG dimensions
        const svgWidth = Math.max(minWidth, maxX + rightPadding);
        const svgHeight = Math.max(minHeight, maxY + padding);

        return (
            <div className="position-relative">
                {/* Pan Controls */}
                <div className="position-absolute top-0 end-0 m-2" style={{ zIndex: 10 }}>
                    <div className="d-flex gap-2">
                        <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={resetPan}
                            title="Reset Position"
                        >
                            <IconifyIcon icon="solar:refresh-broken" />
                        </Button>
                        <div className="bg-white border rounded px-2 py-1 small text-muted">
                            <IconifyIcon icon="solar:hand-stars-broken" className="me-1" />
                            Drag to move
                        </div>
                    </div>
                </div>

                <div
                    className="border rounded p-3 position-relative"
                    style={{
                        overflowX: 'auto',
                        overflowY: 'auto',
                        cursor: isPanning ? 'grabbing' : 'grab',
                        userSelect: 'none'
                    }}
                    onMouseDown={handlePanStart}
                    onMouseMove={handlePanMove}
                    onMouseUp={handlePanEnd}
                    onMouseLeave={handlePanEnd}
                    onTouchStart={handlePanStart}
                    onTouchMove={handlePanMove}
                    onTouchEnd={handlePanEnd}
                    onWheel={handleWheel}
                >
                    <div style={{
                        minWidth: svgWidth,
                        minHeight: svgHeight,
                        position: 'relative',
                        display: 'flex',
                        justifyContent: 'center',
                        transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
                        transition: isPanning ? 'none' : 'transform 0.2s ease'
                    }}>
                        <svg
                            width={svgWidth}
                            height={svgHeight}
                            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                            style={{
                                display: 'block',
                                pointerEvents: 'none' // Prevent SVG from interfering with pan events
                            }}
                        >
                            {/* Define arrow marker for connection lines */}
                            <defs>
                                <marker
                                    id="arrowhead"
                                    markerWidth="10"
                                    markerHeight="7"
                                    refX="9"
                                    refY="3.5"
                                    orient="auto"
                                >
                                    <polygon
                                        points="0 0, 10 3.5, 0 7"
                                        fill="#94a3b8"
                                    />
                                </marker>
                            </defs>

                            {/* Render connection lines first (so they appear behind nodes) */}
                            {connections.map((conn, index) =>
                                renderConnectionLine(conn.fromX, conn.fromY, conn.toX, conn.toY, 260, 100)
                            )}

                            {/* Render nodes */}
                            {nodePositions.map(node =>
                                renderTreeNode(node, node.x, node.y, node.level, node.isMainEmployee)
                            )}
                        </svg>
                    </div>
                </div>
            </div>
        );
    };

    // Permission Loading Check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Hierarchy Management" />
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

    // Initial Loading Screen
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Hierarchy Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading hierarchy data...</span>
                                </div>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.hierarchies ? 'primary' : 'success'}>
                                        Hierarchies {loadingStates.hierarchies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.employees ? 'primary' : 'success'}>
                                        Employees {loadingStates.employees ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.tree ? 'primary' : 'success'}>
                                        Tree View {loadingStates.tree ? '...' : '✓'}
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
        <PageAccessGuard featureName="employee-hierarchy" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee Hierarchy Management" />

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

                {/* Analytics Cards */}
                {uiPermissions.canAnalysis && analytics && Object.keys(analytics).length > 0 && (
                    <Row className="mb-4">
                        <Col md={3}>
                            <Card className="border-0 shadow-sm">
                                <CardBody className="text-center">
                                    <div className="avatar-md bg-primary bg-opacity-10 rounded-circle mx-auto mb-3">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mt-2" />
                                    </div>
                                    <h4 className="text-primary mb-1">{analytics.total_employees || 0}</h4>
                                    <p className="text-muted mb-0 fs-14">Total Employees</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 shadow-sm">
                                <CardBody className="text-center">
                                    <div className="avatar-md bg-success bg-opacity-10 rounded-circle mx-auto mb-3">
                                        <IconifyIcon icon="solar:crown-broken" className="text-success fs-24 mt-2" />
                                    </div>
                                    <h4 className="text-success mb-1">{analytics.total_managers || 0}</h4>
                                    <p className="text-muted mb-0 fs-14">Total Managers</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 shadow-sm">
                                <CardBody className="text-center">
                                    <div className="avatar-md bg-warning bg-opacity-10 rounded-circle mx-auto mb-3">
                                        <IconifyIcon icon="solar:diagram-up-broken" className="text-warning fs-24 mt-2" />
                                    </div>
                                    <h4 className="text-warning mb-1">{Object.keys(analytics.hierarchy_levels || {}).length}</h4>
                                    <p className="text-muted mb-0 fs-14">Hierarchy Levels</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 shadow-sm">
                                <CardBody className="text-center">
                                    <div className="avatar-md bg-info bg-opacity-10 rounded-circle mx-auto mb-3">
                                        <IconifyIcon icon="solar:diagram-down-broken" className="text-info fs-24 mt-2" />
                                    </div>
                                    <h4 className="text-info mb-1">{analytics.average_span_of_control?.toFixed(1) || '0.0'}</h4>
                                    <p className="text-muted mb-0 fs-14">Avg Span Control</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                <Row>
                    {/* Main Hierarchy List */}
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Employee Hierarchies</CardTitle>
                                    <div className="d-flex gap-2">
                                        <Button variant="outline-secondary" size="sm" onClick={handleTreeViewClick}>
                                            <IconifyIcon icon="solar:hierarchy-square-2-broken" className="me-1" />
                                            Tree View
                                        </Button>
                                        {uiPermissions.canUpdate && (
                                            <Button variant="outline-primary" size="sm" onClick={() => setShowBulkUpdateModal(true)}>
                                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-1" />
                                                Bulk Update
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Hierarchy
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={3}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by name, ID, or manager..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => {
                                                setSelectedCompany(e.target.value);
                                                setLocationFilter(''); // Reset location when company changes
                                                setDepartmentFilter(''); // Reset department when company changes
                                            }}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => {
                                                setLocationFilter(e.target.value);
                                                setDepartmentFilter(''); // Reset department when location changes
                                            }}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Locations</option>
                                            {locations
                                                .filter(loc => !selectedCompany || loc.company?.toString() === selectedCompany)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Departments</option>
                                            {departments
                                                .filter(dept => {
                                                    if (!selectedCompany) return false;
                                                    if (dept.company?.toString() !== selectedCompany) return false;
                                                    if (locationFilter && dept.location?.toString() !== locationFilter) return false;
                                                    return true;
                                                })
                                                .map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Col>

                                    <Col md={1}>
                                        <Form.Select
                                            value={levelFilter}
                                            onChange={(e) => setLevelFilter(e.target.value)}
                                        >
                                            <option value="">All Levels</option>
                                            {[...new Set(hierarchies.map(h => h.hierarchy_level))].sort().map(level => (
                                                <option key={level} value={level}>Level {level}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="true">Active</option>
                                            <option value="false">Inactive</option>
                                        </Form.Select>
                                    </Col>

                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !levelFilter && !statusFilter && !managerFilter && !selectedCompany && !locationFilter && !departmentFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                    {/* <Col md={3}>
                                        <Form.Select
                                            value={managerFilter}
                                            onChange={(e) => setManagerFilter(e.target.value)}
                                        >
                                            <option value="">All Managers</option>
                                            {[...new Set(hierarchies.map(h => h.manager).filter(Boolean))].map(managerId => (
                                                <option key={managerId} value={managerId}>
                                                    {getEmployeeName(managerId)}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col> */}
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || levelFilter || statusFilter || managerFilter || selectedCompany || departmentFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredHierarchies.length} of {hierarchies.length} hierarchies
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                            {departmentFilter && <span className="ms-1">• Department: {departments.find(d => d.id.toString() === departmentFilter)?.name}</span>}
                                            {levelFilter && <span className="ms-1">• Level: {levelFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter === 'true' ? 'Active' : 'Inactive'}</span>}
                                            {managerFilter && <span className="ms-1">• Manager: {getEmployeeName(managerFilter)}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentHierarchies.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:hierarchy-square-2-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Hierarchies Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredHierarchies.length === 0 && hierarchies.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating employee hierarchies"
                                            }
                                        </p>
                                        {filteredHierarchies.length === 0 && hierarchies.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <Button variant="primary" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Hierarchy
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
                                                    <th>Manager</th>
                                                    <th>Level</th>
                                                    <th>Status</th>
                                                    <th>Company</th>
                                                    <th>Department</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentHierarchies.map((hierarchy, idx) => {
                                                    const employee = getEmployeeDetails(hierarchy.employee);
                                                    const manager = getEmployeeDetails(hierarchy.manager);

                                                    return (
                                                        <tr key={hierarchy.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-16" />
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {hierarchy.employee_full_name || getEmployeeName(hierarchy.employee)}
                                                                        </span>
                                                                        <br />
                                                                        <small className="text-muted">{hierarchy.employee}</small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {hierarchy.manager ? (
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:crown-broken" className="text-success fs-16" />
                                                                        </div>
                                                                        <div>
                                                                            <span className="text-dark fw-medium fs-14">
                                                                                {hierarchy.manager_full_name || getEmployeeName(hierarchy.manager)}
                                                                            </span>
                                                                            <br />
                                                                            <small className="text-muted">{hierarchy.manager}</small>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-muted fs-13">No Manager</span>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <Badge bg="info" className="fs-12">
                                                                    Level {hierarchy.hierarchy_level}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={hierarchy.is_active ? 'success' : 'danger'} className="fs-12">
                                                                    {hierarchy.is_active ? 'Active' : 'Inactive'}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted fs-13">
                                                                    {employee?.employee_company_name || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span className="text-muted fs-13">
                                                                    {employee?.employee_department_name || 'N/A'}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="light"
                                                                        size="sm"
                                                                        title="View Hierarchy"
                                                                        onClick={() => handleViewClick(hierarchy)}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            size="sm"
                                                                            title="Edit Hierarchy"
                                                                            onClick={() => handleEditClick(hierarchy)}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canUpdate && hierarchy.is_active && (
                                                                        <Button
                                                                            variant="soft-warning"
                                                                            size="sm"
                                                                            title="Deactivate"
                                                                            onClick={() => handleDeactivateClick(hierarchy)} // Changed from handleDeactivateHierarchy(hierarchy.employee)
                                                                        >
                                                                            <IconifyIcon icon="solar:pause-broken" className="align-middle fs-16" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            size="sm"
                                                                            title="Delete Hierarchy"
                                                                            onClick={() => handleDeleteClick(hierarchy)}
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredHierarchies.length)} of {filteredHierarchies.length} hierarchies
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

                    {/* Sidebar */}
                    {/* <Col xl={4}>
                        <Card className="mb-3">
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">Quick Stats</CardTitle>
                            </CardHeader>
                            <CardBody>
                                <div className="row text-center">
                                    <div className="col-6">
                                        <h4 className="text-primary mb-1">{hierarchies.filter(h => h.is_active).length}</h4>
                                        <small className="text-muted">Active</small>
                                    </div>
                                    <div className="col-6">
                                        <h4 className="text-danger mb-1">{hierarchies.filter(h => !h.is_active).length}</h4>
                                        <small className="text-muted">Inactive</small>
                                    </div>
                                </div>
                                <hr />
                                <div className="row text-center">
                                    <div className="col-12">
                                        <h4 className="text-info mb-1">{[...new Set(hierarchies.map(h => h.hierarchy_level))].length}</h4>
                                        <small className="text-muted">Total Levels</small>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>

                        <Card>
                            <CardHeader className="d-flex justify-content-between align-items-center">
                                <CardTitle as={'h5'} className="mb-0">Hierarchy Tree Preview</CardTitle>
                                <Button variant="outline-primary" size="sm" onClick={() => setShowTreeModal(true)}>
                                    <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                    View Full
                                </Button>
                            </CardHeader>
                            <CardBody>
                                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    {hierarchyTree.length > 0 ? (
                                        <div className="tree-preview">
                                            {hierarchyTree.slice(0, 6).map((node, index) => (
                                                <div key={node.employee_id} className="d-flex align-items-center mb-2 p-2 bg-light rounded">
                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-14" />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <div className="fw-semibold fs-14">{node.employee_name}</div>
                                                        <small className="text-muted">
                                                            Level {node.hierarchy_level} • {node.direct_subordinates_count} direct reports
                                                        </small>
                                                    </div>
                                                    <Badge bg={node.is_active ? 'success' : 'secondary'} className="fs-11">
                                                        {node.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </div>
                                            ))}
                                            {hierarchyTree.length > 6 && (
                                                <div className="text-center">
                                                    <small className="text-muted">
                                                        And {hierarchyTree.length - 6} more...
                                                    </small>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <IconifyIcon icon="solar:hierarchy-square-2-broken" className="fs-48 text-muted mb-2" />
                                            <p className="text-muted mb-0">Select a company to view hierarchy tree</p>
                                            <Button variant="outline-primary" size="sm" onClick={() => setShowTreeModal(true)} className="mt-2">
                                                <IconifyIcon icon="solar:hierarchy-square-2-broken" className="me-1" />
                                                Generate Tree
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </CardBody>
                        </Card>
                    </Col> */}
                </Row>

                {/* Add Hierarchy Modal */}
                <Modal
                    show={showAddModal}
                    onHide={() => setShowAddModal(false)}
                    size="lg"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Employee Hierarchy
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <EnhancedSearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleInputChange}
                                            placeholder="Select Employee"
                                            isInvalid={!!formErrors.employee}
                                            name="employee"
                                            showDetails={true}
                                        />
                                        {formErrors.employee && (
                                            <div className="invalid-feedback d-block">
                                                {formErrors.employee}
                                            </div>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Manager (Optional)</Form.Label>
                                        <EnhancedSearchableEmployeeDropdown
                                            employees={employees.filter(emp => emp.employee_id !== formData.employee)}
                                            value={formData.manager}
                                            onChange={handleInputChange}
                                            placeholder="No Manager (Top Level)"
                                            isInvalid={!!formErrors.manager}
                                            name="manager"
                                            showDetails={true}
                                        />
                                        {formErrors.manager && (
                                            <div className="invalid-feedback d-block">
                                                {formErrors.manager}
                                            </div>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Hierarchy Level <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="hierarchy_level"
                                            value={formData.hierarchy_level}
                                            onChange={handleInputChange}
                                            min="1"
                                            max="10"
                                            isInvalid={!!formErrors.hierarchy_level}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.hierarchy_level}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Level 1 is top level, higher numbers are lower levels
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <Form.Check
                                        type="checkbox"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active Hierarchy"
                                        className="mb-3"
                                    />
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
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Hierarchy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Hierarchy Modal */}
                <Modal
                    show={showEditModal}
                    onHide={() => setShowEditModal(false)}
                    size="lg"
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Employee Hierarchy
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedHierarchy && (
                            <Form>
                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <EnhancedSearchableEmployeeDropdown
                                                employees={employees}
                                                value={formData.employee}
                                                onChange={handleInputChange}
                                                placeholder="Select Employee"
                                                isInvalid={!!formErrors.employee}
                                                name="employee"
                                                showDetails={true}
                                            />
                                            {formErrors.employee && (
                                                <div className="invalid-feedback d-block">
                                                    {formErrors.employee}
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Manager (Optional)</Form.Label>
                                            <EnhancedSearchableEmployeeDropdown
                                                employees={employees.filter(emp => emp.employee_id !== formData.employee)}
                                                value={formData.manager}
                                                onChange={handleInputChange}
                                                placeholder="No Manager (Top Level)"
                                                isInvalid={!!formErrors.manager}
                                                name="manager"
                                                showDetails={true}
                                            />
                                            {formErrors.manager && (
                                                <div className="invalid-feedback d-block">
                                                    {formErrors.manager}
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Hierarchy Level <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="hierarchy_level"
                                                value={formData.hierarchy_level}
                                                onChange={handleInputChange}
                                                min="1"
                                                max="10"
                                                isInvalid={!!formErrors.hierarchy_level}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.hierarchy_level}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active Hierarchy"
                                            className="mb-3"
                                        />
                                    </Col>
                                </Row>
                            </Form>
                        )}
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
                                    Update Hierarchy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Hierarchy Modal */}
                <Modal
                    show={showViewModal}
                    onHide={() => setShowViewModal(false)}
                    size="lg"
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Hierarchy Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedHierarchy && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-48" />
                                    </div>
                                    <h4 className="mb-1">{selectedHierarchy.employee_full_name || getEmployeeName(selectedHierarchy.employee)}</h4>
                                    <p className="text-muted mb-0">Employee ID: {selectedHierarchy.employee}</p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Manager</label>
                                            <p className="mb-0">
                                                {selectedHierarchy.manager ?
                                                    `${selectedHierarchy.manager_full_name || getEmployeeName(selectedHierarchy.manager)} (${selectedHierarchy.manager})` :
                                                    'No Manager (Top Level)'
                                                }
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Hierarchy Level</label>
                                            <p className="mb-0">
                                                <Badge bg="info" className="fs-12">
                                                    Level {selectedHierarchy.hierarchy_level}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedHierarchy.is_active ? 'success' : 'danger'} className="fs-12">
                                                    {selectedHierarchy.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="mb-0 text-muted">
                                                {getEmployeeDetails(selectedHierarchy.employee)?.employee_company_name || 'N/A'}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department</label>
                                            <p className="mb-0 text-muted">
                                                {getEmployeeDetails(selectedHierarchy.employee)?.employee_department_name || 'N/A'}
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
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedHierarchy);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Hierarchy
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                <Modal
                    show={showBulkUpdateModal}
                    onHide={() => setShowBulkUpdateModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                    fullscreen="lg-down" // Make it fullscreen on smaller screens
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                            Bulk Update Employee Hierarchies
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        <div className="mb-3">
                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                Update multiple employee hierarchies at once. You can modify manager assignments and hierarchy levels.
                            </Alert>
                        </div>

                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0">Hierarchy Updates ({bulkUpdateData.hierarchy_updates.length})</h6>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => {
                                    setBulkUpdateData({
                                        ...bulkUpdateData,
                                        hierarchy_updates: [
                                            ...bulkUpdateData.hierarchy_updates,
                                            {
                                                employee_id: '',
                                                manager_id: '',
                                                hierarchy_level: 1
                                            }
                                        ]
                                    });
                                }}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Add Row
                            </Button>
                        </div>

                        {bulkUpdateData.hierarchy_updates.length === 0 ? (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-48 text-muted mb-3" />
                                <p className="text-muted">No updates added yet. Click &quot;Add Row&quot; to start.</p>
                            </div>
                        ) : (
                            <div className="border rounded">
                                {bulkUpdateData.hierarchy_updates.map((update, index) => (
                                    <div key={index} className={`p-3 ${index < bulkUpdateData.hierarchy_updates.length - 1 ? 'border-bottom' : ''} bg-white`}>
                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                            <h6 className="mb-0 text-primary">Update #{index + 1}</h6>
                                            <Button
                                                variant="soft-danger"
                                                size="sm"
                                                onClick={() => {
                                                    const newUpdates = bulkUpdateData.hierarchy_updates.filter((_, i) => i !== index);
                                                    setBulkUpdateData({
                                                        ...bulkUpdateData,
                                                        hierarchy_updates: newUpdates
                                                    });
                                                }}
                                            >
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                            </Button>
                                        </div>
                                        <Row className="g-3">
                                            <Col md={5}>
                                                <Form.Label className="fw-semibold">Employee <span className="text-danger">*</span></Form.Label>
                                                <EnhancedSearchableEmployeeDropdown
                                                    employees={employees}
                                                    value={update.employee_id}
                                                    onChange={(e) => {
                                                        const newUpdates = [...bulkUpdateData.hierarchy_updates];
                                                        newUpdates[index].employee_id = e.target.value;
                                                        setBulkUpdateData({
                                                            ...bulkUpdateData,
                                                            hierarchy_updates: newUpdates
                                                        });
                                                    }}
                                                    placeholder="Select Employee"
                                                    name={`employee_${index}`}
                                                    showDetails={true}
                                                />
                                            </Col>
                                            <Col md={5}>
                                                <Form.Label className="fw-semibold">Manager</Form.Label>
                                                <EnhancedSearchableEmployeeDropdown
                                                    employees={employees.filter(emp =>
                                                        emp.employee_id !== update.employee_id
                                                    )}
                                                    value={update.manager_id}
                                                    onChange={(e) => {
                                                        const newUpdates = [...bulkUpdateData.hierarchy_updates];
                                                        newUpdates[index].manager_id = e.target.value;
                                                        setBulkUpdateData({
                                                            ...bulkUpdateData,
                                                            hierarchy_updates: newUpdates
                                                        });
                                                    }}
                                                    placeholder="No Manager (Top Level)"
                                                    name={`manager_${index}`}
                                                    showDetails={true}
                                                />
                                            </Col>
                                            <Col md={2}>
                                                <Form.Label className="fw-semibold">Level</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    min="1"
                                                    max="10"
                                                    value={update.hierarchy_level}
                                                    onChange={(e) => {
                                                        const newUpdates = [...bulkUpdateData.hierarchy_updates];
                                                        newUpdates[index].hierarchy_level = parseInt(e.target.value) || 1;
                                                        setBulkUpdateData({
                                                            ...bulkUpdateData,
                                                            hierarchy_updates: newUpdates
                                                        });
                                                    }}
                                                />
                                            </Col>
                                        </Row>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkUpdateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkUpdate}
                            disabled={submitLoading || bulkUpdateData.hierarchy_updates.length === 0}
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
                                    Update {bulkUpdateData.hierarchy_updates.length} Hierarchies
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Tree View Modal */}
                <Modal
                    show={showTreeModal}
                    onHide={() => setShowTreeModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                    fullscreen="lg-down"
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:hierarchy-square-2-broken" className="me-2" />
                            Organization Hierarchy Tree
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                        <div className="mb-4">
                            {/* View Mode Selection */}
                            <Row className="g-3 mb-3">
                                <Col md={12}>
                                    <Form.Label className="fw-semibold">View Mode</Form.Label>
                                    <div className="d-flex gap-3">
                                        <Form.Check
                                            type="radio"
                                            name="treeViewMode"
                                            id="allCompanies"
                                            label="All Companies View"
                                            checked={treeViewMode === 'all'}
                                            onChange={() => handleViewModeChange('all')}
                                        />
                                        <Form.Check
                                            type="radio"
                                            name="treeViewMode"
                                            id="companySpecific"
                                            label="Company Specific View"
                                            checked={treeViewMode === 'company'}
                                            onChange={() => handleViewModeChange('company')}
                                        />
                                        <Form.Check
                                            type="radio"
                                            name="treeViewMode"
                                            id="employeeSpecific"
                                            label="Employee Specific View"
                                            checked={treeViewMode === 'employee'}
                                            onChange={() => handleViewModeChange('employee')}
                                        />
                                    </div>
                                </Col>
                            </Row>

                            {/* Filter Options Based on View Mode */}
                            {treeViewMode === 'company' && (
                                <Row className="g-3 align-items-end">
                                    <Col md={4}>
                                        <Form.Label className="fw-semibold">Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => {
                                                setSelectedCompany(e.target.value);
                                                setLocationFilter(''); // Reset location when company changes
                                                setDepartmentFilter(''); // Reset department when company changes
                                            }}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="fw-semibold">Location (Optional)</Form.Label>
                                        <Form.Select
                                            value={locationFilter}
                                            onChange={(e) => {
                                                setLocationFilter(e.target.value);
                                                setDepartmentFilter(''); // Reset department when location changes
                                            }}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Locations</option>
                                            {locations
                                                .filter(loc => !selectedCompany || loc.company?.toString() === selectedCompany)
                                                .map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="fw-semibold">Department (Optional)</Form.Label>
                                        <Form.Select
                                            value={departmentFilter}
                                            onChange={(e) => setDepartmentFilter(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">All Departments</option>
                                            {departments
                                                .filter(dept => {
                                                    if (!selectedCompany) return false;
                                                    if (dept.company?.toString() !== selectedCompany) return false;
                                                    if (locationFilter && dept.location?.toString() !== locationFilter) return false;
                                                    return true;
                                                })
                                                .map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="primary"
                                            onClick={() => {
                                                if (!selectedCompany) {
                                                    showAlert('Please select a company first', 'warning');
                                                    return;
                                                }
                                                fetchFilteredHierarchyTree(selectedCompany, locationFilter, departmentFilter);
                                            }}
                                            disabled={loadingStates.tree || !selectedCompany}
                                            className="w-100"
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            {loadingStates.tree ? 'Loading...' : 'Generate'}
                                        </Button>
                                    </Col>
                                </Row>
                            )}

                            {treeViewMode === 'employee' && (
                                <Row className="g-3 align-items-end">
                                    <Col md={4}>
                                        <Form.Label className="fw-semibold">Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={selectedCompany}
                                            onChange={(e) => setSelectedCompany(e.target.value)}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={5}>
                                        <Form.Label className="fw-semibold">Employee <span className="text-danger">*</span></Form.Label>
                                        <EnhancedSearchableEmployeeDropdown
                                            employees={employees.filter(emp =>
                                                !selectedCompany || emp.employee_company?.toString() === selectedCompany
                                            )}
                                            value={selectedEmployeeForTree}
                                            onChange={(e) => setSelectedEmployeeForTree(e.target.value)}
                                            placeholder="Select Employee"
                                            name="treeEmployee"
                                            showDetails={true}
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <Button
                                            variant="primary"
                                            onClick={() => {
                                                if (!selectedCompany) {
                                                    showAlert('Please select a company first', 'warning');
                                                    return;
                                                }
                                                if (!selectedEmployeeForTree) {
                                                    showAlert('Please select an employee', 'warning');
                                                    return;
                                                }
                                                fetchFilteredHierarchyTree(selectedCompany, '', '', selectedEmployeeForTree);
                                            }}
                                            disabled={loadingStates.tree || !selectedCompany || !selectedEmployeeForTree}
                                            className="w-100"
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            {loadingStates.tree ? 'Loading...' : 'Generate Tree'}
                                        </Button>
                                    </Col>
                                </Row>
                            )}

                            {treeViewMode === 'all' && (
                                <Row className="g-3 align-items-end">
                                    <Col md={10}>
                                        <Alert variant="info" className="mb-0">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            This will show the complete organizational hierarchy across all companies. This may take longer to load.
                                        </Alert>
                                    </Col>
                                    <Col md={2}>
                                        <Button
                                            variant="primary"
                                            onClick={() => fetchHierarchyTree()}
                                            disabled={loadingStates.tree}
                                            className="w-100"
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            {loadingStates.tree ? 'Loading...' : 'Generate'}
                                        </Button>
                                    </Col>
                                </Row>
                            )}
                        </div>

                        {analytics.tree_metadata && analytics.tree_metadata.total_employees_in_tree && (
                            <div className="mb-3">
                                <Alert variant="info">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            Showing {analytics.tree_metadata.total_employees_in_tree} employees
                                            {treeViewMode === 'employee' && ' in hierarchy chain'}
                                        </span>
                                        <small className="text-muted">
                                            {analytics.tree_metadata.filters_applied.company_id && `Company: ${companies.find(c => c.id.toString() === analytics.tree_metadata.filters_applied.company_id)?.name}`}
                                            {analytics.tree_metadata.filters_applied.location_id && ` • Location: ${locations.find(l => l.id.toString() === analytics.tree_metadata.filters_applied.location_id)?.name}`}
                                            {analytics.tree_metadata.filters_applied.department_id && ` • Department: ${departments.find(d => d.id.toString() === analytics.tree_metadata.filters_applied.department_id)?.name}`}
                                            {analytics.tree_metadata.filters_applied.employee_id && ` • Employee: ${employees.find(e => e.employee_id === analytics.tree_metadata.filters_applied.employee_id)?.employee_first_name} ${employees.find(e => e.employee_id === analytics.tree_metadata.filters_applied.employee_id)?.employee_last_name}`}
                                        </small>
                                    </div>
                                </Alert>
                            </div>
                        )}

                        <HierarchyTreeVisualizer />
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowTreeModal(false)}>
                            Close
                        </Button>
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
                        {selectedHierarchy && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this hierarchy relationship? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                {selectedHierarchy.employee_full_name || getEmployeeName(selectedHierarchy.employee)}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                Reports to: {selectedHierarchy.manager ?
                                                    (selectedHierarchy.manager_full_name || getEmployeeName(selectedHierarchy.manager)) :
                                                    'No Manager'}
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
                                    Delete Hierarchy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Deactivate Confirmation Modal */}
                <Modal
                    show={showDeactivateModal}
                    onHide={() => setShowDeactivateModal(false)}
                    centered
                    backdrop="static"
                    keyboard={false}
                >
                    <Modal.Header closeButton>
                        <Modal.Title className="text-warning">
                            <IconifyIcon icon="solar:pause-circle-broken" className="me-2" />
                            Confirm Deactivate
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedHierarchy && (
                            <div>
                                <p className="mb-3">Are you sure you want to deactivate this hierarchy relationship? The employee will no longer report to their current manager.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:pause-broken" className="text-warning fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                {selectedHierarchy.employee_full_name || getEmployeeName(selectedHierarchy.employee)}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                Currently reports to: {selectedHierarchy.manager ?
                                                    (selectedHierarchy.manager_full_name || getEmployeeName(selectedHierarchy.manager)) :
                                                    'No Manager'}
                                            </p>
                                            <small className="text-muted">Level {selectedHierarchy.hierarchy_level}</small>
                                        </div>
                                    </div>
                                </div>
                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    This action can be reversed by editing the hierarchy later.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeactivateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={handleDeactivateConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deactivating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pause-broken" className="me-1" />
                                    Deactivate Hierarchy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
.tree-node {
    transition: all 0.3s ease;
    cursor: pointer;
}

.tree-node:hover {
    filter: drop-shadow(0 6px 12px rgba(0,0,0,0.15));
    transform: translateY(-2px);
}

.tree-preview .bg-light:hover {
    background-color: #e9ecef !important;
    cursor: pointer;
    transform: translateX(5px);
    transition: all 0.2s ease;
}

.avatar-sm {
    width: 32px;
    height: 32px;
}

.avatar-md {
    width: 48px;
    height: 48px;
}

.avatar-xl {
    width: 80px;
    height: 80px;
}

/* Hierarchy tree container improvements */
.hierarchy-tree-container {
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    border-radius: 12px;
    padding: 20px;
}

/* Node highlighting for main employee */
.main-employee-node {
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0% {
        box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
    }
    70% {
        box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
    }
    100% {
        box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
    }
}

/* Tree visualization improvements */
.tree-node-container {
    position: relative;
}

.tree-connection-line {
    stroke: #94a3b8;
    stroke-width: 2;
    fill: none;
}

.tree-connection-line:hover {
    stroke: #3b82f6;
    stroke-width: 3;
}

/* Scrollable tree container */
.tree-scroll-container {
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    background: #ffffff;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
}

/* Employee card styling within tree */
.tree-employee-card {
    background: white;
    border: 2px solid #e5e7eb;
    border-radius: 12px;
    transition: all 0.3s ease;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.tree-employee-card:hover {
    border-color: #3b82f6;
    box-shadow: 0 8px 25px rgba(0,0,0,0.15);
    transform: translateY(-2px);
}

.tree-employee-card.main-employee {
    border-color: #3b82f6;
    background: #f0f9ff;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Responsive tree layout */
@media (max-width: 768px) {
    .tree-node {
        transform: scale(0.8);
        transform-origin: top left;
    }
}


/* Pan and drag styles */
.tree-container {
    position: relative;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
}

.tree-container.panning {
    cursor: grabbing !important;
}

.tree-container:not(.panning):hover {
    cursor: grab;
}

/* Prevent text selection during drag */
.tree-container * {
    user-select: none;
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
}

/* Smooth transitions when not panning */
.tree-content {
    transition: transform 0.2s ease;
}

.tree-content.panning {
    transition: none;
}

/* Enhanced scrollbar styling */
.tree-container::-webkit-scrollbar {
    width: 12px;
    height: 12px;
}

.tree-container::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 6px;
}

.tree-container::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 6px;
    border: 2px solid #f1f1f1;
}

.tree-container::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
}

.tree-container::-webkit-scrollbar-corner {
    background: #f1f1f1;
}

/* Pan control buttons */
.pan-controls {
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* Touch device optimizations */
@media (pointer: coarse) {
    .tree-container {
        touch-action: none;
    }
    
    .tree-node {
        transform: scale(1.1);
    }
}

/* Responsive adjustments */
@media (max-width: 768px) {
    .pan-controls {
        position: fixed !important;
        bottom: 20px !important;
        right: 20px !important;
        top: auto !important;
        z-index: 1060 !important;
    }
}
`}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeHierarchyManagementPage;