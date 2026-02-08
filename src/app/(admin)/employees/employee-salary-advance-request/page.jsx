'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, ProgressBar, Nav } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useRouter, useSearchParams } from 'next/navigation';

const MyAdvanceRequestPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [myAdvances, setMyAdvances] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const [requestModalError, setRequestModalError] = useState('');
    const [editModalError, setEditModalError] = useState('');
    const [deleteModalError, setDeleteModalError] = useState('');

    // Single View Mode States
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleAdvanceId, setSingleAdvanceId] = useState(null);
    const [singleAdvanceData, setSingleAdvanceData] = useState(null);
    const [advanceNotFound, setAdvanceNotFound] = useState(false);

    // Modal states
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);

    // Form states
    const [selectedAdvance, setSelectedAdvance] = useState(null);
    const [formData, setFormData] = useState({
        advance_amount: '',
        advance_date: new Date().toISOString().split('T')[0],
        recovery_start_period: '',
        recovery_installments: '',
        reason: '',
        remarks: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-salary-advance-request', [
        'view', 'create', 'update', 'delete'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchMyAdvances = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/fetch-employee-salary-advance/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setMyAdvances(data);
            } else {
                throw new Error('Failed to fetch salary advances');
            }
        } catch (error) {
            console.error('Error fetching salary advances:', error);
            showAlert('Failed to fetch your salary advances', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployeeUtils = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/fetch-employee-utils/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data.pay_periods || []);
            } else {
                throw new Error('Failed to fetch employee utils');
            }
        } catch (error) {
            console.error('Error fetching employee utils:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const createAdvanceRequest = async (advanceData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(advanceData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || errorData.message || 'Failed to create salary advance request');
        }

        return response.json();
    };

    const updateAdvanceRequest = async (id, advanceData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(advanceData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || errorData.message || 'Failed to update salary advance request');
        }

        return response.json();
    };

    const deleteAdvanceRequest = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || errorData.message || 'Failed to delete salary advance request');
        }
    };

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchEmployeeUtils();
                await fetchMyAdvances();
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchEmployeeUtils, fetchMyAdvances]);

    // ==================== HELPER FUNCTIONS ====================

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const resetForm = () => {
        setFormData({
            advance_amount: '',
            advance_date: new Date().toISOString().split('T')[0],
            recovery_start_period: '',
            recovery_installments: '',
            reason: '',
            remarks: ''
        });
        setFormErrors({});
        setSelectedAdvance(null);
        setRequestModalError('');
        setEditModalError('');
        setDeleteModalError('');
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.advance_amount || parseFloat(formData.advance_amount) <= 0) {
            errors.advance_amount = 'Advance amount must be greater than zero';
        }

        if (formData.advance_amount && formData.advance_amount.includes('.')) {
            const decimalPart = formData.advance_amount.split('.')[1];
            if (decimalPart && decimalPart.length > 2) {
                errors.advance_amount = 'Advance amount cannot have more than 2 decimal places';
            }
        }

        if (!formData.advance_date) {
            errors.advance_date = 'Advance date is required';
        }

        if (!formData.recovery_start_period) {
            errors.recovery_start_period = 'Recovery start period is required';
        }

        if (!formData.recovery_installments || parseInt(formData.recovery_installments) <= 0) {
            errors.recovery_installments = 'Recovery installments must be greater than zero';
        }

        if (!formData.reason || formData.reason.trim() === '') {
            errors.reason = 'Reason is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleDecimalInput = (e, maxDecimals = 2) => {
        const value = e.target.value;

        if (value === '') return;

        if (value.includes('.')) {
            const parts = value.split('.');
            if (parts.length > 2) {
                e.target.value = value.slice(0, -1);
                return;
            }

            if (parts[1] && parts[1].length > maxDecimals) {
                e.target.value = parts[0] + '.' + parts[1].slice(0, maxDecimals);
            }
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        if (name === 'advance_amount') {
            handleDecimalInput(e);
        }

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // ==================== MODAL HANDLERS ====================

    const handleRequestClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to request salary advances', 'warning');
            return;
        }
        resetForm();
        setShowRequestModal(true);
    };

    const handleEditClick = (advance) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary advance requests', 'warning');
            return;
        }

        if (advance.status !== 'PENDING') {
            showAlert('Only pending salary advance requests can be edited', 'warning');
            return;
        }

        setSelectedAdvance(advance);
        setFormData({
            advance_amount: advance.advance_amount,
            advance_date: advance.advance_date,
            recovery_start_period: advance.recovery_period_id || '',
            recovery_installments: advance.recovery_installments,
            reason: advance.reason || '',
            remarks: advance.remarks || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = async (advance) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/employee/${advance.id}/fetch_advance/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedAdvance(data);
                setShowViewModal(true);
            } else {
                setSelectedAdvance(advance);
                setShowViewModal(true);
            }
        } catch (error) {
            console.error('Error fetching advance details:', error);
            setSelectedAdvance(advance);
            setShowViewModal(true);
        }
    };

    const handleDeleteClick = (advance) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete salary advance requests', 'warning');
            return;
        }

        if (advance.status !== 'PENDING') {
            showAlert('Only pending salary advance requests can be deleted', 'warning');
            return;
        }

        setSelectedAdvance(advance);
        setShowDeleteModal(true);
    };

    const handleRequestSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        setRequestModalError('');
        try {
            const advanceData = {
                advance_amount: parseFloat(formData.advance_amount),
                advance_date: formData.advance_date,
                recovery_start_period: parseInt(formData.recovery_start_period),
                recovery_installments: parseInt(formData.recovery_installments),
                reason: formData.reason,
                remarks: formData.remarks || ''
            };

            await createAdvanceRequest(advanceData);
            setShowRequestModal(false);
            resetForm();
            await fetchMyAdvances();
            showAlert('Salary advance request submitted successfully!', 'success');
        } catch (error) {
            setRequestModalError(error.message);
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        const errors = {};
        if (!formData.advance_amount || parseFloat(formData.advance_amount) <= 0) {
            errors.advance_amount = 'Advance amount must be greater than zero';
        }
        if (!formData.recovery_installments || parseInt(formData.recovery_installments) <= 0) {
            errors.recovery_installments = 'Recovery installments must be greater than zero';
        }
        if (!formData.reason || formData.reason.trim() === '') {
            errors.reason = 'Reason is required';
        }
        setFormErrors(errors);
        if (Object.keys(errors).length > 0) return;

        setSubmitLoading(true);
        setEditModalError('');
        try {
            const advanceData = {
                advance_amount: parseFloat(formData.advance_amount),
                recovery_installments: parseInt(formData.recovery_installments),
                reason: formData.reason,
                remarks: formData.remarks || ''
            };

            await updateAdvanceRequest(selectedAdvance.id, advanceData);
            setShowEditModal(false);
            resetForm();
            await fetchMyAdvances();
            showAlert('Salary advance request updated successfully!', 'success');

            // If in single view mode, refresh the data
            if (singleViewMode && singleAdvanceId) {
                const updatedAdvance = myAdvances.find(a => a.id.toString() === singleAdvanceId);
                if (updatedAdvance) {
                    setSingleAdvanceData(updatedAdvance);
                }
            }
        } catch (error) {
            setEditModalError(error.message);
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        setDeleteModalError('');
        try {
            await deleteAdvanceRequest(selectedAdvance.id);
            setShowDeleteModal(false);
            await fetchMyAdvances();
            showAlert('Salary advance request deleted successfully!', 'success');
        } catch (error) {
            setDeleteModalError(error.message);
        } finally {
            setSubmitLoading(false);
            setSelectedAdvance(null);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredAdvances = useMemo(() => {
        return myAdvances.filter(advance => {
            const matchesSearch = searchTerm === '' ||
                advance.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                advance.reason?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === '' || advance.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [myAdvances, searchTerm, statusFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredAdvances.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = filteredAdvances.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    // Handle Single View from URL
    useEffect(() => {
        const advanceId = searchParams.get('id');
        if (advanceId) {
            setSingleViewMode(true);
            setSingleAdvanceId(advanceId);
            
            const advance = myAdvances.find(a => a.id.toString() === advanceId);
            if (advance) {
                setSingleAdvanceData(advance);
                setAdvanceNotFound(false);
            } else if (myAdvances.length > 0) {
                setAdvanceNotFound(true);
            } else {
                // If myAdvances is empty, try to fetch individual advance
                const loadSingleAdvance = async () => {
                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/${advanceId}/fetch_advance/`,
                            {
                                method: 'GET',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                },
                            }
                        );

                        if (response.ok) {
                            const data = await response.json();
                            setSingleAdvanceData(data);
                            setAdvanceNotFound(false);
                        } else {
                            setAdvanceNotFound(true);
                        }
                    } catch (error) {
                        console.error('Error fetching advance details:', error);
                        setAdvanceNotFound(true);
                    }
                };
                loadSingleAdvance();
            }
        } else {
            setSingleViewMode(false);
            setSingleAdvanceId(null);
            setSingleAdvanceData(null);
            setAdvanceNotFound(false);
        }
    }, [searchParams, myAdvances, API_BASE_URL, API_TOKEN]);

    const clearFilters = () => {
        setSearchTerm('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'ACTIVE': 'success',
            'COMPLETED': 'primary',
            'REJECTED': 'danger',
            'CANCELLED': 'secondary'
        };
        return <Badge bg={statusColors[status] || 'secondary'} className="fs-12">{status}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const calculateProgress = (advance) => {
        if (!advance.total_recovered || !advance.advance_amount) return 0;
        return Math.min((parseFloat(advance.total_recovered) / parseFloat(advance.advance_amount)) * 100, 100);
    };

    const getMonthlyDeduction = (advance) => {
        if (!advance.advance_amount || !advance.recovery_installments) return 0;
        return parseFloat(advance.advance_amount) / parseInt(advance.recovery_installments);
    };

    // Loading states
    if (permissionsLoading || loading) {
        return (
            <>
                <PageTitle subName="Employee Self Service" title="My Salary Advance Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // Single View Mode
    if (singleViewMode) {
        if (advanceNotFound) {
            return (
                <PageAccessGuard featureName="employee-salary-advance-request" requiredAction="view">
                    <div className="container-fluid">
                        <Alert variant="warning" className="text-center">
                            <h4>Salary Advance Not Found</h4>
                            <p>The requested salary advance could not be found.</p>
                            <Button 
                                variant="primary" 
                                onClick={() => router.push('/employees/employee-salary-advance-request')}
                            >
                                Back to My Advances
                            </Button>
                        </Alert>
                    </div>
                </PageAccessGuard>
            );
        }

        if (!singleAdvanceData) {
            return (
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                    <Spinner animation="border" variant="primary" />
                </div>
            );
        }

        return (
            <PageAccessGuard featureName="employee-salary-advance-request" requiredAction="view">
                <div className="container-fluid">
                    <PageTitle
                        title="Salary Advance Request Details"
                        subName="Employee Self Service"
                    />

                    <Row className="mb-3">
                        <Col>
                            <Button 
                                variant="secondary" 
                                onClick={() => router.push('/employees/employee-salary-advance-request')}
                            >
                                <IconifyIcon icon="solar:arrow-left-line-duotone" className="me-2" />
                                Back to My Advances
                            </Button>
                        </Col>
                    </Row>

                    {alert.show && (
                        <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                            {alert.message}
                        </Alert>
                    )}

                    <Card>
                        <CardBody>
                            {/* Employee Information */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                        Employee Information
                                    </h5>
                                    <Card className="border">
                                        <CardBody>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Employee ID</small>
                                                <strong>{singleAdvanceData.employee}</strong>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Employee Name</small>
                                                <strong>{singleAdvanceData.employee_full_name}</strong>
                                            </div>
                                            {singleAdvanceData.employee_details && (
                                                <>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Company</small>
                                                        <strong>{singleAdvanceData.employee_details.company_name}</strong>
                                                    </div>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Designation</small>
                                                        <strong>{singleAdvanceData.employee_details.designation}</strong>
                                                    </div>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Department</small>
                                                        <strong>{singleAdvanceData.employee_details.department}</strong>
                                                    </div>
                                                </>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={6}>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                        Advance Summary
                                    </h5>
                                    <Card className="border">
                                        <CardBody>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Advance Amount</small>
                                                <strong className="text-success fs-20">
                                                    ৳{formatCurrency(singleAdvanceData.advance_amount)}
                                                </strong>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Advance Date</small>
                                                <strong>{formatDate(singleAdvanceData.advance_date)}</strong>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Status</small>
                                                {getStatusBadge(singleAdvanceData.status)}
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Recovery Period</small>
                                                <strong>{singleAdvanceData.recovery_period_name}</strong>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Recovery Installments</small>
                                                <strong>{singleAdvanceData.recovery_installments} months</strong>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted d-block">Monthly Deduction</small>
                                                <strong className="text-danger">
                                                    ৳{formatCurrency(getMonthlyDeduction(singleAdvanceData))}
                                                </strong>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Recovery Progress */}
                            {singleAdvanceData.status !== 'PENDING' && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                            Recovery Progress
                                        </h5>
                                        <Card className="border bg-light">
                                            <CardBody>
                                                <Row>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <small className="text-muted d-block">Total Recovered</small>
                                                            <h4 className="text-success mb-0">
                                                                ৳{formatCurrency(singleAdvanceData.total_recovered || 0)}
                                                            </h4>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <small className="text-muted d-block">Remaining Balance</small>
                                                            <h4 className="text-warning mb-0">
                                                                ৳{formatCurrency(singleAdvanceData.remaining_balance || 0)}
                                                            </h4>
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="text-center">
                                                            <small className="text-muted d-block">Progress</small>
                                                            <h4 className="text-primary mb-0">
                                                                {calculateProgress(singleAdvanceData).toFixed(1)}%
                                                            </h4>
                                                        </div>
                                                    </Col>
                                                </Row>
                                                <div className="mt-3">
                                                    <ProgressBar
                                                        now={calculateProgress(singleAdvanceData)}
                                                        style={{ height: '12px' }}
                                                        variant={singleAdvanceData.status === 'COMPLETED' ? 'success' : 'primary'}
                                                    />
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Reason and Remarks */}
                            {(singleAdvanceData.reason || singleAdvanceData.remarks) && (
                                <Row className="mb-4">
                                    <Col>
                                        <Card className="border-info">
                                            <CardBody>
                                                {singleAdvanceData.reason && (
                                                    <div className="mb-3">
                                                        <h6 className="text-primary">
                                                            <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                            Reason
                                                        </h6>
                                                        <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                            {singleAdvanceData.reason}
                                                        </p>
                                                    </div>
                                                )}
                                                {singleAdvanceData.remarks && (
                                                    <div>
                                                        <h6 className="text-primary">
                                                            <IconifyIcon icon="solar:notes-bold-duotone" className="me-2" />
                                                            Remarks
                                                        </h6>
                                                        <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                            {singleAdvanceData.remarks}
                                                        </p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Approval Hierarchy */}
                            {singleAdvanceData.approvals && singleAdvanceData.approvals.length > 0 && (
                                <Row className="mb-4">
                                    <Col>
                                        <h5 className="mb-3">
                                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                            Approval Hierarchy
                                        </h5>
                                        <Card className="border">
                                            <CardBody>
                                                {/* Progress Indicator */}
                                                <div className="mb-4">
                                                    <div className="d-flex justify-content-between mb-2">
                                                        {singleAdvanceData.approvals
                                                            .sort((a, b) => a.layer_order - b.layer_order)
                                                            .map((layer, index) => (
                                                                <div key={index} className="text-center" style={{ flex: 1 }}>
                                                                    <Badge 
                                                                        bg={
                                                                            layer.layer_status === 'Approved' ? 'success' : 
                                                                            layer.layer_status === 'Rejected' ? 'danger' : 
                                                                            'warning'
                                                                        }
                                                                        className="mb-1"
                                                                    >
                                                                        {layer.layer_name}
                                                                    </Badge>
                                                                </div>
                                                            ))}
                                                    </div>
                                                    <ProgressBar className="mb-2" style={{ height: '8px' }}>
                                                        {singleAdvanceData.approvals
                                                            .filter(l => l.layer_status === 'Approved')
                                                            .map((_, index) => (
                                                                <ProgressBar
                                                                    key={index}
                                                                    variant="success"
                                                                    now={100 / singleAdvanceData.approvals.length}
                                                                />
                                                            ))}
                                                    </ProgressBar>
                                                    <div className="text-center">
                                                        <small className="text-muted">
                                                            {singleAdvanceData.approvals.filter(l => l.layer_status === 'Approved').length} of{' '}
                                                            {singleAdvanceData.approvals.length} layers approved
                                                        </small>
                                                    </div>
                                                </div>

                                                {/* Layer Details */}
                                                {singleAdvanceData.approvals
                                                    .sort((a, b) => a.layer_order - b.layer_order)
                                                    .map((layer, index) => (
                                                        <Card key={index} className="mb-2 border">
                                                            <CardBody className="p-3">
                                                                <div className="d-flex justify-content-between align-items-start">
                                                                    <div className="flex-grow-1">
                                                                        <div className="d-flex align-items-center mb-2">
                                                                            <h6 className="mb-0 me-3">{layer.layer_name}</h6>
                                                                            <Badge 
                                                                                bg={
                                                                                    layer.layer_status === 'Approved' ? 'success' : 
                                                                                    layer.layer_status === 'Rejected' ? 'danger' : 
                                                                                    'warning'
                                                                                }
                                                                            >
                                                                                {layer.layer_status}
                                                                            </Badge>
                                                                        </div>

                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Approver(s):</small>
                                                                            <div>
                                                                                {layer.all_signatories?.map((sig, idx) => (
                                                                                    <div key={idx} className="ms-2">
                                                                                        <small>
                                                                                            • {sig.employee_name} ({sig.employee_id}) - {sig.designation}
                                                                                        </small>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </div>

                                                                        {layer.action_by && (
                                                                            <div className="mb-2">
                                                                                <small className="text-muted d-block">Action By:</small>
                                                                                <strong>
                                                                                    {layer.action_by.employee_name} ({layer.action_by.employee_id})
                                                                                </strong>
                                                                            </div>
                                                                        )}

                                                                        {layer.comments && Object.keys(layer.comments).length > 0 && (
                                                                            <div className="mt-2">
                                                                                <small className="text-muted d-block mb-1">Comments:</small>
                                                                                <div className="bg-light p-2 rounded">
                                                                                    {Object.entries(layer.comments).map(([timestamp, comment], idx) => (
                                                                                        <div key={idx} className="mb-1">
                                                                                            <small className="text-muted">{timestamp}:</small>
                                                                                            <div><small>{comment}</small></div>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </CardBody>
                                                        </Card>
                                                    ))}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            )}

                            {/* Timeline */}
                            <Row className="mb-4">
                                <Col>
                                    <h5 className="mb-3">
                                        <IconifyIcon icon="solar:clock-circle-bold-duotone" className="me-2" />
                                        Timeline
                                    </h5>
                                    <Card className="border">
                                        <CardBody>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Created At</small>
                                                        <strong>{formatDate(singleAdvanceData.created_at)}</strong>
                                                    </div>
                                                </Col>
                                                {singleAdvanceData.updated_at && (
                                                    <Col md={6}>
                                                        <div className="mb-2">
                                                            <small className="text-muted d-block">Last Updated</small>
                                                            <strong>{formatDate(singleAdvanceData.updated_at)}</strong>
                                                        </div>
                                                    </Col>
                                                )}
                                            </Row>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Action Buttons */}
                            <Row>
                                <Col className="d-flex gap-2 justify-content-end">
                                    {singleAdvanceData.status === 'PENDING' && uiPermissions.canUpdate && (
                                        <Button
                                            variant="info"
                                            onClick={() => handleEditClick(singleAdvanceData)}
                                        >
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                                            Edit Request
                                        </Button>
                                    )}

                                    {singleAdvanceData.status === 'PENDING' && uiPermissions.canDelete && (
                                        <Button
                                            variant="danger"
                                            onClick={() => handleDeleteClick(singleAdvanceData)}
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                                            Delete Request
                                        </Button>
                                    )}
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>

                    {/* Keep all existing modals */}
                    {/* Request Salary Advance Modal */}
                    <Modal show={showRequestModal} onHide={() => setShowRequestModal(false)} size="lg" centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                                Request Salary Advance
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {requestModalError && (
                                <Alert variant="danger" className="mb-3">
                                    {requestModalError}
                                </Alert>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                name="advance_amount"
                                                value={formData.advance_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.advance_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.advance_amount}
                                            </Form.Control.Feedback>
                                        </InputGroup>
                                        <Form.Text className="text-muted">
                                            Enter the amount you need as salary advance
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="advance_date"
                                            value={formData.advance_date}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.advance_date}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.advance_date}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Recovery Start Period <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="recovery_start_period"
                                            value={formData.recovery_start_period}
                                            onChange={handleInputChange}
                                            isInvalid={!!formErrors.recovery_start_period}
                                        >
                                            <option value="">Select Recovery Period</option>
                                            {payPeriods.map(period => (
                                                <option key={period.id} value={period.id}>
                                                    {period.period_name} ({formatDate(period.start_date)} - {formatDate(period.end_date)})
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.recovery_start_period}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Select when recovery should start
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="recovery_installments"
                                            value={formData.recovery_installments}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="1"
                                            isInvalid={!!formErrors.recovery_installments}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.recovery_installments}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Number of months for recovery
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Show calculated monthly deduction */}
                            {formData.advance_amount && formData.recovery_installments && (
                                <Alert variant="info" className="mb-3">
                                    <Row>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Total Advance</small>
                                            <strong className="text-primary">৳{formatCurrency(formData.advance_amount)}</strong>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Installments</small>
                                            <strong>{formData.recovery_installments} months</strong>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Monthly Deduction</small>
                                            <strong className="text-danger">
                                                ৳{formatCurrency(parseFloat(formData.advance_amount) / parseInt(formData.recovery_installments))}
                                            </strong>
                                        </Col>
                                    </Row>
                                </Alert>
                            )}

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleInputChange}
                                            placeholder="Enter the reason for requesting salary advance..."
                                            isInvalid={!!formErrors.reason}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.reason}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Remarks (Optional)</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleInputChange}
                                            placeholder="Additional remarks or notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowRequestModal(false)} disabled={submitLoading}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleRequestSubmit}
                                disabled={submitLoading}
                            >
                                {submitLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        Submit Request
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Modal>

                    {/* Edit Salary Advance Modal */}
                    <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                                Edit Salary Advance Request
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {editModalError && (
                                <Alert variant="danger" className="mb-3">
                                    {editModalError}
                                </Alert>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                name="advance_amount"
                                                value={formData.advance_amount}
                                                onChange={handleInputChange}
                                                placeholder="0.00"
                                                step="0.01"
                                                min="0"
                                                isInvalid={!!formErrors.advance_amount}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {formErrors.advance_amount}
                                            </Form.Control.Feedback>
                                        </InputGroup>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="recovery_installments"
                                            value={formData.recovery_installments}
                                            onChange={handleInputChange}
                                            placeholder="0"
                                            min="1"
                                            isInvalid={!!formErrors.recovery_installments}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.recovery_installments}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Show calculated monthly deduction */}
                            {formData.advance_amount && formData.recovery_installments && (
                                <Alert variant="info" className="mb-3">
                                    <Row>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Total Advance</small>
                                            <strong className="text-primary">৳{formatCurrency(formData.advance_amount)}</strong>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Installments</small>
                                            <strong>{formData.recovery_installments} months</strong>
                                        </Col>
                                        <Col md={4}>
                                            <small className="text-muted d-block">Monthly Deduction</small>
                                            <strong className="text-danger">
                                                ৳{formatCurrency(parseFloat(formData.advance_amount) / parseInt(formData.recovery_installments))}
                                            </strong>
                                        </Col>
                                    </Row>
                                </Alert>
                            )}

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleInputChange}
                                            placeholder="Enter the reason for requesting salary advance..."
                                            isInvalid={!!formErrors.reason}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.reason}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Remarks (Optional)</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleInputChange}
                                            placeholder="Additional remarks or notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleEditSubmit}
                                disabled={submitLoading}
                            >
                                {submitLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        Update Request
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Modal>

                    {/* Delete Modal */}
                    <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                        <Modal.Header closeButton>
                            <Modal.Title>
                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                                Delete Salary Advance Request
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {deleteModalError && (
                                <Alert variant="danger" className="mb-3">
                                    {deleteModalError}
                                </Alert>
                            )}
                            {selectedAdvance && (
                                <div>
                                    <div className="text-center mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                        <h5 className="text-danger">Confirm Deletion</h5>
                                    </div>
                                    <div className="bg-light p-3 rounded mb-3">
                                        <h6>Salary Advance Request Details</h6>
                                        <div>Amount: <strong>৳{formatCurrency(selectedAdvance.advance_amount)}</strong></div>
                                        <div>Recovery Period: <strong>{selectedAdvance.recovery_period_name}</strong></div>
                                        <div>Installments: <strong>{selectedAdvance.recovery_installments} months</strong></div>
                                        <div>Status: {getStatusBadge(selectedAdvance.status)}</div>
                                    </div>
                                    <Alert variant="warning">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        <strong>Warning!</strong> This action cannot be undone. Your salary advance request will be deleted permanently.
                                    </Alert>
                                </div>
                            )}
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                                Keep Request
                            </Button>
                            <Button
                                variant="danger"
                                onClick={handleDeleteConfirm}
                                disabled={submitLoading}
                            >
                                {submitLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                        Delete Request
                                    </>
                                )}
                            </Button>
                        </Modal.Footer>
                    </Modal>
                </div>
            </PageAccessGuard>
        );
    }

    return (
        <PageAccessGuard featureName="employee-salary-advance-request" requiredAction="view">
            <>
                <PageTitle subName="Employee Self Service" title="My Salary Advance Requests" />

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

                {/* Stats Cards */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                <h4 className="mb-1 text-primary">{myAdvances.length}</h4>
                                <p className="text-muted mb-0 fs-12">Total Advances</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                <h4 className="mb-1 text-warning">
                                    {myAdvances.filter(adv => adv.status === 'PENDING').length}
                                </h4>
                                <p className="text-muted mb-0 fs-12">Pending Requests</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                <h4 className="mb-1 text-success">
                                    {myAdvances.filter(adv => adv.status === 'ACTIVE').length}
                                </h4>
                                <p className="text-muted mb-0 fs-12">Active Advances</p>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info bg-opacity-10">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:medal-star-broken" className="text-info fs-24 mb-2" />
                                <h4 className="mb-1 text-info">
                                    {myAdvances.filter(adv => adv.status === 'COMPLETED').length}
                                </h4>
                                <p className="text-muted mb-0 fs-12">Completed</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        My Salary Advance Requests
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={handleRequestClick}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Request Salary Advance
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee or reason..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                            >
                                                <option value="">All Status</option>
                                                <option value="PENDING">Pending</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="ACTIVE">Active</option>
                                                <option value="COMPLETED">Completed</option>
                                                <option value="REJECTED">Rejected</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !statusFilter}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </Button>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredAdvances.length} of {myAdvances.length} advances
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentItems.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Salary Advances Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredAdvances.length === 0 && myAdvances.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "You haven't requested any salary advances yet"
                                            }
                                        </p>
                                        {filteredAdvances.length === 0 && myAdvances.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleRequestClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Request Salary Advance
                                                    </Button>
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
                                                    <th>Advance Details</th>
                                                    <th>Amount & Progress</th>
                                                    <th>Recovery Info</th>
                                                    <th>Status</th>
                                                    <th>Approval Progress</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentItems.map((advance, idx) => (
                                                    <tr key={advance.id}>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div>
                                                                <span className="fw-medium text-dark">
                                                                    Advance #{advance.id}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    Date: {formatDate(advance.advance_date)}
                                                                </small>
                                                                <br />
                                                                <small className="text-info">
                                                                    {advance.reason?.substring(0, 30)}
                                                                    {advance.reason?.length > 30 ? '...' : ''}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(advance.advance_amount)}
                                                                </div>
                                                                {advance.status !== 'PENDING' && (
                                                                    <>
                                                                        <div className="d-flex align-items-center gap-2 mt-1">
                                                                            <div className="flex-grow-1">
                                                                                <ProgressBar
                                                                                    now={calculateProgress(advance)}
                                                                                    style={{ height: '6px' }}
                                                                                    variant={advance.status === 'COMPLETED' ? 'success' : 'primary'}
                                                                                />
                                                                            </div>
                                                                            <small className="text-muted">
                                                                                {calculateProgress(advance).toFixed(1)}%
                                                                            </small>
                                                                        </div>
                                                                        <small className="text-success">
                                                                            Recovered: ৳{formatCurrency(advance.total_recovered || 0)}
                                                                        </small>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(getMonthlyDeduction(advance))}
                                                                </div>
                                                                <small className="text-muted">
                                                                    Monthly / {advance.recovery_installments} installments
                                                                </small>
                                                                {advance.status !== 'PENDING' && (
                                                                    <>
                                                                        <br />
                                                                        <small className="text-warning">
                                                                            Remaining: ৳{formatCurrency(advance.remaining_balance || 0)}
                                                                        </small>
                                                                    </>
                                                                )}
                                                                <br />
                                                                <small className="text-muted">
                                                                    Period: {advance.recovery_period_name}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(advance.status)}
                                                        </td>
                                                        <td>
                                                            <div>
                                                                {advance.approvals && advance.approvals.length > 0 ? (
                                                                    <>
                                                                        <small className="text-muted d-block mb-1">
                                                                            {advance.approvals.filter(a => a.layer_status === 'Approved').length} / {advance.approvals.length} Approved
                                                                        </small>
                                                                        <ProgressBar
                                                                            now={(advance.approvals.filter(a => a.layer_status === 'Approved').length / advance.approvals.length) * 100}
                                                                            style={{ height: '6px' }}
                                                                            variant="info"
                                                                        />
                                                                    </>
                                                                ) : (
                                                                    <small className="text-muted">No approval layers</small>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap">
                                                                <Button
                                                                    variant="soft-primary"
                                                                    onClick={() => handleViewClick(advance)}
                                                                    title="View advance details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>

                                                                {advance.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-info"
                                                                        onClick={() => handleEditClick(advance)}
                                                                        title="Edit request"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                                    </Button>
                                                                )}

                                                                {advance.status === 'PENDING' && uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleDeleteClick(advance)}
                                                                        title="Delete request"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                    </Button>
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

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredAdvances.length)} of {filteredAdvances.length} advances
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

                {/* Request Salary Advance Modal */}
                <Modal show={showRequestModal} onHide={() => setShowRequestModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Request Salary Advance
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {requestModalError && (
                            <Alert variant="danger" className="mb-3">
                                {requestModalError}
                            </Alert>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text>৳</InputGroup.Text>
                                        <Form.Control
                                            type="number"
                                            name="advance_amount"
                                            value={formData.advance_amount}
                                            onChange={handleInputChange}
                                            placeholder="0.00"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.advance_amount}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.advance_amount}
                                        </Form.Control.Feedback>
                                    </InputGroup>
                                    <Form.Text className="text-muted">
                                        Enter the amount you need as salary advance
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="advance_date"
                                        value={formData.advance_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.advance_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.advance_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Recovery Start Period <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="recovery_start_period"
                                        value={formData.recovery_start_period}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.recovery_start_period}
                                    >
                                        <option value="">Select Recovery Period</option>
                                        {payPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name} ({formatDate(period.start_date)} - {formatDate(period.end_date)})
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.recovery_start_period}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Select when recovery should start
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="recovery_installments"
                                        value={formData.recovery_installments}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        min="1"
                                        isInvalid={!!formErrors.recovery_installments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.recovery_installments}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Number of months for recovery
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Show calculated monthly deduction */}
                        {formData.advance_amount && formData.recovery_installments && (
                            <Alert variant="info" className="mb-3">
                                <Row>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Total Advance</small>
                                        <strong className="text-primary">৳{formatCurrency(formData.advance_amount)}</strong>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Installments</small>
                                        <strong>{formData.recovery_installments} months</strong>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Monthly Deduction</small>
                                        <strong className="text-danger">
                                            ৳{formatCurrency(parseFloat(formData.advance_amount) / parseInt(formData.recovery_installments))}
                                        </strong>
                                    </Col>
                                </Row>
                            </Alert>
                        )}

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="reason"
                                        value={formData.reason}
                                        onChange={handleInputChange}
                                        placeholder="Enter the reason for requesting salary advance..."
                                        isInvalid={!!formErrors.reason}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.reason}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Additional remarks or notes..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRequestModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleRequestSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Submit Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Salary Advance Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Advance Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {editModalError && (
                            <Alert variant="danger" className="mb-3">
                                {editModalError}
                            </Alert>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text>৳</InputGroup.Text>
                                        <Form.Control
                                            type="number"
                                            name="advance_amount"
                                            value={formData.advance_amount}
                                            onChange={handleInputChange}
                                            placeholder="0.00"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.advance_amount}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.advance_amount}
                                        </Form.Control.Feedback>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="recovery_installments"
                                        value={formData.recovery_installments}
                                        onChange={handleInputChange}
                                        placeholder="0"
                                        min="1"
                                        isInvalid={!!formErrors.recovery_installments}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.recovery_installments}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Show calculated monthly deduction */}
                        {formData.advance_amount && formData.recovery_installments && (
                            <Alert variant="info" className="mb-3">
                                <Row>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Total Advance</small>
                                        <strong className="text-primary">৳{formatCurrency(formData.advance_amount)}</strong>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Installments</small>
                                        <strong>{formData.recovery_installments} months</strong>
                                    </Col>
                                    <Col md={4}>
                                        <small className="text-muted d-block">Monthly Deduction</small>
                                        <strong className="text-danger">
                                            ৳{formatCurrency(parseFloat(formData.advance_amount) / parseInt(formData.recovery_installments))}
                                        </strong>
                                    </Col>
                                </Row>
                            </Alert>
                        )}

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="reason"
                                        value={formData.reason}
                                        onChange={handleInputChange}
                                        placeholder="Enter the reason for requesting salary advance..."
                                        isInvalid={!!formErrors.reason}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.reason}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Additional remarks or notes..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Salary Advance Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="xl" scrollable centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Salary Advance Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAdvance && (
                            <>
                                {/* Employee Information */}
                                <Card className="mb-3">
                                    <CardHeader>
                                        <h6 className="mb-0">
                                            <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                            Employee Information
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>{selectedAdvance.employee}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee Name</small>
                                                    <strong>{selectedAdvance.employee_full_name}</strong>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Status</small>
                                                    {getStatusBadge(selectedAdvance.status)}
                                                </div>
                                            </Col>
                                        </Row>
                                        {selectedAdvance.employee_details && (
                                            <Row className="mt-2">
                                                <Col md={4}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Company</small>
                                                        <strong>{selectedAdvance.employee_details.company_name}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Designation</small>
                                                        <strong>{selectedAdvance.employee_details.designation}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={4}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Department</small>
                                                        <strong>{selectedAdvance.employee_details.department}</strong>
                                                    </div>
                                                </Col>
                                            </Row>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Advance Information */}
                                <Row>
                                    <Col md={6}>
                                        <Card className="border mb-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Advance Information</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Amount:</strong> ৳{formatCurrency(selectedAdvance.advance_amount)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Advance Date:</strong> {formatDate(selectedAdvance.advance_date)}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Recovery Period:</strong> {selectedAdvance.recovery_period_name}
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Recovery Installments:</strong> {selectedAdvance.recovery_installments} months
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Monthly Deduction:</strong>{' '}
                                                    <span className="text-danger">
                                                        ৳{formatCurrency(getMonthlyDeduction(selectedAdvance))}
                                                    </span>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="border mb-3">
                                            <CardHeader>
                                                <h6 className="mb-0">Recovery Progress</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <div className="mb-2">
                                                    <strong>Total Recovered:</strong>{' '}
                                                    <span className="text-success">
                                                        ৳{formatCurrency(selectedAdvance.total_recovered || 0)}
                                                    </span>
                                                </div>
                                                <div className="mb-2">
                                                    <strong>Remaining Balance:</strong>{' '}
                                                    <span className="text-warning">
                                                        ৳{formatCurrency(selectedAdvance.remaining_balance || 0)}
                                                    </span>
                                                </div>
                                                <div className="mt-3">
                                                    <small className="text-muted d-block mb-1">Progress</small>
                                                    <ProgressBar
                                                        now={calculateProgress(selectedAdvance)}
                                                        style={{ height: '12px' }}
                                                        variant={selectedAdvance.status === 'COMPLETED' ? 'success' : 'primary'}
                                                    />
                                                    <small className="text-muted">
                                                        {calculateProgress(selectedAdvance).toFixed(1)}% recovered
                                                    </small>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Reason and Remarks */}
                                {selectedAdvance.reason && (
                                    <Card className="border mb-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Reason</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                {selectedAdvance.reason}
                                            </p>
                                        </CardBody>
                                    </Card>
                                )}

                                {selectedAdvance.remarks && (
                                    <Card className="border mb-3">
                                        <CardHeader>
                                            <h6 className="mb-0">Remarks</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                {selectedAdvance.remarks}
                                            </p>
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Approval Hierarchy */}
                                {selectedAdvance.approvals && selectedAdvance.approvals.length > 0 && (
                                    <Card className="border mb-3">
                                        <CardHeader>
                                            <h6 className="mb-0">
                                                <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                                                Approval Hierarchy
                                            </h6>
                                        </CardHeader>
                                        <CardBody>
                                            {/* Progress Indicator */}
                                            <div className="mb-4">
                                                <div className="d-flex justify-content-between mb-2">
                                                    {selectedAdvance.approvals
                                                        .sort((a, b) => a.layer_order - b.layer_order)
                                                        .map((layer, index) => (
                                                            <div key={index} className="text-center" style={{ flex: 1 }}>
                                                                <small className="text-muted">{layer.layer_name}</small>
                                                            </div>
                                                        ))}
                                                </div>
                                                <ProgressBar className="mb-2" style={{ height: '8px' }}>
                                                    {selectedAdvance.approvals
                                                        .filter(l => l.layer_status === 'Approved')
                                                        .map((_, index) => (
                                                            <ProgressBar
                                                                key={index}
                                                                variant="success"
                                                                now={100 / selectedAdvance.approvals.length}
                                                            />
                                                        ))}
                                                </ProgressBar>
                                            </div>

                                            {/* Layer Details */}
                                            {selectedAdvance.approvals
                                                .sort((a, b) => a.layer_order - b.layer_order)
                                                .map((layer, index) => (
                                                    <Card key={index} className="mb-2 border">
                                                        <CardBody className="p-3">
                                                            <div className="d-flex justify-content-between align-items-start">
                                                                <div className="flex-grow-1">
                                                                    <div className="d-flex align-items-center mb-2">
                                                                        <h6 className="mb-0 me-3">{layer.layer_name}</h6>
                                                                        <Badge bg={layer.layer_status === 'Approved' ? 'success' : layer.layer_status === 'Rejected' ? 'danger' : 'warning'}>
                                                                            {layer.layer_status}
                                                                        </Badge>
                                                                    </div>

                                                                    <div className="mb-2">
                                                                        <small className="text-muted d-block">Approver(s):</small>
                                                                        <div>
                                                                            {layer.all_signatories.map((sig, idx) => (
                                                                                <div key={idx} className="ms-2">
                                                                                    <small>
                                                                                        • {sig.employee_name} ({sig.employee_id}) - {sig.designation}
                                                                                    </small>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>

                                                                    {layer.action_by && (
                                                                        <div className="mb-2">
                                                                            <small className="text-muted d-block">Action By:</small>
                                                                            <strong>{layer.action_by.employee_name} ({layer.action_by.employee_id})</strong>
                                                                        </div>
                                                                    )}

                                                                    {/* Comments */}
                                                                    {layer.comments && Object.keys(layer.comments).length > 0 && (
                                                                        <div className="mt-2">
                                                                            <small className="text-muted d-block mb-1">Comments:</small>
                                                                            <div className="bg-light p-2 rounded">
                                                                                {Object.entries(layer.comments).map(([timestamp, comment], idx) => (
                                                                                    <div key={idx} className="mb-1">
                                                                                        <small className="text-muted">{timestamp}:</small>
                                                                                        <div><small>{comment}</small></div>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </CardBody>
                                                    </Card>
                                                ))}
                                        </CardBody>
                                    </Card>
                                )}

                                {/* Timestamps */}
                                <Card className="border">
                                    <CardHeader>
                                        <h6 className="mb-0">Timeline</h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Created At</small>
                                                    <strong>{formatDate(selectedAdvance.created_at)}</strong>
                                                </div>
                                            </Col>
                                            {selectedAdvance.updated_at && (
                                                <Col md={6}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block">Last Updated</small>
                                                        <strong>{formatDate(selectedAdvance.updated_at)}</strong>
                                                    </div>
                                                </Col>
                                            )}
                                        </Row>
                                    </CardBody>
                                </Card>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Salary Advance Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Salary Advance Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {deleteModalError && (
                            <Alert variant="danger" className="mb-3">
                                {deleteModalError}
                            </Alert>
                        )}
                        {selectedAdvance && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                    <h5 className="text-danger">Confirm Deletion</h5>
                                </div>
                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Salary Advance Request Details</h6>
                                    <div>Amount: <strong>৳{formatCurrency(selectedAdvance.advance_amount)}</strong></div>
                                    <div>Recovery Period: <strong>{selectedAdvance.recovery_period_name}</strong></div>
                                    <div>Installments: <strong>{selectedAdvance.recovery_installments} months</strong></div>
                                    <div>Status: {getStatusBadge(selectedAdvance.status)}</div>
                                </div>
                                <Alert variant="warning">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Warning!</strong> This action cannot be undone. Your salary advance request will be deleted permanently.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Keep Request
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }
                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .fs-12 { font-size: 0.75rem; }
                    .fs-24 { font-size: 1.5rem; }
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default MyAdvanceRequestPage;