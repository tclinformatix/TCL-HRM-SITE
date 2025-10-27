'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Button, Card, CardBody, CardFooter, CardHeader, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal, Dropdown
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const HRSalaryAppraisalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS - Updated with new permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-salary-appraisal', [
        'view',
        'approve',
        'reject',
        'delete',
        'excel_export',
        'view_salary_requests',
        'view_salary_appraisals'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canDelete: hasPermission('delete'),
        canExportExcel: hasPermission('excel_export'),
        canViewSalaryRequests: hasPermission('view_salary_requests'),
        canViewSalaryAppraisals: hasPermission('view_salary_appraisals'),
        canManage: hasAnyPermission(['approve', 'reject', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Single View Mode
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [companies, setCompanies] = useState([]);

    // Tab Management
    const [activeTab, setActiveTab] = useState('requests'); // 'requests' or 'appraisals'

    // State Management
    const [allRequests, setAllRequests] = useState([]);
    const [allAppraisals, setAllAppraisals] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedAppraisalType, setSelectedAppraisalType] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showAppraisalApprovalModal, setShowAppraisalApprovalModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);

    // HR Approval Fields
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveTo, setEffectiveTo] = useState('');
    const [excludeAutoApproval, setExcludeAutoApproval] = useState(false);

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

    const appraisalTypeOptions = [
        { value: '', label: 'All Types' },
        { value: 'increment', label: 'Increment' },
        { value: 'decrement', label: 'Decrement' }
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
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
    };

    const getAppraisalTypeBadge = (type) => {
        return type === 'increment' ? 'success' : 'danger';
    };

    // Helper function to check if appraisal was created by HR (not auto-created)
    const isCreatedByHR = (appraisal) => {
        // If auto_created is false, it means HR created it manually
        return !appraisal.auto_created;
    };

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
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAllRequests = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-salary-increment-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllRequests(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch requests');
            }
        } catch (error) {
            console.error('Error fetching requests:', error);
            showAlert('Failed to fetch salary requests', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAllAppraisals = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-appraisals/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllAppraisals(Array.isArray(data.results) ? data.results : []);
            } else {
                throw new Error('Failed to fetch appraisals');
            }
        } catch (error) {
            console.error('Error fetching appraisals:', error);
            showAlert('Failed to fetch salary appraisals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // Fetch data on mount and tab change
    useEffect(() => {
        if (activeTab === 'requests') {
            fetchAllRequests();
        } else {
            fetchAllAppraisals();
        }
        fetchCompanies();
    }, [activeTab, fetchAllRequests, fetchAllAppraisals, fetchCompanies]);

    // Check for single view mode
    useEffect(() => {
        const salaryRequestId = searchParams.get('salary_request_id');
        if (salaryRequestId) {
            setSingleViewMode(true);
            setSingleApprovalId(salaryRequestId);
            fetchSingleApproval(salaryRequestId);
        }
    }, [searchParams]);

    const fetchSingleApproval = async (id) => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-salary-increment-request/?salary_request_id=${id}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setSingleApprovalData(data);
                setNotFound(false);
            } else if (response.status === 404) {
                setNotFound(true);
            }
        } catch (error) {
            console.error('Error fetching single approval:', error);
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    };

    // Filter data
    useEffect(() => {
        const dataSource = activeTab === 'requests' ? allRequests : allAppraisals;

        let filtered = dataSource.filter(item => {
            const matchesSearch = activeTab === 'requests'
                ? (item.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    item.employee?.toLowerCase().includes(searchTerm.toLowerCase()))
                : (item.employee?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    item.employee?.id?.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = !selectedStatus ||
                (activeTab === 'requests'
                    ? item.status === selectedStatus
                    : item.auto_created_approval_status === selectedStatus);

            const matchesType = activeTab === 'appraisals'
                ? (!selectedAppraisalType || item.appraisal_type === selectedAppraisalType)
                : true;

            return matchesSearch && matchesStatus && matchesType;
        });

        setFilteredData(filtered);
        setCurrentPage(1);
    }, [searchTerm, selectedStatus, selectedAppraisalType, allRequests, allAppraisals, activeTab]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    // Modal Handlers
    const openApprovalModal = (request) => {
        setSelectedItem(request);
        setEffectiveFrom('');
        setEffectiveTo('');
        setExcludeAutoApproval(false);
        setModalError('');
        setShowApprovalModal(true);
    };

    const openAppraisalApprovalModal = (appraisal) => {
        setSelectedItem(appraisal);
        setEffectiveFrom('');
        setEffectiveTo('');
        setModalError('');
        setShowAppraisalApprovalModal(true);
    };

    const openDeleteModal = (appraisal) => {
        setSelectedItem(appraisal);
        setShowDeleteModal(true);
    };

    const handleShowDetails = (item) => {
        setSelectedItem(item);
        setShowDetailsModal(true);
    };

    // Approve Request
    const handleApproveRequest = async () => {
        if (!effectiveFrom) {
            setModalError('Effective From date is required');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/approve/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        approve: true,
                        effective_from: effectiveFrom,
                        effective_to: effectiveTo || null,
                        exclude: excludeAutoApproval
                    }),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Request approved successfully', 'success');
                setShowApprovalModal(false);
                fetchAllRequests();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to approve request');
            }
        } catch (error) {
            console.error('Error approving request:', error);
            setModalError('An error occurred while approving the request');
        } finally {
            setSubmitting(false);
        }
    };

    // Approve Appraisal
    const handleApproveAppraisal = async () => {
        if (!effectiveFrom) {
            setModalError('Effective From date is required');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/approve-appraisal/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        approve: true,
                        effective_from: effectiveFrom,
                        effective_to: effectiveTo || null
                    }),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Appraisal approved successfully', 'success');
                setShowAppraisalApprovalModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to approve appraisal');
            }
        } catch (error) {
            console.error('Error approving appraisal:', error);
            setModalError('An error occurred while approving the appraisal');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Appraisal
    const handleDeleteAppraisal = async () => {
        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/delete-appraisal/`,
                {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                showAlert('Appraisal deleted successfully', 'success');
                setShowDeleteModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to delete appraisal', 'danger');
            }
        } catch (error) {
            console.error('Error deleting appraisal:', error);
            showAlert('An error occurred while deleting the appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Generate Report
    const handleGenerateReport = async (format) => {
        if (!selectedCompany) {
            showAlert('Please select a company', 'warning');
            return;
        }

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/generate-report/generate-salary-change-report/?company_id=${selectedCompany}&format=${format}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `salary_change_report_${selectedCompany}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert(`${format.toUpperCase()} report generated successfully`, 'success');
                setShowReportModal(false);
            } else {
                showAlert('Failed to generate report', 'danger');
            }
        } catch (error) {
            console.error('Error generating report:', error);
            showAlert('An error occurred while generating the report', 'danger');
        }
    };

    return (
        <PageAccessGuard featureName="hr-salary-appraisal" requiredAction="view">
            <>
                <PageTitle title="HR Salary Appraisal" subName="Salary Appraisal" />

                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                {/* Single View Mode */}
                {singleViewMode && (
                    <Row className="mb-3">
                        <Col>
                            <Card>
                                <CardBody>
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => {
                                            setSingleViewMode(false);
                                            router.push('/hr/salary-appraisal');
                                        }}
                                    >
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>

                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="text-muted mt-2">Loading approval details...</p>
                                        </div>
                                    ) : notFound ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-muted mb-2" />
                                            <h5 className="text-muted">Approval Not Found</h5>
                                            <p className="text-muted">The requested salary approval could not be found.</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Single View Content - keeping existing structure */}
                                            <Card className="mt-3">
                                                <CardHeader>
                                                    <h5 className="mb-0">
                                                        <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                                        {singleApprovalData?.employee_name}
                                                    </h5>
                                                </CardHeader>
                                                <CardBody>
                                                    <Row>
                                                        <Col md={6}>
                                                            <p><strong>Employee ID:</strong> {singleApprovalData?.employee}</p>
                                                            <p><strong>Current Salary:</strong> ৳{formatCurrency(singleApprovalData?.current_salary)}</p>
                                                            <p><strong>Increment %:</strong> {singleApprovalData?.increment_percentage}%</p>
                                                            <p><strong>Final Salary:</strong> ৳{formatCurrency(singleApprovalData?.final_salary)}</p>
                                                        </Col>
                                                        <Col md={6}>
                                                            <p><strong>Status:</strong> <Badge bg={getStatusBadge(singleApprovalData?.status)}>{singleApprovalData?.status}</Badge></p>
                                                            <p><strong>HR Approved:</strong> <Badge bg={singleApprovalData?.hr_approved ? 'success' : 'warning'}>{singleApprovalData?.hr_approved ? 'Yes' : 'No'}</Badge></p>
                                                            <p><strong>Effective From:</strong> {singleApprovalData?.effective_from || 'Not set'}</p>
                                                            <p><strong>Effective To:</strong> {singleApprovalData?.effective_to || 'Not set'}</p>
                                                        </Col>
                                                    </Row>
                                                </CardBody>
                                            </Card>

                                            {/* Actions */}
                                            {uiPermissions.canApprove && singleApprovalData?.status === 'Approved' && !singleApprovalData?.hr_approved && (
                                                <div className="text-center mt-3">
                                                    <Button variant="success" size="lg" onClick={() => openApprovalModal(singleApprovalData)}>
                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                        Approve Request
                                                    </Button>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* List View Mode */}
                {!singleViewMode && (
                    <Row>
                        <Col>
                            <Card>
                                <CardHeader>
                                    <Row className="align-items-center">
                                        <Col>
                                            <h5 className="mb-0">
                                                <IconifyIcon icon="solar:case-minimalistic-broken" className="me-2" />
                                                HR Salary Appraisal Management
                                            </h5>
                                        </Col>
                                        <Col xs="auto">
                                            {/* Tab buttons with permission checks */}
                                            {uiPermissions.canViewSalaryRequests && (
                                                <Button
                                                    variant={activeTab === 'requests' ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={() => setActiveTab('requests')}
                                                >
                                                    <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                                                    Salary Requests
                                                </Button>
                                            )}
                                            {uiPermissions.canViewSalaryAppraisals && (
                                                <Button
                                                    variant={activeTab === 'appraisals' ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={() => setActiveTab('appraisals')}
                                                >
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    Salary Appraisals
                                                </Button>
                                            )}
                                            {/* Generate Report button with excel_export permission check */}
                                            {uiPermissions.canExportExcel && (
                                                <Button
                                                    variant="success"
                                                    size="sm"
                                                    onClick={() => setShowReportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    Generate Report
                                                </Button>
                                            )}
                                        </Col>
                                    </Row>
                                </CardHeader>
                                <CardBody>
                                    {/* Filters */}
                                    <Row className="mb-3">
                                        <Col md={4}>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    placeholder="Search by employee name or ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Select
                                                value={selectedStatus}
                                                onChange={(e) => setSelectedStatus(e.target.value)}
                                            >
                                                {statusOptions.map(option => (
                                                    <option key={option.value} value={option.value}>{option.label}</option>
                                                ))}
                                            </Form.Select>
                                        </Col>
                                        {activeTab === 'appraisals' && (
                                            <Col md={3}>
                                                <Form.Select
                                                    value={selectedAppraisalType}
                                                    onChange={(e) => setSelectedAppraisalType(e.target.value)}
                                                >
                                                    {appraisalTypeOptions.map(option => (
                                                        <option key={option.value} value={option.value}>{option.label}</option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                        )}
                                    </Row>

                                    {/* Data Table */}
                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="text-muted mt-2">Loading data...</p>
                                        </div>
                                    ) : (
                                        <>
                                            {activeTab === 'requests' ? (
                                                // Requests Table
                                                <div className="table-responsive">
                                                    <Table hover className="table-sm">
                                                        <thead className="bg-light">
                                                            <tr>
                                                                <th style={{ width: '15%' }}>Employee</th>
                                                                <th style={{ width: '10%' }}>Current Salary</th>
                                                                <th style={{ width: '8%' }}>Increment %</th>
                                                                <th style={{ width: '10%' }}>Final Salary</th>
                                                                <th style={{ width: '8%' }}>Status</th>
                                                                <th style={{ width: '8%' }}>HR Approved</th>
                                                                <th style={{ width: '10%' }}>Effective From</th>
                                                                <th style={{ width: '10%' }}>Effective To</th>
                                                                <th style={{ width: '8%' }}>Applied</th>
                                                                <th style={{ width: '13%' }}>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {currentItems.length > 0 ? (
                                                                currentItems.map((request) => (
                                                                    <tr key={request.id}>
                                                                        <td>
                                                                            <div>
                                                                                <strong className="d-block">{request.employee_name || 'N/A'}</strong>
                                                                                <small className="text-muted">{request.employee || 'N/A'}</small>
                                                                            </div>
                                                                        </td>
                                                                        <td>৳{formatCurrency(request.current_salary)}</td>
                                                                        <td><Badge bg="info">{request.increment_percentage}%</Badge></td>
                                                                        <td>৳{formatCurrency(request.final_salary)}</td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(request.status)}>
                                                                                {request.status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={request.hr_approved ? 'success' : 'warning'}>
                                                                                {request.hr_approved ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td><small>{request.effective_from || 'Not set'}</small></td>
                                                                        <td><small>{request.effective_to || 'Not set'}</small></td>
                                                                        <td>
                                                                            <Badge bg={request.is_applied ? 'success' : 'secondary'}>
                                                                                {request.is_applied ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <div className="d-flex gap-1">
                                                                                <Button
                                                                                    variant="info"
                                                                                    size="sm"
                                                                                    onClick={() => handleShowDetails(request)}
                                                                                    title="View Details"
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                                </Button>
                                                                                {/* Only show approve button when status is Approved and not hr_approved */}
                                                                                {uiPermissions.canApprove && request.status === 'Approved' && !request.hr_approved && (
                                                                                    <Button
                                                                                        variant="success"
                                                                                        size="sm"
                                                                                        onClick={() => openApprovalModal(request)}
                                                                                        title="Approve Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </Button>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="10" className="text-center py-4">
                                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-2" />
                                                                        <p className="text-muted mb-0">No salary increment requests found</p>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            ) : (
                                                // Appraisals Table
                                                <div className="table-responsive">
                                                    <Table hover className="table-sm">
                                                        <thead className="bg-light">
                                                            <tr>
                                                                <th style={{ width: '15%' }}>Employee</th>
                                                                <th style={{ width: '8%' }}>Type</th>
                                                                <th style={{ width: '10%' }}>Current Salary</th>
                                                                <th style={{ width: '8%' }}>Change By</th>
                                                                <th style={{ width: '10%' }}>Final Salary</th>
                                                                <th style={{ width: '8%' }}>Status</th>
                                                                <th style={{ width: '8%' }}>Applied</th>
                                                                <th style={{ width: '10%' }}>Effective From</th>
                                                                <th style={{ width: '10%' }}>Effective To</th>
                                                                <th style={{ width: '13%' }}>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {currentItems.length > 0 ? (
                                                                currentItems.map((appraisal) => (
                                                                    <tr key={appraisal.id}>
                                                                        <td>
                                                                            <div>
                                                                                <strong className="d-block">{appraisal.employee?.name || 'N/A'}</strong>
                                                                                <small className="text-muted">{appraisal.employee?.id || 'N/A'}</small>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getAppraisalTypeBadge(appraisal.appraisal_type)}>
                                                                                {appraisal.appraisal_type?.toUpperCase()}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>৳{formatCurrency(appraisal.current_salary)}</td>
                                                                        <td>{appraisal.change_by}</td>
                                                                        <td>৳{formatCurrency(appraisal.final_salary)}</td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(appraisal.auto_created_approval_status)}>
                                                                                {appraisal.auto_created_approval_status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={appraisal.is_applied ? 'success' : 'warning'}>
                                                                                {appraisal.is_applied ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td><small>{appraisal.effective_from || 'Not set'}</small></td>
                                                                        <td><small>{appraisal.effective_to || 'Ongoing'}</small></td>
                                                                        <td>
                                                                            <div className="d-flex gap-1">
                                                                                <Button
                                                                                    variant="info"
                                                                                    size="sm"
                                                                                    onClick={() => handleShowDetails(appraisal)}
                                                                                    title="View Details"
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                                </Button>
                                                                                {/* Only show approve when status is Pending and not applied */}
                                                                                {uiPermissions.canApprove && appraisal.auto_created_approval_status === 'Pending' && !appraisal.is_applied && (
                                                                                    <Button
                                                                                        variant="success"
                                                                                        size="sm"
                                                                                        onClick={() => openAppraisalApprovalModal(appraisal)}
                                                                                        title="Approve Appraisal"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </Button>
                                                                                )}
                                                                                {/* Delete button only shows for HR-created appraisals (not auto_created) */}
                                                                                {uiPermissions.canDelete && isCreatedByHR(appraisal) && (
                                                                                    <Button
                                                                                        variant="danger"
                                                                                        size="sm"
                                                                                        onClick={() => openDeleteModal(appraisal)}
                                                                                        title="Delete Appraisal"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                                    </Button>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="10" className="text-center py-4">
                                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-2" />
                                                                        <p className="text-muted mb-0">No salary appraisals found</p>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            )}

                                            {/* Pagination */}
                                            {totalPages > 1 && (
                                                <Row className="mt-3">
                                                    <Col className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <small className="text-muted">
                                                                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredData.length)} of {filteredData.length} entries
                                                            </small>
                                                        </div>
                                                        <div>
                                                            <Button
                                                                variant="outline-primary"
                                                                size="sm"
                                                                disabled={currentPage === 1}
                                                                onClick={() => setCurrentPage(currentPage - 1)}
                                                            >
                                                                Previous
                                                            </Button>
                                                            <span className="mx-2">
                                                                Page {currentPage} of {totalPages}
                                                            </span>
                                                            <Button
                                                                variant="outline-primary"
                                                                size="sm"
                                                                disabled={currentPage === totalPages}
                                                                onClick={() => setCurrentPage(currentPage + 1)}
                                                            >
                                                                Next
                                                            </Button>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            )}
                                        </>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Approval Modal for Requests */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Salary Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info">
                            <small>
                                <strong>Employee:</strong> {selectedItem?.employee_name}<br />
                                <strong>Current Salary:</strong> ৳{formatCurrency(selectedItem?.current_salary)}<br />
                                <strong>Increment:</strong> {selectedItem?.increment_percentage}%<br />
                                <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem?.final_salary)}
                            </small>
                        </Alert>

                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                    required
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Effective To (Optional)</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={effectiveTo}
                                    onChange={(e) => setEffectiveTo(e.target.value)}
                                />
                                <Form.Text className="text-muted">
                                    Leave empty for permanent change
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    label="Exclude from future auto-appraisals"
                                    checked={excludeAutoApproval}
                                    onChange={(e) => setExcludeAutoApproval(e.target.checked)}
                                />
                                <Form.Text className="text-muted">
                                    Check this to exclude the employee from automatic salary appraisals
                                </Form.Text>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApprovalModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleApproveRequest}
                            disabled={submitting || !effectiveFrom}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Approval Modal for Appraisals */}
                <Modal show={showAppraisalApprovalModal} onHide={() => setShowAppraisalApprovalModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info">
                            <small>
                                <strong>Employee:</strong> {selectedItem?.employee?.name}<br />
                                <strong>Type:</strong> {selectedItem?.appraisal_type?.toUpperCase()}<br />
                                <strong>Current Salary:</strong> ৳{formatCurrency(selectedItem?.current_salary)}<br />
                                <strong>Change By:</strong> {selectedItem?.change_by}<br />
                                <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem?.final_salary)}
                            </small>
                        </Alert>

                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                    required
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Effective To (Optional)</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={effectiveTo}
                                    onChange={(e) => setEffectiveTo(e.target.value)}
                                />
                                <Form.Text className="text-muted">
                                    Leave empty for permanent change
                                </Form.Text>
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAppraisalApprovalModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={handleApproveAppraisal}
                            disabled={submitting || !effectiveFrom}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-2" />
                            Delete Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Are you sure you want to delete this salary appraisal?
                        </Alert>
                        <p className="mb-0">
                            <strong>Employee:</strong> {selectedItem?.employee?.name}<br />
                            <strong>Type:</strong> {selectedItem?.appraisal_type?.toUpperCase()}<br />
                            <strong>Change:</strong> {selectedItem?.change_by}
                        </p>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteAppraisal}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                    Delete
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            {activeTab === 'requests' ? 'Salary Request Details' : 'Salary Appraisal Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <>
                                {/* Employee Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                            Employee Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Name</small>
                                                    <strong>{activeTab === 'requests' ? selectedItem.employee_name : selectedItem.employee?.name}</strong>
                                                </p>
                                            </Col>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>{activeTab === 'requests' ? selectedItem.employee : selectedItem.employee?.id}</strong>
                                                </p>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Salary Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:money-bag-broken" className="me-2" />
                                            Salary Information
                                        </h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <h5 className="mb-0 text-primary">৳{formatCurrency(selectedItem.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">
                                                        {activeTab === 'requests' ? 'Increment %' : 'Change By'}
                                                    </small>
                                                    <h5 className="mb-0 text-info">
                                                        {activeTab === 'requests'
                                                            ? `${selectedItem.increment_percentage}%`
                                                            : selectedItem.change_by}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Final Salary</small>
                                                    <h5 className="mb-0 text-success">৳{formatCurrency(selectedItem.final_salary)}</h5>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Status Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            Status Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Status</small>
                                                    <Badge bg={getStatusBadge(activeTab === 'requests' ? selectedItem.status : selectedItem.auto_created_approval_status)}>
                                                        {activeTab === 'requests' ? selectedItem.status : selectedItem.auto_created_approval_status}
                                                    </Badge>
                                                </p>
                                                {activeTab === 'requests' && (
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">HR Approved</small>
                                                        <Badge bg={selectedItem.hr_approved ? 'success' : 'warning'}>
                                                            {selectedItem.hr_approved ? 'Yes' : 'No'}
                                                        </Badge>
                                                    </p>
                                                )}
                                            </Col>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Applied</small>
                                                    <Badge bg={selectedItem.is_applied ? 'success' : 'secondary'}>
                                                        {selectedItem.is_applied ? 'Yes' : 'No'}
                                                    </Badge>
                                                </p>
                                                {selectedItem.applied_at && (
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">Applied At</small>
                                                        <strong>{new Date(selectedItem.applied_at).toLocaleString()}</strong>
                                                    </p>
                                                )}
                                            </Col>
                                        </Row>
                                        <Row className="mt-2">
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Effective From</small>
                                                    <strong>{selectedItem.effective_from || 'Not set'}</strong>
                                                </p>
                                            </Col>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Effective To</small>
                                                    <strong>{selectedItem.effective_to || 'Not set'}</strong>
                                                </p>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Generate Report Modal */}
                <Modal show={showReportModal} onHide={() => setShowReportModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Generate Salary Appraisal Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>
                                Select Company <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Select
                                value={selectedCompany}
                                onChange={(e) => setSelectedCompany(e.target.value)}
                            >
                                <option value="">-- Select Company --</option>
                                {companies.map((company) => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Select the company for which you want to generate the report
                            </Form.Text>
                        </Form.Group>

                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            The report will include salary change history for the selected company.
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowReportModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => handleGenerateReport('pdf')}
                            disabled={!selectedCompany}
                        >
                            <IconifyIcon icon="solar:file-broken" className="me-1" />
                            Generate PDF
                        </Button>
                        {/* Excel button with permission check */}
                        {uiPermissions.canExportExcel && (
                            <Button
                                variant="success"
                                onClick={() => handleGenerateReport('excel')}
                                disabled={!selectedCompany}
                            >
                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                Generate Excel
                            </Button>
                        )}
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

export default HRSalaryAppraisalPage;