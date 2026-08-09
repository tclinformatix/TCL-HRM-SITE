'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeResignationPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');
    const CURRENT_USER = (() => {
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                // console.log('✅ User object found:', user);
                return user;
            }
            const username = localStorage.getItem('username');
            // console.log('⚠️ Fallback to username:', username);
            return { username: username, employee_id: username };
        } catch (error) {
            // console.error('❌ Error parsing user data:', error);
            const username = localStorage.getItem('username');
            return { username: username, employee_id: username };
        }
    })();

    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-resignation', ['view', 'create', 'update', 'delete']);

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
    const [resignations, setResignations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [viewLoading, setViewLoading] = useState(false);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [resignationToDelete, setResignationToDelete] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedResignation, setSelectedResignation] = useState(null);

    // Form states
    const [formData, setFormData] = useState({
        employee: CURRENT_USER?.employee_id || CURRENT_USER?.username || '',
        resignation_reason: '',
        reason_details: '',
        notice_period_type: 'standard',
        standard_notice_period_days: 30,
        actual_notice_period_days: '',
        notice_period_start_date: new Date().toISOString().split('T')[0], // Default to today
        submission_date: new Date().toISOString().split('T')[0],
        payment_in_lieu_amount: '',
        employee_comments: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Options
    const RESIGNATION_REASONS = [
        { value: 'better_opportunity', label: 'Better Opportunity' },
        { value: 'personal_reasons', label: 'Personal Reasons' },
        { value: 'family_reasons', label: 'Family Reasons' },
        { value: 'health_issues', label: 'Health Issues' },
        { value: 'relocation', label: 'Relocation' },
        { value: 'career_change', label: 'Career Change' },
        { value: 'work_environment', label: 'Work Environment' },
        { value: 'compensation_issues', label: 'Compensation Issues' },
        { value: 'work_life_balance', label: 'Work-Life Balance' },
        { value: 'retirement', label: 'Retirement' },
        { value: 'other', label: 'Other' }
    ];

    const STATUS_CHOICES = [
        { value: 'initiated', label: 'Initiated' },
        { value: 'pending_approval', label: 'Pending Approval' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' }
    ];

    const NOTICE_PERIOD_TYPES = [
        { value: 'standard', label: 'Standard Notice Period' },
        { value: 'payment_in_lieu', label: 'Payment in Lieu of Notice' },
        { value: 'immediate', label: 'Immediate Termination' },
        { value: 'extended', label: 'Extended Notice Period' },
        { value: 'negotiated', label: 'Negotiated Notice Period' }
    ];

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getStatusBadge = (status) => {
        const statusConfig = {
            'initiated': 'primary',
            'pending_approval': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'completed': 'success',
            'cancelled': 'secondary'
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

    const getReasonLabel = (reason) => {
        const reasonObj = RESIGNATION_REASONS.find(r => r.value === reason);
        return reasonObj ? reasonObj.label : reason;
    };

    // API Functions
    const fetchResignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/all-resignation-requests/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setResignations(data.data || []);
                } else {
                    throw new Error(data.message || 'Failed to fetch resignations');
                }
            } else {
                throw new Error('Failed to fetch resignations');
            }
        } catch (error) {
            // console.error('Error fetching resignations:', error);
            showAlert(error.message || 'Failed to fetch resignations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchIndividualResignation = useCallback(async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/${id}/detail/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    return data.data;
                } else {
                    throw new Error(data.message || 'Failed to fetch resignation details');
                }
            } else {
                throw new Error('Failed to fetch resignation details');
            }
        } catch (error) {
            // console.error('Error fetching individual resignation:', error);
            showAlert(error.message || 'Failed to fetch resignation details', 'danger');
            return null;
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    useEffect(() => {
        const loadData = async () => {
            if (!permissionsLoading && uiPermissions.canView) {
                // console.log('✅ User has view permission, loading initial data...');
                setLoading(true);
                await fetchResignations();
                setLoading(false);
            } else if (!permissionsLoading && !uiPermissions.canView) {
                // console.log('❌ User does not have view permission, skipping data load');
                setLoading(false);
            }
        };
        loadData();
    }, [fetchResignations, permissionsLoading, uiPermissions.canView]);

    // Add this new useEffect
    useEffect(() => {
        if (showCreateModal && (!formData.employee || formData.employee.trim() === '')) {
            const employeeId = CURRENT_USER?.employee_id || CURRENT_USER?.username;
            if (employeeId) {
                // console.log('🔧 Setting employee field on modal open:', employeeId);
                setFormData(prev => ({ ...prev, employee: employeeId }));
            } else {
                // console.error('❌ No employee ID available from user data');
            }
        }
    }, [showCreateModal, CURRENT_USER, formData.employee]);

    const refreshResignations = useCallback(async () => {
        await fetchResignations();
    }, [fetchResignations]);

    // Form Functions
    const resetForm = () => {
        setFormData({
            employee: CURRENT_USER?.employee_id || CURRENT_USER?.username || '',
            resignation_reason: '',
            reason_details: '',
            notice_period_type: 'standard',
            standard_notice_period_days: 30,
            actual_notice_period_days: '',
            notice_period_start_date: new Date().toISOString().split('T')[0], // Default to today
            submission_date: new Date().toISOString().split('T')[0],
            payment_in_lieu_amount: '',
            employee_comments: ''
        });
        setFormErrors({});
        setSelectedResignation(null);
    };

    const validateForm = () => {
        const errors = {};
        const today = new Date().toISOString().split('T')[0];

        if (!formData.employee || formData.employee.trim() === '') {
            errors.employee = 'Employee information is required. Please ensure you are logged in properly.';
        }

        if (!formData.resignation_reason || formData.resignation_reason.trim() === '') {
            errors.resignation_reason = 'Resignation reason is required';
        }

        if (!formData.submission_date || formData.submission_date.trim() === '') {
            errors.submission_date = 'Submission date is required';
        }

        // Validate submission date is not in the future
        if (formData.submission_date && formData.submission_date > today) {
            errors.submission_date = 'Submission date cannot be in the future';
        }

        // Validate notice period start date
        if (formData.notice_period_start_date && formData.notice_period_start_date < today) {
            errors.notice_period_start_date = 'Notice period start date cannot be in the past';
        }

        if (formData.standard_notice_period_days < 0) {
            errors.standard_notice_period_days = 'Notice period cannot be negative';
        }

        if (formData.notice_period_type === 'payment_in_lieu' && (!formData.payment_in_lieu_amount || formData.payment_in_lieu_amount <= 0)) {
            errors.payment_in_lieu_amount = 'Payment amount is required for payment in lieu notice type';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e) => {
        const { name, value, type } = e.target;
        let processedValue = value;

        if (type === 'number' && value === '') {
            processedValue = '';
        } else if (type === 'number' && value !== '') {
            processedValue = parseFloat(value) || 0;
        }

        setFormData(prev => ({
            ...prev,
            [name]: processedValue
        }));

        // Auto-set notice period start date when submission date changes
        if (name === 'submission_date' && value) {
            setFormData(prev => ({
                ...prev,
                [name]: processedValue,
                // If notice period start date is earlier than submission date, update it
                notice_period_start_date: (prev.notice_period_start_date < value)
                    ? value
                    : prev.notice_period_start_date
            }));
        }

        // Clear payment_in_lieu_amount when notice_period_type changes away from payment_in_lieu
        if (name === 'notice_period_type' && value !== 'payment_in_lieu') {
            setFormData(prev => ({
                ...prev,
                [name]: processedValue,
                payment_in_lieu_amount: ''
            }));
        }

        // Clear form errors for the field being edited
        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const prepareFormData = (data) => {
        const prepared = { ...data };

        // Convert empty strings to null for optional fields
        if (prepared.actual_notice_period_days === '') prepared.actual_notice_period_days = null;
        if (prepared.payment_in_lieu_amount === '') prepared.payment_in_lieu_amount = null;
        if (prepared.reason_details === '') prepared.reason_details = null;
        if (prepared.employee_comments === '') prepared.employee_comments = null;

        // If notice period start date is empty, set it to submission date
        if (!prepared.notice_period_start_date || prepared.notice_period_start_date === '') {
            prepared.notice_period_start_date = prepared.submission_date;
        }

        return prepared;
    };

    // CRUD Operations
    const handleCreate = async () => {
        // console.log('🚀 Starting resignation creation...');
        // console.log('📋 Form Data:', formData);
        // console.log('👤 Current User:', CURRENT_USER);

        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create resignation requests', 'warning');
            return;
        }

        // Auto-set employee if missing
        let finalFormData = { ...formData };
        if (!finalFormData.employee && (CURRENT_USER?.employee_id || CURRENT_USER?.username)) {
            finalFormData.employee = CURRENT_USER.employee_id || CURRENT_USER.username;
            setFormData(finalFormData); // Update the state as well
            // console.log('🔧 Auto-set employee field:', finalFormData.employee);
        }

        // Validate with final form data
        const errors = {};
        if (!finalFormData.employee || finalFormData.employee.trim() === '') {
            errors.employee = 'Employee information is required. Please log in again.';
        }
        if (!finalFormData.resignation_reason || finalFormData.resignation_reason.trim() === '') {
            errors.resignation_reason = 'Resignation reason is required';
        }
        if (!finalFormData.submission_date || finalFormData.submission_date.trim() === '') {
            errors.submission_date = 'Submission date is required';
        }
        if (finalFormData.standard_notice_period_days < 0) {
            errors.standard_notice_period_days = 'Notice period cannot be negative';
        }
        if (finalFormData.notice_period_type === 'payment_in_lieu' && (!finalFormData.payment_in_lieu_amount || finalFormData.payment_in_lieu_amount <= 0)) {
            errors.payment_in_lieu_amount = 'Payment amount is required for payment in lieu notice type';
        }

        if (Object.keys(errors).length > 0) {
            // console.log('❌ Validation failed:', errors);
            setFormErrors(errors);
            showAlert('Please fix the form errors before submitting', 'danger');
            return;
        }

        if (!canCreateResignation()) {
            showAlert('You already have an active resignation request. Only one resignation request is allowed at a time.', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(finalFormData);
            // console.log('📤 Sending data:', preparedData);

            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            // console.log('📥 Response status:', response.status);
            const responseData = await response.json();
            // console.log('📥 Response data:', responseData);

            if (response.ok && responseData.success) {
                setShowCreateModal(false);
                resetForm();
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request created successfully!', 'success');
            } else {
                if (responseData.errors) {
                    // console.log('🚫 API Validation errors:', responseData.errors);
                    setFormErrors(responseData.errors);
                    showAlert('Please check the form for validation errors', 'danger');
                } else {
                    showAlert(responseData.message || 'Failed to create resignation', 'danger');
                }
            }
        } catch (error) {
            // console.error('💥 Create error:', error);
            showAlert('Failed to create resignation. Please check your internet connection and try again.', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEdit = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update termination requests', 'warning');
            return;
        }
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            const preparedData = prepareFormData(formData);
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/${selectedResignation.id}/update/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(preparedData),
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowEditModal(false);
                resetForm();
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request updated successfully!', 'success');
            } else {
                showAlert(responseData.message || 'Failed to update resignation', 'danger');
            }
        } catch (error) {
            showAlert('Failed to update resignation', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const getDeleteMessage = (status) => {
        switch (status) {
            case 'initiated':
                return 'This will permanently delete your resignation request.';
            case 'pending_approval':
                return 'This will cancel your resignation request and remove it from the approval workflow.';
            case 'approved':
                return 'This will cancel your approved resignation request. This may require additional approval.';
            case 'rejected':
                return 'This will permanently delete your rejected resignation request.';
            case 'cancelled':
                return 'This will permanently delete your cancelled resignation request.';
            case 'completed':
                return 'Completed resignations cannot be cancelled.';
            default:
                return 'This will cancel your resignation request.';
        }
    };

    // Function to open delete modal
    const handleDeleteClick = (resignation) => {
        setResignationToDelete(resignation);
        setShowDeleteModal(true);
    };

    // Function to confirm deletion
    const handleConfirmDelete = async () => {
        if (!resignationToDelete) return;

        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete resignation requests', 'warning');
            return;
        }

        setDeleteLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-resignations/${resignationToDelete.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            const responseData = await response.json();

            if (response.ok && responseData.success) {
                setShowDeleteModal(false);
                setResignationToDelete(null);
                await refreshResignations();
                showAlert(responseData.message || 'Resignation request cancelled successfully!', 'success');
            } else {
                showAlert(responseData.message || 'Failed to cancel resignation', 'danger');
            }
        } catch (error) {
            // console.error('Delete error:', error);
            showAlert('Failed to cancel resignation. Please try again.', 'danger');
        } finally {
            setDeleteLoading(false);
        }
    };

    // Function to close delete modal
    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setResignationToDelete(null);
        setDeleteLoading(false);
    };

    // Modal Handlers
    const handleCreateClick = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const handleEditClick = (resignation) => {
        setSelectedResignation(resignation);
        setFormData({
            employee: resignation.employee || '',
            resignation_reason: resignation.resignation_reason || '',
            reason_details: resignation.reason_details || '',
            notice_period_type: resignation.notice_period_type || 'standard',
            standard_notice_period_days: resignation.standard_notice_period_days || 30,
            actual_notice_period_days: resignation.actual_notice_period_days || '',
            notice_period_start_date: resignation.notice_period_start_date || '',
            submission_date: resignation.submission_date || new Date().toISOString().split('T')[0],
            payment_in_lieu_amount: resignation.payment_in_lieu_amount || '',
            employee_comments: resignation.employee_comments || ''
        });
        setShowEditModal(true);
    };

    const handleViewClick = async (resignation) => {
        setViewLoading(true);
        setShowViewModal(true);
        const detailedResignation = await fetchIndividualResignation(resignation.id);
        if (detailedResignation) {
            setSelectedResignation(detailedResignation);
        }
        setViewLoading(false);
    };

    // Check if user can create new resignation (only one active request allowed)
    const canCreateResignation = () => {
        const activeStatuses = ['initiated', 'pending_approval'];
        const hasActiveResignation = resignations.some(r => activeStatuses.includes(r.status));
        // console.log('Can create resignation:', !hasActiveResignation, 'Active resignations:', hasActiveResignation); // Debug log
        return !hasActiveResignation;
    };

    // Filtering
    const filteredResignations = useMemo(() => {
        return resignations.filter(resignation => {
            const matchesSearch = searchTerm === '' ||
                (resignation.employee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (resignation.employee || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = statusFilter === '' || resignation.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [resignations, searchTerm, statusFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredResignations.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentResignations = filteredResignations.slice(startIndex, endIndex);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="My Resignation Requests" />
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
                <PageTitle title="My Resignation Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading resignation data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-resignation" requiredAction="view">
            <>
                <PageTitle title="My Resignation Requests" />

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
                                    <CardTitle as={'h4'} className="mb-0">
                                        My Resignation Requests
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <div className="d-flex gap-2 align-items-center">
                                            <AppButton
                                                variant="primary"
                                                size="sm"
                                                onClick={handleCreateClick}
                                                disabled={!canCreateResignation()}
                                                title={
                                                    !uiPermissions.canCreate
                                                        ? "You don't have permission to create resignation requests"
                                                        : !canCreateResignation()
                                                            ? "You already have an active resignation request"
                                                            : "Create a new resignation request"
                                                }
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Resignation
                                            </AppButton>
                                        </div>
                                    )}
                                </div>

                                <Row className="g-3">
                                    <Col md={6}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search resignations..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                            <option value="">All Status</option>
                                            {STATUS_CHOICES.map(status => (
                                                <option key={status.value} value={status.value}>{status.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => {
                                                setSearchTerm('');
                                                setStatusFilter('');
                                            }}
                                        >
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentResignations.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Resignation Requests Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredResignations.length === 0 && resignations.length > 0
                                                ? "No requests match your current filters"
                                                : "Get started by creating a resignation request"
                                            }
                                        </p>
                                        {filteredResignations.length === 0 && resignations.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={() => {
                                                setSearchTerm('');
                                                setStatusFilter('');
                                            }}>
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleCreateClick} disabled={!canCreateResignation()}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Submit Resignation
                                                    </AppButton>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Employee ID</th>
                                                    <th>Reason</th>
                                                    <th>Status</th>
                                                    <th>Submission Date</th>
                                                    <th>Notice Period</th>
                                                    <th style={{ width: '120px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentResignations.map((resignation, idx) => (
                                                    <tr key={resignation.id || idx}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                </div>
                                                                <span className="text-dark fw-medium fs-15">
                                                                    {resignation.employee}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-12">
                                                                {getReasonLabel(resignation.resignation_reason)}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusBadge(resignation.status)} className="fs-12">
                                                                {resignation.status}
                                                            </Badge>
                                                        </td>
                                                        <td>{formatDate(resignation.submission_date)}</td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {resignation.notice_period_type} ({resignation.standard_notice_period_days} days)
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View"
                                                                    onClick={() => handleViewClick(resignation)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit"
                                                                        onClick={() => handleEditClick(resignation)}
                                                                        disabled={['completed', 'cancelled', 'approved'].includes(resignation.status)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Cancel"
                                                                        onClick={() => handleDeleteClick(resignation)}
                                                                        disabled={['completed'].includes(resignation.status)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                                    </AppButton>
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

                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredResignations.length)} of {filteredResignations.length} resignations
                                        </div>
                                        <nav>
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
                                                    let pageNum = i + 1;
                                                    if (totalPages > 5) {
                                                        if (currentPage <= 3) pageNum = i + 1;
                                                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                        else pageNum = currentPage - 2 + i;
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
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Submit Resignation Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>

                        <Form>
                            {/* Add Employee ID field as first field */}
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee ID <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="employee"
                                            value={formData.employee}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.employee}
                                            placeholder="Your employee ID"
                                            className={!formData.employee ? 'border-warning' : ''}
                                            disabled={!!formData.employee} // Disable if employee ID is already set
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.employee}</Form.Control.Feedback>
                                        {!formData.employee && (
                                            <Form.Text className="text-warning">
                                                Employee ID not detected. Please contact support if this persists.
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Resignation Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="resignation_reason"
                                            value={formData.resignation_reason}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.resignation_reason}
                                        >
                                            <option value="">Select Reason</option>
                                            {RESIGNATION_REASONS.map(reason => (
                                                <option key={reason.value} value={reason.value}>{reason.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.resignation_reason}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Submission Date <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="submission_date"
                                            value={formData.submission_date}
                                            onChange={handleInputChange}
                                            max={new Date().toISOString().split('T')[0]} // Prevent future dates
                                            isInvalid={!!formErrors.submission_date}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.submission_date}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Date when you are submitting this resignation request.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Type</Form.Label>
                                        <Form.Select
                                            name="notice_period_type"
                                            value={formData.notice_period_type}
                                            onChange={handleInputChange}
                                        >
                                            {NOTICE_PERIOD_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Standard Notice Period (Days)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="standard_notice_period_days"
                                            value={formData.standard_notice_period_days}
                                            onChange={handleInputChange}
                                            min="0"
                                            isInvalid={!!formErrors.standard_notice_period_days}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.standard_notice_period_days}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Start Date</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="notice_period_start_date"
                                            value={formData.notice_period_start_date}
                                            onChange={handleInputChange}
                                            min={new Date().toISOString().split('T')[0]} // Prevent selecting past dates
                                            isInvalid={!!formErrors.notice_period_start_date}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.notice_period_start_date}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Cannot be in the past. Defaults to today&apos;s date.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Actual Notice Period (Days)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="actual_notice_period_days"
                                            value={formData.actual_notice_period_days}
                                            onChange={handleInputChange}
                                            min="0"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Payment in Lieu Amount
                                            {formData.notice_period_type === 'payment_in_lieu' && <span className="text-danger"> *</span>}
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="payment_in_lieu_amount"
                                            value={formData.payment_in_lieu_amount}
                                            onChange={handleInputChange}
                                            min="0"
                                            step="0.01"
                                            isInvalid={!!formErrors.payment_in_lieu_amount}
                                            disabled={formData.notice_period_type !== 'payment_in_lieu'}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.payment_in_lieu_amount}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Reason Details</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason_details"
                                    value={formData.reason_details}
                                    onChange={handleInputChange}
                                    placeholder="Provide additional details about the resignation..."
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Employee Comments</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    name="employee_comments"
                                    value={formData.employee_comments}
                                    onChange={handleInputChange}
                                    placeholder="Any additional comments..."
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCreate}
                            disabled={submitLoading || !canCreateResignation() || !uiPermissions.canCreate}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : !formData.employee ? (
                                <>
                                    <IconifyIcon icon="solar:user-broken" className="me-1" />
                                    Employee Required
                                </>
                            ) : !canCreateResignation() ? (
                                <>
                                    <IconifyIcon icon="solar:prohibition-broken" className="me-1" />
                                    Active Request Exists
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Submit Resignation
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Resignation Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee ID</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={formData.employee}
                                            disabled
                                            className="bg-light"
                                        />
                                        <Form.Text className="text-muted">Employee cannot be changed</Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Resignation Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="resignation_reason"
                                            value={formData.resignation_reason}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.resignation_reason}
                                        >
                                            <option value="">Select Reason</option>
                                            {RESIGNATION_REASONS.map(reason => (
                                                <option key={reason.value} value={reason.value}>{reason.label}</option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">{formErrors.resignation_reason}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Submission Date <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="submission_date"
                                            value={formData.submission_date}
                                            onChange={handleInputChange}
                                            max={new Date().toISOString().split('T')[0]} // Prevent future dates
                                            isInvalid={!!formErrors.submission_date}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.submission_date}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Date when you are submitting this resignation request.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Type</Form.Label>
                                        <Form.Select
                                            name="notice_period_type"
                                            value={formData.notice_period_type}
                                            onChange={handleInputChange}
                                        >
                                            {NOTICE_PERIOD_TYPES.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Standard Notice Period (Days)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="standard_notice_period_days"
                                            value={formData.standard_notice_period_days}
                                            onChange={handleInputChange}
                                            min="0"
                                            isInvalid={!!formErrors.standard_notice_period_days}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.standard_notice_period_days}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notice Period Start Date</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="notice_period_start_date"
                                            value={formData.notice_period_start_date}
                                            onChange={handleInputChange}
                                            min={new Date().toISOString().split('T')[0]} // Prevent selecting past dates
                                            isInvalid={!!formErrors.notice_period_start_date}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.notice_period_start_date}</Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Cannot be in the past. Defaults to today&apos;s date.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Actual Notice Period (Days)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="actual_notice_period_days"
                                            value={formData.actual_notice_period_days}
                                            onChange={handleInputChange}
                                            min="0"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Payment in Lieu Amount
                                            {formData.notice_period_type === 'payment_in_lieu' && <span className="text-danger"> *</span>}
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="payment_in_lieu_amount"
                                            value={formData.payment_in_lieu_amount}
                                            onChange={handleInputChange}
                                            min="0"
                                            step="0.01"
                                            isInvalid={!!formErrors.payment_in_lieu_amount}
                                            disabled={formData.notice_period_type !== 'payment_in_lieu'}
                                        />
                                        <Form.Control.Feedback type="invalid">{formErrors.payment_in_lieu_amount}</Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Reason Details</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="reason_details"
                                    value={formData.reason_details}
                                    onChange={handleInputChange}
                                    placeholder="Provide additional details about the resignation..."
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Employee Comments</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    name="employee_comments"
                                    value={formData.employee_comments}
                                    onChange={handleInputChange}
                                    placeholder="Any additional comments..."
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</AppButton>
                        <AppButton variant="primary" onClick={handleEdit} disabled={submitLoading}>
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
                                    Update Resignation
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => {
                    setShowViewModal(false);
                    setSelectedResignation(null);
                    setViewLoading(false);
                }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Resignation Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {viewLoading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="mt-2 text-muted">Loading resignation details...</p>
                            </div>
                        ) : selectedResignation ? (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-48" />
                                    </div>
                                    <h4 className="mb-1">{selectedResignation.employee}</h4>
                                    <p className="text-muted mb-0">Resignation Request</p>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee ID</label>
                                            <p className="text-muted mb-0">{selectedResignation.employee}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <p className="mb-0">
                                                <Badge bg={getStatusBadge(selectedResignation.status)}>
                                                    {selectedResignation.status}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Resignation Reason</label>
                                            <p className="text-muted mb-0">{getReasonLabel(selectedResignation.resignation_reason)}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Submission Date</label>
                                            <p className="text-muted mb-0">{formatDate(selectedResignation.submission_date)}</p>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Notice Period Type</label>
                                            <p className="text-muted mb-0">{selectedResignation.notice_period_type}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Notice Period (Days)</label>
                                            <p className="text-muted mb-0">{selectedResignation.standard_notice_period_days}</p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedResignation.reason_details && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Reason Details</label>
                                        <p className="text-muted mb-0">{selectedResignation.reason_details}</p>
                                    </div>
                                )}

                                {selectedResignation.employee_comments && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Employee Comments</label>
                                        <p className="text-muted mb-0">{selectedResignation.employee_comments}</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-5">
                                <p className="text-muted">No resignation details available</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => {
                            setShowViewModal(false);
                            setSelectedResignation(null);
                            setViewLoading(false);
                        }}>Close</AppButton>
                        {!viewLoading && selectedResignation && uiPermissions.canCreate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    setViewLoading(false);
                                    handleEditClick(selectedResignation);
                                }}
                                disabled={['completed', 'cancelled', 'approved'].includes(selectedResignation?.status)}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
                    <Modal.Header closeButton className="bg-opacity-10">
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                            Cancel Resignation Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {resignationToDelete && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className="avatar-xl bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48" />
                                    </div>
                                    <h5 className="text-danger mb-2">Are you sure?</h5>
                                    <p className="text-muted mb-0">
                                        This action will cancel your resignation request. This action cannot be undone.
                                    </p>
                                </div>

                                <div className="bg-light rounded p-3 mb-3">
                                    <h6 className="mb-3">Resignation Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Employee ID:</small>
                                            <div className="fw-medium">{resignationToDelete.employee}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Status:</small>
                                            <div>
                                                <Badge bg={getStatusBadge(resignationToDelete.status)} className="fs-12">
                                                    {resignationToDelete.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row mt-2">
                                        <div className="col-6">
                                            <small className="text-muted">Reason:</small>
                                            <div className="fw-medium">{getReasonLabel(resignationToDelete.resignation_reason)}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Submission Date:</small>
                                            <div className="fw-medium">{formatDate(resignationToDelete.submission_date)}</div>
                                        </div>
                                    </div>
                                    {resignationToDelete.notice_period_start_date && (
                                        <div className="row mt-2">
                                            <div className="col-12">
                                                <small className="text-muted">Notice Period Start:</small>
                                                <div className="fw-medium">{formatDate(resignationToDelete.notice_period_start_date)}</div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {resignationToDelete.status === 'pending_approval' && (
                                    <Alert variant="warning" className="mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        <strong>Warning:</strong> This resignation is currently under review. Cancelling will remove it from the approval workflow.
                                    </Alert>
                                )}

                                {resignationToDelete.status === 'approved' && (
                                    <Alert variant="info" className="mb-3">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        <strong>Important:</strong> This resignation has been approved. Cancelling may require management notification.
                                    </Alert>
                                )}

                                {resignationToDelete.status === 'completed' && (
                                    <Alert variant="secondary" className="mb-3">
                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                        <strong>Cannot Cancel:</strong> This resignation has been completed and cannot be cancelled.
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={handleCloseDeleteModal}
                            disabled={deleteLoading}
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                            Keep Resignation
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleConfirmDelete}
                            disabled={deleteLoading || resignationToDelete?.status === 'completed'}
                        >
                            {deleteLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Cancelling...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Cancel Resignation
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeResignationPage;