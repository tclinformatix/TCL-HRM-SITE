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
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import FileUploadComponent from '@/components/FileUploadComponent';

const HRLeaveRequestsPage = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const patchUrl = useUrlFilter();

    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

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
    const [selectedStatuses, setSelectedStatuses] = useState(['Pending']); // Default to Approved
    const [modalError, setModalError] = useState({ show: false, message: '' });
    const [bulkDownloadError, setBulkDownloadError] = useState({ show: false, message: '' });

    const [showLeaveHistory, setShowLeaveHistory] = useState(true);
    const [showAllLayerStatus, setShowAllLayerStatus] = useState(true);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '');
    const [selectedStatus, setSelectedStatus] = useState(() => searchParams.get('status') || 'Pending');
    const [selectedEmployee, setSelectedEmployee] = useState(() => searchParams.get('employee_id') || '');
    const [selectedLeaveType, setSelectedLeaveType] = useState(() => searchParams.get('policy_id') || '');
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
    const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
    const [selectedLocation, setSelectedLocation] = useState(() => searchParams.get('location') || ''); // ADD THIS LINE
    const [dateRange, setDateRange] = useState(() => ({
        start: searchParams.get('start_date') || '',
        end: searchParams.get('end_date') || ''
    }));

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedRequest, setSelectedRequest] = useState(null);

    const [showBulkDownloadModal, setShowBulkDownloadModal] = useState(false);
    const [bulkDownloadType, setBulkDownloadType] = useState('selected');
    const [selectedDate, setSelectedDate] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [downloadingPDF, setDownloadingPDF] = useState(false);
    const [downloadingBulkPDF, setDownloadingBulkPDF] = useState(false);

    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');

    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const [filteredLeavePolicies, setFilteredLeavePolicies] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [selectedLeavePolicy, setSelectedLeavePolicy] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [pageSize] = useState(10); // items per page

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

    const employeeDropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(event.target)) {
                setShowEmployeeDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);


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

    // Searchable Employee Dropdown Component
    const SearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        isInvalid = false,
        name = "employee",
        disabled = false
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                `${employee.employee_full_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().includes(searchTerm)
            );
        }, [employees, searchTerm]);

        const handleSelect = (employee) => {
            setSelectedEmployee(employee);
            onChange({
                target: {
                    name: name,
                    value: employee.employee_id
                }
            });
            setIsOpen(false);
            setSearchTerm('');
        };

        return (
            <div className="position-relative">
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ?
                            `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                            placeholder
                        }
                    </span>
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>

                {isOpen && !disabled && (
                    <div
                        className="dropdown-menu show w-100 shadow-lg"
                        style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            zIndex: 1050,
                            maxHeight: '350px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>

                        {filteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No employees found for this company
                            </div>
                        ) : (
                            filteredEmployees.map(employee => (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className="dropdown-item d-flex align-items-center"
                                    onClick={() => handleSelect(employee)}
                                >
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">
                                            {employee.employee_full_name}
                                        </div>
                                        <small className="text-muted">ID: {employee.employee_id}</small>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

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
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLeavePolicies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(data);
            }
        } catch (error) {
            // console.error('Error fetching leave policies:', error);
            showAlert('Failed to load leave policies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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

    const fetchEarnedLeaveEligibility = useCallback(async (employeeId) => {
        if (!employeeId) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/fetch-employee-earned-leave-eligibility/?employee_id=${employeeId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setIsEarnedLeaveEligible(data.is_eligible === true);
            } else {
                setIsEarnedLeaveEligible(false);
            }
        } catch (error) {
            console.error('Error fetching earned leave eligibility:', error);
            setIsEarnedLeaveEligible(false);
        }
    }, [API_BASE_URL, API_TOKEN]);


    const fetchLeaveRequests = useCallback(async () => {
        try {
            setLoading(true); // Show loading state
            const params = new URLSearchParams();

            params.append('status', selectedStatus);

            if (selectedCompany) params.append('company_id', selectedCompany);
            if (selectedEmployee) params.append('employee_id', selectedEmployee);
            if (dateRange.start) params.append('start_date', dateRange.start);
            if (dateRange.end) params.append('end_date', dateRange.end);
            if (selectedLeaveType) params.append('policy_id', selectedLeaveType);
            if (selectedLocation) params.append('location', selectedLocation);
            if (searchTerm.trim()) params.append('search', searchTerm.trim());

            // Add filtering by id, only from query param
            const queryId = searchParams.get('id');
            if (queryId) {
                params.append('id', queryId);
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/fetch-all/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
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
            }
        } catch (error) {
            showAlert('Failed to load leave requests', 'danger');
        } finally {
            setLoading(false); // Hide loading state after fetch completes
        }
    }, [API_BASE_URL, API_TOKEN, selectedCompany, selectedStatus, selectedEmployee, dateRange, pageSize, showAlert]);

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

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    // Don't set Content-Type - let browser set it with boundary for FormData
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Leave request created successfully', 'success');
                fetchLeaveRequests();
                handleCloseModal();
                setDocuments([]);
                setValidationErrors({});
            } else {
                const error = await response.json();
                setModalError({ show: true, message: `${error.error || 'Unknown error'}` }); // CHANGE THIS
            }
        } catch (error) {
            setModalError({ show: true, message: 'Failed to create leave request' }); // CHANGE THIS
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

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${selectedRequest.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    // Don't set Content-Type - let browser set it with boundary for FormData
                },
                body: formDataToSend
            });

            if (response.ok) {
                showAlert('Leave request updated successfully', 'success');
                fetchLeaveRequests();
                handleCloseModal();
                setDocuments([]);
                setValidationErrors({});
            } else {
                const error = await response.json();
                setModalError({ show: true, message: `${error.error || 'Unknown error'}` }); // CHANGE THIS
            }
        } catch (error) {
            setModalError({ show: true, message: 'Failed to update leave request' }); // CHANGE THIS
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
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${requestId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Leave request deleted successfully', 'success');
                fetchLeaveRequests();
            } else {
                const error = await response.json();
                showAlert(`Failed to delete request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error deleting request:', error);
            showAlert('Failed to delete leave request', 'danger');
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
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${requestId}/approve/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Leave request approved successfully', 'success');
                fetchLeaveRequests();
            } else {
                const error = await response.json();
                showAlert(`Failed to approve request: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error approving request:', error);
            showAlert('Failed to approve leave request', 'danger');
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
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${requestId}/reject/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reason: reason || 'Rejected by HR' })
            });

            if (response.ok) {
                showAlert('Leave request rejected successfully', 'success');
                fetchLeaveRequests();
            } else {
                const error = await response.json();
                showAlert(`Failed to reject request: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error rejecting request:', error);
            showAlert('Failed to reject leave request', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Handler for bulk download modal
    const handleShowBulkDownloadModal = () => {
        const today = new Date().toISOString().split('T')[0];
        setSelectedDate(today);
        setStartDate('');
        setEndDate('');
        setBulkDownloadType('selected');
        setSelectedStatuses(['Pending']);
        setBulkDownloadError({ show: false, message: '' });
        setShowBulkDownloadModal(true);
    };

    const handleCloseBulkDownloadModal = () => {
        setShowBulkDownloadModal(false);
        setSelectedDate('');
        setStartDate('');
        setEndDate('');
        setBulkDownloadType('selected');
        setSelectedStatuses(['Pending']);
        setBulkDownloadError({ show: false, message: '' });
    };

    // Bulk download PDF
    const handleBulkDownloadPDF = async () => {
        // Clear previous errors
        setBulkDownloadError({ show: false, message: '' }); // ADD THIS

        if (bulkDownloadType === 'selected' && !selectedDate) {
            setBulkDownloadError({ show: true, message: 'Please select a date' }); // CHANGE THIS
            return;
        }
        if (bulkDownloadType === 'range' && (!startDate || !endDate)) {
            setBulkDownloadError({ show: true, message: 'Please select both start and end dates' }); // CHANGE THIS
            return;
        }
        if (bulkDownloadType === 'range' && new Date(startDate) > new Date(endDate)) {
            setBulkDownloadError({ show: true, message: 'Start date cannot be after end date' }); // CHANGE THIS
            return;
        }
        if (selectedStatuses.length === 0) {
            setBulkDownloadError({ show: true, message: 'Please select at least one status' }); // CHANGE THIS
            return;
        }

        try {
            setDownloadingBulkPDF(true);

            const requestBody = {
                company_id: selectedCompany,
                leave_status: selectedStatuses,
            };

            if (bulkDownloadType === 'selected') {
                requestBody.selected_date = selectedDate;
            } else {
                requestBody.start_date = startDate;
                requestBody.end_date = endDate;
            }

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/download-bulk-leave-pdf/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                const filename = bulkDownloadType === 'selected'
                    ? `Leave_Summary_${selectedDate}.pdf`
                    : `Leave_Summary_${startDate}_to_${endDate}.pdf`;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('PDF downloaded successfully', 'success');
                handleCloseBulkDownloadModal();
            } else {
                const error = await response.json();
                setBulkDownloadError({ show: true, message: `Failed to download PDF: ${error.error || 'Unknown error'}` }); // CHANGE THIS
            }
        } catch (error) {
            console.error('Error downloading bulk PDF:', error);
            setBulkDownloadError({ show: true, message: 'Failed to download PDF. Please try again.' }); // CHANGE THIS
        } finally {
            setDownloadingBulkPDF(false);
        }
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
                    // Fetch full request details
                    const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${request.id}/fetch-request/`, {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    if (response.ok) {
                        const fullData = await response.json();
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
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/hr/requests/${request.id}/fetch-request/`, {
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
                await Promise.all([
                    fetchCompanies(),
                    fetchEmployees(),
                    fetchLeavePolicies()
                ]);
                // fetchLeaveRequests will be called after selectedCompany is set
                // No need to call it here
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchLeavePolicies]);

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


    // Load requests when filters change
    useEffect(() => {
        if (selectedCompany && uiPermissions.canView) {
            fetchLeaveRequests();
        }
    }, [selectedCompany, uiPermissions.canView, fetchLeaveRequests]);
    // Sync state changes with URL query parameters
    useEffect(() => {
        const updates = {
            company: selectedCompany,
            status: selectedStatus,
            employee_id: selectedEmployee,
            policy_id: selectedLeaveType,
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
            const selectedPolicy = leavePolicies.find(p => p.id?.toString() === selectedLeaveType.toString());
            const selectedTypeName = selectedPolicy?.leave_type || '';
            filtered = filtered.filter(request =>
                (request.leave_policy?.toString() === selectedLeaveType.toString()) ||
                (selectedTypeName && request.leave_type?.toLowerCase() === selectedTypeName.toLowerCase())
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
    }, [leaveRequests, selectedStatus, selectedEmployee, selectedLeaveType, selectedLocation, dateRange, searchTerm, leavePolicies]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCompany, selectedStatus, selectedEmployee, selectedLeaveType, selectedLocation, dateRange, searchTerm]);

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
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Leave Requests Management
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {selectedCompany && (
                                            <Button
                                                variant="outline-primary"
                                                onClick={handleShowBulkDownloadModal}
                                                disabled={downloadingBulkPDF}
                                                className="d-flex align-items-center"
                                            >
                                                {downloadingBulkPDF ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Downloading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <IconifyIcon icon="solar:download-minimalistic-bold" className="me-2" />
                                                        Bulk Download
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={() => handleShowModal('create')}
                                                disabled={submitting}
                                            >
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Create Request
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => setSelectedCompany(e.target.value)}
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
                                                {uniqueLocations.map(location => (
                                                    <option key={location} value={location}>
                                                        {location}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={1}>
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
                                            <Form.Label className="small">Leave Type</Form.Label>
                                            <Form.Select
                                                value={selectedLeaveType}
                                                onChange={(e) => setSelectedLeaveType(e.target.value)}
                                                disabled={!selectedCompany}
                                            >
                                                <option value="">All Leave Types</option>
                                                {leavePolicies
                                                    .filter(policy => !selectedCompany || policy.company?.toString() === selectedCompany.toString())
                                                    .map(policy => (
                                                        <option key={policy.id} value={policy.id}>
                                                            {policy.leave_type}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>

                                    {/* Searchable Employee Filter */}
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Employee</Form.Label>
                                            <div style={{ position: 'relative' }} ref={employeeDropdownRef}>
                                                <div
                                                    className={`form-control d-flex align-items-center justify-content-between ${!selectedCompany ? 'bg-light' : ''}`}
                                                    style={{ cursor: selectedCompany ? 'pointer' : 'not-allowed' }}
                                                    onClick={() => selectedCompany && setShowEmployeeDropdown(!showEmployeeDropdown)}
                                                >
                                                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                                                        {selectedEmployee
                                                            ? (() => {
                                                                const emp = employees.find(e => e.employee_id === selectedEmployee);
                                                                return emp ? `${emp.employee_full_name} (${emp.employee_id})` : 'All Employees';
                                                            })()
                                                            : 'All Employees'
                                                        }
                                                    </span>
                                                    <IconifyIcon icon={showEmployeeDropdown ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                                                </div>

                                                {showEmployeeDropdown && selectedCompany && (
                                                    <div
                                                        className="dropdown-menu show w-100 shadow-lg"
                                                        style={{
                                                            position: 'absolute',
                                                            top: '100%',
                                                            left: 0,
                                                            right: 0,
                                                            zIndex: 1050,
                                                            maxHeight: '300px',
                                                            overflow: 'auto'
                                                        }}
                                                    >
                                                        <div className="p-2 sticky-top bg-white" style={{ top: 0, zIndex: 1 }}>
                                                            <input
                                                                type="text"
                                                                className="form-control form-control-sm"
                                                                placeholder="Search by name or ID..."
                                                                value={employeeSearchTerm}
                                                                onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                                                onClick={(e) => e.stopPropagation()}
                                                                autoFocus
                                                            />
                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="dropdown-item fw-semibold text-primary"
                                                            onClick={() => {
                                                                setSelectedEmployee('');
                                                                setEmployeeSearchTerm('');
                                                                setShowEmployeeDropdown(false);
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                            All Employees
                                                        </button>

                                                        <div className="dropdown-divider my-0"></div>

                                                        {(() => {
                                                            const filteredEmps = employees
                                                                .filter(emp =>
                                                                    emp.employee_company.toString() === selectedCompany.toString() &&
                                                                    (employeeSearchTerm.trim() === '' ||
                                                                        emp.employee_full_name.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                                                                        emp.employee_id.toLowerCase().includes(employeeSearchTerm.toLowerCase()))
                                                                );

                                                            if (filteredEmps.length === 0) {
                                                                return (
                                                                    <div className="dropdown-item-text text-muted text-center py-3">
                                                                        <IconifyIcon icon="solar:user-broken" className="fs-24 mb-2" />
                                                                        <div>No employees found</div>
                                                                    </div>
                                                                );
                                                            }

                                                            return filteredEmps.map(emp => (
                                                                <button
                                                                    key={emp.employee_id}
                                                                    type="button"
                                                                    className="dropdown-item d-flex align-items-center"
                                                                    onClick={() => {
                                                                        setSelectedEmployee(emp.employee_id);
                                                                        setEmployeeSearchTerm('');
                                                                        setShowEmployeeDropdown(false);
                                                                    }}
                                                                >
                                                                    <div className="me-2">
                                                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex-grow-1">
                                                                        <div className="fw-medium">
                                                                            {emp.employee_full_name}
                                                                        </div>
                                                                        <small className="text-muted">ID: {emp.employee_id}</small>
                                                                    </div>
                                                                </button>
                                                            ));
                                                        })()}
                                                    </div>
                                                )}
                                            </div>
                                        </Form.Group>
                                    </Col>

                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row className="g-3 mt-2">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Start Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={dateRange.start}
                                                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">End Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={dateRange.end}
                                                min={dateRange.start}
                                                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                                                disabled={!dateRange.start}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {filteredRequests.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Requests Found</h5>
                                        <p className="text-muted">
                                            {leaveRequests.length === 0 ?
                                                'No leave requests found for the selected filters.' :
                                                'No requests match your current search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Leave Type</th>
                                                    <th>Duration</th>
                                                    <th>Days</th>
                                                    <th>Status</th>
                                                    <th>Submitted</th>
                                                    <th style={{ width: '200px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredRequests.map((request, idx) => (
                                                    <tr key={request.id}>
                                                        <td>{idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                    <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                </div>
                                                                <div>
                                                                    <div className="fw-medium">{request.employee_name}</div>
                                                                    <small className="text-muted">ID: {request.employee}</small>
                                                                </div>
                                                            </div>
                                                        </td>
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
                                                                <Button
                                                                    variant="soft-info"
                                                                    onClick={() => handleShowDetails(request)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        onClick={() => handleShowModal('edit', request)}
                                                                        disabled={submitting}
                                                                        title="Edit Request"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                                    </Button>
                                                                )}
                                                                {/* {uiPermissions.canApprove && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-success"
                                                                        onClick={() => handleConfirmAction('approve', request)}
                                                                        disabled={submitting}
                                                                        title="Approve Request"
                                                                    >
                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canReject && request.status === 'Pending' && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleConfirmAction('reject', request)}
                                                                        disabled={submitting}
                                                                        title="Reject Request"
                                                                    >
                                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                                    </Button>
                                                                )} */}
                                                                {uiPermissions.canDelete && request.status !== 'Approved' && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        onClick={() => handleConfirmAction('delete', request)}
                                                                        disabled={submitting}
                                                                        title="Delete Request"
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    variant="soft-primary"
                                                                    onClick={() => handleDownloadIndividualPDF(request)}
                                                                    disabled={downloadingPDF}
                                                                    title="Download PDF"
                                                                >
                                                                    <IconifyIcon icon="solar:download-minimalistic-broken" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination Controls */}
                            {totalPages > 1 && (
                                <CardFooter className="d-flex justify-content-between align-items-center">
                                    <div className="text-muted">
                                        Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} requests
                                    </div>
                                    <div className="d-flex gap-2">
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(prev => prev - 1)}
                                        >
                                            <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                                            Previous
                                        </Button>
                                        <div className="d-flex align-items-center gap-1">
                                            {[...Array(totalPages)].map((_, index) => {
                                                const page = index + 1;
                                                // Show first page, last page, current page, and adjacent pages
                                                if (
                                                    page === 1 ||
                                                    page === totalPages ||
                                                    (page >= currentPage - 1 && page <= currentPage + 1)
                                                ) {
                                                    return (
                                                        <Button
                                                            key={page}
                                                            variant={currentPage === page ? 'primary' : 'outline-primary'}
                                                            size="sm"
                                                            onClick={() => setCurrentPage(page)}
                                                        >
                                                            {page}
                                                        </Button>
                                                    );
                                                } else if (page === currentPage - 2 || page === currentPage + 2) {
                                                    return <span key={page}>...</span>;
                                                }
                                                return null;
                                            })}
                                        </div>
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(prev => prev + 1)}
                                        >
                                            Next
                                            <IconifyIcon icon="solar:alt-arrow-right-broken" className="ms-1" />
                                        </Button>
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
                            {modalMode === 'create' ? 'Create Leave Request' : 'Edit Leave Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError.show && (
                            <Alert
                                variant="danger"
                                dismissible
                                onClose={() => setModalError({ show: false, message: '' })}
                                className="mb-3"
                            >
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
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.company}
                                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                        disabled={modalMode === 'edit' || submitting}
                                        required
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    {modalMode === 'edit' && (
                                        <Form.Text className="text-muted">
                                            Company cannot be changed in edit mode
                                        </Form.Text>
                                    )}
                                </Form.Group>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                            <SearchableEmployeeDropdown
                                                employees={filteredEmployees}
                                                value={formData.employee}
                                                onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                                placeholder={formData.company ? "Select Employee" : "Select Company First"}
                                                isInvalid={false}
                                                disabled={modalMode === 'edit' || !formData.company || submitting}
                                            />
                                            {modalMode === 'edit' && (
                                                <Form.Text className="text-muted">
                                                    Employee cannot be changed in edit mode
                                                </Form.Text>
                                            )}
                                            {!formData.company && (
                                                <Form.Text className="text-muted">
                                                    Please select a company first to see employees
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                name="leave_policy"
                                                value={formData.leave_policy}
                                                onChange={(e) => handleLeavePolicyChange(e.target.value)}
                                                isInvalid={!!validationErrors.leave_policy}
                                                disabled={modalMode === 'edit' || !formData.employee}
                                            >
                                                <option value="">Select Leave Type</option>
                                                {filteredLeavePolicies
                                                    .filter(policy => isEarnedLeaveEligible ? true : !policy.include_earned_leave)
                                                    .map(policy => (
                                                        <option key={policy.id} value={policy.id}>
                                                            {policy.leave_type}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                            {validationErrors.leave_policy && (
                                                <Form.Control.Feedback type="invalid">
                                                    {validationErrors.leave_policy}
                                                </Form.Control.Feedback>
                                            )}
                                            {modalMode === 'edit' && (
                                                <Form.Text className="text-muted">
                                                    Leave policy cannot be changed in edit mode
                                                </Form.Text>
                                            )}
                                            {!formData.company && (
                                                <Form.Text className="text-muted">
                                                    Please select a company first to see leave policies
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={formData.leave_start_date}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, leave_start_date: e.target.value });
                                                    if (validationErrors.leave_start_date) {
                                                        setValidationErrors({ ...validationErrors, leave_start_date: null });
                                                    }
                                                }}
                                                isInvalid={!!validationErrors.leave_start_date}
                                                disabled={submitting}
                                                required
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.leave_start_date}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={formData.leave_end_date}
                                                onChange={(e) => {
                                                    setFormData({ ...formData, leave_end_date: e.target.value });
                                                    if (validationErrors.leave_end_date) {
                                                        setValidationErrors({ ...validationErrors, leave_end_date: null });
                                                    }
                                                }}
                                                min={formData.leave_start_date}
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

                                {/* {formData.leave_start_date && formData.leave_end_date && (
                                    <Alert variant="info" className="mb-3">
                                        <small>
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                            Total {(() => {
                                                const policy = filteredLeavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
                                                return policy?.include_holidays ? 'calendar' : 'working';
                                            })()} days: <strong>{calculateLeaveDays()} days</strong>
                                            {loadingHolidays && (
                                                <span className="ms-2">
                                                    <Spinner animation="border" size="sm" />
                                                    <span className="ms-1">Checking holidays...</span>
                                                </span>
                                            )}
                                            {formData.leave_policy && (() => {
                                                const policy = filteredLeavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());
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
                                )} */}

                                {formData.leave_policy && formData.employee && (
                                    <div className="bg-light p-3 rounded mb-2">
                                        <h6>Leave Policy Information</h6>
                                        {(() => {
                                            const policy = filteredLeavePolicies.find(p => p.id.toString() === formData.leave_policy.toString());

                                            if (policy) {
                                                const isEarnedLeave = policy.include_earned_leave || false;
                                                const requestedDays = calculateLeaveDays();

                                                return (
                                                    <div className="small">
                                                        <div>
                                                            <strong>Leave Type: </strong>
                                                            {policy.leave_type}
                                                            {isEarnedLeave && <Badge bg="info" className="ms-2">Earned Leave</Badge>}
                                                            {policy.is_special_leave && <Badge bg="warning" className="ms-2">Special Leave</Badge>}
                                                        </div>
                                                        {!isEarnedLeave && !policy.is_special_leave && (
                                                            <div>
                                                                <strong>Annual Allocation: </strong>
                                                                {policy.leave_days_per_year} days
                                                            </div>
                                                        )}
                                                        {isEarnedLeave && (
                                                            <div className="text-info mt-2">
                                                                <IconifyIcon icon="solar:star-bold" className="me-1" />
                                                                This is an earned leave policy. Leave balance is calculated based on work days.
                                                            </div>
                                                        )}
                                                        <div><strong>Requesting:</strong> {requestedDays} days</div>
                                                        <div className="text-muted mt-2">
                                                            {policy.is_paid ? 'Paid leave' : 'Unpaid leave'} •
                                                            {policy.include_holidays ? ' Includes holidays' : ' Excludes holidays'}
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                )}

                                <Form.Group className="mb-3">
                                    <Form.Label>Reason</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={formData.leave_reason}
                                        onChange={(e) => setFormData({ ...formData, leave_reason: e.target.value })}
                                        disabled={submitting}
                                        placeholder="Enter reason for leave..."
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
                                                                {new Date(doc.uploaded_at).toLocaleDateString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        variant="soft-danger"
                                                        size="sm"
                                                        onClick={() => handleRemoveExistingDocument(doc.id)}
                                                        disabled={submitting}
                                                        title="Remove document"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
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
                                                        <Button
                                                            variant="soft-danger"
                                                            size="sm"
                                                            onClick={() => handleRemoveNewDocument(index)}
                                                            disabled={submitting}
                                                            title="Remove file"
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                        </Button>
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
                            </Form>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting || modalDataLoading}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={
                                submitting ||
                                modalDataLoading ||
                                !formData.company ||
                                !formData.employee ||
                                !formData.leave_policy ||
                                !formData.leave_start_date ||
                                !formData.leave_end_date ||
                                Object.keys(validationErrors).length > 0
                            }
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {modalMode === 'create' ? 'Create Request' : 'Update Request'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Confirmation Modal */}
                <Modal show={showConfirmModal} onHide={handleConfirmCancel} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={
                                    confirmAction?.type === 'approve' ? "solar:check-circle-broken" :
                                        confirmAction?.type === 'reject' ? "solar:close-circle-broken" :
                                            "solar:trash-bin-trash-broken"
                                }
                                className="me-2"
                            />
                            {confirmAction?.type === 'approve' && 'Approve Leave Request'}
                            {confirmAction?.type === 'reject' && 'Reject Leave Request'}
                            {confirmAction?.type === 'delete' && 'Delete Leave Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {confirmAction && (
                            <>
                                <p>
                                    {confirmAction.type === 'approve' &&
                                        `Are you sure you want to approve the leave request for ${getEmployeeName(confirmAction.request.employee)}?`}

                                    {confirmAction.type === 'reject' &&
                                        `Are you sure you want to reject the leave request for ${getEmployeeName(confirmAction.request.employee)}?`}

                                    {confirmAction.type === 'delete' &&
                                        `Are you sure you want to delete the leave request for ${getEmployeeName(confirmAction.request.employee)}?`}
                                </p>

                                {confirmAction.type === 'reject' && (
                                    <Form.Group className="mt-3">
                                        <Form.Label>Reason for Rejection</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            value={rejectReason}
                                            onChange={(e) => setRejectReason(e.target.value)}
                                            placeholder="Enter reason for rejection..."
                                        />
                                    </Form.Group>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleConfirmCancel}>
                            Cancel
                        </Button>
                        <Button
                            variant={
                                confirmAction?.type === 'approve' ? 'success' :
                                    confirmAction?.type === 'reject' ? 'danger' :
                                        'danger'
                            }
                            onClick={executeConfirmAction}
                            disabled={
                                submitting ||
                                (confirmAction?.type === 'reject' && !rejectReason.trim())
                            }
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {confirmAction?.type === 'approve' && 'Approving...'}
                                    {confirmAction?.type === 'reject' && 'Rejecting...'}
                                    {confirmAction?.type === 'delete' && 'Deleting...'}
                                </>
                            ) : (
                                <>
                                    {confirmAction?.type === 'approve' && 'Approve Request'}
                                    {confirmAction?.type === 'reject' && 'Reject Request'}
                                    {confirmAction?.type === 'delete' && 'Delete Request'}
                                </>
                            )}
                        </Button>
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
                                        <h6>Employee Information</h6>
                                        <div className="mb-3">
                                            <strong>Name:</strong> {selectedRequest.employee_name}<br />
                                            <strong>ID:</strong> {selectedRequest.employee}<br />
                                            <strong>Company:</strong> {selectedRequest.company_name}<br />
                                            <strong>Department:</strong> {selectedRequest.department_name} <br />
                                            {selectedRequest.created_by && (
                                                <>
                                                    <strong>Created By:</strong> {selectedRequest.created_by}
                                                </>
                                            )}
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Leave Details</h6>
                                        <div className="mb-3">
                                            <strong>Type:</strong> {selectedRequest.leave_type}<br />
                                            <strong>Duration:</strong> {selectedRequest.leave_days} days<br />
                                            <strong>Start:</strong> {formatDate(selectedRequest.leave_start_date)}<br />
                                            <strong>End:</strong> {formatDate(selectedRequest.leave_end_date)}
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
                                                <div key={doc.id} className="d-flex align-items-center justify-content-between mb-2 p-2 bg-light rounded">
                                                    <div className="d-flex align-items-center flex-grow-1">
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
                                                                Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        variant="soft-primary"
                                                        size="sm"
                                                        as="a"
                                                        href={doc.document}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <IconifyIcon icon="solar:eye-broken" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="mb-3">
                                    <h6>Status & Timeline</h6>
                                    <div className="d-flex align-items-center gap-3">
                                        <Badge bg={getStatusBadge(selectedRequest.status)} className="fs-14">
                                            {selectedRequest.status}
                                        </Badge>
                                        <small className="text-muted">
                                            Submitted: {formatDate(selectedRequest.created_at)}
                                        </small>
                                    </div>
                                </div>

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
                        <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>
                {/* Bulk Download Modal */}
                <Modal show={showBulkDownloadModal} onHide={handleCloseBulkDownloadModal} centered size="lg">
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title className="d-flex align-items-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 p-2 me-3">
                                <IconifyIcon
                                    icon="solar:download-minimalistic-bold"
                                    className="text-primary"
                                    style={{ fontSize: '24px' }}
                                />
                            </div>
                            <div>
                                <h5 className="mb-0">Bulk Download Leave Summary</h5>
                                <small className="text-muted">Generate PDF report for leave requests</small>
                            </div>
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-2">
                        {/* Error Alert */}
                        {bulkDownloadError.show && (
                            <Alert
                                variant="danger"
                                dismissible
                                onClose={() => setBulkDownloadError({ show: false, message: '' })}
                                className="mb-3"
                            >
                                <div className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2 fs-20" />
                                    <div>{bulkDownloadError.message}</div>
                                </div>
                            </Alert>
                        )}
                        <Alert variant="info" className="mb-4 border-0" style={{ backgroundColor: '#e3f2fd' }}>
                            <div className="d-flex align-items-start">
                                <IconifyIcon
                                    icon="solar:info-circle-broken"
                                    className="me-3 mt-1 text-info"
                                    style={{ fontSize: '20px' }}
                                />
                                <div className="flex-grow-1">
                                    <h6 className="mb-2 text-info">Download Options</h6>
                                    <p className="mb-0 small">
                                        Choose to download leave summary for a specific date or a date range.
                                        The PDF will include all approved leave requests for the selected period.
                                    </p>
                                </div>
                            </div>
                        </Alert>

                        {/* Download Type Selection */}
                        <Card className="mb-4 border-0 shadow-sm">
                            <CardBody>
                                <Form.Group className="mb-3">
                                    <Form.Label className="fw-semibold mb-3 d-flex align-items-center">
                                        <IconifyIcon icon="solar:calendar-search-broken" className="me-2 text-primary" />
                                        Select Download Type
                                    </Form.Label>
                                    <div className="d-flex gap-3">
                                        <div
                                            className={`flex-fill p-3 border rounded cursor-pointer ${bulkDownloadType === 'selected' ? 'border-primary bg-primary bg-opacity-10' : 'border-secondary'}`}
                                            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                            onClick={() => setBulkDownloadType('selected')}
                                        >
                                            <Form.Check
                                                type="radio"
                                                id="download-type-selected"
                                                name="downloadType"
                                                checked={bulkDownloadType === 'selected'}
                                                onChange={() => setBulkDownloadType('selected')}
                                                label={
                                                    <div>
                                                        <div className="fw-semibold">Specific Date</div>
                                                        <small className="text-muted">Download for a single date</small>
                                                    </div>
                                                }
                                            />
                                        </div>
                                        <div
                                            className={`flex-fill p-3 border rounded cursor-pointer ${bulkDownloadType === 'range' ? 'border-primary bg-primary bg-opacity-10' : 'border-secondary'}`}
                                            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                            onClick={() => setBulkDownloadType('range')}
                                        >
                                            <Form.Check
                                                type="radio"
                                                id="download-type-range"
                                                name="downloadType"
                                                checked={bulkDownloadType === 'range'}
                                                onChange={() => setBulkDownloadType('range')}
                                                label={
                                                    <div>
                                                        <div className="fw-semibold">Date Range</div>
                                                        <small className="text-muted">Download for a period</small>
                                                    </div>
                                                }
                                            />
                                        </div>
                                    </div>
                                </Form.Group>

                                {/* Date Inputs */}
                                {bulkDownloadType === 'selected' ? (
                                    <Form.Group>
                                        <Form.Label className="d-flex align-items-center">
                                            <IconifyIcon icon="solar:calendar-mark-broken" className="me-2" />
                                            Select Date <span className="text-danger ms-1">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                        <Form.Text className="text-muted">
                                            Select the date for which you want to download the leave summary
                                        </Form.Text>
                                    </Form.Group>
                                ) : (
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                    Start Date <span className="text-danger ms-1">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={startDate}
                                                    onChange={(e) => setStartDate(e.target.value)}
                                                    max={endDate || new Date().toISOString().split('T')[0]}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="d-flex align-items-center">
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                                    End Date <span className="text-danger ms-1">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={endDate}
                                                    onChange={(e) => setEndDate(e.target.value)}
                                                    min={startDate}
                                                    max={new Date().toISOString().split('T')[0]}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col xs={12}>
                                            <Form.Text className="text-muted">
                                                Select the date range for the leave summary report
                                            </Form.Text>
                                        </Col>
                                    </Row>
                                )}
                            </CardBody>
                        </Card>

                        {/* Status Selection */}
                        <Card className="mb-4 border-0 shadow-sm">
                            <CardBody>
                                <Form.Group>
                                    <Form.Label className="fw-semibold mb-3 d-flex align-items-center">
                                        <IconifyIcon icon="solar:filter-broken" className="me-2 text-primary" />
                                        Select Status(es) <span className="text-danger ms-1">*</span>
                                    </Form.Label>

                                    <div className="d-flex flex-wrap gap-2 mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="status-all"
                                            label="Select All"
                                            checked={selectedStatuses.length === 4}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedStatuses(['Pending', 'Approved', 'Rejected', 'Cancelled']);
                                                } else {
                                                    setSelectedStatuses([]);
                                                }
                                            }}
                                            className="border rounded px-4 py-2 bg-light"
                                        />
                                    </div>

                                    <div className="d-flex flex-wrap gap-2">
                                        {['Approved', 'Pending', 'Rejected', 'Cancelled'].map(status => (
                                            <div
                                                key={status}
                                                className={`p-2 rounded cursor-pointer ${selectedStatuses.includes(status)
                                                    ? 'bg-primary bg-opacity-10'
                                                    : 'border-secondary'
                                                    }`}
                                                style={{ cursor: 'pointer', transition: 'all 0.2s', minWidth: '120px' }}
                                                onClick={() => {
                                                    if (selectedStatuses.includes(status)) {
                                                        setSelectedStatuses(selectedStatuses.filter(s => s !== status));
                                                    } else {
                                                        setSelectedStatuses([...selectedStatuses, status]);
                                                    }
                                                }}
                                            >
                                                <Form.Check
                                                    type="checkbox"
                                                    id={`status-${status}`}
                                                    checked={selectedStatuses.includes(status)}
                                                    onChange={() => { }}
                                                    label={
                                                        <div className="d-flex align-items-center">
                                                            <Badge bg={getStatusBadge(status)} className="me-2">
                                                                {status}
                                                            </Badge>
                                                        </div>
                                                    }
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <Form.Text className="text-muted mt-2 d-block">
                                        Select one or more status types to include in the report
                                    </Form.Text>
                                </Form.Group>
                            </CardBody>
                        </Card>

                        {/* Preview Info */}
                        <Card className="border-0" style={{ backgroundColor: '#f8f9fa' }}>
                            <CardBody>
                                <h6 className="mb-3 d-flex align-items-center">
                                    <IconifyIcon icon="solar:document-text-broken" className="me-2 text-success" />
                                    PDF Report Will Include:
                                </h6>
                                <Row>
                                    <Col md={6}>
                                        <div className="d-flex align-items-start mb-2">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success me-2 mt-1" />
                                            <small>Employee leave details</small>
                                        </div>
                                        <div className="d-flex align-items-start mb-2">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success me-2 mt-1" />
                                            <small>Leave types and durations</small>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="d-flex align-items-start mb-2">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success me-2 mt-1" />
                                            <small>Approval status</small>
                                        </div>
                                        <div className="d-flex align-items-start mb-2">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success me-2 mt-1" />
                                            <small>Date-wise summary</small>
                                        </div>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button
                            variant="outline-secondary"
                            onClick={handleCloseBulkDownloadModal}
                            disabled={downloadingBulkPDF}
                            className="px-4"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkDownloadPDF}
                            disabled={downloadingBulkPDF ||
                                (bulkDownloadType === 'selected' && !selectedDate) ||
                                (bulkDownloadType === 'range' && (!startDate || !endDate))}
                            className="px-4"
                        >
                            {downloadingBulkPDF ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Generating PDF...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-minimalistic-bold" className="me-2" />
                                    Download PDF
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard >
    );
};

export default HRLeaveRequestsPage;