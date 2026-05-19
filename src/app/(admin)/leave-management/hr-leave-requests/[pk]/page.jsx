'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageAccessGuard from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';

const API_BASE_URL = BaseURL;

// Helper to format date strings cleanly
const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    } catch {
        return dateString;
    }
};

const HRLeaveRequestDetailsPage = () => {
    const { pk } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();

    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Page permissions hook
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-leave-requests', ['view', 'create', 'update', 'delete', 'approve', 'reject']);

    // UI Permissions mapping
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['create', 'update', 'delete', 'approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Data States
    const [record, setRecord] = useState(null);
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [holidays, setHolidays] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [downloadingPDF, setDownloadingPDF] = useState(false);
    const [loadingHolidays, setLoadingHolidays] = useState(false);

    // Edit Mode States
    const [editMode, setEditMode] = useState(() => searchParams.get('edit') === 'true');
    const [formData, setFormData] = useState({
        company: '',
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
        status: 'Pending'
    });

    const [selectedLeavePolicy, setSelectedLeavePolicy] = useState(null);
    const [isEarnedLeaveEligible, setIsEarnedLeaveEligible] = useState(false);
    const [existingDocuments, setExistingDocuments] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [documentsToRemove, setDocumentsToRemove] = useState([]);

    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState('');

    // Confirmation Modals State
    const [confirmAction, setConfirmAction] = useState(null); // { type: 'approve'|'reject'|'delete' }
    const [rejectReason, setRejectReason] = useState('');

    // History sections toggle
    const [showLeaveHistory, setShowLeaveHistory] = useState({
        latestApprovedLeave: true,
        employeeLeaveBalance: true,
        allEmployeeLeaves: false
    });
    const [showAllLayerStatus, setShowAllLayerStatus] = useState(true);

    const toggleLeaveHistorySection = (section) => {
        setShowLeaveHistory(prev => ({ ...prev, [section]: !prev[section] }));
    };

    const toggleAllLayerStatus = () => {
        setShowAllLayerStatus(prev => !prev);
    };

    // Get color map for request statuses
    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
    };

    // API fetches
    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) setCompanies(await response.json());
        } catch (err) {
            console.error('Failed to load companies:', err);
        }
    }, [API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) setEmployees(await response.json());
        } catch (err) {
            console.error('Failed to load employees:', err);
        }
    }, [API_TOKEN]);

    const fetchLeavePolicies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) setLeavePolicies(await response.json());
        } catch (err) {
            console.error('Failed to load leave policies:', err);
        }
    }, [API_TOKEN]);

    const fetchCompanyHolidays = useCallback(async (companyId) => {
        if (!companyId) return;
        try {
            setLoadingHolidays(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/holidays/company/${companyId}/holidays/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                const data = await response.json();
                setHolidays(data.holidays || []);
            }
        } catch (err) {
            console.error('Error fetching holidays:', err);
        } finally {
            setLoadingHolidays(false);
        }
    }, [API_TOKEN]);

    const fetchEarnedLeaveEligibility = useCallback(async (employeeId) => {
        if (!employeeId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/fetch-employee-earned-leave-eligibility/?employee_id=${employeeId}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                const data = await response.json();
                setIsEarnedLeaveEligible(data.is_eligible === true);
            } else {
                setIsEarnedLeaveEligible(false);
            }
        } catch (err) {
            console.error('Error checking earned leave:', err);
            setIsEarnedLeaveEligible(false);
        }
    }, [API_TOKEN]);

    const handleLeavePolicyChange = async (policyId) => {
        setFormData(prev => ({ ...prev, leave_policy: policyId }));
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/${policyId}/fetch-policy/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) setSelectedLeavePolicy(await response.json());
        } catch (err) {
            console.error('Error fetching policy details:', err);
        }
    };

    // Holiday checker
    const isHoliday = useCallback((date) => {
        const checkDate = new Date(date);
        const dayName = checkDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

        for (const holiday of holidays) {
            if (!holiday.is_recurring_weekly && !holiday.is_recurring_monthly && !holiday.is_recurring_yearly) {
                const holidayDate = new Date(holiday.date);
                if (holiday.end_date) {
                    const endDate = new Date(holiday.end_date);
                    if (checkDate >= holidayDate && checkDate <= endDate) return true;
                } else if (checkDate.toDateString() === holidayDate.toDateString()) {
                    return true;
                }
            }
            if (holiday.is_recurring_weekly && holiday.non_working_days) {
                const nonWorkingDays = holiday.non_working_days.split(',').map(d => d.trim().toLowerCase());
                if (nonWorkingDays.includes(dayName)) return true;
            }
            if (holiday.is_recurring_monthly && holiday.date) {
                const holidayDate = new Date(holiday.date);
                if (checkDate.getDate() === holidayDate.getDate()) return true;
            }
            if (holiday.is_recurring_yearly && holiday.date) {
                const holidayDate = new Date(holiday.date);
                if (checkDate.getDate() === holidayDate.getDate() && checkDate.getMonth() === holidayDate.getMonth()) return true;
            }
        }
        return false;
    }, [holidays]);

    const calculateLeaveDays = useCallback(() => {
        if (formData.leave_start_date && formData.leave_end_date && formData.leave_policy) {
            const startDate = new Date(formData.leave_start_date);
            const endDate = new Date(formData.leave_end_date);
            if (startDate > endDate) return 0;

            const policy = leavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
            if (policy?.include_holidays) {
                let totalDays = 0;
                const curr = new Date(startDate);
                while (curr <= endDate) {
                    totalDays++;
                    curr.setDate(curr.getDate() + 1);
                }
                return totalDays;
            }

            let workingDays = 0;
            const curr = new Date(startDate);
            while (curr <= endDate) {
                if (!isHoliday(curr)) workingDays++;
                curr.setDate(curr.getDate() + 1);
            }
            return workingDays;
        }
        return 0;
    }, [formData.leave_start_date, formData.leave_end_date, formData.leave_policy, isHoliday, leavePolicies]);

    const validateDates = () => {
        const errors = {};
        const today = new Date().setHours(0, 0, 0, 0);

        if (selectedLeavePolicy && !selectedLeavePolicy.allow_previous_date) {
            if (formData.leave_start_date) {
                const startDate = new Date(formData.leave_start_date).setHours(0, 0, 0, 0);
                if (startDate < today) errors.leave_start_date = 'Previous dates are not allowed for this leave type';
            }
            if (formData.leave_end_date) {
                const endDate = new Date(formData.leave_end_date).setHours(0, 0, 0, 0);
                if (endDate < today) errors.leave_end_date = 'Previous dates are not allowed for this leave type';
            }
        }

        if (formData.leave_start_date && formData.leave_end_date) {
            const startDate = new Date(formData.leave_start_date);
            const endDate = new Date(formData.leave_end_date);
            if (startDate > endDate) errors.leave_end_date = 'End date must be after start date';
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Load full details page record
    const fetchDetail = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/fetch-request/`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                const fullData = await response.json();
                setRecord(fullData);

                // Derive company ID of employee
                const employeeObj = employees.find(emp => emp.employee_id === fullData.employee);
                const companyId = employeeObj ? employeeObj.employee_company : '';

                setExistingDocuments(fullData.documents || []);
                setDocumentsToRemove([]);
                setDocuments([]);

                // Set edit states
                setFormData({
                    company: companyId,
                    employee: fullData.employee,
                    leave_policy: fullData.leave_policy,
                    leave_start_date: fullData.leave_start_date,
                    leave_end_date: fullData.leave_end_date,
                    leave_reason: fullData.leave_reason || '',
                    status: fullData.status
                });

                if (companyId) fetchCompanyHolidays(companyId);
                if (fullData.employee) fetchEarnedLeaveEligibility(fullData.employee);
                if (fullData.leave_policy) handleLeavePolicyChange(fullData.leave_policy);

            } else {
                showToast('Failed to load leave request details.', 'danger');
                router.push('/leave-management/hr-leave-requests');
            }
        } catch (err) {
            console.error('Error fetching details:', err);
            showToast('Failed to load leave request details.', 'danger');
            router.push('/leave-management/hr-leave-requests');
        } finally {
            setLoading(false);
        }
    }, [pk, API_TOKEN, employees, fetchCompanyHolidays, fetchEarnedLeaveEligibility, router]);

    // Initial boot load
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadInitials = async () => {
                await Promise.all([
                    fetchCompanies(),
                    fetchEmployees(),
                    fetchLeavePolicies()
                ]);
            };
            loadInitials();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchLeavePolicies]);

    useEffect(() => {
        if (pk && employees.length > 0) {
            fetchDetail();
        }
    }, [pk, employees, fetchDetail]);

    // Validate on input changes
    useEffect(() => {
        validateDates();
    }, [formData.leave_start_date, formData.leave_end_date, selectedLeavePolicy]);

    // Actions
    const handleCancelEdit = () => {
        setEditMode(false);
        setDocuments([]);
        setDocumentsToRemove([]);
        setValidationErrors({});
        setErrorMsg('');
        if (record) {
            const employeeObj = employees.find(emp => emp.employee_id === record.employee);
            const companyId = employeeObj ? employeeObj.employee_company : '';
            setExistingDocuments(record.documents || []);
            setFormData({
                company: companyId,
                employee: record.employee,
                leave_policy: record.leave_policy,
                leave_start_date: record.leave_start_date,
                leave_end_date: record.leave_end_date,
                leave_reason: record.leave_reason || '',
                status: record.status
            });
        }
    };

    const handleSaveEdit = async () => {
        if (!uiPermissions.canUpdate) return showToast('Permission Denied.', 'danger');
        if (!validateDates()) return showToast('Please fix all date validation errors first.', 'danger');

        setSubmitting(true);
        setErrorMsg('');
        try {
            const formDataToSend = new FormData();
            Object.keys(formData).forEach(key => {
                if (formData[key] !== '' && formData[key] !== null) {
                    formDataToSend.append(key, formData[key]);
                }
            });

            if (documentsToRemove.length > 0) {
                documentsToRemove.forEach((docId) => {
                    formDataToSend.append('removed_docs', docId);
                });
            }

            if (documents.length > 0) {
                documents.forEach((file) => {
                    formDataToSend.append('documents', file);
                });
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/update/`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${API_TOKEN}` },
                body: formDataToSend
            });

            if (response.ok) {
                showToast('Leave request updated successfully.', 'success');
                setEditMode(false);
                fetchDetail();
            } else {
                const error = await response.json();
                setErrorMsg(error.error || 'Failed to update leave request');
                showToast(error.error || 'Failed to update leave request', 'danger');
            }
        } catch (err) {
            console.error('Update error:', err);
            setErrorMsg('Network error updating request');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmSubmit = async () => {
        if (!confirmAction) return;
        setSubmitting(true);
        try {
            let response;
            if (confirmAction.type === 'approve') {
                response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/approve/`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
                });
            } else if (confirmAction.type === 'reject') {
                response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/reject/`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reason: rejectReason || 'Rejected by HR' })
                });
            } else if (confirmAction.type === 'delete') {
                response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${pk}/delete/`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' }
                });
            }

            if (response.ok) {
                showToast(`Leave request ${confirmAction.type}d successfully.`, 'success');
                setConfirmAction(null);
                setRejectReason('');
                if (confirmAction.type === 'delete') {
                    router.push('/leave-management/hr-leave-requests');
                } else {
                    fetchDetail();
                }
            } else {
                const error = await response.json();
                showToast(`Action failed: ${error.detail || error.error || 'Unknown error'}`, 'danger');
            }
        } catch (err) {
            console.error(err);
            showToast('Failed to complete action.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDownloadPDF = async () => {
        if (!record) return;
        try {
            setDownloadingPDF(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-request-pdf/`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${API_TOKEN}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ leave_request_id: record.id })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Leave_Request_${record.id}_${record.employee_name}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showToast('PDF downloaded successfully.', 'success');
            } else {
                const error = await response.json();
                showToast(error.error || 'Failed to download PDF.', 'danger');
            }
        } catch (err) {
            console.error(err);
            showToast('Failed to download PDF.', 'danger');
        } finally {
            setDownloadingPDF(false);
        }
    };

    // Supporting Doc updates
    const handleRemoveExistingDocument = (docId) => {
        setExistingDocuments(existingDocuments.filter(doc => doc.id !== docId));
        setDocumentsToRemove([...documentsToRemove, docId]);
    };

    const handleRemoveNewDocument = (index) => {
        setDocuments(documents.filter((_, idx) => idx !== index));
    };

    if (permissionsLoading || loading) {
        return <LoadingComponent subName="Leave Management" title="Leave Request Details" />;
    }

    return (
        <PageAccessGuard featureName="hr-leave-requests" requiredAction="view">
            <div className="animate__animated animate__fadeIn">
                <PageTitle subName="Leave Management" title="Leave Request Details" />

                {/* Back and Action Toolbar Header */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 bg-white rounded shadow-sm border">
                            <div className="d-flex align-items-center gap-3">
                                <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    onClick={() => router.push(`/leave-management/hr-leave-requests?${searchParams.toString()}`)}
                                    className="d-flex align-items-center"
                                >
                                    <IconifyIcon icon="solar:arrow-left-broken" className="me-1 fs-16" /> Back
                                </Button>
                                <div>
                                    <h5 className="mb-0 fw-bold text-dark fs-16">
                                        Request #{record?.id} - {record?.employee_name}
                                    </h5>
                                    <small className="text-muted">
                                        Type: {record?.leave_type} • Status: <Badge bg={getStatusBadge(record?.status)}>{record?.status}</Badge>
                                    </small>
                                </div>
                            </div>

                            <div className="d-flex flex-wrap gap-2">
                                {/* Edit Mode Buttons */}
                                {!editMode ? (
                                    <>
                                        {uiPermissions.canUpdate && record?.status === 'Pending' && (
                                            <Button
                                                variant="warning"
                                                size="sm"
                                                onClick={() => setEditMode(true)}
                                                className="d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:pen-2-broken" className="me-1 fs-16" /> Edit
                                            </Button>
                                        )}
                                        {uiPermissions.canApprove && record?.status === 'Pending' && (
                                            <Button
                                                variant="success"
                                                size="sm"
                                                onClick={() => setConfirmAction({ type: 'approve' })}
                                                className="d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1 fs-16" /> Approve
                                            </Button>
                                        )}
                                        {uiPermissions.canReject && record?.status === 'Pending' && (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => setConfirmAction({ type: 'reject' })}
                                                className="d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-1 fs-16" /> Reject
                                            </Button>
                                        )}
                                        {uiPermissions.canDelete && record?.status !== 'Approved' && (
                                            <Button
                                                variant="soft-danger"
                                                size="sm"
                                                onClick={() => setConfirmAction({ type: 'delete' })}
                                                className="d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1 fs-16" /> Delete
                                            </Button>
                                        )}
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            onClick={handleDownloadPDF}
                                            disabled={downloadingPDF}
                                            className="d-flex align-items-center"
                                        >
                                            {downloadingPDF ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                    Generating...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1 fs-16" /> PDF
                                                </>
                                            )}
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            variant="light"
                                            size="sm"
                                            onClick={handleCancelEdit}
                                            disabled={submitting}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleSaveEdit}
                                            disabled={submitting || Object.keys(validationErrors).length > 0}
                                            className="d-flex align-items-center"
                                        >
                                            {submitting ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-1" /> Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:diskette-broken" className="me-1 fs-16" /> Save Changes
                                                </>
                                            )}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </Col>
                </Row>

                {/* Edit Form or Detailed Cards */}
                {editMode ? (
                    <Row className="mb-4">
                        <Col xl={12}>
                            <Card className="border shadow-sm">
                                <CardHeader className="py-2 d-flex align-items-center justify-content-between bg-white border-bottom">
                                    <h6 className="mb-0 text-uppercase fw-bold text-muted fs-12">Update Leave Entry Form</h6>
                                    <small className="text-muted">Fields like Company, Employee and Policy cannot be changed.</small>
                                </CardHeader>
                                <CardBody className="p-4">
                                    {errorMsg && <Alert variant="danger">{errorMsg}</Alert>}
                                    <Form>
                                        <Row className="g-3">
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="fs-13 fw-bold text-dark">Company</Form.Label>
                                                    <Form.Select value={formData.company} disabled>
                                                        <option value="">Select Company</option>
                                                        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="fs-13 fw-bold text-dark">Employee</Form.Label>
                                                    <Form.Control
                                                        type="text"
                                                        value={record ? `${record.employee_name} (ID: ${record.employee})` : ''}
                                                        disabled
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        <Row className="g-3">
                                            <Col md={6}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="fs-13 fw-bold text-dark">Leave Type / Policy</Form.Label>
                                                    <Form.Select value={formData.leave_policy} disabled>
                                                        <option value="">Select Leave Policy</option>
                                                        {leavePolicies.map(p => <option key={p.id} value={p.id}>{p.leave_type}</option>)}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="fs-13 fw-bold text-dark">Start Date <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={formData.leave_start_date}
                                                        onChange={(e) => setFormData(prev => ({ ...prev, leave_start_date: e.target.value }))}
                                                        isInvalid={!!validationErrors.leave_start_date}
                                                        disabled={submitting}
                                                        required
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.leave_start_date}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label className="fs-13 fw-bold text-dark">End Date <span className="text-danger">*</span></Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={formData.leave_end_date}
                                                        min={formData.leave_start_date}
                                                        onChange={(e) => setFormData(prev => ({ ...prev, leave_end_date: e.target.value }))}
                                                        isInvalid={!!validationErrors.leave_end_date}
                                                        disabled={submitting}
                                                        required
                                                    />
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.leave_end_date}
                                                    </Form.Control.Feedback>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {formData.leave_start_date && formData.leave_end_date && (
                                            <Alert variant="info" className="mb-3 p-2">
                                                <small className="d-flex align-items-center gap-1">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
                                                    Total Days Applied: <strong>{calculateLeaveDays()} days</strong>
                                                    {loadingHolidays && <Spinner animation="border" size="sm" className="ms-1" />}
                                                </small>
                                            </Alert>
                                        )}

                                        <Form.Group className="mb-3">
                                            <Form.Label className="fs-13 fw-bold text-dark">Reason</Form.Label>
                                            <Form.Control
                                                as="textarea"
                                                rows={3}
                                                value={formData.leave_reason}
                                                onChange={(e) => setFormData(prev => ({ ...prev, leave_reason: e.target.value }))}
                                                disabled={submitting}
                                                placeholder="Enter reason for leave..."
                                            />
                                        </Form.Group>

                                        {/* Document removals */}
                                        {existingDocuments.length > 0 && (
                                            <div className="mb-3">
                                                <Form.Label className="fs-13 fw-bold text-dark">Existing Documents</Form.Label>
                                                <div className="border rounded p-3">
                                                    {existingDocuments.map((doc, index) => (
                                                        <div key={doc.id} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                            <div className="d-flex align-items-center">
                                                                <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20 me-2" />
                                                                <div>
                                                                    <a href={doc.document} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none small">
                                                                        Document {index + 1}
                                                                    </a>
                                                                </div>
                                                            </div>
                                                            <Button
                                                                variant="soft-danger"
                                                                size="sm"
                                                                onClick={() => handleRemoveExistingDocument(doc.id)}
                                                                disabled={submitting}
                                                            >
                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                            </Button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Upload new supporting documents */}
                                        {selectedLeavePolicy?.allow_document_upload && (
                                            <div className="mb-4">
                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon icon="solar:document-add-bold-duotone" className="text-primary fs-20 me-2" />
                                                        <h6 className="mb-0 fs-13 fw-bold text-dark">Supporting Documents</h6>
                                                        <Badge bg="info" className="ms-2">Optional</Badge>
                                                    </div>
                                                    <Badge bg="secondary">
                                                        {documents.length + existingDocuments.length} / 5
                                                    </Badge>
                                                </div>

                                                {documents.length > 0 && (
                                                    <div className="border rounded p-3 mb-2">
                                                        <small className="text-muted d-block mb-2">New uploads:</small>
                                                        {documents.map((file, index) => (
                                                            <div key={index} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                                <div className="d-flex align-items-center">
                                                                    <IconifyIcon icon="solar:file-broken" className="text-success fs-20 me-2" />
                                                                    <span className="small">{file.name}</span>
                                                                </div>
                                                                <Button
                                                                    variant="soft-danger"
                                                                    size="sm"
                                                                    onClick={() => handleRemoveNewDocument(index)}
                                                                    disabled={submitting}
                                                                >
                                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                </Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {(documents.length + existingDocuments.length) < 5 && (
                                                    <div>
                                                        <Form.Control
                                                            type="file"
                                                            multiple
                                                            onChange={(e) => {
                                                                const files = Array.from(e.target.files);
                                                                const slots = 5 - (documents.length + existingDocuments.length);
                                                                setDocuments([...documents, ...files.slice(0, slots)]);
                                                                e.target.value = '';
                                                            }}
                                                            disabled={submitting}
                                                            accept="image/*,application/pdf,.doc,.docx"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </Form>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row className="g-4">
                        {/* Scope and Info Column */}
                        <Col lg={4}>
                            <Card className="border-0 shadow-sm overflow-hidden mb-4">
                                <CardHeader className="bg-white border-bottom py-3">
                                    <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-primary">
                                        <IconifyIcon icon="solar:user-broken" className="fs-18" />
                                        Employee Profile
                                    </h6>
                                </CardHeader>
                                <CardBody className="p-4">
                                    <div className="d-flex flex-column align-items-center text-center mb-4">
                                        <div className="avatar-xl bg-light rounded-circle p-3 mb-3 border d-flex align-items-center justify-content-center" style={{ width: '80px', height: '80px' }}>
                                            <IconifyIcon icon="solar:user-bold" className="text-primary" style={{ fontSize: '40px' }} />
                                        </div>
                                        <h5 className="fw-bold text-dark mb-1">{record?.employee_name}</h5>
                                        <span className="text-muted fs-12">ID: {record?.employee}</span>
                                    </div>

                                    <div className="d-flex flex-column gap-3">
                                        <div className="d-flex justify-content-between border-bottom pb-2">
                                            <span className="text-muted fs-12 text-uppercase">Company</span>
                                            <span className="fw-bold text-dark fs-12">{record?.company_name || '-'}</span>
                                        </div>
                                        <div className="d-flex justify-content-between border-bottom pb-2">
                                            <span className="text-muted fs-12 text-uppercase">Department</span>
                                            <span className="fw-bold text-dark fs-12">{record?.department_name || '-'}</span>
                                        </div>
                                        <div className="d-flex justify-content-between pb-2">
                                            <span className="text-muted fs-12 text-uppercase">Created By</span>
                                            <span className="fw-bold text-dark fs-12">{record?.created_by || '-'}</span>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>

                            <Card className="border-0 shadow-sm">
                                <CardHeader className="bg-white border-bottom py-3">
                                    <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-success">
                                        <IconifyIcon icon="solar:folder-open-broken" className="fs-18" />
                                        Attachments ({record?.documents?.length || 0})
                                    </h6>
                                </CardHeader>
                                <CardBody className="p-3">
                                    {record?.documents && record.documents.length > 0 ? (
                                        <div className="d-flex flex-column gap-2">
                                            {record.documents.map((doc, index) => (
                                                <div key={doc.id} className="d-flex align-items-center justify-content-between p-2 bg-light rounded border">
                                                    <div className="d-flex align-items-center min-w-0">
                                                        <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20 me-2 flex-shrink-0" />
                                                        <div className="min-w-0 text-truncate">
                                                            <a href={doc.document} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none fw-semibold small text-truncate d-block">
                                                                Attachment {index + 1}
                                                            </a>
                                                            <small className="text-muted fs-10 d-block">Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}</small>
                                                        </div>
                                                    </div>
                                                    <Button variant="soft-primary" size="sm" as="a" href={doc.document} target="_blank" rel="noopener noreferrer" className="flex-shrink-0 ms-2">
                                                        <IconifyIcon icon="solar:eye-broken" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center text-muted py-3">
                                            <small>No attachments uploaded for this request</small>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>

                        {/* Request Details and Approval Timeline Column */}
                        <Col lg={8}>
                            <Card className="border-0 shadow-sm overflow-hidden mb-4">
                                <CardHeader className="bg-white border-bottom py-3">
                                    <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-dark">
                                        <IconifyIcon icon="solar:document-text-bold" className="text-info fs-18" />
                                        Leave Parameters & Scope
                                    </h6>
                                </CardHeader>
                                <CardBody className="p-4">
                                    <Row className="g-4 mb-4">
                                        <Col md={3} sm={6}>
                                            <div className="info-item p-3 rounded bg-light border text-center">
                                                <small className="text-muted d-block mb-1 text-uppercase fs-10">Leave Type</small>
                                                <span className="fw-bold text-dark fs-14">{record?.leave_type || '-'}</span>
                                            </div>
                                        </Col>
                                        <Col md={3} sm={6}>
                                            <div className="info-item p-3 rounded bg-light border text-center">
                                                <small className="text-muted d-block mb-1 text-uppercase fs-10">Days Count</small>
                                                <span className="fw-bold text-info fs-18">{record?.leave_days} Days</span>
                                            </div>
                                        </Col>
                                        <Col md={3} sm={6}>
                                            <div className="info-item p-3 rounded bg-light border text-center">
                                                <small className="text-muted d-block mb-1 text-uppercase fs-10">Start Date</small>
                                                <span className="fw-bold text-dark fs-13">{formatDate(record?.leave_start_date)}</span>
                                            </div>
                                        </Col>
                                        <Col md={3} sm={6}>
                                            <div className="info-item p-3 rounded bg-light border text-center">
                                                <small className="text-muted d-block mb-1 text-uppercase fs-10">End Date</small>
                                                <span className="fw-bold text-dark fs-13">{formatDate(record?.leave_end_date)}</span>
                                            </div>
                                        </Col>
                                    </Row>

                                    {record?.leave_reason && (
                                        <div className="mb-4">
                                            <h6 className="fw-bold text-dark mb-2">Leave Purpose / Reason</h6>
                                            <p className="bg-light p-3 rounded text-dark fs-13 border mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                                                {record.leave_reason}
                                            </p>
                                        </div>
                                    )}

                                    {/* Timeline/Approval Section */}
                                    {record && record.approvals && record.approvals.length > 0 && (
                                        <div className="mb-3 border rounded shadow-sm overflow-hidden animate__animated animate__fadeIn">
                                            <div
                                                className="bg-light p-3 d-flex justify-content-between align-items-center cursor-pointer border-bottom"
                                                onClick={toggleAllLayerStatus}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <span className="fw-bold text-dark d-flex align-items-center gap-2">
                                                    <IconifyIcon icon="solar:layers-minimalistic-bold" className="text-primary fs-18" />
                                                    Signatory Timeline ({record.approvals.length} Approval Layers)
                                                </span>
                                                <IconifyIcon icon={showAllLayerStatus ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"} />
                                            </div>
                                            {showAllLayerStatus && (
                                                <div className="p-3 bg-white">
                                                    {record.approvals.map((layer, layerIdx) => (
                                                        <Card key={layerIdx} className="mb-3 border shadow-none">
                                                            <CardHeader className="bg-light py-2 px-3">
                                                                <div className="d-flex justify-content-between align-items-center">
                                                                    <div>
                                                                        <strong className="text-dark fs-13">{layer.layer_name}</strong>
                                                                        <Badge bg="secondary" className="ms-2 fs-10">{layer.layer_type}</Badge>
                                                                    </div>
                                                                    <Badge bg={getStatusBadge(layer.layer_status)} className="fs-11">
                                                                        {layer.layer_status}
                                                                    </Badge>
                                                                </div>
                                                                <small className="text-muted fs-11">{layer.department} • {layer.location}</small>
                                                            </CardHeader>
                                                            <CardBody className="p-2">
                                                                {layer.all_signatories && layer.all_signatories.length > 0 ? (
                                                                    <Table size="sm" className="mb-0 text-dark small" responsive>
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
                                                                            {layer.all_signatories.map((sig, sIdx) => (
                                                                                <tr key={sIdx}>
                                                                                    <td>
                                                                                        <div>
                                                                                            <span className="fw-semibold">{sig.employee_name}</span>
                                                                                            <small className="text-muted d-block" style={{ fontSize: '10px' }}>ID: {sig.employee_id}</small>
                                                                                        </div>
                                                                                    </td>
                                                                                    <td>{sig.designation}</td>
                                                                                    <td>
                                                                                        <Badge bg={getStatusBadge(sig.status)} className="fs-10">{sig.status}</Badge>
                                                                                        {sig.is_auto_approved && <Badge bg="info" className="ms-1 fs-9">Auto</Badge>}
                                                                                        {sig.is_auto_rejected && <Badge bg="warning" className="ms-1 fs-9">Auto</Badge>}
                                                                                    </td>
                                                                                    <td>{sig.action_date ? formatDate(sig.action_date) : '-'}</td>
                                                                                    <td>{sig.comments || '-'}</td>
                                                                                </tr>
                                                                            ))}
                                                                        </tbody>
                                                                    </Table>
                                                                ) : (
                                                                    <div className="text-center text-muted py-2 small">No signatories assigned</div>
                                                                )}
                                                            </CardBody>
                                                        </Card>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* History/Balance Sections */}
                                    {record && record.leave_history && (
                                        <div className="animate__animated animate__fadeIn">
                                            {/* Leave Balance Section */}
                                            {record.leave_history.employee_leave_balance && record.leave_history.employee_leave_balance.length > 0 && (
                                                <div className="mb-3 border rounded shadow-sm overflow-hidden">
                                                    <div
                                                        className="bg-light p-3 d-flex justify-content-between align-items-center cursor-pointer border-bottom"
                                                        onClick={() => toggleLeaveHistorySection('employeeLeaveBalance')}
                                                        style={{ cursor: 'pointer' }}
                                                    >
                                                        <span className="fw-bold text-dark d-flex align-items-center gap-2">
                                                            <IconifyIcon icon="solar:wallet-bold" className="text-primary fs-18" />
                                                            Available Leave Balances
                                                        </span>
                                                        <IconifyIcon icon={showLeaveHistory.employeeLeaveBalance ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"} />
                                                    </div>
                                                    {showLeaveHistory.employeeLeaveBalance && (
                                                        <div className="p-3 bg-white">
                                                            <Table striped bordered hover size="sm" className="mb-0 small" responsive>
                                                                <thead>
                                                                    <tr>
                                                                        <th>Leave Type</th>
                                                                        <th>Available</th>
                                                                        <th>Used</th>
                                                                        <th>Carry Forward</th>
                                                                        <th>Total Limit</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {record.leave_history.employee_leave_balance.map((balance, idx) => (
                                                                        <tr key={idx}>
                                                                            <td className="fw-semibold">{balance.leave_type}</td>
                                                                            <td><Badge bg="success">{balance.available_balance} Days</Badge></td>
                                                                            <td><Badge bg="warning">{balance.total_used_days} Days</Badge></td>
                                                                            <td>{balance.carry_forward_balance} Days</td>
                                                                            <td>{balance.leave_balance} Days</td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* History Logs */}
                                            {record.leave_history.all_employee_leaves && record.leave_history.all_employee_leaves.length > 0 && (
                                                <div className="border rounded shadow-sm overflow-hidden">
                                                    <div
                                                        className="bg-light p-3 d-flex justify-content-between align-items-center cursor-pointer border-bottom"
                                                        onClick={() => toggleLeaveHistorySection('allEmployeeLeaves')}
                                                        style={{ cursor: 'pointer' }}
                                                    >
                                                        <span className="fw-bold text-dark d-flex align-items-center gap-2">
                                                            <IconifyIcon icon="solar:calendar-bold" className="text-warning fs-18" />
                                                            Past Leave Ledger History ({record.leave_history.all_employee_leaves.length})
                                                        </span>
                                                        <IconifyIcon icon={showLeaveHistory.allEmployeeLeaves ? "solar:alt-arrow-up-bold" : "solar:alt-arrow-down-bold"} />
                                                    </div>
                                                    {showLeaveHistory.allEmployeeLeaves && (
                                                        <div className="p-3 bg-white">
                                                            <Table striped bordered hover size="sm" className="mb-0 small text-dark" responsive>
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
                                                                    {record.leave_history.all_employee_leaves.map((leave, idx) => (
                                                                        <tr key={idx}>
                                                                            <td>{formatDate(leave.leave_start_date)}</td>
                                                                            <td>{formatDate(leave.leave_end_date)}</td>
                                                                            <td className="fw-bold">{leave.leave_days}</td>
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
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Confirmation Modals */}
                <Modal show={Boolean(confirmAction)} onHide={() => { setConfirmAction(null); setRejectReason(''); }} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="d-flex align-items-center">
                            <IconifyIcon
                                icon={confirmAction?.type === 'approve' ? "solar:check-circle-broken" :
                                    confirmAction?.type === 'reject' ? "solar:close-circle-broken" : "solar:trash-bin-trash-broken"}
                                className={`me-2 fs-24 text-${confirmAction?.type === 'approve' ? 'success' : 'danger'}`}
                            />
                            {confirmAction?.type === 'approve' && 'Approve Leave Request'}
                            {confirmAction?.type === 'reject' && 'Reject Leave Request'}
                            {confirmAction?.type === 'delete' && 'Delete Leave Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <p>
                            Are you sure you want to <strong>{confirmAction?.type}</strong> this leave request for {record?.employee_name} (ID: {record?.employee})?
                        </p>
                        {confirmAction?.type === 'reject' && (
                            <Form.Group className="mt-3">
                                <Form.Label className="fw-bold text-dark fs-12">Rejection Reason / Comments <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="Enter rejection reason..."
                                    required
                                />
                            </Form.Group>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="light" onClick={() => { setConfirmAction(null); setRejectReason(''); }} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant={confirmAction?.type === 'approve' ? 'success' : 'danger'}
                            onClick={handleConfirmSubmit}
                            disabled={submitting || (confirmAction?.type === 'reject' && !rejectReason.trim())}
                        >
                            {submitting ? 'Processing...' : `Confirm ${confirmAction?.type}`}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </div>
        </PageAccessGuard>
    );
};

export default HRLeaveRequestDetailsPage;
