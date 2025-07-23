'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, Tabs, Tab
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const PayrollRecordManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payroll-record-management', [
        'view', 'update', 'export', 'analysis'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canUpdate: hasPermission('update'),
        canExport: hasPermission('export'),
        canAnalysis: hasPermission('analysis'),
        canManage: hasAnyPermission(['update']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['update']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // States
    const [loading, setLoading] = useState(true);
    const [payrollRecords, setPayrollRecords] = useState([]);
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);

    // Filter states
    const [filters, setFilters] = useState({
        payrollRunId: '',
        companyId: '',
        employeeId: '',
        status: '',
        startDate: '',
        endDate: ''
    });

    // Modal states
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);

    // Edit form states
    const [editData, setEditData] = useState({
        base_salary: '',
        total_allowances: '',
        total_overtime: '',
        total_bonuses: '',
        total_deductions: '',
        tax_deductions: '',
        loan_deductions: '',
        advance_deductions: '',
        total_working_days: '',
        days_worked: '',
        days_absent: '',
        days_on_leave: '',
        overtime_hours: '',
        remarks: ''
    });

    // Processing states
    const [submitting, setSubmitting] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Active tab
    const [activeTab, setActiveTab] = useState('records');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(15);

    // Search
    const [searchTerm, setSearchTerm] = useState('');

    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const fetchPayrollRecords = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.payrollRunId) params.append('payroll_run_id', filters.payrollRunId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRecords(data || []);
            }
        } catch (error) {
            // console.error('Error fetching payroll records:', error);
        }
    }, [API_BASE_URL, API_TOKEN, filters]);

    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data || []);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPayrollRuns = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRuns(data || []);
            }
        } catch (error) {
            // console.error('Error fetching payroll runs:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data || []);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchPayrollRecords(),
                fetchCompanies(),
                fetchPayrollRuns(),
                fetchEmployees()
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchPayrollRecords, fetchCompanies, fetchPayrollRuns, fetchEmployees, showAlert]);

    const fetchRecordDetail = async (recordId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/${recordId}/fetch-payroll-record/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedRecord(data);
                setEditData({
                    base_salary: data.base_salary || '',
                    total_allowances: data.total_allowances || '',
                    total_overtime: data.total_overtime || '',
                    total_bonuses: data.total_bonuses || '',
                    total_deductions: data.total_deductions || '',
                    tax_deductions: data.tax_deductions || '',
                    loan_deductions: data.loan_deductions || '',
                    advance_deductions: data.advance_deductions || '',
                    total_working_days: data.total_working_days || '',
                    days_worked: data.days_worked || '',
                    days_absent: data.days_absent || '',
                    days_on_leave: data.days_on_leave || '',
                    overtime_hours: data.overtime_hours || '',
                    remarks: data.remarks || ''
                });
            }
        } catch (error) {
            // console.error('Error fetching record detail:', error);
            showAlert('Failed to fetch record details', 'danger');
        }
    };

    const updatePayrollRecord = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Calculate gross and net salary
            const grossSalary = parseFloat(editData.base_salary || 0) +
                parseFloat(editData.total_allowances || 0) +
                parseFloat(editData.total_overtime || 0) +
                parseFloat(editData.total_bonuses || 0);

            const netSalary = grossSalary - parseFloat(editData.total_deductions || 0);

            const updatePayload = {
                ...editData,
                gross_salary: grossSalary,
                net_salary: netSalary
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/${selectedRecord.id}/update/individual/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(updatePayload)
            });

            if (response.ok) {
                showAlert('Payroll record updated successfully', 'success');
                setShowEditModal(false);
                fetchPayrollRecords();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to update payroll record', 'danger');
            }
        } catch (error) {
            // console.error('Error updating payroll record:', error);
            showAlert('Failed to update payroll record', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const getPaymentStatusColor = (isPaid) => {
        return isPaid ? 'success' : 'warning';
    };

    const getPaymentStatusText = (isPaid) => {
        return isPaid ? 'Paid' : 'Pending';
    };

    // Filter and search data
    const filteredRecords = useMemo(() => {
        let filtered = payrollRecords;

        if (filters.companyId) {
            const selectedPayrollRuns = payrollRuns.filter(run => run.company.toString() === filters.companyId);
            const runIds = selectedPayrollRuns.map(run => run.id);
            filtered = filtered.filter(record => runIds.includes(record.payroll_run));
        }

        if (filters.payrollRunId) {
            filtered = filtered.filter(record => record.payroll_run.toString() === filters.payrollRunId);
        }

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(record =>
                record.employee_name?.toLowerCase().includes(searchLower) ||
                record.employee_id_display?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [payrollRecords, filters, searchTerm, payrollRuns]);

    // Pagination
    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredRecords.slice(start, end);
    }, [filteredRecords, currentPage, itemsPerPage]);

    // Summary statistics
    const summaryStats = useMemo(() => {
        const totalGross = filteredRecords.reduce((sum, record) => sum + parseFloat(record.gross_salary || 0), 0);
        const totalNet = filteredRecords.reduce((sum, record) => sum + parseFloat(record.net_salary || 0), 0);
        const totalDeductions = filteredRecords.reduce((sum, record) => sum + parseFloat(record.total_deductions || 0), 0);
        const paidRecords = filteredRecords.filter(record => record.is_paid).length;

        return {
            totalRecords: filteredRecords.length,
            totalGross,
            totalNet,
            totalDeductions,
            paidRecords,
            unpaidRecords: filteredRecords.length - paidRecords
        };
    }, [filteredRecords]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    useEffect(() => {
        if (filters.payrollRunId || filters.employeeId) {
            fetchPayrollRecords();
        }
    }, [filters.payrollRunId, filters.employeeId, fetchPayrollRecords]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Payroll Record Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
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
                <PageTitle subName="Payroll Management" title="Payroll Record Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading payroll records...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="payroll-record-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Payroll Record Management" />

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
                {uiPermissions.canAnalysis && (
                    <Row className="mb-4">
                        <Col md={3}>
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{summaryStats.totalRecords}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Records</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{formatCurrency(summaryStats.totalNet)}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Net Pay</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:card-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{formatCurrency(summaryStats.totalDeductions)}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Deductions</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">{summaryStats.paidRecords}</h4>
                                    <p className="text-muted mb-0 fs-12">Paid Records</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Payroll Records
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    {uiPermissions.canExport && (
                                        <Button variant="success" size="sm">
                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                            Export Records
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3 mt-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
                                            <Form.Select
                                                name="companyId"
                                                value={filters.companyId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Companies</option>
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
                                            <Form.Label>Payroll Run</Form.Label>
                                            <Form.Select
                                                name="payrollRunId"
                                                value={filters.payrollRunId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Payroll Runs</option>
                                                {payrollRuns
                                                    .filter(run => !filters.companyId || run.company.toString() === filters.companyId)
                                                    .map(run => (
                                                        <option key={run.id} value={run.id}>
                                                            {run.run_name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <Form.Select
                                                name="employeeId"
                                                value={filters.employeeId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Employees</option>
                                                {employees.map(employee => (
                                                    <option key={employee.employee_id} value={employee.employee_id}>
                                                        {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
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

                            <CardBody>
                                {currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Payroll Records Found</h5>
                                        <p className="text-muted">
                                            {filteredRecords.length === 0
                                                ? 'No payroll records match your current filters.'
                                                : 'Try adjusting your search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Employee</th>
                                                        <th>Location</th>
                                                        <th>Payroll Run</th>
                                                        <th>Base Salary</th>
                                                        <th>Gross Salary</th>
                                                        <th>Deductions</th>
                                                        <th>Net Salary</th>
                                                        <th>Working Days</th>
                                                        <th>OT Hours</th>
                                                        <th>Payment Status</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentData.map((record) => (
                                                        <tr key={record.id}>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{record.employee_name}</div>
                                                                    <small className="text-muted">ID: {record.employee_id_display}</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{record.employee_working_location}</div>
                                                                    <small className="text-muted">ID: {record.employee_id_display}</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">
                                                                        {payrollRuns.find(run => run.id === record.payroll_run)?.run_name || 'N/A'}
                                                                    </div>
                                                                    <small className="text-muted">
                                                                        {payrollRuns.find(run => run.id === record.payroll_run)?.company_name || 'N/A'}
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>{formatCurrency(record.base_salary)}</td>
                                                            <td className="fw-bold text-success">{formatCurrency(record.gross_salary)}</td>
                                                            <td className="text-danger">{formatCurrency(record.total_deductions)}</td>
                                                            <td className="fw-bold text-primary">{formatCurrency(record.net_salary)}</td>
                                                            <td>
                                                                <div>
                                                                    <div>{record.days_worked}/{record.total_working_days}</div>
                                                                    {record.days_absent > 0 && (
                                                                        <small className="text-warning">
                                                                            {record.days_absent} absent
                                                                        </small>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg={record.overtime_hours > 0 ? "warning" : "secondary"}>
                                                                    {parseFloat(record.overtime_hours || 0).toFixed(1)}h
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getPaymentStatusColor(record.is_paid)}>
                                                                    {getPaymentStatusText(record.is_paid)}
                                                                </Badge>
                                                                {record.payment_date && (
                                                                    <div>
                                                                        <small className="text-muted">
                                                                            {new Date(record.payment_date).toLocaleDateString()}
                                                                        </small>
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            fetchRecordDetail(record.id);
                                                                            setShowDetailModal(true);
                                                                        }}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-warning"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                fetchRecordDetail(record.id);
                                                                                setShowEditModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <div className="d-flex justify-content-center mt-3">
                                                <nav>
                                                    <ul className="pagination">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </button>
                                                        </li>
                                                        {[...Array(totalPages)].map((_, index) => (
                                                            <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                                                                <button
                                                                    className="page-link"
                                                                    onClick={() => setCurrentPage(index + 1)}
                                                                >
                                                                    {index + 1}
                                                                </button>
                                                            </li>
                                                        ))}
                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Detail Modal */}
                <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Payroll Record Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRecord && (
                            <Row>
                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Employee Information</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-3">
                                                <strong>Name:</strong> {selectedRecord.employee_name}
                                            </div>
                                            <div className="mb-3">
                                                <strong>Employee ID:</strong> {selectedRecord.employee_id_display}
                                            </div>
                                            <div className="mb-3">
                                                <strong>Payroll Run:</strong> {selectedRecord.payroll_run_details?.run_name || 'N/A'}
                                            </div>
                                            <div className="mb-3">
                                                <strong>Company:</strong> {selectedRecord.payroll_run_details?.company_name || 'N/A'}
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Salary Components</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Base Salary:</span>
                                                <span className="fw-medium" disabled={true}>{formatCurrency(selectedRecord.base_salary)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Allowances:</span>
                                                <span className="fw-medium text-success">{formatCurrency(selectedRecord.total_allowances)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Overtime Amount:</span>
                                                <span className="fw-medium text-info">{formatCurrency(selectedRecord.total_overtime)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Bonuses:</span>
                                                <span className="fw-medium text-warning">{formatCurrency(selectedRecord.total_bonuses)}</span>
                                            </div>
                                            <hr />
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span className="fw-bold">Gross Salary:</span>
                                                <span className="fw-bold text-success">{formatCurrency(selectedRecord.gross_salary)}</span>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Deductions</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Tax Deductions:</span>
                                                <span className="fw-medium text-danger">{formatCurrency(selectedRecord.tax_deductions)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Loan Deductions:</span>
                                                <span className="fw-medium text-danger">{formatCurrency(selectedRecord.loan_deductions)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Advance Deductions:</span>
                                                <span className="fw-medium text-danger">{formatCurrency(selectedRecord.advance_deductions)}</span>
                                            </div>
                                            <hr />
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span className="fw-bold">Total Deductions:</span>
                                                <span className="fw-bold text-danger">{formatCurrency(selectedRecord.total_deductions)}</span>
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col md={6}>
                                    <Card className="border">
                                        <CardHeader>
                                            <h6 className="mb-0">Attendance & Payment</h6>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Working Days:</span>
                                                <span>{selectedRecord.days_worked}/{selectedRecord.total_working_days}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Days Absent:</span>
                                                <span className="text-warning">{selectedRecord.days_absent}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Days on Leave:</span>
                                                <span className="text-info">{selectedRecord.days_on_leave}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Overtime Hours:</span>
                                                <span className="text-warning">{parseFloat(selectedRecord.overtime_hours || 0).toFixed(1)}h</span>
                                            </div>
                                            <hr />
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span className="fw-bold">Net Salary:</span>
                                                <span className="fw-bold text-primary fs-5">{formatCurrency(selectedRecord.net_salary)}</span>
                                            </div>
                                            <div className="mb-2 d-flex justify-content-between">
                                                <span>Payment Status:</span>
                                                <Badge bg={getPaymentStatusColor(selectedRecord.is_paid)}>
                                                    {getPaymentStatusText(selectedRecord.is_paid)}
                                                </Badge>
                                            </div>
                                            {selectedRecord.payment_date && (
                                                <div className="mb-2 d-flex justify-content-between">
                                                    <span>Payment Date:</span>
                                                    <span>{new Date(selectedRecord.payment_date).toLocaleDateString()}</span>
                                                </div>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>

                                {selectedRecord.remarks && (
                                    <Col md={12}>
                                        <Card className="border">
                                            <CardHeader>
                                                <h6 className="mb-0">Remarks</h6>
                                            </CardHeader>
                                            <CardBody>
                                                <p className="mb-0">{selectedRecord.remarks}</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDetailModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowDetailModal(false);
                                    setShowEditModal(true);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Record
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Payroll Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6>Salary Components</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Base Salary</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="base_salary"
                                            value={editData.base_salary}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Allowances</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_allowances"
                                            value={editData.total_allowances}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Overtime</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_overtime"
                                            value={editData.total_overtime}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Bonuses</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_bonuses"
                                            value={editData.total_bonuses}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Deductions</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Tax Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="tax_deductions"
                                            value={editData.tax_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="loan_deductions"
                                            value={editData.loan_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="advance_deductions"
                                            value={editData.advance_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_deductions"
                                            value={editData.total_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Attendance</h6>
                                    <hr />
                                </Col>

                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Total Working Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_working_days"
                                            value={editData.total_working_days}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days Worked</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_worked"
                                            value={editData.days_worked}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days Absent</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_absent"
                                            value={editData.days_absent}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days on Leave</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_on_leave"
                                            value={editData.days_on_leave}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Overtime Hours</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.1"
                                            name="overtime_hours"
                                            value={editData.overtime_hours}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="remarks"
                                            value={editData.remarks}
                                            onChange={handleEditChange}
                                            placeholder="Any additional notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={updatePayrollRecord}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Record
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default PayrollRecordManagementPage;