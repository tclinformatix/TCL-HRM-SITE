// leave-signatory/components/LeaveSignatory.jsx
'use client';

import { Button, Card, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const LeaveSignatoryComponent = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    // State management
    const [API_TOKEN, setApiToken] = useState('');
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [policyFilter, setPolicyFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [layerFilter, setLayerFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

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

    // Fetch data when token is available
    useEffect(() => {
        if (API_TOKEN) {
            fetchSignatoryLayers();
            fetchLeavePolicies();
            fetchDepartments();
            fetchEmployees();
            fetchCompanies();
        } else {
            setLoading(false);
        }
    }, [API_TOKEN]);

    // Helper functions to get names by ID - Enhanced to handle different ID formats
    const getLeavePolicyById = (policyId) => {
        if (!policyId) return null;
        return leavePolicies.find(policy => 
            policy.id == policyId || 
            policy.policy_id == policyId
        );
    };

    const getDepartmentById = (departmentId) => {
        if (!departmentId) return null;
        return departments.find(dept => 
            dept.id == departmentId || 
            dept.department_id == departmentId
        );
    };

    const getEmployeeById = (employeeId) => {
        if (!employeeId) return null;
        return employees.find(emp => 
            emp.id == employeeId || 
            emp.employee_id == employeeId ||
            emp.emp_id == employeeId ||
            emp.user_id == employeeId
        );
    };

    const getCompanyById = (companyId) => {
        if (!companyId) return null;
        return companies.find(comp => 
            comp.id == companyId || 
            comp.company_id == companyId
        );
    };

    // API Functions
    const fetchSignatoryLayers = async (policyId = null) => {
        try {
            setLoading(true);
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
            setLoading(false);
        }
    };

    const fetchLeavePolicies = async () => {
        try {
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
                setLeavePolicies(policies);
            } else {
                console.error('Failed to fetch leave policies:', response.status);
                setLeavePolicies([]);
            }
        } catch (error) {
            console.error('Error fetching leave policies:', error);
            setLeavePolicies([]);
        }
    };

    const fetchDepartments = async () => {
        try {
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
                setDepartments(departments);
            } else {
                console.error('Failed to fetch departments:', response.status);
                setDepartments([]);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            setDepartments([]);
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                // Handle multiple possible response structures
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
                setEmployees(employees);
            } else {
                console.error('Failed to fetch employees:', response.status);
                setEmployees([]);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            setEmployees([]);
        }
    };

    const fetchCompanies = async () => {
        try {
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
                setCompanies(companies);
            } else {
                console.error('Failed to fetch companies:', response.status);
                setCompanies([]);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            setCompanies([]);
        }
    };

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

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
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

    // Enhanced employee name display with multiple field support
    const getEmployeeDisplayName = (employee) => {
        if (!employee) return 'Unknown Employee';
        
        const firstName = employee.first_name || employee.fname || employee.firstName || '';
        const lastName = employee.last_name || employee.lname || employee.lastName || '';
        const fullName = employee.full_name || employee.name || '';
        
        if (fullName) return fullName;
        if (firstName || lastName) return `${firstName} ${lastName}`.trim();
        if (employee.username) return employee.username;
        if (employee.email) return employee.email;
        
        return 'Unknown Employee';
    };

    const getEmployeeId = (employee) => {
        if (!employee) return '';
        return employee.employee_id || employee.emp_id || employee.id || employee.user_id || '';
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (signatory) => {
        setSelectedSignatory(signatory);
        setFormData({
            company_leave_policy: signatory.company_leave_policy || '',
            signatory_layer: signatory.signatory_layer || 1,
            signatory_department: signatory.signatory_department || '',
            signatory: signatory.signatory || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (signatory) => {
        setSelectedSignatory(signatory);
        setShowViewModal(true);
    };

    const handleDeleteClick = (signatory) => {
        setSelectedSignatory(signatory);
        setShowDeleteModal(true);
    };

    // Form Handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : type === 'number' ? (value === '' ? '' : parseInt(value) || '') : value
        }));

        // Clear error when user starts typing
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleAddSubmit = async () => {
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
    }, [signatoryLayers, searchTerm, policyFilter, departmentFilter, layerFilter, leavePolicies, departments, employees]);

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

    // Loading state
    if (loading) {
        return (
            <Card>
                <Card.Body className="text-center py-5">
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <span className="ms-2">Loading signatory layers...</span>
                    </div>
                </Card.Body>
            </Card>
        );
    }

    return (
        <div>
            {/* Alert */}
            {alert.show && (
                <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })} className="mb-4">
                    {alert.message}
                </Alert>
            )}

            <Card>
                <Card.Header className="border-bottom">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h4 className="mb-0">Leave Signatory Management</h4>
                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                            <i className="bi bi-plus-circle me-1"></i>
                            Add Signatory Layer
                        </Button>
                    </div>

                    {/* Search and Filters */}
                    <Row className="g-3">
                        <Col md={3}>
                            <InputGroup>
                                <InputGroup.Text>
                                    <i className="bi bi-search"></i>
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
                                {departments.map(department => (
                                    <option key={department.id} value={department.id}>
                                        {department.name}
                                    </option>
                                ))}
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
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Clear Filters
                            </Button>
                        </Col>
                    </Row>

                    {/* Filter Summary */}
                    {(searchTerm || policyFilter || departmentFilter || layerFilter) && (
                        <div className="mt-3">
                            <small className="text-muted">
                                Showing {filteredSignatoryLayers.length} of {signatoryLayers.length} signatory layers
                                {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                {policyFilter && <span className="ms-1">• Policy: {getLeavePolicyById(policyFilter)?.leave_type}</span>}
                                {departmentFilter && <span className="ms-1">• Department: {getDepartmentById(departmentFilter)?.name}</span>}
                                {layerFilter && <span className="ms-1">• Layer: {layerFilter}</span>}
                            </small>
                        </div>
                    )}
                </Card.Header>

                <Card.Body className="p-0">
                    {currentSignatoryLayers.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-people display-1 text-muted mb-3"></i>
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
                                        <i className="bi bi-arrow-clockwise me-1"></i>
                                        Clear Filters
                                    </Button>
                                ) : (
                                    <Button variant="primary" onClick={handleAddClick}>
                                        <i className="bi bi-plus-circle me-1"></i>
                                        Add Signatory Layer
                                    </Button>
                                )
                            )}
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th style={{ width: '50px' }}>#</th>
                                        <th>Leave Policy</th>
                                        <th>Layer</th>
                                        <th>Department</th>
                                        <th>Signatory</th>
                                        <th>Company</th>
                                        <th style={{ width: '120px' }}>Actions</th>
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
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div className="avatar-md bg-info bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                            <i className="bi bi-file-text text-info fs-4"></i>
                                                        </div>
                                                        <div>
                                                            <span className="text-dark fw-medium">
                                                                {leavePolicy?.leave_type || 'Unknown Policy'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <Badge bg="primary" className="fs-6">
                                                        Layer {layer.signatory_layer}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <span className="text-dark">
                                                        {department?.name || 'Unknown Department'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div>
                                                        <span className="text-dark fw-medium">
                                                            {getEmployeeDisplayName(employee)}
                                                        </span>
                                                        {getEmployeeId(employee) && (
                                                            <div className="small text-muted">
                                                                ID: {getEmployeeId(employee)}
                                                            </div>
                                                        )}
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
                                                            <i className="bi bi-eye"></i>
                                                        </Button>
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            title="Edit Signatory Layer"
                                                            onClick={() => handleEditClick(layer)}
                                                        >
                                                            <i className="bi bi-pencil"></i>
                                                        </Button>
                                                        <Button
                                                            variant="danger"
                                                            size="sm"
                                                            title="Delete Signatory Layer"
                                                            onClick={() => handleDeleteClick(layer)}
                                                        >
                                                            <i className="bi bi-trash"></i>
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>

                {/* Pagination */}
                {totalPages > 1 && (
                    <Card.Footer>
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
                    </Card.Footer>
                )}
            </Card>

            {/* Add Signatory Layer Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-plus-circle me-2"></i>
                        Add New Signatory Layer
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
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
                                    <Form.Text className="text-muted">
                                        Higher numbers indicate higher approval layers
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Signatory Department <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="signatory_department"
                                        value={formData.signatory_department}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.signatory_department}
                                    >
                                        <option value="">Select Department</option>
                                        {departments.map(department => (
                                            <option key={department.id} value={department.id}>
                                                {department.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.signatory_department}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Signatory Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="signatory"
                                        value={formData.signatory}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.signatory}
                                    >
                                        <option value="">
                                            {employees.length === 0 ? 'No employees available' : 'Select Employee'}
                                        </option>
                                        {employees.map(employee => (
                                            <option key={employee.id || employee.employee_id || employee.emp_id} value={employee.id || employee.employee_id || employee.emp_id}>
                                                {getEmployeeDisplayName(employee)}
                                                {getEmployeeId(employee) && ` (${getEmployeeId(employee)})`}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.signatory}
                                    </Form.Control.Feedback>
                                    {employees.length === 0 && (
                                        <Form.Text className="text-warning">
                                            No employees found. Please add employees first.
                                        </Form.Text>
                                    )}
                                </Form.Group>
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
                            <Button>
                                <i className="bi bi-check-circle me-1"></i>
                                Create Signatory Layer
                            </Button>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-pencil me-2"></i>
                        Edit Signatory Layer
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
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

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Signatory Department <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="signatory_department"
                                        value={formData.signatory_department}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.signatory_department}
                                    >
                                        <option value="">Select Department</option>
                                        {departments.map(department => (
                                            <option key={department.id} value={department.id}>
                                                {department.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.signatory_department}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Signatory Employee <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="signatory"
                                        value={formData.signatory}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.signatory}
                                    >
                                        <option value="">
                                            {employees.length === 0 ? 'No employees available' : 'Select Employee'}
                                        </option>
                                        {employees.map(employee => (
                                            <option key={employee.id || employee.employee_id || employee.emp_id} value={employee.id || employee.employee_id || employee.emp_id}>
                                                {getEmployeeDisplayName(employee)}
                                                {getEmployeeId(employee) && ` (${getEmployeeId(employee)})`}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.signatory}
                                    </Form.Control.Feedback>
                                    {employees.length === 0 && (
                                        <Form.Text className="text-warning">
                                            No employees found. Please add employees first.
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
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
                                <i className="bi bi-check-circle me-1"></i>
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
                        <i className="bi bi-eye me-2"></i>
                        Signatory Layer Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {selectedSignatory && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-info bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center">
                                    <i className="bi bi-people text-info display-6"></i>
                                </div>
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
                                            <Badge bg="primary">Layer {selectedSignatory.signatory_layer}</Badge>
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
                                                <label className="form-label fw-semibold">Created At</label>
                                                <p className="text-muted mb-0">
                                                    {new Date(selectedSignatory.created_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </p>
                                            </div>
                                        </Col>
                                    )}
                                    {selectedSignatory.updated_at && (
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Last Updated</label>
                                                <p className="text-muted mb-0">
                                                    {new Date(selectedSignatory.updated_at).toLocaleDateString('en-US', {
                                                        day: '2-digit',
                                                        month: 'long',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </p>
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
                    <Button
                        variant="primary"
                        onClick={() => {
                            setShowViewModal(false);
                            handleEditClick(selectedSignatory);
                        }}
                    >
                        <i className="bi bi-pencil me-1"></i>
                        Edit Signatory Layer
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        Confirm Delete
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedSignatory && (
                        <div>
                            <p className="mb-3">Are you sure you want to delete this signatory layer? This action cannot be undone.</p>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                        <i className="bi bi-people text-danger fs-4"></i>
                                    </div>
                                    <div>
                                        <h6 className="mb-1">
                                            {getLeavePolicyById(selectedSignatory.company_leave_policy)?.leave_type} - Layer {selectedSignatory.signatory_layer}
                                        </h6>
                                        <p className="text-muted mb-0">
                                            {getDepartmentById(selectedSignatory.signatory_department)?.name} • 
                                            {getEmployeeDisplayName(getEmployeeById(selectedSignatory.signatory))}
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
                                <i className="bi bi-trash me-1"></i>
                                Delete Signatory Layer
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default LeaveSignatoryComponent;