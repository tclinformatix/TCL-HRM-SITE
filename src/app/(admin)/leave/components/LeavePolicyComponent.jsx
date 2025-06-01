// app/admin/business-company/leave/components/LeavePolicyComponent.jsx
'use client';
import { Button, Card, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const LeavePolicyComponent = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    // State management
    const [API_TOKEN, setApiToken] = useState('');
    const [policies, setPolicies] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [leaveTypeFilter, setLeaveTypeFilter] = useState('');
    const [paidFilter, setPaidFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [formData, setFormData] = useState({
        company: '',
        is_department_lead_first_signatory: true,
        leave_type: '',
        leave_days_per_year: 0,
        max_carry_forward_days: 0,
        is_paid: true,
        requires_approval: true,
        terms_and_conditions: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Common leave types
    const LEAVE_TYPES = [
        'Annual Leave',
        'Sick Leave',
        'Maternity Leave',
        'Paternity Leave',
        'Casual Leave',
        'Emergency Leave',
        'Study Leave',
        'Bereavement Leave',
        'Compensatory Off',
        'Sabbatical Leave'
    ];

    // Initialize API token on client side - Fixed SSR handling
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

        // Small delay to ensure proper client-side mounting
        const timeout = setTimeout(initializeToken, 50);
        return () => clearTimeout(timeout);
    }, []);

    // Fetch data when token is available
    useEffect(() => {
        if (API_TOKEN) {
            fetchPolicies();
            fetchCompanies();
        } else {
            setLoading(false);
        }
    }, [API_TOKEN]);

    // API Functions
    const fetchPolicies = async () => {
        try {
            setLoading(true);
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
                setPolicies(policies);
            } else {
                console.error('Failed to fetch leave policies:', response.status, response.statusText);
                setPolicies([]);
                if (response.status !== 401) {
                    showAlert('Failed to fetch leave policies', 'danger');
                }
            }
        } catch (error) {
            console.error('Error fetching leave policies:', error);
            setPolicies([]);
            showAlert('Error connecting to server', 'danger');
        } finally {
            setLoading(false);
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
                console.error('Failed to fetch companies:', response.status, response.statusText);
                setCompanies([]);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            setCompanies([]);
        }
    };

    const createPolicy = async (policyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(policyData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to create leave policy (${response.status}): ${errorText}`);
        }

        return response.json();
    };

    const updatePolicy = async (policyId, policyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(policyData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: errorText };
            }
            throw new Error(errorData.error || errorData.detail || `Failed to update leave policy (${response.status}): ${errorText}`);
        }

        return response.json();
    };

    const deletePolicy = async (policyId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/delete/`, {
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
            throw new Error(errorData.error || errorData.detail || `Failed to delete leave policy (${response.status}): ${errorText}`);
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
            company: '',
            is_department_lead_first_signatory: true,
            leave_type: '',
            leave_days_per_year: 0,
            max_carry_forward_days: 0,
            is_paid: true,
            requires_approval: true,
            terms_and_conditions: ''
        });
        setFormErrors({});
        setSelectedPolicy(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.leave_type.trim()) {
            errors.leave_type = 'Leave type is required';
        }

        const leaveDays = formData.leave_days_per_year === '' ? 0 : formData.leave_days_per_year;
        if (leaveDays < 0) {
            errors.leave_days_per_year = 'Leave days per year cannot be negative';
        }

        const carryForwardDays = formData.max_carry_forward_days === '' ? 0 : formData.max_carry_forward_days;
        if (carryForwardDays < 0) {
            errors.max_carry_forward_days = 'Max carry forward days cannot be negative';
        }

        if (carryForwardDays > leaveDays) {
            errors.max_carry_forward_days = 'Carry forward days cannot exceed total leave days';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Modal Handlers
    const handleAddClick = () => {
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (policy) => {
        setSelectedPolicy(policy);
        setFormData({
            company: policy.company || '',
            is_department_lead_first_signatory: policy.is_department_lead_first_signatory !== undefined ? policy.is_department_lead_first_signatory : true,
            leave_type: policy.leave_type || '',
            leave_days_per_year: policy.leave_days_per_year || 0,
            max_carry_forward_days: policy.max_carry_forward_days || 0,
            is_paid: policy.is_paid !== undefined ? policy.is_paid : true,
            requires_approval: policy.requires_approval !== undefined ? policy.requires_approval : true,
            terms_and_conditions: policy.terms_and_conditions || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (policy) => {
        setSelectedPolicy(policy);
        setShowViewModal(true);
    };

    const handleDeleteClick = (policy) => {
        setSelectedPolicy(policy);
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
                leave_days_per_year: formData.leave_days_per_year === '' ? 0 : formData.leave_days_per_year,
                max_carry_forward_days: formData.max_carry_forward_days === '' ? 0 : formData.max_carry_forward_days
            };
            await createPolicy(submitData);
            setShowAddModal(false);
            resetForm();
            await fetchPolicies();
            showAlert('Leave policy created successfully!', 'success');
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
                leave_days_per_year: formData.leave_days_per_year === '' ? 0 : formData.leave_days_per_year,
                max_carry_forward_days: formData.max_carry_forward_days === '' ? 0 : formData.max_carry_forward_days
            };
            await updatePolicy(selectedPolicy.id, submitData);
            setShowEditModal(false);
            resetForm();
            await fetchPolicies();
            showAlert('Leave policy updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deletePolicy(selectedPolicy.id);
            setShowDeleteModal(false);
            await fetchPolicies();
            showAlert('Leave policy deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedPolicy(null);
        }
    };

    // Get unique values for filters
    const filterOptions = useMemo(() => {
        const leaveTypes = [...new Set(policies.map(policy => policy.leave_type).filter(Boolean))];
        return { leaveTypes };
    }, [policies]);

    // Filter and search
    const filteredPolicies = useMemo(() => {
        return policies.filter(policy => {
            const matchesSearch = searchTerm === '' ||
                policy.leave_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                policy.terms_and_conditions?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || policy.company == companyFilter;
            const matchesLeaveType = leaveTypeFilter === '' || policy.leave_type === leaveTypeFilter;
            const matchesPaid = paidFilter === '' || policy.is_paid.toString() === paidFilter;

            return matchesSearch && matchesCompany && matchesLeaveType && matchesPaid;
        });
    }, [policies, searchTerm, companyFilter, leaveTypeFilter, paidFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPolicies = filteredPolicies.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, leaveTypeFilter, paidFilter]);

    // Clear all filters
    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setLeaveTypeFilter('');
        setPaidFilter('');
        setCurrentPage(1);
    };

    // Get company name by ID
    const getCompanyName = (companyId) => {
        const company = companies.find(c => c.id == companyId);
        return company ? company.name : 'Unknown Company';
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
                        <span className="ms-2">Loading leave policies...</span>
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
                        <h4 className="mb-0">Leave Policy Management</h4>
                        <Button variant="primary" size="sm" onClick={handleAddClick}>
                            <i className="bi bi-plus-circle me-1"></i>
                            Add Policy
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
                                    placeholder="Search policies..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Col>
                        <Col md={2}>
                            <Form.Select
                                value={companyFilter}
                                onChange={(e) => setCompanyFilter(e.target.value)}
                            >
                                <option value="">All Companies</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={2}>
                            <Form.Select
                                value={leaveTypeFilter}
                                onChange={(e) => setLeaveTypeFilter(e.target.value)}
                            >
                                <option value="">All Leave Types</option>
                                {filterOptions.leaveTypes.map(type => (
                                    <option key={type} value={type}>
                                        {type}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={2}>
                            <Form.Select
                                value={paidFilter}
                                onChange={(e) => setPaidFilter(e.target.value)}
                            >
                                <option value="">All Types</option>
                                <option value="true">Paid</option>
                                <option value="false">Unpaid</option>
                            </Form.Select>
                        </Col>
                        <Col md={3}>
                            <Button
                                variant="outline-secondary"
                                className="w-100"
                                onClick={clearFilters}
                                disabled={!searchTerm && !companyFilter && !leaveTypeFilter && !paidFilter}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Clear Filters
                            </Button>
                        </Col>
                    </Row>

                    {/* Filter Summary */}
                    {(searchTerm || companyFilter || leaveTypeFilter || paidFilter) && (
                        <div className="mt-3">
                            <small className="text-muted">
                                Showing {filteredPolicies.length} of {policies.length} policies
                                {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                {companyFilter && <span className="ms-1">• Company: {getCompanyName(companyFilter)}</span>}
                                {leaveTypeFilter && <span className="ms-1">• Type: {leaveTypeFilter}</span>}
                                {paidFilter && <span className="ms-1">• {paidFilter === 'true' ? 'Paid' : 'Unpaid'}</span>}
                            </small>
                        </div>
                    )}
                </Card.Header>

                <Card.Body className="p-0">
                    {currentPolicies.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-file-text display-1 text-muted mb-3"></i>
                            <h5 className="text-muted">No Leave Policies Found</h5>
                            <p className="text-muted mb-3">
                                {!API_TOKEN ? (
                                    "Please ensure you're logged in to view leave policies"
                                ) : filteredPolicies.length === 0 && policies.length > 0 ? (
                                    "Try adjusting your search or filter criteria"
                                ) : (
                                    "Get started by adding your first leave policy"
                                )}
                            </p>
                            {API_TOKEN && (
                                filteredPolicies.length === 0 && policies.length > 0 ? (
                                    <Button variant="outline-primary" onClick={clearFilters}>
                                        <i className="bi bi-arrow-clockwise me-1"></i>
                                        Clear Filters
                                    </Button>
                                ) : (
                                    <Button variant="primary" onClick={handleAddClick}>
                                        <i className="bi bi-plus-circle me-1"></i>
                                        Add Policy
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
                                        <th>Leave Type</th>
                                        <th>Company</th>
                                        <th>Days/Year</th>
                                        <th>Carry Forward</th>
                                        <th>Payment</th>
                                        <th>Approval</th>
                                        <th>First Signatory</th>
                                        <th style={{ width: '120px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentPolicies.map((policy, idx) => (
                                        <tr key={policy.id}>
                                            <td>{startIndex + idx + 1}</td>
                                            <td>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="avatar-md bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                                        <i className="bi bi-file-text text-primary fs-4"></i>
                                                    </div>
                                                    <div>
                                                        <span className="text-dark fw-medium">
                                                            {policy.leave_type}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="text-dark">
                                                    {getCompanyName(policy.company)}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="text-dark fw-medium">
                                                    {policy.leave_days_per_year} days
                                                </span>
                                            </td>
                                            <td>
                                                <span className="text-muted">
                                                    {policy.max_carry_forward_days} days
                                                </span>
                                            </td>
                                            <td>
                                                <Badge bg={policy.is_paid ? 'success' : 'secondary'}>
                                                    {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge bg={policy.requires_approval ? 'warning' : 'info'}>
                                                    {policy.requires_approval ? 'Required' : 'Not Required'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge bg={policy.is_department_lead_first_signatory ? 'primary' : 'secondary'}>
                                                    {policy.is_department_lead_first_signatory ? 'Dept. Lead' : 'Other'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        title="View Policy"
                                                        onClick={() => handleViewClick(policy)}
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </Button>
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        title="Edit Policy"
                                                        onClick={() => handleEditClick(policy)}
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                    </Button>
                                                    <Button
                                                        variant="danger"
                                                        size="sm"
                                                        title="Delete Policy"
                                                        onClick={() => handleDeleteClick(policy)}
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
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
                    </Card.Footer>
                )}
            </Card>

            {/* Add Policy Modal */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-plus-circle me-2"></i>
                        Add New Leave Policy
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.company}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="leave_type"
                                        value={formData.leave_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.leave_type}
                                    >
                                        <option value="">Select Leave Type</option>
                                        {LEAVE_TYPES.map(type => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_type}
                                    </Form.Control.Feedback>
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
                                        placeholder="Enter days per year (default: 0)"
                                        isInvalid={!!formErrors.leave_days_per_year}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_days_per_year}
                                    </Form.Control.Feedback>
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
                                        placeholder="Enter carry forward days (default: 0)"
                                        isInvalid={!!formErrors.max_carry_forward_days}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_carry_forward_days}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_paid"
                                        checked={formData.is_paid}
                                        onChange={handleInputChange}
                                        label="Is Paid Leave"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="requires_approval"
                                        checked={formData.requires_approval}
                                        onChange={handleInputChange}
                                        label="Requires Approval"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_department_lead_first_signatory"
                                        checked={formData.is_department_lead_first_signatory}
                                        onChange={handleInputChange}
                                        label="Department Lead First Signatory"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Terms and Conditions</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                name="terms_and_conditions"
                                value={formData.terms_and_conditions}
                                onChange={handleInputChange}
                                placeholder="Enter terms and conditions for this leave policy"
                            />
                        </Form.Group>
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
                            <>
                                <i className="bi bi-check-circle me-1"></i>
                                Create Policy
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Policy Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-pencil me-2"></i>
                        Edit Leave Policy
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.company}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="leave_type"
                                        value={formData.leave_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.leave_type}
                                    >
                                        <option value="">Select Leave Type</option>
                                        {LEAVE_TYPES.map(type => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_type}
                                    </Form.Control.Feedback>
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
                                        placeholder="Enter days per year (default: 0)"
                                        isInvalid={!!formErrors.leave_days_per_year}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.leave_days_per_year}
                                    </Form.Control.Feedback>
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
                                        placeholder="Enter carry forward days (default: 0)"
                                        isInvalid={!!formErrors.max_carry_forward_days}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_carry_forward_days}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_paid"
                                        checked={formData.is_paid}
                                        onChange={handleInputChange}
                                        label="Is Paid Leave"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="requires_approval"
                                        checked={formData.requires_approval}
                                        onChange={handleInputChange}
                                        label="Requires Approval"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Check
                                        type="checkbox"
                                        name="is_department_lead_first_signatory"
                                        checked={formData.is_department_lead_first_signatory}
                                        onChange={handleInputChange}
                                        label="Department Lead First Signatory"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Terms and Conditions</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                name="terms_and_conditions"
                                value={formData.terms_and_conditions}
                                onChange={handleInputChange}
                                placeholder="Enter terms and conditions for this leave policy"
                            />
                        </Form.Group>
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
                                Update Policy
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* View Policy Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <i className="bi bi-eye me-2"></i>
                        Leave Policy Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {selectedPolicy && (
                        <div>
                            <div className="text-center mb-4">
                                <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center">
                                    <i className="bi bi-file-text text-primary display-6"></i>
                                </div>
                            </div>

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
                                        <p className="text-muted mb-0">{getCompanyName(selectedPolicy.company)}</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Leave Days Per Year</label>
                                        <p className="text-muted mb-0">{selectedPolicy.leave_days_per_year} days</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Max Carry Forward Days</label>
                                        <p className="text-muted mb-0">{selectedPolicy.max_carry_forward_days} days</p>
                                    </div>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Payment Type</label>
                                        <p className="mb-0">
                                            <Badge bg={selectedPolicy.is_paid ? 'success' : 'secondary'}>
                                                {selectedPolicy.is_paid ? 'Paid' : 'Unpaid'}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Approval Required</label>
                                        <p className="mb-0">
                                            <Badge bg={selectedPolicy.requires_approval ? 'warning' : 'info'}>
                                                {selectedPolicy.requires_approval ? 'Required' : 'Not Required'}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                                <Col md={4}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">First Signatory</label>
                                        <p className="mb-0">
                                            <Badge bg={selectedPolicy.is_department_lead_first_signatory ? 'primary' : 'secondary'}>
                                                {selectedPolicy.is_department_lead_first_signatory ? 'Department Lead' : 'Other'}
                                            </Badge>
                                        </p>
                                    </div>
                                </Col>
                            </Row>

                            {selectedPolicy.terms_and_conditions && (
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Terms and Conditions</label>
                                    <div className="bg-light p-3 rounded">
                                        <p className="text-muted mb-0">{selectedPolicy.terms_and_conditions}</p>
                                    </div>
                                </div>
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
                            handleEditClick(selectedPolicy);
                        }}
                    >
                        <i className="bi bi-pencil me-1"></i>
                        Edit Policy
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
                    {selectedPolicy && (
                        <div>
                            <p className="mb-3">Are you sure you want to delete this leave policy? This action cannot be undone.</p>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-md bg-danger bg-opacity-10 rounded d-flex align-items-center justify-content-center">
                                        <i className="bi bi-file-text text-danger fs-4"></i>
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedPolicy.leave_type}</h6>
                                        <p className="text-muted mb-0">
                                            {getCompanyName(selectedPolicy.company)} • {selectedPolicy.leave_days_per_year} days/year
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
                                Delete Policy
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default LeavePolicyComponent;