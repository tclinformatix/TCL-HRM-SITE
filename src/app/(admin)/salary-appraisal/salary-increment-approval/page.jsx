'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, CardFooter, CardHeader, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import ResetButton from '@/components/ui/buttons/ResetButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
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
    const [modalError, setModalError] = useState('');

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
        if (!employeeId) {
            setCurrentEmployeeAssignment(null);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/fetch-current-salary-structure/?employee_id=${employeeId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Current Assignment Data:', data); // For debugging
                setCurrentEmployeeAssignment(data);
            } else {
                console.error('Failed to fetch current assignment');
                setCurrentEmployeeAssignment(null);
            }
        } catch (error) {
            console.error('Error fetching current assignment:', error);
            setCurrentEmployeeAssignment(null);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchUtilsData = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/fetch-utils/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(data.locationies || []); // Note: backend has typo "locationies"
                setDepartments(data.departments || []);
                setDesignations(data.designations || []);
                setSalaryStructures(data.salary_structures || []);
            }
        } catch (error) {
            console.error('Error fetching utils data:', error);
            showAlert('Failed to load utility data', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // Filter and Search
    useEffect(() => {
        let filtered = [...allApprovals];

        // Status filter
        if (selectedStatus) {
            filtered = filtered.filter(approval => approval.status === selectedStatus);
        }

        // Search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filtered = filtered.filter(approval =>
                approval.employee_name?.toLowerCase().includes(search) ||
                approval.employee_id?.toLowerCase().includes(search) ||
                approval.company_name?.toLowerCase().includes(search)
            );
        }

        setFilteredApprovals(filtered);
        setCurrentPage(1);
    }, [allApprovals, selectedStatus, searchTerm]);

    // Initial Data Load
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            await Promise.all([
                fetchAllApprovals(),
                fetchUtilsData()
            ]);
            setLoading(false);
        };
        loadData();
    }, [fetchAllApprovals, fetchUtilsData]);

    // Handle Single View from URL
    useEffect(() => {
        const approvalId = searchParams.get('id');
        if (approvalId) {
            setSingleViewMode(true);
            setSingleApprovalId(approvalId);
            const approval = allApprovals.find(a => a.id.toString() === approvalId);
            if (approval) {
                setSingleApprovalData(approval);
                setApprovalNotFound(false);
            } else if (allApprovals.length > 0) {
                setApprovalNotFound(true);
            }
        } else {
            setSingleViewMode(false);
            setSingleApprovalId(null);
            setSingleApprovalData(null);
            setApprovalNotFound(false);
        }
    }, [searchParams, allApprovals]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentApprovals = filteredApprovals.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredApprovals.length / itemsPerPage);

    // Modal Handlers
    const handleViewDetails = async (approval) => {
        setSelectedApproval(approval);
        setShowDetailsModal(true);
        await fetchCurrentAssignment(approval.employee_id);
    };

    const handleApprovalAction = (approval, action) => {
        setSelectedApproval(approval);
        setApprovalAction(action);
        setComments('');
        setRecommendedPercentage('');
        setRecommendedSalaryStructure('');
        setRecommendedDesignation('');
        setRecommendedDepartment('');
        setRecommendedLocation('');
        setModalError('');
        setShowApprovalModal(true);
        fetchCurrentAssignment(approval.employee_id);
    };

    const handleSubmitApproval = async () => {
        if (!selectedApproval) return;

        // Validation
        if (approvalAction === 'approve' && !recommendedPercentage) {
            setModalError('Please enter a recommended percentage');
            return;
        }

        if (approvalAction === 'reject' && !comments) {
            setModalError('Please provide a reason for rejection');
            return;
        }

        setSubmitting(true);
        setModalError('');

        try {
            const payload = {
                comments: comments || undefined,
                recommended_salary_increment_percentage: recommendedPercentage ? parseFloat(recommendedPercentage) : undefined,
                recommended_salary_structure: recommendedSalaryStructure || undefined,
                recommended_designation: recommendedDesignation || undefined,
                recommended_working_location: recommendedLocation || undefined,
                recommended_department: recommendedDepartment || undefined,
            };

            const endpoint = approvalAction === 'approve' ? 'approve' : 'reject';

            // Remove undefined values
            Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);


            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/salary-increment-signatory-approval-layer/${selectedApproval.id}/${endpoint}/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                }
            );

            if (response.ok) {
                showAlert(`Request ${approvalAction === 'approve' ? 'approved' : 'rejected'} successfully`, 'success');
                setShowApprovalModal(false);
                await fetchAllApprovals();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.detail || `Failed to ${approvalAction} request`);
            }
        } catch (error) {
            console.error(`Error ${approvalAction}ing request:`, error);
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Calculate new salary based on percentage
    useEffect(() => {
        if (selectedApproval && recommendedPercentage && currentEmployeeAssignment) {
            const currentSalary = parseFloat(currentEmployeeAssignment.base_salary || 0);
            const percentage = parseFloat(recommendedPercentage);
            const incrementAmount = (currentSalary * percentage) / 100;
            const newSalary = currentSalary + incrementAmount;
            setCalculatedNewSalary(newSalary);
            setCalculatedIncrementAmount(incrementAmount);
        } else {
            setCalculatedNewSalary(0);
            setCalculatedIncrementAmount(0);
        }
    }, [selectedApproval, recommendedPercentage, currentEmployeeAssignment]);

    if (permissionsLoading || loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    // Single View Mode
    if (singleViewMode) {
        if (approvalNotFound) {
            return (
                <PageAccessGuard featureName="salary-increment-approval" requiredAction="view">
                    <div className="container-fluid">
                        <Alert variant="warning" className="text-center">
                            <h4>Approval Not Found</h4>
                            <p>The requested approval could not be found.</p>
                            <AppButton variant="primary" onClick={() => router.push('/salary-increment-approvals')}>
                                Back to All Approvals
                            </AppButton>
                        </Alert>
                    </div>
                </PageAccessGuard>
            );
        }

        if (!singleApprovalData) {
            return (
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                    <Spinner animation="border" variant="primary" />
                </div>
            );
        }

        return (
            <PageAccessGuard featureName="salary-increment-approval" requiredAction="view">
                <div className="container-fluid">
                    <PageTitle
                        title="Salary Increment Approvals"
                        subName="Salary Appraisal"
                    />

                    <Row className="mb-3">
                        <Col>
                            <AppButton variant="secondary" onClick={() => router.push('/salary-increment-approvals')}>
                                <IconifyIcon icon="solar:arrow-left-line-duotone" className="me-2" />
                                Back to All Approvals
                            </AppButton>
                        </Col>
                    </Row>

                    <Card>
                        <CardBody>
                            {/* Employee Information */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                        Employee Information
                                    </h5>
                                    <Table size="sm" bordered>
                                        <tbody>
                                            <tr>
                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                <td>{singleApprovalData.employee_name}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Employee ID</td>
                                                <td>{singleApprovalData.employee_id}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Company</td>
                                                <td>{singleApprovalData.company_name}</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Current Salary</td>
                                                <td>৳{formatCurrency(singleApprovalData.current_salary)}</td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </Col>
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                        Request Information
                                    </h5>
                                    <Table size="sm" bordered>
                                        <tbody>
                                            <tr>
                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Requested Increment</td>
                                                <td>{singleApprovalData.requested_increment_percentage}%</td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Request Status</td>
                                                <td>
                                                    <Badge bg={getStatusBadge(singleApprovalData.request_status)}>
                                                        {singleApprovalData.request_status}
                                                    </Badge>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Your Status</td>
                                                <td>
                                                    <Badge bg={getStatusBadge(singleApprovalData.status)}>
                                                        {singleApprovalData.status}
                                                    </Badge>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="fw-bold bg-light">Created At</td>
                                                <td>{new Date(singleApprovalData.created_at).toLocaleString()}</td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </Col>
                            </Row>

                            {/* Effective Recommendations */}
                            {singleApprovalData.effective_recommendations && (
                                <Row className="mb-4">
                                    <Col>
                                        <Card className="border-primary">
                                            <CardHeader className="bg-primary text-white">
                                                <h6 className="mb-0">
                                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                    Effective Recommendations (Layer {singleApprovalData.effective_recommendations.current_layer})
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        {singleApprovalData.effective_recommendations.effective_salary_increment_percentage && (
                                                            <div className="mb-3">
                                                                <strong>Salary Increment:</strong>
                                                                <div className="mt-1">
                                                                    <Badge bg="success" className="me-2">
                                                                        {singleApprovalData.effective_recommendations.effective_salary_increment_percentage.value}%
                                                                    </Badge>
                                                                    <small className="text-muted">
                                                                        (from Layer {singleApprovalData.effective_recommendations.effective_salary_increment_percentage.source_layer})
                                                                    </small>
                                                                </div>
                                                                <small className="text-muted d-block mt-1">
                                                                    Original Request: {singleApprovalData.effective_recommendations.effective_salary_increment_percentage.original_request}%
                                                                </small>
                                                            </div>
                                                        )}
                                                        {singleApprovalData.effective_recommendations.effective_salary_structure?.value && (
                                                            <div className="mb-3">
                                                                <strong>Salary Structure:</strong>
                                                                <div className="mt-1">
                                                                    {singleApprovalData.effective_recommendations.effective_salary_structure.value.name}
                                                                    <small className="text-muted d-block">
                                                                        (from Layer {singleApprovalData.effective_recommendations.effective_salary_structure.source_layer})
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {singleApprovalData.effective_recommendations.effective_designation?.value && (
                                                            <div className="mb-3">
                                                                <strong>Designation:</strong>
                                                                <div className="mt-1">
                                                                    {singleApprovalData.effective_recommendations.effective_designation.value.title}
                                                                    <small className="text-muted d-block">
                                                                        (from Layer {singleApprovalData.effective_recommendations.effective_designation.source_layer})
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Col>
                                                    <Col md={6}>
                                                        {singleApprovalData.effective_recommendations.effective_working_location?.value && (
                                                            <div className="mb-3">
                                                                <strong>Location:</strong>
                                                                <div className="mt-1">
                                                                    {singleApprovalData.effective_recommendations.effective_working_location.value.name}
                                                                    <small className="text-muted d-block">
                                                                        (from Layer {singleApprovalData.effective_recommendations.effective_working_location.source_layer})
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {singleApprovalData.effective_recommendations.effective_department?.value && (
                                                            <div className="mb-3">
                                                                <strong>Department:</strong>
                                                                <div className="mt-1">
                                                                    {singleApprovalData.effective_recommendations.effective_department.value.name}
                                                                    <small className="text-muted d-block">
                                                                        (from Layer {singleApprovalData.effective_recommendations.effective_department.source_layer})
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Approval Layers */}
                            <Row className="mb-4">
                                <Col>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                        Approval Layers
                                    </h5>
                                    <Table bordered hover responsive>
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
                                            {singleApprovalData.approved_layers && singleApprovalData.approved_layers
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
                                                        <td>{layer.action_by?.name || 'Pending'}</td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </Table>
                                </Col>
                            </Row>

                            {/* Current Employee Assignment */}
                            {currentEmployeeAssignment && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:briefcase-bold-duotone" className="me-2" />
                                            Current Employee Assignment
                                        </h5>
                                        <Card className="border-info">
                                            <CardBody>
                                                <Row>
                                                    <Col md={6}>
                                                        <Table size="sm" bordered>
                                                            <tbody>
                                                                <tr>
                                                                    <td className="fw-bold bg-light" style={{ width: '40%' }}>Employee Name</td>
                                                                    <td>{currentEmployeeAssignment.employee_full_name}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Employee ID</td>
                                                                    <td>{currentEmployeeAssignment.employee?.employee_id}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Salary Structure</td>
                                                                    <td>{currentEmployeeAssignment.salary_structure?.structure_name}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Company</td>
                                                                    <td>{currentEmployeeAssignment.company_name}</td>
                                                                </tr>
                                                            </tbody>
                                                        </Table>
                                                    </Col>
                                                    <Col md={6}>
                                                        <Table size="sm" bordered>
                                                            <tbody>
                                                                <tr>
                                                                    <td className="fw-bold bg-light" style={{ width: '40%' }}>Base Salary</td>
                                                                    <td>৳{formatCurrency(currentEmployeeAssignment.base_salary)}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Effective From</td>
                                                                    <td>{currentEmployeeAssignment.effective_from}</td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Status</td>
                                                                    <td>
                                                                        <Badge bg={currentEmployeeAssignment.is_active ? 'success' : 'danger'}>
                                                                            {currentEmployeeAssignment.is_active ? 'Active' : 'Inactive'}
                                                                        </Badge>
                                                                    </td>
                                                                </tr>
                                                                <tr>
                                                                    <td className="fw-bold bg-light">Employee Status</td>
                                                                    <td>{currentEmployeeAssignment.employee?.employee_status}</td>
                                                                </tr>
                                                            </tbody>
                                                        </Table>
                                                    </Col>
                                                </Row>
                                                {currentEmployeeAssignment.remarks && (
                                                    <div className="mt-3 pt-3 border-top">
                                                        <strong>Remarks:</strong>
                                                        <p className="mt-2 mb-0">{currentEmployeeAssignment.remarks}</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Comments */}
                            {singleApprovalData.comments && Object.keys(singleApprovalData.comments).length > 0 && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                            Comments History
                                        </h5>
                                        <Card>
                                            <CardBody>
                                                {Object.entries(singleApprovalData.comments).map(([timestamp, comment], idx) => (
                                                    <div key={idx} className="mb-3 pb-3 border-bottom">
                                                        <small className="text-muted d-block mb-1">{timestamp}</small>
                                                        <div>{comment}</div>
                                                    </div>
                                                ))}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Action Buttons */}
                            {uiPermissions.canManage && singleApprovalData.status === 'Pending' && (
                                <Row>
                                    <Col className="d-flex gap-2 justify-content-end">
                                        {uiPermissions.canApprove && (
                                            <AppButton
                                                variant="success"
                                                onClick={() => handleApprovalAction(singleApprovalData, 'approve')}
                                            >
                                                <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                                Approve
                                            </AppButton>
                                        )}
                                        {uiPermissions.canReject && (

                                            <AppButton
                                                variant="danger"
                                                onClick={() => handleApprovalAction(singleApprovalData, 'reject')}
                                            >
                                                <IconifyIcon icon="solar:close-circle-bold-duotone" className="me-2" />
                                                Reject
                                            </AppButton>
                                        )}

                                    </Col>
                                </Row>
                            )}
                        </CardBody>
                    </Card>
                </div>
            </PageAccessGuard>
        );
    }

    // Regular List View
    return (
        <PageAccessGuard featureName="salary-increment-approval" requiredAction="view">
            <>
                <PageTitle
                    title="Salary Increment Approvals"
                    subName="Salary Appraisal"
                />

                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <Row className="align-items-center">
                            <Col md={3}>
                                <h5 className="mb-0">
                                    <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                    Pending Approvals
                                </h5>
                            </Col>
                            <Col md={9}>
                                <Row className="g-2">
                                    <Col md={4}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-linear" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by name, ID, or company..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            size="sm"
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
                                    <Col md={2}>
                                        <ResetButton
                                            className="w-100"
                                            onClick={() => {
                                                setSearchTerm('');
                                                setSelectedStatus('');
                                            }}
                                        />
                                    </Col>
                                </Row>
                            </Col>
                        </Row>
                    </CardHeader>
                    <CardBody>
                        <div className="table-responsive">
                            <Table bordered hover className="mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th>Employee</th>
                                        <th>Company</th>
                                        <th>Current Salary</th>
                                        <th>Requested %</th>
                                        <th>Request Status</th>
                                        <th>Your Status</th>
                                        <th>Action By</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentApprovals.length > 0 ? (
                                        currentApprovals.map((approval) => (
                                            <tr key={approval.id}>
                                                <td>
                                                    <div className="fw-bold">{approval.employee_name}</div>
                                                    <small className="text-muted">{approval.employee_id}</small>
                                                </td>
                                                <td>{approval.company_name}</td>
                                                <td>৳{formatCurrency(approval.current_salary)}</td>
                                                <td>
                                                    <Badge bg="info">{approval.requested_increment_percentage}%</Badge>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(approval.request_status)}>
                                                        {approval.request_status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <Badge bg={getStatusBadge(approval.status)}>
                                                        {approval.status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <small>{approval.action_by?.name || 'Pending'}</small>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-1">
                                                        <AppButton
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => handleViewDetails(approval)}
                                                        >
                                                            <IconifyIcon icon="solar:eye-linear" />
                                                        </AppButton>
                                                        {uiPermissions.canApprove && approval.status === 'Pending' && (
                                                            <AppButton
                                                                size="sm"
                                                                variant="outline-success"
                                                                onClick={() => handleApprovalAction(approval, 'approve')}
                                                            >
                                                                <IconifyIcon icon="solar:check-circle-linear" />
                                                            </AppButton>
                                                        )}
                                                        {uiPermissions.canReject && approval.status === 'Pending' && (

                                                            <AppButton
                                                                size="sm"
                                                                variant="outline-danger"
                                                                onClick={() => handleApprovalAction(approval, 'reject')}
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-linear" />
                                                            </AppButton>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="text-center py-4">
                                                <IconifyIcon icon="solar:inbox-line-broken" className="fs-48 text-muted mb-2" />
                                                <p className="text-muted mb-0">No approvals found</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>
                    {totalPages > 1 && (
                        <CardFooter>
                            <Row className="align-items-center">
                                <Col md={6}>
                                    <small className="text-muted">
                                        Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredApprovals.length)} of {filteredApprovals.length} entries
                                    </small>
                                </Col>
                                <Col md={6}>
                                    <div className="d-flex justify-content-end gap-2">
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(prev => prev - 1)}
                                        >
                                            Previous
                                        </AppButton>
                                        {[...Array(totalPages)].map((_, idx) => (
                                            <AppButton
                                                key={idx + 1}
                                                size="sm"
                                                variant={currentPage === idx + 1 ? 'primary' : 'outline-primary'}
                                                onClick={() => setCurrentPage(idx + 1)}
                                            >
                                                {idx + 1}
                                            </AppButton>
                                        ))}
                                        <AppButton
                                            size="sm"
                                            variant="outline-primary"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(prev => prev + 1)}
                                        >
                                            Next
                                        </AppButton>
                                    </div>
                                </Col>
                            </Row>
                        </CardFooter>
                    )}
                </Card>

                {/* Approval/Rejection Modal */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                className="me-2"
                            />
                            {approvalAction === 'approve' ? 'Approve' : 'Reject'} Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        {selectedApproval && (
                            <div className="mb-4">
                                <h6 className="mb-3">Request Information</h6>
                                <Table size="sm" bordered>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold bg-light" style={{ width: '30%' }}>Employee</td>
                                            <td>{selectedApproval.employee_name} ({selectedApproval.employee_id})</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Current Salary</td>
                                            <td>৳{formatCurrency(selectedApproval.current_salary)}</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold bg-light">Requested Increment</td>
                                            <td>{selectedApproval.requested_increment_percentage}%</td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </div>
                        )}

                        {/* Current Employee Assignment in Modal */}
                        {currentEmployeeAssignment && (
                            <div className="mb-4">
                                <h6 className="mb-3">Current Assignment</h6>
                                <Card className="border-info">
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Employee:</strong> {currentEmployeeAssignment.employee_full_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Salary Structure:</strong> {currentEmployeeAssignment.salary_structure?.structure_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Company:</strong> {currentEmployeeAssignment.company_name}
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <strong>Base Salary:</strong> ৳{formatCurrency(currentEmployeeAssignment.base_salary)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Effective From:</strong> {currentEmployeeAssignment.effective_from}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Status:</strong>{' '}
                                                    <Badge bg={currentEmployeeAssignment.is_active ? 'success' : 'danger'}>
                                                        {currentEmployeeAssignment.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                        )}

                        {approvalAction === 'approve' && (
                            <>
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-bold">
                                        Recommended Increment Percentage <span className="text-danger">*</span>
                                    </Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            type="number"
                                            value={recommendedPercentage}
                                            onChange={(e) => {
                                                const value = e.target.value;

                                                // Prevent negative values
                                                if (value < 0) return;

                                                // Check decimal places
                                                const decimalPlaces = value.includes('.') ? value.split('.')[1].length : 0;

                                                if (decimalPlaces > 2) {
                                                    setModalError('Percentage cannot have more than 2 decimal places');
                                                } else {
                                                    setModalError('');
                                                    setRecommendedPercentage(value);
                                                }
                                            }}
                                            onBlur={(e) => {
                                                const value = parseFloat(e.target.value);
                                                if (!isNaN(value) && value >= 0) {
                                                    setRecommendedPercentage(value.toFixed(2));
                                                }
                                            }}
                                            placeholder="Enter percentage"
                                            min="0"
                                            step="0.01"
                                            isInvalid={modalError !== ''}
                                            required
                                        />
                                        {modalError && (
                                            <Form.Control.Feedback type="invalid">
                                                {modalError}
                                            </Form.Control.Feedback>
                                        )}
                                        <InputGroup.Text>%</InputGroup.Text>
                                    </InputGroup>
                                    {recommendedPercentage && selectedApproval && (
                                        <Alert variant="info" className="mt-2 mb-0">
                                            <small>
                                                <strong>Calculation:</strong><br />
                                                Current Salary: {formatCurrency(selectedApproval.current_salary)}<br />
                                                Increment: {formatCurrency((parseFloat(selectedApproval.current_salary) * parseFloat(recommendedPercentage)) / 100)}<br />
                                                <strong>Final Salary: {formatCurrency(parseFloat(selectedApproval.current_salary) + ((parseFloat(selectedApproval.current_salary) * parseFloat(recommendedPercentage)) / 100))}</strong>
                                            </small>
                                        </Alert>
                                    )}
                                </Form.Group>

                                <Row className="mb-3">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-bold">Recommended Salary Structure</Form.Label>
                                            <Form.Select
                                                value={recommendedSalaryStructure}
                                                onChange={(e) => setRecommendedSalaryStructure(e.target.value)}
                                            >
                                                <option value="">-- Select Structure --</option>
                                                {salaryStructures.map(structure => (
                                                    <option key={structure.id} value={structure.id}>
                                                        {structure.structure_name} (Base Salary ৳{formatCurrency(structure.base_salary)})
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-bold">Recommended Location</Form.Label>
                                            <Form.Select
                                                value={recommendedLocation}
                                                onChange={(e) => setRecommendedLocation(e.target.value)}
                                            >
                                                <option value="">-- Select Location --</option>
                                                {locations.map(location => (
                                                    <option key={location.id} value={location.id}>
                                                        {location.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>

                                </Row>

                                <Row className="mb-3">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-bold">Recommended Department</Form.Label>
                                            <Form.Select
                                                value={recommendedDepartment}
                                                onChange={(e) => setRecommendedDepartment(e.target.value)}
                                                disabled={!recommendedLocation}
                                            >
                                                <option value="">-- Select Department --</option>
                                                {departments.filter(dept => dept.location === parseInt(recommendedLocation))
                                                    .map(dept => (
                                                        <option key={dept.id} value={dept.id}>
                                                            {dept.name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-bold">Recommended Designation</Form.Label>
                                            <Form.Select
                                                value={recommendedDesignation}
                                                onChange={(e) => setRecommendedDesignation(e.target.value)}
                                                disabled={!recommendedDepartment}
                                            >
                                                <option value="">-- Select Designation --</option>
                                                {(() => {
                                                    const selectedDept = departments.find(dept => dept.id === parseInt(recommendedDepartment));
                                                    const companyId = selectedDept?.company;
                                                    return designations.filter(designation => !companyId || designation.company === companyId)
                                                        .map(designation => (
                                                            <option key={designation.id} value={designation.id}>
                                                                {designation.title}
                                                            </option>
                                                        ));
                                                })()}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label className="fw-bold">
                                Comments {approvalAction === 'reject' && <span className="text-danger">*</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                placeholder={approvalAction === 'reject' ? 'Please provide a reason for rejection' : 'Optional comments'}
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowApprovalModal(false)} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant={approvalAction === 'approve' ? 'success' : 'danger'}
                            onClick={handleSubmitApproval}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalAction === 'approve' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
                                        className="me-2"
                                    />
                                    {approvalAction === 'approve' ? 'Approve' : 'Reject'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                            Salary Increment Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedApproval && (
                            <div>
                                {/* Employee and Request Information */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                                    Employee Information
                                                </h6>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                            <td>{selectedApproval.employee_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Employee ID</td>
                                                            <td>{selectedApproval.employee_id}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Company</td>
                                                            <td>{selectedApproval.company_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Current Salary</td>
                                                            <td>৳{formatCurrency(selectedApproval.current_salary)}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                                    Request Information
                                                </h6>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Requested Increment</td>
                                                            <td>{selectedApproval.requested_increment_percentage}%</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Request Status</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(selectedApproval.request_status)}>
                                                                    {selectedApproval.request_status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Your Status</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(selectedApproval.status)}>
                                                                    {selectedApproval.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Created At</td>
                                                            <td>{new Date(selectedApproval.created_at).toLocaleString()}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Current Employee Assignment in Modal */}
                                {currentEmployeeAssignment && (
                                    <Card className="mb-3 border-info">
                                        <CardBody>
                                            <h6 className="mb-3">
                                                <IconifyIcon icon="solar:briefcase-bold-duotone" className="me-2" />
                                                Current Assignment
                                            </h6>
                                            <Row>
                                                <Col md={6}>
                                                    <Table size="sm" bordered>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Employee Name</td>
                                                                <td>{currentEmployeeAssignment.employee_full_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Employee ID</td>
                                                                <td>{currentEmployeeAssignment.employee?.employee_id}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Salary Structure</td>
                                                                <td>{currentEmployeeAssignment.salary_structure?.structure_name}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Company</td>
                                                                <td>{currentEmployeeAssignment.company_name}</td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </Col>
                                                <Col md={6}>
                                                    <Table size="sm" bordered>
                                                        <tbody>
                                                            <tr>
                                                                <td className="fw-bold bg-light" style={{ width: '40%' }}>Base Salary</td>
                                                                <td>৳{formatCurrency(currentEmployeeAssignment.base_salary)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Effective From</td>
                                                                <td>{currentEmployeeAssignment.effective_from}</td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Status</td>
                                                                <td>
                                                                    <Badge bg={currentEmployeeAssignment.is_active ? 'success' : 'danger'}>
                                                                        {currentEmployeeAssignment.is_active ? 'Active' : 'Inactive'}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                            <tr>
                                                                <td className="fw-bold bg-light">Employee Status</td>
                                                                <td>{currentEmployeeAssignment.employee?.employee_status}</td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                </Col>
                                            </Row>
                                            {currentEmployeeAssignment.remarks && (
                                                <div className="mt-3 pt-3 border-top">
                                                    <strong>Remarks:</strong>
                                                    <p className="mt-2 mb-0">{currentEmployeeAssignment.remarks}</p>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Effective Recommendations */}
                                {selectedApproval.effective_recommendations && (
                                    <Card className="mb-3 border-primary">
                                        <CardHeader className="bg-primary text-white">
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                Effective Recommendations (Layer {selectedApproval.effective_recommendations.current_layer})
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            <Row>
                                                <Col md={6}>
                                                    {selectedApproval.effective_recommendations.effective_salary_increment_percentage && (
                                                        <div className="mb-3">
                                                            <strong>Salary Increment:</strong>
                                                            <div className="mt-1">
                                                                <Badge bg="success" className="me-2">
                                                                    {selectedApproval.effective_recommendations.effective_salary_increment_percentage.value}%
                                                                </Badge>
                                                                <small className="text-muted">
                                                                    (from Layer {selectedApproval.effective_recommendations.effective_salary_increment_percentage.source_layer})
                                                                </small>
                                                            </div>
                                                            <small className="text-muted d-block mt-1">
                                                                Original Request: {selectedApproval.effective_recommendations.effective_salary_increment_percentage.original_request}%
                                                            </small>
                                                        </div>
                                                    )}
                                                    {selectedApproval.effective_recommendations.effective_salary_structure?.value && (
                                                        <div className="mb-3">
                                                            <strong>Salary Structure:</strong>
                                                            <div className="mt-1">
                                                                {selectedApproval.effective_recommendations.effective_salary_structure.value.name}
                                                                <small className="text-muted d-block">
                                                                    (from Layer {selectedApproval.effective_recommendations.effective_salary_structure.source_layer})
                                                                </small>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {selectedApproval.effective_recommendations.effective_designation?.value && (
                                                        <div className="mb-3">
                                                            <strong>Designation:</strong>
                                                            <div className="mt-1">
                                                                {selectedApproval.effective_recommendations.effective_designation.value.title}
                                                                <small className="text-muted d-block">
                                                                    (from Layer {selectedApproval.effective_recommendations.effective_designation.source_layer})
                                                                </small>
                                                            </div>
                                                        </div>
                                                    )}
                                                </Col>
                                                <Col md={6}>
                                                    {selectedApproval.effective_recommendations.effective_working_location?.value && (
                                                        <div className="mb-3">
                                                            <strong>Location:</strong>
                                                            <div className="mt-1">
                                                                {selectedApproval.effective_recommendations.effective_working_location.value.name}
                                                                <small className="text-muted d-block">
                                                                    (from Layer {selectedApproval.effective_recommendations.effective_working_location.source_layer})
                                                                </small>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {selectedApproval.effective_recommendations.effective_department?.value && (
                                                        <div className="mb-3">
                                                            <strong>Department:</strong>
                                                            <div className="mt-1">
                                                                {selectedApproval.effective_recommendations.effective_department.value.name}
                                                                <small className="text-muted d-block">
                                                                    (from Layer {selectedApproval.effective_recommendations.effective_department.source_layer})
                                                                </small>
                                                            </div>
                                                        </div>
                                                    )}
                                                </Col>
                                            </Row>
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
                        <AppButton variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </AppButton>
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