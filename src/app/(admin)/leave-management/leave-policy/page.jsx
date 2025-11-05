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

    // Form States - UPDATED with new fields
    const [formData, setFormData] = useState({
        company: '',
        is_department_lead_first_signatory: true,
        leave_type: '',
        leave_days_per_year: '',
        max_carry_forward_days: 0,
        is_paid: true,
        requires_approval: true,
        include_holidays: false,
        allow_document_upload: false,
        allow_previous_date: false,
        terms_and_conditions: '',
        // ✅ NEW: Earned Leave fields
        include_earned_leave: false,
        earned_leave_start_date: null,
        earned_leave_end_date: null,
        employee_eligibilty: null,  // Note: typo in backend model
        number_of_days: null,
        leave_earned_for_number_of_days: null,
        encashment_policy: 10,
        max_earned_leave_balance: 40,
        // ✅ NEW: Special Leave field
        is_special_leave: false,
        is_active: true  // ✅ ADD THIS LINE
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
            showAlert('Failed to load companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPolicies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all-active-inactive/`, {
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
                showAlert(`Failed to create policy: ${JSON.stringify(error)}`, 'danger');
            }
        } catch (error) {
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
                showAlert(`Failed to update policy: ${JSON.stringify(error)}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to update leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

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
            showAlert('Failed to delete leave policy', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Functions
    const handleShowModal = (mode, policy = null) => {
        setModalMode(mode);
        if (mode === 'edit' && policy) {
            setSelectedPolicy(policy);
            setFormData({
                company: policy.company || '',
                is_department_lead_first_signatory: policy.is_department_lead_first_signatory ?? true,
                leave_type: policy.leave_type || '',
                leave_days_per_year: policy.leave_days_per_year || '',
                max_carry_forward_days: policy.max_carry_forward_days || 0,
                is_paid: policy.is_paid ?? true,
                requires_approval: policy.requires_approval ?? true,
                include_holidays: policy.include_holidays ?? false,
                allow_document_upload: policy.allow_document_upload ?? false,
                allow_previous_date: policy.allow_previous_date ?? false,
                terms_and_conditions: policy.terms_and_conditions || '',
                // ✅ NEW: Earned Leave fields
                include_earned_leave: policy.include_earned_leave ?? false,
                earned_leave_start_date: policy.earned_leave_start_date || null,
                earned_leave_end_date: policy.earned_leave_end_date || null,
                employee_eligibilty: policy.employee_eligibilty || null,
                number_of_days: policy.number_of_days || null,
                leave_earned_for_number_of_days: policy.leave_earned_for_number_of_days || null,
                encashment_policy: policy.encashment_policy || 10,
                max_earned_leave_balance: policy.max_earned_leave_balance || 40,
                // ✅ NEW: Special Leave field
                is_special_leave: policy.is_special_leave ?? false,
                is_active: policy.is_active ?? true
            });
        } else {
            setSelectedPolicy(null);
            setFormData({
                company: '',
                is_department_lead_first_signatory: true,
                leave_type: '',
                leave_days_per_year: '',
                max_carry_forward_days: 0,
                is_paid: true,
                requires_approval: true,
                include_holidays: false,
                allow_document_upload: false,
                allow_previous_date: false,
                terms_and_conditions: '',
                include_earned_leave: false,
                earned_leave_start_date: null,
                earned_leave_end_date: null,
                employee_eligibilty: null,
                number_of_days: null,
                leave_earned_for_number_of_days: null,
                encashment_policy: 10,
                max_earned_leave_balance: 40,
                is_special_leave: false,
                is_active: true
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
            max_carry_forward_days: 0,
            is_paid: true,
            requires_approval: true,
            include_holidays: false,
            allow_document_upload: false,
            allow_previous_date: false,
            terms_and_conditions: '',
            include_earned_leave: false,
            earned_leave_start_date: null,
            earned_leave_end_date: null,
            employee_eligibilty: null,
            number_of_days: null,
            leave_earned_for_number_of_days: null,
            encashment_policy: 10,
            max_earned_leave_balance: 40,
            is_special_leave: false,
            is_active: true
        });
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        // If include_earned_leave is toggled
        if (name === 'include_earned_leave') {
            setFormData(prev => ({
                ...prev,
                include_earned_leave: checked,
                // Set to 0 when earned leave is enabled
                leave_days_per_year: checked ? 0 : prev.leave_days_per_year,
                max_carry_forward_days: checked ? 0 : prev.max_carry_forward_days
            }));
        } else if (name === 'is_special_leave') {
            setFormData(prev => ({
                ...prev,
                is_special_leave: checked,
                max_carry_forward_days: checked ? 0 : prev.max_carry_forward_days
            }))

        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value
            }));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (modalMode === 'create') {
            createPolicy();
        } else {
            updatePolicy();
        }
    };

    const handleViewPolicy = (policy) => {
        setSelectedPolicy(policy);
        setShowViewModal(true);
    };

    const handleDeleteClick = (policy) => {
        setSelectedPolicy(policy);
        setShowDeleteModal(true);
    };

    // Filtering Logic
    const filteredPolicies = useMemo(() => {
        let filtered = policies;

        if (selectedCompany) {
            filtered = filtered.filter(policy => policy.company === parseInt(selectedCompany));
        }

        if (searchTerm) {
            filtered = filtered.filter(policy =>
                policy.leave_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
                companies.find(c => c.id === policy.company)?.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return filtered;
    }, [policies, selectedCompany, searchTerm, companies]);

    // Pagination Logic
    const paginatedPolicies = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredPolicies.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredPolicies, currentPage, itemsPerPage]);

    const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);

    // Effects
    useEffect(() => {
        if (uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchCompanies(), fetchPolicies()]);
                setLoading(false);
            };
            loadData();
        }
    }, [uiPermissions.canView, fetchCompanies, fetchPolicies]);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCompany, searchTerm]);

    return (
        <PageAccessGuard featureName="leave-policy" requiredAction="view">
            <>
                <PageTitle title="Leave Policies" subName="Leave Management" />

                {/* Alert */}
                {alert.show && (
                    <Alert variant={alert.type} onClose={() => setAlert({ show: false, message: '', type: '' })} dismissible>
                        {alert.message}
                    </Alert>
                )}

                {/* Filter Card */}
                <Card className="mb-4">
                    <CardBody>
                        <Row className="g-3 align-items-end">
                            <Col md={4}>
                                <Form.Label>Filter by Company</Form.Label>
                                <Form.Select
                                    value={selectedCompany}
                                    onChange={(e) => setSelectedCompany(e.target.value)}
                                >
                                    <option value="">All Companies</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>{company.name}</option>
                                    ))}
                                </Form.Select>
                            </Col>
                            <Col md={4}>
                                <Form.Label>Search</Form.Label>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by leave type or company..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={4} className="text-end">
                                {uiPermissions.canCreate && (
                                    <Button
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Add New Policy
                                    </Button>
                                )}
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* Policies Card */}
                <Card>
                    <CardHeader>
                        <CardTitle as="h4">Leave Policies</CardTitle>
                    </CardHeader>
                    <CardBody>
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" />
                                <p className="mt-2">Loading policies...</p>
                            </div>
                        ) : filteredPolicies.length === 0 ? (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                <p className="text-muted">No leave policies found</p>
                                {uiPermissions.canCreate && (
                                    <Button
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create First Policy
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="table-responsive">
                                    <Table hover className="align-middle">
                                        <thead>
                                            <tr>
                                                <th>Company</th>
                                                <th>Leave Type</th>
                                                <th>Days/Year</th>
                                                <th>Type</th>
                                                <th>Status</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedPolicies.map((policy) => (
                                                <tr key={policy.id}>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:buildings-2-broken" className="text-primary" />
                                                            </div>
                                                            <div>
                                                                <h6 className="mb-0">
                                                                    {companies.find(c => c.id === policy.company)?.name || 'Unknown'}
                                                                </h6>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-semibold">{policy.leave_type}</span>
                                                            {policy.include_earned_leave && (
                                                                <Badge bg="info" className="mt-1 w-fit">Earned Leave</Badge>
                                                            )}
                                                            {policy.is_special_leave && (
                                                                <Badge bg="warning" className="mt-1 w-fit">Special Leave</Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="secondary">{policy.leave_days_per_year} days</Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={policy.is_paid ? 'success' : 'warning'}>
                                                            {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={policy.is_active ? 'success' : 'danger'}>
                                                            {policy.is_active ? 'Active' : 'Inactive'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-2">
                                                            <Button
                                                                variant="soft-info"
                                                                onClick={() => handleViewPolicy(policy)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </Button>
                                                            {uiPermissions.canUpdate && (
                                                                <Button
                                                                    variant="soft-primary"
                                                                    onClick={() => handleShowModal('edit', policy)}
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                                </Button>
                                                            )}
                                                            {uiPermissions.canDelete && (
                                                                <Button
                                                                    variant="soft-danger"
                                                                    onClick={() => handleDeleteClick(policy)}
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

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="d-flex justify-content-between align-items-center mt-3">
                                        <div className="text-muted">
                                            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredPolicies.length)} of {filteredPolicies.length} policies
                                        </div>
                                        <div className="d-flex gap-2">
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                disabled={currentPage === 1}
                                                onClick={() => setCurrentPage(prev => prev - 1)}
                                            >
                                                <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                            </Button>
                                            {[...Array(totalPages)].map((_, index) => (
                                                <Button
                                                    key={index}
                                                    variant={currentPage === index + 1 ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    onClick={() => setCurrentPage(index + 1)}
                                                >
                                                    {index + 1}
                                                </Button>
                                            ))}
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                disabled={currentPage === totalPages}
                                                onClick={() => setCurrentPage(prev => prev + 1)}
                                            >
                                                <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardBody>
                </Card>

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Form onSubmit={handleSubmit}>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon
                                    icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-2-broken'}
                                    className="me-2"
                                />
                                {modalMode === 'create' ? 'Create New Policy' : 'Edit Policy'}
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            required
                                            disabled={modalMode === 'edit'}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="leave_type"
                                            value={formData.leave_type}
                                            onChange={handleInputChange}
                                            placeholder="e.g., Annual Leave, Sick Leave"
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Days Per Year</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="leave_days_per_year"
                                            value={formData.leave_days_per_year}
                                            onChange={handleInputChange}
                                            min="0"
                                            disabled={formData.include_earned_leave}
                                        />
                                        {formData.include_earned_leave && (
                                            <Form.Text className="text-muted">
                                                Disabled for Earned Leave policies
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Max Carry Forward Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="max_carry_forward_days"
                                            value={formData.max_carry_forward_days}
                                            onChange={handleInputChange}
                                            min="0"
                                            disabled={formData.include_earned_leave || formData.is_special_leave}
                                        />
                                        {formData.include_earned_leave && (
                                            <Form.Text className="text-muted">
                                                Disabled for Earned Leave policies
                                            </Form.Text>
                                        )}
                                        {formData.is_special_leave && (
                                            <Form.Text className="text-muted">
                                                Disabled for Special Leave policies
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Boolean Options */}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_paid"
                                            label="Is Paid Leave"
                                            checked={formData.is_paid}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="requires_approval"
                                            label="Requires Approval"
                                            checked={formData.requires_approval}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_department_lead_first_signatory"
                                            label="Department Lead First Signatory"
                                            checked={formData.is_department_lead_first_signatory}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="include_holidays"
                                            label="Include Holidays in Leave Count"
                                            checked={formData.include_holidays}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="allow_document_upload"
                                            label="Allow Document Upload"
                                            checked={formData.allow_document_upload}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="allow_previous_date"
                                            label="Allow Previous Date Selection"
                                            checked={formData.allow_previous_date}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            label="Is Active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                        />
                                        <Form.Text className="text-muted">
                                            Inactive policies will not be available for selection
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* ✅ NEW: Special Leave & Earned Leave Toggles */}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_special_leave"
                                            label="Is Special Leave"
                                            checked={formData.is_special_leave}
                                            onChange={handleInputChange}
                                            disabled={formData.include_earned_leave}
                                        />
                                        <Form.Text className="text-muted">
                                            Cannot be enabled with Earned Leave
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="include_earned_leave"
                                            label="Include Earned Leave"
                                            checked={formData.include_earned_leave}
                                            onChange={handleInputChange}
                                            disabled={formData.is_special_leave}
                                        />
                                        <Form.Text className="text-muted">
                                            Cannot be enabled with Special Leave
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* ✅ NEW: Earned Leave Fields - Conditional Display */}
                            {formData.include_earned_leave && (
                                <Card className="mb-3 border-info">
                                    <CardHeader className="bg-info bg-opacity-10">
                                        <h6 className="mb-0 text-info">
                                            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                            Earned Leave Configuration
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Earned Leave Start Date <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        name="earned_leave_start_date"
                                                        value={formData.earned_leave_start_date}
                                                        onChange={handleInputChange}
                                                        required={formData.include_earned_leave}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Earned Leave End Date <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        name="earned_leave_end_date"
                                                        value={formData.earned_leave_end_date}
                                                        onChange={handleInputChange}
                                                        required={formData.include_earned_leave}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Employee Eligibility (Years)</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="employee_eligibilty"
                                                        value={formData.employee_eligibilty}
                                                        onChange={handleInputChange}
                                                        placeholder="Years after joining"
                                                        min="0"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Years after joining date for leave to be effective
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Work Days Required</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="number_of_days"
                                                        value={formData.number_of_days}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        placeholder="e.g., 18"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of days employee must work (present + late) to earn leave days
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Number of Earned Leave Days</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="leave_earned_for_number_of_days"
                                                        value={formData.leave_earned_for_number_of_days}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        placeholder="e.g., 1"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of Leave days earned after working required days
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Encashment Policy (Max Days)</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="encashment_policy"
                                                        value={formData.encashment_policy}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Maximum encashment days allowed
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Max Earned Leave Balance</Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        name="max_earned_leave_balance"
                                                        value={formData.max_earned_leave_balance}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Terms and Conditions</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="terms_and_conditions"
                                    value={formData.terms_and_conditions}
                                    onChange={handleInputChange}
                                    placeholder="Enter terms and conditions for this leave policy"
                                />
                            </Form.Group>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={handleCloseModal}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon
                                            icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:floppy-disk-broken'}
                                            className="me-1"
                                        />
                                        {modalMode === 'create' ? 'Create Policy' : 'Update Policy'}
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Policy Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedPolicy && (
                            <div>
                                <div className="mb-4 p-3 bg-light rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-lg bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:document-broken" className="text-primary fs-24" />
                                        </div>
                                        <div>
                                            <h5 className="mb-1">{selectedPolicy.leave_type}</h5>
                                            <p className="text-muted mb-0">
                                                {companies.find(c => c.id === selectedPolicy.company)?.name || 'Unknown Company'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Days Per Year</label>
                                            <p className="mb-0">
                                                <Badge bg="secondary">{selectedPolicy.leave_days_per_year} days</Badge>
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

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_active ? 'success' : 'danger'}>
                                                    {selectedPolicy.is_active ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {/* ✅ NEW: Special Leave & Earned Leave Display */}
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Special Leave</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_special_leave ? 'warning' : 'secondary'}>
                                                    {selectedPolicy.is_special_leave ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Earned Leave</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.include_earned_leave ? 'info' : 'secondary'}>
                                                    {selectedPolicy.include_earned_leave ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {/* ✅ NEW: Earned Leave Details - Conditional Display */}
                                {selectedPolicy.include_earned_leave && (
                                    <Card className="mb-3 border-info">
                                        <CardHeader className="bg-info bg-opacity-10">
                                            <h6 className="mb-0 text-info">
                                                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                Earned Leave Details
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Start Date</label>
                                                        <p className="mb-0">{selectedPolicy.earned_leave_start_date || 'Not set'}</p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">End Date</label>
                                                        <p className="mb-0">{selectedPolicy.earned_leave_end_date || 'Not set'}</p>
                                                    </div>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Employee Eligibility</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.employee_eligibilty || 0} years
                                                            </Badge>
                                                        </p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Work Days Required</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.number_of_days || 0} days
                                                            </Badge>
                                                        </p>
                                                        <small className="text-muted">Days to work before earning leave</small>
                                                    </div>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Leave Earned For</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.leave_earned_for_number_of_days || 0} days
                                                            </Badge>
                                                        </p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Earned Leave Days Granted</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.leave_earned_for_number_of_days || 0} days
                                                            </Badge>
                                                        </p>
                                                        <small className="text-muted">Leave days earned after working</small>
                                                    </div>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Max Earned Leave Balance</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.max_earned_leave_balance || 40} days
                                                            </Badge>
                                                        </p>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>
                                )}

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

                {/* Delete Confirmation Modal */}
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