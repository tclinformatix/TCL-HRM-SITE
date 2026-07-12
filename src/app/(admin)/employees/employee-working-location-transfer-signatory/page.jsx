'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

const EmployeeWorkingLocationTransferSignatoryPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-working-location-transfer-signatory', ['view', 'create', 'update', 'delete']);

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
        company: '',
        signatory_layer: '',
        signatory: []
    });

    // Alert State
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});
    const [modalError, setModalError] = useState(null);

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({
 show: true,
message,
type 
});
        setTimeout(() => setAlert({
 show: false,
message: '',
type: '' 
}), 5000);
    }, []);

    const resetForm = () => {
        setFormData({
            company: '',
            signatory_layer: '',
            signatory: []
        });
        setEmployeeSearch('');
        setEditEmployeeSearch('');
        setModalError(null);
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
        .filter(layer => layer.company.toString() === formData.company.toString())
        .flatMap(layer => layer.signatory || []);

    // For Edit
    const editAssignedIds = signatoryLayers
        .filter(layer => layer.company.toString() === formData.company.toString() && layer.id !== selectedLayer?.id)
        .flatMap(layer => layer.signatory || []);

    // Filter for Create Modal
    const filteredCreateEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(employeeSearch)
        ),
        formData.signatory,
        createAssignedIds
    );

    // Filter for Edit Modal
    const filteredEditEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(editEmployeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(editEmployeeSearch)
        ),
        formData.signatory,
        editAssignedIds
    );

    // Helper function to parse error responses
    const parseErrorResponse = (error, defaultMessage = 'An error occurred') => {
        let errorMessage = '';

        // Check for field-specific errors
        const fieldErrors = ['signatory_layer', 'company', 'signatory', 'non_field_errors'];
        for (const field of fieldErrors) {
            if (error[field]) {
                errorMessage = Array.isArray(error[field]) ? error[field][0] : error[field];
                break;
            }
        }

        // Check for common error keys
        if (!errorMessage) {
            if (error.detail) errorMessage = error.detail;
            else if (error.error) errorMessage = error.error;
            else if (error.message) errorMessage = error.message;
            else if (typeof error === 'string') errorMessage = error;
        }

        // If still no error message, combine all fields
        if (!errorMessage && typeof error === 'object') {
            errorMessage = Object.entries(error)
                .map(([key, value]) => {
                    const msg = Array.isArray(value) ? value[0] : value;
                    return key === 'error' || key === 'detail' ? msg : `${key}: ${msg}`;
                })
                .join(', ');
        }

        return errorMessage || defaultMessage;
    };

    // API Functions
    const fetchSignatoryLayers = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-layer/fetch-all-signatory-layer/`, {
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

    const fetchUtils = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-layer/fetch-utils/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies ? data.companies : []);
                setAvailableEmployees(data.employees ? data.employees : []);
            }
        } catch (error) {
            showAlert('Failed to load companies', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // Initial Load
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            await Promise.all([
                fetchSignatoryLayers(),
                fetchUtils()
            ]);
            setLoading(false);
        };
        loadData();
    }, [fetchSignatoryLayers, fetchUtils]);

    // Create Signatory Layer
    const createSignatoryLayer = async () => {
        if (!formData.company || !formData.signatory_layer || formData.signatory.length === 0) {
            showAlert('Please fill in all required fields', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-layer/create-signatory-layer/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company: formData.company,
                    signatory_layer: formData.signatory_layer,
                    signatory: formData.signatory
                }),
            });

            if (response.ok) {
                showAlert('Signatory layer created successfully', 'success');
                await fetchSignatoryLayers();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                setModalError(parseErrorResponse(error, 'Failed to create signatory layer'));
            }
        } catch (error) {
            setModalError(parseErrorResponse(error, 'Failed to create signatory layer'));
        } finally {
            setSubmitting(false);
        }
    };

    // Update Signatory Layer
    const updateSignatoryLayer = async () => {
        if (!selectedLayer || !formData.signatory_layer || formData.signatory.length === 0) {
            showAlert('Please fill in all required fields', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-layer/${selectedLayer.id}/update-signatory-layer/`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    signatory_layer: formData.signatory_layer,
                    signatory: formData.signatory
                }),
            });

            if (response.ok) {
                showAlert('Signatory layer updated successfully', 'success');
                await fetchSignatoryLayers();
                setShowEditModal(false);
                resetForm();
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                setModalError(parseErrorResponse(error, 'Failed to update signatory layer'));
            }
        } catch (error) {
            setModalError(parseErrorResponse(error, 'Failed to update signatory layer'));
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Signatory Layer
    const deleteSignatoryLayer = async () => {
        if (!selectedLayer) return;

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-signatory-layer/${selectedLayer.id}/delete-signatory-layer/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Signatory layer deleted successfully', 'success');
                await fetchSignatoryLayers();
                setShowDeleteModal(false);
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete signatory layer', 'danger');
            }
        } catch (error) {
            showAlert('An error occurred while deleting the signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleOpenCreateModal = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleOpenEditModal = (layer) => {
        setSelectedLayer(layer);
        setFormData({
            company: layer.company.toString(),
            signatory_layer: layer.signatory_layer.toString(),
            signatory: layer.signatory || []
        });
        setShowEditModal(true);
    };

    const handleOpenDeleteModal = (layer) => {
        setSelectedLayer(layer);
        setShowDeleteModal(true);
    };

    const handleOpenDetailsModal = (layer) => {
        setSelectedLayer(layer);
        setShowDetailsModal(true);
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedLayer(null);
    };

    // Handle company change in create modal
    const handleCompanyChange = (e) => {
        const companyId = e.target.value;
        setFormData({
            ...formData,
            company: companyId,
            signatory: []
        });
        setEmployeeSearch('');
    };

    // Handle employee selection
    const handleEmployeeToggle = (employeeId) => {
        setFormData(prev => ({
            ...prev,
            signatory: prev.signatory.includes(employeeId)
                ? prev.signatory.filter(id => id !== employeeId)
                : [...prev.signatory, employeeId]
        }));
    };

    // Filtering Logic
    const filteredLayers = useMemo(() => {
        return signatoryLayers.filter(layer => {
            const matchesSearch = searchTerm === '' ||
                layer.signatory_layer.toString().includes(searchTerm) ||
                layer.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = selectedCompany === '' ||
                layer.company.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });
    }, [signatoryLayers, searchTerm, selectedCompany]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredLayers.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    return (
        <PageAccessGuard featureName="employee-working-location-transfer-signatory" requiredAction="view">
            <>
                <PageTitle
                    title="Employee Working Location Transfer Signatory Layers"
                    subName="Employee"
                />

                {alert.show && (
                    <Alert variant={alert.type} onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})} dismissible>
                        {alert.message}
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <Row className="align-items-center">
                            <Col>
                                <CardTitle className="mb-0">
                                    <IconifyIcon icon="solar:layers-broken" className="me-2" />
                                    Manage Signatory Layers
                                </CardTitle>
                            </Col>
                            <Col xs="auto">
                                {uiPermissions.canCreate && (
                                    <AppButton
                                        variant="primary"
                                        onClick={handleOpenCreateModal}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create Layer
                                    </AppButton>
                                )}
                            </Col>
                        </Row>
                    </CardHeader>
                    <CardBody>
                        {/* Filters */}
                        <Row className="mb-3">
                            <Col md={6}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        placeholder="Search by layer number or company..."
                                        value={searchTerm}
                                        onChange={(e) => {
                                            setSearchTerm(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={6}>
                                <Form.Select
                                    value={selectedCompany}
                                    onChange={(e) => {
                                        setSelectedCompany(e.target.value);
                                        setCurrentPage(1);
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
                        </Row>

                        {/* Table */}
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2 text-muted">Loading signatory layers...</p>
                            </div>
                        ) : currentItems.length === 0 ? (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:folder-open-broken" className="fs-48 text-muted mb-3" />
                                <p className="text-muted">No signatory layers found</p>
                                {uiPermissions.canCreate && (
                                    <AppButton variant="primary" size="sm" onClick={handleOpenCreateModal}>
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create First Layer
                                    </AppButton>
                                )}
                            </div>
                        ) : (
                            <>
                                <Table responsive hover>
                                    <thead>
                                        <tr>
                                            <th>Layer</th>
                                            <th>Company</th>
                                            <th>Signatories</th>
                                            <th>Created At</th>
                                            <th>Updated At</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {currentItems.map((layer) => (
                                            <tr key={layer.id}>
                                                <td>
                                                    <Badge bg="primary">Layer {layer.signatory_layer}</Badge>
                                                </td>
                                                <td>{layer.company_name}</td>
                                                <td>
                                                    <Badge bg="info">{layer.signatory_count} Members</Badge>
                                                </td>
                                                <td>
                                                    <small className="text-muted">
                                                        {formatDate(layer.created_at)}
                                                    </small>
                                                </td>
                                                <td>
                                                    <small className="text-muted">
                                                        {formatDate(layer.updated_at)}
                                                    </small>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-1">
                                                        <AppButton
                                                            variant="soft-info"
                                                            onClick={() => handleOpenDetailsModal(layer)}
                                                        >
                                                            <IconifyIcon icon="solar:eye-broken" />
                                                        </AppButton>
                                                        {uiPermissions.canUpdate && (
                                                            <AppButton
                                                                variant="soft-warning"
                                                                onClick={() => handleOpenEditModal(layer)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-broken" />
                                                            </AppButton>
                                                        )}
                                                        {uiPermissions.canDelete && (
                                                            <AppButton
                                                                variant="soft-danger"
                                                                onClick={() => handleOpenDeleteModal(layer)}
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

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <CardFooter>
                                        <Row className="align-items-center">
                                            <Col>
                                                <small className="text-muted">
                                                    Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredLayers.length)} of {filteredLayers.length} entries
                                                </small>
                                            </Col>
                                            <Col xs="auto">
                                                <div className="d-flex gap-1">
                                                    <AppButton
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => paginate(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                                    </AppButton>
                                                    {[...Array(totalPages)].map((_, idx) => (
                                                        <AppButton
                                                            key={idx}
                                                            variant={currentPage === idx + 1 ? "primary" : "outline-secondary"}
                                                            size="sm"
                                                            onClick={() => paginate(idx + 1)}
                                                        >
                                                            {idx + 1}
                                                        </AppButton>
                                                    ))}
                                                    <AppButton
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => paginate(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                                    </AppButton>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardFooter>
                                )}
                            </>
                        )}
                    </CardBody>
                </Card>

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => { setShowCreateModal(false); setModalError(null); }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError(null)} className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={handleCompanyChange}
                                    required
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Layer Number <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    placeholder="Enter layer number (e.g., 1, 2, 3...)"
                                    value={formData.signatory_layer}
                                    onChange={(e) => setFormData({
 ...formData,
signatory_layer: e.target.value 
})}
                                    min="1"
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Lower numbers are processed first in the approval workflow
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Signatories <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Search employees by name or ID..."
                                    value={employeeSearch}
                                    onChange={(e) => setEmployeeSearch(e.target.value)}
                                    className="mb-2"
                                    disabled={!formData.company}
                                />
                                {!formData.company ? (
                                    <Alert variant="info">
                                        <small>Please select a company first</small>
                                    </Alert>
                                ) : loadingEmployees ? (
                                    <div className="text-center py-3">
                                        <Spinner animation="border" size="sm" />
                                        <span className="ms-2">Loading employees...</span>
                                    </div>
                                ) : (
                                    <div style={{
 maxHeight: '200px',
overflowY: 'auto' 
}} className="border rounded p-2">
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
                                                checked={formData.signatory.includes(employee.employee_id)}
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
                                                            signatory: [...prev.signatory, employee.employee_id]
                                                        }));
                                                    } else {
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            signatory: prev.signatory.filter(id => id !== employee.employee_id)
                                                        }));
                                                    }
                                                }}
                                                className="mb-2"
                                            />
                                        ))}
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Selected: {formData.signatory.length} employees
                                </Form.Text>
                            </Form.Group>

                            {/* <Form.Group className="mb-3">
                                <Form.Label>Select Signatories <span className="text-danger">*</span></Form.Label>
                                <InputGroup className="mb-2">
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        placeholder="Search employees..."
                                        value={employeeSearch}
                                        onChange={(e) => setEmployeeSearch(e.target.value)}
                                        disabled={!formData.company}
                                    />
                                </InputGroup>
                                {!formData.company ? (
                                    <Alert variant="info">
                                        <small>Please select a company first</small>
                                    </Alert>
                                ) : loadingEmployees ? (
                                    <div className="text-center py-3">
                                        <Spinner animation="border" size="sm" />
                                    </div>
                                ) : (
                                    <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #dee2e6', borderRadius: '4px', padding: '8px' }}>
                                        {filteredCreateEmployees.map((emp) => (
                                            <Form.Check
                                                key={emp.employee_id}
                                                type="checkbox"
                                                id={`create-emp-${emp.employee_id}`}
                                                label={
                                                    <div className="d-flex justify-content-between align-items-center w-100">
                                                        <span>
                                                            <strong>{emp.employee_full_name}</strong>
                                                            <small className="text-muted ms-2">ID: {emp.employee_id}</small>
                                                        </span>
                                                        {emp.isDisabled && (
                                                            <Badge bg="secondary" className="ms-2">Already Assigned</Badge>
                                                        )}
                                                    </div>
                                                }
                                                checked={formData.signatory.includes(emp.employee_id)}
                                                onChange={() => handleEmployeeToggle(emp.employee_id)}
                                                disabled={emp.isDisabled}
                                                className="mb-2"
                                            />
                                        ))}
                                    </div>
                                )}
                                <Form.Text className="text-muted">
                                    Selected: {formData.signatory.length} employees
                                </Form.Text>
                            </Form.Group> */}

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
                            disabled={submitting || !formData.company || !formData.signatory_layer || formData.signatory.length === 0}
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
                <Modal show={showEditModal} onHide={() => { setShowEditModal(false); setModalError(null); }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-broken" className="me-2" />
                            Edit Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <Form>
                                {modalError && (
                                    <Alert variant="danger" dismissible onClose={() => setModalError(null)} className="mb-3">
                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                        {modalError}
                                    </Alert>
                                )}
                                <Alert variant="info" className="mb-3">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Editing Layer {selectedLayer.signatory_layer} for {selectedLayer.company_name}
                                    </small>
                                </Alert>

                                <Form.Group className="mb-3">
                                    <Form.Label>Layer Number <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={formData.signatory_layer}
                                        onChange={(e) => setFormData({
 ...formData,
signatory_layer: e.target.value 
})}
                                        min="1"
                                        required
                                    />
                                </Form.Group>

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
                                        disabled={!formData.company}
                                    />
                                    {!formData.company ? (
                                        <Alert variant="info">
                                            <small>Please select a company first</small>
                                        </Alert>
                                    ) : loadingEmployees ? (
                                        <div className="text-center py-3">
                                            <Spinner animation="border" size="sm" />
                                            <span className="ms-2">Loading employees...</span>
                                        </div>
                                    ) : (
                                        <div style={{
 maxHeight: '200px',
overflowY: 'auto' 
}} className="border rounded p-2">
                                            {filteredEditEmployees.map(employee => (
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
                                                    checked={formData.signatory.includes(employee.employee_id)}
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
                                                                signatory: [...prev.signatory, employee.employee_id]
                                                            }));
                                                        } else {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                signatory: prev.signatory.filter(id => id !== employee.employee_id)
                                                            }));
                                                        }
                                                    }}
                                                    className="mb-2"
                                                />
                                            ))}
                                        </div>
                                    )}
                                    <Form.Text className="text-muted">
                                        Selected: {formData.signatory.length} employees
                                    </Form.Text>
                                </Form.Group>

                                {/* <Form.Group className="mb-3">
                                    <Form.Label>Select Signatories <span className="text-danger">*</span></Form.Label>
                                    <InputGroup className="mb-2">
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            placeholder="Search employees..."
                                            value={editEmployeeSearch}
                                            onChange={(e) => setEditEmployeeSearch(e.target.value)}
                                        />
                                    </InputGroup>
                                    {loadingEmployees ? (
                                        <div className="text-center py-3">
                                            <Spinner animation="border" size="sm" />
                                        </div>
                                    ) : (
                                        <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #dee2e6', borderRadius: '4px', padding: '8px' }}>
                                            {filteredEditEmployees.map((emp) => (
                                                <Form.Check
                                                    key={emp.employee_id}
                                                    type="checkbox"
                                                    id={`edit-emp-${emp.employee_id}`}
                                                    label={
                                                        <div className="d-flex justify-content-between align-items-center w-100">
                                                            <span>
                                                                <strong>{emp.employee_full_name}</strong>
                                                                <small className="text-muted ms-2">ID: {emp.employee_id}</small>
                                                            </span>
                                                            {emp.isDisabled && (
                                                                <Badge bg="secondary" className="ms-2">Already Assigned</Badge>
                                                            )}
                                                        </div>
                                                    }
                                                    checked={formData.signatory.includes(emp.employee_id)}
                                                    onChange={() => handleEmployeeToggle(emp.employee_id)}
                                                    disabled={emp.isDisabled}
                                                    className="mb-2"
                                                />
                                            ))}
                                        </div>
                                    )}
                                    <Form.Text className="text-muted">
                                        Selected: {formData.signatory.length} employees
                                    </Form.Text>
                                </Form.Group> */}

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
                            disabled={submitting || !formData.signatory_layer || formData.signatory.length === 0}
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
                                        <strong>Created:</strong> {formatDate(selectedLayer.created_at)}<br />
                                        <strong>Last Updated:</strong> {formatDate(selectedLayer.updated_at)}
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

export default EmployeeWorkingLocationTransferSignatoryPage;