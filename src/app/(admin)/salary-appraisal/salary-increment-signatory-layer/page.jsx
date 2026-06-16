'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryIncrementSignatoryPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-increment-signatory-layer', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [availableEmployees, setAvailableEmployees] = useState([]);
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [editEmployeeSearch, setEditEmployeeSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company_id: '',
        signatory_layer: '',
        employee_ids: []
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const resetForm = () => {
        setFormData({
            company_id: '',
            signatory_layer: '',
            employee_ids: []
        });
        setEmployeeSearch('');
        setEditEmployeeSearch('');
    };

    const prepareEmployeeList = (employees, selectedIds, assignedIds) => {
        // Prioritize selected employees on top
        const selected = employees.filter(emp => selectedIds.includes(emp.employee_id));
        const unselected = employees.filter(emp => !selectedIds.includes(emp.employee_id));

        // Merge back with selected first
        return [...selected, ...unselected].map(emp => ({
            ...emp,
            isDisabled: assignedIds.includes(emp.employee_id) && !selectedIds.includes(emp.employee_id)
        }));
    };

    // For Create
    const createAssignedIds = signatoryLayers
        .filter(layer => layer.company.toString() === formData.company_id.toString())
        .flatMap(layer => layer.signatory || []);

    // For Edit
    const editAssignedIds = signatoryLayers
        .filter(layer => layer.company.toString() === formData.company_id.toString() && layer.id !== selectedLayer?.id)
        .flatMap(layer => layer.signatory || []);

    // Filter for Create Modal
    const filteredCreateEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(employeeSearch)
        ),
        formData.employee_ids,
        createAssignedIds
    );

    // Filter for Edit Modal
    const filteredEditEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(editEmployeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(editEmployeeSearch)
        ),
        formData.employee_ids,
        editAssignedIds
    );

    // API Functions
    const fetchSignatoryLayers = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSignatoryLayers(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch signatory layers');
            }
        } catch (error) {
            showAlert('Failed to load signatory layers', 'danger');
            setSignatoryLayers([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/fetch-utils/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies ? data.companies : []);
            }
        } catch (error) {
            showAlert('Failed to load companies', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAvailableEmployees = useCallback(async (companyId) => {
        if (!companyId) {
            setAvailableEmployees([]);
            return;
        }

        setLoadingEmployees(true);
        try {
            // Fetch all employees for the company
            const allEmployeesResponse = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/fetch-utils/?company_id=${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (allEmployeesResponse.ok) {
                const data = await allEmployeesResponse.json();
                const allEmployees = data.employees ? data.employees : [];

                // Get already assigned employee IDs for this company from current signatory layers
                let assignedEmployeeIds = [];
                signatoryLayers
                    .filter(layer => layer.company.toString() === companyId.toString())
                    .forEach(layer => {
                        if (layer.signatory && Array.isArray(layer.signatory)) {
                            assignedEmployeeIds = [...assignedEmployeeIds, ...layer.signatory];
                        }
                    });

                // Filter out already assigned employees (except when editing current layer)
                const availableEmps = allEmployees.filter(emp => {
                    if (selectedLayer) {
                        // When editing, include current layer's employees
                        const currentLayerEmployeeIds = selectedLayer.signatory || [];
                        return !assignedEmployeeIds.includes(emp.employee_id) ||
                            currentLayerEmployeeIds.includes(emp.employee_id);
                    } else {
                        // When creating, exclude all assigned employees
                        return !assignedEmployeeIds.includes(emp.employee_id);
                    }
                });

                setAvailableEmployees(availableEmps);
            }
        } catch (error) {
            showAlert('Failed to load available employees', 'warning');
            setAvailableEmployees([]);
        } finally {
            setLoadingEmployees(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, selectedLayer, signatoryLayers]);

    const createSignatoryLayer = async () => {
        if (!formData.company_id || !formData.signatory_layer || formData.employee_ids.length === 0) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        // Check for duplicate employees
        const uniqueEmployees = [...new Set(formData.employee_ids)];
        if (uniqueEmployees.length !== formData.employee_ids.length) {
            showAlert('Cannot add the same employee multiple times', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/create-salary-increment-signatory-layer/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company_id: formData.company_id,
                    signatory_layer: parseInt(formData.signatory_layer),
                    employee_ids: uniqueEmployees
                })
            });

            if (response.ok) {
                showAlert('Signatory layer created successfully', 'success');
                await fetchSignatoryLayers();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to create signatory layer: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to create signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateSignatoryLayer = async () => {
        if (!selectedLayer || formData.employee_ids.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }

        // Check for duplicate employees
        const uniqueEmployees = [...new Set(formData.employee_ids)];
        if (uniqueEmployees.length !== formData.employee_ids.length) {
            showAlert('Cannot add the same employee multiple times', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/${selectedLayer.id}/update-salary-increment-signatory-layer/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company_id: formData.company_id,
                    signatory_layer: parseInt(formData.signatory_layer),
                    employee_ids: uniqueEmployees
                })
            });

            if (response.ok) {
                showAlert('Signatory layer updated successfully', 'success');
                await fetchSignatoryLayers();
                setShowEditModal(false);
                setSelectedLayer(null);
                resetForm();
            } else {
                const error = await response.json();
                showAlert(`Failed to update signatory layer: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to update signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteSignatoryLayer = async () => {
        if (!selectedLayer) return;

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-layer/${selectedLayer.id}/delete-salary-increment-signatory-layer/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Signatory layer deleted successfully', 'success');
                await fetchSignatoryLayers();
                setShowDeleteModal(false);
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete signatory layer: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowDetailsModal = (layer) => {
        setSelectedLayer(layer);
        setShowDetailsModal(true);
    };

    const handleShowCreateModal = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleShowEditModal = async (layer) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit signatory layers', 'warning');
            return;
        }

        setSelectedLayer(layer);
        setFormData({
            company_id: layer.company.toString(),
            signatory_layer: layer.signatory_layer.toString(),
            employee_ids: layer.signatory || []
        });

        // Fetch available employees for the company (this will include current layer's employees)
        await fetchAvailableEmployees(layer.company);
        setShowEditModal(true);
    };

    const handleShowDeleteModal = (layer) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }
        setSelectedLayer(layer);
        setShowDeleteModal(true);
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedLayer(null);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    };

    // Filtered data
    const filteredLayers = useMemo(() => {
        let filtered = signatoryLayers.filter(layer => {
            const matchesSearch = searchTerm === '' ||
                layer.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                layer.signatory_layer?.toString().includes(searchTerm) ||
                layer.signatory_details?.some(emp =>
                    emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    emp.employee_id?.toLowerCase().includes(searchTerm.toLowerCase())
                );

            const matchesCompany = selectedCompany === '' || layer.company.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });

        // Sort by company name, then by signatory layer
        filtered.sort((a, b) => {
            const companyCompare = (a.company_name || '').localeCompare(b.company_name || '');
            if (companyCompare !== 0) return companyCompare;
            return (a.signatory_layer || 0) - (b.signatory_layer || 0);
        });

        return filtered;
    }, [signatoryLayers, searchTerm, selectedCompany]);

    // Pagination
    const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLayers = filteredLayers.slice(startIndex, endIndex);

    // Effects
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchSignatoryLayers(), fetchCompanies()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSignatoryLayers, fetchCompanies]);

    // Handle company change in form
    useEffect(() => {
        if (formData.company_id) {
            fetchAvailableEmployees(formData.company_id);
        } else {
            setAvailableEmployees([]);
            // Clear selected employees when company changes
            setFormData(prev => ({
                ...prev,
                employee_ids: []
            }));
        }
    }, [formData.company_id, fetchAvailableEmployees]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="Signatory Layer Management" />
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
                <PageTitle subName="Salary Appraisal" title="Signatory Layer Management" />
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
        <PageAccessGuard featureName="salary-increment-signatory-layer" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="Signatory Layer Management" />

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
                                        Signatory Layers
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <AppButton
                                            variant="primary"
                                            onClick={handleShowCreateModal}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Signatory Layer
                                        </AppButton>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by company, layer, or employee..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <AppButton
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </AppButton>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Signatory layers define the approval workflow for salary increment requests.
                                    Layer 1 approves first, followed by Layer 2, and so on.
                                </Alert>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLayers.length} of {signatoryLayers.length} signatory layers
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentLayers.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Signatory Layers Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLayers.length === 0 && signatoryLayers.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'Create signatory layers to enable salary increment approval workflow.'
                                            }
                                        </p>
                                        {filteredLayers.length === 0 && signatoryLayers.length > 0 && (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        )}
                                        {signatoryLayers.length === 0 && uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={handleShowCreateModal}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create First Layer
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Company</th>
                                                    <th>Layer</th>
                                                    <th>Signatories</th>
                                                    <th>Count</th>
                                                    <th>Created</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentLayers.map((layer, idx) => (
                                                    <tr key={layer.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{layer.company_name}</div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-6">
                                                                Layer {layer.signatory_layer}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {layer.signatory_details?.slice(0, 2).map((emp, empIdx) => (
                                                                    <Badge key={empIdx} bg="info" className="me-1 mb-1">
                                                                        {emp.name}
                                                                    </Badge>
                                                                ))}
                                                                {layer.signatory_details?.length > 2 && (
                                                                    <Badge bg="secondary" className="mb-1">
                                                                        +{layer.signatory_details.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="success">{layer.signatory_count} Approvers</Badge>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {new Date(layer.created_at).toLocaleDateString()}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleShowDetailsModal(layer)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        onClick={() => handleShowEditModal(layer)}
                                                                        title="Edit Layer"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleShowDeleteModal(layer)}
                                                                        title="Delete Layer"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                    </AppButton>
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredLayers.length)} of {filteredLayers.length} signatory layers
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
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
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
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
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                            Add Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.company_id}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                company_id: e.target.value,
                                                employee_ids: []
                                            }))}
                                            disabled={submitting}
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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Layer Number <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.signatory_layer}
                                            onChange={(e) => setFormData(prev => ({ ...prev, signatory_layer: e.target.value }))}
                                            disabled={submitting || !formData.company_id}
                                            placeholder="Enter layer number (1, 2, 3...)"
                                            min="1"
                                            required
                                        />
                                        <Form.Text className="text-muted">
                                            Layer 1 approves first, then Layer 2, and so on. Layers must be sequential.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Signatories <span className="text-danger">*</span>
                                </Form.Label>
                                {!formData.company_id && (
                                    <div className="alert alert-info">
                                        Please select a company first to see available employees.
                                    </div>
                                )}
                                <Form.Control
                                    type="text"
                                    placeholder="Search employees by name or ID..."
                                    value={employeeSearch}
                                    onChange={(e) => setEmployeeSearch(e.target.value)}
                                    className="mb-2"
                                    disabled={!formData.company_id}
                                />
                                {loadingEmployees ? (
                                    <div className="text-center py-3">
                                        <Spinner animation="border" size="sm" />
                                        <span className="ms-2">Loading employees...</span>
                                    </div>
                                ) : (
                                    <div style={{ maxHeight: '200px', overflowY: 'auto' }} className="border rounded p-2">
                                        {availableEmployees.length === 0 && formData.company_id && (
                                            <small className="text-muted">No available employees found for selected company</small>
                                        )}
                                        {filteredCreateEmployees.map(employee => (
                                            <Form.Check
                                                key={employee.employee_id}
                                                type="checkbox"
                                                id={`emp-create-${employee.employee_id}`}
                                                label={
                                                    <div>
                                                        <div className="fw-medium">{employee.employee_full_name}</div>
                                                        <small className="text-muted">
                                                            ID: {employee.employee_id} • {employee.employee_designation?.title || employee.employee_designation_name || 'No Designation'}
                                                        </small>
                                                    </div>
                                                }
                                                checked={formData.employee_ids.includes(employee.employee_id)}
                                                disabled={employee.isDisabled || submitting}
                                                onChange={(e) => {
                                                    if (employee.isDisabled) {
                                                        showAlert(
                                                            `Employee ${employee.employee_id} is already assigned to another signatory layer for this company.`,
                                                            'warning'
                                                        );
                                                        return;
                                                    }
                                                    if (e.target.checked) {
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            employee_ids: [...prev.employee_ids, employee.employee_id]
                                                        }));
                                                    } else {
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            employee_ids: prev.employee_ids.filter(id => id !== employee.employee_id)
                                                        }));
                                                    }
                                                }}
                                                className="mb-2"
                                            />
                                        ))}
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Selected: {formData.employee_ids.length} employees
                                </Form.Text>
                            </Form.Group>

                            <Alert variant="warning" className="mb-0">
                                <small>
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                    <strong>Note:</strong> An employee can only be assigned to one signatory layer per company.
                                </small>
                            </Alert>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={createSignatoryLayer}
                            disabled={submitting || !formData.company_id || !formData.signatory_layer || formData.employee_ids.length === 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Layer
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                            Edit Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Company</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={selectedLayer.company_name}
                                                disabled
                                                readOnly
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>
                                                Layer Number <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="number"
                                                value={formData.signatory_layer}
                                                onChange={(e) => setFormData(prev => ({ ...prev, signatory_layer: e.target.value }))}
                                                disabled={submitting}
                                                placeholder="Enter layer number"
                                                min="1"
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Signatories <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search employees by name or ID..."
                                        value={editEmployeeSearch}
                                        onChange={(e) => setEditEmployeeSearch(e.target.value)}
                                        className="mb-2"
                                    />
                                    {loadingEmployees ? (
                                        <div className="text-center py-3">
                                            <Spinner animation="border" size="sm" />
                                            <span className="ms-2">Loading employees...</span>
                                        </div>
                                    ) : (
                                        <div style={{ maxHeight: '200px', overflowY: 'auto' }} className="border rounded p-2">
                                            {availableEmployees.length === 0 && formData.company_id && (
                                                <small className="text-muted">No available employees found</small>
                                            )}
                                            {filteredEditEmployees.map(employee => (
                                                <Form.Check
                                                    key={employee.employee_id}
                                                    type="checkbox"
                                                    id={`emp-edit-${employee.employee_id}`}
                                                    label={
                                                        <div>
                                                            <div className="fw-medium">{employee.employee_full_name}</div>
                                                            <small className="text-muted">
                                                                ID: {employee.employee_id} • {employee.employee_designation?.title || employee.employee_designation_name || 'No Designation'}
                                                            </small>
                                                        </div>
                                                    }
                                                    checked={formData.employee_ids.includes(employee.employee_id)}
                                                    disabled={employee.isDisabled || submitting}
                                                    onChange={(e) => {
                                                        if (employee.isDisabled) {
                                                            showAlert(
                                                                `Employee ${employee.employee_id} is already assigned to another signatory layer for this company.`,
                                                                'warning'
                                                            );
                                                            return;
                                                        }
                                                        if (e.target.checked) {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                employee_ids: [...prev.employee_ids, employee.employee_id]
                                                            }));
                                                        } else {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                employee_ids: prev.employee_ids.filter(id => id !== employee.employee_id)
                                                            }));
                                                        }
                                                    }}
                                                    className="mb-2"
                                                />
                                            ))}
                                        </div>
                                    )}
                                    <Form.Text className="text-muted">
                                        Selected: {formData.employee_ids.length} employees
                                    </Form.Text>
                                </Form.Group>

                                <Alert variant="warning" className="mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                        <strong>Note:</strong> An employee can only be assigned to one signatory layer per company.
                                    </small>
                                </Alert>
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={updateSignatoryLayer}
                            disabled={submitting || !formData.signatory_layer || formData.employee_ids.length === 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Layer
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Signatory Layer Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Layer Number</small>
                                            <h5><Badge bg="primary">Layer {selectedLayer.signatory_layer}</Badge></h5>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Company</small>
                                            <h6>{selectedLayer.company_name}</h6>
                                        </div>
                                    </Col>
                                </Row>

                                <Card className="border">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Signatory Members ({selectedLayer.signatory_count})</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Table size="sm" className="mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Designation</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedLayer.signatory_details?.map((emp, idx) => (
                                                    <tr key={idx}>
                                                        <td><Badge bg="info">{emp.employee_id}</Badge></td>
                                                        <td>{emp.name}</td>
                                                        <td>{emp.designation || 'N/A'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </CardBody>
                                </Card>

                                <div className="mt-3">
                                    <small className="text-muted">
                                        <strong>Created:</strong> {new Date(selectedLayer.created_at).toLocaleString()}<br />
                                        <strong>Last Updated:</strong> {new Date(selectedLayer.updated_at).toLocaleString()}
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Alert variant="warning">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone. Deleting this layer may affect pending approval workflows.
                                </Alert>

                                <p>Are you sure you want to delete <strong>Layer {selectedLayer.signatory_layer}</strong> for <strong>{selectedLayer.company_name}</strong>?</p>

                                <div className="bg-light p-3 rounded">
                                    <strong>Signatories in this layer:</strong>
                                    <div className="mt-2">
                                        {selectedLayer.signatory_details?.map((emp, idx) => (
                                            <Badge key={idx} bg="info" className="me-1 mb-1">
                                                {emp.name}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton variant="danger" onClick={deleteSignatoryLayer} disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete Layer
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryIncrementSignatoryPage;