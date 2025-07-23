'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableDropdown from '@/components/SearchableDropdown';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const TerminationSignatoryPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('termination-signatory', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // States
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedLayer, setSelectedLayer] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        signatory_layer: 1,
        signatory: '',
        signatory_department: '',
        approval_status: 'pending',
        is_dept_head: false,
        is_hr: false,
        is_management: false
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Search states for dropdowns
    const [createEmployeeSearch, setCreateEmployeeSearch] = useState('');
    const [createDepartmentSearch, setCreateDepartmentSearch] = useState('');
    const [editEmployeeSearch, setEditEmployeeSearch] = useState('');
    const [editDepartmentSearch, setEditDepartmentSearch] = useState('');
    const [filterDepartmentSearch, setFilterDepartmentSearch] = useState('');

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [layerFilter, setLayerFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const APPROVAL_STATUS_CHOICES = [
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' }
    ];

    const SIGNATORY_LAYER_CHOICES = [
        { value: 1, label: 'Layer 1' },
        { value: 2, label: 'Layer 2' },
        { value: 3, label: 'Layer 3' },
        { value: 4, label: 'Layer 4' },
        { value: 5, label: 'Layer 5' }
    ];

    const ROLE_FILTER_CHOICES = [
        { value: 'dept_head', label: 'Department Head' },
        { value: 'hr', label: 'HR' },
        { value: 'management', label: 'Management' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusConfig = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger'
        };
        return statusConfig[status] || 'secondary';
    };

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

    // API Functions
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
                const employees = Array.isArray(data) ? data : (data.results || data.data || []);
                setEmployees(employees);
                return employees;
            }
            throw new Error('Failed to fetch employees');
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
            return [];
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
                const departments = Array.isArray(data) ? data : (data.results || data.data || []);
                setDepartments(departments);
                return departments;
            }
            throw new Error('Failed to fetch departments');
        } catch (error) {
            // console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
            return [];
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchSignatoryLayers = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-signatory/all-termination-signatory/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const layers = Array.isArray(data) ? data : (data.results || data.data || []);
                setSignatoryLayers(layers);
            } else {
                throw new Error('Failed to fetch signatory layers');
            }
        } catch (error) {
            // console.error('Error fetching signatory layers:', error);
            showAlert('Failed to fetch signatory layers', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchEmployees(), fetchDepartments(), fetchSignatoryLayers()]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchDepartments, fetchSignatoryLayers, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [fetchInitialData, permissionsLoading, uiPermissions.canView]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            signatory_layer: 1,
            signatory: '',
            signatory_department: '',
            approval_status: 'pending',
            is_dept_head: false,
            is_hr: false,
            is_management: false
        });
        setFormErrors({});
        setSelectedLayer(null);

        // Reset search states
        setCreateEmployeeSearch('');
        setCreateDepartmentSearch('');
        setEditEmployeeSearch('');
        setEditDepartmentSearch('');
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.signatory) errors.signatory = 'Signatory is required';
        if (!formData.signatory_department) errors.signatory_department = 'Department is required';
        if (!formData.signatory_layer) errors.signatory_layer = 'Signatory layer is required';

        // At least one role must be selected
        if (!formData.is_dept_head && !formData.is_hr && !formData.is_management) {
            errors.roles = 'At least one role must be selected';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        let processedValue = value;

        if (type === 'checkbox') {
            processedValue = checked;
        } else if (type === 'number') {
            processedValue = parseInt(value) || '';
        }

        setFormData({
            ...formData,
            [name]: processedValue
        });

        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }

        // Clear roles error when any role is selected
        if ((name === 'is_dept_head' || name === 'is_hr' || name === 'is_management') && checked) {
            setFormErrors(prev => ({ ...prev, roles: '' }));
        }
    };

    // CRUD Operations
    const handleCreate = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-signatory/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setShowCreateModal(false);
                resetForm();
                await fetchSignatoryLayers();
                showAlert('Termination signatory layer created successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to create signatory layer', 'danger');
            }
        } catch (error) {
            showAlert('Failed to create signatory layer', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-signatory/${selectedLayer.id}/update/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setShowEditModal(false);
                resetForm();
                await fetchSignatoryLayers();
                showAlert('Termination signatory layer updated successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to update signatory layer', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update signatory layer', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedLayer) return;

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/termination-signatory/${selectedLayer.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                setShowDeleteModal(false);
                await fetchSignatoryLayers();
                showAlert('Termination signatory layer deleted successfully!', 'success');
            } else {
                const errorData = await response.json();
                showAlert(errorData.message || 'Failed to delete signatory layer', 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete signatory layer', 'danger');
        } finally {
            setDeleteLoading(false);
            setSelectedLayer(null);
        }
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (layer) => {
        setSelectedLayer(layer);
        const selectedEmployee = employees.find(emp => (emp.employee_id || emp.id) === (layer.signatory?.employee_id || layer.signatory));
        const selectedDepartment = departments.find(dept => dept.id === (layer.signatory_department?.id || layer.signatory_department));

        setFormData({
            signatory_layer: layer.signatory_layer || 1,
            signatory: layer.signatory?.employee_id || layer.signatory || '',
            signatory_department: layer.signatory_department?.id || layer.signatory_department || '',
            approval_status: layer.approval_status || 'pending',
            is_dept_head: layer.is_dept_head || false,
            is_hr: layer.is_hr || false,
            is_management: layer.is_management || false
        });

        // Set search values for edit
        if (selectedEmployee) {
            setEditEmployeeSearch(`${selectedEmployee.employee_first_name} ${selectedEmployee.employee_last_name} (${selectedEmployee.employee_id || selectedEmployee.id})`);
        }
        if (selectedDepartment) {
            setEditDepartmentSearch(`${selectedDepartment.department_name || selectedDepartment.name} (${selectedDepartment.company?.company_name || selectedDepartment.company_name || 'N/A'})`);
        }

        setShowEditModal(true);
    };

    const handleViewClick = (layer) => {
        setSelectedLayer(layer);
        setShowViewModal(true);
    };

    const handleDeleteClick = (layer) => {
        setSelectedLayer(layer);
        setShowDeleteModal(true);
    };

    // Filtering
    const filteredLayers = useMemo(() => {
        return signatoryLayers.filter(layer => {
            const matchesSearch = searchTerm === '' ||
                (layer.signatory?.employee_first_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (layer.signatory?.employee_last_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (layer.signatory?.employee_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (layer.signatory_department?.department_name || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesLayer = layerFilter === '' || layer.signatory_layer.toString() === layerFilter;
            const matchesStatus = statusFilter === '' || layer.approval_status === statusFilter;
            const matchesDepartment = departmentFilter === '' ||
                (layer.signatory_department?.id || layer.signatory_department) === departmentFilter;

            const matchesRole = roleFilter === '' ||
                (roleFilter === 'dept_head' && layer.is_dept_head) ||
                (roleFilter === 'hr' && layer.is_hr) ||
                (roleFilter === 'management' && layer.is_management);

            return matchesSearch && matchesLayer && matchesStatus && matchesDepartment && matchesRole;
        });
    }, [signatoryLayers, searchTerm, layerFilter, statusFilter, departmentFilter, roleFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLayers = filteredLayers.slice(startIndex, endIndex);

    // Helper functions
    const getEmployeeName = (employee) => {
        if (typeof employee === 'object' && employee !== null) {
            return `${employee.employee_first_name || ''} ${employee.employee_last_name || ''}`.trim();
        }
        const emp = employees.find(e => e.employee_id === employee || e.id === employee);
        return emp ? `${emp.employee_first_name || ''} ${emp.employee_last_name || ''}`.trim() : employee;
    };

    const getDepartmentName = (department) => {
        if (typeof department === 'object' && department !== null) {
            const deptName = department.department_name || department.name || '';
            const companyName = department.company?.company_name || department.company_name || '';
            return companyName ? `${deptName} (${companyName})` : deptName;
        }
        const dept = departments.find(d => d.id === department);
        if (dept) {
            const deptName = dept.department_name || dept.name || '';
            const companyName = dept.company?.company_name || dept.company_name || '';
            return companyName ? `${deptName} (${companyName})` : deptName;
        }
        return department;
    };

    const getRoles = (layer) => {
        const roles = [];
        if (layer.is_dept_head) roles.push('Dept Head');
        if (layer.is_hr) roles.push('HR');
        if (layer.is_management) roles.push('Management');
        return roles.join(', ') || 'No roles';
    };

    // Clear all filters
    const clearAllFilters = () => {
        setSearchTerm('');
        setLayerFilter('');
        setStatusFilter('');
        setDepartmentFilter('');
        setRoleFilter('');
        setFilterDepartmentSearch('');
    };

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Termination Signatory Layers" />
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

    if (loading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Termination Signatory Layers" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading signatory layers...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="termination-signatory" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Termination Signatory Layers" />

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
                                    <CardTitle as={'h4'} className="mb-0">Termination Signatory Layers</CardTitle>
                                    {uiPermissions.canCreate && (
                                        <div className="d-flex gap-2 align-items-center">
                                            <Button variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Signatory Layer
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {/* Filters */}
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
                                        <Form.Select value={layerFilter} onChange={(e) => setLayerFilter(e.target.value)}>
                                            <option value="">All Layers</option>
                                            {SIGNATORY_LAYER_CHOICES.map(layer => (
                                                <option key={layer.value} value={layer.value}>{layer.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                            <option value="">All Status</option>
                                            {APPROVAL_STATUS_CHOICES.map(status => (
                                                <option key={status.value} value={status.value}>{status.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <SearchableDropdown
                                            data={departments}
                                            value={departmentFilter}
                                            onChange={(value) => setDepartmentFilter(value)}
                                            searchValue={filterDepartmentSearch}
                                            onSearchChange={setFilterDepartmentSearch}
                                            searchFields={['department_name', 'name', 'company.company_name', 'company_name']}
                                            placeholder="Filter by department..."
                                            showClearOption
                                            clearOptionText="All Departments"
                                            getItemValue={(item) => item.id}
                                            getItemDisplay={(item) => `${item.department_name || item.name} (${item.company?.company_name || item.company_name || 'N/A'})`}
                                            size=""
                                            className="mb-0"
                                            renderItem={(item, index, onSelect) => (
                                                <div
                                                    key={item.id}
                                                    className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                    style={{ cursor: 'pointer' }}
                                                    onClick={() => onSelect(item)}
                                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                                >
                                                    <div>
                                                        <div className="fw-medium fs-13">
                                                            {item.department_name || item.name}
                                                        </div>
                                                        <small className="text-muted">
                                                            Company: {item.company?.company_name || item.company_name || 'N/A'}
                                                        </small>
                                                    </div>
                                                </div>
                                            )}
                                        />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                                            <option value="">All Roles</option>
                                            {ROLE_FILTER_CHOICES.map(role => (
                                                <option key={role.value} value={role.value}>{role.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearAllFilters}
                                        >
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLayers.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Signatory Layers Found</h5>
                                        {uiPermissions.canCreate && (
                                            <>
                                                <p className="text-muted mb-3">Get started by creating a signatory layer</p>
                                                <Button variant="primary" onClick={handleCreateClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Signatory Layer
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Layer</th>
                                                    <th>Signatory</th>
                                                    <th>Department</th>
                                                    <th>Roles</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLayers.map((layer, idx) => (
                                                    <tr key={layer.id || idx}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-12">
                                                                Layer {layer.signatory_layer}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-success fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {getEmployeeName(layer.signatory)}
                                                                    </span>
                                                                    <div className="small text-muted">
                                                                        ID: {layer.signatory?.employee_id || layer.signatory}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getDepartmentName(layer.signatory_department)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted fs-13">
                                                                {getRoles(layer)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(layer.approval_status)} className="fs-12">
                                                                {layer.approval_status}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View"
                                                                    onClick={() => handleViewClick(layer)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit"
                                                                        onClick={() => handleEditClick(layer)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete"
                                                                        onClick={() => handleDeleteClick(layer)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLayers.length)} of {filteredLayers.length} layers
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
                                                    let pageNum = i + 1;
                                                    if (totalPages > 5) {
                                                        if (currentPage <= 3) pageNum = i + 1;
                                                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                        else pageNum = currentPage - 2 + i;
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
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Termination Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Signatory Layer <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="signatory_layer"
                                            value={formData.signatory_layer}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.signatory_layer}
                                        >
                                            {SIGNATORY_LAYER_CHOICES.map(layer => (
                                                <option key={layer.value} value={layer.value}>{layer.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.signatory_layer}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Approval Status</Form.Label>
                                        <Form.Select
                                            name="approval_status"
                                            value={formData.approval_status}
                                            onChange={handleInputChange}
                                        >
                                            {APPROVAL_STATUS_CHOICES.map(status => (
                                                <option key={status.value} value={status.value}>{status.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Signatory"
                                        required
                                        data={employees}
                                        value={formData.signatory}
                                        onChange={(value, item) => {
                                            setFormData(prev => ({ ...prev, signatory: value }));
                                            if (formErrors.signatory) {
                                                setFormErrors(prev => ({ ...prev, signatory: '' }));
                                            }
                                        }}
                                        searchValue={createEmployeeSearch}
                                        onSearchChange={setCreateEmployeeSearch}
                                        searchFields={['employee_first_name', 'employee_last_name', 'employee_id']}
                                        placeholder="Search employee by name or ID..."
                                        isInvalid={!!formErrors.signatory}
                                        errorMessage={formErrors.signatory}
                                        showSelectedConfirmation
                                        getItemValue={(item) => item.employee_id || item.id}
                                        getItemDisplay={(item) => `${item.employee_first_name} ${item.employee_last_name} (${item.employee_id || item.id})`}
                                        getSelectedDisplay={(item) => `${item.employee_first_name} ${item.employee_last_name}`}
                                        emptyMessage="No employees found"
                                        emptyIcon="solar:user-cross-broken"
                                        className="mb-3"
                                        renderItem={(item, index, onSelect) => (
                                            <div
                                                key={item.employee_id || item.id}
                                                className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => onSelect(item)}
                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-16" />
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">
                                                            {item.employee_first_name} {item.employee_last_name}
                                                        </div>
                                                        <small className="text-muted">ID: {item.employee_id || item.id}</small>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    />
                                </Col>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Department"
                                        required
                                        data={departments}
                                        value={formData.signatory_department}
                                        onChange={(value, item) => {
                                            setFormData(prev => ({ ...prev, signatory_department: value }));
                                            if (formErrors.signatory_department) {
                                                setFormErrors(prev => ({ ...prev, signatory_department: '' }));
                                            }
                                        }}
                                        searchValue={createDepartmentSearch}
                                        onSearchChange={setCreateDepartmentSearch}
                                        searchFields={['department_name', 'name', 'company.company_name', 'company_name']}
                                        placeholder="Search department by name or company..."
                                        isInvalid={!!formErrors.signatory_department}
                                        errorMessage={formErrors.signatory_department}
                                        showSelectedConfirmation
                                        getItemValue={(item) => item.id}
                                        getItemDisplay={(item) => `${item.department_name || item.name} (${item.company?.company_name || item.company_name || 'N/A'})`}
                                        emptyMessage="No departments found"
                                        emptyIcon="solar:buildings-broken"
                                        className="mb-3"
                                        renderItem={(item, index, onSelect) => (
                                            <div
                                                key={item.id}
                                                className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => onSelect(item)}
                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:buildings-broken" className="text-info fs-16" />
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">
                                                            {item.department_name || item.name}
                                                        </div>
                                                        <small className="text-muted">
                                                            Company: {item.company?.company_name || item.company_name || 'N/A'}
                                                        </small>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    />
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Roles <span className="text-danger">*</span></Form.Label>
                                <div className="d-flex gap-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_dept_head"
                                        checked={formData.is_dept_head}
                                        onChange={handleInputChange}
                                        label="Department Head"
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        name="is_hr"
                                        checked={formData.is_hr}
                                        onChange={handleInputChange}
                                        label="HR"
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        name="is_management"
                                        checked={formData.is_management}
                                        onChange={handleInputChange}
                                        label="Management"
                                    />
                                </div>
                                {formErrors.roles && <div className="text-danger small">{formErrors.roles}</div>}
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleCreate} disabled={submitLoading}>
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
                                    Create Layer
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Termination Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Signatory Layer <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="signatory_layer"
                                            value={formData.signatory_layer}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.signatory_layer}
                                        >
                                            {SIGNATORY_LAYER_CHOICES.map(layer => (
                                                <option key={layer.value} value={layer.value}>{layer.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.signatory_layer}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Approval Status</Form.Label>
                                        <Form.Select
                                            name="approval_status"
                                            value={formData.approval_status}
                                            onChange={handleInputChange}
                                        >
                                            {APPROVAL_STATUS_CHOICES.map(status => (
                                                <option key={status.value} value={status.value}>{status.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Signatory"
                                        required
                                        data={employees}
                                        value={formData.signatory}
                                        onChange={(value, item) => {
                                            setFormData(prev => ({ ...prev, signatory: value }));
                                            if (formErrors.signatory) {
                                                setFormErrors(prev => ({ ...prev, signatory: '' }));
                                            }
                                        }}
                                        searchValue={editEmployeeSearch}
                                        onSearchChange={setEditEmployeeSearch}
                                        searchFields={['employee_first_name', 'employee_last_name', 'employee_id']}
                                        placeholder="Search employee by name or ID..."
                                        isInvalid={!!formErrors.signatory}
                                        errorMessage={formErrors.signatory}
                                        showSelectedConfirmation
                                        getItemValue={(item) => item.employee_id || item.id}
                                        getItemDisplay={(item) => `${item.employee_first_name} ${item.employee_last_name} (${item.employee_id || item.id})`}
                                        getSelectedDisplay={(item) => `${item.employee_first_name} ${item.employee_last_name}`}
                                        emptyMessage="No employees found"
                                        emptyIcon="solar:user-cross-broken"
                                        className="mb-3"
                                        renderItem={(item, index, onSelect) => (
                                            <div
                                                key={item.employee_id || item.id}
                                                className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => onSelect(item)}
                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-16" />
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">
                                                            {item.employee_first_name} {item.employee_last_name}
                                                        </div>
                                                        <small className="text-muted">ID: {item.employee_id || item.id}</small>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    />
                                </Col>
                                <Col md={6}>
                                    <SearchableDropdown
                                        label="Department"
                                        required
                                        data={departments}
                                        value={formData.signatory_department}
                                        onChange={(value, item) => {
                                            setFormData(prev => ({ ...prev, signatory_department: value }));
                                            if (formErrors.signatory_department) {
                                                setFormErrors(prev => ({ ...prev, signatory_department: '' }));
                                            }
                                        }}
                                        searchValue={editDepartmentSearch}
                                        onSearchChange={setEditDepartmentSearch}
                                        searchFields={['department_name', 'name', 'company.company_name', 'company_name']}
                                        placeholder="Search department by name or company..."
                                        isInvalid={!!formErrors.signatory_department}
                                        errorMessage={formErrors.signatory_department}
                                        showSelectedConfirmation
                                        getItemValue={(item) => item.id}
                                        getItemDisplay={(item) => `${item.department_name || item.name} (${item.company?.company_name || item.company_name || 'N/A'})`}
                                        emptyMessage="No departments found"
                                        emptyIcon="solar:buildings-broken"
                                        className="mb-3"
                                        renderItem={(item, index, onSelect) => (
                                            <div
                                                key={item.id}
                                                className="p-2 border-bottom cursor-pointer hover-bg-light"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => onSelect(item)}
                                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                            >
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2">
                                                        <IconifyIcon icon="solar:buildings-broken" className="text-info fs-16" />
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">
                                                            {item.department_name || item.name}
                                                        </div>
                                                        <small className="text-muted">
                                                            Company: {item.company?.company_name || item.company_name || 'N/A'}
                                                        </small>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    />
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Roles <span className="text-danger">*</span></Form.Label>
                                <div className="d-flex gap-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_dept_head"
                                        checked={formData.is_dept_head}
                                        onChange={handleInputChange}
                                        label="Department Head"
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        name="is_hr"
                                        checked={formData.is_hr}
                                        onChange={handleInputChange}
                                        label="HR"
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        name="is_management"
                                        checked={formData.is_management}
                                        onChange={handleInputChange}
                                        label="Management"
                                    />
                                </div>
                                {formErrors.roles && <div className="text-danger small">{formErrors.roles}</div>}
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
                        <Button variant="primary" onClick={handleEdit} disabled={submitLoading}>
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
                                    Update Layer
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
                        {selectedLayer && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-success fs-48" />
                                    </div>
                                    <h4 className="mb-1">Layer {selectedLayer.signatory_layer}</h4>
                                    <p className="text-muted mb-0">Termination Signatory Layer</p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Signatory</label>
                                            <p className="text-muted mb-0">{getEmployeeName(selectedLayer.signatory)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department</label>
                                            <p className="text-muted mb-0">{getDepartmentName(selectedLayer.signatory_department)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Approval Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedLayer.approval_status)}>
                                                    {selectedLayer.approval_status}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Roles</label>
                                            <p className="text-muted mb-0">{getRoles(selectedLayer)}</p>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedLayer);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="md" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2 text-danger" />
                            Delete Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div className="text-center">
                                <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="text-danger fs-48" />
                                </div>
                                <h5 className="mb-3">Are you sure you want to delete this signatory layer?</h5>
                                <div className="bg-light rounded p-3 mb-3">
                                    <div className="row">
                                        <div className="col-12 mb-2">
                                            <strong>Layer:</strong> Layer {selectedLayer.signatory_layer}
                                        </div>
                                        <div className="col-12 mb-2">
                                            <strong>Signatory:</strong> {getEmployeeName(selectedLayer.signatory)}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Department:</strong> {getDepartmentName(selectedLayer.signatory_department)}
                                        </div>
                                        <div className="col-6 mb-2">
                                            <strong>Status:</strong>
                                            <Badge bg={getStatusBadge(selectedLayer.approval_status)} className="ms-1">
                                                {selectedLayer.approval_status}
                                            </Badge>
                                        </div>
                                        <div className="col-12">
                                            <strong>Roles:</strong> {getRoles(selectedLayer)}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-muted mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    This action cannot be undone. The signatory layer will be permanently removed.
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            variant="secondary"
                            onClick={() => setShowDeleteModal(false)}
                            disabled={deleteLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDelete}
                            disabled={deleteLoading}
                        >
                            {deleteLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Delete Layer
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default TerminationSignatoryPage;