'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Tab, Tabs, Dropdown, ProgressBar,
    Table, Spinner, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';

const AttendanceRecordPage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // State Management
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [syncLoading, setSyncLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Filter States
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // View States
    const [currentView, setCurrentView] = useState('daily'); // daily, weekly, monthly
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(15);

    // Modal States
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false);

    // Form States
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [statusFormData, setStatusFormData] = useState({
        status: '',
        notes: ''
    });
    const [reportData, setReportData] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Summary States
    const [summaryData, setSummaryData] = useState({
        total_records: 0,
        status_breakdown: {},
        department_breakdown: {},
        is_holiday: false,
        holiday_info: null
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedCompany && selectedDate) {
            fetchAttendanceRecords();
        }
    }, [selectedDate, selectedCompany, selectedDepartment, selectedEmployee, selectedStatus]);

    // API Functions
    const fetchInitialData = async () => {
        try {
            await Promise.all([
                fetchCompanies(),
                fetchDepartments(),
                fetchEmployees()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        }
    };

    const fetchCompanies = async () => {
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
            console.error('Error fetching companies:', error);
        }
    };

    const fetchDepartments = async () => {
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
    };

    const fetchEmployees = async () => {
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
            console.error('Error fetching employees:', error);
        }
    };

    const fetchAttendanceRecords = async () => {
        if (!selectedCompany || !selectedDate) return;

        try {
            setLoading(true);
            const params = new URLSearchParams({
                date: selectedDate,
                company_id: selectedCompany,
            });

            if (selectedEmployee) params.append('employee_id', selectedEmployee);
            if (selectedDepartment) params.append('department_id', selectedDepartment);
            if (selectedStatus) params.append('status', selectedStatus);

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-by-date/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setAttendanceRecords(data.attendance_records || []);
                setSummaryData({
                    total_records: data.summary?.total_records || 0,
                    status_breakdown: data.summary?.status_breakdown || {},
                    department_breakdown: data.summary?.department_breakdown || {},
                    is_holiday: data.is_holiday || false,
                    holiday_info: data.holiday_info || null,
                    weekday: data.weekday || '',
                    company: data.company || null
                });
            } else {
                throw new Error('Failed to fetch attendance records');
            }
        } catch (error) {
            console.error('Error fetching attendance records:', error);
            showAlert('Failed to fetch attendance records', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const syncFromBiotime = async () => {
        if (!selectedCompany || !selectedDate) {
            showAlert('Please select company and date', 'warning');
            return;
        }

        try {
            setSyncLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/sync-biotime/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        date: selectedDate,
                        company_id: selectedCompany
                    })
                }
            );

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    showAlert(
                        `Sync completed! Processed: ${data.processed_count}, Errors: ${data.error_count}`,
                        'success'
                    );
                    await fetchAttendanceRecords(); // Refresh the data
                } else {
                    showAlert(`Sync failed: ${data.error}`, 'danger');
                }
            } else {
                throw new Error('Sync request failed');
            }
        } catch (error) {
            console.error('Error syncing from biotime:', error);
            showAlert('Failed to sync from biotime', 'danger');
        } finally {
            setSyncLoading(false);
            setShowSyncModal(false);
        }
    };

    const updateAttendanceStatus = async () => {
        if (!selectedRecord || !statusFormData.status) {
            showAlert('Please select status', 'warning');
            return;
        }

        try {
            setActionLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/${selectedRecord.id}/update-status/`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(statusFormData)
                }
            );

            if (response.ok) {
                showAlert('Status updated successfully', 'success');
                await fetchAttendanceRecords(); // Refresh the data
                setShowStatusModal(false);
                resetStatusForm();
            } else if (response.status === 423) {
                showAlert('Cannot update status. Attendance record is locked.', 'warning');
            } else {
                throw new Error('Failed to update status');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            showAlert('Failed to update status', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const fetchEmployeeMonthlyReport = async (employeeId, month) => {
        try {
            setReportLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-report/?employee_id=${employeeId}&month=${month}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setReportData(data);
            } else {
                throw new Error('Failed to fetch report');
            }
        } catch (error) {
            console.error('Error fetching monthly report:', error);
            showAlert('Failed to fetch monthly report', 'danger');
        } finally {
            setReportLoading(false);
        }
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetStatusForm = () => {
        setStatusFormData({ status: '', notes: '' });
        setSelectedRecord(null);
    };

    const formatTime = (datetimeString) => {
        if (!datetimeString || datetimeString === '--:--:--') return '--:--';
        try {
            const date = new Date(datetimeString);
            return date.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch {
            return datetimeString;
        }
    };

    const formatTimeOnly = (datetimeString) => {
        if (!datetimeString || datetimeString === '--:--:--') return '--:--';
        try {
            const date = new Date(datetimeString);
            return date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch {
            return datetimeString;
        }
    };


    const getStatusColor = (status) => {
        const colors = {
            'present': 'success',
            'absent': 'danger',
            'late': 'warning',
            'half day': 'info',
            'on leave': 'secondary'
        };
        return colors[status] || 'light';
    };

    const calculateAttendancePercentage = () => {
        const totalRecords = attendanceRecords.length;
        if (totalRecords === 0) return 0;

        const presentCount = attendanceRecords.filter(
            record => record.status === 'present' || record.status === 'late'
        ).length;

        return ((presentCount / totalRecords) * 100).toFixed(1);
    };

    // Filter and Pagination Logic
    const filteredRecords = useMemo(() => {
        return attendanceRecords.filter(record => {
            const matchesSearch = searchTerm === '' ||
                record.employee_name.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [attendanceRecords, searchTerm]);

    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentRecords = filteredRecords.slice(startIndex, endIndex);

    // Modal Handlers
    const handleStatusUpdate = (record) => {
        setSelectedRecord(record);
        setStatusFormData({
            status: record.status,
            notes: ''
        });
        setShowStatusModal(true);
    };

    const handleEmployeeReport = (employeeId) => {
        const currentMonth = selectedDate.slice(0, 7); // YYYY-MM format
        fetchEmployeeMonthlyReport(employeeId, currentMonth);
        setShowEmployeeReportModal(true);
    };

    // Status choices for the dropdown
    const statusChoices = [
        { value: 'present', label: 'Present' },
        { value: 'absent', label: 'Absent' },
        { value: 'late', label: 'Late' },
        { value: 'half day', label: 'Half Day' },
        { value: 'on leave', label: 'On Leave' }
    ];

    if (loading && !selectedCompany) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Attendance Records" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading attendance records...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Attendance Management" title="Attendance Records" />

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
            <Row className="mb-4">
                <Col xl={3} md={6}>
                    <Card className="bg-primary bg-opacity-10 border-primary">
                        <CardBody>
                            <div className="d-flex align-items-center">
                                <div className="avatar-sm bg-primary rounded-circle d-flex align-items-center justify-content-center me-3">
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                                </div>
                                <div>
                                    <h4 className="mb-0">{summaryData.total_records}</h4>
                                    <p className="text-muted mb-0">Total Records</p>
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
                                    <h4 className="mb-0">{summaryData.status_breakdown?.present?.count || 0}</h4>
                                    <p className="text-muted mb-0">Present</p>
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
                                    <h4 className="mb-0">{summaryData.status_breakdown?.absent?.count || 0}</h4>
                                    <p className="text-muted mb-0">Absent</p>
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
                                    <IconifyIcon icon="solar:chart-2-broken" className="text-white fs-18" />
                                </div>
                                <div>
                                    <h4 className="mb-0">{calculateAttendancePercentage()}%</h4>
                                    <p className="text-muted mb-0">Attendance Rate</p>
                                </div>
                            </div>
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
                                    Attendance Records
                                    {summaryData.is_holiday && (
                                        <Badge bg="warning" className="ms-2">
                                            {summaryData.holiday_info?.name || 'Holiday'}
                                        </Badge>
                                    )}
                                    {summaryData.weekday && (
                                        <Badge bg="secondary" className="ms-2">
                                            {summaryData.weekday}
                                        </Badge>
                                    )}
                                </CardTitle>
                                <div className="d-flex gap-2">
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        onClick={() => setShowSyncModal(true)}
                                        disabled={!selectedCompany || !selectedDate}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Sync BioTime
                                    </Button>
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => window.print()}
                                    >
                                        <IconifyIcon icon="solar:printer-broken" className="me-1" />
                                        Print
                                    </Button>
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                    </Form.Group>
                                </Col>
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
                                        <Form.Label className="small">Department</Form.Label>
                                        <Form.Select
                                            value={selectedDepartment}
                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                        >
                                            <option value="">All Departments</option>
                                            {departments.map(dept => (
                                                <option key={dept.id} value={dept.id}>
                                                    {dept.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Employee</Form.Label>
                                        <Form.Select
                                            value={selectedEmployee}
                                            onChange={(e) => setSelectedEmployee(e.target.value)}
                                        >
                                            <option value="">All Employees</option>
                                            {employees.map(emp => (
                                                <option key={emp.employee_id} value={emp.employee_id}>
                                                    {emp.employee_first_name} {emp.employee_last_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label className="small">Status</Form.Label>
                                        <Form.Select
                                            value={selectedStatus}
                                            onChange={(e) => setSelectedStatus(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            {statusChoices.map(status => (
                                                <option key={status.value} value={status.value}>
                                                    {status.label}
                                                </option>
                                            ))}
                                        </Form.Select>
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
                                                placeholder="Search employee..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </CardHeader>

                        <CardBody className="p-0">
                            {loading ? (
                                <div className="text-center py-5">
                                    <Spinner animation="border" variant="primary" />
                                    <p className="mt-2">Loading attendance records...</p>
                                </div>
                            ) : currentRecords.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Attendance Records Found</h5>
                                    <p className="text-muted mb-3">
                                        {filteredRecords.length === 0 && attendanceRecords.length > 0
                                            ? "Try adjusting your search criteria"
                                            : "No records found for the selected date and filters"
                                        }
                                    </p>
                                    {selectedCompany && selectedDate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => setShowSyncModal(true)}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Sync from BioTime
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
                                                <th>Check In</th>
                                                <th>Check Out</th>
                                                <th>Work Hours</th>
                                                <th>Overtime</th>
                                                <th>Status</th>
                                                <th>Location</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentRecords.map((record, idx) => (
                                                <tr key={record.id}>
                                                    <td>{startIndex + idx + 1}</td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                            </div>
                                                            <div>
                                                                <span className="fw-medium">{record.employee_name}</span>
                                                                <br />
                                                                <small className="text-muted">ID: {record.employee}</small>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:login-2-broken" className="text-success me-1" />
                                                            <div>
                                                                <div className="fw-medium">{formatTime(record.check_in_time)}</div>
                                                                {record.check_in_time && (
                                                                    <small className="text-muted">
                                                                        {new Date(record.check_in_time).toLocaleDateString('en-US')}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:logout-2-broken" className="text-danger me-1" />
                                                            <div>
                                                                <div className="fw-medium">{formatTime(record.check_out_time)}</div>
                                                                {record.check_out_time && (
                                                                    <small className="text-muted">
                                                                        {new Date(record.check_out_time).toLocaleDateString('en-US')}
                                                                    </small>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg="info" className="fs-12">
                                                            {record.workhours ? `${parseFloat(record.workhours).toFixed(1)}h` : '--'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg="warning" className="fs-12">
                                                            {record.overtime_hours ? `${parseFloat(record.overtime_hours).toFixed(1)}h` : '--'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusColor(record.status)} className="fs-12">
                                                            {record.status}
                                                        </Badge>
                                                        {record.is_locked && (
                                                            <IconifyIcon
                                                                icon="solar:lock-broken"
                                                                className="text-warning ms-1"
                                                                title="Record is locked"
                                                            />
                                                        )}
                                                    </td>
                                                    <td>
                                                        <small className="text-muted">
                                                            In: {record.check_in_location}<br />
                                                            Out: {record.check_out_location}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <OverlayTrigger
                                                                placement="top"
                                                                overlay={<Tooltip>Update Status</Tooltip>}
                                                            >
                                                                <Button
                                                                    variant="soft-primary"
                                                                    size="sm"
                                                                    onClick={() => handleStatusUpdate(record)}
                                                                    disabled={record.is_locked}
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                </Button>
                                                            </OverlayTrigger>
                                                            <OverlayTrigger
                                                                placement="top"
                                                                overlay={<Tooltip>Employee Report</Tooltip>}
                                                            >
                                                                <Button
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleEmployeeReport(record.employee)}
                                                                >
                                                                    <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                                                </Button>
                                                            </OverlayTrigger>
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, filteredRecords.length)} of {filteredRecords.length} records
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

            {/* Sync BioTime Modal */}
            <Modal show={showSyncModal} onHide={() => setShowSyncModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                        Sync from BioTime
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="text-center">
                        <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-3" />
                        <h5>Sync Attendance Data</h5>
                        <p className="text-muted mb-3">
                            This will fetch and process attendance data from BioTime for:
                        </p>
                        <div className="bg-light rounded p-3 mb-3">
                            <div className="row text-start">
                                <div className="col-6">
                                    <strong>Date:</strong>
                                </div>
                                <div className="col-6">
                                    {new Date(selectedDate).toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </div>
                                <div className="col-6">
                                    <strong>Company:</strong>
                                </div>
                                <div className="col-6">
                                    {companies.find(c => c.id.toString() === selectedCompany)?.name || 'Unknown'}
                                </div>
                            </div>
                        </div>
                        <Alert variant="info" className="text-start">
                            <small>
                                <strong>Note:</strong> This process may take a few moments depending on the amount of data.
                                Existing records will be updated with new information from BioTime.
                            </small>
                        </Alert>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowSyncModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={syncFromBiotime}
                        disabled={syncLoading}
                    >
                        {syncLoading ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Syncing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:download-broken" className="me-1" />
                                Start Sync
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Update Status Modal */}
            <Modal show={showStatusModal} onHide={() => setShowStatusModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Update Attendance Status
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRecord && (
                        <div>
                            <div className="mb-3">
                                <h6>Employee Information</h6>
                                <div className="bg-light rounded p-3">
                                    <div className="row">
                                        <div className="col-6">
                                            <strong>Name:</strong>
                                        </div>
                                        <div className="col-6">
                                            {selectedRecord.employee_name}
                                        </div>
                                        <div className="col-6">
                                            <strong>Employee ID:</strong>
                                        </div>
                                        <div className="col-6">
                                            {selectedRecord.employee}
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
                                            <Badge bg={getStatusColor(selectedRecord.status)}>
                                                {selectedRecord.status}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>New Status</Form.Label>
                                    <Form.Select
                                        value={statusFormData.status}
                                        onChange={(e) => setStatusFormData(prev => ({
                                            ...prev,
                                            status: e.target.value
                                        }))}
                                    >
                                        <option value="">Select Status</option>
                                        {statusChoices.map(status => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Notes (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        placeholder="Add notes for this status update..."
                                        value={statusFormData.notes}
                                        onChange={(e) => setStatusFormData(prev => ({
                                            ...prev,
                                            notes: e.target.value
                                        }))}
                                    />
                                </Form.Group>
                            </Form>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => {
                        setShowStatusModal(false);
                        resetStatusForm();
                    }}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={updateAttendanceStatus}
                        disabled={actionLoading || !statusFormData.status}
                    >
                        {actionLoading ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Updating...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                Update Status
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Employee Report Modal */}
            <Modal show={showEmployeeReportModal} onHide={() => setShowEmployeeReportModal(false)} size="xl" centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                        Employee Monthly Report
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                    {reportLoading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-2">Loading report...</p>
                        </div>
                    ) : reportData ? (
                        <div>
                            {/* Employee Info */}
                            <div className="mb-4">
                                <div className="row">
                                    <div className="col-md-6">
                                        <h5>{reportData.employee_info.full_name}</h5>
                                        <p className="text-muted mb-1">ID: {reportData.employee_info.employee_id}</p>
                                        <p className="text-muted mb-1">Department: {reportData.employee_info.department}</p>
                                        <p className="text-muted">Company: {reportData.employee_info.company}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="bg-light rounded p-3">
                                            <h6>Report Period</h6>
                                            <p className="mb-1">Month: {reportData.report_period.month}</p>
                                            <p className="mb-1">Working Days: {reportData.report_period.working_days}</p>
                                            <p className="mb-0">Attendance: {reportData.summary.attendance_percentage}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Summary Stats */}
                            <div className="row mb-4">
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                                        <h4 className="text-success mb-1">{reportData.summary.present_days}</h4>
                                        <small className="text-muted">Present Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                                        <h4 className="text-danger mb-1">{reportData.summary.absent_days}</h4>
                                        <small className="text-muted">Absent Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                                        <h4 className="text-warning mb-1">{reportData.summary.late_days}</h4>
                                        <small className="text-muted">Late Days</small>
                                    </div>
                                </div>
                                <div className="col-md-3">
                                    <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                                        <h4 className="text-info mb-1">{reportData.time_summary.total_worked_hours}h</h4>
                                        <small className="text-muted">Total Hours</small>
                                    </div>
                                </div>
                            </div>

                            {/* Detailed Records Table */}
                            <div className="table-responsive">
                                <Table size="sm" striped>
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Day</th>
                                            <th>Check In</th>
                                            <th>Check Out</th>
                                            <th>Hours</th>
                                            <th>Status</th>
                                            <th>Notes</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportData.detailed_attendance.map((record, idx) => (
                                            <tr key={idx} className={record.is_non_working_day ? 'table-secondary' : ''}>
                                                <td>{record.date}</td>
                                                <td>{record.weekday}</td>
                                                <td>{record.clock_in}</td>
                                                <td>{record.clock_out}</td>
                                                <td>{record.total_worked_hours}h</td>
                                                <td>
                                                    <Badge bg={getStatusColor(record.status)} className="fs-11">
                                                        {record.status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <small className="text-muted">
                                                        {record.notes.length > 30
                                                            ? `${record.notes.substring(0, 30)}...`
                                                            : record.notes
                                                        }
                                                    </small>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-5">
                            <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">No Report Data</h5>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => {
                        setShowEmployeeReportModal(false);
                        setReportData(null);
                    }}>
                        Close
                    </Button>
                    {reportData && (
                        <Button variant="primary" onClick={() => window.print()}>
                            <IconifyIcon icon="solar:printer-broken" className="me-1" />
                            Print Report
                        </Button>
                    )}
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default AttendanceRecordPage;