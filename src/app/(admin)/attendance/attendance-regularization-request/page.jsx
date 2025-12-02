'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Tab, Tabs, Dropdown, ProgressBar,
    Table, Spinner, OverlayTrigger, Tooltip, ButtonGroup
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { useSearchParams, useRouter } from 'next/navigation';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const AttendanceRegularizationPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');
    const user_employee_id = localStorage.getItem('username');

    const [createModalAlert, setCreateModalAlert] = useState({ show: false, message: '', type: '' });

    // ✅ ATTENDANCE STATUS OPTIONS - matching backend choices
    const ATTENDANCE_STATUS_OPTIONS = [
        { value: 'present', label: 'Present' },
        { value: 'absent', label: 'Absent' },
        { value: 'late', label: 'Late' },
        { value: 'half day', label: 'Half Day' },
        { value: 'on leave', label: 'On Leave' },
        { value: 'exchanged leave', label: 'Exchanged Leave' }
    ];

    // ✅ PERMISSIONS: Hook for attendance-regularization permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('attendance-regularization-request', ['view', 'create', 'update', 'approve', 'reject', 'pending_request']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManagePendingRequests: hasPermission('pending_request'),
        canManage: hasAnyPermission(['approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'approve', 'reject', 'pending_request']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const searchParams = useSearchParams();
    const router = useRouter();
    const [singleRequestId, setSingleRequestId] = useState(null);
    const [isSingleRequestView, setIsSingleRequestView] = useState(false);

    // State Management
    const [pendingRequests, setPendingRequests] = useState([]);
    const [requestHistory, setRequestHistory] = useState([]);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const [locations, setLocations] = useState([]);
    const [selectedLocation, setSelectedLocation] = useState('');

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // View States
    const [activeTab, setActiveTab] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showAttendanceModal, setShowAttendanceModal] = useState(false);

    const [leavePolicies, setLeavePolicies] = useState([]);
    const [loadingLeavePolicies, setLoadingLeavePolicies] = useState(false);
    const [selectedLeavePolicy, setSelectedLeavePolicy] = useState('');
    const [leaveBalanceInfo, setLeaveBalanceInfo] = useState(null);

    // Form States
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [selectedAttendanceRecord, setSelectedAttendanceRecord] = useState(null);
    const [createFormData, setCreateFormData] = useState({
        attendance_record_id: '',
        employee_id: '',
        date: '',
        requested_check_in_time: '',
        requested_check_out_time: '',
        requested_status: '',
        reason: ''
    });
    const [editFormData, setEditFormData] = useState({
        requested_check_in_time: '',
        requested_check_out_time: '',
        requested_status: '',
        reason: ''
    });

    // ✅ UPDATED: Enhanced approval form data to include HR override fields
    const [approvalFormData, setApprovalFormData] = useState({
        action: '',
        reviewer_comments: '',
        // HR Override fields (only used when approving)
        approved_check_in_time: '',
        approved_check_out_time: '',
        approved_status: '',
        approved_leave_type: '' // NEW: Add this field
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Summary States
    const [summaryData, setSummaryData] = useState({
        total_pending: 0,
        total_approved: 0,
        total_rejected: 0,
        my_requests: 0
    });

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
                if (data.length > 0 && !selectedCompany) {
                    setSelectedCompany(data[0].id.toString());
                }
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedCompany]);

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
            // console.error('Error fetching locations:', error);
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
            // console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPendingRequests = useCallback(async () => {
        if (isSingleRequestView && singleRequestId) {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/${singleRequestId}/pending-request/`,
                    {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );

                if (response.ok) {
                    const data = await response.json();
                    // Convert single object to array for consistency
                    setPendingRequests(data.pending_request ? [data.pending_request] : []);
                    setSummaryData(prev => ({
                        ...prev,
                        total_pending: data.pending_request ? 1 : 0
                    }));
                } else {
                    // Handle 404 or other errors
                    setPendingRequests([]);
                    setSummaryData(prev => ({
                        ...prev,
                        total_pending: 0
                    }));
                }
            } catch (error) {
                showAlert('Failed to fetch request details', 'danger');
                setPendingRequests([]);
            }
            return;
        }

        // Keep existing code for normal view
        if (!selectedCompany) return;

        try {
            const params = new URLSearchParams({
                company_id: selectedCompany,
            });

            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (dateFrom) params.append('date_from', dateFrom);
            if (dateTo) params.append('date_to', dateTo);

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/pending-requests/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setPendingRequests(data.pending_requests || []);
                setSummaryData(prev => ({
                    ...prev,
                    total_pending: data.total_pending_requests || 0
                }));
            }
        } catch (error) {
            showAlert('Failed to fetch pending requests', 'danger');
        }
    }, [isSingleRequestView, singleRequestId, selectedCompany, selectedDepartment, dateFrom, dateTo, API_BASE_URL, API_TOKEN]);

    const fetchRequestHistory = useCallback(async () => {
        try {
            const params = new URLSearchParams();

            if (selectedStatus) params.append('status', selectedStatus);
            if (dateFrom) params.append('date_from', dateFrom);
            if (dateTo) params.append('date_to', dateTo);

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/request-history/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setRequestHistory(data.request_history || []);

                const approved = data.request_history.filter(req => req.status === 'approved').length;
                const rejected = data.request_history.filter(req => req.status === 'rejected').length;

                setSummaryData(prev => ({
                    ...prev,
                    total_approved: approved,
                    total_rejected: rejected
                }));
            }
        } catch (error) {
            showAlert('Failed to fetch request history', 'danger');
        }
    }, [selectedStatus, dateFrom, dateTo, API_BASE_URL, API_TOKEN]);

    const fetchLeavePolicies = useCallback(async (employeeId) => {
        if (!employeeId || !selectedCompany) return;

        try {
            setLoadingLeavePolicies(true);
            const params = new URLSearchParams({
                employee_id: employeeId,
                company_id: selectedCompany
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/policies/fetch-all/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(data || []);
                return data || [];
            } else {
                showAlert('Failed to fetch leave policies', 'warning');
                return [];
            }
        } catch (error) {
            showAlert('Error loading leave policies', 'danger');
            return [];
        } finally {
            setLoadingLeavePolicies(false);
        }
    }, [selectedCompany, API_BASE_URL, API_TOKEN]);


    const fetchLeaveBalance = useCallback(async (employeeId, leavePolicyId) => {
        if (!employeeId || !leavePolicyId) return;

        try {
            const params = new URLSearchParams({
                employee_id: employeeId,
                policy_id: leavePolicyId,
                year: new Date().getFullYear()
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/balances/fetch-all/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                if (data && data.length > 0) {
                    setLeaveBalanceInfo(data[0]);
                } else {
                    setLeaveBalanceInfo(null);
                }
            }
        } catch (error) {
            console.error('Error fetching leave balance:', error);
            setLeaveBalanceInfo(null);
        }
    }, [API_BASE_URL, API_TOKEN]);


    const fetchAttendanceRecordsForRegularization = useCallback(async () => {
        if (!selectedCompany || !selectedDate) return;

        try {
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/list-by-date/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                const regularizableRecords = data.attendance_records;
                setAttendanceRecords(regularizableRecords);
            }
        } catch (error) {
            showAlert('Failed to fetch attendance records', 'danger');
        }
    }, [selectedCompany, selectedDate, API_BASE_URL, API_TOKEN]);

    // API Functions
    const fetchInitialData = useCallback(async () => {
        try {
            await Promise.all([
                fetchCompanies(),
                fetchLocations(),
                fetchDepartments()
            ]);
        } catch (error) {
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchLocations, fetchDepartments]);

    // ✅ PERMISSIONS: Modified initial data loading with permission check
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setSingleRequestId(id);
            setIsSingleRequestView(true);
            setActiveTab('pending');
        } else {
            setSingleRequestId(null);
            setIsSingleRequestView(false);
        }
    }, [searchParams]);

    useEffect(() => {
        if (uiPermissions.canView) {
            if (isSingleRequestView && singleRequestId) {
                // Fetch single request
                fetchPendingRequests();
            } else if (selectedCompany && uiPermissions.canManagePendingRequests) {
                // Fetch all pending requests
                fetchPendingRequests();
            }

            // Always fetch request history when not in single view
            if (!isSingleRequestView) {
                fetchRequestHistory();
            }
        }
    }, [
        isSingleRequestView,
        singleRequestId,
        selectedCompany,
        selectedLocation,
        selectedDepartment,
        dateFrom,
        dateTo,
        uiPermissions.canView,
        uiPermissions.canManagePendingRequests,
        fetchPendingRequests,
        fetchRequestHistory
    ]);

    useEffect(() => {
        if (activeTab === 'create' && selectedCompany && uiPermissions.canCreate) {
            fetchAttendanceRecordsForRegularization();
        }
    }, [activeTab, selectedCompany, selectedDate, uiPermissions.canCreate, fetchAttendanceRecordsForRegularization]);

    useEffect(() => {
        // Set default tab based on permissions after permissions are loaded
        if (!permissionsLoading && uiPermissions.canView) {
            if (activeTab === 'pending' && !uiPermissions.canManagePendingRequests) {
                // If currently on pending tab but no permission, switch to history
                setActiveTab('history');
            } else if (!activeTab) {
                // Set initial tab - prefer pending if available, otherwise history
                setActiveTab(uiPermissions.canManagePendingRequests ? 'pending' : 'history');
            }
        }
    }, [permissionsLoading, uiPermissions.canView, uiPermissions.canManagePendingRequests, activeTab]);


    // Auto-fetch leave policies when creating request with "on leave" status
    useEffect(() => {
        if (createFormData.requested_status === 'on leave' && selectedAttendanceRecord) {
            fetchLeavePolicies(selectedAttendanceRecord.employee);
        }
    }, [createFormData.requested_status, selectedAttendanceRecord, fetchLeavePolicies]);

    // Auto-fetch leave balance when leave policy is selected in create modal
    useEffect(() => {
        if (selectedLeavePolicy && selectedAttendanceRecord && createFormData.requested_status === 'on leave') {
            fetchLeaveBalance(selectedAttendanceRecord.employee, selectedLeavePolicy);
        }
    }, [selectedLeavePolicy, selectedAttendanceRecord, createFormData.requested_status, fetchLeaveBalance]);

    // Auto-fetch leave policies when editing request with "on leave" status
    useEffect(() => {
        if (editFormData.requested_status === 'on leave' && selectedRequest) {
            fetchLeavePolicies(selectedRequest.employee);
            // Set existing leave policy if available
            if (selectedRequest.requested_leave_type) {
                setSelectedLeavePolicy(selectedRequest.requested_leave_type.id);
            }
        }
    }, [editFormData.requested_status, selectedRequest, fetchLeavePolicies]);

    // Auto-fetch leave policies for HR approval override
    useEffect(() => {
        if (showApprovalModal && selectedRequest &&
            (approvalFormData.approved_status === 'on leave' || selectedRequest.requested_status === 'on leave')) {
            fetchLeavePolicies(selectedRequest.employee);

            // Set existing leave policy for HR override initialization
            if (selectedRequest.requested_leave_type && !approvalFormData.approved_leave_type) {
                setApprovalFormData(prev => ({
                    ...prev,
                    approved_leave_type: selectedRequest.requested_leave_type.id
                }));
            }
        }
    }, [showApprovalModal, selectedRequest, approvalFormData.approved_status, approvalFormData.approved_leave_type, fetchLeavePolicies]);

    const formatDateTimeForInput = (isoString) => {
        if (!isoString) return '';
        try {
            let date;
            // Handle both ISO format and YYYY-MM-DD HH:MM:SS format
            if (isoString.includes('T')) {
                date = new Date(isoString);
            } else {
                // Convert YYYY-MM-DD HH:MM:SS to datetime-local format
                date = new Date(isoString.replace(' ', 'T'));
            }

            if (isNaN(date.getTime())) return '';

            // Format for datetime-local input (YYYY-MM-DDTHH:MM)
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day}T${hours}:${minutes}`;
        } catch {
            return '';
        }
    };

    const formatDateTimeForAPI = (dateTimeLocalString) => {
        if (!dateTimeLocalString) return '';
        try {
            // Convert datetime-local string to "YYYY-MM-DD HH:MM:SS" format
            const date = new Date(dateTimeLocalString);
            if (isNaN(date.getTime())) return '';

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const seconds = String(date.getSeconds()).padStart(2, '0');

            return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
        } catch {
            return '';
        }
    };

    const extractDateFromDateTime = (dateTimeString) => {
        if (!dateTimeString) return '';
        try {
            let date;
            if (dateTimeString.includes('T')) {
                date = new Date(dateTimeString);
            } else {
                // Handle YYYY-MM-DD HH:MM:SS format
                date = new Date(dateTimeString.replace(' ', 'T'));
            }

            if (isNaN(date.getTime())) return '';
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        } catch {
            return '';
        }
    };

    const createDateTimeWithDate = (targetDate, time = '09:00') => {
        if (!targetDate) return '';
        try {
            // Create datetime string in "YYYY-MM-DD HH:MM:SS" format for API
            return `${targetDate} ${time}:00`;
        } catch {
            return '';
        }
    };

    const formatAttendanceDateTime = (isoDateTimeString) => {
        if (!isoDateTimeString) return '--';
        try {
            const date = new Date(isoDateTimeString);
            if (isNaN(date.getTime())) return '--';
            return date.toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } catch (error) {
            return '--';
        }
    };

    const safeCompare = (value, compareWith) => {
        if (value === null || value === undefined) return false;
        return value.toString() === compareWith.toString();
    };

    useEffect(() => {
        if (selectedCompany) {
            // Reset dependent filters when company changes
            setSelectedLocation('');
            setSelectedDepartment('');
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (selectedLocation) {
            // Reset department when location changes
            setSelectedDepartment('');
        }
    }, [selectedLocation]);

    const formatAttendanceTime = (isoDateTimeString) => {
        if (!isoDateTimeString) return '--:--';
        try {
            const date = new Date(isoDateTimeString);
            if (isNaN(date.getTime())) return '--:--'; // Check if date is valid
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch (error) {
            return '--:--';
        }
    };

    // Helper function to show alert in create modal
    const showCreateModalAlert = (message, type) => {
        setCreateModalAlert({ show: true, message, type });
        setTimeout(() => setCreateModalAlert({ show: false, message: '', type: '' }), 5000);
    };

    const createRegularizationRequest = async () => {
        if (!uiPermissions.canCreate) {
            showCreateModalAlert('You do not have permission to create regularization requests', 'warning');
            return;
        }

        try {
            setActionLoading(true);
            setCreateModalAlert({ show: false, message: '', type: '' });

            // Format the data properly before sending
            const formattedData = {
                ...createFormData,
                requested_check_in_time: createFormData.requested_check_in_time ?
                    formatDateTimeForAPI(createFormData.requested_check_in_time) : null,
                requested_check_out_time: createFormData.requested_check_out_time ?
                    formatDateTimeForAPI(createFormData.requested_check_out_time) : null,
                date: createFormData.date || selectedDate
            };

            // Add leave_type if "on leave" is selected
            if (createFormData.requested_status === 'on leave' && selectedLeavePolicy) {
                formattedData.leave_type = selectedLeavePolicy;
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/request-regularization/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formattedData)
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert('Regularization request created successfully', 'success');
                setShowCreateModal(false);
                resetCreateForm();
                await fetchPendingRequests();
                await fetchRequestHistory();
            } else {
                const errorData = await response.json();
                const errorMessage = errorData.detail || errorData.message || 'Failed to create request';
                showCreateModalAlert(errorMessage, 'danger');
            }
        } catch (error) {
            showCreateModalAlert(error.message || 'An unexpected error occurred', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const updateRegularizationRequest = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update regularization requests', 'warning');
            return;
        }

        try {
            setActionLoading(true);

            // Format the data properly before sending
            const formattedData = {
                requested_check_in_time: editFormData.requested_check_in_time ?
                    formatDateTimeForAPI(editFormData.requested_check_in_time) : null,
                requested_check_out_time: editFormData.requested_check_out_time ?
                    formatDateTimeForAPI(editFormData.requested_check_out_time) : null,
                requested_status: editFormData.requested_status || null,
                reason: editFormData.reason
            };

            // Add leave_type if "on leave" is selected
            if (editFormData.requested_status === 'on leave' && selectedLeavePolicy) {
                formattedData.leave_type = selectedLeavePolicy;
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/${selectedRequest.id}/update-request/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formattedData)
                }
            );

            if (response.ok) {
                showAlert('Request updated successfully', 'success');
                setShowEditModal(false);
                resetEditForm();
                await fetchPendingRequests();
                await fetchRequestHistory();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to update request');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // ✅ UPDATED: Enhanced approval function with HR override support
    const approveOrRejectRequest = async () => {
        const isApprove = approvalFormData.action === 'approved';

        if (isApprove && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve regularization requests', 'warning');
            return;
        }

        if (!isApprove && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject regularization requests', 'warning');
            return;
        }

        try {
            setActionLoading(true);

            // Build the request payload
            const payload = {
                action: approvalFormData.action,
                reviewer_comments: approvalFormData.reviewer_comments
            };

            // Include HR override fields only if approving and values are provided
            if (isApprove) {
                if (approvalFormData.approved_check_in_time) {
                    payload.approved_check_in_time = formatDateTimeForAPI(approvalFormData.approved_check_in_time);
                }
                if (approvalFormData.approved_check_out_time) {
                    payload.approved_check_out_time = formatDateTimeForAPI(approvalFormData.approved_check_out_time);
                }
                if (approvalFormData.approved_status) {
                    payload.approved_status = approvalFormData.approved_status;
                }
                // Add HR leave policy override
                if (approvalFormData.approved_leave_type) {
                    payload.leave_type = approvalFormData.approved_leave_type;
                }
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-regularization-requests/${selectedRequest.id}/approve-regularization/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload)
                }
            );

            if (response.ok) {
                const data = await response.json();

                let successMessage = data.message;
                if (data.hr_modifications && data.action_taken === 'approved') {
                    const overrides = data.hr_modifications.hr_overrides_applied;
                    const overrideList = [];
                    if (overrides.check_in_time) overrideList.push('check-in time');
                    if (overrides.check_out_time) overrideList.push('check-out time');
                    if (overrides.status) overrideList.push('status');
                    if (overrides.leave_deduction_applied) overrideList.push('leave type');

                    if (overrideList.length > 0) {
                        successMessage += ` HR modified: ${overrideList.join(', ')}.`;
                    }
                }

                showAlert(successMessage, 'success');
                setShowApprovalModal(false);
                resetApprovalForm();
                await fetchPendingRequests();
                await fetchRequestHistory();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to process request');
            }
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetCreateForm = () => {
        setCreateFormData({
            attendance_record_id: '',
            employee_id: '',
            date: '',
            requested_check_in_time: '',
            requested_check_out_time: '',
            requested_status: '',
            reason: ''
        });
        setSelectedLeavePolicy('');
        setLeaveBalanceInfo(null);
        setCreateModalAlert({ show: false, message: '', type: '' });
    };
    const resetEditForm = () => {
        setEditFormData({
            requested_check_in_time: '',
            requested_check_out_time: '',
            requested_status: '',
            reason: ''
        });
        setSelectedLeavePolicy('');
        setLeaveBalanceInfo(null);
    };

    // ✅ UPDATED: Enhanced reset approval form
    const resetApprovalForm = () => {
        setApprovalFormData({
            action: '',
            reviewer_comments: '',
            approved_check_in_time: '',
            approved_check_out_time: '',
            approved_status: '',
            approved_leave_type: ''
        });
        setSelectedLeavePolicy('');
        setLeaveBalanceInfo(null);
    };

    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) return '--';
        try {
            const date = new Date(dateTimeString);
            if (isNaN(date.getTime())) return '--';
            return date.toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch (error) {
            return '--';
        }
    };

    const format12Time = (timeString) => {
        if (!timeString) return '--';
        try {
            // Create a date object with today's date and the provided time
            const today = new Date().toISOString().split('T')[0];
            const dateTime = new Date(`${today}T${timeString}`);

            return dateTime.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } catch {
            return timeString;
        }
    };

    const formatTime = (timeString) => {
        if (!timeString) return '--:--';
        try {
            const date = new Date(`2000-01-01T${timeString}`);
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch {
            return timeString;
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger'
        };
        return colors[status] || 'secondary';
    };

    const getAttendanceStatusColor = (status) => {
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary',
            'exchanged leave': 'primary'
        };
        return colors[status] || 'light';
    };

    const getAttendanceStatusDisplay = (status) => {
        const statusOption = ATTENDANCE_STATUS_OPTIONS.find(option => option.value === status);
        return statusOption ? statusOption.label : status;
    };

    const handleCreateModalClose = () => {
        setShowCreateModal(false);
        resetCreateForm();
    };

    const handleCreateRequest = (attendanceRecord) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create regularization requests', 'warning');
            return;
        }

        setSelectedAttendanceRecord(attendanceRecord);

        const defaultCheckInTime = `${selectedDate}T09:00`;
        const defaultCheckOutTime = `${selectedDate}T18:00`;

        let checkInTime = defaultCheckInTime;
        let checkOutTime = defaultCheckOutTime;

        if (attendanceRecord.check_in_time) {
            const existingCheckInDate = extractDateFromDateTime(attendanceRecord.check_in_time);
            if (existingCheckInDate === selectedDate) {
                checkInTime = formatDateTimeForInput(attendanceRecord.check_in_time);
            }
        }

        if (attendanceRecord.check_out_time) {
            const existingCheckOutDate = extractDateFromDateTime(attendanceRecord.check_out_time);
            if (existingCheckOutDate === selectedDate) {
                checkOutTime = formatDateTimeForInput(attendanceRecord.check_out_time);
            }
        }

        setCreateFormData({
            attendance_record_id: attendanceRecord.id,
            employee_id: user_employee_id,
            date: selectedDate,
            requested_check_in_time: checkInTime,
            requested_check_out_time: checkOutTime,
            requested_status: 'present',
            reason: ''
        });

        setCreateModalAlert({ show: false, message: '', type: '' });
        setShowCreateModal(true);
    };

    const handleEditRequest = (request) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit regularization requests', 'warning');
            return;
        }

        setSelectedRequest(request);

        setEditFormData({
            requested_check_in_time: request.requested_check_in_time || '',
            requested_check_out_time: request.requested_check_out_time || '',
            requested_status: request.requested_status || '',
            reason: request.reason || ''
        });

        // NEW: Set leave policy if exists
        if (request.requested_status === 'on leave' && request.requested_leave_type) {
            setSelectedLeavePolicy(request.requested_leave_type.id);
            fetchLeaveBalance(request.employee, request.requested_leave_type.id);
        } else {
            setSelectedLeavePolicy('');
            setLeaveBalanceInfo(null);
        }

        setShowEditModal(true);
    };

    const validateDateTimeConsistency = (formData) => {
        if (!formData.date) return false;

        if (formData.requested_check_in_time) {
            const checkInDate = extractDateFromDateTime(formData.requested_check_in_time);
            if (checkInDate && checkInDate !== formData.date) {
                return false;
            }
        }

        if (formData.requested_check_out_time) {
            const checkOutDate = extractDateFromDateTime(formData.requested_check_out_time);
            if (checkOutDate && checkOutDate !== formData.date) {
                return false;
            }
        }

        return true;
    };

    const handleApprovalAction = (request, action) => {
        const isApprove = action === 'approved';

        if (isApprove && !uiPermissions.canApprove) {
            showAlert('You do not have permission to approve regularization requests', 'warning');
            return;
        }

        if (!isApprove && !uiPermissions.canReject) {
            showAlert('You do not have permission to reject regularization requests', 'warning');
            return;
        }

        setSelectedRequest(request);

        // Initialize approval form with HR override fields
        setApprovalFormData({
            action: action,
            reviewer_comments: '',
            // Initialize HR override fields with originally requested values
            approved_check_in_time: isApprove ? formatDateTimeForInput(request.requested_check_in_time) : '',
            approved_check_out_time: isApprove ? formatDateTimeForInput(request.requested_check_out_time) : '',
            approved_status: isApprove ? (request.requested_status || '') : '',
            approved_leave_type: isApprove && request.requested_leave_type ? request.requested_leave_type.id : '' // NEW: Initialize leave type
        });

        // NEW: Set leave policy state for HR override
        if (isApprove && request.requested_leave_type) {
            setSelectedLeavePolicy(request.requested_leave_type.id);
            fetchLeaveBalance(request.employee, request.requested_leave_type.id);
        }

        setShowApprovalModal(true);
    };

    const handleViewDetails = (request) => {
        setSelectedRequest(request);
        setShowDetailsModal(true);
    };

    const handleCreateTabClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create regularization requests', 'warning');
            return;
        }
        setActiveTab('create');
    };

    // Filter Logic
    const filteredPendingRequests = useMemo(() => {
        return pendingRequests.filter(request => {
            const matchesSearch = searchTerm === '' ||
                request.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                request.employee.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [pendingRequests, searchTerm]);

    const filteredRequestHistory = useMemo(() => {
        return requestHistory.filter(request => {
            const matchesSearch = searchTerm === '' ||
                request.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                request.employee.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [requestHistory, searchTerm]);

    // Pagination Logic
    const getCurrentData = () => {
        const data = activeTab === 'pending' ? filteredPendingRequests : filteredRequestHistory;
        const totalPages = Math.ceil(data.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentItems = data.slice(startIndex, endIndex);

        return { currentItems, totalPages, totalItems: data.length, startIndex, endIndex };
    };

    const { currentItems, totalPages, totalItems, startIndex, endIndex } = getCurrentData();

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Regularization Requests" />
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
                <PageTitle subName="Attendance Management" title="Regularization Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading regularization requests...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="attendance-regularization-request" requiredAction="view">
            <>
                <PageTitle subName="Attendance Management" title="Regularization Requests" />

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

                {/* Summary Cards */}
                {!isSingleRequestView && (
                    <Row className="mb-4">
                        <Col xl={3} md={6}>
                            <Card className="bg-warning bg-opacity-10 border-warning">
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="avatar-sm bg-warning rounded-circle d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                                        </div>
                                        <div>
                                            <h4 className="mb-0">{summaryData.total_pending}</h4>
                                            <p className="text-muted mb-0">Pending Requests</p>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col xl={3} md={6}>
                            <Card className="bg-success bg-opacity-10 border-success">
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="avatar-sm bg-success rounded-circle d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-18" />
                                        </div>
                                        <div>
                                            <h4 className="mb-0">{summaryData.total_approved}</h4>
                                            <p className="text-muted mb-0">Approved</p>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col xl={3} md={6}>
                            <Card className="bg-danger bg-opacity-10 border-danger">
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="avatar-sm bg-danger rounded-circle d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:close-circle-broken" className="text-white fs-18" />
                                        </div>
                                        <div>
                                            <h4 className="mb-0">{summaryData.total_rejected}</h4>
                                            <p className="text-muted mb-0">Rejected</p>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col xl={3} md={6}>
                            <Card className="bg-info bg-opacity-10 border-info">
                                <CardBody>
                                    <div className="d-flex align-items-center">
                                        <div className="avatar-sm bg-info rounded-circle d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-white fs-18" />
                                        </div>
                                        <div>
                                            <h4 className="mb-0">{summaryData.total_pending + summaryData.total_approved + summaryData.total_rejected}</h4>
                                            <p className="text-muted mb-0">Total Requests</p>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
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
                                        Attendance Regularization
                                    </CardTitle>
                                </div>

                                {/* Filters */}
                                {!isSingleRequestView && (
                                    <Row className="g-3 mb-3">
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">Company</Form.Label>
                                                <Form.Select
                                                    value={selectedCompany}
                                                    onChange={(e) => {
                                                        setSelectedCompany(e.target.value);
                                                        setSelectedLocation('');
                                                        setSelectedDepartment('');
                                                    }}
                                                >
                                                    <option value="">Select Company</option>
                                                    {companies.map(company => (
                                                        <option key={company.id} value={company.id}>
                                                            {company.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">Location</Form.Label>
                                                <Form.Select
                                                    value={selectedLocation}
                                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                                    disabled={!selectedCompany}
                                                >
                                                    <option value="">All Locations</option>
                                                    {locations
                                                        .filter(location => !selectedCompany || safeCompare(location.company, selectedCompany))
                                                        .map(location => (
                                                            <option key={location.id} value={location.id}>
                                                                {location.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">Department</Form.Label>
                                                <Form.Select
                                                    value={selectedDepartment}
                                                    onChange={(e) => setSelectedDepartment(e.target.value)}
                                                    disabled={!selectedCompany && !selectedLocation}
                                                >
                                                    <option value="">All Departments</option>
                                                    {departments
                                                        .filter(dept => {
                                                            if (!selectedCompany && !selectedLocation) return false;

                                                            const belongsToCompany = safeCompare(dept.company, selectedCompany);

                                                            if (selectedLocation) {
                                                                const belongsToLocation = safeCompare(dept.location, selectedLocation);
                                                                return belongsToCompany && belongsToLocation;
                                                            }

                                                            return belongsToCompany;
                                                        })
                                                        .map(dept => (
                                                            <option key={dept.id} value={dept.id}>
                                                                {dept.name}
                                                            </option>
                                                        ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">From Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={dateFrom}
                                                    onChange={(e) => setDateFrom(e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">To Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={dateTo}
                                                    onChange={(e) => setDateTo(e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label className="small">Search</Form.Label>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search by name or ID..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                )}

                                {/* Add this after the Filters Row and before Tabs */}
                                {isSingleRequestView && (
                                    <div className="mb-3">
                                        <Button
                                            variant="outline-primary"
                                            onClick={() => router.push('/attendance/attendance-regularization-request')}
                                        >
                                            <IconifyIcon icon="solar:list-broken" className="me-1" />
                                            See All Pending Requests
                                        </Button>
                                    </div>
                                )}

                                {/* Tabs */}
                                {!isSingleRequestView ? (
                                    <Tabs
                                        activeKey={activeTab}
                                        onSelect={(key) => {
                                            if (key === 'pending' && !uiPermissions.canManagePendingRequests) {
                                                setActiveTab('history');
                                                setCurrentPage(1);
                                                return;
                                            }
                                            if (key === 'create' && !uiPermissions.canCreate) {
                                                showAlert('You do not have permission to create regularization requests', 'warning');
                                                return;
                                            }
                                            setActiveTab(key);
                                            setCurrentPage(1);
                                        }}
                                        className="mb-3"
                                    >
                                        {uiPermissions.canManagePendingRequests && (
                                            <Tab
                                                eventKey="pending"
                                                title={
                                                    <span>
                                                        <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                                                        Pending Requests ({summaryData.total_pending})
                                                    </span>
                                                }
                                            />
                                        )}
                                        <Tab
                                            eventKey="history"
                                            title={
                                                <span>
                                                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                                                    My Request History
                                                </span>
                                            }
                                        />
                                        {uiPermissions.canCreate && (
                                            <Tab
                                                eventKey="create"
                                                title={
                                                    <span>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Request
                                                    </span>
                                                }
                                            />
                                        )}
                                    </Tabs>
                                ) : (
                                    <div className="mb-3">
                                        <h5>
                                            <Badge bg="info" className="me-2">Single Request View</Badge>
                                        </h5>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {activeTab === 'create' && !isSingleRequestView ? (
                                    <div className="p-4">
                                        <div className="mb-4">
                                            <h5>Select Date to Create Regularization Request</h5>
                                            <p className="text-muted">Choose a date to view attendance records that need regularization</p>

                                            <Row className="g-3">
                                                <Col md={3}>
                                                    <Form.Group>
                                                        <Form.Label>Date</Form.Label>
                                                        <Form.Control
                                                            type="date"
                                                            value={selectedDate}
                                                            onChange={(e) => setSelectedDate(e.target.value)}
                                                            max={new Date().toISOString().split('T')[0]}
                                                        />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={9} className="d-flex align-items-end">
                                                    <Button
                                                        variant="primary"
                                                        onClick={fetchAttendanceRecordsForRegularization}
                                                        disabled={!selectedDate || !selectedCompany}
                                                    >
                                                        <IconifyIcon icon="solar:search-broken" className="me-1" />
                                                        Load Attendance Records
                                                    </Button>
                                                </Col>
                                            </Row>
                                        </div>

                                        {attendanceRecords.length > 0 ? (
                                            <div>
                                                <h6>Attendance Records Available for Regularization</h6>
                                                <div className="table-responsive">
                                                    <Table className="align-middle text-nowrap table-hover mb-0">
                                                        <thead className="bg-light-subtle">
                                                            <tr>
                                                                <th>Employee</th>
                                                                <th>Check In</th>
                                                                <th>Check Out</th>
                                                                <th>Status</th>
                                                                <th>Work Hours</th>
                                                                <th>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {attendanceRecords.map((record, idx) => (
                                                                <tr key={record.id}>
                                                                    <td>
                                                                        <div className="d-flex align-items-center">
                                                                            <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                                <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                            </div>
                                                                            <div>
                                                                                <span className="fw-medium">{record.employee_name || 'Unknown'}</span>
                                                                                <br />
                                                                                <small className="text-muted">ID: {record.employee || 'N/A'}</small>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex align-items-center">
                                                                            <IconifyIcon icon="solar:login-2-broken" className="text-success me-1" />
                                                                            <span className={!record.check_in_time ? 'text-danger' : ''}>
                                                                                {formatAttendanceDateTime(record.check_in_time)}
                                                                            </span>
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex align-items-center">
                                                                            <IconifyIcon icon="solar:logout-2-broken" className="text-danger me-1" />
                                                                            <span className={!record.check_out_time ? 'text-danger' : ''}>
                                                                                {formatAttendanceDateTime(record.check_out_time)}
                                                                            </span>
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg={getAttendanceStatusColor(record.status)} className="fs-12">
                                                                            {record.status || 'unknown'}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <Badge bg="info" className="fs-12">
                                                                            {record.workhours ? `${parseFloat(record.workhours).toFixed(1)}h` : '--'}
                                                                        </Badge>
                                                                    </td>
                                                                    <td>
                                                                        <Button
                                                                            variant="primary"
                                                                            size="sm"
                                                                            onClick={() => handleCreateRequest(record)}
                                                                        >
                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                            Request Regularization
                                                                        </Button>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            </div>
                                        ) : selectedDate && selectedCompany ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                                                <h5 className="text-muted">No Records Need Regularization</h5>
                                                <p className="text-muted">All attendance records for {selectedDate} are already complete or regularized.</p>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">Select Date and Company</h5>
                                                <p className="text-muted">Please select a date and company to view attendance records.</p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        {currentItems.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">
                                                    {isSingleRequestView ? 'Request Not Found' : (activeTab === 'pending' ? 'No Pending Requests' : 'No Request History')}
                                                </h5>
                                                <p className="text-muted mb-3">
                                                    {isSingleRequestView
                                                        ? "The request you're looking for doesn't exist or has been processed"
                                                        : (activeTab === 'pending'
                                                            ? "All requests have been processed"
                                                            : "No regularization requests found"
                                                        )
                                                    }
                                                </p>
                                                {isSingleRequestView && (
                                                    <Button
                                                        variant="primary"
                                                        onClick={() => router.push('/attendance/attendance-regularization-request')}
                                                    >
                                                        <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                        View All Requests
                                                    </Button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <Table className="align-middle text-nowrap table-hover mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th style={{ width: '50px' }}>#</th>
                                                            <th>Employee</th>
                                                            <th>Date</th>
                                                            <th>Requested Times</th>
                                                            <th>Requested Status</th>
                                                            <th>Current Times</th>
                                                            <th>Status</th>
                                                            <th>Created</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {currentItems.map((request, idx) => (
                                                            <tr key={request.id}>
                                                                <td>{startIndex + idx + 1}</td>
                                                                <td>
                                                                    <div className="d-flex align-items-center">
                                                                        <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                        </div>
                                                                        <div>
                                                                            <span className="fw-medium">{request.employee_name}</span>
                                                                            <br />
                                                                            <small className="text-muted">ID: {request.employee}</small>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <span className="fw-medium">{request.date}</span>
                                                                        <br />
                                                                        <small className="text-muted">
                                                                            {new Date(request.date).toLocaleDateString('en-US', { weekday: 'short' })}
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="text-success">
                                                                        <small>
                                                                            <IconifyIcon icon="solar:login-2-broken" className="me-1" />
                                                                            {formatDateTime(request.requested_check_in_time)}
                                                                        </small>
                                                                        <br />
                                                                        <small>
                                                                            <IconifyIcon icon="solar:logout-2-broken" className="me-1" />
                                                                            {formatDateTime(request.requested_check_out_time)}
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    {request.requested_status ? (
                                                                        <Badge bg={getAttendanceStatusColor(request.requested_status)} className="fs-12">
                                                                            {getAttendanceStatusDisplay(request.requested_status)}
                                                                        </Badge>
                                                                    ) : (
                                                                        <span className="text-muted small">--</span>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    <div className="text-muted">
                                                                        <small>
                                                                            <IconifyIcon icon="solar:login-2-broken" className="me-1" />
                                                                            {request?.check_in_time ?
                                                                                format12Time(request.check_in_time) : '--'
                                                                            }
                                                                        </small>
                                                                        <br />
                                                                        <small>
                                                                            <IconifyIcon icon="solar:logout-2-broken" className="me-1" />
                                                                            {request?.check_out_time ?
                                                                                format12Time(request.check_out_time) : '--'
                                                                            }
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={getStatusColor(request.status)} className="fs-12">
                                                                        {request.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <small className="text-muted">
                                                                        {formatDateTime(request.created_at)}
                                                                    </small>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        <OverlayTrigger
                                                                            placement="top"
                                                                            overlay={<Tooltip>View Details</Tooltip>}
                                                                        >
                                                                            <Button
                                                                                variant="soft-info"
                                                                                onClick={() => handleViewDetails(request)}
                                                                            >
                                                                                <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                            </Button>
                                                                        </OverlayTrigger>

                                                                        {/* Show actions for pending requests in both pending tab and single request view */}
                                                                        {((activeTab === 'pending' || isSingleRequestView) && request.status === 'pending') && (
                                                                            <>
                                                                                {uiPermissions.canUpdate && (
                                                                                    <OverlayTrigger
                                                                                        placement="top"
                                                                                        overlay={<Tooltip>Edit Request</Tooltip>}
                                                                                    >
                                                                                        <Button
                                                                                            variant="soft-primary"
                                                                                            onClick={() => handleEditRequest(request)}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                                        </Button>
                                                                                    </OverlayTrigger>
                                                                                )}

                                                                                {uiPermissions.canApprove && (
                                                                                    <OverlayTrigger
                                                                                        placement="top"
                                                                                        overlay={<Tooltip>Approve</Tooltip>}
                                                                                    >
                                                                                        <Button
                                                                                            variant="soft-success"
                                                                                            onClick={() => handleApprovalAction(request, 'approved')}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                                                        </Button>
                                                                                    </OverlayTrigger>
                                                                                )}

                                                                                {uiPermissions.canReject && (
                                                                                    <OverlayTrigger
                                                                                        placement="top"
                                                                                        overlay={<Tooltip>Reject</Tooltip>}
                                                                                    >
                                                                                        <Button
                                                                                            variant="soft-danger"
                                                                                            onClick={() => handleApprovalAction(request, 'rejected')}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                                                        </Button>
                                                                                    </OverlayTrigger>
                                                                                )}
                                                                            </>
                                                                        )}

                                                                        {activeTab === 'history' && request.status === 'pending' &&
                                                                            uiPermissions.canUpdate && (
                                                                                <OverlayTrigger
                                                                                    placement="top"
                                                                                    overlay={<Tooltip>Edit Request</Tooltip>}
                                                                                >
                                                                                    <Button
                                                                                        variant="soft-primary"
                                                                                        onClick={() => handleEditRequest(request)}
                                                                                    >
                                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                                    </Button>
                                                                                </OverlayTrigger>
                                                                            )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && activeTab !== 'create' && !isSingleRequestView && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems} requests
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

                {/* Create Regularization Request Modal */}
                <Modal show={showCreateModal} onHide={handleCreateModalClose} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Regularization Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {createModalAlert.show && (
                            <Alert variant={createModalAlert.type} dismissible onClose={() => setCreateModalAlert({ show: false, message: '', type: '' })} className="mb-3">
                                <div className="d-flex align-items-center">
                                    <IconifyIcon
                                        icon={createModalAlert.type === 'danger' ? "solar:danger-circle-broken" : "solar:info-circle-broken"}
                                        className="me-2"
                                    />
                                    {createModalAlert.message}
                                </div>
                            </Alert>
                        )}

                        {selectedAttendanceRecord && (
                            <div>
                                <div className="mb-4">
                                    <h6>Employee Information</h6>
                                    <div className="bg-light rounded p-3">
                                        <div className="row">
                                            <div className="col-6">
                                                <strong>Name:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedAttendanceRecord.employee_name}
                                            </div>
                                            <div className="col-6">
                                                <strong>Employee ID:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedAttendanceRecord.employee}
                                            </div>
                                            <div className="col-6">
                                                <strong>Date:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedDate}
                                            </div>
                                            <div className="col-6">
                                                <strong>Current Status:</strong>
                                            </div>
                                            <div className="col-6">
                                                <Badge bg={getAttendanceStatusColor(selectedAttendanceRecord.status)}>
                                                    {selectedAttendanceRecord.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Requested Check-in Time</Form.Label>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={createFormData.requested_check_in_time}
                                                    onChange={(e) => {
                                                        const newDateTime = e.target.value;
                                                        const newDate = newDateTime ? newDateTime.split('T')[0] : selectedDate;

                                                        setCreateFormData(prev => ({
                                                            ...prev,
                                                            requested_check_in_time: newDateTime,
                                                            date: newDate
                                                        }));
                                                    }}
                                                    min={`${selectedDate}T00:00`}
                                                    max={`${selectedDate}T23:59`}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Requested Check-out Time</Form.Label>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={createFormData.requested_check_out_time}
                                                    onChange={(e) => {
                                                        const newDateTime = e.target.value;
                                                        const newDate = newDateTime ? newDateTime.split('T')[0] : selectedDate;

                                                        const checkInDate = createFormData.requested_check_in_time ?
                                                            createFormData.requested_check_in_time.split('T')[0] : selectedDate;

                                                        setCreateFormData(prev => ({
                                                            ...prev,
                                                            requested_check_out_time: newDateTime,
                                                            date: checkInDate
                                                        }));
                                                    }}
                                                    min={`${selectedDate}T00:00`}
                                                    max={`${selectedDate}T23:59`}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Attendance Status</Form.Label>
                                                <Form.Select
                                                    value={createFormData.requested_status || selectedRequest?.requested_status}
                                                    onChange={(e) => {
                                                        const newStatus = e.target.value;
                                                        setCreateFormData(prev => ({
                                                            ...prev,
                                                            requested_status: newStatus
                                                        }));

                                                        // Reset leave policy when status changes
                                                        if (newStatus !== 'on leave') {
                                                            setSelectedLeavePolicy('');
                                                            setLeaveBalanceInfo(null);
                                                        } else {
                                                            // Fetch leave policies when "on leave" is selected
                                                            fetchLeavePolicies(selectedAttendanceRecord.employee);
                                                        }
                                                    }}
                                                >
                                                    {ATTENDANCE_STATUS_OPTIONS.map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {/* NEW: Leave Policy Selection */}
                                    {createFormData.requested_status === 'on leave' && (
                                        <Row>
                                            <Col md={12}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                                    {loadingLeavePolicies ? (
                                                        <div className="d-flex align-items-center">
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            <span>Loading leave policies...</span>
                                                        </div>
                                                    ) : (
                                                        <Form.Select
                                                            value={selectedLeavePolicy}
                                                            onChange={(e) => {
                                                                setSelectedLeavePolicy(e.target.value);
                                                                if (e.target.value) {
                                                                    fetchLeaveBalance(selectedAttendanceRecord.employee, e.target.value);
                                                                } else {
                                                                    setLeaveBalanceInfo(null);
                                                                }
                                                            }}
                                                            required
                                                        >
                                                            <option value="">Select leave type</option>
                                                            {leavePolicies.map(policy => (
                                                                <option key={policy.id} value={policy.id}>
                                                                    {policy.leave_type} ({policy.leave_days_per_year} days/year)
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    )}
                                                    <Form.Text className="text-muted">
                                                        Leave type is required when requesting &quot;on leave&quot; status.
                                                    </Form.Text>
                                                </Form.Group>

                                                {/* NEW: Leave Balance Display */}
                                                {leaveBalanceInfo && (
                                                    <Alert variant="info" className="mb-3">
                                                        <div className="d-flex align-items-center mb-2">
                                                            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                            <strong>Leave Balance Information</strong>
                                                        </div>
                                                        <div className="row">
                                                            <div className="col-sm-6">
                                                                <small className="text-muted">Available Balance:</small><br />
                                                                <strong className="text-success">{leaveBalanceInfo.get_available_balance || (leaveBalanceInfo.leave_balance - leaveBalanceInfo.total_used_days)} days</strong>
                                                            </div>
                                                            <div className="col-sm-6">
                                                                <small className="text-muted">Total Allocated:</small><br />
                                                                <strong>{leaveBalanceInfo.leave_balance} days</strong>
                                                            </div>
                                                        </div>
                                                    </Alert>
                                                )}
                                            </Col>
                                        </Row>
                                    )}

                                    <Form.Group className="mb-3">
                                        <Form.Label>Reason for Regularization <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={4}
                                            placeholder="Please provide a detailed reason for this regularization request..."
                                            value={createFormData.reason}
                                            onChange={(e) => setCreateFormData(prev => ({
                                                ...prev,
                                                reason: e.target.value
                                            }))}
                                        />
                                        <Form.Text className="text-muted">
                                            Please provide a clear explanation for why this attendance needs to be regularized.
                                        </Form.Text>
                                    </Form.Group>

                                    {!validateDateTimeConsistency(createFormData) && (
                                        <Alert variant="warning">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            The date in check-in time must match the selected date ({createFormData.date}).
                                        </Alert>
                                    )}
                                </Form>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCreateModalClose}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createRegularizationRequest}
                            disabled={
                                actionLoading ||
                                !createFormData.reason.trim() ||
                                !validateDateTimeConsistency(createFormData) ||
                                (createFormData.requested_status === 'on leave' && !selectedLeavePolicy)
                            }
                        >
                            {actionLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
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

                {/* Edit Request Modal */}
                {/* Edit Request Modal - UPDATED */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Regularization Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <div className="mb-4">
                                    <h6>Request Information</h6>
                                    <div className="bg-light rounded p-3">
                                        <div className="row">
                                            <div className="col-6">
                                                <strong>Employee:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedRequest.employee_name}
                                            </div>
                                            <div className="col-6">
                                                <strong>Date:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedRequest.date}
                                            </div>
                                            <div className="col-6">
                                                <strong>Status:</strong>
                                            </div>
                                            <div className="col-6">
                                                <Badge bg={getStatusColor(selectedRequest.status)}>
                                                    {selectedRequest.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Requested Check-in Time</Form.Label>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={editFormData.requested_check_in_time ?
                                                        formatDateTimeForInput(editFormData.requested_check_in_time) : ''}
                                                    onChange={(e) => {
                                                        const newDateTime = e.target.value;
                                                        setEditFormData(prev => ({
                                                            ...prev,
                                                            requested_check_in_time: newDateTime ? formatDateTimeForAPI(newDateTime) : ''
                                                        }));
                                                    }}
                                                />
                                                <Form.Text className="text-muted">
                                                    Date must match the original request date: {selectedRequest?.date}.
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Requested Check-out Time</Form.Label>
                                                <Form.Control
                                                    type="datetime-local"
                                                    value={editFormData.requested_check_out_time ?
                                                        formatDateTimeForInput(editFormData.requested_check_out_time) : ''}
                                                    onChange={(e) => {
                                                        const newDateTime = e.target.value;
                                                        setEditFormData(prev => ({
                                                            ...prev,
                                                            requested_check_out_time: newDateTime ? formatDateTimeForAPI(newDateTime) : ''
                                                        }));
                                                    }}
                                                />
                                                <Form.Text className="text-muted">
                                                    Date must match the original request date: {selectedRequest?.date}.
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={12}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Requested Attendance Status</Form.Label>
                                                <Form.Select
                                                    value={editFormData.requested_status || ''}
                                                    onChange={(e) => {
                                                        const newStatus = e.target.value;
                                                        setEditFormData(prev => ({
                                                            ...prev,
                                                            requested_status: newStatus
                                                        }));

                                                        // Reset leave policy when status changes
                                                        if (newStatus !== 'on leave') {
                                                            setSelectedLeavePolicy('');
                                                            setLeaveBalanceInfo(null);
                                                        } else {
                                                            // Fetch leave policies when "on leave" is selected
                                                            fetchLeavePolicies(selectedRequest.employee);
                                                            // Set current leave policy if exists
                                                            if (selectedRequest.requested_leave_type) {
                                                                setSelectedLeavePolicy(selectedRequest.requested_leave_type.id);
                                                                fetchLeaveBalance(selectedRequest.employee, selectedRequest.requested_leave_type.id);
                                                            }
                                                        }
                                                    }}
                                                >
                                                    <option value="">Select status (optional)</option>
                                                    {ATTENDANCE_STATUS_OPTIONS.map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <Form.Text className="text-muted">
                                                    Choose the attendance status you want for this date. Leave blank to only request time changes.
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    {/* NEW: Leave Policy Selection for Edit */}
                                    {editFormData.requested_status === 'on leave' && (
                                        <Row>
                                            <Col md={12}>
                                                <Form.Group className="mb-3">
                                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                                    {loadingLeavePolicies ? (
                                                        <div className="d-flex align-items-center">
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            <span>Loading leave policies...</span>
                                                        </div>
                                                    ) : (
                                                        <Form.Select
                                                            value={selectedLeavePolicy}
                                                            onChange={(e) => {
                                                                setSelectedLeavePolicy(e.target.value);
                                                                if (e.target.value) {
                                                                    fetchLeaveBalance(selectedRequest.employee, e.target.value);
                                                                } else {
                                                                    setLeaveBalanceInfo(null);
                                                                }
                                                            }}
                                                            required
                                                        >
                                                            <option value="">Select leave type</option>
                                                            {leavePolicies.map(policy => (
                                                                <option key={policy.id} value={policy.id}>
                                                                    {policy.leave_type} ({policy.leave_days_per_year} days/year)
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    )}
                                                    <Form.Text className="text-muted">
                                                        Leave type is required when requesting &quot;on leave&quot; status.
                                                    </Form.Text>
                                                </Form.Group>

                                                {/* Leave Balance Display for Edit */}
                                                {leaveBalanceInfo && (
                                                    <Alert variant="info" className="mb-3">
                                                        <div className="d-flex align-items-center mb-2">
                                                            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                            <strong>Leave Balance Information</strong>
                                                        </div>
                                                        <div className="row">
                                                            <div className="col-sm-6">
                                                                <small className="text-muted">Available Balance:</small><br />
                                                                <strong className="text-success">{leaveBalanceInfo.get_available_balance || (leaveBalanceInfo.leave_balance - leaveBalanceInfo.total_used_days)} days</strong>
                                                            </div>
                                                            <div className="col-sm-6">
                                                                <small className="text-muted">Total Allocated:</small><br />
                                                                <strong>{leaveBalanceInfo.leave_balance} days</strong>
                                                            </div>
                                                        </div>
                                                    </Alert>
                                                )}
                                            </Col>
                                        </Row>
                                    )}

                                    <Form.Group className="mb-3">
                                        <Form.Label>Reason for Regularization</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={4}
                                            placeholder="Update your reason for this regularization request..."
                                            value={editFormData.reason}
                                            onChange={(e) => setEditFormData(prev => ({
                                                ...prev,
                                                reason: e.target.value
                                            }))}
                                        />
                                    </Form.Group>
                                </Form>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={updateRegularizationRequest}
                            disabled={
                                actionLoading ||
                                (editFormData.requested_status === 'on leave' && !selectedLeavePolicy)
                            }
                        >
                            {actionLoading ? (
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

                {/* ✅ ENHANCED: Approval Modal with HR Override Fields */}
                {/* Enhanced Approval Modal with HR Override Fields and Leave Policy */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title className={approvalFormData.action === 'approved' ? 'text-success' : 'text-danger'}>
                            <IconifyIcon
                                icon={approvalFormData.action === 'approved' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                className="me-2"
                            />
                            {approvalFormData.action === 'approved' ? 'Approve' : 'Reject'} Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <div className="mb-3">
                                    <h6>Request Details</h6>
                                    <div className="bg-light rounded p-3">
                                        <div className="row">
                                            <div className="col-6">
                                                <strong>Employee:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedRequest.employee_name}
                                            </div>
                                            <div className="col-6">
                                                <strong>Date:</strong>
                                            </div>
                                            <div className="col-6">
                                                {selectedRequest.date}
                                            </div>
                                            <div className="col-6">
                                                <strong>Requested Times:</strong>
                                            </div>
                                            <div className="col-6">
                                                <small>
                                                    In: {formatDateTime(selectedRequest.requested_check_in_time)}<br />
                                                    Out: {formatDateTime(selectedRequest.requested_check_out_time)}
                                                </small>
                                            </div>
                                            {selectedRequest.requested_status && (
                                                <>
                                                    <div className="col-6">
                                                        <strong>Requested Status:</strong>
                                                    </div>
                                                    <div className="col-6">
                                                        <Badge bg={getAttendanceStatusColor(selectedRequest.requested_status)} className="fs-12">
                                                            {getAttendanceStatusDisplay(selectedRequest.requested_status)}
                                                        </Badge>
                                                    </div>
                                                </>
                                            )}
                                            {/* NEW: Display requested leave type */}
                                            {selectedRequest.requested_leave_type && (
                                                <>
                                                    <div className="col-6">
                                                        <strong>Requested Leave Type:</strong>
                                                    </div>
                                                    <div className="col-6">
                                                        <Badge bg="primary" className="fs-12">
                                                            {selectedRequest.requested_leave_type.leave_type}
                                                        </Badge>
                                                    </div>
                                                </>
                                            )}
                                            <div className="col-12 mt-2">
                                                <strong>Reason:</strong>
                                                <p className="text-muted mb-0 mt-1">{selectedRequest.reason}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* HR Override Section - Only shown when approving */}
                                {approvalFormData.action === 'approved' && (
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center mb-3">
                                            <h6 className="mb-0 me-2">Override Options</h6>
                                            <Badge bg="info" className="fs-12">Optional</Badge>
                                        </div>
                                        <Alert variant="info" className="mb-3">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            You can modify the requested times, status, and leave type before approving.
                                            Leave fields unchanged to approve the original request as submitted.
                                        </Alert>

                                        <Form>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Final Check-in Time</Form.Label>
                                                        <Form.Control
                                                            type="datetime-local"
                                                            value={approvalFormData.approved_check_in_time}
                                                            onChange={(e) => setApprovalFormData(prev => ({
                                                                ...prev,
                                                                approved_check_in_time: e.target.value
                                                            }))}
                                                        />
                                                        <Form.Text className="text-muted">
                                                            Override the requested check-in time if needed.
                                                            Current: {formatDateTime(selectedRequest.requested_check_in_time)}
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Final Check-out Time</Form.Label>
                                                        <Form.Control
                                                            type="datetime-local"
                                                            value={approvalFormData.approved_check_out_time}
                                                            onChange={(e) => setApprovalFormData(prev => ({
                                                                ...prev,
                                                                approved_check_out_time: e.target.value
                                                            }))}
                                                        />
                                                        <Form.Text className="text-muted">
                                                            Override the requested check-out time if needed.
                                                            Current: {formatDateTime(selectedRequest.requested_check_out_time)}
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                            </Row>

                                            <Row>
                                                <Col md={12}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Final Attendance Status</Form.Label>
                                                        <Form.Select
                                                            value={approvalFormData.approved_status}
                                                            onChange={(e) => {
                                                                const newStatus = e.target.value;
                                                                setApprovalFormData(prev => ({
                                                                    ...prev,
                                                                    approved_status: newStatus
                                                                }));

                                                                // Handle leave policy when status changes
                                                                if (newStatus !== 'on leave') {
                                                                    setApprovalFormData(prev => ({
                                                                        ...prev,
                                                                        approved_leave_type: ''
                                                                    }));
                                                                } else {
                                                                    // Fetch leave policies for HR override
                                                                    fetchLeavePolicies(selectedRequest.employee);
                                                                }
                                                            }}
                                                        >
                                                            <option value="">Keep original request ({selectedRequest.requested_status ? getAttendanceStatusDisplay(selectedRequest.requested_status) : 'No status change'})</option>
                                                            {ATTENDANCE_STATUS_OPTIONS.map(option => (
                                                                <option key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                        <Form.Text className="text-muted">
                                                            Override the requested status if needed. Leave blank to use original request.
                                                        </Form.Text>
                                                    </Form.Group>
                                                </Col>
                                            </Row>

                                            {/* NEW: HR Leave Policy Override */}
                                            {(approvalFormData.approved_status === 'on leave' ||
                                                (selectedRequest.requested_status === 'on leave' && !approvalFormData.approved_status)) && (
                                                    <Row>
                                                        <Col md={12}>
                                                            <Form.Group className="mb-3">
                                                                <Form.Label>
                                                                    Final Leave Type
                                                                    {approvalFormData.approved_status === 'on leave' && <span className="text-danger">*</span>}
                                                                </Form.Label>
                                                                {loadingLeavePolicies ? (
                                                                    <div className="d-flex align-items-center">
                                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                                        <span>Loading leave policies...</span>
                                                                    </div>
                                                                ) : (
                                                                    <Form.Select
                                                                        value={approvalFormData.approved_leave_type}
                                                                        onChange={(e) => {
                                                                            setApprovalFormData(prev => ({
                                                                                ...prev,
                                                                                approved_leave_type: e.target.value
                                                                            }));

                                                                            if (e.target.value) {
                                                                                fetchLeaveBalance(selectedRequest.employee, e.target.value);
                                                                            }
                                                                        }}
                                                                        required={approvalFormData.approved_status === 'on leave'}
                                                                    >
                                                                        <option value="">
                                                                            {selectedRequest.requested_leave_type?.leave_type ?
                                                                                `Keep original (${selectedRequest.requested_leave_type.leave_type})` :
                                                                                'Select leave type'
                                                                            }
                                                                        </option>
                                                                        {leavePolicies.map(policy => (
                                                                            <option key={policy.id} value={policy.id}>
                                                                                {policy.leave_type} ({policy.leave_days_per_year} days/year)
                                                                                {policy.is_paid ? ' - Paid' : ' - Unpaid'}
                                                                            </option>
                                                                        ))}
                                                                    </Form.Select>
                                                                )}
                                                                <Form.Text className="text-muted">
                                                                    HR can change the leave type from the original request if needed.
                                                                    {selectedRequest.requested_leave_type &&
                                                                        ` Original: ${selectedRequest.requested_leave_type.leave_type}`
                                                                    }
                                                                </Form.Text>
                                                            </Form.Group>

                                                            {/* NEW: Leave Balance Information for HR */}
                                                            {leaveBalanceInfo && (
                                                                <Alert variant="warning" className="mb-3">
                                                                    <div className="d-flex align-items-center mb-2">
                                                                        <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                                                        <strong>Leave Balance Impact</strong>
                                                                    </div>
                                                                    <div className="row">
                                                                        <div className="col-sm-4">
                                                                            <small className="text-muted">Current Available:</small><br />
                                                                            <strong className="text-info">
                                                                                {leaveBalanceInfo.get_available_balance || (leaveBalanceInfo.leave_balance - leaveBalanceInfo.total_used_days)} days
                                                                            </strong>
                                                                        </div>
                                                                        <div className="col-sm-4">
                                                                            <small className="text-muted">Will be deducted:</small><br />
                                                                            <strong className="text-warning">1 day</strong>
                                                                        </div>
                                                                        <div className="col-sm-4">
                                                                            <small className="text-muted">After approval:</small><br />
                                                                            <strong className="text-success">
                                                                                {Math.max(0, (leaveBalanceInfo.get_available_balance || (leaveBalanceInfo.leave_balance - leaveBalanceInfo.total_used_days)) - 1)} days
                                                                            </strong>
                                                                        </div>
                                                                    </div>
                                                                </Alert>
                                                            )}
                                                        </Col>
                                                    </Row>
                                                )}
                                        </Form>
                                    </div>
                                )}

                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            {approvalFormData.action === 'approved' ? 'Approval' : 'Rejection'} Comments
                                        </Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            placeholder={`Add your comments for ${approvalFormData.action === 'approved' ? 'approving' : 'rejecting'} this request...`}
                                            value={approvalFormData.reviewer_comments}
                                            onChange={(e) => setApprovalFormData(prev => ({
                                                ...prev,
                                                reviewer_comments: e.target.value
                                            }))}
                                        />
                                    </Form.Group>
                                </Form>

                                {approvalFormData.action === 'approved' && (
                                    <Alert variant="success">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                        Approving this request will automatically update the attendance record
                                        {(approvalFormData.approved_check_in_time || approvalFormData.approved_check_out_time ||
                                            approvalFormData.approved_status || approvalFormData.approved_leave_type)
                                            ? ' with your HR-modified values'
                                            : ' with the requested values'
                                        } and mark it as regularized.
                                        {(approvalFormData.approved_status === 'on leave' ||
                                            (selectedRequest.requested_status === 'on leave' && !approvalFormData.approved_status)) &&
                                            ' One day will be deducted from the employee\'s leave balance.'
                                        }
                                    </Alert>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowApprovalModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant={approvalFormData.action === 'approved' ? 'success' : 'danger'}
                            onClick={approveOrRejectRequest}
                            disabled={
                                actionLoading ||
                                (approvalFormData.action === 'approved' &&
                                    approvalFormData.approved_status === 'on leave' &&
                                    !approvalFormData.approved_leave_type &&
                                    !selectedRequest.requested_leave_type)
                            }
                        >
                            {actionLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon
                                        icon={approvalFormData.action === 'approved' ? "solar:check-circle-broken" : "solar:close-circle-broken"}
                                        className="me-1"
                                    />
                                    {approvalFormData.action === 'approved' ? 'Approve' : 'Reject'} Request
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
                {/* ✅ ENHANCED: Details Modal with HR Override Information */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                <div className="text-center mb-4">
                                    <div className={`avatar-xl ${getStatusColor(selectedRequest.status) === 'success' ? 'bg-success' :
                                        getStatusColor(selectedRequest.status) === 'danger' ? 'bg-danger' : 'bg-warning'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3`}>
                                        <IconifyIcon
                                            icon={selectedRequest.status === 'approved' ? "solar:check-circle-broken" :
                                                selectedRequest.status === 'rejected' ? "solar:close-circle-broken" : "solar:clock-circle-broken"}
                                            className={`${getStatusColor(selectedRequest.status) === 'success' ? 'text-success' :
                                                getStatusColor(selectedRequest.status) === 'danger' ? 'text-danger' : 'text-warning'} fs-48`}
                                        />
                                    </div>
                                    <h5 className="mb-1">Regularization Request</h5>
                                    <Badge bg={getStatusColor(selectedRequest.status)} className="fs-12">
                                        {selectedRequest.status.toUpperCase()}
                                    </Badge>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Employee</label>
                                            <p className="mb-0">{selectedRequest.employee_name}</p>
                                            <small className="text-muted">ID: {selectedRequest.employee}</small>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Date</label>
                                            <p className="mb-0">{selectedRequest.date}</p>
                                            <small className="text-muted">
                                                {new Date(selectedRequest.date).toLocaleDateString('en-US', {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric'
                                                })}
                                            </small>
                                        </div>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Requested Check-in</label>
                                            <p className="mb-0 text-success">
                                                <IconifyIcon icon="solar:login-2-broken" className="me-1" />
                                                {formatDateTime(selectedRequest.requested_check_in_time)}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Requested Check-out</label>
                                            <p className="mb-0 text-success">
                                                <IconifyIcon icon="solar:logout-2-broken" className="me-1" />
                                                {formatDateTime(selectedRequest.requested_check_out_time)}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedRequest.requested_status && (
                                    <Row>
                                        <Col md={12}>
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold">Requested Status</label>
                                                <p className="mb-0">
                                                    <Badge bg={getAttendanceStatusColor(selectedRequest.requested_status)} className="fs-14">
                                                        {getAttendanceStatusDisplay(selectedRequest.requested_status)}
                                                    </Badge>
                                                </p>
                                            </div>
                                        </Col>
                                    </Row>
                                )}

                                {/* Show HR approved values if different from requested */}
                                {selectedRequest.status === 'approved' && (
                                    selectedRequest.approved_check_in_time ||
                                    selectedRequest.approved_check_out_time ||
                                    selectedRequest.approved_requested_status
                                ) && (
                                        <>
                                            <hr className="my-4" />
                                            <div className="mb-3">
                                                <h6 className="text-primary mb-3">
                                                    <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                                                    HR Final Approved Values
                                                </h6>
                                                <Alert variant="info" className="mb-3">
                                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                    HR modified some values during approval process.
                                                </Alert>
                                            </div>

                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Final Approved Check-in</label>
                                                        <p className="mb-0 text-primary">
                                                            <IconifyIcon icon="solar:login-2-broken" className="me-1" />
                                                            {selectedRequest.approved_check_in_time ?
                                                                formatDateTime(selectedRequest.approved_check_in_time) :
                                                                formatDateTime(selectedRequest.requested_check_in_time)
                                                            }
                                                            {selectedRequest.approved_check_in_time &&
                                                                selectedRequest.approved_check_in_time !== selectedRequest.requested_check_in_time && (
                                                                    <Badge bg="warning" className="ms-2 fs-11">HR Modified</Badge>
                                                                )}
                                                        </p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label fw-semibold">Final Approved Check-out</label>
                                                        <p className="mb-0 text-primary">
                                                            <IconifyIcon icon="solar:logout-2-broken" className="me-1" />
                                                            {selectedRequest.approved_check_out_time ?
                                                                formatDateTime(selectedRequest.approved_check_out_time) :
                                                                formatDateTime(selectedRequest.requested_check_out_time)
                                                            }
                                                            {selectedRequest.approved_check_out_time &&
                                                                selectedRequest.approved_check_out_time !== selectedRequest.requested_check_out_time && (
                                                                    <Badge bg="warning" className="ms-2 fs-11">HR Modified</Badge>
                                                                )}
                                                        </p>
                                                    </div>
                                                </Col>
                                            </Row>

                                            {(selectedRequest.approved_requested_status || selectedRequest.requested_status) && (
                                                <Row>
                                                    <Col md={12}>
                                                        <div className="mb-3">
                                                            <label className="form-label fw-semibold">Final Approved Status</label>
                                                            <p className="mb-0">
                                                                <Badge bg={getAttendanceStatusColor(selectedRequest.approved_requested_status || selectedRequest.requested_status)} className="fs-14">
                                                                    {getAttendanceStatusDisplay(selectedRequest.approved_requested_status || selectedRequest.requested_status)}
                                                                </Badge>
                                                                {selectedRequest.approved_requested_status &&
                                                                    selectedRequest.approved_requested_status !== selectedRequest.requested_status && (
                                                                        <Badge bg="warning" className="ms-2 fs-11">HR Modified</Badge>
                                                                    )}
                                                            </p>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            )}
                                        </>
                                    )}

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Reason</label>
                                    <div className="bg-light rounded p-3">
                                        <p className="mb-0">{selectedRequest.reason}</p>
                                    </div>
                                </div>

                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created At</label>
                                            <p className="text-muted mb-0">
                                                {formatDateTime(selectedRequest.created_at)}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Last Updated</label>
                                            <p className="text-muted mb-0">
                                                {formatDateTime(selectedRequest.updated_at)}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>

                                {selectedRequest.status !== 'pending' && (
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Review Comments</label>
                                        <div className="bg-light rounded p-3">
                                            <p className="mb-1">
                                                {selectedRequest.reviewer_comments || 'No comments provided'}
                                            </p>
                                            {selectedRequest.reviewed_at && (
                                                <small className="text-muted">
                                                    Reviewed on {formatDateTime(selectedRequest.reviewed_at)}
                                                </small>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Current vs Requested vs Approved Comparison */}
                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-3">Attendance Comparison</h6>
                                    <div className="row">
                                        <div className="col-md-4">
                                            <h6 className="text-muted mb-2">Current/Original Times</h6>
                                            <div className="mb-2">
                                                <small className="text-muted">Check-in:</small><br />
                                                <span className="text-danger">
                                                    {selectedRequest.attendance_record?.check_in_time ?
                                                        formatDateTime(selectedRequest.attendance_record.check_in_time) : 'Not recorded'
                                                    }
                                                </span>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted">Check-out:</small><br />
                                                <span className="text-danger">
                                                    {selectedRequest.attendance_record?.check_out_time ?
                                                        formatDateTime(selectedRequest.attendance_record.check_out_time) : 'Not recorded'
                                                    }
                                                </span>
                                            </div>
                                            {selectedRequest.attendance_record?.status && (
                                                <div>
                                                    <small className="text-muted">Status:</small><br />
                                                    <Badge bg={getAttendanceStatusColor(selectedRequest.attendance_record.status)} className="fs-12">
                                                        {getAttendanceStatusDisplay(selectedRequest.attendance_record.status)}
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>

                                        <div className="col-md-4">
                                            <h6 className="text-muted mb-2">Employee Requested</h6>
                                            <div className="mb-2">
                                                <small className="text-muted">Check-in:</small><br />
                                                <span className="text-warning">
                                                    {formatDateTime(selectedRequest.requested_check_in_time)}
                                                </span>
                                            </div>
                                            <div className="mb-2">
                                                <small className="text-muted">Check-out:</small><br />
                                                <span className="text-warning">
                                                    {formatDateTime(selectedRequest.requested_check_out_time)}
                                                </span>
                                            </div>
                                            {selectedRequest.requested_status && (
                                                <div>
                                                    <small className="text-muted">Status:</small><br />
                                                    <Badge bg={getAttendanceStatusColor(selectedRequest.requested_status)} className="fs-12">
                                                        {getAttendanceStatusDisplay(selectedRequest.requested_status)}
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>

                                        {/* Show final approved values if request was approved */}
                                        {selectedRequest.status === 'approved' && (
                                            <div className="col-md-4">
                                                <h6 className="text-success mb-2">
                                                    Final Approved
                                                    {(selectedRequest.approved_check_in_time ||
                                                        selectedRequest.approved_check_out_time ||
                                                        selectedRequest.approved_requested_status) && (
                                                            <Badge bg="info" className="ms-2 fs-11">HR Modified</Badge>
                                                        )}
                                                </h6>
                                                <div className="mb-2">
                                                    <small className="text-muted">Check-in:</small><br />
                                                    <span className="text-success">
                                                        {formatDateTime(selectedRequest.approved_check_in_time || selectedRequest.requested_check_in_time)}
                                                    </span>
                                                    {selectedRequest.approved_check_in_time &&
                                                        selectedRequest.approved_check_in_time !== selectedRequest.requested_check_in_time && (
                                                            <div><small className="text-info">↗ HR Override</small></div>
                                                        )}
                                                </div>
                                                <div className="mb-2">
                                                    <small className="text-muted">Check-out:</small><br />
                                                    <span className="text-success">
                                                        {formatDateTime(selectedRequest.approved_check_out_time || selectedRequest.requested_check_out_time)}
                                                    </span>
                                                    {selectedRequest.approved_check_out_time &&
                                                        selectedRequest.approved_check_out_time !== selectedRequest.requested_check_out_time && (
                                                            <div><small className="text-info">↗ HR Override</small></div>
                                                        )}
                                                </div>
                                                {(selectedRequest.approved_requested_status || selectedRequest.requested_status) && (
                                                    <div>
                                                        <small className="text-muted">Status:</small><br />
                                                        <Badge bg={getAttendanceStatusColor(selectedRequest.approved_requested_status || selectedRequest.requested_status)} className="fs-12">
                                                            {getAttendanceStatusDisplay(selectedRequest.approved_requested_status || selectedRequest.requested_status)}
                                                        </Badge>
                                                        {selectedRequest.approved_requested_status &&
                                                            selectedRequest.approved_requested_status !== selectedRequest.requested_status && (
                                                                <div><small className="text-info">↗ HR Override</small></div>
                                                            )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                        {selectedRequest && selectedRequest.status === 'pending' && (
                            <div className="d-flex gap-2">
                                {/* Show Edit button for employees on their own requests OR managers on any request */}
                                {uiPermissions.canUpdate && (
                                    (!uiPermissions.canManagePendingRequests || uiPermissions.canManagePendingRequests) && (
                                        <Button
                                            variant="outline-primary"
                                            onClick={() => {
                                                setShowDetailsModal(false);
                                                handleEditRequest(selectedRequest);
                                            }}
                                        >
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Edit Request
                                        </Button>
                                    )
                                )}

                                {/* Show Approve/Reject buttons ONLY for managers */}
                                {uiPermissions.canManagePendingRequests && (
                                    <>
                                        {uiPermissions.canApprove && (
                                            <Button
                                                variant="success"
                                                onClick={() => {
                                                    setShowDetailsModal(false);
                                                    handleApprovalAction(selectedRequest, 'approved');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                Approve
                                            </Button>
                                        )}

                                        {uiPermissions.canReject && (
                                            <Button
                                                variant="danger"
                                                onClick={() => {
                                                    setShowDetailsModal(false);
                                                    handleApprovalAction(selectedRequest, 'rejected');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                                Reject
                                            </Button>
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default AttendanceRegularizationPage;