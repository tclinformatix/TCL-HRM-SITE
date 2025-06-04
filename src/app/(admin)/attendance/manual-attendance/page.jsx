'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { useState, useEffect } from 'react';

const ManualAttendancePage = () => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // State Management
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form States
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');

    // Attendance Data
    const [attendanceData, setAttendanceData] = useState([]);
    const [selectAll, setSelectAll] = useState(false);

    // Modal States
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Bulk Action State
    const [bulkAction, setBulkAction] = useState({
        status: 'present',
        check_in_time: '09:00:00',
        check_out_time: '17:00:00',
        notes: ''
    });

    // Edit Form State
    const [editForm, setEditForm] = useState({
        status: 'present',
        check_in_time: '',
        check_out_time: '',
        notes: '',
        check_in_location: 'Manual Entry',
        check_out_location: 'Manual Entry'
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedCompany) {
            fetchLocationsByCompany(selectedCompany);
            fetchDepartmentsByCompany(selectedCompany);
            setSelectedLocation('');
            setSelectedDepartment('');
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (selectedCompany && selectedLocation) {
            fetchEmployees();
        }
    }, [selectedCompany, selectedLocation, selectedDepartment]);

    // API Functions
    const fetchInitialData = async () => {
        try {
            await fetchCompanies();
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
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
                if (data.length > 0) {
                    setSelectedCompany(data[0].id.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchDepartmentsByCompany = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                const companyDepartments = data.filter(dept => dept && dept.company && dept.company.toString() === companyId);
                setDepartments(companyDepartments);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            setDepartments([]);
        }
    };

    const fetchLocationsByCompany = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                const companyLocations = data.filter(location => location && location.company && location.company.toString() === companyId);
                setLocations(companyLocations);
                if (companyLocations.length > 0) {
                    setSelectedLocation(companyLocations[0].id.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching locations:', error);
            setLocations([]);
        }
    };

    const fetchEmployees = async () => {
        if (!selectedCompany || !selectedLocation) return;

        try {
            setEmployeesLoading(true);
            const params = new URLSearchParams({
                company_id: selectedCompany,
                location_id: selectedLocation,
            });

            if (selectedDepartment) {
                params.append('department_id', selectedDepartment);
            }

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/list-employees/?${params}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setEmployees(data.employees || []);

                // Initialize attendance data for all employees
                const initialAttendanceData = (data.employees || []).map(employee => ({
                    employee_id: employee.employee_id,
                    employee_name: employee.full_name,
                    department: employee.department.name,
                    designation: employee.designation.title,
                    selected: false,
                    status: 'present',
                    check_in_time: '09:00:00',
                    check_out_time: '17:00:00',
                    notes: '',
                    check_in_location: 'Manual Entry',
                    check_out_location: 'Manual Entry'
                }));

                setAttendanceData(initialAttendanceData);
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to fetch employees', 'danger');
        } finally {
            setEmployeesLoading(false);
        }
    };

    const createManualAttendance = async () => {
        if (!selectedCompany || !selectedLocation || !selectedDate) {
            showAlert('Please select company, location, and date', 'warning');
            return;
        }

        const selectedEmployees = attendanceData.filter(emp => emp.selected);
        if (selectedEmployees.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            const requestData = {
                date: selectedDate,
                company_id: selectedCompany,
                location_id: selectedLocation,
                department_id: selectedDepartment || null,
                employees: selectedEmployees.map(emp => ({
                    employee_id: emp.employee_id,
                    status: emp.status,
                    check_in_time: emp.check_in_time,
                    check_out_time: emp.check_out_time,
                    notes: emp.notes,
                    check_in_location: emp.check_in_location,
                    check_out_location: emp.check_out_location
                }))
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_attendance/attendance-records/create-manual-attendance/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestData)
                }
            );

            if (response.ok) {
                const result = await response.json();
                if (result.summary.successful_creations > 0) {
                    showAlert(
                        `Successfully created ${result.summary.successful_creations} attendance records`,
                        'success'
                    );

                    // Reset selections
                    setAttendanceData(prev => prev.map(emp => ({ ...emp, selected: false })));
                    setSelectAll(false);

                    if (result.errors && result.errors.length > 0) {
                        console.warn('Some records had errors:', result.errors);
                        showAlert(
                            `Created ${result.summary.successful_creations} records, ${result.errors.length} errors occurred`,
                            'warning'
                        );
                    }
                } else {
                    showAlert('No records were created. Check for errors.', 'danger');
                }
            } else {
                const error = await response.json();
                throw new Error(error.detail || 'Failed to create attendance records');
            }
        } catch (error) {
            console.error('Error creating attendance:', error);
            showAlert(`Failed to create attendance records: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Helper Functions
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const handleSelectAll = (checked) => {
        setSelectAll(checked);
        setAttendanceData(prev => prev.map(emp => ({ ...emp, selected: checked })));
    };

    const handleEmployeeSelect = (employeeId, checked) => {
        setAttendanceData(prev =>
            prev.map(emp =>
                emp.employee_id === employeeId ? { ...emp, selected: checked } : emp
            )
        );

        // Update select all state
        const updatedData = attendanceData.map(emp =>
            emp.employee_id === employeeId ? { ...emp, selected: checked } : emp
        );
        setSelectAll(updatedData.every(emp => emp.selected));
    };

    const handleBulkApply = () => {
        setAttendanceData(prev =>
            prev.map(emp =>
                emp.selected ? {
                    ...emp,
                    status: bulkAction.status,
                    check_in_time: bulkAction.check_in_time,
                    check_out_time: bulkAction.check_out_time,
                    notes: bulkAction.notes
                } : emp
            )
        );
        setShowBulkModal(false);
        showAlert('Bulk changes applied successfully', 'success');
    };

    const handleEditEmployee = (employee) => {
        setEditingEmployee(employee);
        setEditForm({
            status: employee.status,
            check_in_time: employee.check_in_time,
            check_out_time: employee.check_out_time,
            notes: employee.notes,
            check_in_location: employee.check_in_location,
            check_out_location: employee.check_out_location
        });
        setShowEditModal(true);
    };

    const handleSaveEdit = () => {
        setAttendanceData(prev =>
            prev.map(emp =>
                emp.employee_id === editingEmployee.employee_id ? {
                    ...emp,
                    ...editForm
                } : emp
            )
        );
        setShowEditModal(false);
        setEditingEmployee(null);
        showAlert('Employee attendance updated', 'success');
    };

    const statusChoices = [
        { value: 'present', label: 'Present', color: 'success' },
        { value: 'absent', label: 'Absent', color: 'danger' },
        { value: 'late', label: 'Late', color: 'warning' },
        { value: 'half day', label: 'Half Day', color: 'info' },
        { value: 'on leave', label: 'On Leave', color: 'secondary' }
    ];

    const getStatusColor = (status) => {
        const statusObj = statusChoices.find(s => s.value === status);
        return statusObj ? statusObj.color : 'light';
    };

    const selectedEmployeesCount = attendanceData.filter(emp => emp.selected).length;

    if (loading) {
        return (
            <>
                <PageTitle subName="Attendance Management" title="Manual Attendance" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading system data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <>
            <PageTitle subName="Attendance Management" title="Manual Attendance" />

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
                                    Create Manual Attendance
                                    {selectedEmployeesCount > 0 && (
                                        <Badge bg="primary" className="ms-2">
                                            {selectedEmployeesCount} Selected
                                        </Badge>
                                    )}
                                </CardTitle>
                                <div className="d-flex gap-2">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        as={Link}
                                        href="/attendance/record-attendance"
                                    >
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to Records
                                    </Button>
                                    {selectedEmployeesCount > 1 && (
                                        <Button
                                            variant="outline-info"
                                            size="sm"
                                            onClick={() => setShowBulkModal(true)}
                                        >
                                            <IconifyIcon icon="solar:layers-broken" className="me-1" />
                                            Bulk Actions
                                        </Button>
                                    )}
                                    {selectedEmployeesCount > 0 && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={createManualAttendance}
                                            disabled={submitting}
                                        >
                                            {submitting ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-1" />
                                                    Creating...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Create Attendance
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Filters */}
                            <Row className="g-3">
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="small">Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="small">Company <span className="text-danger">*</span></Form.Label>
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
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="small">Location <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={selectedLocation}
                                            onChange={(e) => setSelectedLocation(e.target.value)}
                                            disabled={!selectedCompany}
                                        >
                                            <option value="">Select Location</option>
                                            {locations.map(location => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name} - {location.address_line1}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="small">Department</Form.Label>
                                        <Form.Select
                                            value={selectedDepartment}
                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                            disabled={!selectedCompany}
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
                            </Row>

                            {/* Instructions */}
                            {selectedCompany && selectedLocation && (
                                <div className="mt-3">
                                    <div className="bg-light rounded p-3">
                                        <h6 className="mb-2">
                                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                            Instructions
                                        </h6>
                                        <small className="text-muted">
                                            1. Select employees by checking the boxes<br />
                                            2. Edit individual attendance details or use bulk actions for multiple employees<br />
                                            3. Review all entries before clicking "Create Attendance"<br />
                                            4. Cannot create attendance for future dates or if records already exist
                                        </small>
                                    </div>
                                </div>
                            )}
                        </CardHeader>

                        <CardBody className="p-0">
                            {!selectedCompany || !selectedLocation ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                                    <h5 className="text-primary">Setup Required</h5>
                                    <p className="text-muted mb-3">
                                        Please select company and location to load employees.
                                    </p>
                                </div>
                            ) : employeesLoading ? (
                                <div className="text-center py-5">
                                    <Spinner animation="border" variant="primary" />
                                    <p className="mt-2">Loading employees...</p>
                                </div>
                            ) : employees.length === 0 ? (
                                <div className="text-center py-5">
                                    <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Employees Found</h5>
                                    <p className="text-muted mb-3">
                                        No active employees found for the selected company, location, and department.
                                    </p>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <Table className="align-middle text-nowrap table-hover mb-0">
                                        <thead className="bg-light-subtle">
                                            <tr>
                                                <th style={{ width: '50px' }}>
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={selectAll}
                                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                                    />
                                                </th>
                                                <th>Employee</th>
                                                <th>Department & Designation</th>
                                                <th>Status</th>
                                                <th>Check In</th>
                                                <th>Check Out</th>
                                                <th>Notes</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {attendanceData.map((employee, idx) => (
                                                <tr key={employee.employee_id}>
                                                    <td>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={employee.selected}
                                                            onChange={(e) => handleEmployeeSelect(employee.employee_id, e.target.checked)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                            </div>
                                                            <div>
                                                                <span className="fw-medium">{employee.employee_name}</span>
                                                                <br />
                                                                <small className="text-muted">ID: {employee.employee_id}</small>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div>
                                                            <div className="fw-medium text-primary">{employee.department}</div>
                                                            <small className="text-muted">{employee.designation}</small>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <Badge bg={getStatusColor(employee.status)} className="fs-12">
                                                            {employee.status}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:login-2-broken" className="text-success me-1" />
                                                            <span className="fw-medium">{employee.check_in_time}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:logout-2-broken" className="text-danger me-1" />
                                                            <span className="fw-medium">{employee.check_out_time}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div style={{ maxWidth: '150px' }}>
                                                            <small className="text-muted">
                                                                {employee.notes || 'No notes'}
                                                            </small>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <OverlayTrigger
                                                            placement="top"
                                                            overlay={<Tooltip>Edit Attendance</Tooltip>}
                                                        >
                                                            <Button
                                                                variant="soft-primary"
                                                                size="sm"
                                                                onClick={() => handleEditEmployee(employee)}
                                                            >
                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                            </Button>
                                                        </OverlayTrigger>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Bulk Actions Modal */}
            <Modal show={showBulkModal} onHide={() => setShowBulkModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:layers-broken" className="me-2" />
                        Bulk Actions
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="mb-3">
                        Apply the following changes to <strong>{selectedEmployeesCount} selected employees</strong>:
                    </p>

                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={bulkAction.status}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, status: e.target.value }))}
                                    >
                                        {statusChoices.map(status => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Notes</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Bulk attendance notes..."
                                        value={bulkAction.notes}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, notes: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check In Time</Form.Label>
                                    <Form.Control
                                        type="time"
                                        value={bulkAction.check_in_time}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_in_time: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Check Out Time</Form.Label>
                                    <Form.Control
                                        type="time"
                                        value={bulkAction.check_out_time}
                                        onChange={(e) => setBulkAction(prev => ({ ...prev, check_out_time: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowBulkModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleBulkApply}>
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Apply to {selectedEmployeesCount} Employees
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Employee Modal */}
            <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                        Edit Employee Attendance
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {editingEmployee && (
                        <>
                            <div className="mb-3">
                                <h6>Employee Information</h6>
                                <div className="bg-light rounded p-3">
                                    <div className="row">
                                        <div className="col-6"><strong>Name:</strong></div>
                                        <div className="col-6">{editingEmployee.employee_name}</div>
                                        <div className="col-6"><strong>ID:</strong></div>
                                        <div className="col-6">{editingEmployee.employee_id}</div>
                                        <div className="col-6"><strong>Department:</strong></div>
                                        <div className="col-6">{editingEmployee.department}</div>
                                    </div>
                                </div>
                            </div>

                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                value={editForm.status}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value }))}
                                            >
                                                {statusChoices.map(status => (
                                                    <option key={status.value} value={status.value}>
                                                        {status.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Notes</Form.Label>
                                            <Form.Control
                                                type="text"
                                                placeholder="Attendance notes..."
                                                value={editForm.notes}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Check In Time</Form.Label>
                                            <Form.Control
                                                type="time"
                                                value={editForm.check_in_time}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, check_in_time: e.target.value }))}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Check Out Time</Form.Label>
                                            <Form.Control
                                                type="time"
                                                value={editForm.check_out_time}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, check_out_time: e.target.value }))}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Check In Location</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={editForm.check_in_location}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, check_in_location: e.target.value }))}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Check Out Location</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={editForm.check_out_location}
                                                onChange={(e) => setEditForm(prev => ({ ...prev, check_out_location: e.target.value }))}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Form>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleSaveEdit}>
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Save Changes
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default ManualAttendancePage;