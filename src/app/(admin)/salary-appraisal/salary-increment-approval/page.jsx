'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal, Accordion
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const SalaryIncrementApprovalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-increment-approval', ['view', 'approve', 'reject']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [filteredDesignations, setFilteredDesignations] = useState([]);
    const [recommendedLocation, setRecommendedLocation] = useState('');
    const [recommendedDepartment, setRecommendedDepartment] = useState('');

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [approvalAction, setApprovalAction] = useState('');
    const [comments, setComments] = useState('');

    // Recommendation States
    const [recommendedIncrement, setRecommendedIncrement] = useState('');
    const [recommendedSalaryStructure, setRecommendedSalaryStructure] = useState('');
    const [recommendedDesignation, setRecommendedDesignation] = useState('');

    // Override Confirmation Modal States
    const [showOverrideModal, setShowOverrideModal] = useState(false);
    const [pendingOverrideAction, setPendingOverrideAction] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // API Functions
    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDepartments = useCallback(async (locationId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/?location_id=${locationId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAllApprovals = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllApprovals(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            showAlert('Failed to load approval requests', 'danger');
            setAllApprovals([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchSalaryStructures = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDesignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDesignations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEffectiveRecommendations = async (approvalId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${approvalId}/effective-recommendations/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching effective recommendations:', error);
        }
        return null;
    };

    const approveRequest = async (approvalId, approvalComments, recommendations) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${approvalId}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    comments: approvalComments || 'Approved',
                    recommended_salary_increment: recommendations.increment || null,
                    recommended_salary_structure_id: recommendations.salaryStructure || null,
                    recommended_designation_id: recommendations.designation || null
                })
            });

            if (response.ok) {
                const result = await response.json();
                if (result.is_final_approval) {
                    showAlert('Final approval granted! Salary increment request has been approved.', 'success');
                } else {
                    showAlert('Approval granted successfully. Request forwarded to next layer.', 'success');
                }
                await fetchAllApprovals();
                handleCloseApprovalModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to approve: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to approve request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectRequest = async (approvalId, approvalComments) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject requests', 'warning');
            return;
        }

        if (!approvalComments?.trim()) {
            showAlert('Rejection reason is required', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${approvalId}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comments: approvalComments })
            });

            if (response.ok) {
                showAlert('Salary increment request rejected successfully', 'success');
                await fetchAllApprovals();
                handleCloseApprovalModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to reject: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to reject request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowApprovalModal = async (action, approval) => {
        if (action === 'approve' && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve requests', 'warning');
            return;
        }
        if (action === 'reject' && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject requests', 'warning');
            return;
        }

        // Check if this is an override action
        const isOverrideAction = approval.can_override &&
            ((action === 'approve' && approval.status === 'Rejected') ||
                (action === 'reject' && approval.status === 'Approved'));

        if (isOverrideAction) {
            handleOverrideConfirmation(action, approval);
            return;
        }

        // Fetch effective recommendations
        const effectiveData = await fetchEffectiveRecommendations(approval.id);
        if (effectiveData) {
            approval.effective_recommendations = effectiveData.effective_recommendations;
        }

        setApprovalAction(action);
        setSelectedApproval(approval);
        setComments('');
        setRecommendedIncrement('');
        setRecommendedSalaryStructure('');
        setRecommendedDesignation('');
        setRecommendedLocation('');        // Add this
        setRecommendedDepartment('');      // Add this
        setFilteredDesignations([]);       // Add this
        setShowApprovalModal(true);
    };

    const handleShowDetails = async (approval) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${approval.id}/fetch-a-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                data.can_override = calculateCanOverride(data);
                
                // Fetch effective recommendations
                const effectiveData = await fetchEffectiveRecommendations(data.id);
                if (effectiveData) {
                    data.effective_recommendations = effectiveData.effective_recommendations;
                }
                
                setSelectedApproval(data);
                setShowDetailsModal(true);
            } else {
                throw new Error('Failed to fetch approval details');
            }
        } catch (error) {
            showAlert('Failed to load approval details', 'danger');
        }
    };

    const handleOverrideConfirmation = (action, approval) => {
        const overrideInfo = {
            action,
            approval,
            isApproveOverride: action === 'approve' && approval.status === 'Rejected',
            isRejectOverride: action === 'reject' && approval.status === 'Approved'
        };

        setPendingOverrideAction(overrideInfo);
        setShowOverrideModal(true);
    };

    const handleOverrideConfirmed = async () => {
        if (pendingOverrideAction) {
            setShowOverrideModal(false);

            // Fetch effective recommendations
            const effectiveData = await fetchEffectiveRecommendations(pendingOverrideAction.approval.id);
            if (effectiveData) {
                pendingOverrideAction.approval.effective_recommendations = effectiveData.effective_recommendations;
            }

            setApprovalAction(pendingOverrideAction.action);
            setSelectedApproval(pendingOverrideAction.approval);
            setComments('');
            setRecommendedIncrement('');
            setRecommendedSalaryStructure('');
            setRecommendedDesignation('');
            setShowApprovalModal(true);
            setPendingOverrideAction(null);
        }
    };

    const handleOverrideCancelled = () => {
        setShowOverrideModal(false);
        setPendingOverrideAction(null);
    };

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setApprovalAction('');
        setComments('');
        setRecommendedIncrement('');
        setRecommendedSalaryStructure('');
        setRecommendedDesignation('');
        setRecommendedLocation('');        // Add this
        setRecommendedDepartment('');      // Add this
        setFilteredDesignations([]);       // Add this
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedApproval(null);
    };

    const handleSubmitApproval = () => {
        if (approvalAction === 'approve') {
            approveRequest(selectedApproval.id, comments, {
                increment: recommendedIncrement,
                salaryStructure: recommendedSalaryStructure,
                designation: recommendedDesignation
            });
        } else if (approvalAction === 'reject') {
            rejectRequest(selectedApproval.id, comments);
        }
    };

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedStatus('');
        setCurrentPage(1);
    };

    const formatComments = useCallback((comments) => {
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return '-';
        }

        const timestamps = Object.keys(comments).sort().reverse();
        const latestTimestamp = timestamps[0];
        const latestComment = comments[latestTimestamp];

        if (timestamps.length === 1) {
            return `${latestComment} (${latestTimestamp})`;
        } else {
            return `${latestComment} (${latestTimestamp}) +${timestamps.length - 1} more`;
        }
    }, []);

    const getAllCommentsFormatted = useCallback((comments) => {
        if (!comments || typeof comments !== 'object' || Object.keys(comments).length === 0) {
            return [];
        }

        return Object.keys(comments)
            .sort()
            .reverse()
            .map(timestamp => ({
                timestamp,
                comment: comments[timestamp]
            }));
    }, []);

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
        };
        return statusMap[status?.toLowerCase()] || 'secondary';
    };

    const calculateCanOverride = useCallback((approval) => {
        if (!approval.signatory_layer_number || !approval.highest_layer_number) {
            return false;
        }
        return approval.signatory_layer_number === approval.highest_layer_number;
    }, []);

    const filteredApprovals = useMemo(() => {
        let filtered = allApprovals;

        if (!Array.isArray(filtered)) {
            return [];
        }

        filtered = filtered.filter(approval => {
            const matchesSearch = searchTerm === '' ||
                approval.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                approval.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = selectedStatus === '' || approval.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        filtered = filtered.map(approval => ({
            ...approval,
            can_override: calculateCanOverride(approval)
        }));

        filtered.sort((a, b) => {
            const statusOrder = { 'Pending': 0, 'Approved': 1, 'Rejected': 2 };
            const aOrder = statusOrder[a.status] ?? 2;
            const bOrder = statusOrder[b.status] ?? 2;
            return aOrder - bOrder;
        });

        return filtered;
    }, [allApprovals, searchTerm, selectedStatus, calculateCanOverride]);

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchAllApprovals(),
                    fetchSalaryStructures(),
                    fetchLocations(),
                    fetchDesignations()  // Make sure this is called
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals, fetchSalaryStructures, fetchDesignations, fetchLocations]);

    // Filter designations based on selected department
    useEffect(() => {
        if (recommendedDepartment && designations.length > 0) {
            const filtered = designations.filter(
                designation => designation.department?.toString() === recommendedDepartment.toString()
            );
            setFilteredDesignations(filtered);
            
            // Clear designation if current selection is not in filtered list
            if (recommendedDesignation && !filtered.some(d => d.id.toString() === recommendedDesignation.toString())) {
                setRecommendedDesignation('');
            }
        } else {
            setFilteredDesignations([]);
            setRecommendedDesignation('');
        }
    }, [recommendedDepartment, designations, recommendedDesignation]);

    // Fetch locations when company is available
    useEffect(() => {
        fetchLocations();
    }, [fetchLocations]);

    // Fetch departments when location changes
    useEffect(() => {
        if (recommendedLocation) {
            fetchDepartments(recommendedLocation);
        } else {
            setDepartments([]);
            setRecommendedDepartment('');
            setFilteredDesignations([]);
            setRecommendedDesignation('');
        }
    }, [recommendedLocation, fetchDepartments]);

    // Clear downstream selections when location changes
    useEffect(() => {
        setRecommendedDepartment('');
        setRecommendedDesignation('');
    }, [recommendedLocation]);

    // Clear designation when department changes
    useEffect(() => {
        setRecommendedDesignation('');
    }, [recommendedDepartment]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="Increment Approvals" />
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
                <PageTitle subName="Salary Appraisal" title="Increment Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading approval requests...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-increment-approval" requiredAction="view">
            <>
                <PageTitle subName="Salary Appraisal" title="Salary Increment Approvals" />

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
                                        Increment Approval Management
                                    </CardTitle>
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
                                                    placeholder="Search by employee, company..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Status</Form.Label>
                                            <Form.Select
                                                value={selectedStatus}
                                                onChange={(e) => setSelectedStatus(e.target.value)}
                                            >
                                                {statusOptions.map(option => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedStatus}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Override Authority Info */}
                                {filteredApprovals.some(approval => approval.can_override) && (
                                    <div className="mt-3">
                                        <Alert variant="info" className="mb-0">
                                            <div className="d-flex align-items-start">
                                                <IconifyIcon icon="solar:shield-star-broken" className="me-2 mt-1" />
                                                <div>
                                                    <strong>Override Authority Detected</strong>
                                                    <p className="mb-0 small">
                                                        As a highest-layer approver, you can override previous decisions on some requests.
                                                    </p>
                                                </div>
                                            </div>
                                        </Alert>
                                    </div>
                                )}

                                {/* Filter Summary */}
                                {(searchTerm || selectedStatus) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredApprovals.length} of {allApprovals.length} approvals
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedStatus && <span className="ms-1">• Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentApprovals.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Approvals Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredApprovals.length === 0 && allApprovals.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'No salary increment approvals found.'}
                                        </p>
                                        {filteredApprovals.length === 0 && allApprovals.length > 0 && (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Current Salary</th>
                                                    <th>Requested</th>
                                                    <th>Layer</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentApprovals.map((approval, idx) => (
                                                    <tr key={approval.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{approval.employee_name}</div>
                                                            <small className="text-muted">{approval.employee_id}</small>
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium">৳{formatCurrency(approval.current_salary)}</div>
                                                        </td>
                                                        <td>
                                                            <div className="text-success">+৳{formatCurrency(approval.requested_increment)}</div>
                                                            <small className="text-muted">
                                                                ({((approval.requested_increment / approval.current_salary) * 100).toFixed(2)}%)
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <Badge bg="primary">
                                                                    Layer {approval.signatory_layer_number}
                                                                </Badge>
                                                                {approval.can_override && (
                                                                    <div className="mt-1">
                                                                        <Badge bg="warning" className="small">
                                                                            <IconifyIcon icon="solar:shield-star-broken" className="me-1" />
                                                                            Highest
                                                                        </Badge>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-column align-items-start">
                                                                <Badge bg={getStatusBadge(approval.status)}>
                                                                    {approval.status}
                                                                </Badge>
                                                                {approval.can_override && approval.status !== 'Pending' && (
                                                                    <small className="text-muted mt-1" style={{ fontSize: '10px' }}>
                                                                        Can override
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetails(approval)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>

                                                                {uiPermissions.canApprove && (
                                                                    (approval.status === 'Pending' ||
                                                                        (approval.can_override && approval.status === 'Rejected')) && (
                                                                        <Button
                                                                            variant={approval.status === 'Rejected' ? 'success' : 'soft-success'}
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('approve', approval)}
                                                                            disabled={submitting}
                                                                            title="Approve"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </Button>
                                                                    )
                                                                )}

                                                                {uiPermissions.canReject && (
                                                                    (approval.status === 'Pending' ||
                                                                        (approval.can_override && approval.status === 'Approved')) && (
                                                                        <Button
                                                                            variant={approval.status === 'Approved' ? 'danger' : 'soft-danger'}
                                                                            size="sm"
                                                                            onClick={() => handleShowApprovalModal('reject', approval)}
                                                                            disabled={submitting}
                                                                            title="Reject"
                                                                        >
                                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                                        </Button>
                                                                    )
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredApprovals.length)} of {filteredApprovals.length} approvals
                                        </div>
                                        <nav>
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

                {/* Approval Action Modal */}
                <Modal show={showApprovalModal} onHide={handleCloseApprovalModal} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                className="me-2"
                            />
                            {(() => {
                                const isOverride = selectedApproval?.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                if (isOverride) {
                                    return approvalAction === 'approve'
                                        ? 'Override and Approve Increment Request'
                                        : 'Override and Reject Increment Request';
                                } else {
                                    return approvalAction === 'approve'
                                        ? 'Approve Increment Request'
                                        : 'Reject Increment Request';
                                }
                            })()}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                {/* Employee & Request Information */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Employee Request Details</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Employee:</strong> {selectedApproval.employee_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Employee ID:</strong> {selectedApproval.employee_id}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Company:</strong> {selectedApproval.company_name}
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Current Salary:</strong> ৳{formatCurrency(selectedApproval.current_salary)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Requested Increment:</strong>{' '}
                                                    <span className="text-success">+৳{formatCurrency(selectedApproval.requested_increment)}</span>
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Expected Salary:</strong>{' '}
                                                    <span className="text-primary">
                                                        ৳{formatCurrency(parseFloat(selectedApproval.current_salary) + parseFloat(selectedApproval.requested_increment))}
                                                    </span>
                                                </div>
                                            </Col>
                                        </Row>
                                        <div className="mt-2">
                                            <strong>Request Status:</strong>{' '}
                                            <Badge bg={getStatusBadge(selectedApproval.request_status)}>
                                                {selectedApproval.request_status}
                                            </Badge>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Previous Layer Recommendations */}
                                {selectedApproval.effective_recommendations && (
                                    <Card className="border mb-3">
                                        <CardHeader className="bg-light">
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:hierarchy-square-broken" className="me-2" />
                                                Previous Layer Recommendations
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            {selectedApproval.effective_recommendations.effective_salary_increment?.value ? (
                                                <div className="mb-3">
                                                    <Alert variant="info" className="mb-2">
                                                        <strong>Recommended by Previous Layers:</strong>
                                                    </Alert>
                                                    
                                                    <Row>
                                                        <Col md={4}>
                                                            <div className="p-3 border rounded bg-light">
                                                                <small className="text-muted d-block">Salary Increment</small>
                                                                {selectedApproval.effective_recommendations.effective_salary_increment.value ? (
                                                                    <>
                                                                        <h5 className="mb-0 text-success">
                                                                            +৳{formatCurrency(selectedApproval.effective_recommendations.effective_salary_increment.value)}
                                                                        </h5>
                                                                        <small className="text-muted">
                                                                            From Layer {selectedApproval.effective_recommendations.effective_salary_increment.source_layer}
                                                                        </small>
                                                                    </>
                                                                ) : (
                                                                    <div className="text-muted">Using employee&apos;s request</div>
                                                                )}
                                                            </div>
                                                        </Col>
                                                        <Col md={4}>
                                                            <div className="p-3 border rounded bg-light">
                                                                <small className="text-muted d-block">Salary Structure</small>
                                                                {selectedApproval.effective_recommendations.effective_salary_structure.value ? (
                                                                    <>
                                                                        <h6 className="mb-0">
                                                                            {selectedApproval.effective_recommendations.effective_salary_structure.value.name}
                                                                        </h6>
                                                                        <small className="text-muted">
                                                                            From Layer {selectedApproval.effective_recommendations.effective_salary_structure.source_layer}
                                                                        </small>
                                                                    </>
                                                                ) : (
                                                                    <div className="text-muted">No change recommended</div>
                                                                )}
                                                            </div>
                                                        </Col>
                                                        <Col md={4}>
                                                            <div className="p-3 border rounded bg-light">
                                                                <small className="text-muted d-block">Designation</small>
                                                                {selectedApproval.effective_recommendations.effective_designation.value ? (
                                                                    <>
                                                                        <h6 className="mb-0">
                                                                            {selectedApproval.effective_recommendations.effective_designation.value.title}
                                                                        </h6>
                                                                        <small className="text-muted">
                                                                            From Layer {selectedApproval.effective_recommendations.effective_designation.source_layer}
                                                                        </small>
                                                                    </>
                                                                ) : (
                                                                    <div className="text-muted">No change recommended</div>
                                                                )}
                                                            </div>
                                                        </Col>
                                                    </Row>
                                                </div>
                                            ) : (
                                                <Alert variant="secondary" className="mb-0">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    No previous layer recommendations. This is the first approval layer.
                                                </Alert>
                                            )}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Override Warning */}
                                {selectedApproval.can_override &&
                                    ((approvalAction === 'approve' && selectedApproval.status === 'Rejected') ||
                                        (approvalAction === 'reject' && selectedApproval.status === 'Approved')) && (
                                        <Alert variant="warning" className="mb-3">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                            <strong>Override Action:</strong> You are overriding the current {selectedApproval.status.toLowerCase()} status.
                                        </Alert>
                                    )}

                                {/* Your Recommendations (Only for Approve) */}
                                {approvalAction === 'approve' && (
                                    <Card className="border mb-3 border-success">
                                        <CardHeader className="bg-success bg-opacity-10">
                                            <h6 className="mb-0 text-success">
                                                <IconifyIcon icon="solar:star-broken" className="me-2" />
                                                Your Recommendations (Optional)
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <Alert variant="info" className="mb-3">
                                                <small>
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                    You can modify the increment amount, salary structure, or designation. 
                                                    Leave blank to approve the employee&apos;s original request or previous recommendations.
                                                </small>
                                            </Alert>

                                            <Row>
                                                <Col md={12}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>
                                                            Recommended Increment Amount (৳)
                                                        </Form.Label>
                                                        <Form.Control
                                                            type="number"
                                                            value={recommendedIncrement}
                                                            onChange={(e) => setRecommendedIncrement(e.target.value)}
                                                            placeholder="Enter amount or leave blank"
                                                            min="0"
                                                            step="0.01"
                                                        />
                                                        <Form.Text className="text-muted">
                                                            Leave blank to use {selectedApproval.effective_recommendations?.effective_salary_increment?.value 
                                                                ? 'previous recommendation' 
                                                                : "employee's request"}
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                            </Row>

                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>
                                                            Recommended Salary Structure
                                                        </Form.Label>
                                                        <Form.Select
                                                            value={recommendedSalaryStructure}
                                                            onChange={(e) => setRecommendedSalaryStructure(e.target.value)}
                                                        >
                                                            <option value="">No change</option>
                                                            {salaryStructures.map(structure => (
                                                                <option key={structure.id} value={structure.id}>
                                                                    {structure.structure_name}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                        <Form.Text className="text-muted">
                                                            Optional: Recommend a new structure
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                            </Row>

                                            {/* Cascading Designation Selection */}
                                            <div className="border rounded p-3 bg-light mb-3">
                                                <h6 className="mb-3">Recommended Designation (Optional)</h6>
                                                <Row>
                                                    <Col md={4}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Location</Form.Label>
                                                            <Form.Select
                                                                value={recommendedLocation}
                                                                onChange={(e) => setRecommendedLocation(e.target.value)}
                                                            >
                                                                <option value="">Select Location</option>
                                                                {locations.map(location => (
                                                                    <option key={location.id} value={location.id}>
                                                                        {location.name}
                                                                    </option>
                                                                ))}
                                                            </Form.Select>
                                                            <Form.Text className="text-muted">
                                                                Step 1: Choose location
                                                            </Form.Text>
                                                        </Form.Group>
                                                    </Col>
                                                    <Col md={4}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Department</Form.Label>
                                                            <Form.Select
                                                                value={recommendedDepartment}
                                                                onChange={(e) => setRecommendedDepartment(e.target.value)}
                                                                disabled={!recommendedLocation}
                                                            >
                                                                <option value="">Select Department</option>
                                                                {departments.map(department => (
                                                                    <option key={department.id} value={department.id}>
                                                                        {department.name}
                                                                    </option>
                                                                ))}
                                                            </Form.Select>
                                                            <Form.Text className="text-muted">
                                                                Step 2: Choose department
                                                            </Form.Text>
                                                        </Form.Group>
                                                    </Col>
                                                    <Col md={4}>
                                                        <Form.Group className="mb-3">
                                                            <Form.Label>Designation</Form.Label>
                                                            <Form.Select
                                                                value={recommendedDesignation}
                                                                onChange={(e) => setRecommendedDesignation(e.target.value)}
                                                                disabled={!recommendedDepartment}
                                                            >
                                                                <option value="">Select Designation</option>
                                                                {filteredDesignations.map(designation => (
                                                                    <option key={designation.id} value={designation.id}>
                                                                        {designation.title}
                                                                    </option>
                                                                ))}
                                                            </Form.Select>
                                                            <Form.Text className="text-muted">
                                                                Step 3: Choose designation
                                                            </Form.Text>
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                                {!recommendedLocation && (
                                                    <Alert variant="secondary" className="mb-0">
                                                        <small>Select a location to start choosing a designation</small>
                                                    </Alert>
                                                )}
                                                {recommendedLocation && !recommendedDepartment && (
                                                    <Alert variant="secondary" className="mb-0">
                                                        <small>Select a department to see available designations</small>
                                                    </Alert>
                                                )}
                                                {recommendedDepartment && filteredDesignations.length === 0 && (
                                                    <Alert variant="warning" className="mb-0">
                                                        <small>No designations found for the selected department</small>
                                                    </Alert>
                                                )}
                                            </div>

                                            {/* Calculation Preview */}
                                            {recommendedIncrement && (
                                                <Alert variant="success" className="mb-0">
                                                    <strong>Your Recommendation:</strong>
                                                    <div className="mt-2">
                                                        Increment: <strong>+৳{formatCurrency(recommendedIncrement)}</strong>
                                                        {' '}→ New Salary: <strong>৳{formatCurrency(parseFloat(selectedApproval.current_salary) + parseFloat(recommendedIncrement))}</strong>
                                                    </div>
                                                    {recommendedSalaryStructure && (
                                                        <div className="mt-1">
                                                            Salary Structure: <strong>{salaryStructures.find(s => s.id.toString() === recommendedSalaryStructure)?.structure_name}</strong>
                                                        </div>
                                                    )}
                                                    {recommendedDesignation && (
                                                        <div className="mt-1">
                                                            New Designation: <strong>{filteredDesignations.find(d => d.id.toString() === recommendedDesignation)?.title}</strong>
                                                        </div>
                                                    )}
                                                </Alert>
                                            )}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Comments */}
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {(() => {
                                            const isOverride = selectedApproval?.can_override &&
                                                ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                    (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                            if (approvalAction === 'approve') {
                                                return isOverride ? 'Override Reason' : 'Comments';
                                            } else {
                                                return isOverride ? 'Override Reason' : 'Rejection Reason';
                                            }
                                        })()}
                                        {approvalAction === 'reject' && <span className="text-danger">*</span>}
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={(() => {
                                            const isOverride = selectedApproval?.can_override &&
                                                ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                    (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                            if (approvalAction === 'approve') {
                                                return isOverride
                                                    ? 'Enter reason for overriding the rejection...'
                                                    : 'Enter any comments for approval...';
                                            } else {
                                                return isOverride
                                                    ? 'Enter reason for overriding the approval...'
                                                    : 'Please provide a reason for rejection...';
                                            }
                                        })()}
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseApprovalModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitApproval}
                            disabled={submitting || (approvalAction === 'reject' && !comments.trim())}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {(() => {
                                        const isOverride = selectedApproval?.can_override &&
                                            ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                        if (approvalAction === 'approve') {
                                            return isOverride ? 'Overriding...' : 'Approving...';
                                        } else {
                                            return isOverride ? 'Overriding...' : 'Rejecting...';
                                        }
                                    })()}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                        className="me-1"
                                    />
                                    {(() => {
                                        const isOverride = selectedApproval?.can_override &&
                                            ((approvalAction === 'approve' && selectedApproval?.status === 'Rejected') ||
                                                (approvalAction === 'reject' && selectedApproval?.status === 'Approved'));

                                        if (approvalAction === 'approve') {
                                            return isOverride ? 'Override and Approve' : 'Approve';
                                        } else {
                                            return isOverride ? 'Override and Reject' : 'Reject';
                                        }
                                    })()}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Salary Increment Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedApproval && (
                            <div>
                                {/* Employee Information */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Employee Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Employee:</strong> {selectedApproval.employee_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Employee ID:</strong> {selectedApproval.employee_id}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Company:</strong> {selectedApproval.company_name}
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Request Status:</strong>{' '}
                                                    <Badge bg={getStatusBadge(selectedApproval.request_status)}>
                                                        {selectedApproval.request_status}
                                                    </Badge>
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Approval Layer:</strong> Layer {selectedApproval.signatory_layer_number}
                                                </div>
                                                {selectedApproval.can_override && (
                                                    <div className="mb-2">
                                                        <Badge bg="warning">
                                                            <IconifyIcon icon="solar:shield-star-broken" className="me-1" />
                                                            Override Authority
                                                        </Badge>
                                                    </div>
                                                )}
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Salary Details */}
                                <Card className="border mb-3">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Salary Information</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Current Salary</small>
                                                    <h5 className="mb-0">৳{formatCurrency(selectedApproval.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Requested Increment</small>
                                                    <h5 className="mb-0 text-success">
                                                        +৳{formatCurrency(selectedApproval.requested_increment)}
                                                    </h5>
                                                    <small className="text-muted">
                                                        ({((selectedApproval.requested_increment / selectedApproval.current_salary) * 100).toFixed(2)}%)
                                                    </small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Expected Salary</small>
                                                    <h5 className="mb-0 text-primary">
                                                        ৳{formatCurrency(parseFloat(selectedApproval.current_salary) + parseFloat(selectedApproval.requested_increment))}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center p-3 border rounded">
                                                    <small className="text-muted d-block mb-2">Status</small>
                                                    <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-6">
                                                        {selectedApproval.status}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Layer Recommendations */}
                                {selectedApproval.effective_recommendations && (
                                    <Card className="border mb-3">
                                        <CardHeader className="bg-light">
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:hierarchy-square-broken" className="me-2" />
                                                Effective Recommendations
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <Row>
                                                <Col md={4}>
                                                    <div className="p-3 border rounded">
                                                        <small className="text-muted d-block mb-2">Increment Amount</small>
                                                        {selectedApproval.effective_recommendations.effective_salary_increment?.value ? (
                                                            <>
                                                                <h5 className="text-success">
                                                                    +৳{formatCurrency(selectedApproval.effective_recommendations.effective_salary_increment.value)}
                                                                </h5>
                                                                <small className="text-muted">
                                                                    Layer {selectedApproval.effective_recommendations.effective_salary_increment.source_layer}
                                                                </small>
                                                            </>
                                                        ) : (
                                                            <div className="text-muted">Using employee&apos;s request</div>
                                                        )}
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="p-3 border rounded">
                                                        <small className="text-muted d-block mb-2">Salary Structure</small>
                                                        {selectedApproval.effective_recommendations.effective_salary_structure?.value ? (
                                                            <>
                                                                <h6>{selectedApproval.effective_recommendations.effective_salary_structure.value.name}</h6>
                                                                <small className="text-muted">
                                                                    Layer {selectedApproval.effective_recommendations.effective_salary_structure.source_layer}
                                                                </small>
                                                            </>
                                                        ) : (
                                                            <div className="text-muted">No change</div>
                                                        )}
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="p-3 border rounded">
                                                        <small className="text-muted d-block mb-2">Designation</small>
                                                        {selectedApproval.effective_recommendations.effective_designation?.value ? (
                                                            <>
                                                                <h6>{selectedApproval.effective_recommendations.effective_designation.value.title}</h6>
                                                                <small className="text-muted">
                                                                    Layer {selectedApproval.effective_recommendations.effective_designation.source_layer}
                                                                </small>
                                                            </>
                                                        ) : (
                                                            <div className="text-muted">No change</div>
                                                        )}
                                                    </div>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Comments History */}
                                {selectedApproval.comments && Object.keys(selectedApproval.comments || {}).length > 0 && (
                                    <Card className="border mb-3">
                                        <CardHeader className="bg-light">
                                            <h6 className="mb-0">Comments History</h6>
                                        </CardHeader>
                                        <CardBody>
                                            {getAllCommentsFormatted(selectedApproval.comments).map(({ timestamp, comment }, idx) => (
                                                <div key={idx} className="mb-2 pb-2 border-bottom">
                                                    <div className="small text-muted mb-1">{timestamp}</div>
                                                    <div>{comment}</div>
                                                </div>
                                            ))}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Timeline */}
                                <Card className="border">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">Timeline</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <div><strong>Created:</strong> {new Date(selectedApproval.created_at).toLocaleString()}</div>
                                        <div><strong>Last Updated:</strong> {new Date(selectedApproval.updated_at).toLocaleString()}</div>
                                        {selectedApproval.action_by_details && (
                                            <div className="mt-2">
                                                <strong>Action By:</strong> {selectedApproval.action_by_details.name} ({selectedApproval.action_by_details.employee_id})
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Override Confirmation Modal */}
                <Modal show={showOverrideModal} onHide={handleOverrideCancelled} centered size="lg">
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title className="d-flex align-items-center">
                            <div className="rounded-circle bg-warning bg-opacity-10 p-2 me-3">
                                <IconifyIcon
                                    icon="solar:shield-warning-broken"
                                    className="text-warning"
                                    style={{ fontSize: '24px' }}
                                />
                            </div>
                            <div>
                                <h5 className="mb-0">Override Confirmation Required</h5>
                                <small className="text-muted">Highest-layer approver action</small>
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-0">
                        {pendingOverrideAction && (
                            <div>
                                <Alert variant="warning" className="mb-4 border-0" style={{ backgroundColor: '#fff8e1' }}>
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon
                                            icon="solar:danger-triangle-broken"
                                            className="me-3 mt-1 text-warning"
                                            style={{ fontSize: '20px' }}
                                        />
                                        <div className="flex-grow-1">
                                            <h6 className="mb-2 text-warning">
                                                {pendingOverrideAction.isApproveOverride ? 'Override Rejection' : 'Override Approval'}
                                            </h6>
                                            <p className="mb-0">
                                                {pendingOverrideAction.isApproveOverride &&
                                                    "You are about to override a rejected salary increment request."}
                                                {pendingOverrideAction.isRejectOverride &&
                                                    "You are about to override an approved salary increment request."}
                                            </p>
                                        </div>
                                    </div>
                                </Alert>

                                <Card className="mb-3 border-0 shadow-sm">
                                    <CardHeader className="bg-light border-0">
                                        <h6 className="mb-0">Request Details</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <div className="mb-2">
                                            <strong>Employee:</strong> {pendingOverrideAction.approval.employee_name}
                                        </div>
                                        <div className="mb-2">
                                            <strong>Current Status:</strong>{' '}
                                            <Badge bg={getStatusBadge(pendingOverrideAction.approval.status)}>
                                                {pendingOverrideAction.approval.status}
                                            </Badge>
                                        </div>
                                        <div>
                                            <strong>Increment Request:</strong> +৳{formatCurrency(pendingOverrideAction.approval.requested_increment)}
                                        </div>
                                    </CardBody>
                                </Card>

                                <div className="text-center mb-3">
                                    <div className="d-flex align-items-center justify-content-center">
                                        <Badge bg={getStatusBadge(pendingOverrideAction.approval.status)} className="px-3 py-2">
                                            Current: {pendingOverrideAction.approval.status}
                                        </Badge>
                                        <IconifyIcon icon="solar:arrow-right-broken" className="mx-3 text-muted" />
                                        <Badge
                                            bg={pendingOverrideAction.isApproveOverride ? 'success' : 'danger'}
                                            className="px-3 py-2"
                                        >
                                            New: {pendingOverrideAction.isApproveOverride ? 'Approved' : 'Rejected'}
                                        </Badge>
                                    </div>
                                </div>

                                <Alert variant="light" className="border mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:lightbulb-broken" className="me-1 text-primary" />
                                        As a highest-layer approver, you have authority to override this decision.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="outline-secondary" onClick={handleOverrideCancelled} className="px-4">
                            Cancel
                        </Button>
                        <Button
                            variant={pendingOverrideAction?.isApproveOverride ? "success" : "danger"}
                            onClick={handleOverrideConfirmed}
                            className="px-4"
                        >
                            {pendingOverrideAction?.isApproveOverride ? "Proceed to Approve" : "Proceed to Reject"}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryIncrementApprovalPage;