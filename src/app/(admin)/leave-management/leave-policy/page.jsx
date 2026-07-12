'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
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
        is_line_manager_first_signatory: false,
        skip_line_manager_if_in_signatory: false,
        skip_department_lead_if_in_signatory: false,
        leave_type: '',
        leave_days_per_year: 0,
        max_carry_forward_days: 0,
        is_paid: true,
        include_holidays: false,
        allow_document_upload: false,
        allow_previous_date: false,
        terms_and_conditions: '',
        // Earned Leave fields
        include_earned_leave: false,
        employee_eligibilty: null,
        encashment_requests_per_year: 2,
        number_of_days: null,
        leave_earned_for_number_of_days: null,
        encashment_policy: 10,
        max_earned_leave_balance: null,  // Changed from 40 to null
        // Special Leave field
        is_special_leave: false,
        is_active: true
    });

    // Alert State
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});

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

    const validateForm = () => {
        // Check if max_earned_leave_balance is zero
        if (formData.include_earned_leave && formData.max_earned_leave_balance === 0) {
            showAlert('Max earned leave balance cannot be zero. Leave it empty for no limit or enter a positive number.', 'danger');
            return false;
        }

        // Add other validations as needed
        if (formData.include_earned_leave && formData.is_special_leave) {
            showAlert('Cannot set both earned leave and special leave together', 'danger');
            return false;
        }

        return true;
    };

    const createPolicy = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave policies', 'warning');
            return;
        }

        // Validate form
        if (!validateForm()) {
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

        // Validate form
        if (!validateForm()) {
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
                is_line_manager_first_signatory: policy.is_line_manager_first_signatory ?? false,
                skip_line_manager_if_in_signatory: policy.skip_line_manager_if_in_signatory ?? false,
                skip_department_lead_if_in_signatory: policy.skip_department_lead_if_in_signatory ?? false,
                leave_type: policy.leave_type || '',
                leave_days_per_year: policy.leave_days_per_year || 0,
                max_carry_forward_days: policy.max_carry_forward_days || 0,
                is_paid: policy.is_paid ?? true,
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
                max_earned_leave_balance: policy.max_earned_leave_balance || null,
                // ✅ NEW: Special Leave field
                is_special_leave: policy.is_special_leave ?? false,
                is_active: policy.is_active ?? true
            });
        } else {
            setSelectedPolicy(null);
            setFormData({
                company: '',
                is_department_lead_first_signatory: true,
                is_line_manager_first_signatory: false,
                skip_line_manager_if_in_signatory: false,
                skip_department_lead_if_in_signatory: false,
                leave_type: '',
                leave_days_per_year: 0,
                max_carry_forward_days: 0,
                is_paid: true,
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
                max_earned_leave_balance: null,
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
            is_line_manager_first_signatory: false,
            skip_line_manager_if_in_signatory: false,
            skip_department_lead_if_in_signatory: false,
            leave_type: '',
            leave_days_per_year: 0,
            max_carry_forward_days: 0,
            is_paid: true,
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
            max_earned_leave_balance: null,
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
        } else if (name === 'is_line_manager_first_signatory') {
            setFormData(prev => ({
                ...prev,
                is_line_manager_first_signatory: checked,
                skip_line_manager_if_in_signatory: checked ? prev.skip_line_manager_if_in_signatory : false
            }));
        } else if (name === 'is_department_lead_first_signatory') {
            setFormData(prev => ({
                ...prev,
                is_department_lead_first_signatory: checked,
                skip_department_lead_if_in_signatory: checked ? prev.skip_department_lead_if_in_signatory : false
            }));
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
                    <Alert variant={alert.type} onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})} dismissible>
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
                                    <AppButton
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Add New Policy
                                    </AppButton>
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
                                    <AppButton
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create First Policy
                                    </AppButton>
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
                                                            <AppButton
                                                                variant="soft-info"
                                                                onClick={() => handleViewPolicy(policy)}
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>
                                                            {uiPermissions.canUpdate && (
                                                                <AppButton
                                                                    variant="soft-primary"
                                                                    onClick={() => handleShowModal('edit', policy)}
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                                </AppButton>
                                                            )}
                                                            {uiPermissions.canDelete && (
                                                                <AppButton
                                                                    variant="soft-danger"
                                                                    onClick={() => handleDeleteClick(policy)}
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

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="d-flex justify-content-between align-items-center mt-3">
                                        <div className="text-muted">
                                            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredPolicies.length)} of {filteredPolicies.length} policies
                                        </div>
                                        <div className="d-flex gap-2">
                                            <AppButton
                                                variant="outline-primary"
                                                size="sm"
                                                disabled={currentPage === 1}
                                                onClick={() => setCurrentPage(prev => prev - 1)}
                                            >
                                                <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                            </AppButton>
                                            {[...Array(totalPages)].map((_, index) => (
                                                <AppButton
                                                    key={index}
                                                    variant={currentPage === index + 1 ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    onClick={() => setCurrentPage(index + 1)}
                                                >
                                                    {index + 1}
                                                </AppButton>
                                            ))}
                                            <AppButton
                                                variant="outline-primary"
                                                size="sm"
                                                disabled={currentPage === totalPages}
                                                onClick={() => setCurrentPage(prev => prev + 1)}
                                            >
                                                <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                            </AppButton>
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
                                            name="is_active"
                                            label="Is Active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            {/* Approval Workflow Configuration */}
                            <Card className="border border-primary mb-3">
                                <CardHeader className="bg-primary bg-opacity-10">
                                    <CardTitle className="mb-0 text-primary">
                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                        Approval Workflow Configuration
                                    </CardTitle>
                                    <small className="text-muted">Configure the approval hierarchy for leave requests</small>
                                </CardHeader>
                                <CardBody>
                                    {/* Step 1: Line Manager */}
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center mb-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                <span className="fw-bold text-primary">1</span>
                                            </div>
                                            <div className="flex-grow-1">
                                                <h6 className="mb-1">Line Manager Approval</h6>
                                                <p className="text-muted mb-0 small">First level of approval in the hierarchy</p>
                                            </div>
                                        </div>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_line_manager_first_signatory"
                                                        label="Include Line Manager in Approval Flow"
                                                        checked={formData.is_line_manager_first_signatory}
                                                        onChange={handleInputChange}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Enable if leave requests should go to line manager first
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            {formData.is_line_manager_first_signatory && (
                                                <Col md={6}>
                                                    <div className="bg-light p-3 rounded border border-warning">
                                                        <Form.Group className="mb-0">
                                                            <Form.Check
                                                                type="checkbox"
                                                                name="skip_line_manager_if_in_signatory"
                                                                label={
                                                                    <span>
                                                                        <IconifyIcon icon="solar:skip-next-broken" className="me-1 text-warning" />
                                                                        Skip if Line Manager is also a Signatory
                                                                    </span>
                                                                }
                                                                checked={formData.skip_line_manager_if_in_signatory}
                                                                onChange={handleInputChange}
                                                            />
                                                            <Form.Text className="text-muted">
                                                                Avoid duplicate approval when line manager is in signatory list
                                                            </Form.Text>
                                                        </Form.Group>
                                                    </div>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>

                                    {/* Visual Flow Arrow */}
                                    {formData.is_line_manager_first_signatory && (
                                        <div className="text-center mb-4">
                                            <IconifyIcon icon="solar:arrow-down-broken" className="fs-24 text-muted" />
                                        </div>
                                    )}

                                    {/* Step 2: Department Lead */}
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center mb-3">
                                            <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                <span className="fw-bold text-success">2</span>
                                            </div>
                                            <div className="flex-grow-1">
                                                <h6 className="mb-1">Department Lead Approval</h6>
                                                <p className="text-muted mb-0 small">Second level of approval in the hierarchy</p>
                                            </div>
                                        </div>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Check
                                                        type="checkbox"
                                                        name="is_department_lead_first_signatory"
                                                        label="Include Department Lead in Approval Flow"
                                                        checked={formData.is_department_lead_first_signatory}
                                                        onChange={handleInputChange}
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Enable if leave requests should go to department lead
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            {formData.is_department_lead_first_signatory && (
                                                <Col md={6}>
                                                    <div className="bg-light p-3 rounded border border-warning">
                                                        <Form.Group className="mb-0">
                                                            <Form.Check
                                                                type="checkbox"
                                                                name="skip_department_lead_if_in_signatory"
                                                                label={
                                                                    <span>
                                                                        <IconifyIcon icon="solar:skip-next-broken" className="me-1 text-warning" />
                                                                        Skip if Department Lead is also a Signatory
                                                                    </span>
                                                                }
                                                                checked={formData.skip_department_lead_if_in_signatory}
                                                                onChange={handleInputChange}
                                                            />
                                                            <Form.Text className="text-muted">
                                                                Avoid duplicate approval when dept lead is in signatory list
                                                            </Form.Text>
                                                        </Form.Group>
                                                    </div>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>

                                    {/* Visual Flow Arrow */}
                                    {formData.is_department_lead_first_signatory && (
                                        <div className="text-center mb-4">
                                            <IconifyIcon icon="solar:arrow-down-broken" className="fs-24 text-muted" />
                                        </div>
                                    )}

                                    {/* Step 3: Signatory */}
                                    <div className="mb-0">
                                        <div className="d-flex align-items-center mb-3">
                                            <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                <span className="fw-bold text-info">3</span>
                                            </div>
                                            <div className="flex-grow-1">
                                                <h6 className="mb-1">Signatories Approval</h6>
                                                <p className="text-muted mb-0 small">Final approval from designated signatories</p>
                                            </div>
                                        </div>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex align-items-center">
                                                <IconifyIcon icon="solar:check-circle-broken" className="fs-24 text-info me-3" />
                                                <div>
                                                    <p className="mb-1 fw-semibold">Signatory approval is always required</p>
                                                    <p className="text-muted mb-0 small">
                                                        Final approval will be obtained from the designated signatories configured in the system
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Approval Flow Summary */}
                                    {(formData.is_line_manager_first_signatory || formData.is_department_lead_first_signatory) && (
                                        <div className="mt-4 p-3 bg-success bg-opacity-10 rounded border border-success">
                                            <h6 className="text-success mb-2">
                                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                                                Approval Flow Summary
                                            </h6>
                                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                                <Badge bg="primary" className="px-3 py-2">
                                                    Employee Request
                                                </Badge>
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />

                                                {formData.is_line_manager_first_signatory && (
                                                    <>
                                                        <Badge bg="primary" className="px-3 py-2">
                                                            Line Manager
                                                            {formData.skip_line_manager_if_in_signatory && (
                                                                <IconifyIcon icon="solar:skip-next-broken" className="ms-1" />
                                                            )}
                                                        </Badge>
                                                        <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                    </>
                                                )}

                                                {formData.is_department_lead_first_signatory && (
                                                    <>
                                                        <Badge bg="success" className="px-3 py-2">
                                                            Department Lead
                                                            {formData.skip_department_lead_if_in_signatory && (
                                                                <IconifyIcon icon="solar:skip-next-broken" className="ms-1" />
                                                            )}
                                                        </Badge>
                                                        <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                    </>
                                                )}

                                                <Badge bg="info" className="px-3 py-2">
                                                    Signatories
                                                </Badge>
                                                <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                <Badge bg="success" className="px-3 py-2">
                                                    Approved ✓
                                                </Badge>
                                            </div>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>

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
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            name="include_holidays"
                                            label="Include Holidays"
                                            checked={formData.include_holidays}
                                            onChange={handleInputChange}
                                        />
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

                            {/* Earned Leave Configuration */}
                            {formData.include_earned_leave && (
                                <Card className="border border-info mb-3">
                                    <CardHeader className="bg-info bg-opacity-10">
                                        <CardTitle className="mb-0 text-info">
                                            <IconifyIcon icon="solar:star-bold" className="me-2" />
                                            Earned Leave Configuration
                                        </CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Employee Eligibility (Months) <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="0"
                                                        value={formData.employee_eligibilty || ''}
                                                        onChange={(e) => setFormData({
 ...formData,
employee_eligibilty: parseInt(e.target.value) || null 
})}
                                                        placeholder="Months after joining"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of months after joining date for leave to be effective
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Encashment Requests Per Year <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="1"
                                                        value={formData.encashment_requests_per_year || 2}
                                                        onChange={(e) => setFormData({
 ...formData,
encashment_requests_per_year: parseInt(e.target.value) || 2 
})}
                                                        placeholder="Number of requests"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of encashment requests employee can take in a year
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Number of Days to Work <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="0"
                                                        value={formData.number_of_days || ''}
                                                        onChange={(e) => setFormData({
 ...formData,
number_of_days: parseInt(e.target.value) || null 
})}
                                                        placeholder="Days to work"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Number of days to work before earning leave
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Leave Earned For (Days) <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="0"
                                                        value={formData.leave_earned_for_number_of_days || ''}
                                                        onChange={(e) => setFormData({
 ...formData,
leave_earned_for_number_of_days: parseInt(e.target.value) || null 
})}
                                                        placeholder="Days earned"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Leave days earned after working the specified days
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Encashment Policy (%) <span className="text-danger">*</span>
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max="100"
                                                        value={formData.encashment_policy || ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value;
                                                            if (value === '' || value === null) {
                                                                setFormData({
 ...formData,
encashment_policy: 10 
});
                                                            } else {
                                                                const numValue = parseFloat(value);
                                                                // Round to 2 decimal places
                                                                const roundedValue = Math.round(numValue * 100) / 100;
                                                                setFormData({
 ...formData,
encashment_policy: roundedValue 
});
                                                            }
                                                        }}
                                                        onBlur={(e) => {
                                                            // Format to 2 decimal places on blur
                                                            const value = parseFloat(e.target.value);
                                                            if (!isNaN(value)) {
                                                                setFormData({
                                                                    ...formData,
                                                                    encashment_policy: parseFloat(value.toFixed(2))
                                                                });
                                                            }
                                                        }}
                                                        placeholder="e.g., 10.50"
                                                    />
                                                    <Form.Text className="text-muted">
                                                        Percentage for leave encashment (up to 2 decimal places)
                                                    </Form.Text>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Max Earned Leave Balance (Days)
                                                    </Form.Label>
                                                    <Form.Control
                                                        type="number"
                                                        min="1"
                                                        value={formData.max_earned_leave_balance || ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value;
                                                            if (value === '' || value === null) {
                                                                setFormData({
 ...formData,
max_earned_leave_balance: null 
});
                                                            } else {
                                                                const numValue = parseInt(value);
                                                                if (numValue > 0) {
                                                                    setFormData({
 ...formData,
max_earned_leave_balance: numValue 
});
                                                                }
                                                            }
                                                        }}
                                                        placeholder="Leave empty for no limit"
                                                        isInvalid={formData.max_earned_leave_balance === 0}
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        Maximum balance cannot be zero. Leave empty for no limit or enter a positive number.
                                                    </Form.Control.Feedback>
                                                    <Form.Text className="text-muted">
                                                        Maximum earned leave days that can be accumulated (optional, leave empty for no limit)
                                                    </Form.Text>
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
                            <AppButton variant="secondary" onClick={handleCloseModal}>
                                Cancel
                            </AppButton>
                            <AppButton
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
                            </AppButton>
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
                                </Row>
                                {/* Approval Workflow Display */}
                                {selectedPolicy.requires_approval && (
                                    <Card className="border border-primary mb-3">
                                        <CardHeader className="bg-primary bg-opacity-10">
                                            <CardTitle className="mb-0 text-primary">
                                                <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                                Approval Workflow Configuration
                                            </CardTitle>
                                        </CardHeader>
                                        <CardBody>
                                            {/* Step 1: Line Manager */}
                                            {selectedPolicy.is_line_manager_first_signatory && (
                                                <>
                                                    <div className="mb-4">
                                                        <div className="d-flex align-items-center mb-3">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                <span className="fw-bold text-primary">1</span>
                                                            </div>
                                                            <div className="flex-grow-1">
                                                                <h6 className="mb-1">
                                                                    Line Manager Approval
                                                                    <Badge bg="success" className="ms-2">Active</Badge>
                                                                </h6>
                                                                <p className="text-muted mb-0 small">First level of approval in the hierarchy</p>
                                                            </div>
                                                        </div>
                                                        {selectedPolicy.skip_line_manager_if_in_signatory && (
                                                            <div className="bg-warning bg-opacity-10 p-3 rounded border border-warning">
                                                                <div className="d-flex align-items-center">
                                                                    <IconifyIcon icon="solar:skip-next-broken" className="fs-20 text-warning me-2" />
                                                                    <div>
                                                                        <p className="mb-0 fw-semibold text-warning">Skip Enabled</p>
                                                                        <p className="mb-0 small text-muted">
                                                                            Line Manager approval will be skipped if they are also in the signatory list
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="text-center mb-4">
                                                        <IconifyIcon icon="solar:arrow-down-broken" className="fs-24 text-muted" />
                                                    </div>
                                                </>
                                            )}

                                            {/* Step 2: Department Lead */}
                                            {selectedPolicy.is_department_lead_first_signatory && (
                                                <>
                                                    <div className="mb-4">
                                                        <div className="d-flex align-items-center mb-3">
                                                            <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                                <span className="fw-bold text-success">
                                                                    {selectedPolicy.is_line_manager_first_signatory ? '2' : '1'}
                                                                </span>
                                                            </div>
                                                            <div className="flex-grow-1">
                                                                <h6 className="mb-1">
                                                                    Department Lead Approval
                                                                    <Badge bg="success" className="ms-2">Active</Badge>
                                                                </h6>
                                                                <p className="text-muted mb-0 small">
                                                                    {selectedPolicy.is_line_manager_first_signatory
                                                                        ? 'Second level of approval in the hierarchy'
                                                                        : 'First level of approval in the hierarchy'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {selectedPolicy.skip_department_lead_if_in_signatory && (
                                                            <div className="bg-warning bg-opacity-10 p-3 rounded border border-warning">
                                                                <div className="d-flex align-items-center">
                                                                    <IconifyIcon icon="solar:skip-next-broken" className="fs-20 text-warning me-2" />
                                                                    <div>
                                                                        <p className="mb-0 fw-semibold text-warning">Skip Enabled</p>
                                                                        <p className="mb-0 small text-muted">
                                                                            Department Lead approval will be skipped if they are also in the signatory list
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="text-center mb-4">
                                                        <IconifyIcon icon="solar:arrow-down-broken" className="fs-24 text-muted" />
                                                    </div>
                                                </>
                                            )}

                                            {/* Step 3: Signatory */}
                                            <div className="mb-3">
                                                <div className="d-flex align-items-center mb-3">
                                                    <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3">
                                                        <span className="fw-bold text-info">
                                                            {selectedPolicy.is_line_manager_first_signatory && selectedPolicy.is_department_lead_first_signatory
                                                                ? '3'
                                                                : (selectedPolicy.is_line_manager_first_signatory || selectedPolicy.is_department_lead_first_signatory
                                                                    ? '2'
                                                                    : '1')}
                                                        </span>
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <h6 className="mb-1">
                                                            Signatories Approval
                                                            <Badge bg="success" className="ms-2">Active</Badge>
                                                        </h6>
                                                        <p className="text-muted mb-0 small">Final approval from designated signatories</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Approval Flow Summary */}
                                            <div className="mt-4 p-3 bg-success bg-opacity-10 rounded border border-success">
                                                <h6 className="text-success mb-3">
                                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                                                    Complete Approval Flow
                                                </h6>
                                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                                    <Badge bg="primary" className="px-3 py-2">
                                                        Employee Request
                                                    </Badge>
                                                    <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />

                                                    {selectedPolicy.is_line_manager_first_signatory && (
                                                        <>
                                                            <Badge bg="primary" className="px-3 py-2">
                                                                Line Manager
                                                                {selectedPolicy.skip_line_manager_if_in_signatory && (
                                                                    <IconifyIcon icon="solar:skip-next-broken" className="ms-1" />
                                                                )}
                                                            </Badge>
                                                            <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                        </>
                                                    )}

                                                    {selectedPolicy.is_department_lead_first_signatory && (
                                                        <>
                                                            <Badge bg="success" className="px-3 py-2">
                                                                Department Lead
                                                                {selectedPolicy.skip_department_lead_if_in_signatory && (
                                                                    <IconifyIcon icon="solar:skip-next-broken" className="ms-1" />
                                                                )}
                                                            </Badge>
                                                            <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                        </>
                                                    )}

                                                    <Badge bg="info" className="px-3 py-2">
                                                        Signatories
                                                    </Badge>
                                                    <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                                                    <Badge bg="success" className="px-3 py-2">
                                                        Approved ✓
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* No Approval Flow Message */}
                                            {!selectedPolicy.is_line_manager_first_signatory &&
                                                !selectedPolicy.is_department_lead_first_signatory && (
                                                    <div className="alert alert-info mb-0">
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:info-circle-broken" className="fs-24 me-3" />
                                                            <div>
                                                                <p className="mb-0 fw-semibold">Direct Signatory Approval</p>
                                                                <p className="mb-0 small">
                                                                    Leave requests go directly to final signatories without intermediate approvals
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                        </CardBody>
                                    </Card>
                                )}
                                <Row>
                                    {/* <Col md={6}>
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
                                            <label className="form-label fw-semibold">Line Manager First</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.is_line_manager_first_signatory ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.is_line_manager_first_signatory ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Skip Line Manager If In Signatory</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.skip_line_manager_if_in_signatory ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.skip_line_manager_if_in_signatory ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Skip Department Lead If In Signatory</label>
                                            <p className="mb-0">
                                                <Badge bg={selectedPolicy.skip_department_lead_if_in_signatory ? 'primary' : 'secondary'}>
                                                    {selectedPolicy.skip_department_lead_if_in_signatory ? 'Yes' : 'No'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col> */}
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

                                {selectedPolicy.include_earned_leave && (
                                    <Card className="border border-info mb-3">
                                        <CardHeader className="bg-info bg-opacity-10">
                                            <CardTitle className="mb-0 text-info">
                                                <IconifyIcon icon="solar:star-bold" className="me-2" />
                                                Earned Leave Details
                                            </CardTitle>
                                        </CardHeader>
                                        <CardBody>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Employee Eligibility</label>
                                                        <p className="mb-0">
                                                            <Badge bg="secondary">
                                                                {selectedPolicy.employee_eligibilty || 0} months
                                                            </Badge>
                                                        </p>
                                                        <small className="text-muted">Years after joining date</small>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Encashment Requests Per Year</label>
                                                        <p className="mb-0">
                                                            <Badge bg="info">
                                                                {selectedPolicy.encashment_requests_per_year || 2} requests
                                                            </Badge>
                                                        </p>
                                                    </div>
                                                </Col>
                                            </Row>
                                            <Row>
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
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Leave Days Earned</label>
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
                                                        <label className="form-label fw-semibold">Encashment Policy</label>
                                                        <p className="mb-0">
                                                            <Badge bg="success">
                                                                {selectedPolicy.encashment_policy
                                                                    ? parseFloat(selectedPolicy.encashment_policy).toFixed(2)
                                                                    : '10.00'}%
                                                            </Badge>
                                                        </p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Max Earned Leave Balance</label>
                                                        <p className="mb-0">
                                                            {selectedPolicy.max_earned_leave_balance ? (
                                                                <Badge bg="secondary">
                                                                    {selectedPolicy.max_earned_leave_balance} days
                                                                </Badge>
                                                            ) : (
                                                                <Badge bg="success">
                                                                    No Limit
                                                                </Badge>
                                                            )}
                                                        </p>
                                                        <small className="text-muted">
                                                            {selectedPolicy.max_earned_leave_balance
                                                                ? 'Maximum accumulation limit'
                                                                : 'Unlimited accumulation allowed'}
                                                        </small>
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
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowModal('edit', selectedPolicy);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Policy
                            </AppButton>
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
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeavePoliciesPage;