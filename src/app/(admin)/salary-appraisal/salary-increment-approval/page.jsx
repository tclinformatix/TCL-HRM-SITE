'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Button, Card, CardBody, CardFooter, CardHeader, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryIncrementApprovalsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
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

    // Single Approval View States
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [approvalNotFound, setApprovalNotFound] = useState(false);

    const [designations, setDesignations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [recommendedSalaryStructure, setRecommendedSalaryStructure] = useState('');
    const [recommendedDesignation, setRecommendedDesignation] = useState('');
    const [recommendedDepartment, setRecommendedDepartment] = useState('');
    const [recommendedLocation, setRecommendedLocation] = useState('');
    const [calculatedNewSalary, setCalculatedNewSalary] = useState(0);
    const [calculatedIncrementAmount, setCalculatedIncrementAmount] = useState(0);
    const [currentEmployeeAssignment, setCurrentEmployeeAssignment] = useState(null);

    // State Management
    const [allApprovals, setAllApprovals] = useState([]);
    const [filteredApprovals, setFilteredApprovals] = useState([]);
    const [detailedApprovalData, setDetailedApprovalData] = useState(null);
    const [loadingDetailedData, setLoadingDetailedData] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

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
    const [recommendedPercentage, setRecommendedPercentage] = useState('');
    const [effectiveRecommendations, setEffectiveRecommendations] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState(''); // ADD THIS LINE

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

    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
        };
        return statusMap[status] || 'secondary';
    };

    // API Functions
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
                setAllApprovals(data);
            } else {
                throw new Error('Failed to fetch approvals');
            }
        } catch (error) {
            console.error('Error fetching approvals:', error);
            showAlert('Failed to load salary increment approvals', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchCurrentAssignment = useCallback(async (employeeId) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-current-assignment/?employee_id=${employeeId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            if (response.ok) {
                const data = await response.json();
                setCurrentEmployeeAssignment(data);
            }
        } catch (error) {
            console.error('Error fetching current assignment:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSingleApproval = useCallback(async (id) => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${id}/fetch-a-approval/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSingleApprovalData(data);
                setApprovalNotFound(false);
            } else if (response.status === 404) {
                setApprovalNotFound(true);
                setSingleApprovalData(null);
            } else {
                throw new Error('Failed to fetch approval');
            }
        } catch (error) {
            console.error('Error fetching single approval:', error);
            setApprovalNotFound(true);
            setSingleApprovalData(null);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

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
                setSalaryStructures(data);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const handleApprove = async () => {
        if (!comments.trim()) {
            showAlert('Comments are required for approval', 'danger');
            return;
        }

        if (!selectedApproval) return;

        setSubmitting(true);
        try {
            const requestBody = {
                comments: comments,
            };

            if (recommendedPercentage) {
                requestBody.recommended_salary_increment_percentage = parseFloat(recommendedPercentage);
            }
            if (recommendedSalaryStructure) {
                requestBody.recommended_salary_structure_id = parseInt(recommendedSalaryStructure);
            }
            if (recommendedDesignation) {
                requestBody.recommended_designation_id = parseInt(recommendedDesignation);
            }
            if (recommendedDepartment) {
                requestBody.recommended_department_id = parseInt(recommendedDepartment);
            }
            if (recommendedLocation) {
                requestBody.recommended_working_location_id = parseInt(recommendedLocation);
            }

            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${selectedApproval.id}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });

            if (response.ok) {
                showAlert('Salary increment approved successfully', 'success');
                handleCloseApprovalModal();
                if (singleViewMode) {
                    fetchSingleApproval(singleApprovalId);
                } else {
                    fetchAllApprovals();
                }
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to approve increment');
                throw new Error(errorData.error || 'Failed to approve');
            }
        } catch (error) {
        } finally {
            setSubmitting(false);
        }
    };

    const handleReject = async () => {
        if (!selectedApproval || !comments.trim()) {
            showAlert('Rejection reason is required', 'danger');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${selectedApproval.id}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    comments: comments,
                }),
            });

            if (response.ok) {
                showAlert('Salary increment rejected successfully', 'success');
                handleCloseApprovalModal();
                if (singleViewMode) {
                    fetchSingleApproval(singleApprovalId);
                } else {
                    fetchAllApprovals();
                }
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to reject increment'); // ADD THIS LINE
                throw new Error(errorData.error || 'Failed to reject');
            }
        } catch (error) {
        } finally {
            setSubmitting(false);
        }
    };

    const handleShowApprovalModal = useCallback(async (action, approval) => {
        setApprovalAction(action);
        setSelectedApproval(approval);
        setComments('');
        setRecommendedPercentage('');
        setRecommendedDesignation('');
        setRecommendedDepartment('');
        setRecommendedLocation('');
        setRecommendedSalaryStructure('');
        setShowApprovalModal(true);
        setModalError('');

        // Fetch current assignment
        if (approval?.employee_id) {
            await fetchCurrentAssignment(approval.employee_id);
        }
    }, [fetchCurrentAssignment]);

    const handleCloseApprovalModal = () => {
        setShowApprovalModal(false);
        setSelectedApproval(null);
        setComments('');
        setRecommendedPercentage('');
        setRecommendedSalaryStructure('');
        setEffectiveRecommendations(null);
        setCurrentEmployeeAssignment(null); // Add this line
    };

    const handleShowDetails = async (approval) => {
        setSelectedApproval(approval);
        setShowDetailsModal(true);

        // Fetch current assignment for the details modal
        if (approval?.employee_id) {
            await fetchCurrentAssignment(approval.employee_id);
        }
    };

    const handleSeeAll = () => {
        router.push('/salary-appraisal/salary-increment-approval');
        setSingleViewMode(false);
        setSingleApprovalId(null);
        setSingleApprovalData(null);
        setApprovalNotFound(false);
    };

    // Helper functions to get names from IDs
    const getDesignationName = (designationId) => {
        const designation = designations.find(d => d.id === designationId);
        return designation ? designation.title : 'N/A';
    };

    const getDepartmentName = (departmentId) => {
        const department = departments.find(d => d.id === departmentId);
        return department ? department.name : 'N/A';
    };

    const getLocationName = (locationId) => {
        const location = locations.find(l => l.id === locationId);
        return location ? location.name : 'N/A';
    };

    const calculateSalaryDetails = (currentSalary, percentage) => {
        const salary = parseFloat(currentSalary) || 0;
        const percent = parseFloat(percentage) || 0;
        const incrementAmount = (salary * percent) / 100;
        const newSalary = salary + incrementAmount;
        return { incrementAmount, newSalary };
    };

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
                setDesignations(data);
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDepartments = useCallback(async () => {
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
        }
    }, [API_BASE_URL, API_TOKEN]);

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
                setLocations(data);
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const getSalaryStructureName = (structureId) => {
        const structure = salaryStructures.find(s => s.id === structureId);
        return structure ? structure.name : 'N/A';
    };

    // Call these in useEffect
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDesignations();
            fetchDepartments();
            fetchLocations();
            fetchSalaryStructures();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchDesignations, fetchDepartments, fetchLocations, fetchSalaryStructures]);

    useEffect(() => {
        if (recommendedPercentage && selectedApproval) {
            const { incrementAmount, newSalary } = calculateSalaryDetails(
                selectedApproval.current_salary,
                recommendedPercentage
            );
            setCalculatedIncrementAmount(incrementAmount);
            setCalculatedNewSalary(newSalary);
        } else if (selectedApproval) {
            const { incrementAmount, newSalary } = calculateSalaryDetails(
                selectedApproval.current_salary,
                selectedApproval.requested_increment_percentage
            );
            setCalculatedIncrementAmount(incrementAmount);
            setCalculatedNewSalary(newSalary);
        }
    }, [recommendedPercentage, selectedApproval]);

    // Filtering
    useEffect(() => {
        let filtered = [...allApprovals];

        if (selectedStatus) {
            filtered = filtered.filter(a => a.status === selectedStatus);
        }

        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filtered = filtered.filter(a =>
                a.employee_name?.toLowerCase().includes(search) ||
                a.employee_id?.toLowerCase().includes(search) ||
                a.id?.toString().includes(search)
            );
        }

        setFilteredApprovals(filtered);
    }, [allApprovals, selectedStatus, searchTerm]);

    const clearFilters = () => {
        setSearchTerm('');
        setSelectedStatus('');
    };

    // Pagination
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentApprovals = filteredApprovals.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedStatus]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            const loadData = async () => {
                setLoading(true);
                await fetchAllApprovals();
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchAllApprovals, singleViewMode]);

    useEffect(() => {
        const id = searchParams.get('id');

        if (id && !permissionsLoading && uiPermissions.canView) {
            if (!singleViewMode || singleApprovalId !== id) {
                setSingleViewMode(true);
                setSingleApprovalId(id);
                fetchSingleApproval(id);
            }
        } else if (!id && singleViewMode) {
            setSingleViewMode(false);
            setSingleApprovalId(null);
            setSingleApprovalData(null);
            setApprovalNotFound(false);
        }
    }, [searchParams, permissionsLoading, uiPermissions.canView, singleViewMode, singleApprovalId, fetchSingleApproval]);

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Salary Appraisal" title="Salary Increment Approvals" />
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
                <PageTitle subName="Salary Appraisal" title="Salary Increment Approvals" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading salary increment approvals...</p>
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

                {singleViewMode ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h5 className="mb-0">
                                            <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                                            Approval Details #{singleApprovalId}
                                        </h5>
                                        <Button variant="outline-primary" size="sm" onClick={handleSeeAll}>
                                            <IconifyIcon icon="solar:list-check-broken" className="me-1" />
                                            See All Approvals
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {approvalNotFound ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-danger mb-3" />
                                            <h5 className="text-danger">404 - Approval Not Found</h5>
                                            <p className="text-muted mb-3">
                                                The approval with ID #{singleApprovalId} does not exist or you don't have permission to view it.
                                            </p>
                                            <Button variant="primary" onClick={handleSeeAll}>
                                                <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                                View All Approvals
                                            </Button>
                                        </div>
                                    ) : singleApprovalData ? (
                                        <div>
                                            {/* Display single approval details here */}
                                            <Row>
                                                <Col md={6}>
                                                    <h6>Employee Information</h6>
                                                    <div className="mb-3">
                                                        <strong>Name:</strong> {singleApprovalData.employee_name}<br />
                                                        <strong>ID:</strong> {singleApprovalData.employee_id}<br />
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <h6>Approval Information</h6>
                                                    <div className="mb-3">
                                                        <strong>Layer:</strong> {singleApprovalData.signatory_layer_number || 'Department Lead'}<br />
                                                        <strong>Status:</strong> <Badge bg={getStatusBadge(singleApprovalData.status)}>{singleApprovalData.status}</Badge><br />
                                                    </div>
                                                </Col>
                                            </Row>

                                            <div className="mb-3">
                                                <h6>Salary Increment Details</h6>
                                                <div className="bg-light p-3 rounded">
                                                    <div><strong>Current Salary:</strong> ৳{formatCurrency(singleApprovalData.current_salary)}</div>
                                                    <div><strong>Requested Increment:</strong> {singleApprovalData.requested_increment_percentage}%</div>
                                                    <div><strong>Status:</strong> <Badge bg={getStatusBadge(singleApprovalData.request_status)}>{singleApprovalData.request_status}</Badge></div>
                                                </div>
                                            </div>

                                            {singleApprovalData.comments && Object.keys(singleApprovalData.comments).length > 0 && (
                                                <div className="mb-3">
                                                    <h6>Comments</h6>
                                                    <div className="bg-light p-3 rounded">
                                                        {Object.entries(singleApprovalData.comments).map(([timestamp, comment], idx) => (
                                                            <div key={idx} className="mb-2">
                                                                <small className="text-muted">{timestamp}:</small>
                                                                <div>{comment}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {singleApprovalData.status === 'Pending' && uiPermissions.canManage && (
                                                <div className="d-flex gap-2 mt-4">
                                                    {uiPermissions.canApprove && (
                                                        <Button variant="success" onClick={() => handleShowApprovalModal('approve', singleApprovalData)}>
                                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                            Approve
                                                        </Button>
                                                    )}
                                                    {uiPermissions.canReject && (
                                                        <Button variant="danger" onClick={() => handleShowApprovalModal('reject', singleApprovalData)}>
                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                            Reject
                                                        </Button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    {!singleViewMode && (
                                        <>
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h5 className="mb-0">
                                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-2" />
                                                    Salary Increment Approvals
                                                </h5>
                                                <div className="text-muted">
                                                    <small>Total: {allApprovals.length} | Pending: {allApprovals.filter(a => a.status === 'Pending').length}</small>
                                                </div>
                                            </div>

                                            {/* Filters */}
                                            <Row className="g-3">
                                                <Col md={6}>
                                                    <Form.Group>
                                                        <InputGroup>
                                                            <InputGroup.Text>
                                                                <IconifyIcon icon="solar:magnifer-broken" />
                                                            </InputGroup.Text>
                                                            <Form.Control
                                                                type="text"
                                                                placeholder="Search by employee name, ID, or request ID..."
                                                                value={searchTerm}
                                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                            />
                                                        </InputGroup>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={3}>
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
                                                </Col>
                                                <Col md={3}>
                                                    <Form.Group>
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

                                            {/* Filter Summary */}
                                            {(searchTerm || selectedStatus) && (
                                                <div className="mt-3">
                                                    <small className="text-muted">
                                                        Showing {filteredApprovals.length} of {allApprovals.length} approvals
                                                        {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                                        {selectedStatus && <span className="ms-1">• Status: {statusOptions.find(s => s.value === selectedStatus)?.label}</span>}
                                                    </small>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </CardHeader>

                                <CardBody className="p-0">
                                    {currentApprovals.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Approvals Found</h5>
                                            <p className="text-muted mb-3">
                                                {filteredApprovals.length === 0 && allApprovals.length > 0
                                                    ? 'Try adjusting your search or filter criteria'
                                                    : 'No approvals found in the system.'
                                                }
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
                                                        <th>Salary Details</th>
                                                        <th>Increment</th>
                                                        <th>Status</th>
                                                        <th>Request Status</th>
                                                        <th style={{ width: '150px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentApprovals.map((approval, idx) => (
                                                        <tr key={approval.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">
                                                                            {approval.employee_name}
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            ID: {approval.employee_id}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="small">
                                                                        Current: ৳{formatCurrency(approval.current_salary)}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        Request #{approval.id}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info">
                                                                    {approval.requested_increment_percentage}%
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(approval.status)}>
                                                                    {approval.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(approval.request_status)}>
                                                                    {approval.request_status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleShowDetails(approval)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>

                                                                    {approval.request_status !== 'Cancelled' && approval.status === 'Pending' && (
                                                                        <>
                                                                            {uiPermissions.canApprove && (
                                                                                <Button
                                                                                    variant="soft-success"
                                                                                    onClick={() => handleShowApprovalModal('approve', approval)}
                                                                                    disabled={submitting}
                                                                                    title="Approve Request"
                                                                                >
                                                                                    <IconifyIcon icon="solar:check-circle-broken" />
                                                                                </Button>
                                                                            )}

                                                                            {uiPermissions.canReject && (
                                                                                <Button
                                                                                    variant="soft-danger"
                                                                                    onClick={() => handleShowApprovalModal('reject', approval)}
                                                                                    disabled={submitting}
                                                                                    title="Reject Request"
                                                                                >
                                                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                                                </Button>
                                                                            )}
                                                                        </>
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
                )}

                {/* Approval Action Modal */}
                <Modal show={showApprovalModal} onHide={handleCloseApprovalModal} centered size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                className="me-2"
                            />
                            {approvalAction === 'approve' ? 'Approve Salary Increment Request' : 'Reject Salary Increment Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                        {selectedApproval && (
                            <div>
                                {/* Employee Information Card */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                                            Employee Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee Name</small>
                                                    <strong>{selectedApproval?.employee_name}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>{selectedApproval?.employee_id}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Designation</small>
                                                    <strong>{getDesignationName(selectedApproval.employee_details?.designation) || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Department</small>
                                                    <strong>{getDepartmentName(selectedApproval.employee_details?.department) || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Location</small>
                                                    <strong>{getLocationName(selectedApproval.employee_details?.location) || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Salary Structure</small>
                                                    <strong>{currentEmployeeAssignment?.structure_name || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Current Salary Details */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:dollar-minimalistic-broken" className="me-2" />
                                            Current Salary Information
                                        </h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <h5 className="mb-0 text-primary">৳{formatCurrency(selectedApproval?.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Requested Increment</small>
                                                    <h5 className="mb-0 text-info">{selectedApproval?.requested_increment_percentage}%</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Requested Amount</small>
                                                    <h5 className="mb-0 text-success">
                                                        ৳{formatCurrency(calculateSalaryDetails(selectedApproval?.current_salary, selectedApproval?.requested_increment_percentage)?.incrementAmount)}
                                                    </h5>
                                                </div>
                                            </Col>
                                        </Row>
                                        <div className="mt-3 text-center">
                                            <Badge bg="secondary" className="fs-6">
                                                Expected New Salary: ৳{formatCurrency(calculateSalaryDetails(selectedApproval.current_salary, selectedApproval.requested_increment_percentage).newSalary)}
                                            </Badge>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Approval Layers Status */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                            Approval Layers Status
                                        </h6>
                                        <div className="table-responsive">
                                            <Table size="sm" bordered className="mb-0">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Approver(s)</th>
                                                        <th>Status</th>
                                                        <th>Approved %</th>
                                                        <th>Action By</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApproval.approved_layers && selectedApproval.approved_layers
                                                        .sort((a, b) => a.layer - b.layer)
                                                        .map((layer, idx) => (
                                                            <tr key={idx}>
                                                                <td>
                                                                    <Badge bg="primary">
                                                                        Layer {layer.layer}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    {Array.isArray(layer.name)
                                                                        ? layer.name.map(n => typeof n === 'object' ? n.name : n).join(', ')
                                                                        : (typeof layer.name === 'object' ? layer.name.name : layer.name)}
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(layer.status)}>
                                                                        {layer.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    {layer.approved_percentage ? `${layer.approved_percentage}%` : '-'}
                                                                </td>
                                                                <td>
                                                                    <small>{layer.action_by?.name || 'Pending'}</small>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Previous Layer Recommendations */}
                                {(selectedApproval?.recommended_salary_increment_percentage ||
                                    selectedApproval?.recommended_salary_structure_name ||
                                    selectedApproval?.recommended_designation_title ||
                                    selectedApproval?.recommended_department_name ||
                                    selectedApproval?.recommended_working_location_name) && (
                                        <Alert variant="info" className="mb-3">
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:lightbulb-broken" className="me-2" />
                                                Previous Layer Recommendations
                                            </h6>
                                            <Row>
                                                {selectedApproval?.recommended_salary_increment_percentage && (
                                                    <Col md={6} className="mb-2">
                                                        <small className="text-muted d-block">Recommended Increment %</small>
                                                        <strong>{selectedApproval.recommended_salary_increment_percentage}%</strong>
                                                    </Col>
                                                )}
                                                {selectedApproval?.recommended_salary_structure_name && (
                                                    <Col md={6} className="mb-2">
                                                        <small className="text-muted d-block">Recommended Salary Structure</small>
                                                        <strong>{selectedApproval.recommended_salary_structure_name}</strong>
                                                    </Col>
                                                )}
                                                {selectedApproval?.recommended_designation_title && (
                                                    <Col md={6} className="mb-2">
                                                        <small className="text-muted d-block">Recommended Designation</small>
                                                        <strong>{selectedApproval.recommended_designation_title}</strong>
                                                    </Col>
                                                )}
                                                {selectedApproval?.recommended_department_name && (
                                                    <Col md={6} className="mb-2">
                                                        <small className="text-muted d-block">Recommended Department</small>
                                                        <strong>{selectedApproval.recommended_department_name}</strong>
                                                    </Col>
                                                )}
                                                {selectedApproval?.recommended_working_location_name && (
                                                    <Col md={6} className="mb-2">
                                                        <small className="text-muted d-block">Recommended Location</small>
                                                        <strong>{selectedApproval.recommended_working_location_name}</strong>
                                                    </Col>
                                                )}
                                            </Row>
                                        </Alert>
                                    )}

                                {/* Effective Recommendations Display */}
                                {selectedApproval?.effective_recommendations && (
                                    <Card className="mb-3 border border-info">
                                        <CardBody>
                                            <h6 className="mb-3 text-info">
                                                <IconifyIcon icon="solar:star-shine-broken" className="me-2" />
                                                Effective Recommendations (From Previous Layers)
                                            </h6>
                                            <div className="bg-light p-3 rounded mb-3">
                                                <Row>
                                                    <Col md={6}>
                                                        <small className="text-muted d-block">Effective Increment %</small>
                                                        <strong className="text-info">
                                                            {selectedApproval.effective_recommendations.effective_salary_increment_percentage?.value || 0}%
                                                        </strong>
                                                        {selectedApproval.effective_recommendations.effective_salary_increment_percentage?.source_layer && (
                                                            <small className="text-muted d-block">
                                                                (From Layer {selectedApproval.effective_recommendations.effective_salary_increment_percentage.source_layer})
                                                            </small>
                                                        )}
                                                    </Col>
                                                    <Col md={6}>
                                                        <small className="text-muted d-block">Original Request</small>
                                                        <strong>{selectedApproval.effective_recommendations.effective_salary_increment_percentage?.original_request || 0}%</strong>
                                                    </Col>
                                                </Row>
                                            </div>

                                            {selectedApproval.effective_recommendations.effective_designation?.value && (
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Effective Designation</small>
                                                    <strong>{selectedApproval.effective_recommendations.effective_designation.value}</strong>
                                                    <small className="text-muted ms-2">
                                                        (Layer {selectedApproval.effective_recommendations.effective_designation.source_layer})
                                                    </small>
                                                </div>
                                            )}

                                            {selectedApproval.effective_recommendations.effective_working_location?.value && (
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Effective Location</small>
                                                    <strong>{selectedApproval.effective_recommendations.effective_working_location.value}</strong>
                                                    <small className="text-muted ms-2">
                                                        (Layer {selectedApproval.effective_recommendations.effective_working_location.source_layer})
                                                    </small>
                                                </div>
                                            )}

                                            {selectedApproval.effective_recommendations.effective_department?.value && (
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Effective Department</small>
                                                    <strong>{selectedApproval.effective_recommendations.effective_department.value}</strong>
                                                    <small className="text-muted ms-2">
                                                        (Layer {selectedApproval.effective_recommendations.effective_department.source_layer})
                                                    </small>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Recommended Values from API */}
                                {(selectedApproval?.recommended_salary_increment_percentage ||
                                    selectedApproval?.recommended_salary_structure_name ||
                                    selectedApproval?.recommended_designation_title ||
                                    selectedApproval?.recommended_working_location_name ||
                                    selectedApproval?.recommended_department_name) && (
                                        <Card className="mb-3 border border-warning">
                                            <CardBody>
                                                <h6 className="mb-3 text-warning">
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                                    Current Recommended Values
                                                </h6>
                                                {selectedApproval.recommended_salary_increment_percentage && (
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Recommended Increment %</small>
                                                        <strong>{selectedApproval.recommended_salary_increment_percentage}%</strong>
                                                    </div>
                                                )}
                                                {selectedApproval.recommended_designation_title && (
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Recommended Designation</small>
                                                        <strong>{selectedApproval.recommended_designation_title}</strong>
                                                    </div>
                                                )}
                                                {selectedApproval.recommended_working_location_name && (
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Recommended Location</small>
                                                        <strong>{selectedApproval.recommended_working_location_name}</strong>
                                                    </div>
                                                )}
                                                {selectedApproval.recommended_department_name && (
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Recommended Department</small>
                                                        <strong>{selectedApproval.recommended_department_name}</strong>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    )}

                                {approvalAction === 'approve' && (
                                    <>
                                        {/* Recommended Increment Percentage */}
                                        <Card className="mb-3 border border-success">
                                            <CardBody>
                                                <h6 className="mb-3 text-success">
                                                    <IconifyIcon icon="solar:star-broken" className="me-2" />
                                                    Your Recommendations
                                                </h6>

                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Recommended Increment Percentage
                                                        <span className="text-muted ms-2">(Leave empty to use requested: {selectedApproval?.requested_increment_percentage}%)</span>
                                                    </Form.Label>
                                                    <InputGroup>
                                                        <Form.Control
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="Enter recommended percentage"
                                                            value={recommendedPercentage}
                                                            onChange={(e) => {
                                                                const value = e.target.value;
                                                                // Prevent "-" character
                                                                if (value.includes('-')) {
                                                                    return;
                                                                }
                                                                // Allow only 2 decimal places
                                                                if (value.includes('.')) {
                                                                    const parts = value.split('.');
                                                                    if (parts[1] && parts[1].length > 2) {
                                                                        return;
                                                                    }
                                                                }
                                                                setRecommendedPercentage(value);
                                                            }}
                                                            onKeyDown={(e) => {
                                                                // Prevent minus key
                                                                if (e.key === '-') {
                                                                    e.preventDefault();
                                                                }
                                                            }}
                                                        />
                                                        <InputGroup.Text>%</InputGroup.Text>
                                                    </InputGroup>
                                                </Form.Group>

                                                {/* Calculated New Salary Display */}
                                                <div className="bg-light p-3 rounded">
                                                    <Row>
                                                        <Col md={4}>
                                                            <small className="text-muted d-block">Increment %</small>
                                                            <h6 className="mb-0 text-info">
                                                                {recommendedPercentage || selectedApproval?.requested_increment_percentage}%
                                                            </h6>
                                                        </Col>
                                                        <Col md={4}>
                                                            <small className="text-muted d-block">Increment Amount</small>
                                                            <h6 className="mb-0 text-success">
                                                                ৳{formatCurrency(calculatedIncrementAmount)}
                                                            </h6>
                                                        </Col>
                                                        <Col md={4}>
                                                            <small className="text-muted d-block">New Salary</small>
                                                            <h6 className="mb-0 text-primary">
                                                                ৳{formatCurrency(calculatedNewSalary)}
                                                            </h6>
                                                        </Col>
                                                    </Row>
                                                </div>

                                                <hr />

                                                {/* Optional: Change Salary Structure */}
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Change Salary Structure <small className="text-muted">(Optional)</small>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={recommendedSalaryStructure}
                                                        onChange={(e) => setRecommendedSalaryStructure(e.target.value)}
                                                    >
                                                        <option value="">Keep Current Salary Structure</option>
                                                        {salaryStructures.map(structure => (
                                                            <option key={structure.id} value={structure.id}>
                                                                {structure.structure_name} - Base Salary: ৳{formatCurrency(structure.base_salary)}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>

                                                {/* Optional: Change Location */}
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Change Working Location <small className="text-muted">(Optional)</small>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={recommendedLocation}
                                                        onChange={(e) => setRecommendedLocation(e.target.value)}
                                                    >
                                                        <option value="">Keep Current Location</option>
                                                        {locations.map(loc => (
                                                            <option key={loc.id} value={loc.id}>
                                                                {loc.name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>

                                                {/* Optional: Change Department */}
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Change Department <small className="text-muted">(Optional)</small>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={recommendedDepartment}
                                                        onChange={(e) => setRecommendedDepartment(e.target.value)}
                                                        disabled={!recommendedLocation}
                                                    >
                                                        <option value="">Keep Current Department</option>
                                                        {departments.filter(dept => dept.location === parseInt(recommendedLocation))
                                                            .map(dept => (
                                                                <option key={dept.id} value={dept.id}>
                                                                    {dept.name}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>

                                                {/* Optional: Change Designation */}
                                                <Form.Group className="mb-3">
                                                    <Form.Label>
                                                        Change Designation <small className="text-muted">(Optional)</small>
                                                    </Form.Label>
                                                    <Form.Select
                                                        value={recommendedDesignation}
                                                        onChange={(e) => setRecommendedDesignation(e.target.value)}
                                                        disabled={!recommendedDepartment}
                                                    >
                                                        <option value="">Keep Current Designation</option>
                                                        {designations.filter(des => des.department === parseInt(recommendedDepartment))
                                                            .map(des => (
                                                                <option key={des.id} value={des.id}>
                                                                    {des.title}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>

                                            </CardBody>
                                        </Card>
                                    </>
                                )}

                                {/* Comments */}
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        {approvalAction === 'approve' ? 'Comments' : 'Rejection Reason'}
                                        <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                        placeholder={approvalAction === 'approve' ? 'Add any comments...' : 'Please provide a reason for rejection...'}
                                    />
                                </Form.Group>
                            </div>
                        )}
                        {modalError && (
                            <Alert variant="danger" onClose={() => setModalError('')} dismissible className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                {modalError}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseApprovalModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={approvalAction === 'approve' ? handleApprove : handleReject}
                            disabled={submitting || !comments.trim()}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {approvalAction === 'approve' ? 'Approving...' : 'Rejecting...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                                        className="me-1"
                                    />
                                    {approvalAction === 'approve' ? 'Approve' : 'Reject'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} centered size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Salary Increment Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                {/* Employee Information */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                                            Employee Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Name:</strong> {selectedApproval.employee_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>ID:</strong> {selectedApproval.employee_id}
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Company:</strong> {selectedApproval.company_name}
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Salary Information */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:dollar-minimalistic-broken" className="me-2" />
                                            Salary Details
                                        </h6>
                                        <Row>
                                            <Col md={3}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <h6 className="mb-0">৳{formatCurrency(selectedApproval.current_salary)}</h6>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Requested %</small>
                                                    <h6 className="mb-0">{selectedApproval.requested_increment_percentage}%</h6>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Increment Amount</small>
                                                    <h6 className="mb-0">
                                                        ৳{formatCurrency(calculateSalaryDetails(selectedApproval.current_salary, selectedApproval.requested_increment_percentage).incrementAmount)}
                                                    </h6>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">New Salary</small>
                                                    <h6 className="mb-0 text-success">
                                                        ৳{formatCurrency(calculateSalaryDetails(selectedApproval.current_salary, selectedApproval.requested_increment_percentage).newSalary)}
                                                    </h6>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Current Recommendations */}
                                {(selectedApproval?.recommended_salary_increment_percentage !== "0.00" ||
                                    selectedApproval?.recommended_salary_structure ||
                                    selectedApproval?.recommended_designation ||
                                    selectedApproval?.recommended_working_location ||
                                    selectedApproval?.recommended_department) && (
                                        <Card className="mb-3">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                                    Current Layer Recommendations
                                                </h6>
                                                <div className="bg-light p-3 rounded">
                                                    {selectedApproval.recommended_salary_increment_percentage !== "0.00" && (
                                                        <div className="mb-2">
                                                            <strong>Salary Increment:</strong> {selectedApproval.recommended_salary_increment_percentage}%
                                                        </div>
                                                    )}
                                                    {selectedApproval.recommended_salary_structure_name && (
                                                        <div className="mb-2">
                                                            <strong>Salary Structure:</strong> {selectedApproval.recommended_salary_structure_name}
                                                        </div>
                                                    )}
                                                    {selectedApproval.recommended_designation_title && (
                                                        <div className="mb-2">
                                                            <strong>Designation:</strong> {selectedApproval.recommended_designation_title}
                                                        </div>
                                                    )}
                                                    {selectedApproval.recommended_working_location_name && (
                                                        <div className="mb-2">
                                                            <strong>Location:</strong> {selectedApproval.recommended_working_location_name}
                                                        </div>
                                                    )}
                                                    {selectedApproval.recommended_department_name && (
                                                        <div className="mb-2">
                                                            <strong>Department:</strong> {selectedApproval.recommended_department_name}
                                                        </div>
                                                    )}
                                                </div>
                                            </CardBody>
                                        </Card>
                                    )}

                                {/* Effective Recommendations */}
                                {selectedApproval?.effective_recommendations && (
                                    <Card className="mb-3">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:star-broken" className="me-2" />
                                                Effective Recommendations (Layer {selectedApproval.effective_recommendations.current_layer})
                                            </h6>
                                            <div className="bg-info bg-opacity-10 p-3 rounded">
                                                {selectedApproval.effective_recommendations.effective_salary_increment_percentage?.value && (
                                                    <div className="mb-2">
                                                        <strong>Salary Increment:</strong> {selectedApproval.effective_recommendations.effective_salary_increment_percentage.value}%
                                                        {selectedApproval.effective_recommendations.effective_salary_increment_percentage.source_layer && (
                                                            <small className="text-muted"> (from Layer {selectedApproval.effective_recommendations.effective_salary_increment_percentage.source_layer})</small>
                                                        )}
                                                    </div>
                                                )}
                                                {!selectedApproval.effective_recommendations.effective_salary_increment_percentage?.value && (
                                                    <div className="mb-2">
                                                        <strong>Original Request:</strong> {selectedApproval.effective_recommendations.effective_salary_increment_percentage?.original_request}%
                                                    </div>
                                                )}
                                                {selectedApproval.effective_recommendations.effective_salary_structure?.value && (
                                                    <div className="mb-2">
                                                        <strong>Salary Structure:</strong> {selectedApproval.effective_recommendations.effective_salary_structure.value}
                                                        {selectedApproval.effective_recommendations.effective_salary_structure.source_layer && (
                                                            <small className="text-muted"> (from Layer {selectedApproval.effective_recommendations.effective_salary_structure.source_layer})</small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedApproval.effective_recommendations.effective_designation?.value && (
                                                    <div className="mb-2">
                                                        <strong>Designation:</strong> {selectedApproval.effective_recommendations.effective_designation.value}
                                                        {selectedApproval.effective_recommendations.effective_designation.source_layer && (
                                                            <small className="text-muted"> (from Layer {selectedApproval.effective_recommendations.effective_designation.source_layer})</small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedApproval.effective_recommendations.effective_working_location?.value && (
                                                    <div className="mb-2">
                                                        <strong>Location:</strong> {selectedApproval.effective_recommendations.effective_working_location.value}
                                                        {selectedApproval.effective_recommendations.effective_working_location.source_layer && (
                                                            <small className="text-muted"> (from Layer {selectedApproval.effective_recommendations.effective_working_location.source_layer})</small>
                                                        )}
                                                    </div>
                                                )}
                                                {selectedApproval.effective_recommendations.effective_department?.value && (
                                                    <div className="mb-2">
                                                        <strong>Department:</strong> {selectedApproval.effective_recommendations.effective_department.value}
                                                        {selectedApproval.effective_recommendations.effective_department.source_layer && (
                                                            <small className="text-muted"> (from Layer {selectedApproval.effective_recommendations.effective_department.source_layer})</small>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Approval Layers */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                            Approval Status
                                        </h6>
                                        <div className="table-responsive">
                                            <Table size="sm" bordered>
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Layer</th>
                                                        <th>Approver(s)</th>
                                                        <th>Status</th>
                                                        <th>Approved %</th>
                                                        <th>Action By</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedApproval.approved_layers && selectedApproval.approved_layers
                                                        .sort((a, b) => a.layer - b.layer)
                                                        .map((layer, idx) => (
                                                            <tr key={idx}>
                                                                <td>
                                                                    <Badge bg="primary">Layer {layer.layer}</Badge>
                                                                </td>
                                                                <td>
                                                                    {Array.isArray(layer.name)
                                                                        ? layer.name.map(n => typeof n === 'object' ? n.name : n).join(', ')
                                                                        : (typeof layer.name === 'object' ? layer.name.name : layer.name)}
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(layer.status)}>
                                                                        {layer.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>{layer.approved_percentage ? `${layer.approved_percentage}%` : '-'}</td>
                                                                <td><small>{layer.action_by?.name || 'Pending'}</small></td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </CardBody>
                                </Card>

                                {/* Comments */}
                                {selectedApproval?.comments && Object.keys(selectedApproval.comments).length > 0 && (
                                    <Card className="mb-3">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                                Comments History
                                            </h6>
                                            <div className="bg-light p-3 rounded">
                                                {Object.entries(selectedApproval.comments).map(([timestamp, comment], idx) => (
                                                    <div key={idx} className="mb-2 border-bottom pb-2">
                                                        <small className="text-muted d-block">{timestamp}</small>
                                                        <div>{comment}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Status Badge */}
                                <div className="text-center">
                                    <Badge bg={getStatusBadge(selectedApproval.status)} className="fs-6 px-4 py-2">
                                        {selectedApproval.status}
                                    </Badge>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-48 {
                        font-size: 3rem;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryIncrementApprovalsPage;