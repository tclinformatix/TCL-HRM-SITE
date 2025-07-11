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

const LeavePoliciesPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Hook for leave-policy permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-policy', ['view', 'create', 'update', 'delete']);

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
    const [companies, setCompanies] = useState([]);
    const [policies, setPolicies] = useState([]);
    const [filteredPolicies, setFilteredPolicies] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedPolicy, setSelectedPolicy] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company: '',
        is_department_lead_first_signatory: true,
        leave_type: '',
        leave_days_per_year: '',
        max_carry_forward_days: '',
        is_paid: true,
        requires_approval: true,
        terms_and_conditions: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // API Functions
    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
                if (data.length > 0) {
                    setSelectedCompany(data[0].id.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
        }
    };

    const fetchPolicies = async () => {
        try {
            const params = new URLSearchParams();
            if (selectedCompany) {
                params.append('company_id', selectedCompany);
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setPolicies(data);
            }
        } catch (error) {
            console.error('Error fetching policies:', error);
            showAlert('Failed to load leave policies', 'danger');
        }
    };

    const createPolicy = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave policies', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave policy created successfully', 'success');
                fetchPolicies();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create policy: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error creating policy:', error);
            showAlert('Failed to create leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updatePolicy = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave policies', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${selectedPolicy.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave policy updated successfully', 'success');
                fetchPolicies();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update policy: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error updating policy:', error);
            showAlert('Failed to update leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deletePolicy = async (policyId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete leave policies', 'warning');
            return;
        }

        if (!confirm('Are you sure you want to delete this leave policy?')) {
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Leave policy deleted successfully', 'success');
                fetchPolicies();
            } else {
                const error = await response.json();
                showAlert(`Failed to delete policy: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error deleting policy:', error);
            showAlert('Failed to delete leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowModal = (mode, policy = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave policies', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave policies', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedPolicy(policy);

        if (mode === 'create') {
            setFormData({
                company: selectedCompany,
                is_department_lead_first_signatory: true,
                leave_type: '',
                leave_days_per_year: '',
                max_carry_forward_days: '',
                is_paid: true,
                requires_approval: true,
                terms_and_conditions: ''
            });
        } else if (policy) {
            setFormData({
                company: policy.company,
                is_department_lead_first_signatory: policy.is_department_lead_first_signatory,
                leave_type: policy.leave_type,
                leave_days_per_year: policy.leave_days_per_year,
                max_carry_forward_days: policy.max_carry_forward_days,
                is_paid: policy.is_paid,
                requires_approval: policy.requires_approval,
                terms_and_conditions: policy.terms_and_conditions || ''
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedPolicy(null);
        setFormData({
            company: '',
            is_department_lead_first_signatory: true,
            leave_type: '',
            leave_days_per_year: '',
            max_carry_forward_days: '',
            is_paid: true,
            requires_approval: true,
            terms_and_conditions: ''
        });
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createPolicy();
        } else if (modalMode === 'edit') {
            updatePolicy();
        }
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await fetchCompanies();
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Load policies when company changes
    useEffect(() => {
        if (selectedCompany && uiPermissions.canView) {
            fetchPolicies();
        }
    }, [selectedCompany, uiPermissions.canView]);

    // Filter policies
    useEffect(() => {
        let filtered = policies;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(policy =>
                policy.leave_type?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredPolicies(filtered);
    }, [policies, searchTerm]);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Policies" />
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
                <PageTitle subName="Leave Management" title="Leave Policies" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading leave policies...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-policy" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Policies" />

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
                                        Leave Policies Management
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => handleShowModal('create')}
                                            disabled={submitting}
                                        >
                                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                            Add Policy
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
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
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by leave type..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {filteredPolicies.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Policies Found</h5>
                                        <p className="text-muted">
                                            {policies.length === 0 ?
                                                'No leave policies have been created yet.' :
                                                'No policies match your current search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Leave Type</th>
                                                    <th>Company</th>
                                                    <th>Days per Year</th>
                                                    <th>Carry Forward</th>
                                                    <th>Type</th>
                                                    <th>Approval Required</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredPolicies.map((policy, idx) => (
                                                    <tr key={policy.id}>
                                                        <td>{idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{policy.leave_type}</div>
                                                        </td>
                                                        <td>
                                                            <div className="text-muted">
                                                                {companies.find(c => c.id === policy.company)?.name || 'Unknown'}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info">{policy.leave_days_per_year} days</Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="secondary">{policy.max_carry_forward_days} days</Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={policy.is_paid ? 'success' : 'warning'}>
                                                                {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={policy.requires_approval ? 'primary' : 'secondary'}>
                                                                {policy.requires_approval ? 'Yes' : 'No'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="outline-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowModal('view', policy)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => handleShowModal('edit', policy)}
                                                                        disabled={submitting}
                                                                        title="Edit Policy"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="outline-danger"
                                                                        size="sm"
                                                                        onClick={() => deletePolicy(policy.id)}
                                                                        disabled={submitting}
                                                                        title="Delete Policy"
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
                                        Showing {filteredPolicies.length} of {policies.length} policies
                                    </span>
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>

                {/* Policy Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-add-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Leave Policy' :
                                modalMode === 'edit' ? 'Edit Leave Policy' : 'Policy Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.company}
                                            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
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
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.leave_type}
                                            onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            placeholder="e.g., Annual Leave, Sick Leave"
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Days per Year <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.leave_days_per_year}
                                            onChange={(e) => setFormData({ ...formData, leave_days_per_year: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            min="0"
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Max Carry Forward Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.max_carry_forward_days}
                                            onChange={(e) => setFormData({ ...formData, max_carry_forward_days: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            min="0"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="is_paid"
                                            label="Is Paid Leave"
                                            checked={formData.is_paid}
                                            onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                                            disabled={modalMode === 'view' || submitting}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="requires_approval"
                                            label="Requires Approval"
                                            checked={formData.requires_approval}
                                            onChange={(e) => setFormData({ ...formData, requires_approval: e.target.checked })}
                                            disabled={modalMode === 'view' || submitting}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="is_department_lead_first_signatory"
                                            label="Department Lead is First Signatory"
                                            checked={formData.is_department_lead_first_signatory}
                                            onChange={(e) => setFormData({ ...formData, is_department_lead_first_signatory: e.target.checked })}
                                            disabled={modalMode === 'view' || submitting}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Label>Terms and Conditions</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={4}
                                    value={formData.terms_and_conditions}
                                    onChange={(e) => setFormData({ ...formData, terms_and_conditions: e.target.value })}
                                    disabled={modalMode === 'view' || submitting}
                                    placeholder="Enter terms and conditions for this leave policy..."
                                />
                            </Form.Group>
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
                                disabled={submitting || !formData.company || !formData.leave_type}
                            >
                                {submitting ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-1" />
                                        {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        {modalMode === 'create' ? 'Create Policy' : 'Update Policy'}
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

export default LeavePoliciesPage;