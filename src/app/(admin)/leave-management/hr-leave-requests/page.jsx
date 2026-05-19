'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import useUrlFilter from '@/hooks/useUrlFilter';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import FileUploadComponent from '@/components/FileUploadComponent';
import PaginationBar from '@/components/PaginationBar';
import TableView from '@/components/TableView';
import HrLeaveRequestsFilters from './components/HrLeaveRequestsFilters';
import { useHrLeaveRequestsTableConfig } from './hooks/useHrLeaveRequestsTableConfig';
import HrLeaveRequestsTableSection from './components/HrLeaveRequestsTableSection';
import { hrLeaveRequestsApi } from './utils/hrLeaveRequestsApi';
import { HrLeaveRequestFormModal } from './modals/HrLeaveRequestFormModal';
import { HrLeaveRequestConfirmModal } from './modals/HrLeaveRequestConfirmModal';

const HRLeaveRequestsPage = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const patchUrl = useUrlFilter();

    // ✅ PERMISSIONS: Hook for hr-leave-requests permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-leave-requests', ['view', 'create', 'update', 'delete', 'approve', 'reject']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canManage: hasAnyPermission(['create', 'update', 'delete', 'approve', 'reject']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'approve', 'reject']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [filteredRequests, setFilteredRequests] = useState([]);
    const [existingDocuments, setExistingDocuments] = useState([]);
    const [documentsToRemove, setDocumentsToRemove] = useState([]);
    const [modalDataLoading, setModalDataLoading] = useState(false);
    const [holidays, setHolidays] = useState([]);
    const [loadingHolidays, setLoadingHolidays] = useState(false);
    const [isEarnedLeaveEligible, setIsEarnedLeaveEligible] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null); // { type: 'approve'|'reject'|'delete', request: leaveRequest }
    const [rejectReason, setRejectReason] = useState(''); // For reject confirmation
    const [modalError, setModalError] = useState({ show: false, message: '' });

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '');
    const [selectedStatus, setSelectedStatus] = useState(() => searchParams.get('status') || '');
    const [selectedEmployee, setSelectedEmployee] = useState(() => searchParams.get('employee_id') || '');
    const [selectedLeaveType, setSelectedLeaveType] = useState(() => searchParams.get('leave_type') || '');
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
    const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
    const [selectedLocation, setSelectedLocation] = useState(() => searchParams.get('location') || ''); // ADD THIS LINE
    const [dateRange, setDateRange] = useState(() => ({
        start: searchParams.get('start_date') || '',
        end: searchParams.get('end_date') || ''
    }));

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedRequest, setSelectedRequest] = useState(null);

    const [downloadingPDF, setDownloadingPDF] = useState(false);
    const [downloadingBulkPDF, setDownloadingBulkPDF] = useState(false);

    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [filteredLeavePolicies, setFilteredLeavePolicies] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [selectedLeavePolicy, setSelectedLeavePolicy] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    const [currentPage, setCurrentPage] = useState(() => Number(searchParams.get('page')) || 1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [pageSize, setPageSize] = useState(() => Number(searchParams.get('page_size')) || 10);
    const [tableLoading, setTableLoading] = useState(false);

    // Form States
    const [formData, setFormData] = useState({
        company: '',
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
        status: 'Pending'
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status options
    const statusOptions = [
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Cancelled', label: 'Cancelled' }
    ];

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

    // Date formatting helper - converts YYYY-MM-DD to DD/MM/YYYY
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    // Confirmation Modal Handlers
    const handleConfirmAction = (action, request) => {
        setConfirmAction({ type: action, request });
        setShowConfirmModal(true);
    };

    const handleConfirmCancel = () => {
        setShowConfirmModal(false);
        setConfirmAction(null);
        setRejectReason('');
    };

    const executeConfirmAction = () => {
        if (!confirmAction) return;

        switch (confirmAction.type) {
            case 'approve':
                approveRequest(confirmAction.request.id);
                break;
            case 'reject':
                rejectRequest(confirmAction.request.id, rejectReason);
                break;
            case 'delete':
                deleteRequest(confirmAction.request.id);
                break;
            default:
                break;
        }

        setShowConfirmModal(false);
        setConfirmAction(null);
        setRejectReason('');
    };

    const uniqueLocations = useMemo(() => {
        const locations = leaveRequests
            .map(request => request.employee_working_location?.location_name)
            .filter(Boolean);
        return [...new Set(locations)].sort();
    }, [leaveRequests]);


    // Add this function after existing API functions
    const fetchCompanyHolidays = useCallback(async (companyId) => {
        if (!companyId) return [];

        try {
            setLoadingHolidays(true);
            const data = await hrLeaveRequestsApi.fetchHolidays(companyId);
            setHolidays(data.holidays || []);
            return data.holidays || [];
        } catch (error) {
            console.error('Error fetching holidays:', error);
        } finally {
            setLoadingHolidays(false);
        }
        return [];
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

    // API Functions
    const fetchUtils = useCallback(async () => {
        try {
            const data = await hrLeaveRequestsApi.getUtils();
            if (data.companies) setCompanies(data.companies);
            if (data.employees) setEmployees(data.employees);
            if (data.leave_types) setLeavePolicies(data.leave_types);
        } catch (error) {
            showAlert('Failed to load filter options', 'danger');
        }
    }, [showAlert]);

    const handleLeavePolicyChange = async (policyId) => {
        setFormData({ ...formData, leave_policy: policyId });

        try {
            const policy = await hrLeaveRequestsApi.fetchLeavePolicyDetails(policyId);
            setSelectedLeavePolicy(policy);
        } catch (error) {
            console.error('Error fetching policy:', error);
        }
    };

    const fetchEarnedLeaveEligibility = useCallback(async (employeeId) => {
        if (!employeeId) return;

        try {
            const data = await hrLeaveRequestsApi.fetchEarnedLeaveEligibility(employeeId);
            setIsEarnedLeaveEligible(data.is_eligible === true);
        } catch (error) {
            console.error('Error fetching earned leave eligibility:', error);
            setIsEarnedLeaveEligible(false);
        }
    }, []);


    const fetchLeaveRequests = useCallback(async () => {
        try {
            setTableLoading(true); // Show table loading state
            const filters = {
                status: selectedStatus || undefined,
                company_id: selectedCompany || undefined,
                employee_id: selectedEmployee || undefined,
                start_date: dateRange.start || undefined,
                end_date: dateRange.end || undefined,
                leave_type: selectedLeaveType || undefined,
                location: selectedLocation || undefined,
                search: searchTerm.trim() || undefined
            };

            const data = await hrLeaveRequestsApi.list(pageSize, currentPage, filters);

            // Handle paginated response
            if (data.results) {
                setLeaveRequests(data.results);
                setTotalCount(data.count || 0);
                setTotalPages(Math.ceil((data.count || 0) / pageSize));
            } else {
                // Fallback for non-paginated response
                setLeaveRequests(data);
                setTotalCount(data.length);
                setTotalPages(1);
            }
        } catch (error) {
            showAlert('Failed to load leave requests', 'danger');
        } finally {
            setTableLoading(false); // Hide table loading state after fetch completes
        }
    }, [
        selectedCompany,
        selectedStatus,
        selectedEmployee,
        dateRange,
        pageSize,
        showAlert,
        currentPage,
        selectedLeaveType,
        selectedLocation,
        searchTerm
    ]);

    const createRequest = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave requests', 'warning');
            return;
        }

        // Additional check: Verify no validation errors exist
        if (Object.keys(validationErrors).length > 0) {
            showAlert('Please fix all validation errors before submitting', 'danger');
            return;
        }

        try {
            setSubmitting(true);
            setModalError({ show: false, message: '' }); // ADD THIS

            // Create FormData for multipart/form-data
            const formDataToSend = new FormData();

            // Append regular form fields
            Object.keys(formData).forEach(key => {
                if (formData[key] !== '' && formData[key] !== null) {
                    formDataToSend.append(key, formData[key]);
                }
            });

            // Append documents if any
            if (documents.length > 0) {
                documents.forEach((file) => {
                    formDataToSend.append('documents', file);
                });
            }

            await hrLeaveRequestsApi.create(formDataToSend);

            showAlert('Leave request created successfully', 'success');
            fetchLeaveRequests();
            handleCloseModal();
            setDocuments([]);
            setValidationErrors({});
        } catch (error) {
            setModalError({ show: true, message: error.message || 'Failed to create leave request' }); // CHANGE THIS
        } finally {
            setSubmitting(false);
        }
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

    const updateRequest = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave requests', 'warning');
            return;
        }

        // Additional check: Verify no validation errors exist
        if (Object.keys(validationErrors).length > 0) {
            showAlert('Please fix all validation errors before submitting', 'danger');
            return;
        }

        try {
            setSubmitting(true);
            setModalError({ show: false, message: '' }); // ADD THIS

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

            await hrLeaveRequestsApi.update(selectedRequest.id, formDataToSend);

            showAlert('Leave request updated successfully', 'success');
            fetchLeaveRequests();
            handleCloseModal();
            setDocuments([]);
            setValidationErrors({});
        } catch (error) {
            setModalError({ show: true, message: error.message || 'Failed to update leave request' }); // CHANGE THIS
        } finally {
            setSubmitting(false);
        }
    };

    const deleteRequest = async (requestId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            await hrLeaveRequestsApi.delete(requestId);
            showAlert('Leave request deleted successfully', 'success');
            fetchLeaveRequests();
        } catch (error) {
            showAlert(error.message || 'Failed to delete leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const approveRequest = async (requestId) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            await hrLeaveRequestsApi.approve(requestId);
            showAlert('Leave request approved successfully', 'success');
            fetchLeaveRequests();
        } catch (error) {
            showAlert(error.message || 'Failed to approve leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectRequest = async (requestId, reason) => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject leave requests', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            await hrLeaveRequestsApi.reject(requestId, { reason: reason || 'Rejected by HR' });
            showAlert('Leave request rejected successfully', 'success');
            fetchLeaveRequests();
        } catch (error) {
            showAlert(error.message || 'Failed to reject leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Bulk download PDF - One-Click triggered from page filters
    const handleBulkDownloadPDF = async () => {
        try {
            setDownloadingBulkPDF(true);

            // Determine status(es) to send based on current page filters
            let statuses = ['Pending', 'Approved', 'Rejected', 'Cancelled'];
            if (selectedStatus) {
                statuses = [selectedStatus];
            }

            const requestBody = {
                company_id: selectedCompany,
                leave_status: statuses,
            };

            // Use the dateRange start and end from main filters if present, otherwise default to current year
            if (dateRange.start && dateRange.end) {
                requestBody.start_date = dateRange.start;
                requestBody.end_date = dateRange.end;
            } else {
                const currentYear = new Date().getFullYear();
                requestBody.start_date = `${currentYear}-01-01`;
                requestBody.end_date = `${currentYear}-12-31`;
            }

            const blob = await hrLeaveRequestsApi.downloadBulkPDF(requestBody);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const filename = (dateRange.start && dateRange.end)
                ? `Leave_Summary_${dateRange.start}_to_${dateRange.end}.pdf`
                : `Leave_Summary_Year_${new Date().getFullYear()}.pdf`;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showAlert('Bulk Leave Summary PDF downloaded successfully', 'success');
        } catch (error) {
            console.error(error);
            showAlert('Failed to download bulk PDF. Please try again.', 'danger');
        } finally {
            setDownloadingBulkPDF(false);
        }
    };

    // Individual PDF download
    const handleDownloadIndividualPDF = async (request) => {
        try {
            setDownloadingPDF(true);

            const blob = await hrLeaveRequestsApi.downloadRequestPDF({
                leave_request_id: request.id
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Leave_Request_${request.id}_${request.employee_name}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showAlert('PDF downloaded successfully', 'success');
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
                company: '',
                employee: '',
                leave_policy: '',
                leave_start_date: '',
                leave_end_date: '',
                leave_reason: '',
                status: 'Pending'
            });
            // Reset filtered data and documents
            setFilteredEmployees([]);
            setFilteredLeavePolicies([]);
            setExistingDocuments([]);
            setDocumentsToRemove([]);
            setShowModal(true);
        } else if (request) {
            // Show modal with loading state
            setShowModal(true);
            setModalDataLoading(true);

            // Wrap in async IIFE to handle the async operations properly
            (async () => {
                try {
                    const fullData = await hrLeaveRequestsApi.getDetail(request.id);
                    setSelectedRequest(fullData);

                    // Get the company from the employee
                    const employee = employees.find(emp => emp.employee_id === fullData.employee);
                    const companyId = employee ? employee.employee_company : '';

                    // Set existing documents
                    setExistingDocuments(fullData.documents || []);
                    setDocumentsToRemove([]);

                        // Set filtered data FIRST before setting form data
                        if (companyId) {
                            const companyEmployees = employees.filter(emp => emp.employee_company.toString() === companyId.toString());
                            const companyPolicies = leavePolicies.filter(policy => policy.company.toString() === companyId.toString());

                            setFilteredEmployees(companyEmployees);
                            setFilteredLeavePolicies(companyPolicies);
                        }

                        // Fetch policy details first
                        if (fullData.leave_policy) {
                            await handleLeavePolicyChange(fullData.leave_policy);
                        }

                        // NOW set the form data after filtered lists are ready
                        setFormData({
                            company: companyId,
                            employee: fullData.employee,
                            leave_policy: fullData.leave_policy,
                            leave_start_date: fullData.leave_start_date,
                            leave_end_date: fullData.leave_end_date,
                            leave_reason: fullData.leave_reason || '',
                            status: fullData.status
                        });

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

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedRequest(null);
        setFormData({
            company: '',
            employee: '',
            leave_policy: '',
            leave_start_date: '',
            leave_end_date: '',
            leave_reason: '',
            status: 'Pending'
        });
        setDocuments([]);
        setExistingDocuments([]);
        setDocumentsToRemove([]);
        setValidationErrors({});
        setSelectedLeavePolicy(null);
        setModalDataLoading(false);
        setModalError({ show: false, message: '' });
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

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createRequest();
        } else if (modalMode === 'edit') {
            updateRequest();
        }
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

    const getEmployeeName = (empId) => {
        const emp = employees.find(e => e.employee_id === empId);
        return emp ? `${emp.employee_full_name}` : 'Unknown';
    };

    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await fetchUtils();
                // fetchLeaveRequests will be called after selectedCompany is set
                // No need to call it here
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchUtils]);

    // Add this useEffect after existing useEffects
    useEffect(() => {
        if (selectedCompany) {
            fetchCompanyHolidays(selectedCompany);
        }
    }, [selectedCompany, fetchCompanyHolidays]);

    useEffect(() => {
        // Set the first company as default when companies are loaded
        if (companies.length > 0 && !selectedCompany) {
            const firstCompany = companies[0];
            setSelectedCompany(firstCompany.id.toString());
        }
    }, [companies, selectedCompany]);

    // Add this useEffect after existing useEffects
    useEffect(() => {
        if (formData.company) {
            // Filter employees by selected company
            const companyEmployees = employees.filter(emp =>
                emp.employee_company.toString() === formData.company.toString()
            );
            setFilteredEmployees(companyEmployees);

            // Filter leave policies by selected company
            const companyPolicies = leavePolicies.filter(policy =>
                policy.company.toString() === formData.company.toString()
            );
            setFilteredLeavePolicies(companyPolicies);

            // Fetch holidays for the selected company
            fetchCompanyHolidays(formData.company);
        } else {
            setFilteredEmployees([]);
            setFilteredLeavePolicies([]);
        }
    }, [formData.company, employees, leavePolicies, fetchCompanyHolidays]);

    useEffect(() => {
        if (formData.employee) {
            fetchEarnedLeaveEligibility(formData.employee);
        } else {
            setIsEarnedLeaveEligible(false);
        }
    }, [formData.employee, fetchEarnedLeaveEligibility]);


    // Debounce searchInput and update searchTerm
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchTerm(searchInput);
        }, 500); // 500ms debounce
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Sync searchInput state with URL parameter changes (e.g. browser navigation)
    useEffect(() => {
        const urlSearch = searchParams.get('search') || '';
        if (urlSearch !== searchInput) {
            setSearchInput(urlSearch);
            setSearchTerm(urlSearch);
        }
    }, [searchParams]);

    // Load requests when filters change
    useEffect(() => {
        if (!selectedCompany || !uiPermissions.canView) {
            return;
        }
        const handler = setTimeout(() => {
            fetchLeaveRequests();
        }, 300);
        return () => clearTimeout(handler);
    }, [selectedCompany, uiPermissions.canView, fetchLeaveRequests]);
    // Sync state changes with URL query parameters
    useEffect(() => {
        const updates = {
            company: selectedCompany,
            status: selectedStatus,
            employee_id: selectedEmployee,
            leave_type: selectedLeaveType,
            location: selectedLocation,
            search: searchTerm,
            start_date: dateRange.start,
            end_date: dateRange.end,
            page: String(currentPage),
            page_size: String(pageSize),
        };

        patchUrl(updates);
    }, [
        selectedCompany,
        selectedStatus,
        selectedEmployee,
        selectedLeaveType,
        selectedLocation,
        searchTerm,
        dateRange.start,
        dateRange.end,
        currentPage,
        pageSize,
        patchUrl
    ]);
    useEffect(() => {
        setSelectedEmployee('');
        setSelectedLeaveType('');
        setSelectedLocation(''); // ADD THIS LINE
    }, [selectedCompany]);;

    // Filter requests
    useEffect(() => {
        let filtered = leaveRequests;

        // Filter by status
        if (selectedStatus) {
            filtered = filtered.filter(request => request.status === selectedStatus);
        }

        // Filter by employee
        if (selectedEmployee) {
            filtered = filtered.filter(request =>
                request.employee?.toString() === selectedEmployee.toString()
            );
        }

        // Filter by leave type
        if (selectedLeaveType) {
            filtered = filtered.filter(request =>
                request.leave_type?.toLowerCase() === selectedLeaveType.toLowerCase()
            );
        }

        // ADD THIS - Filter by location
        if (selectedLocation) {
            filtered = filtered.filter(request =>
                request.employee_working_location?.location_name === selectedLocation
            );
        }

        // Filter by date range
        if (dateRange.start && dateRange.end) {
            // Both dates selected: check if leave start date is within range
            filtered = filtered.filter(request =>
                new Date(request.leave_start_date) >= new Date(dateRange.start) &&
                new Date(request.leave_start_date) <= new Date(dateRange.end)
            );
        } else if (dateRange.start) {
            // Only start date selected: check if leave start date is from start date onwards
            filtered = filtered.filter(request =>
                new Date(request.leave_start_date) >= new Date(dateRange.start)
            );
        }

        // Search filter
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(request =>
                request.employee_name?.toLowerCase().includes(searchLower) ||
                request.employee?.toString().includes(searchTerm)
            );
        }

        setFilteredRequests(filtered);
    }, [leaveRequests, selectedStatus, selectedEmployee, selectedLeaveType, selectedLocation, dateRange, searchTerm]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCompany, selectedStatus, selectedEmployee, selectedLeaveType, selectedLocation, dateRange, searchTerm]);

    // TableView Columns Configuration
    // Table Config hook
    const { columns, actions } = useHrLeaveRequestsTableConfig({
        uiPermissions,
        submitting,
        downloadingPDF,
        handleConfirmAction,
        handleDownloadIndividualPDF,
        router,
        searchParams,
        getStatusBadge,
        formatDate
    });

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="HR Leave Requests" />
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
                <PageTitle subName="Leave Management" title="HR Leave Requests" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading leave requests...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="hr-leave-requests" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="HR Leave Requests" />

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
                        <HrLeaveRequestsFilters
                            selectedCompany={selectedCompany}
                            onCompanyChange={(val) => { setSelectedCompany(val); setCurrentPage(1); }}
                            selectedLocation={selectedLocation}
                            onLocationChange={(val) => { setSelectedLocation(val); setCurrentPage(1); }}
                            selectedStatus={selectedStatus}
                            onStatusChange={(val) => { setSelectedStatus(val); setCurrentPage(1); }}
                            selectedLeaveType={selectedLeaveType}
                            onLeaveTypeChange={(val) => { setSelectedLeaveType(val); setCurrentPage(1); }}
                            selectedEmployee={selectedEmployee}
                            onEmployeeChange={(val) => { setSelectedEmployee(val); setCurrentPage(1); }}
                            startDate={dateRange.start}
                            onStartDateChange={(val) => { setDateRange(prev => ({ ...prev, start: val })); setCurrentPage(1); }}
                            endDate={dateRange.end}
                            onEndDateChange={(val) => { setDateRange(prev => ({ ...prev, end: val })); setCurrentPage(1); }}
                            onResetFilter={() => {
                                setSelectedCompany(companies[0]?.id?.toString() || '');
                                setSelectedLocation('');
                                setSelectedStatus('');
                                setSelectedLeaveType('');
                                setSelectedEmployee('');
                                setSearchTerm('');
                                setSearchInput('');
                                setDateRange({ start: '', end: '' });
                                setCurrentPage(1);
                            }}
                            canResetFilter={Boolean(selectedLocation || selectedStatus || selectedLeaveType || selectedEmployee || searchInput || dateRange.start || dateRange.end)}
                            canCreate={uiPermissions.canCreate}
                            onCreateRequest={() => handleShowModal('create')}
                            downloadingBulkPDF={downloadingBulkPDF}
                            onBulkDownload={handleBulkDownloadPDF}
                        />

                        <HrLeaveRequestsTableSection
                            data={filteredRequests}
                            columns={columns}
                            actions={actions}
                            loading={tableLoading}
                            company={selectedCompany}
                            currentPage={currentPage}
                            totalPages={totalPages}
                            totalCount={totalCount}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={(size) => {
                                setPageSize(size);
                                setCurrentPage(1);
                            }}
                            searchInput={searchInput}
                            onSearchInputChange={(val) => setSearchInput(val)}
                            onClearSearch={() => {
                                setSearchInput('');
                                setSearchTerm('');
                                setCurrentPage(1);
                            }}
                        />
                    </Col>
                </Row>

                {/* Request Form Modal */}
                <HrLeaveRequestFormModal
                    show={showModal}
                    onHide={handleCloseModal}
                    modalMode={modalMode}
                    formData={formData}
                    setFormData={setFormData}
                    submitting={submitting}
                    modalDataLoading={modalDataLoading}
                    modalError={modalError}
                    setModalError={setModalError}
                    companies={companies}
                    filteredEmployees={filteredEmployees}
                    filteredLeavePolicies={filteredLeavePolicies}
                    isEarnedLeaveEligible={isEarnedLeaveEligible}
                    validationErrors={validationErrors}
                    setValidationErrors={setValidationErrors}
                    handleLeavePolicyChange={handleLeavePolicyChange}
                    calculateLeaveDays={calculateLeaveDays}
                    existingDocuments={existingDocuments}
                    documents={documents}
                    setDocuments={setDocuments}
                    handleRemoveExistingDocument={handleRemoveExistingDocument}
                    handleRemoveNewDocument={handleRemoveNewDocument}
                    handleSubmit={handleSubmit}
                />

                {/* Confirmation Modal */}
                <HrLeaveRequestConfirmModal
                    show={showConfirmModal}
                    onHide={handleConfirmCancel}
                    confirmAction={confirmAction}
                    employeeName={confirmAction ? getEmployeeName(confirmAction.request.employee) : ''}
                    rejectReason={rejectReason}
                    setRejectReason={setRejectReason}
                    onConfirm={executeConfirmAction}
                    submitting={submitting}
                />

            </>
        </PageAccessGuard>
    );
};

export default HRLeaveRequestsPage;