'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, Tabs, Tab, Accordion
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
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [payrollRecords, setPayrollRecords] = useState([]);
    const [selectedRunRecords, setSelectedRunRecords] = useState([]);

    // Modal states
    const [showExportModal, setShowExportModal] = useState(false);
    const [showRecordsModal, setShowRecordsModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedRun, setSelectedRun] = useState(null);
    const [selectedRecord, setSelectedRecord] = useState(null);

    // Export states
    const [exportType, setExportType] = useState('summary'); // 'summary' or 'statement'
    const [exportFormat, setExportFormat] = useState('pdf');
    const [exporting, setExporting] = useState(false);

    // Filters
    const [filters, setFilters] = useState({
        companyId: '',
        locationId: '',
        search: ''
    });

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Loading states
    const [recordsLoading, setRecordsLoading] = useState(false);

    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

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

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data || []);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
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

    const fetchPayrollRecords = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/`, {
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
    }, [API_BASE_URL, API_TOKEN]);

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchCompanies(),
                fetchLocations(),
                fetchPayrollRuns(),
                fetchPayrollRecords()
            ]);
        } catch (error) {
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchLocations, fetchPayrollRuns, fetchPayrollRecords, showAlert]);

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
            }
        } catch (error) {
            showAlert('Failed to fetch record details', 'danger');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));

        // Reset dependent filters
        if (name === 'companyId') {
            setFilters(prev => ({ ...prev, locationId: '' }));
        }
    };

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const getStatusBadgeColor = (status) => {
        const colors = {
            'DRAFT': 'secondary',
            'PENDING': 'warning',
            'APPROVED': 'success',
            'REJECTED': 'danger',
            'PROCESSING': 'info'
        };
        return colors[status] || 'secondary';
    };

    const getPaymentStatusColor = (isPaid) => {
        return isPaid ? 'success' : 'warning';
    };

    const getPaymentStatusText = (isPaid) => {
        return isPaid ? 'Paid' : 'Pending';
    };

    // Filter payroll runs
    const filteredPayrollRuns = useMemo(() => {
        let filtered = payrollRuns;

        // Filter by company
        if (filters.companyId) {
            filtered = filtered.filter(run => run.company.toString() === filters.companyId);
        }

        // Filter by location
        if (filters.locationId) {
            filtered = filtered.filter(run =>
                run.location?.toString() === filters.locationId
            );
        }

        // Filter by search
        if (filters.search.trim()) {
            const searchLower = filters.search.toLowerCase().trim();
            filtered = filtered.filter(run =>
                run.run_name?.toLowerCase().includes(searchLower) ||
                run.company_name?.toLowerCase().includes(searchLower) ||
                run.pay_period?.period_name?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [payrollRuns, filters]);

    // Get records for a specific payroll run
    const getRecordsForRun = useCallback((runId) => {
        return payrollRecords.filter(record => record.payroll_run === runId);
    }, [payrollRecords]);

    // Calculate summary stats for a payroll run
    const getRunSummary = useCallback((runId) => {
        const records = getRecordsForRun(runId);
        const totalGross = records.reduce((sum, r) => sum + parseFloat(r.gross_salary || 0), 0);
        const totalNet = records.reduce((sum, r) => sum + parseFloat(r.net_salary || 0), 0);
        const totalDeductions = records.reduce((sum, r) => sum + parseFloat(r.total_deductions || 0), 0);
        const paidRecords = records.filter(r => r.is_paid).length;

        return {
            totalEmployees: records.length,
            totalGross,
            totalNet,
            totalDeductions,
            paidRecords,
            unpaidRecords: records.length - paidRecords
        };
    }, [getRecordsForRun]);

    // Handle view records
    const handleViewRecords = (run) => {
        setSelectedRun(run);
        const records = getRecordsForRun(run.id);
        setSelectedRunRecords(records);
        setShowRecordsModal(true);
    };

    // Handle export
    const handleExportClick = (run) => {
        setSelectedRun(run);
        setExportType('summary');
        setExportFormat('pdf');
        setShowExportModal(true);
    };

    const handleExport = async () => {
        if (!selectedRun) return;

        try {
            setExporting(true);

            let endpoint = '';
            const params = new URLSearchParams();

            if (exportType === 'summary') {
                // Export payroll summary
                endpoint = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll/`;
                params.append('type', exportFormat);
                params.append('payroll_run', selectedRun.id);
                if (selectedRun.company) params.append('company', selectedRun.company);
                if (selectedRun.location) params.append('locations', selectedRun.location);
            } else {
                // Export payroll statements
                endpoint = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll-doc/`;
                params.append('payroll_run_id', selectedRun.id);
                params.append('file_format', exportFormat);
                params.append('company', selectedRun.company);
                if (selectedRun.location) params.append('location', selectedRun.location);

                // Extract month and year from pay period
                if (selectedRun.pay_period?.start_date) {
                    const startDate = new Date(selectedRun.pay_period.start_date);
                    params.append('month', startDate.getMonth() + 1);
                    params.append('year', startDate.getFullYear());
                }
            }

            const response = await fetch(`${endpoint}?${params}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;

                // Set filename
                const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
                const extension = exportFormat === 'excel' ? 'xlsx' : exportFormat;
                const typePrefix = exportType === 'summary' ? 'summary' : 'statements';
                const filename = `payroll_${typePrefix}_${selectedRun.run_name}_${timestamp}.${extension}`;
                link.download = filename;

                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);

                showAlert('Export completed successfully', 'success');
                setShowExportModal(false);
            } else {
                const error = await response.json();
                showAlert(`Export failed: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Export error:', error);
            showAlert('Export failed', 'danger');
        } finally {
            setExporting(false);
        }
    };

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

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
                                <p className="mt-2">Loading payroll data...</p>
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

                {/* Filters */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardBody>
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                Company
                                            </Form.Label>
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
                                            <Form.Label>
                                                <IconifyIcon icon="solar:map-point-broken" className="me-1" />
                                                Location
                                            </Form.Label>
                                            <Form.Select
                                                name="locationId"
                                                value={filters.locationId}
                                                onChange={handleFilterChange}
                                                disabled={!filters.companyId}
                                            >
                                                <option value="">All Locations</option>
                                                {locations
                                                    .filter(location => !filters.companyId || location.company.toString() === filters.companyId)
                                                    .map(location => (
                                                        <option key={location.id} value={location.id}>
                                                            {location.name}
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>
                                                <IconifyIcon icon="solar:magnifer-broken" className="me-1" />
                                                Search
                                            </Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search payroll runs by name, company, or period..."
                                                    name="search"
                                                    value={filters.search}
                                                    onChange={handleFilterChange}
                                                />
                                                {filters.search && (
                                                    <Button
                                                        variant="outline-secondary"
                                                        onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" />
                                                    </Button>
                                                )}
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Payroll Runs - Notebook Style */}
                <Row>
                    <Col xl={12}>
                        {filteredPayrollRuns.length === 0 ? (
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">No Payroll Runs Found</h5>
                                    <p className="text-muted">
                                        {payrollRuns.length === 0
                                            ? 'No payroll runs have been created yet.'
                                            : 'No payroll runs match your current filters.'
                                        }
                                    </p>
                                </CardBody>
                            </Card>
                        ) : (
                            <div className="row g-3">
                                {filteredPayrollRuns.map((run) => {
                                    const summary = getRunSummary(run.id);
                                    const isApproved = run.status === 'APPROVED';

                                    return (
                                        <div key={run.id} className="col-12">
                                            <Card className="shadow-sm border-0" style={{ transition: 'all 0.2s' }}>
                                                <CardBody>
                                                    <Row className="align-items-center">
                                                        {/* Left Section - Run Info */}
                                                        <Col md={4}>
                                                            <div className="d-flex align-items-start">
                                                                <div className="avatar-lg bg-primary bg-opacity-10 rounded flex-centered me-3">
                                                                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-24" />
                                                                </div>
                                                                <div>
                                                                    <h5 className="mb-1">{run.run_name}</h5>
                                                                    <p className="text-muted mb-1 small">
                                                                        <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                                        {run.company_name}
                                                                    </p>
                                                                    {run.location_name && (
                                                                        <p className="text-muted mb-1 small">
                                                                            <IconifyIcon icon="solar:map-point-broken" className="me-1" />
                                                                            {run.location_name}
                                                                        </p>
                                                                    )}
                                                                    <p className="text-muted mb-0 small">
                                                                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                                        {run.pay_period?.period_name}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </Col>

                                                        {/* Middle Section - Summary Stats */}
                                                        <Col md={5}>
                                                            <Row className="g-2 text-center">
                                                                <Col xs={6}>
                                                                    <div className="bg-light rounded p-2">
                                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary mb-1" />
                                                                        <div className="fw-bold">{summary.totalEmployees}</div>
                                                                        <small className="text-muted">Employees</small>
                                                                    </div>
                                                                </Col>
                                                                <Col xs={6}>
                                                                    <div className="bg-light rounded p-2">
                                                                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success mb-1" />
                                                                        <div className="fw-bold">{formatCurrency(summary.totalNet)}</div>
                                                                        <small className="text-muted">Net Pay</small>
                                                                    </div>
                                                                </Col>
                                                                <Col xs={6}>
                                                                    <div className="bg-light rounded p-2">
                                                                        <IconifyIcon icon="solar:card-broken" className="text-warning mb-1" />
                                                                        <div className="fw-bold">{formatCurrency(summary.totalDeductions)}</div>
                                                                        <small className="text-muted">Deductions</small>
                                                                    </div>
                                                                </Col>
                                                                <Col xs={6}>
                                                                    <div className="bg-light rounded p-2">
                                                                        <IconifyIcon icon="solar:check-circle-broken" className="text-info mb-1" />
                                                                        <div className="fw-bold">{summary.paidRecords}/{summary.totalEmployees}</div>
                                                                        <small className="text-muted">Paid</small>
                                                                    </div>
                                                                </Col>
                                                            </Row>
                                                        </Col>

                                                        {/* Right Section - Status & Actions */}
                                                        <Col md={3}>
                                                            <div className="text-end">
                                                                <div className="mb-3">
                                                                    <Badge bg={getStatusBadgeColor(run.status)} className="fs-12 px-3 py-2">
                                                                        {run.status}
                                                                    </Badge>
                                                                </div>
                                                                <div className="d-grid gap-2">
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        onClick={() => handleViewRecords(run)}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                        View Records
                                                                    </Button>
                                                                    {uiPermissions.canExport && (
                                                                        <Button
                                                                            variant="outline-success"
                                                                            size="sm"
                                                                            onClick={() => handleExportClick(run)}
                                                                        >
                                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                                            Export
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    </Row>

                                                    {/* Additional Info */}
                                                    {run.payment_date && (
                                                        <Row className="mt-3">
                                                            <Col>
                                                                <div className="bg-light rounded p-2 small">
                                                                    <IconifyIcon icon="solar:calendar-mark-broken" className="me-1" />
                                                                    Payment Date: {new Date(run.payment_date).toLocaleDateString('en-US', {
                                                                        weekday: 'long',
                                                                        year: 'numeric',
                                                                        month: 'long',
                                                                        day: 'numeric'
                                                                    })}
                                                                </div>
                                                            </Col>
                                                        </Row>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </Col>
                </Row>

                {/* Records Modal */}
                <Modal show={showRecordsModal} onHide={() => setShowRecordsModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            {selectedRun?.run_name} - Payroll Records
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {selectedRunRecords.length === 0 ? (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No Records Found</h5>
                                <p className="text-muted">This payroll run has no employee records.</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <Table striped hover>
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Base Salary</th>
                                            <th>Gross Salary</th>
                                            <th>Deductions</th>
                                            <th>Net Salary</th>
                                            <th>Working Days</th>
                                            <th>OT Hours</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedRunRecords.map((record) => (
                                            <tr key={record.id}>
                                                <td>
                                                    <div>
                                                        <div className="fw-medium">{record.employee_name}</div>
                                                        <small className="text-muted">ID: {record.employee_id_display}</small>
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
                                                </td>
                                                <td>
                                                    <Button
                                                        variant="soft-primary"
                                                        size="sm"
                                                        onClick={() => {
                                                            fetchRecordDetail(record.id);
                                                            setShowDetailModal(true);
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:eye-broken" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRecordsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Record Detail Modal */}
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
                                                <span className="fw-medium">{formatCurrency(selectedRecord.base_salary)}</span>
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
                    </Modal.Footer>
                </Modal>

                {/* Export Modal */}
                <Modal show={showExportModal} onHide={() => setShowExportModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-broken" className="me-2" />
                            Export Payroll
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label className="fw-medium">Export Type</Form.Label>
                                <div className="d-grid gap-2">
                                    <Card
                                        className={`cursor-pointer ${exportType === 'summary' ? 'border-primary bg-primary bg-opacity-10' : ''}`}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => setExportType('summary')}
                                    >
                                        <CardBody className="p-3">
                                            <div className="d-flex align-items-center">
                                                <Form.Check
                                                    type="radio"
                                                    checked={exportType === 'summary'}
                                                    onChange={() => { }}
                                                    className="me-3"
                                                />
                                                <div className="flex-grow-1">
                                                    <h6 className="mb-1">
                                                        <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                        Payroll Summary
                                                    </h6>
                                                    <small className="text-muted">
                                                        Export a summary report of all payroll records
                                                    </small>
                                                </div>
                                            </div>
                                        </CardBody>
                                    </Card>

                                    {selectedRun?.status === 'APPROVED' && (
                                        <Card
                                            className={`cursor-pointer ${exportType === 'statement' ? 'border-success bg-success bg-opacity-10' : ''}`}
                                            style={{ cursor: 'pointer' }}
                                            onClick={() => setExportType('statement')}
                                        >
                                            <CardBody className="p-3">
                                                <div className="d-flex align-items-center">
                                                    <Form.Check
                                                        type="radio"
                                                        checked={exportType === 'statement'}
                                                        onChange={() => { }}
                                                        className="me-3"
                                                    />
                                                    <div className="flex-grow-1">
                                                        <h6 className="mb-1">
                                                            <IconifyIcon icon="solar:bill-list-broken" className="me-1" />
                                                            Payroll Statements
                                                        </h6>
                                                        <small className="text-muted">
                                                            Export individual payroll statements for all employees
                                                        </small>
                                                        <div className="mt-1">
                                                            <Badge bg="success" className="fs-11">Approved Only</Badge>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    )}
                                </div>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label className="fw-medium">Export Format</Form.Label>
                                <div className="d-flex gap-3">
                                    <Form.Check
                                        type="radio"
                                        id="pdf"
                                        name="exportFormat"
                                        label={
                                            <span>
                                                <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                                PDF
                                            </span>
                                        }
                                        value="pdf"
                                        checked={exportFormat === 'pdf'}
                                        onChange={(e) => setExportFormat(e.target.value)}
                                    />
                                    {exportType === 'summary' && uiPermissions.canExport && (
                                        <Form.Check
                                            type="radio"
                                            id="excel"
                                            name="exportFormat"
                                            label={
                                                <span>
                                                    <IconifyIcon icon="solar:file-download-broken" className="me-1" />
                                                    Excel
                                                </span>
                                            }
                                            value="excel"
                                            checked={exportFormat === 'excel'}
                                            onChange={(e) => setExportFormat(e.target.value)}
                                        />
                                    )}
                                </div>
                            </Form.Group>

                            <div className="bg-light p-3 rounded">
                                <h6 className="mb-2">Export Details:</h6>
                                <ul className="mb-0 small">
                                    <li>Payroll Run: <strong>{selectedRun?.run_name}</strong></li>
                                    <li>Company: <strong>{selectedRun?.company_name}</strong></li>
                                    {selectedRun?.location_name && (
                                        <li>Location: <strong>{selectedRun?.location_name}</strong></li>
                                    )}
                                    <li>Period: <strong>{selectedRun?.pay_period?.period_name}</strong></li>
                                    <li>Total Records: <strong>{getRunSummary(selectedRun?.id || 0).totalEmployees}</strong></li>
                                    <li>Export Type: <strong>{exportType === 'summary' ? 'Summary Report' : 'Individual Statements'}</strong></li>
                                    <li>Format: <strong>{exportFormat.toUpperCase()}</strong></li>
                                </ul>
                            </div>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowExportModal(false)} disabled={exporting}>
                            Cancel
                        </Button>
                        <Button variant="success" onClick={handleExport} disabled={exporting}>
                            {exporting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Export {exportFormat.toUpperCase()}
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