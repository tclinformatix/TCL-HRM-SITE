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

const LeavePoliciesPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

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
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [policies, setPolicies] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit'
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
        include_holidays: false,
        allow_document_upload: false,    // ✅ NEW
        allow_previous_date: false,      // ✅ NEW
        terms_and_conditions: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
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
                setCompanies(data);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // ✅ FIXED: Fetch all policies without filtering - filter client-side instead
    const fetchPolicies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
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
            // console.error('Error fetching policies:', error);
            showAlert('Failed to load leave policies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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
            // console.error('Error creating policy:', error);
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
            // console.error('Error updating policy:', error);
            showAlert('Failed to update leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ FIXED: Improved delete function
    const deletePolicy = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete leave policies', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${selectedPolicy.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Leave policy deleted successfully', 'success');
                fetchPolicies();
                setShowDeleteModal(false);
                setSelectedPolicy(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete policy: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error deleting policy:', error);
            showAlert('Failed to delete leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ FIXED: Modal Handlers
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
                company: selectedCompany || '',
                is_department_lead_first_signatory: true,
                leave_type: '',
                leave_days_per_year: '',
                max_carry_forward_days: '',
                is_paid: true,
                requires_approval: true,
                include_holidays: false,
                allow_document_upload: false,
                allow_previous_date: false,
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
                include_holidays: policy.include_holidays,
                allow_document_upload: policy.allow_document_upload || false,
                allow_previous_date: policy.allow_previous_date || false,
                terms_and_conditions: policy.terms_and_conditions || ''
            });
        }

        setShowModal(true);
    };

    // ✅ NEW: View modal handler
    const handleViewClick = (policy) => {
        setSelectedPolicy(policy);
        setShowViewModal(true);
    };

    // ✅ NEW: Delete modal handler
    const handleDeleteClick = (policy) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete leave policies', 'warning');
            return;
        }
        setSelectedPolicy(policy);
        setShowDeleteModal(true);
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
            include_holidays: false,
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

    // ✅ NEW: Clear filters function
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    };

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchCompanies(), fetchPolicies()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchPolicies]);

    // ✅ FIXED: Client-side filtering using useMemo
    const filteredPolicies = useMemo(() => {
        return policies.filter(policy => {
            const matchesSearch = searchTerm === '' ||
                policy.leave_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                policy.terms_and_conditions?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = selectedCompany === '' ||
                policy.company?.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });
    }, [policies, searchTerm, selectedCompany]);

    // ✅ NEW: Pagination logic
    const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPolicies = filteredPolicies.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany]);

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
                                    <Col md={6}>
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredPolicies.length} of {policies.length} policies
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentPolicies.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Policies Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredPolicies.length === 0 && policies.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No leave policies have been created yet.'
                                            }
                                        </p>
                                        {filteredPolicies.length === 0 && policies.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : uiPermissions.canCreate && (
                                            <Button variant="primary" onClick={() => handleShowModal('create')}>
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Add Policy
                                            </Button>
                                        )}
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
                                                {currentPolicies.map((policy, idx) => (
                                                    <tr key={policy.id}>
                                                        <td>{startIndex + idx + 1}</td>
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
                                                                    variant="soft-info"
                                                                    onClick={() => handleViewClick(policy)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => handleShowModal('edit', policy)}
                                                                        disabled={submitting}
                                                                        title="Edit Policy"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(policy)}
                                                                        disabled={submitting}
                                                                        title="Delete Policy"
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredPolicies.length)} of {filteredPolicies.length} policies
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

                {/* Create/Edit Policy Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-add-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Leave Policy' : 'Edit Leave Policy'}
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
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.leave_type}
                                            onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                                            disabled={submitting}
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
                                            disabled={submitting}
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
                                            disabled={submitting}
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
                                            disabled={submitting}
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
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="is_department_lead_first_signatory"
                                            label="Department Lead is First Signatory"
                                            checked={formData.is_department_lead_first_signatory}
                                            onChange={(e) => setFormData({ ...formData, is_department_lead_first_signatory: e.target.checked })}
                                            disabled={submitting}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="include_holidays"
                                            label="Include Holidays"
                                            checked={formData.include_holidays}
                                            onChange={(e) => setFormData({ ...formData, include_holidays: e.target.checked })}
                                            disabled={submitting} />
                                    </Form.Group>
                                </Col>

                                {/* Allow Previous Date */}
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="switch"
                                            id="allow_previous_date"
                                            label="Allow Previous Date Selection"
                                            checked={formData.allow_previous_date}
                                            onChange={(e) => setFormData({ ...formData, allow_previous_date: e.target.checked })}
                                            disabled={modalMode === 'view'}
                                        />
                                        <Form.Text className="text-muted">
                                            If enabled, employees can select past dates when applying for leave
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                {/* Allow Document Upload */}
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="switch"
                                            id="allow_document_upload"
                                            label="Allow Document Upload"
                                            checked={formData.allow_document_upload}
                                            onChange={(e) => setFormData({ ...formData, allow_document_upload: e.target.checked })}
                                            disabled={modalMode === 'view'}
                                        />
                                        <Form.Text className="text-muted">
                                            If enabled, employees can upload supporting documents with their leave request
                                        </Form.Text>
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
                                    disabled={submitting}
                                    placeholder="Enter terms and conditions for this leave policy..."
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            Cancel
                        </Button>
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
                    </Modal.Footer>
                </Modal>

                {/* ✅ NEW: View Policy Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Policy Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPolicy && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Type</label>
                                            <p className="text-muted mb-0">{selectedPolicy.leave_type}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">
                                                {companies.find(c => c.id === selectedPolicy.company)?.name || 'Unknown'}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Days per Year</label>
                                            <p className="mb-0">
                                                <Badge bg="info">{selectedPolicy.leave_days_per_year} days</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Max Carry Forward Days</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary">{selectedPolicy.max_carry_forward_days} days</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Type</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_paid ? 'success' : 'warning'}>
                                                    {selectedPolicy.is_paid ? 'Paid' : 'Unpaid'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Requires Approval</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.requires_approval ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.requires_approval ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department Lead First</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_department_lead_first_signatory ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.is_department_lead_first_signatory ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Holidays Included</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.include_holidays ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.include_holidays ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Allow Previous Date</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.allow_previous_date ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.allow_previous_date ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Allow Document Upload</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.allow_document_upload ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.allow_document_upload ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Terms and Conditions</label>
                                    <p className="text-muted mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                        {selectedPolicy.terms_and_conditions || 'No terms and conditions specified'}
                                    </p>
                                </div>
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
                                    handleShowModal('edit', selectedPolicy);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Policy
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
                        {selectedPolicy && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this leave policy? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedPolicy.leave_type}</h6>
                                            <p className="text-muted mb-0">
                                                {companies.find(c => c.id === selectedPolicy.company)?.name || 'Unknown Company'}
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
                            onClick={deletePolicy}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Delete Policy
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeavePoliciesPage;