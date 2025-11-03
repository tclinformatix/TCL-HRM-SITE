'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "signatory"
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
            `${employee.employee_full_name}`?.toLowerCase().includes(searchTerm.toLowerCase()) ||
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
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` : placeholder}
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
                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">{employee.employee_full_name}</div>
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

// ✅ Multi-Select Employee Dropdown Component
const MultiSelectEmployeeDropdown = ({
    employees,
    selectedEmployees = [],
    onChange,
    placeholder = "Select Employees",
    isInvalid = false,
    name = "signatories"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
        );
    }, [employees, searchTerm]);

    const handleToggleEmployee = (employeeId) => {
        const currentIds = selectedEmployees.map(emp => emp.employee_id || emp);
        const isSelected = currentIds.includes(employeeId);

        let newSelection;
        if (isSelected) {
            newSelection = selectedEmployees.filter(emp =>
                (emp.employee_id || emp) !== employeeId
            );
        } else {
            const employee = employees.find(emp => emp.employee_id === employeeId);
            newSelection = [...selectedEmployees, employee];
        }

        onChange({
            target: {
                name: name,
                value: newSelection
            }
        });
    };

    const handleRemoveEmployee = (employeeId, e) => {
        e.stopPropagation();
        const newSelection = selectedEmployees.filter(emp =>
            (emp.employee_id || emp) !== employeeId
        );
        onChange({
            target: {
                name: name,
                value: newSelection
            }
        });
    };

    const selectedIds = selectedEmployees.map(emp => emp.employee_id || emp);

    return (
        <div className="position-relative">
            <div
                className={`form-control ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer', minHeight: '38px', maxHeight: '120px', overflowY: 'auto' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                {selectedEmployees.length === 0 ? (
                    <span className="text-muted">{placeholder}</span>
                ) : (
                    <div className="d-flex flex-wrap gap-1">
                        {selectedEmployees.map(emp => {
                            const empId = emp.employee_id || emp;
                            const empData = employees.find(e => e.employee_id === empId);
                            return (
                                <Badge
                                    key={empId}
                                    bg="primary"
                                    className="d-flex align-items-center gap-1"
                                    style={{ fontSize: '0.85rem' }}
                                >
                                    {empData ? `${empData.employee_full_name} (${empData.employee_id})` : `ID: ${empId}`}
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        style={{ fontSize: '0.6rem' }}
                                        onClick={(e) => handleRemoveEmployee(empId, e)}
                                        aria-label="Remove"
                                    />
                                </Badge>
                            );
                        })}
                    </div>
                )}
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
                            onClick={(e) => e.stopPropagation()}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        filteredEmployees.map(employee => {
                            const isSelected = selectedIds.includes(employee.employee_id);
                            return (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className={`dropdown-item d-flex align-items-center ${isSelected ? 'active' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleEmployee(employee.employee_id);
                                    }}
                                >
                                    <div className="me-2">
                                        <div className={`avatar-xs ${isSelected ? 'bg-secondary bg-opacity-25' : 'bg-primary bg-opacity-10'} rounded-circle d-flex align-items-center justify-content-center`}>
                                            <IconifyIcon
                                                icon={isSelected ? "solar:check-circle-bold" : "solar:user-broken"}
                                                className={isSelected ? "text-secondary fs-12" : "text-primary fs-12"}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">{employee.employee_full_name}</div>
                                        <small className={isSelected ? "text-secondary-50" : "text-muted"}>
                                            ID: {employee.employee_id}
                                        </small>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};


const SignatoryLayersPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for signatory-layers permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('signatory-layers', ['view', 'create', 'update', 'delete']);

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

    // State Management
    const [companies, setCompanies] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [allSignatoryLayers, setAllSignatoryLayers] = useState([]);
    const [selectedSignatoryDepartment, setSelectedSignatoryDepartment] = useState('');

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedPolicy, setSelectedPolicy] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Add this to your existing state declarations
    const [locations, setLocations] = useState([]);

    // Add locationId to your filters if you have them
    const [selectedLocation, setSelectedLocation] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit'
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company_leave_policy: '',
        signatory_layer: '',
        signatory_department: '',
        signatories: [],
        signatory_location: ''  // ADD THIS LINE
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ✅ FIXED: API Functions - Remove filtering from API calls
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
            } else {
                throw new Error('Failed to fetch locations');
            }
        } catch (error) {
            showAlert('Failed to load locations', 'danger');
            setLocations([]);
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
            } else {
                throw new Error('Failed to fetch departments');
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
            setDepartments([]);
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

    // ✅ FIXED: Fetch all signatory layers without filtering
    const fetchAllSignatoryLayers = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllSignatoryLayers(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch signatory layers');
            }
        } catch (error) {
            // console.error('Error fetching signatory layers:', error);
            showAlert('Failed to load signatory layers', 'danger');
            setAllSignatoryLayers([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const createLayer = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Transform signatories to only include IDs
            const payload = {
                ...formData,
                signatories: formData.signatories.map(emp => emp.employee_id || emp)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Signatory layer created successfully', 'success');
                fetchAllSignatoryLayers();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to create signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateLayer = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Transform signatories to only include IDs
            const payload = {
                ...formData,
                signatories: formData.signatories.map(emp => emp.employee_id || emp)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${selectedLayer.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Signatory layer updated successfully', 'success');
                fetchAllSignatoryLayers();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to update signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ FIXED: Improved delete function
    const deleteLayer = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${selectedLayer.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Signatory layer deleted successfully', 'success');
                fetchAllSignatoryLayers();
                setShowDeleteModal(false);
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error deleting layer:', error);
            showAlert('Failed to delete signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ FIXED: Modal Handlers with company dependency
    const handleShowModal = (mode, layer = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedLayer(layer);

        if (mode === 'create') {
            setFormData({
                company_leave_policy: selectedPolicy || '',
                signatory_layer: '',
                signatory_department: '',
                signatories: [],
                signatory_location: selectedLocation || ''
            });
        } else if (layer) {
            // Find the policy to get the company
            const policy = leavePolicies.find(p => p.id === layer.company_leave_policy);
            const layerCompany = policy ? policy.company : '';

            // Use signatory_location from the layer data directly
            const layerLocation = layer.signatory_location || '';

            // Convert signatory IDs back to employee objects
            const signatoryObjects = layer.signatories.map(empId => {
                return employees.find(emp => emp.employee_id === empId) || { employee_id: empId };
            });

            // Set the state variables that control the dropdowns
            setSelectedCompany(layerCompany?.toString() || '');
            setSelectedLocation(layerLocation?.toString() || '');

            setFormData({
                company_leave_policy: layer.company_leave_policy,
                signatory_layer: layer.signatory_layer,
                signatory_department: layer.signatory_department || '',
                signatories: signatoryObjects,
                signatory_location: layerLocation?.toString() || ''
            });
        }

        setShowModal(true);
    };

    // ✅ Handle Form Change
    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // ✅ NEW: View modal handler
    const handleViewClick = (layer) => {
        setSelectedLayer(layer);
        setShowViewModal(true);
    };

    // ✅ NEW: Delete modal handler
    const handleDeleteClick = (layer) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }
        setSelectedLayer(layer);
        setShowDeleteModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedLayer(null);
        // Clear company and location selections
        setSelectedCompany('');
        setSelectedLocation('');
        setFormData({
            company_leave_policy: '',
            signatory_layer: '',
            signatory_department: '',
            signatories: [],
            signatory_location: ''  // ADD THIS LINE
        });
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createLayer();
        } else if (modalMode === 'edit') {
            updateLayer();
        }
    };



    // ✅ NEW: Clear filters function
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedLocation('');
        setSelectedPolicy('');
        setSelectedSignatoryDepartment(''); // ADD THIS LINE
        setCurrentPage(1);
    };

    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    const getDepartmentName = (deptId) => {
        const dept = departments.find(d => d.id === deptId);
        return dept ? dept.name : 'Not Assigned';
    };

    const getEmployeeName = (empId) => {
        const emp = employees.find(e => e.employee_id === empId);
        return emp ? `${emp.employee_full_name}` : 'Not Assigned';
    };

    // ✅ FIXED: Get policies for selected company only
    const companyPolicies = useMemo(() => {
        if (!selectedCompany) return [];
        return leavePolicies.filter(policy => policy.company?.toString() === selectedCompany);
    }, [leavePolicies, selectedCompany]);

    // ✅ FIXED: Get departments for selected company only
    const companyDepartments = useMemo(() => {
        if (modalMode === 'create' && !selectedCompany) return [];
        if (modalMode === 'edit' && !selectedCompany) return departments;

        let filtered = departments.filter(dept => dept.company?.toString() === selectedCompany);

        // Use formData.signatory_location for filtering departments
        if (formData.signatory_location) {
            filtered = filtered.filter(dept => dept.location?.toString() === formData.signatory_location);
        }

        return filtered;
    }, [departments, selectedCompany, formData.signatory_location, modalMode]);


    // ✅ FIXED: Get employees for selected company only
    const companyEmployees = useMemo(() => {
        if (modalMode === 'create' && !selectedCompany) return [];
        if (modalMode === 'edit' && !selectedCompany) return employees;

        let filtered = employees.filter(emp => emp.employee_company?.toString() === selectedCompany);

        // Use formData.signatory_location for filtering employees
        if (formData.signatory_location) {
            filtered = filtered.filter(emp => emp.employee_working_location?.toString() === formData.signatory_location);
        }

        // If department is selected, filter employees by department
        if (formData.signatory_department) {
            filtered = filtered.filter(emp => emp.employee_department?.toString() === formData.signatory_department);
        }

        return filtered;
    }, [employees, selectedCompany, formData.signatory_location, formData.signatory_department, modalMode]);


    const companyLocations = useMemo(() => {
        if (!selectedCompany) return [];
        return locations.filter(location => location.company?.toString() === selectedCompany);
    }, [locations, selectedCompany]);

    // ✅ FIXED: Client-side filtering using useMemo
    const filteredLayers = useMemo(() => {
        if (!Array.isArray(allSignatoryLayers)) {
            return [];
        }

        return allSignatoryLayers.filter(layer => {
            // Policy filter
            const matchesPolicy = selectedPolicy === '' ||
                layer.company_leave_policy?.toString() === selectedPolicy;

            // Company filter (via policy)
            const policy = leavePolicies.find(p => p.id === layer.company_leave_policy);
            const matchesCompany = selectedCompany === '' ||
                policy?.company?.toString() === selectedCompany;

            // Location filter - NOW USING signatory_location
            const matchesLocation = selectedLocation === '' ||
                layer.signatory_location?.toString() === selectedLocation;

            // Department filter - NEW
            const matchesDepartment = selectedSignatoryDepartment === '' ||
                layer.signatory_department?.toString() === selectedSignatoryDepartment;

            // Search filter
            const matchesSearch = searchTerm === '' ||
                layer.signatory_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                layer.signatory_department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                layer.signatory_location_name?.toLowerCase().includes(searchTerm.toLowerCase()) || // ADD THIS
                layer.signatory_layer?.toString().includes(searchTerm);

            return matchesPolicy && matchesCompany && matchesLocation && matchesDepartment && matchesSearch;
        });
    }, [allSignatoryLayers, selectedPolicy, selectedCompany, selectedLocation, selectedSignatoryDepartment, searchTerm, leavePolicies]);

    const filteredDepartmentsForFilter = useMemo(() => {
        if (!selectedLocation) return [];
        return departments.filter(dept => dept.location?.toString() === selectedLocation);
    }, [departments, selectedLocation]);


    // ✅ NEW: Pagination logic
    const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLayers = filteredLayers.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany, selectedPolicy, selectedLocation, selectedSignatoryDepartment]);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchCompanies(),
                    fetchLocations(), // Add this line
                    fetchLeavePolicies(),
                    fetchDepartments(),
                    fetchEmployees(),
                    fetchAllSignatoryLayers()
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchLocations, fetchLeavePolicies, fetchDepartments, fetchEmployees, fetchAllSignatoryLayers]);



    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Signatory Layers" />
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
                <PageTitle subName="Leave Management" title="Signatory Layers" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading signatory layers...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="signatory-layers" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Signatory Layers" />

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
                                        Signatory Layers Management
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => handleShowModal('create')}
                                            disabled={submitting}
                                        >
                                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                            Add Layer
                                        </Button>
                                    )}
                                </div>

                                {/* ✅ FIXED: Filters with Company First */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => {
                                                    setSelectedCompany(e.target.value);
                                                    // Clear dependent filters when company changes
                                                    setSelectedLocation('');
                                                    setSelectedPolicy('');
                                                    setSelectedSignatoryDepartment('');
                                                }}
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Signatory Location</Form.Label>
                                            <Form.Select
                                                value={selectedLocation}
                                                onChange={(e) => {
                                                    setSelectedLocation(e.target.value);
                                                    // Clear dependent filters when location changes
                                                    setSelectedPolicy('');
                                                    setSelectedSignatoryDepartment('');
                                                }}
                                                disabled={!selectedCompany}
                                            >
                                                <option value="">
                                                    {selectedCompany ? 'All Locations' : 'Select Company First'}
                                                </option>
                                                {companyLocations.map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Signatory Department</Form.Label>
                                            <Form.Select
                                                value={selectedSignatoryDepartment}
                                                onChange={(e) => setSelectedSignatoryDepartment(e.target.value)}
                                                disabled={!selectedLocation}
                                            >
                                                <option value="">
                                                    {selectedLocation ? 'All Departments' : 'Select Location First'}
                                                </option>
                                                {filteredDepartmentsForFilter.map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Leave Policy</Form.Label>
                                            <Form.Select
                                                value={selectedPolicy}
                                                onChange={(e) => setSelectedPolicy(e.target.value)}
                                                disabled={!selectedCompany}
                                            >
                                                <option value="">
                                                    {selectedCompany ? 'All Policies' : 'Select Company First'}
                                                </option>
                                                {companyPolicies.map(policy => (
                                                    <option key={policy.id} value={policy.id}>
                                                        {policy.leave_type}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by signatory, department, or location..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedPolicy && !selectedLocation && !selectedSignatoryDepartment}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || selectedPolicy || selectedCompany || selectedLocation || selectedSignatoryDepartment) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLayers.length} of {allSignatoryLayers.length} layers
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                            {selectedLocation && <span className="ms-1">• Signatory Location: {locations.find(l => l.id.toString() === selectedLocation)?.name}</span>}
                                            {selectedSignatoryDepartment && <span className="ms-1">• Department: {departments.find(d => d.id.toString() === selectedSignatoryDepartment)?.name}</span>}
                                            {selectedPolicy && <span className="ms-1">• Policy: {getPolicyName(parseInt(selectedPolicy))}</span>}
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                        </small>
                                    </div>
                                )}

                                {selectedPolicy && (
                                    <div className="mt-3">
                                        <div className="bg-light rounded p-3">
                                            <h6 className="mb-2">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Approval Workflow for: {getPolicyName(parseInt(selectedPolicy))}
                                            </h6>
                                            <small className="text-muted">
                                                Configure the approval layers for leave requests. Lower layer numbers are approved first.
                                            </small>
                                        </div>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLayers.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Signatory Layers Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLayers.length === 0 && allSignatoryLayers.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No signatory layers have been configured yet.'
                                            }
                                        </p>
                                        {filteredLayers.length === 0 && allSignatoryLayers.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={() => handleShowModal('create')}>
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Add Layer
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Layer #</th>
                                                    <th>Policy</th>
                                                    <th>Signatory Employee</th>
                                                    <th>Location</th>
                                                    <th>Department</th>
                                                    <th>Role</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLayers
                                                    .sort((a, b) => a.signatory_layer - b.signatory_layer)
                                                    .map((layer, idx) => (
                                                        <tr key={layer.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <Badge bg="primary" className="fs-14">
                                                                    Layer {layer.signatory_layer}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info">
                                                                    {getPolicyName(layer.company_leave_policy)}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        {layer.signatories_names && layer.signatories_names.length > 0 ? (
                                                                            <>
                                                                                <div className="fw-medium">
                                                                                    {layer.signatories_names.join(', ')}
                                                                                </div>
                                                                                <small className="text-muted">
                                                                                    {layer.signatories.length} Signator{layer.signatories.length !== 1 ? 'ies' : 'y'}
                                                                                </small>
                                                                            </>
                                                                        ) : (
                                                                            <div className="text-muted">Not Assigned</div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-success">
                                                                    {layer.signatory_location_name || 'Not Assigned'}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-primary">
                                                                    {layer.signatory_department_name || 'Not Assigned'}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info">
                                                                    {layer.signatory ? 'Individual' : 'Department'}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleViewClick(layer)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            onClick={() => handleShowModal('edit', layer)}
                                                                            disabled={submitting}
                                                                            title="Edit Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="soft-danger"
                                                                            onClick={() => handleDeleteClick(layer)}
                                                                            disabled={submitting}
                                                                            title="Delete Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                        </Button>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLayers.length)} of {filteredLayers.length} layers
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

                {/* Create/Edit Layer Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Signatory Layer' : 'Edit Signatory Layer'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            {/* ✅ Company Selection First */}
                            {(modalMode === 'create' || modalMode === 'edit') && (
                                <>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                                <Form.Select
                                                    value={selectedCompany}
                                                    onChange={(e) => {
                                                        setSelectedCompany(e.target.value);
                                                        // Clear dependent fields when company changes
                                                        setSelectedLocation('');
                                                        setFormData({
                                                            ...formData,
                                                            company_leave_policy: modalMode === 'edit' ? formData.company_leave_policy : '',
                                                            signatory_department: '',
                                                            signatories: [],
                                                            signatory_location: ''  // ADD THIS LINE
                                                        });
                                                    }}
                                                    disabled={submitting}
                                                    required
                                                >
                                                    <option value="">Select Company</option>
                                                    {companies.map(company => (
                                                        <option key={company.id} value={company.id}>
                                                            {company.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {modalMode === 'edit' && (
                                                    <Form.Text className="text-muted">
                                                        Changing company will reset location, department, and employee selections
                                                    </Form.Text>
                                                )}
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Signatory Location <span className="text-danger">*</span></Form.Label>  {/* CHANGED FROM "Location" */}
                                                <Form.Select
                                                    value={formData.signatory_location}
                                                    onChange={(e) => {
                                                        const newLocation = e.target.value;
                                                        setSelectedLocation(newLocation);  // Keep for filtering
                                                        setFormData({  // UPDATE formData
                                                            ...formData,
                                                            signatory_location: newLocation,  // ADD THIS
                                                            signatory_department: '',
                                                            signatories: [],
                                                        });
                                                    }}
                                                    disabled={submitting || !selectedCompany}
                                                    required
                                                >
                                                    <option value="">
                                                        {selectedCompany ? 'Select Signatory Location' : 'Select Company First'}  {/* UPDATED TEXT */}
                                                    </option>
                                                    {companyLocations.map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                {modalMode === 'edit' && (
                                                    <Form.Text className="text-muted">
                                                        Changing signatory location will reset department and employee selections
                                                    </Form.Text>
                                                )}
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <Form.Text className="text-muted mb-3 d-block">
                                        {modalMode === 'create'
                                            ? 'Please select both company and signatory location to see available policies, departments, and employees.'
                                            : 'You can modify company and signatory location to change available departments and employees.'
                                        }
                                    </Form.Text>
                                </>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.company_leave_policy}
                                            onChange={(e) => setFormData({ ...formData, company_leave_policy: e.target.value })}
                                            disabled={submitting || (modalMode === 'create' && !selectedCompany)}
                                            required
                                        >
                                            <option value="">
                                                {modalMode === 'create' && !selectedCompany
                                                    ? 'Select Company First'
                                                    : 'Select Policy'}
                                            </option>
                                            {(modalMode === 'create' ? companyPolicies : leavePolicies
                                                .filter(policy => modalMode === 'edit' || policy.company?.toString() === selectedCompany)
                                            ).map(policy => (
                                                <option key={policy.id} value={policy.id}>
                                                    {policy.leave_type}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Layer Number <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.signatory_layer}
                                            onChange={(e) => setFormData({ ...formData, signatory_layer: e.target.value })}
                                            disabled={submitting}
                                            min="1"
                                            placeholder="e.g.,2, 3..."
                                            required
                                        />
                                        <Form.Text className="text-muted">
                                            Lower numbers are approved first
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Signatory Department</Form.Label>
                                        <Form.Select
                                            value={formData.signatory_department}
                                            onChange={(e) => {
                                                setFormData({
                                                    ...formData,
                                                    signatory_department: e.target.value,
                                                    signatories: [] // Clear employee when department changes
                                                });
                                            }}
                                            disabled={submitting || (!selectedCompany || !selectedLocation || !formData.signatory_location)}
                                        >
                                            <option value="">
                                                {(!selectedCompany || !selectedLocation || !formData.signatory_location)
                                                    ? 'Select Company & Signatory Location First'
                                                    : 'Select Department'}
                                            </option>
                                            {(modalMode === 'create' ? companyDepartments : departments
                                                .filter(dept => {
                                                    if (!selectedCompany) return false;
                                                    let matches = dept.company?.toString() === selectedCompany;
                                                    if (selectedLocation) {
                                                        matches = matches && dept.location?.toString() === selectedLocation;
                                                    }
                                                    return matches;
                                                })
                                            ).map(dept => (
                                                <option key={dept.id} value={dept.id}>
                                                    {dept.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {modalMode === 'edit' && (
                                            <Form.Text className="text-muted">
                                                Changing department will reset employee selection
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Specific Signatories</Form.Label>
                                        {/* <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.signatory}
                                            onChange={(e) => setFormData({ ...formData, signatory: e.target.value })}
                                            placeholder="Select Employee"
                                        /> */}
                                        <MultiSelectEmployeeDropdown
                                            employees={employees}
                                            selectedEmployees={formData.signatories}
                                            onChange={handleFormChange}
                                            placeholder="Select signatory employees"
                                            name="signatories"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <div className="bg-light p-3 rounded">
                                <h6 className="mb-2">Configuration Guide:</h6>
                                <ul className="small text-muted mb-0">
                                    <li>You can assign either a specific employee or a department as signatory</li>
                                    <li>If both are selected, the specific employee takes precedence</li>
                                    <li>Lower layer numbers are processed first in the approval workflow</li>
                                    <li>Each layer must have a unique number within the same policy</li>
                                </ul>
                            </div>

                            {modalMode === 'create' && (!selectedCompany || !selectedLocation || !formData.signatory_location) && (
                                <Alert variant="info" className="mt-3">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Please select both company and signatory location to see available policies, departments, and employees for that combination.
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={
                                submitting ||
                                !formData.company_leave_policy ||
                                !formData.signatory_layer ||
                                !formData.signatory_location ||  // ADD THIS LINE
                                (modalMode === 'create' && (!selectedCompany || !selectedLocation))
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
                                    {modalMode === 'create' ? 'Create Layer' : 'Update Layer'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* ✅ NEW: View Layer Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Layer Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Policy</label>
                                            <p className="mb-0">
                                                <Badge bg="info">{getPolicyName(selectedLayer.company_leave_policy)}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Layer Number</label>
                                            <p className="mb-0">
                                                <Badge bg="primary">{selectedLayer.signatory_layer}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Signatory Employees</label>
                                            {selectedLayer.signatories_names && selectedLayer.signatories_names.length > 0 ? (
                                                <div>
                                                    {selectedLayer.signatories_names.map((name, idx) => (
                                                        <p key={idx} className="text-muted mb-1">
                                                            • {name}
                                                            <br />
                                                            <small>ID: {selectedLayer.signatories[idx]}</small>
                                                        </p>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-muted mb-0">Not Assigned</p>
                                            )}
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department</label>
                                            <p className="text-muted mb-0">
                                                {selectedLayer.signatory_department_name || 'Not Assigned'}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row> {/* ADD THIS ROW */}
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Signatory Location</label>
                                            <p className="text-muted mb-0">
                                                {selectedLayer.signatory_location_name || 'Not Assigned'}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Role</label>
                                            <p className="mb-0">
                                                <Badge bg="info">
                                                    {selectedLayer.signatories && selectedLayer.signatories.length > 0
                                                        ? 'Individual Signatory'
                                                        : 'Department Signatory'}
                                                </Badge>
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
                                    handleShowModal('edit', selectedLayer);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Layer
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* ✅ NEW: Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this signatory layer? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:users-group-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                Layer {selectedLayer.signatory_layer} - {getPolicyName(selectedLayer.company_leave_policy)}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                Signatories: {selectedLayer.signatories_names && selectedLayer.signatories_names.length > 0
                                                    ? selectedLayer.signatories_names.join(', ')
                                                    : selectedLayer.signatory_department_name || 'Not Assigned'}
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
                            onClick={deleteLayer}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-broken" className="me-1" />
                                    Delete Layer
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard >
    );
};

export default SignatoryLayersPage;