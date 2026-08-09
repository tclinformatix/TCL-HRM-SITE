'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, ProgressBar, Nav } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

const EmployeeLeavePage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for employee-leave permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-leave', ['view', 'create', 'update', 'delete']);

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
    const [activeTab, setActiveTab] = useState('requests');
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [leaveBalances, setLeaveBalances] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [filteredRequests, setFilteredRequests] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [selectedLeavePolicy, setSelectedLeavePolicy] = useState(null);
    const [existingDocuments, setExistingDocuments] = useState([]);
    const [documentsToRemove, setDocumentsToRemove] = useState([]);
    const [modalError, setModalError] = useState({ show: false, message: '' });
    const [cancelModalError, setCancelModalError] = useState({ show: false, message: '' });
    const [modalDataLoading, setModalDataLoading] = useState(false);

    const [showLeaveHistory, setShowLeaveHistory] = useState(true);
    const [showAllLayerStatus, setShowAllLayerStatus] = useState(true);

    // Single Request View States
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleRequestId, setSingleRequestId] = useState(null);
    const [singleRequestData, setSingleRequestData] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [isEarnedLeaveEligible, setIsEarnedLeaveEligible] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelRequestId, setCancelRequestId] = useState(null);
    const [cancelRequestDetails, setCancelRequestDetails] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Add this state near other state declarations
    const [holidays, setHolidays] = useState([]);
    const [loadingHolidays, setLoadingHolidays] = useState(false);
    const [downloadingPDF, setDownloadingPDF] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [searchTerm, setSearchTerm] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});


    // Form States
    const [formData, setFormData] = useState({
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const toggleLeaveHistorySection = (section) => {
        setShowLeaveHistory(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const toggleAllLayerStatus = () => {
        setShowAllLayerStatus(prev => !prev);
    };

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Cancelled', label: 'Cancelled' }
    ];

    // Year options (current year ± 2 years)
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 2; i <= currentYear + 1; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    const validateDates = () => {
        const errors = {};
        const today = new Date().setHours(0, 0, 0, 0);

        if (selectedLeavePolicy && !selectedLeavePolicy.allow_previous_date) {
            // Check start date
            if (formData.leave_start_date) {
                const startDate = new Date(formData.leave_start_date).setHours(0, 0, 0, 0);
                if (startDate < today) {
                    errors.leave_start_date = 'Previous dates are not allowed for this leave type';
                }
            }

            // Check end date
            if (formData.leave_end_date) {
                const endDate = new Date(formData.leave_end_date).setHours(0, 0, 0, 0);
                if (endDate < today) {
                    errors.leave_end_date = 'Previous dates are not allowed for this leave type';
                }
            }
        }

        // Check if start date is before end date
        if (formData.leave_start_date && formData.leave_end_date) {
            const startDate = new Date(formData.leave_start_date);
            const endDate = new Date(formData.leave_end_date);
            if (startDate > endDate) {
                errors.leave_end_date = 'End date must be after start date';
            }
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // API Functions
    const handleLeavePolicyChange = async (policyId) => {
        setFormData({ ...formData, leave_policy: policyId });

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/fetch-policy/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const policy = await response.json();
                setSelectedLeavePolicy(policy);
            }
        } catch (error) {
            console.error('Error fetching policy:', error);
        }
    };

    const fetchSingleRequest = useCallback(async (requestId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/${requestId}/request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSingleRequestData(data);
                setNotFound(false);
            } else if (response.status === 404) {
                setNotFound(true);
                setSingleRequestData(null);
            } else {
                throw new Error('Failed to fetch request');
            }
        } catch (error) {
            console.error('Error fetching single request:', error);
            setNotFound(true);
            setSingleRequestData(null);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEarnedLeaveEligibility = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/fetch-earned-leave-eligiblity/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setIsEarnedLeaveEligible(data?.is_eligible === true);
            } else {
                setIsEarnedLeaveEligible(false);
            }
        } catch (error) {
            console.error('Error fetching earned leave eligibility:', error);
            setIsEarnedLeaveEligible(false);
        }
    }, [API_BASE_URL, API_TOKEN]);


    const fetchMyLeaveRequests = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (selectedStatus) params.append('status', selectedStatus);
            if (selectedYear) params.append('year', selectedYear);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/my-requests/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeaveRequests(data);
            }
        } catch (error) {
            // console.error('Error fetching leave requests:', error);
            showAlert('Failed to load leave requests', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, selectedStatus, selectedYear, showAlert]);

    const fetchMyLeaveBalance = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (selectedYear) params.append('year', selectedYear);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/my-balance/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeaveBalances(data);
            }
        } catch (error) {
            // console.error('Error fetching leave balance:', error);
            showAlert('Failed to load leave balance', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, selectedYear, showAlert]);

    // Add this function after existing API functions
    const fetchCompanyHolidays = useCallback(async (companyId) => {
        if (!companyId) return [];

        try {
            setLoadingHolidays(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/company/${companyId}/holidays/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setHolidays(data.holidays || []);
                return data.holidays || [];
            }
        } catch (error) {
            console.error('Error fetching holidays:', error);
        } finally {
            setLoadingHolidays(false);
        }
        return [];
    }, [API_BASE_URL, API_TOKEN]);


    // Add this function to check if a date is a holiday
    const isHoliday = useCallback((date, holidaysList = holidays) => {
        const checkDate = new Date(date);
        const dayName = checkDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

        for (const holiday of holidaysList) {
            // Non-recurring holidays
            if (!holiday.is_recurring_weekly && !holiday.is_recurring_monthly && !holiday.is_recurring_yearly) {
                const holidayDate = new Date(holiday.date);
                if (holiday.end_date) {
                    const endDate = new Date(holiday.end_date);
                    if (checkDate >= holidayDate && checkDate <= endDate) {
                        return true;
                    }
                } else if (checkDate.toDateString() === holidayDate.toDateString()) {
                    return true;
                }
            }

            // Weekly recurring holidays
            if (holiday.is_recurring_weekly && holiday.non_working_days) {
                const nonWorkingDays = holiday.non_working_days.split(',').map(day => day.trim().toLowerCase());
                if (nonWorkingDays.includes(dayName)) {
                    return true;
                }
            }

            // Monthly recurring holidays
            if (holiday.is_recurring_monthly && holiday.date) {
                const holidayDate = new Date(holiday.date);
                if (checkDate.getDate() === holidayDate.getDate()) {
                    return true;
                }
            }

            // Yearly recurring holidays
            if (holiday.is_recurring_yearly && holiday.date) {
                const holidayDate = new Date(holiday.date);
                if (checkDate.getDate() === holidayDate.getDate() &&
                    checkDate.getMonth() === holidayDate.getMonth()) {
                    return true;
                }
            }
        }

        return false;
    }, [holidays]);

    const fetchAvailableLeaveTypes = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/available-types/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();

                // ✅ MODIFICATION START
                // Filter policies based on earned leave eligibility
                const filteredPolicies = data.filter(policy => {
                    // Only show policies with include_earned_leave: true if the employee is eligible
                    if (policy.include_earned_leave) {
                        return isEarnedLeaveEligible;
                    }
                    // Always show other policies (include_earned_leave: false or not present)
                    return true;
                });

                setLeavePolicies(filteredPolicies);
                // ✅ MODIFICATION END

                // Fetch holidays for the first company found in policies
                if (data.length > 0 && data[0].company) {
                    fetchCompanyHolidays(data[0].company);
                }
            }
        } catch (error) {
            // console.error('Error fetching leave types:', error);
            showAlert('Failed to load available leave types', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, fetchCompanyHolidays, isEarnedLeaveEligible]);


    // Leave History Section Component
    const LeaveHistorySection = ({ leaveHistory, showLeaveHistory, toggleSection }) => {
        if (!leaveHistory) return null;

        return (
            <div className="mt-4 border-top pt-3">

                {/* Latest Approved Leave */}
                {leaveHistory.latest_approved_leave && leaveHistory.latest_approved_leave.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('latestApprovedLeave')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                    Latest Approved Leave
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.latestApprovedLeave ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.latestApprovedLeave && (
                            <CardBody>
                                <Row>
                                    <Col md={6}>
                                        <p className="mb-2"><strong>Leave Type:</strong> {leaveHistory.latest_approved_leave.leave_type}</p>
                                        <p className="mb-2"><strong>Start Date:</strong> {formatDate(leaveHistory.latest_approved_leave.leave_start_date)}</p>
                                        <p className="mb-2"><strong>End Date:</strong> {formatDate(leaveHistory.latest_approved_leave.leave_end_date)}</p>
                                    </Col>
                                    <Col md={6}>
                                        <p className="mb-2"><strong>Leave Days:</strong> {leaveHistory.latest_approved_leave.leave_days}</p>
                                        <p className="mb-2"><strong>Status:</strong> <Badge bg="success">{leaveHistory.latest_approved_leave.status}</Badge></p>
                                        <p className="mb-2"><strong>Working Days:</strong> {leaveHistory.latest_approved_leave.excluded_days_info.working_days_applied}</p>
                                    </Col>
                                </Row>
                            </CardBody>
                        )}
                    </Card>
                )}

                {/* Employee Leave Balance */}
                {leaveHistory.employee_leave_balance && leaveHistory.employee_leave_balance.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('employeeLeaveBalance')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:wallet-bold" className="text-primary me-2" />
                                    Leave Balance
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.employeeLeaveBalance ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.employeeLeaveBalance && (
                            <CardBody>
                                <Table striped bordered hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Leave Type</th>
                                            <th>Available</th>
                                            <th>Used</th>
                                            <th>Total</th>
                                            <th>Carry Forward</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {leaveHistory.employee_leave_balance.map((balance, idx) => (
                                            <tr key={idx}>
                                                <td>{balance.leave_type}</td>
                                                <td><Badge bg="success">{balance.available_balance}</Badge></td>
                                                <td><Badge bg="warning">{balance.total_used_days}</Badge></td>
                                                <td>{balance.leave_balance}</td>
                                                <td>{balance.carry_forward_balance}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </CardBody>
                        )}
                    </Card>
                )}

                {/* All Employee Leaves */}
                {leaveHistory.all_employee_leaves && leaveHistory.all_employee_leaves.length > 0 && (
                    <Card className="mb-3 border">
                        <CardHeader
                            className="bg-light cursor-pointer"
                            onClick={() => toggleSection('allEmployeeLeaves')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span>
                                    <IconifyIcon icon="solar:calendar-bold" className="text-warning me-2" />
                                    All Leave History ({leaveHistory.all_employee_leaves.length})
                                </span>
                                <IconifyIcon
                                    icon={showLeaveHistory.allEmployeeLeaves ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                                />
                            </div>
                        </CardHeader>
                        {showLeaveHistory.allEmployeeLeaves && (
                            <CardBody>
                                <div className="table-responsive">
                                    <Table striped bordered hover size="sm">
                                        <thead>
                                            <tr>
                                                <th>Start Date</th>
                                                <th>End Date</th>
                                                <th>Days</th>
                                                <th>Leave Type</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {leaveHistory.all_employee_leaves.map((leave, idx) => (
                                                <tr key={idx}>
                                                    <td>{formatDate(leave.leave_start_date)}</td>
                                                    <td>{formatDate(leave.leave_end_date)}</td>
                                                    <td>{leave.leave_days}</td>
                                                    <td>{leave.leave_type}</td>
                                                    <td>
                                                        <Badge bg={
                                                            leave.status === 'Approved' ? 'success' :
                                                                leave.status === 'Rejected' ? 'danger' :
                                                                    leave.status === 'Cancelled' ? 'warning' : 'secondary'
                                                        }>
                                                            {leave.status}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </CardBody>
                        )}
                    </Card>
                )}
            </div>
        );
    };

    // All Layers Status Section Component
    const AllLayerStatusSection = ({ approvalData, showStatus, toggleStatus }) => {
        if (!approvalData || !approvalData.approvals || approvalData.approvals.length === 0) {
            return null;
        }

        return (
            <Card className="mb-3 border">
                <CardHeader
                    className="bg-light cursor-pointer"
                    onClick={toggleStatus}
                    style={{ cursor: 'pointer' }}
                >
                    <div className="d-flex justify-content-between align-items-center">
                        <span>
                            <IconifyIcon icon="solar:layers-minimalistic-bold" className="text-primary me-2" />
                            All Layer Status ({approvalData.approvals.length} layers)
                        </span>
                        <IconifyIcon
                            icon={showStatus ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"}
                        />
                    </div>
                </CardHeader>
                {showStatus && (
                    <CardBody>
                        {approvalData.approvals.map((layer, layerIdx) => (
                            <Card key={layerIdx} className="mb-3 border">
                                <CardHeader className="bg-light">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div>
                                            <strong>{layer.layer_name}</strong>
                                            <Badge bg="secondary" className="ms-2">
                                                {layer.layer_type}
                                            </Badge>
                                        </div>
                                        <Badge bg={getStatusBadge(layer.layer_status)}>
                                            {layer.layer_status}
                                        </Badge>
                                    </div>
                                    <small className="text-muted">
                                        {layer.department} • {layer.location}
                                    </small>
                                </CardHeader>
                                <CardBody>
                                    {layer.total_signatories > 0 ? (
                                        <div className="table-responsive">
                                            <Table size="sm" className="mb-0">
                                                <thead>
                                                    <tr>
                                                        <th>Signatory</th>
                                                        <th>Designation</th>
                                                        <th>Status</th>
                                                        <th>Action Date</th>
                                                        <th>Comments</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {layer.all_signatories.map((signatory, sigIdx) => (
                                                        <tr key={sigIdx}>
                                                            <td>
                                                                <div>
                                                                    <div>{signatory.employee_name}</div>
                                                                    <small className="text-muted">
                                                                        {signatory.employee_id}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>{signatory.designation}</td>
                                                            <td>
                                                                <Badge bg={getStatusBadge(signatory.status)}>
                                                                    {signatory.status}
                                                                </Badge>
                                                                {signatory.is_auto_approved && (
                                                                    <Badge bg="info" className="ms-1">Auto</Badge>
                                                                )}
                                                                {signatory.is_auto_rejected && (
                                                                    <Badge bg="warning" className="ms-1">Auto</Badge>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <small>
                                                                    {signatory.action_date
                                                                        ? formatDate(signatory.action_date)
                                                                        : '-'
                                                                    }
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <small>{signatory.comments || '-'}</small>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    ) : (
                                        <div className="text-center text-muted py-2">
                                            <small>No signatories assigned to this layer</small>
                                        </div>
                                    )}

                                    {(layer.who_approved || layer.who_rejected) && (
                                        <div className="mt-2 pt-2 border-top">
                                            <small className="text-muted">
                                                {layer.who_approved && (
                                                    <span className="text-success">
                                                        ✓ Approved by: {typeof layer.who_approved === 'object'
                                                            ? layer.who_approved.employee_name
                                                            : layer.who_approved}
                                                    </span>
                                                )}
                                                {layer.who_rejected && (
                                                    <span className="text-danger">
                                                        ✗ Rejected by: {typeof layer.who_rejected === 'object'
                                                            ? layer.who_rejected.employee_name
                                                            : layer.who_rejected}
                                                    </span>
                                                )}
                                            </small>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        ))}
                    </CardBody>
                )}
            </Card>
        );
    };

    const createLeaveRequest = async () => {
        // Clear any previous modal errors
        clearModalError();

        // Validate dates first
        if (!validateDates()) {
            showModalError('Please correct the date errors before submitting');
            return;
        }

        // Additional check: Verify no validation errors exist
        if (Object.keys(validationErrors).length > 0) {
            showModalError('Please fix all validation errors before submitting');
            return;
        }

        try {
            setSubmitting(true);

            const formDataToSend = new FormData();

            Object.keys(formData).forEach(key => {
                if (formData[key] !== '' && formData[key] !== null) {
                    formDataToSend.append(key, formData[key]);
                }
            });

            if (documents.length > 0) {
                documents.forEach((file, index) => {
                    formDataToSend.append(`documents`, file);
                });
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/create-request/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Leave request created successfully', 'success');
                fetchMyLeaveRequests();
                handleCloseModal();
                setDocuments([]);
                setValidationErrors({});
            } else {
                const error = await response.json();
                showModalError(`Failed to create request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error creating leave request:', error);
            showModalError('Failed to create leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateLeaveRequest = async () => {
        if (!uiPermissions.canUpdate) {
            showModalError('You do not have permission to update leave requests');
            return;
        }

        // Clear any previous modal errors
        clearModalError();

        // Validate dates first
        if (!validateDates()) {
            showModalError('Please correct the date errors before submitting');
            return;
        }

        // Additional check: Verify no validation errors exist
        if (Object.keys(validationErrors).length > 0) {
            showModalError('Please fix all validation errors before submitting');
            return;
        }

        try {
            setSubmitting(true);

            // Create FormData for multipart/form-data
            const formDataToSend = new FormData();

            // Append regular form fields
            Object.keys(formData).forEach(key => {
                if (formData[key] !== '' && formData[key] !== null) {
                    formDataToSend.append(key, formData[key]);
                }
            });

            // Append documents to remove
            if (documentsToRemove.length > 0) {
                documentsToRemove.forEach((docId) => {
                    formDataToSend.append('removed_docs', docId);
                });
            }

            // Append new documents if any
            if (documents.length > 0) {
                documents.forEach((file) => {
                    formDataToSend.append('documents', file);
                });
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/${selectedRequest.id}/update-request/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Leave request updated successfully', 'success');
                fetchMyLeaveRequests();
                handleCloseModal();
                // Reset documents
                setDocuments([]);
            } else {
                const error = await response.json();
                showModalError(`Failed to update request: ${error.detail || error.error || 'Unknown error'}`);
            }
        } catch (error) {
            showModalError('Failed to update leave request');
        } finally {
            setSubmitting(false);
        }
    };

    const cancelLeaveRequest = async (request) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to cancel leave requests', 'warning');
            return;
        }

        // Show confirmation modal instead of browser confirm
        setCancelRequestId(request.id);
        setCancelRequestDetails(request);
        setShowCancelModal(true);
    };

    const handleRemoveExistingDocument = (docId) => {
        setDocumentsToRemove([...documentsToRemove, docId]);
        setExistingDocuments(existingDocuments.filter(doc => doc.id !== docId));
    };

    const handleRemoveNewDocument = (index) => {
        const newDocuments = [...documents];
        newDocuments.splice(index, 1);
        setDocuments(newDocuments);
    };

    const handleConfirmCancel = async () => {
        if (!cancelRequestId) return;

        try {
            setSubmitting(true);
            clearCancelModalError(); // Clear any previous errors
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/${cancelRequestId}/cancel-request/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Leave request cancelled successfully', 'success');
                fetchMyLeaveRequests();
                fetchMyLeaveBalance(); // Refresh balance
                setShowCancelModal(false);
                setCancelRequestId(null);
                setCancelRequestDetails(null);
            } else {
                const error = await response.json();
                showCancelModalError(`Failed to cancel request: ${error.detail || error.error || 'Unknown error'}`);
            }
        } catch (error) {
            showCancelModalError('Failed to cancel leave request');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCloseCancelModal = () => {
        setShowCancelModal(false);
        setCancelRequestId(null);
        setCancelRequestDetails(null);
        clearCancelModalError(); // Clear cancel modal errors when closing
    };

    // Individual PDF download
    const handleDownloadIndividualPDF = async (request) => {
        try {
            setDownloadingPDF(true);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-request-pdf/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    leave_request_id: request.id
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Leave_Request_${request.id}_${request.employee_name}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('PDF downloaded successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to download PDF: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error downloading PDF:', error);
            showAlert('Failed to download PDF', 'danger');
        } finally {
            setDownloadingPDF(false);
        }
    };

    // Modal Handlers
    const handleShowModal = async (mode, request = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave requests', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave requests', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedRequest(request);

        if (mode === 'create') {
            setFormData({
                leave_policy: '',
                leave_start_date: '',
                leave_end_date: '',
                leave_reason: ''
            });
            setExistingDocuments([]);
            setDocumentsToRemove([]);
            setShowModal(true);
        } else if (request) {
            // Show modal with loading state
            setShowModal(true);
            setModalDataLoading(true);

            // Wrap in async IIFE
            (async () => {
                try {
                    // Fetch full request details
                    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/${request.id}/request/`, {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    if (response.ok) {
                        const fullData = await response.json();
                        setSelectedRequest(fullData);

                        // Set existing documents
                        setExistingDocuments(fullData.documents || []);
                        setDocumentsToRemove([]);

                        // Fetch policy details first
                        if (fullData.leave_policy) {
                            await handleLeavePolicyChange(fullData.leave_policy);
                        }

                        // NOW set the form data
                        setFormData({
                            leave_policy: fullData.leave_policy,
                            leave_start_date: fullData.leave_start_date,
                            leave_end_date: fullData.leave_end_date,
                            leave_reason: fullData.leave_reason || ''
                        });
                    } else {
                        showAlert('Failed to load request details', 'danger');
                        setShowModal(false);
                    }
                } catch (error) {
                    console.error('Error fetching request details:', error);
                    showAlert('Failed to load request details', 'danger');
                    setShowModal(false);
                } finally {
                    setModalDataLoading(false);
                }
            })();
        }
    };

    const handleShowDetails = async (request) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/employee/${request.id}/request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSelectedRequest(data);
                setShowDetailsModal(true);
            }
        } catch (error) {
            // console.error('Error fetching request details:', error);
            showAlert('Failed to load request details', 'danger');
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedRequest(null);
        setFormData({
            leave_policy: '',
            leave_start_date: '',
            leave_end_date: '',
            leave_reason: ''
        });
        clearModalError();
        setValidationErrors({});
        setSelectedLeavePolicy(null);
        setDocuments([]);
        setExistingDocuments([]);
        setDocumentsToRemove([]);
        setModalDataLoading(false);
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createLeaveRequest();
        } else if (modalMode === 'edit') {
            updateLeaveRequest();
        }
    };

    const handleSeeAll = () => {
        router.push('/leave-management/employee-leave');
        setSingleViewMode(false);
        setSingleRequestId(null);
        setSingleRequestData(null);
        setNotFound(false);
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

    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    const getUsagePercentage = (used, total) => {
        if (total <= 0) return 0;
        return Math.min((used / total) * 100, 100);
    };

    const getUsageColor = (percentage) => {
        if (percentage <= 50) return 'success';
        if (percentage <= 80) return 'warning';
        return 'danger';
    };

    const calculateLeaveDays = useCallback(() => {
        if (formData.leave_start_date && formData.leave_end_date && formData.leave_policy) {
            const startDate = new Date(formData.leave_start_date);
            const endDate = new Date(formData.leave_end_date);

            if (startDate > endDate) return 0;

            // Find the selected policy
            const selectedPolicy = leavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());

            // If policy includes holidays, count all days
            if (selectedPolicy && selectedPolicy.include_holidays) {
                let totalDays = 0;
                const currentDate = new Date(startDate);

                while (currentDate <= endDate) {
                    totalDays++;
                    currentDate.setDate(currentDate.getDate() + 1);
                }

                return totalDays;
            }

            // If policy doesn't include holidays, exclude them from count
            let workingDays = 0;
            const currentDate = new Date(startDate);

            while (currentDate <= endDate) {
                if (!isHoliday(currentDate)) {
                    workingDays++;
                }
                currentDate.setDate(currentDate.getDate() + 1);
            }

            return workingDays;
        }
        return 0;
    }, [formData.leave_start_date, formData.leave_end_date, formData.leave_policy, isHoliday, leavePolicies]);

    // Helper function to show modal errors
    const showModalError = useCallback((message) => {
        setModalError({ show: true, message });
    }, []);

    const clearModalError = useCallback(() => {
        setModalError({ show: false, message: '' });
    }, []);

    // Helper function to show cancel modal errors  
    const showCancelModalError = useCallback((message) => {
        setCancelModalError({ show: true, message });
    }, []);

    const clearCancelModalError = useCallback(() => {
        setCancelModalError({ show: false, message: '' });
    }, []);

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            const loadData = async () => {
                setLoading(true);
                // Fetch eligibility first
                await fetchEarnedLeaveEligibility();

                // Then fetch the rest of the data
                await Promise.all([
                    fetchMyLeaveRequests(),
                    fetchMyLeaveBalance(),
                    // fetchAvailableLeaveTypes is now called because eligibility status changed
                    // or will be called due to the dependency array. 
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchMyLeaveRequests, fetchMyLeaveBalance, fetchAvailableLeaveTypes, singleViewMode, fetchEarnedLeaveEligibility]); // Added fetchEarnedLeaveEligibility

    // ✅ NEW useEffect to refresh policies when eligibility is known (if needed, but already handled in the fetchAvailableLeaveTypes dep array)
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView && !singleViewMode) {
            fetchAvailableLeaveTypes();
        }
    }, [isEarnedLeaveEligible, permissionsLoading, uiPermissions.canView, singleViewMode, fetchAvailableLeaveTypes]);

    // Check for single ID parameter
    useEffect(() => {
        const id = searchParams.get('id');

        if (id && !permissionsLoading && uiPermissions.canView) {
            if (!singleViewMode || singleRequestId !== id) {
                setSingleViewMode(true);
                setSingleRequestId(id);
                fetchSingleRequest(id);
            }
        } else if (!id && singleViewMode) {
            setSingleViewMode(false);
            setSingleRequestId(null);
            setSingleRequestData(null);
            setNotFound(false);
        }
    }, [searchParams, permissionsLoading, uiPermissions.canView, singleViewMode, singleRequestId, fetchSingleRequest]);

    // Refresh data when filters change
    useEffect(() => {
        if (uiPermissions.canView) {
            fetchMyLeaveRequests();
            fetchMyLeaveBalance();
        }
    }, [selectedStatus, selectedYear, uiPermissions.canView, fetchMyLeaveRequests, fetchMyLeaveBalance]);

    // Filter requests
    useEffect(() => {
        // If in single view mode with data, use only that request
        if (singleViewMode && singleRequestData) {
            setFilteredRequests([singleRequestData]);
            return;
        }

        // If in single view mode but loading or no data, show empty
        if (singleViewMode) {
            setFilteredRequests([]);
            return;
        }

        // Normal list view filtering
        let filtered = leaveRequests;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(request =>
                request.leave_type?.toLowerCase().includes(searchLower) ||
                request.leave_reason?.toLowerCase().includes(searchLower) ||
                request.status?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredRequests(filtered);
    }, [leaveRequests, searchTerm, singleViewMode, singleRequestData]);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="My Leave" />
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
                <PageTitle title="My Leave" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading your leave information...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="employee-leave" requiredAction="view">
            <>
                <PageTitle title="My Leave" />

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

                {/* Quick Stats */}
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="border-0 bg-primary text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{leaveRequests.length}</h4>
                                <small>Total Requests</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-warning text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:clock-circle-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{leaveRequests.filter(r => r.status === 'Pending').length}</h4>
                                <small>Pending</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-success text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{leaveRequests.filter(r => r.status === 'Approved').length}</h4>
                                <small>Approved</small>
                            </CardBody>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="border-0 bg-info text-white">
                            <CardBody className="text-center">
                                <IconifyIcon icon="solar:shield-check-broken" className="fs-24 mb-2" />
                                <h4 className="mb-1">{leaveBalances.length}</h4>
                                <small>Leave Types</small>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        {singleViewMode ? `Leave Request Details - #${singleRequestId}` : 'My Leave Management'}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {singleViewMode && (
                                            <AppButton variant="primary" onClick={handleSeeAll}>
                                                <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                                See All Requests
                                            </AppButton>
                                        )}
                                        {!singleViewMode && uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={() => handleShowModal('create')}
                                                disabled={submitting}
                                            >
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Request Leave
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Only show tabs if NOT in single view mode */}
                                {!singleViewMode && (
                                    <Nav variant="tabs">
                                        <Nav.Item>
                                            <Nav.Link
                                                active={activeTab === 'requests'}
                                                onClick={() => setActiveTab('requests')}
                                                className="cursor-pointer"
                                            >
                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                My Requests
                                            </Nav.Link>
                                        </Nav.Item>
                                        <Nav.Item>
                                            <Nav.Link
                                                active={activeTab === 'balance'}
                                                onClick={() => setActiveTab('balance')}
                                                className="cursor-pointer"
                                            >
                                                <IconifyIcon icon="solar:pie-chart-broken" className="me-1" />
                                                Leave Balance
                                            </Nav.Link>
                                        </Nav.Item>
                                    </Nav>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {/* Show 404 error if in single view mode and not found */}
                                {singleViewMode && notFound ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-danger mb-3" />
                                        <h5 className="text-danger">404 - Leave Request Not Found</h5>
                                        <p className="text-muted mb-3">
                                            The leave request with ID #{singleRequestId} does not exist or you don&apos;t have permission to view it.
                                        </p>
                                        <AppButton variant="primary" onClick={handleSeeAll}>
                                            <IconifyIcon icon="solar:list-check-broken" className="me-2" />
                                            View All Requests
                                        </AppButton>
                                    </div>
                                ) : singleViewMode || activeTab === 'requests' ? (
                                    <>
                                        {/* Only show filters if NOT in single view mode */}
                                        {!singleViewMode && (
                                            <div className="p-3 border-bottom">
                                                <Row className="g-3">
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
                                                    <Col md={3}>
                                                        <Form.Group>
                                                            <Form.Label className="small">Year</Form.Label>
                                                            <Form.Select
                                                                value={selectedYear}
                                                                onChange={(e) => setSelectedYear(e.target.value)}
                                                            >
                                                                {yearOptions.map(year => (
                                                                    <option key={year.value} value={year.value}>
                                                                        {year.label}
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
                                                                    placeholder="Search by leave type or reason..."
                                                                    value={searchTerm}
                                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                                />
                                                            </InputGroup>
                                                        </Form.Group>
                                                    </Col>
                                                </Row>
                                            </div>
                                        )}

                                        {/* Requests Table */}
                                        {filteredRequests.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Leave Requests Found</h5>
                                                <p className="text-muted">
                                                    {singleViewMode
                                                        ? 'Loading request details...'
                                                        : leaveRequests.length === 0
                                                            ? 'You haven\'t submitted any leave requests yet.'
                                                            : 'No requests match your current search criteria.'
                                                    }
                                                </p>
                                                {!singleViewMode && uiPermissions.canCreate && leaveRequests.length === 0 && (
                                                    <AppButton
                                                        variant="primary"
                                                        onClick={() => handleShowModal('create')}
                                                    >
                                                        <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                        Submit Your First Request
                                                    </AppButton>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <Table className="align-middle text-nowrap table-hover mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th>#</th>
                                                            <th>Leave Type</th>
                                                            <th>Duration</th>
                                                            <th>Days</th>
                                                            <th>Status</th>
                                                            <th>Submitted</th>
                                                            <th style={{ width: '150px' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {filteredRequests.map((request, idx) => (
                                                            <tr key={request.id}>
                                                                <td>{idx + 1}</td>
                                                                <td>
                                                                    <Badge bg="info">{request.leave_type}</Badge>
                                                                </td>
                                                                <td>
                                                                    <div className="small">
                                                                        <div>{formatDate(request.leave_start_date)}</div>
                                                                        <div className="text-muted">to {formatDate(request.leave_end_date)}</div>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Badge bg="secondary">{request.leave_days} days</Badge>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusBadge(request.status)}>
                                                                        {request.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small className="text-muted">
                                                                        {formatDate(request.created_at)}
                                                                    </small>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        <AppButton
                                                                            variant="soft-info"
                                                                            onClick={() => handleShowDetails(request)}
                                                                            title="View Details"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" />
                                                                        </AppButton>
                                                                        {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                                            <AppButton
                                                                                variant="soft-primary"
                                                                                onClick={() => handleShowModal('edit', request)}
                                                                                disabled={submitting}
                                                                                title="Edit Request"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                            </AppButton>
                                                                        )}
                                                                        {uiPermissions.canDelete && request.status === 'Pending' && (
                                                                            <AppButton
                                                                                variant="soft-danger"
                                                                                onClick={() => cancelLeaveRequest(request)}
                                                                                disabled={submitting}
                                                                                title="Cancel Request"
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                                            </AppButton>
                                                                        )}
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleDownloadIndividualPDF(request)}
                                                                            disabled={downloadingPDF}
                                                                            title="Download PDF"
                                                                        >
                                                                            <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                                        </AppButton>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {/* Filters for Balance Tab */}
                                        <div className="p-3 border-bottom">
                                            <Row className="g-3">
                                                <Col md={3}>
                                                    <Form.Group>
                                                        <Form.Label className="small">Year</Form.Label>
                                                        <Form.Select
                                                            value={selectedYear}
                                                            onChange={(e) => setSelectedYear(e.target.value)}
                                                        >
                                                            {yearOptions.map(year => (
                                                                <option key={year.value} value={year.value}>
                                                                    {year.label}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                        </div>

                                        {/* Balance Cards */}
                                        {leaveBalances.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:pie-chart-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Leave Balance Found</h5>
                                                <p className="text-muted">
                                                    No leave balance information available for {selectedYear}.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="p-3">
                                                <Row>
                                                    {leaveBalances.map((balance, idx) => {
                                                        const policy = leavePolicies.find(p => p.id === balance.leave_policy);

                                                        // ✅ UPDATED: Handle earned leave differently
                                                        const isEarnedLeave = policy?.include_earned_leave || false;
                                                        const allocatedDays = isEarnedLeave ? 0 : (policy?.leave_days_per_year || 0);
                                                        const usedDays = balance.total_used_days || 0;
                                                        const carryForward = balance.carry_forward_balance || 0;

                                                        // ✅ UPDATED: For earned leave, use available_balance directly from API
                                                        const totalAvailable = isEarnedLeave
                                                            ? balance.available_balance
                                                            : allocatedDays + carryForward;

                                                        const remainingDays = isEarnedLeave
                                                            ? balance.available_balance
                                                            : Math.max(0, totalAvailable - usedDays);

                                                        const usagePercentage = isEarnedLeave
                                                            ? 0 // Don't show usage percentage for earned leave
                                                            : getUsagePercentage(usedDays, totalAvailable);

                                                        return (
                                                            <Col md={6} lg={4} key={balance.id} className="mb-4">
                                                                <Card className="h-100 border">
                                                                    <CardHeader className="bg-light">
                                                                        <div className="d-flex justify-content-between align-items-center">
                                                                            <h6 className="mb-0">{balance.leave_type}</h6>
                                                                            <div className='d-flex gap-1'>
                                                                                {isEarnedLeave && (
                                                                                    <Badge bg="info">Earned</Badge>
                                                                                )}
                                                                                <Badge bg="secondary">{balance.leave_policy_is_active === "False" ? "Inactive" : "Active"}</Badge>
                                                                                <Badge bg="primary">{selectedYear}</Badge>
                                                                            </div>
                                                                        </div>
                                                                    </CardHeader>
                                                                    <CardBody>
                                                                        {!isEarnedLeave && (
                                                                            <div className="mb-3">
                                                                                <div className="d-flex justify-content-between mb-1">
                                                                                    <small className="text-muted">Usage</small>
                                                                                    <small className="text-muted">
                                                                                        {usedDays} / {totalAvailable} days
                                                                                    </small>
                                                                                </div>
                                                                                <ProgressBar
                                                                                    variant={getUsageColor(usagePercentage)}
                                                                                    now={usagePercentage}
                                                                                    style={{ height: '10px' }}
                                                                                />
                                                                                <small className="text-muted">
                                                                                    {usagePercentage.toFixed(1)}% used
                                                                                </small>
                                                                            </div>
                                                                        )}

                                                                        <Row className="text-center">
                                                                            {!isEarnedLeave && (
                                                                                <Col>
                                                                                    <div className="border rounded p-2">
                                                                                        <div className="fw-bold text-primary fs-5">{allocatedDays}</div>
                                                                                        <small className="text-muted">Allocated</small>
                                                                                    </div>
                                                                                </Col>
                                                                            )}
                                                                            <Col>
                                                                                <div className="border rounded p-2">
                                                                                    <div className="fw-bold text-danger fs-5">{usedDays}</div>
                                                                                    <small className="text-muted">Used</small>
                                                                                </div>
                                                                            </Col>
                                                                            <Col>
                                                                                <div className="border rounded p-2">
                                                                                    <div className="fw-bold text-success fs-5">{remainingDays}</div>
                                                                                    <small className="text-muted">{isEarnedLeave ? 'Available' : 'Remaining'}</small>
                                                                                </div>
                                                                            </Col>
                                                                        </Row>

                                                                        {isEarnedLeave ? (
                                                                            <div className="mt-3">
                                                                                <Alert variant="info" className="py-2 mb-0">
                                                                                    <small>
                                                                                        <IconifyIcon icon="solar:star-bold" className="me-1" />
                                                                                        Earned leave accrues based on your work days
                                                                                    </small>
                                                                                </Alert>
                                                                            </div>
                                                                        ) : (
                                                                            carryForward > 0 && (
                                                                                <div className="mt-3">
                                                                                    <Alert variant="info" className="py-2 mb-0">
                                                                                        <small>
                                                                                            <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                                                                            {carryForward} days carried forward from previous year
                                                                                        </small>
                                                                                    </Alert>
                                                                                </div>
                                                                            )
                                                                        )}
                                                                    </CardBody>
                                                                </Card>
                                                            </Col>
                                                        );
                                                    })}
                                                </Row>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>

                            {!singleViewMode && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="text-muted">
                                            {activeTab === 'requests'
                                                ? `Showing ${filteredRequests.length} of ${leaveRequests.length} requests`
                                                : `Showing ${leaveBalances.length} leave types for ${selectedYear}`
                                            }
                                        </span>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Request Form Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                            {modalMode === 'create' ? 'Request Leave' : 'Edit Leave Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError.show && (
                            <Alert variant="danger" dismissible onClose={clearModalError} className="mb-3">
                                {modalError.message}
                            </Alert>
                        )}
                        {modalDataLoading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading request details...</p>
                            </div>
                        ) : (
                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.leave_policy}
                                        onChange={(e) => handleLeavePolicyChange(e.target.value)}
                                        disabled={modalMode === 'edit' || submitting}
                                        required
                                    >
                                        <option value="">Select Leave Type</option>
                                        {leavePolicies.map(policy => (
                                            <option key={policy.id} value={policy.id}>
                                                {policy.leave_type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    {modalMode === 'edit' && (
                                        <Form.Text className="text-muted">
                                            Policy cannot be changed in edit mode
                                        </Form.Text>
                                    )}
                                </Form.Group>

                                <Row>
                                    <Col md={6}>
                                        {/* Start Date Field */}
                                        <Form.Group className="mb-3">
                                            <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                            <UniversalDatePicker
                                                type="date"
                                                value={formData.leave_start_date}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, leave_start_date: e.target.value });
                                                    // Clear error when user changes the date
                                                    if (validationErrors.leave_start_date) {
                                                        setValidationErrors({ ...validationErrors, leave_start_date: null });
                                                    }
                                                    // Validate immediately after a short delay
                                                    setTimeout(() => validateDates(), 100);
                                                }}
                                                onBlur={validateDates}  // Validate on blur
                                                min={selectedLeavePolicy?.allow_previous_date ? '' : new Date().toISOString().split('T')[0]}
                                                isInvalid={!!validationErrors.leave_start_date}
                                                required
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.leave_start_date}
                                            </Form.Control.Feedback>
                                            {selectedLeavePolicy?.allow_previous_date && !validationErrors.leave_start_date && (
                                                <Form.Text className="text-info">
                                                    <IconifyIcon icon="solar:info-circle-bold" className="me-1" />
                                                    Previous dates are allowed for this leave type
                                                </Form.Text>
                                            )}
                                            {!selectedLeavePolicy?.allow_previous_date && !validationErrors.leave_start_date && (
                                                <Form.Text className="text-warning">
                                                    <IconifyIcon icon="solar:danger-circle-bold" className="me-1" />
                                                    Only future dates are allowed for this leave type
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                            <UniversalDatePicker
                                                type="date"
                                                value={formData.leave_end_date}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, leave_end_date: e.target.value });
                                                    // Clear error when user changes the date
                                                    if (validationErrors.leave_end_date) {
                                                        setValidationErrors({ ...validationErrors, leave_end_date: null });
                                                    }
                                                    // Validate immediately after a short delay
                                                    setTimeout(() => validateDates(), 100);
                                                }}
                                                onBlur={validateDates}  // Validate on blur
                                                min={formData.leave_start_date || (selectedLeavePolicy?.allow_previous_date ? '' : new Date().toISOString().split('T')[0])}
                                                isInvalid={!!validationErrors.leave_end_date}
                                                required
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.leave_end_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {formData.leave_start_date && formData.leave_end_date && (
                                    <Alert variant="info" className="mb-3">
                                        <small>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            Total {(() => {
                                                const policy = leavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
                                                return policy?.include_holidays ? 'calendar' : 'working';
                                            })()} days: <strong>{calculateLeaveDays()} days</strong>
                                            {loadingHolidays && (
                                                <span className="ms-2">
                                                    <Spinner animation="border" size="sm" />
                                                    <span className="ms-1">Checking holidays...</span>
                                                </span>
                                            )}
                                            {formData.leave_policy && (() => {
                                                const policy = leavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
                                                return policy && (
                                                    <div className="mt-1 text-muted">
                                                        {policy.include_holidays
                                                            ? '(All calendar days are counted including holidays)'
                                                            : '(Holidays and non-working days are excluded from the calculation)'}
                                                    </div>
                                                );
                                            })()}
                                        </small>
                                    </Alert>
                                )}

                                <Form.Group className="mb-3">
                                    <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={4}
                                        value={formData.leave_reason}
                                        onChange={(e) => setFormData({ ...formData, leave_reason: e.target.value })}
                                        disabled={submitting}
                                        placeholder="Please provide a reason for your leave request..."
                                        required
                                    />
                                </Form.Group>

                                {/* Existing Documents Section */}
                                {modalMode === 'edit' && existingDocuments && existingDocuments.length > 0 && (
                                    <div className="mb-3">
                                        <Form.Label>Existing Documents</Form.Label>
                                        <div className="border rounded p-3">
                                            {existingDocuments.map((doc, index) => (
                                                <div key={doc.id} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20 me-2" />
                                                        <div>
                                                            <a
                                                                href={doc.document}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-primary text-decoration-none"
                                                            >
                                                                Document {index + 1}
                                                            </a>
                                                            <div className="small text-muted">
                                                                {formatDate(doc.uploaded_at)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <AppButton
                                                        variant="soft-danger"
                                                        size="sm"
                                                        onClick={() => handleRemoveExistingDocument(doc.id)}
                                                        disabled={submitting}
                                                        title="Remove document"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </AppButton>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* New Documents to Upload */}
                                {selectedLeavePolicy?.allow_document_upload && (
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <div className="d-flex align-items-center">
                                                <IconifyIcon icon="solar:document-add-bold-duotone" className="text-primary fs-24 me-2" />
                                                <h6 className="mb-0">
                                                    {modalMode === 'edit' ? 'Add New Documents' : 'Supporting Documents'}
                                                </h6>
                                                <Badge bg="info" className="ms-2">Optional</Badge>
                                            </div>
                                            <Badge bg="secondary">
                                                {documents.length + existingDocuments.length} / 5
                                            </Badge>
                                        </div>

                                        {/* Show selected new files */}
                                        {documents.length > 0 && (
                                            <div className="border rounded p-3 mb-2">
                                                <small className="text-muted d-block mb-2">New files to upload:</small>
                                                {documents.map((file, index) => (
                                                    <div key={index} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:file-broken" className="text-success fs-20 me-2" />
                                                            <div>
                                                                <div className="small">{file.name}</div>
                                                                <div className="small text-muted">
                                                                    {(file.size / 1024).toFixed(2)} KB
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <AppButton
                                                            variant="soft-danger"
                                                            size="sm"
                                                            onClick={() => handleRemoveNewDocument(index)}
                                                            disabled={submitting}
                                                            title="Remove file"
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                        </AppButton>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* File upload input - only show if not at limit */}
                                        {(documents.length + existingDocuments.length) < 5 && (
                                            <div>
                                                <Form.Control
                                                    type="file"
                                                    multiple
                                                    onChange={(e) => {
                                                        const files = Array.from(e.target.files);
                                                        const remainingSlots = 5 - (documents.length + existingDocuments.length);
                                                        const filesToAdd = files.slice(0, remainingSlots);
                                                        setDocuments([...documents, ...filesToAdd]);
                                                        e.target.value = ''; // Reset input
                                                    }}
                                                    disabled={submitting}
                                                    accept="image/*,application/pdf,.doc,.docx"
                                                />
                                                <Form.Text className="text-muted">
                                                    Upload supporting documents (Medical certificates, travel documents, etc.)
                                                    Maximum {5 - (documents.length + existingDocuments.length)} more file(s) allowed.
                                                </Form.Text>
                                            </div>
                                        )}

                                        {(documents.length + existingDocuments.length) >= 5 && (
                                            <Alert variant="warning" className="mb-0 mt-2">
                                                <small>
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                    Maximum 5 documents allowed. Remove existing documents to add new ones.
                                                </small>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                {formData.leave_policy && (
                                    <div className="bg-light p-3 rounded">
                                        <h6>Leave Policy Information</h6>
                                        {(() => {
                                            const policy = leavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
                                            const balance = leaveBalances.find(b => b.leave_policy.toString() === formData.leave_policy.toString());

                                            if (policy && balance) {
                                                const isEarnedLeave = policy.include_earned_leave || false;
                                                const allocatedDays = isEarnedLeave ? 0 : policy.leave_days_per_year;
                                                const usedDays = balance.total_used_days || 0;
                                                const carryForward = balance.carry_forward_balance || 0;

                                                // ✅ UPDATED: For earned leave, use available_balance from API
                                                const availableDays = isEarnedLeave
                                                    ? balance.available_balance
                                                    : Math.max(0, allocatedDays + carryForward - usedDays);

                                                const requestedDays = calculateLeaveDays();

                                                return (
                                                    <div className="small">
                                                        <div>
                                                            <strong>Available Balance: </strong>
                                                            {policy.is_special_leave
                                                                ? 'No fixed allocation'
                                                                : isEarnedLeave
                                                                    ? `${availableDays} days (earned)`
                                                                    : `${availableDays} days`
                                                            }
                                                        </div>
                                                        <div><strong>Requesting:</strong> {requestedDays} days</div>
                                                        {!policy.is_special_leave && !isEarnedLeave && requestedDays > availableDays && (
                                                            <div className="text-danger mt-2">
                                                                <IconifyIcon icon="solar:danger-broken" className="me-1" />
                                                                Insufficient balance! You need {requestedDays - availableDays} more days.
                                                            </div>
                                                        )}
                                                        {isEarnedLeave && requestedDays > availableDays && (
                                                            <div className="text-warning mt-2">
                                                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                                                You are requesting more days than your current earned balance. Please check with HR.
                                                            </div>
                                                        )}
                                                        <div className="text-muted mt-2">
                                                            {policy.is_paid ? 'This is a paid leave' : 'This is an unpaid leave'} •
                                                            {isEarnedLeave && ' • Earned leave policy'}
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                )}
                            </Form>
                        )}
                        {modalError.show && (
                            <Alert variant="danger" dismissible onClose={clearModalError} className="mt-3">
                                {modalError.message}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseModal} disabled={submitting || modalDataLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={
                                submitting ||
                                modalDataLoading ||
                                !formData.leave_policy ||
                                !formData.leave_start_date ||
                                !formData.leave_end_date ||
                                !formData.leave_reason ||
                                Object.keys(validationErrors).length > 0
                            }
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {modalMode === 'create' ? 'Submitting...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {modalMode === 'create' ? 'Submit Request' : 'Update Request'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Request Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Leave Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <h6>Request Information</h6>
                                        <div className="mb-3">
                                            <strong>Leave Type:</strong> {selectedRequest.leave_type}<br />
                                            <strong>Duration:</strong> {selectedRequest.leave_days} days<br />
                                            <strong>Start:</strong> {formatDate(selectedRequest.leave_start_date)}<br />
                                            <strong>End:</strong> {formatDate(selectedRequest.leave_end_date)}<br />
                                            <strong>Status:</strong> <Badge bg={getStatusBadge(selectedRequest.status)}>{selectedRequest.status}</Badge>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Timeline</h6>
                                        <div className="mb-3">
                                            <strong>Submitted:</strong> {formatDate(selectedRequest.created_at)}<br />
                                            <strong>Last Updated:</strong> {formatDate(selectedRequest.updated_at)} <br />
                                            {selectedRequest.created_by && (
                                                <>
                                                    <strong>Created By:</strong> {selectedRequest.created_by}
                                                </>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                {selectedRequest.leave_reason && (
                                    <div className="mb-3">
                                        <h6>Reason</h6>
                                        <p className="bg-light p-3 rounded">{selectedRequest.leave_reason}</p>
                                    </div>
                                )}

                                {selectedRequest.documents && selectedRequest.documents.length > 0 && (
                                    <div className="mb-3">
                                        <h6>Supporting Documents</h6>
                                        <div className="border rounded p-3">
                                            {selectedRequest.documents.map((doc, index) => (
                                                <div key={doc.id} className="d-flex align-items-center mb-2 p-2 bg-light rounded">
                                                    <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20 me-2" />
                                                    <div className="flex-grow-1">
                                                        <a
                                                            href={doc.document}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-primary text-decoration-none"
                                                        >
                                                            Document {index + 1}
                                                        </a>
                                                        <div className="small text-muted">
                                                            Uploaded: {formatDate(doc.uploaded_at)}
                                                        </div>
                                                    </div>
                                                    <AppButton
                                                        variant="soft-primary"
                                                        size="sm"
                                                        as="a"
                                                        href={doc.document}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                    </AppButton>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedRequest && selectedRequest.leave_history && (
                                    <LeaveHistorySection
                                        leaveHistory={selectedRequest.leave_history}
                                        showLeaveHistory={showLeaveHistory}
                                        toggleSection={toggleLeaveHistorySection}
                                    />
                                )}

                                {selectedRequest && (
                                    <AllLayerStatusSection
                                        approvalData={selectedRequest}
                                        showStatus={showAllLayerStatus}
                                        toggleStatus={toggleAllLayerStatus}
                                    />
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Cancel Confirmation Modal */}
                <Modal show={showCancelModal} onHide={handleCloseCancelModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 text-warning" />
                            Confirm Cancellation
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {/* Add error display */}
                        {cancelModalError.show && (
                            <Alert variant="danger" dismissible onClose={clearCancelModalError} className="mb-3">
                                {cancelModalError.message}
                            </Alert>
                        )}
                        {cancelRequestDetails && (
                            <div>
                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This action cannot be undone. Once cancelled, you will need to submit a new request if needed.
                                    </div>
                                </Alert>

                                <h6>Request Details:</h6>
                                <div className="bg-light p-3 rounded mb-3">
                                    <div><strong>Leave Type:</strong> {cancelRequestDetails.leave_type}</div>
                                    <div><strong>Duration:</strong> {cancelRequestDetails.leave_days} days</div>
                                    <div><strong>Period:</strong> {formatDate(cancelRequestDetails.leave_start_date)} to {formatDate(cancelRequestDetails.leave_end_date)}</div>
                                    <div><strong>Status:</strong> <Badge bg={getStatusBadge(cancelRequestDetails.status)}>{cancelRequestDetails.status}</Badge></div>
                                </div>

                                <p className="mb-0">
                                    Are you sure you want to cancel this leave request?
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseCancelModal} disabled={submitting}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                            Keep Request
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleConfirmCancel}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Cancelling...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                    Yes, Cancel Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard >
    );
};

export default EmployeeLeavePage;