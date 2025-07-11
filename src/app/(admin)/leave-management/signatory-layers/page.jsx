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

const SignatoryLayersPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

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
    }), [permissions, isSuperUser]);

    // State Management
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [filteredLayers, setFilteredLayers] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedPolicy, setSelectedPolicy] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company_leave_policy: '',
        signatory_layer: '',
        signatory_department: '',
        signatory: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // API Functions
    const fetchLeavePolicies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(data);
                if (data.length > 0) {
                    setSelectedPolicy(data[0].id.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching leave policies:', error);
            showAlert('Failed to load leave policies', 'danger');
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_employee/employee/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
        }
    };

    const fetchSignatoryLayers = async () => {
        try {
            const params = new URLSearchParams();
            if (selectedPolicy) {
                params.append('policy_id', selectedPolicy);
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/fetch-all/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSignatoryLayers(data);
            }
        } catch (error) {
            console.error('Error fetching signatory layers:', error);
            showAlert('Failed to load signatory layers', 'danger');
        }
    };

    const createLayer = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Signatory layer created successfully', 'success');
                fetchSignatoryLayers();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error creating layer:', error);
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
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${selectedLayer.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Signatory layer updated successfully', 'success');
                fetchSignatoryLayers();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error updating layer:', error);
            showAlert('Failed to update signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteLayer = async (layerId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }

        if (!confirm('Are you sure you want to delete this signatory layer?')) {
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${layerId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Signatory layer deleted successfully', 'success');
                fetchSignatoryLayers();
            } else {
                const error = await response.json();
                showAlert(`Failed to delete layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error deleting layer:', error);
            showAlert('Failed to delete signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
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
                company_leave_policy: selectedPolicy,
                signatory_layer: '',
                signatory_department: '',
                signatory: ''
            });
        } else if (layer) {
            setFormData({
                company_leave_policy: layer.company_leave_policy,
                signatory_layer: layer.signatory_layer,
                signatory_department: layer.signatory_department || '',
                signatory: layer.signatory || ''
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedLayer(null);
        setFormData({
            company_leave_policy: '',
            signatory_layer: '',
            signatory_department: '',
            signatory: ''
        });
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createLayer();
        } else if (modalMode === 'edit') {
            updateLayer();
        }
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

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
        return emp ? `${emp.employee_first_name} ${emp.employee_last_name}` : 'Not Assigned';
    };

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchLeavePolicies(),
                    fetchDepartments(),
                    fetchEmployees()
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Load layers when policy changes
    useEffect(() => {
        if (selectedPolicy && uiPermissions.canView) {
            fetchSignatoryLayers();
        }
    }, [selectedPolicy, uiPermissions.canView]);

    // Filter layers
    useEffect(() => {
        let filtered = signatoryLayers;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(layer =>
                layer.signatory_name?.toLowerCase().includes(searchLower) ||
                layer.signatory_department_name?.toLowerCase().includes(searchLower) ||
                layer.signatory_layer?.toString().includes(searchTerm)
            );
        }

        setFilteredLayers(filtered);
    }, [signatoryLayers, searchTerm]);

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
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => handleShowModal('create')}
                                            disabled={submitting || !selectedPolicy}
                                        >
                                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                            Add Layer
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedPolicy}
                                                onChange={(e) => setSelectedPolicy(e.target.value)}
                                            >
                                                <option value="">Select Leave Policy</option>
                                                {leavePolicies.map(policy => (
                                                    <option key={policy.id} value={policy.id}>
                                                        {policy.leave_type}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by signatory or department..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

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
                                {!selectedPolicy ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-primary mb-3" />
                                        <h5 className="text-primary">Select a Leave Policy</h5>
                                        <p className="text-muted">
                                            Please select a leave policy to view and manage its signatory layers.
                                        </p>
                                    </div>
                                ) : filteredLayers.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Signatory Layers Found</h5>
                                        <p className="text-muted">
                                            {signatoryLayers.length === 0 ?
                                                'No signatory layers have been configured for this policy yet.' :
                                                'No layers match your current search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>Layer #</th>
                                                    <th>Signatory Employee</th>
                                                    <th>Department</th>
                                                    <th>Role</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredLayers
                                                    .sort((a, b) => a.signatory_layer - b.signatory_layer)
                                                    .map((layer) => (
                                                        <tr key={layer.id}>
                                                            <td>
                                                                <Badge bg="primary" className="fs-14">
                                                                    Layer {layer.signatory_layer}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">
                                                                            {layer.signatory_name || 'Not Assigned'}
                                                                        </div>
                                                                        {layer.signatory && (
                                                                            <small className="text-muted">
                                                                                ID: {layer.signatory}
                                                                            </small>
                                                                        )}
                                                                    </div>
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
                                                                        variant="outline-info"
                                                                        size="sm"
                                                                        onClick={() => handleShowModal('view', layer)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => handleShowModal('edit', layer)}
                                                                            disabled={submitting}
                                                                            title="Edit Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            onClick={() => deleteLayer(layer.id)}
                                                                            disabled={submitting}
                                                                            title="Delete Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-broken" />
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

                            <CardFooter>
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="text-muted">
                                        Showing {filteredLayers.length} of {signatoryLayers.length} layers
                                    </span>
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>

                {/* Layer Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:user-plus-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Signatory Layer' :
                                modalMode === 'edit' ? 'Edit Signatory Layer' : 'Layer Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.company_leave_policy}
                                            onChange={(e) => setFormData({ ...formData, company_leave_policy: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            required
                                        >
                                            <option value="">Select Policy</option>
                                            {leavePolicies.map(policy => (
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
                                            disabled={modalMode === 'view' || submitting}
                                            min="1"
                                            placeholder="e.g., 1, 2, 3..."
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
                                            onChange={(e) => setFormData({ ...formData, signatory_department: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                        >
                                            <option value="">Select Department</option>
                                            {departments.map(dept => (
                                                <option key={dept.id} value={dept.id}>
                                                    {dept.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Specific Signatory</Form.Label>
                                        <Form.Select
                                            value={formData.signatory}
                                            onChange={(e) => setFormData({ ...formData, signatory: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                        >
                                            <option value="">Select Employee</option>
                                            {employees.map(emp => (
                                                <option key={emp.employee_id} value={emp.employee_id}>
                                                    {emp.employee_first_name} {emp.employee_last_name} ({emp.employee_id})
                                                </option>
                                            ))}
                                        </Form.Select>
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
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            {modalMode === 'view' ? 'Close' : 'Cancel'}
                        </Button>
                        {modalMode !== 'view' && (
                            <Button
                                variant="primary"
                                onClick={handleSubmit}
                                disabled={submitting || !formData.company_leave_policy || !formData.signatory_layer}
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
                        )}
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;