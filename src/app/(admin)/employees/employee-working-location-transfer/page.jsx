'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, Nav } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useTabState from '@/hooks/useTabState';
import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { authManager, secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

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

// Approval Details Section Component
const ApprovalDetailsSection = ({ approvals, showApprovalDetails, toggleApprovalDetails }) => {
    if (!approvals || approvals.length === 0) return null;

    return (
        <div className="mb-4">
            <AppButton
                variant="outline-primary"
                size="sm"
                onClick={toggleApprovalDetails}
                className="d-flex align-items-center w-100 justify-content-between"
            >
                <span>
                    <IconifyIcon
                        icon={showApprovalDetails ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"}
                        className="me-2"
                    />
                    {showApprovalDetails ? 'Hide' : 'Show'} Complete Approval Workflow
                </span>
                <Badge bg="info">{approvals.length} {approvals.length === 1 ? 'Layer' : 'Layers'}</Badge>
            </AppButton>

            {showApprovalDetails && (
                <Card className="mt-3 border">
                    <CardBody className="p-0">
                        <div className="table-responsive">
                            <Table className="mb-0" hover>
                                <thead className="table-light">
                                    <tr>
                                        <th className="px-3 py-3">Layer</th>
                                        <th className="px-3 py-3">Signatories</th>
                                        <th className="px-3 py-3">Status</th>
                                        <th className="px-3 py-3">Action By</th>
                                        <th className="px-3 py-3">Action Date</th>
                                        <th className="px-3 py-3">Comments</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {approvals.map((approval, index) => (
                                        <tr key={index}>
                                            <td className="px-3 py-3">
                                                <div className="d-flex align-items-center">
                                                    <div
                                                        className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-2"
                                                        style={{ width: '32px', height: '32px', minWidth: '32px' }}
                                                    >
                                                        <span className="text-primary fw-semibold small">
                                                            {approval.layer_number}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <div className="fw-medium">{approval.layer_name}</div>
                                                        <small className="text-muted">{approval.layer_type}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="d-flex flex-column gap-1">
                                                    {approval.all_signatories && approval.all_signatories.map((signatory, idx) => (
                                                        <div key={idx} className="small">
                                                            <div className="fw-medium text-dark">{signatory.employee_name}</div>
                                                            <div className="text-muted">
                                                                {signatory.employee_id} • {signatory.designation}
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <Badge bg="secondary" className="align-self-start">
                                                        {approval.total_signatories} {approval.total_signatories === 1 ? 'Signatory' : 'Signatories'}
                                                    </Badge>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <Badge
                                                    bg={
                                                        approval.layer_status === 'Approved' ? 'success' :
                                                            approval.layer_status === 'Rejected' ? 'danger' :
                                                                approval.layer_status === 'Pending' ? 'warning' :
                                                                    'secondary'
                                                    }
                                                    className="px-2 py-1"
                                                >
                                                    {approval.layer_status}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.action_by
                                                        ? (typeof approval.action_by === 'object'
                                                            ? `${approval.action_by.employee_id} - ${approval.action_by.employee_name}`
                                                            : approval.action_by)
                                                        : '—'}
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.action_date ? new Date(approval.action_date).toLocaleString('en-US', {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    }) : '—'}
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="text-muted small">
                                                    {approval.comments
                                                        ? (typeof approval.comments === 'object' && Object.keys(approval.comments).length === 0
                                                            ? '—'
                                                            : (typeof approval.comments === 'string' ? approval.comments : JSON.stringify(approval.comments)))
                                                        : '—'}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>
                </Card>
            )}
        </div>
    );
};

const EmployeeWorkingLocationTransferPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-working-location-transfer', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = searchParams.get('id');

    // State Management
    const [activeTab, setActiveTab] = useTabState('tab', 'my-requests');
    const [myRequests, setMyRequests] = useState([]);
    const [locationHistory, setLocationHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [selectedHistoryCompany, setSelectedHistoryCompany] = useState('');
    const [selectedHistoryLocation, setSelectedHistoryLocation] = useState('');

    const [singleRequest, setSingleRequest] = useState(null);
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'single'

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [modalError, setModalError] = useState({ show: false, message: '', errors: {} });
    const [deleteModalError, setDeleteModalError] = useState({ show: false, message: '' });
    const [showApprovalDetails, setShowApprovalDetails] = useState(false);

    // Dropdown Data
    const [locations, setLocations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);

    // Form States
    const [formData, setFormData] = useState({
        employee: '',
        current_location: '',
        transferred_location: '',
        transfer_date: '',
        reason: '',
        company: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const showModalError = useCallback((message, errors = {}) => {
        setModalError({ show: true, message, errors });
    }, []);

    const clearModalError = useCallback(() => {
        setModalError({ show: false, message: '', errors: {} });
    }, []);

    const showDeleteModalError = useCallback((message) => {
        setDeleteModalError({ show: true, message });
    }, []);

    const clearDeleteModalError = useCallback(() => {
        setDeleteModalError({ show: false, message: '' });
    }, []);

    // Toggle approval details
    const toggleApprovalDetails = () => {
        setShowApprovalDetails(!showApprovalDetails);
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            current_location: '',
            transferred_location: '',
            transfer_date: '',
            reason: '',
            company: ''
        });
        clearModalError();
    };

    // Status Badge Helper
    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary',
            'In Progress': 'info'
        };
        return statusMap[status] || 'secondary';
    };

    // Status options
    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'Pending', label: 'Pending' },
        { value: 'In Progress', label: 'In Progress' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' },
        { value: 'Cancelled', label: 'Cancelled' }
    ];

    // Year options
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 2; i <= currentYear + 1; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    const userId = authManager.getUserData();
    const userName = userId ? userId.username : '';

    // API Functions
    const fetchSingleRequest = useCallback(async (id) => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/${id}/fetch-a-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSingleRequest(data);
                setViewMode('single');
            } else {
                throw new Error('Failed to fetch request');
            }
        } catch (error) {
            console.error('Error fetching single request:', error);
            showAlert('Failed to load transfer request', 'danger');
            setSingleRequest(null);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchMyRequests = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/fetch-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                const requests = data.initiator_requests;
                // If it's an object (even empty {}), convert to empty array
                setMyRequests(Array.isArray(requests) ? requests : []);
            } else {
                throw new Error('Failed to fetch requests');
            }
        } catch (error) {
            console.error('Error fetching requests:', error);
            showAlert('Failed to load transfer requests', 'danger');
            setMyRequests([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLocationHistory = useCallback(async (company = '', location = '') => {
        try {
            let url = `${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/fetch-location-request/`;
            const params = new URLSearchParams();
            if (location) params.append('location_id', location);
            if (params.toString()) url += `?${params.toString()}`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocationHistory(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch location history');
            }
        } catch (error) {
            console.error('Error fetching location history:', error);
            showAlert('Failed to load location transfer history', 'danger');
            setLocationHistory([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchUtils = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/fetch-utils/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data.locations || []);
                setEmployees(data.employees || []);
                setCompanies(data.companies || []);
            }
        } catch (error) {
            console.error('Error fetching utils:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const handleBackToList = () => {
        router.push('/employees/employee-working-location-transfer');
        setViewMode('list');
        setSingleRequest(null);
    };

    // Initial Load
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);

            // Check if there's an ID in the URL
            if (requestId) {
                await Promise.all([
                    fetchSingleRequest(requestId),
                    fetchUtils()
                ]);
            } else {
                await Promise.all([
                    fetchMyRequests(),
                    fetchLocationHistory(),
                    fetchUtils()
                ]);
                setViewMode('list');
            }

            setLoading(false);
        };
        loadData();
    }, [requestId, fetchSingleRequest, fetchMyRequests, fetchLocationHistory, fetchUtils]);

    // Create Request
    const createTransferRequest = async () => {
        if (!formData.employee || !formData.current_location || !formData.transferred_location || !formData.transfer_date) {
            showModalError('Please fill in all required fields');
            return;
        }

        if (formData.current_location === formData.transferred_location) {
            showModalError('Current location and requested location cannot be the same');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ ...formData, initiated_by: userName }),
            });

            const data = await response.json();

            if (response.ok && data.id) {
                showAlert('Transfer request created successfully', 'success');
                await fetchMyRequests();
                await fetchLocationHistory();
                handleCloseModal();
            } else {
                // Handle validation errors
                if (data && typeof data === 'object' && !data.error) {
                    showModalError('Please fix the validation errors below', data);
                } else {
                    showModalError(data.error || 'Failed to create transfer request');
                }
            }
        } catch (error) {
            showModalError('An error occurred while creating the transfer request');
        } finally {
            setSubmitting(false);
        }
    };

    // Update Request
    const updateTransferRequest = async () => {
        if (!selectedRequest || !formData.transferred_location || !formData.transfer_date) {
            showModalError('Please fill in all required fields');
            return;
        }

        if (formData.current_location === formData.transferred_location) {
            showModalError('Current location and requested location cannot be the same');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/${selectedRequest.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    transferred_location: formData.transferred_location,
                    transfer_date: formData.transfer_date,
                    reason: formData.reason,
                    initiated_by: userName
                }),
            });

            const data = await response.json();

            if (response.ok && data.id) {
                showAlert('Transfer request updated successfully', 'success');
                await fetchMyRequests();
                await fetchLocationHistory();
                handleCloseModal();
            } else {
                // Handle validation errors
                if (data && typeof data === 'object' && !data.error) {
                    showModalError('Please fix the validation errors below', data);
                } else {
                    showModalError(data.error || 'Failed to update transfer request');
                }
            }
        } catch (error) {
            showModalError('An error occurred while updating the transfer request');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Request
    const deleteTransferRequest = async () => {
        if (!selectedRequest) return;

        setSubmitting(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-working-location-transfer-request-layer/${selectedRequest.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            const data = await response.json();

            if (response.ok && data.id) {
                showAlert('Transfer request deleted successfully', 'success');
                await fetchMyRequests();
                await fetchLocationHistory();
                handleCloseDeleteModal();
            } else {
                showDeleteModalError(data.error || 'Failed to delete transfer request');
            }
        } catch (error) {
            showDeleteModalError('An error occurred while deleting the transfer request');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleOpenCreateModal = () => {
        resetForm();
        setModalMode('create');
        setShowModal(true);
    };

    const handleOpenEditModal = (request) => {
        setSelectedRequest(request);
        setFormData({
            employee: request.employee_details?.employee_id || '',
            current_location: request.current_location || '',
            transferred_location: request.transferred_location || '',
            transfer_date: request.transfer_date || '',
            reason: request.reason || '',
            company: request.company || ''
        });
        setModalMode('edit');
        setShowModal(true);
    };

    const handleOpenDetailsModal = (request) => {
        setSelectedRequest(request);
        setShowDetailsModal(true);
    };

    const handleOpenDeleteModal = (request) => {
        setSelectedRequest(request);
        clearDeleteModalError();
        setShowDeleteModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedRequest(null);
        resetForm();
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setSelectedRequest(null);
        clearDeleteModalError();
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createTransferRequest();
        } else {
            updateTransferRequest();
        }
    };

    // Filtering Logic
    const getActiveRequests = useCallback(() => {
        return activeTab === 'my-requests' ? myRequests : locationHistory;
    }, [activeTab, myRequests, locationHistory]);

    const filteredRequests = useMemo(() => {
        const requests = getActiveRequests();

        return requests.filter(request => {
            const matchesStatus = selectedStatus === '' || request.status === selectedStatus;
            const matchesYear = selectedYear === '' || new Date(request.created_at).getFullYear().toString() === selectedYear;
            const matchesSearch = searchTerm === '' ||
                request.employee_details?.employee_full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                request.employee_details?.employee_id?.toString().includes(searchTerm) ||
                request.current_location_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                request.requested_location_name?.toLowerCase().includes(searchTerm.toLowerCase());

            return matchesStatus && matchesYear && matchesSearch;
        });
    }, [selectedStatus, selectedYear, searchTerm, getActiveRequests]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredRequests.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedStatus, selectedYear, searchTerm, activeTab]);

    useEffect(() => {
        if (formData.employee) {
            // Find the selected employee from the employees array
            const selectedEmployee = employees.find(emp => emp.employee_id === formData.employee);
            if (selectedEmployee) {
                setFormData(prev => ({
                    ...prev,
                    current_location: selectedEmployee.employee_working_location || '',
                    // Reset destination_location when employee changes
                    destination_location: ''
                }));
            }
        } else {
            // Reset current_location when no employee is selected
            setFormData(prev => ({
                ...prev,
                current_location: '',
                destination_location: ''
            }));
        }
    }, [formData.employee, employees]);

    return (
        <PageAccessGuard featureName="employee-working-location-transfer" requiredAction="view">
            <>
                <PageTitle
                    title="Employee Working Location Transfer"
                    subName="Employee"
                />

                {alert.show && (
                    <Alert variant={alert.type} onClose={() => setAlert({ show: false, message: '', type: '' })} dismissible>
                        {alert.message}
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <Row className="align-items-center">
                            <Col>
                                <CardTitle className="mb-0">
                                    {viewMode === 'single' && (
                                        <AppButton
                                            variant="link"
                                            size="sm"
                                            onClick={handleBackToList}
                                            className="p-0 me-3"
                                        >
                                            <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                                            Back to List
                                        </AppButton>
                                    )}
                                    <IconifyIcon icon="solar:map-point-wave-broken" className="me-2" />
                                    {viewMode === 'single' ? 'Transfer Request Details' : 'Location Transfer Requests'}
                                </CardTitle>
                            </Col>
                            <Col xs="auto">
                                {uiPermissions.canCreate && viewMode === 'list' && (
                                    <AppButton
                                        variant="primary"
                                        size="sm"
                                        onClick={handleOpenCreateModal}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        New Request
                                    </AppButton>
                                )}
                            </Col>
                        </Row>
                    </CardHeader>
                    <CardBody>
                        {viewMode === 'single' ? (
                            // Single Request View
                            loading ? (
                                <div className="text-center py-5">
                                    <Spinner animation="border" variant="primary" />
                                    <p className="mt-2 text-muted">Loading request details...</p>
                                </div>
                            ) : singleRequest ? (
                                <div>
                                    {/* Status Banner */}
                                    <Alert variant={getStatusBadge(singleRequest.status)} className="mb-4">
                                        <Row className="align-items-center">
                                            <Col>
                                                <h5 className="mb-0">
                                                    Request ID: #{singleRequest.id} &nbsp;
                                                    <Badge bg={getStatusBadge(singleRequest.status)} className="fs-6">
                                                        {singleRequest.status}
                                                    </Badge>
                                                </h5>
                                            </Col>
                                            <Col xs="auto">
                                                <div className="d-flex gap-2">
                                                    {uiPermissions.canUpdate && singleRequest.status === 'Pending' && (
                                                        <AppButton
                                                            variant="warning"
                                                            size="sm"
                                                            onClick={() => handleOpenEditModal(singleRequest)}
                                                        >
                                                            <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                                            Edit
                                                        </AppButton>
                                                    )}
                                                    {uiPermissions.canDelete && singleRequest.status === 'Pending' && (
                                                        <AppButton
                                                            variant="danger"
                                                            size="sm"
                                                            onClick={() => handleOpenDeleteModal(singleRequest)}
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                                            Delete
                                                        </AppButton>
                                                    )}
                                                </div>
                                            </Col>
                                        </Row>
                                    </Alert>

                                    {/* Employee Information */}
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3 fw-semibold">
                                                <IconifyIcon icon="solar:user-broken" className="me-2" />
                                                Employee Information
                                            </h6>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Employee Name</small>
                                                        <strong className="fs-6">{singleRequest.employee_details?.employee_full_name || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Employee ID</small>
                                                        <strong className="fs-6">{singleRequest.employee_details?.employee_id || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Company</small>
                                                        <strong className="fs-6">{singleRequest.employee_details?.company_name || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Department</small>
                                                        <strong className="fs-6">{singleRequest.employee_details?.department || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={12}>
                                                    <div className="mb-0">
                                                        <small className="text-muted d-block mb-1">Designation</small>
                                                        <strong className="fs-6">{singleRequest.employee_details?.designation || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>

                                    {/* Transfer Details */}
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3 fw-semibold">
                                                <IconifyIcon icon="solar:map-point-wave-broken" className="me-2" />
                                                Transfer Details
                                            </h6>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Current Location</small>
                                                        <strong className="fs-6">
                                                            {locations.find(loc => loc.id === singleRequest.current_location)?.name || 'N/A'}
                                                        </strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Requested Location</small>
                                                        <Badge bg="info" className="fs-6 px-3 py-2">
                                                            {locations.find(loc => loc.id === singleRequest.transferred_location)?.name || 'N/A'}
                                                        </Badge>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Transfer Date</small>
                                                        <strong className="fs-6">
                                                            {singleRequest.transfer_date
                                                                ? formatDate(singleRequest.transfer_date)
                                                                : 'N/A'}
                                                        </strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <small className="text-muted d-block mb-1">Initiated By</small>
                                                        <strong className="fs-6">{singleRequest.initiated_by || 'N/A'}</strong>
                                                    </div>
                                                </Col>
                                            </Row>
                                            {singleRequest.reason && (
                                                <div className="mt-2">
                                                    <small className="text-muted d-block mb-1">Reason for Transfer</small>
                                                    <p className="mb-0 border-start border-3 border-primary ps-3 py-2 bg-light">
                                                        {singleRequest.reason}
                                                    </p>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>

                                    {/* Approval Workflow Details */}
                                    {singleRequest.approvals && singleRequest.approvals.length > 0 && (
                                        <ApprovalDetailsSection
                                            approvals={singleRequest.approvals}
                                            showApprovalDetails={showApprovalDetails}
                                            toggleApprovalDetails={toggleApprovalDetails}
                                        />
                                    )}

                                    {/* Timeline */}
                                    <Card className="mb-3 border">
                                        <CardBody>
                                            <h6 className="mb-3 fw-semibold">
                                                <IconifyIcon icon="solar:history-broken" className="me-2" />
                                                Timeline
                                            </h6>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block mb-1">Created At</small>
                                                        <strong>{new Date(singleRequest.created_at).toLocaleString('en-US', {
                                                            year: 'numeric',
                                                            month: 'short',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}</strong>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-2">
                                                        <small className="text-muted d-block mb-1">Last Updated</small>
                                                        <strong>{new Date(singleRequest.updated_at).toLocaleString('en-US', {
                                                            year: 'numeric',
                                                            month: 'short',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}</strong>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </CardBody>
                                    </Card>

                                    {/* Status Alerts */}
                                    {singleRequest.status === 'Approved' && (
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Request Approved
                                            </h6>
                                            <hr />
                                            <p className="mb-0">
                                                The location transfer request has been approved!
                                                Transfer to <strong>{locations.find(loc => loc.id === singleRequest.transferred_location)?.name}</strong> on{' '}
                                                <strong>{formatDate(singleRequest.transfer_date)}</strong>.
                                            </p>
                                        </Alert>
                                    )}

                                    {singleRequest.status === 'Rejected' && (
                                        <Alert variant="danger">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                Request Rejected
                                            </h6>
                                            <p className="mb-0">
                                                This location transfer request has been rejected.
                                            </p>
                                            {singleRequest.rejection_reason && (
                                                <p className="mb-0 mt-2">
                                                    <strong>Reason:</strong> {singleRequest.rejection_reason}
                                                </p>
                                            )}
                                        </Alert>
                                    )}

                                    {singleRequest.status === 'Pending' && (
                                        <Alert variant="info">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            This request is pending approval.
                                        </Alert>
                                    )}

                                    {singleRequest.status === 'In Progress' && (
                                        <Alert variant="primary">
                                            <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                                            This request is currently in progress through the approval workflow.
                                        </Alert>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:folder-open-broken" className="fs-48 text-muted mb-3" />
                                    <p className="text-muted">Transfer request not found</p>
                                    <AppButton variant="primary" size="sm" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                                        Back to List
                                    </AppButton>
                                </div>
                            )
                        ) : (
                            // Original List View - keep all existing list view code here
                            <>
                                {/* Tabs */}
                                <Nav variant="tabs" className="mb-3">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'my-requests'}
                                            onClick={() => setActiveTab('my-requests')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:user-broken" className="me-1" />
                                            My Requests
                                            {myRequests.length > 0 && (
                                                <Badge bg="primary" className="ms-2">{myRequests.length}</Badge>
                                            )}
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'location-history'}
                                            onClick={() => setActiveTab('location-history')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:history-broken" className="me-1" />
                                            Location History
                                            {locationHistory.length > 0 && (
                                                <Badge bg="info" className="ms-2">{locationHistory.length}</Badge>
                                            )}
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>

                                {/* Filters */}
                                {activeTab === 'location-history' ? (
                                    <>
                                        <Row className="mb-3">
                                            <Col md={3}>
                                                <Form.Label>Search</Form.Label>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        placeholder="Search by employee, id..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label>Company</Form.Label>
                                                    <Form.Select
                                                        value={selectedHistoryCompany}
                                                        onChange={(e) => {
                                                            setSelectedHistoryCompany(e.target.value);
                                                            setSelectedHistoryLocation(''); // Reset location when company changes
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
                                            <Col md={3}>
                                                <Form.Group>
                                                    <Form.Label>Location</Form.Label>
                                                    <Form.Select
                                                        value={selectedHistoryLocation}
                                                        onChange={(e) => {
                                                            const newLocation = e.target.value;
                                                            setSelectedHistoryLocation(newLocation);
                                                            if (newLocation) {
                                                                fetchLocationHistory(selectedHistoryCompany, newLocation);
                                                            }
                                                        }}
                                                        disabled={!selectedHistoryCompany}
                                                    >
                                                        <option value="">Select Location</option>
                                                        {locations
                                                            .filter(loc => !selectedHistoryCompany || loc.company === parseInt(selectedHistoryCompany))
                                                            .map(location => (
                                                                <option key={location.id} value={location.id}>
                                                                    {location.name}
                                                                </option>
                                                            ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            {/* <Col md={4}>
                                        <AppButton
                                            variant="primary"
                                            onClick={() => fetchLocationHistory(selectedHistoryCompany, selectedHistoryLocation)}
                                            disabled={!selectedHistoryLocation}
                                            className='mt-3'
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Fetch Location History
                                        </AppButton>
                                    </Col> */}

                                            <Col md={2}>
                                                <Form.Label>Status</Form.Label>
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
                                            <Col md={1}>
                                                <Form.Label>Year</Form.Label>
                                                <Form.Select
                                                    value={selectedYear}
                                                    onChange={(e) => setSelectedYear(e.target.value)}
                                                >
                                                    <option value="">All Years</option>
                                                    {yearOptions.map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                        </Row>

                                    </>
                                ) : (
                                    <>
                                        <Row className="mb-3">
                                            <Col md={4}>
                                                <Form.Label>Search</Form.Label>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        placeholder="Search by employee, id..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Col>
                                            <Col md={4}>
                                                <Form.Label>Status</Form.Label>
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
                                            <Col md={4}>
                                                <Form.Label>Year</Form.Label>
                                                <Form.Select
                                                    value={selectedYear}
                                                    onChange={(e) => setSelectedYear(e.target.value)}
                                                >
                                                    <option value="">All Years</option>
                                                    {yearOptions.map(option => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                        </Row>
                                    </>
                                )}


                                {/* Table */}
                                {loading ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-2 text-muted">Loading transfer requests...</p>
                                    </div>
                                ) : currentItems.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:folder-open-broken" className="fs-48 text-muted mb-3" />
                                        <p className="text-muted">No transfer requests found</p>
                                        {uiPermissions.canCreate && activeTab === 'my-requests' && (
                                            <AppButton variant="primary" size="sm" onClick={handleOpenCreateModal}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create First Request
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Employee</th>
                                                    <th>Current Location</th>
                                                    <th>Requested Location</th>
                                                    <th>Transfer Date</th>
                                                    <th>Status</th>
                                                    <th>Created At</th>
                                                    <th className="text-end">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentItems.map((request) => (
                                                    <tr key={request.id}>
                                                        <td>
                                                            <div>
                                                                <strong>{request.employee_details?.employee_full_name}</strong>
                                                                <br />
                                                                <small className="text-muted">ID: {request.employee_details?.employee_id}</small>
                                                            </div>
                                                        </td>
                                                        <td>{locations.find(loc => loc.id === request.current_location)?.name || 'N/A'}</td>
                                                        <td>
                                                            <Badge bg="info">{locations.find(loc => loc.id === request.transferred_location)?.name || 'N/A'}</Badge>
                                                        </td>
                                                        <td>
                                                            <small>
                                                                {request.transfer_date
                                                                    ? formatDate(request.transfer_date)
                                                                    : 'N/A'}
                                                            </small>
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
                                                            <div className="d-flex gap-1 justify-content-end">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    onClick={() => handleOpenDetailsModal(request)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && activeTab === 'my-requests' && request.status === 'Pending' && (
                                                                    <AppButton
                                                                        variant="soft-warning"
                                                                        onClick={() => handleOpenEditModal(request)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && activeTab === 'my-requests' && request.status === 'Pending' && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        onClick={() => handleOpenDeleteModal(request)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                    </AppButton>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <CardFooter>
                                                <Row className="align-items-center">
                                                    <Col>
                                                        <small className="text-muted">
                                                            Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredRequests.length)} of {filteredRequests.length} entries
                                                        </small>
                                                    </Col>
                                                    <Col xs="auto">
                                                        <div className="d-flex gap-1">
                                                            <AppButton
                                                                variant="outline-secondary"
                                                                size="sm"
                                                                onClick={() => paginate(currentPage - 1)}
                                                                disabled={currentPage === 1}
                                                            >
                                                                <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                                            </AppButton>
                                                            {[...Array(totalPages)].map((_, idx) => (
                                                                <AppButton
                                                                    key={idx}
                                                                    variant={currentPage === idx + 1 ? "primary" : "outline-secondary"}
                                                                    size="sm"
                                                                    onClick={() => paginate(idx + 1)}
                                                                >
                                                                    {idx + 1}
                                                                </AppButton>
                                                            ))}
                                                            <AppButton
                                                                variant="outline-secondary"
                                                                size="sm"
                                                                onClick={() => paginate(currentPage + 1)}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                                            </AppButton>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </CardFooter>
                                        )}
                                    </>
                                )}

                            </>
                        )}
                    </CardBody>
                </Card>

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-broken'} className="me-2" />
                            {modalMode === 'create' ? 'Create Transfer Request' : 'Edit Transfer Request'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError.show && (
                            <Alert variant="danger" dismissible onClose={clearModalError} className="mb-3">
                                {modalError.message}
                                {Object.keys(modalError.errors).length > 0 && (
                                    <ul className="mb-0 mt-2">
                                        {Object.entries(modalError.errors).map(([field, messages]) => (
                                            <li key={field}>
                                                <strong>{field.replace(/_/g, ' ')}:</strong> {Array.isArray(messages) ? messages.join(', ') : messages}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </Alert>
                        )}
                        <Form>
                            {modalMode === 'create' && (
                                <>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.company}
                                            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                            required
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                            placeholder="Select Employee"
                                            name="employee"
                                            disabled={!formData.company}
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Current Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.current_location}
                                            onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                                            required
                                            disabled={true}
                                        >
                                            <option value="">Select Current Location</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </>
                            )}

                            {modalMode === 'edit' && (
                                <>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={selectedRequest?.employee_details?.company_name || ''}
                                            disabled
                                            readOnly
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={selectedRequest?.employee_details?.employee_full_name
                                                ? `${selectedRequest.employee_details.employee_full_name} (ID: ${selectedRequest.employee_details.employee_id})`
                                                : ''}
                                            disabled
                                            readOnly
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Current Location</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={locations.find(loc => loc.id === formData.current_location)?.name || ''}
                                            disabled
                                            readOnly
                                        />
                                    </Form.Group>
                                </>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Requested Location <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.transferred_location}
                                    onChange={(e) => setFormData({ ...formData, transferred_location: e.target.value })}
                                    required
                                >
                                    <option value="">Select Requested Location</option>
                                    {locations
                                        .filter(loc => loc.id.toString() !== formData.current_location.toString())
                                        .map(location => (
                                            <option
                                                key={location.id}
                                                value={location.id}
                                            >
                                                {location.name}
                                            </option>
                                        ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Select the location you want to transfer to
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Transfer Date <span className="text-danger">*</span></Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={formData.transfer_date}
                                    onChange={(e) => setFormData({ ...formData, transfer_date: e.target.value })}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Expected date of transfer
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Reason for Transfer</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={4}
                                    placeholder="Enter reason for location transfer..."
                                    value={formData.reason}
                                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                    maxLength={500}
                                />
                                <Form.Text className="text-muted">
                                    {formData.reason.length}/500 characters
                                </Form.Text>
                            </Form.Group>

                            {modalMode === 'create' && (
                                <Alert variant="info">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Your request will be sent to the approval workflow after creation.
                                    </small>
                                </Alert>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={submitting}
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
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Transfer Request Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRequest && (
                            <div>
                                {/* Status Banner */}
                                <Alert variant={getStatusBadge(selectedRequest.status)} className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h5 className="mb-0">Status: &nbsp;
                                            <Badge bg={getStatusBadge(selectedRequest.status)}>
                                                {selectedRequest.status}
                                            </Badge>
                                        </h5>
                                    </div>
                                </Alert>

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
                                                    <small className="text-muted d-block">Employee Name</small>
                                                    <strong>{selectedRequest.employee_details?.employee_full_name || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>{selectedRequest.employee_details?.employee_id || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Company</small>
                                                    <strong>{selectedRequest.employee_details?.company_name || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Department & Designation</small>
                                                    <strong>{selectedRequest.employee_details?.department || 'N/A'}</strong>
                                                    <small className="text-muted d-block">{selectedRequest.employee_details?.designation || 'N/A'}</small>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Transfer Details */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:map-point-wave-broken" className="me-2" />
                                            Transfer Details
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Current Location</small>
                                                    <strong>{locations.find(loc => loc.id === selectedRequest.current_location)?.name || 'N/A'}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Requested Location</small>
                                                    <Badge bg="info" className="fs-6">
                                                        {locations.find(loc => loc.id === selectedRequest.transferred_location)?.name || 'N/A'}
                                                    </Badge>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Transfer Date</small>
                                                    <strong>
                                                        {selectedRequest.transfer_date
                                                            ? formatDate(selectedRequest.transfer_date)
                                                            : 'N/A'}
                                                    </strong>
                                                </div>
                                            </Col>
                                        </Row>
                                        {selectedRequest.reason && (
                                            <div className="mt-3">
                                                <small className="text-muted d-block">Reason for Transfer</small>
                                                <p className="mb-0">{selectedRequest.reason}</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>

                                {/* Approval Workflow Details */}
                                {selectedRequest.approvals && selectedRequest.approvals.length > 0 && (
                                    <ApprovalDetailsSection
                                        approvals={selectedRequest.approvals}
                                        showApprovalDetails={showApprovalDetails}
                                        toggleApprovalDetails={toggleApprovalDetails}
                                    />
                                )}

                                {/* Timeline */}
                                <Card className="mb-3">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:history-broken" className="me-2" />
                                            Timeline
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Created At</small>
                                                    <strong>{new Date(selectedRequest.created_at).toLocaleString('en-US', {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}</strong>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="mb-2">
                                                    <small className="text-muted d-block">Last Updated</small>
                                                    <strong>{new Date(selectedRequest.updated_at).toLocaleString('en-US', {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}</strong>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Status Alerts */}
                                {selectedRequest.status === 'Approved' && (
                                    <Alert variant="success">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            Request Approved
                                        </h6>
                                        <hr />
                                        <p className="mb-0">
                                            Your location transfer request has been approved!
                                            You will be transferred to <strong>{selectedRequest.requested_location_name}</strong> on{' '}
                                            <strong>{formatDate(selectedRequest.transfer_date)}</strong>.
                                        </p>
                                    </Alert>
                                )}

                                {selectedRequest.status === 'Rejected' && (
                                    <Alert variant="danger">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                            Request Rejected
                                        </h6>
                                        <p className="mb-0">
                                            Unfortunately, your location transfer request has been rejected.
                                        </p>
                                        {selectedRequest.rejection_reason && (
                                            <p className="mb-0 mt-2">
                                                <strong>Reason:</strong> {selectedRequest.rejection_reason}
                                            </p>
                                        )}
                                    </Alert>
                                )}

                                {selectedRequest.status === 'Pending' && (
                                    <Alert variant="info">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        Your request is pending approval.
                                    </Alert>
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

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Transfer Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {deleteModalError.show && (
                            <Alert variant="danger" dismissible onClose={clearDeleteModalError} className="mb-3">
                                {deleteModalError.message}
                            </Alert>
                        )}
                        {selectedRequest && (
                            <div>
                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This action cannot be undone.
                                    </div>
                                </Alert>

                                <h6>Request Details:</h6>
                                <div className="bg-light p-3 rounded mb-3">
                                    <div><strong>Employee:</strong> {selectedRequest.employee_details?.employee_full_name || 'N/A'} (ID: {selectedRequest.employee_details?.employee_id || 'N/A'})</div>
                                    <div><strong>From:</strong> {locations.find(loc => loc.id === selectedRequest.current_location)?.name || 'N/A'}</div>
                                    <div><strong>To:</strong> {locations.find(loc => loc.id === selectedRequest.transferred_location)?.name || 'N/A'}</div>
                                    <div><strong>Transfer Date:</strong> {new Date(selectedRequest.transfer_date).toLocaleDateString()}</div>
                                    <div>
                                        <strong>Status:</strong>{' '}
                                        <Badge bg={getStatusBadge(selectedRequest.status)}>
                                            {selectedRequest.status}
                                        </Badge>
                                    </div>
                                </div>

                                <p className="mb-0">
                                    Are you sure you want to delete this transfer request?
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseDeleteModal} disabled={submitting}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={deleteTransferRequest}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete Request
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-24 {
                        font-size: 1.5rem;
                    }
                    .fs-48 {
                        font-size: 3rem;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .cursor-pointer {
                        cursor: pointer;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeWorkingLocationTransferPage;