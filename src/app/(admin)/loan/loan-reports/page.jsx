'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Nav, Table, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { secureTokenManager } from '@/utils/secureTokenManager';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const LoanReportingPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('detailed');
    const [reportData, setReportData] = useState({
        detailedReport: {
            summary: {},
            loans: []
        },
        scheduleReport: {
            monthly_summary: [],
            schedule_details: []
        }
    });

    const [filters, setFilters] = useState({
        company_id: '',
        status: '',
        loan_type_id: '',
        date_from: '',
        date_to: '',
        months_ahead: 6
    });

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [companies, setCompanies] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);

    // Status options
    const statusOptions = [
        { value: 'PENDING', label: 'Pending' },
        { value: 'APPROVED', label: 'Approved' },
        { value: 'ACTIVE', label: 'Active' },
        { value: 'COMPLETED', label: 'Completed' },
        { value: 'REJECTED', label: 'Rejected' },
        { value: 'CANCELLED', label: 'Cancelled' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-reports', [
        'view', 'export'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canExport: hasPermission('export'),
        isReadOnly: hasPermission('view') && !hasPermission('export'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ==================== API FUNCTIONS ====================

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

    const fetchLoanTypes = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoanTypes(data || []);
            }
        } catch (error) {
            // console.error('Error fetching loan types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDetailedReport = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            Object.entries(filters).forEach(([key, value]) => {
                if (value && key !== 'months_ahead') {
                    params.append(key, value);
                }
            });

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/reports/detailed-report/?${params}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setReportData(prev => ({ ...prev, detailedReport: data }));
            } else {
                throw new Error('Failed to fetch detailed report');
            }
        } catch (error) {
            // console.error('Error fetching detailed report:', error);
            showAlert('Failed to fetch detailed report', 'danger');
        } finally {
            setLoading(false);
        }
    }, [filters, API_BASE_URL, API_TOKEN, showAlert]);

    const fetchScheduleReport = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (filters.company_id) {
                params.append('company_id', filters.company_id);
            }
            params.append('months_ahead', filters.months_ahead.toString());

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/reports/schedule-report/?${params}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setReportData(prev => ({ ...prev, scheduleReport: data }));
            } else {
                throw new Error('Failed to fetch schedule report');
            }
        } catch (error) {
            // console.error('Error fetching schedule report:', error);
            showAlert('Failed to fetch schedule report', 'danger');
        } finally {
            setLoading(false);
        }
    }, [filters, API_BASE_URL, API_TOKEN, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchLoanTypes();
            if (activeTab === 'detailed') {
                fetchDetailedReport();
            } else if (activeTab === 'schedule') {
                fetchScheduleReport();
            }
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [activeTab, permissionsLoading, uiPermissions.canView, fetchCompanies, fetchLoanTypes, fetchDetailedReport, fetchScheduleReport]);

    // ==================== HELPER FUNCTIONS ====================

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString();
    };

    const formatPercentage = (value) => {
        return `${parseFloat(value || 0).toFixed(2)}%`;
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const applyFilters = () => {
        if (activeTab === 'detailed') {
            fetchDetailedReport();
        } else if (activeTab === 'schedule') {
            fetchScheduleReport();
        }
    };

    const clearFilters = () => {
        setFilters({
            company_id: '',
            status: '',
            loan_type_id: '',
            date_from: '',
            date_to: '',
            months_ahead: 6
        });
    };

    const exportToCSV = (data, filename) => {
        if (!uiPermissions.canExport) {
            showAlert('You do not have permission to export reports', 'warning');
            return;
        }

        if (!data || data.length === 0) {
            showAlert('No data to export', 'warning');
            return;
        }

        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showAlert('Report exported successfully!', 'success');
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'ACTIVE': 'success',
            'COMPLETED': 'secondary',
            'REJECTED': 'danger',
            'CANCELLED': 'danger'
        };

        return (
            <Badge bg={statusColors[status] || 'secondary'} className="fs-12">
                {status}
            </Badge>
        );
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Loan Reports" />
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

    return (
        <PageAccessGuard featureName="loan-reports" requiredAction="view">
            <>
                <PageTitle title="Loan Reports" />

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

                {/* Tab Navigation */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">
                                <Nav variant="tabs" className="nav-bordered">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'detailed'}
                                            onClick={() => setActiveTab('detailed')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                            Detailed Loan Report
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'schedule'}
                                            onClick={() => setActiveTab('schedule')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                            Repayment Schedule Report
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Filters */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">Report Filters</CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
                                            <Form.Select
                                                name="company_id"
                                                value={filters.company_id}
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

                                    {activeTab === 'detailed' && (
                                        <>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Status</Form.Label>
                                                    <Form.Select
                                                        name="status"
                                                        value={filters.status}
                                                        onChange={handleFilterChange}
                                                    >
                                                        <option value="">All Status</option>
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
                                                    <Form.Label>Loan Type</Form.Label>
                                                    <Form.Select
                                                        name="loan_type_id"
                                                        value={filters.loan_type_id}
                                                        onChange={handleFilterChange}
                                                    >
                                                        <option value="">All Loan Types</option>
                                                        {loanTypes.map(loanType => (
                                                            <option key={loanType.id} value={loanType.id}>
                                                                {loanType.loan_name}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>

                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Date From</Form.Label>
                                                    <UniversalDatePicker
                                                        type="date"
                                                        name="date_from"
                                                        value={filters.date_from}
                                                        onChange={handleFilterChange}
                                                    />
                                                </Form.Group>
                                            </Col>

                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Date To</Form.Label>
                                                    <UniversalDatePicker
                                                        type="date"
                                                        name="date_to"
                                                        value={filters.date_to}
                                                        onChange={handleFilterChange}
                                                    />
                                                </Form.Group>
                                            </Col>
                                        </>
                                    )}

                                    {activeTab === 'schedule' && (
                                        <Col md={2}>
                                            <Form.Group>
                                                <Form.Label>Months Ahead</Form.Label>
                                                <Form.Select
                                                    name="months_ahead"
                                                    value={filters.months_ahead}
                                                    onChange={handleFilterChange}
                                                >
                                                    <option value="3">3 Months</option>
                                                    <option value="6">6 Months</option>
                                                    <option value="12">12 Months</option>
                                                    <option value="24">24 Months</option>
                                                </Form.Select>
                                            </Form.Group>
                                        </Col>
                                    )}

                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <div className="d-flex gap-2">
                                                <AppButton variant="primary" onClick={applyFilters} disabled={loading}>
                                                    {loading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Loading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                            Generate
                                                        </>
                                                    )}
                                                </AppButton>
                                                <AppButton variant="outline-secondary" onClick={clearFilters}>
                                                    <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                                    Clear
                                                </AppButton>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Detailed Report Tab */}
                {activeTab === 'detailed' && !loading && (
                    <>
                        {/* Summary Cards */}
                        {reportData.detailedReport.summary && Object.keys(reportData.detailedReport.summary).length > 0 && (
                            <Row className="mb-4">
                                <Col md={3}>
                                    <Card className="border-0 bg-primary bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-24 mb-2" />
                                            <h4 className="mb-1 text-primary">{reportData.detailedReport.summary.total_loans || 0}</h4>
                                            <p className="text-muted mb-0 fs-12">Total Loans</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-success bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                                            <h4 className="mb-1 text-success">৳{formatCurrency(reportData.detailedReport.summary.total_amount)}</h4>
                                            <p className="text-muted mb-0 fs-12">Total Amount</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-warning bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:card-broken" className="text-warning fs-24 mb-2" />
                                            <h4 className="mb-1 text-warning">৳{formatCurrency(reportData.detailedReport.summary.total_outstanding)}</h4>
                                            <p className="text-muted mb-0 fs-12">Outstanding</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-info bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:diagram-up-broken" className="text-info fs-24 mb-2" />
                                            <h4 className="mb-1 text-info">{formatPercentage(reportData.detailedReport.summary.collection_rate)}</h4>
                                            <p className="text-muted mb-0 fs-12">Collection Rate</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                {/* <Col md={2}>
                                    <Card className="border-0 bg-secondary bg-opacity-10">
                                        <CardBody className="text-center p-2">
                                            {uiPermissions.canExport && (
                                                <AppButton
                                                    variant="outline-success"
                                                    size="sm"
                                                    onClick={() => exportToCSV(reportData.detailedReport.loans, 'detailed_loan_report')}
                                                    disabled={reportData.detailedReport.loans.length === 0}
                                                >
                                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    Export CSV
                                                </AppButton>
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col> */}
                            </Row>
                        )}

                        {/* Detailed Table */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h5'}>Loan Details</CardTitle>
                                    </CardHeader>
                                    <CardBody className="p-0">
                                        {reportData.detailedReport.loans.length > 0 ? (
                                            <div className="table-responsive">
                                                <Table striped hover className="mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th>Employee</th>
                                                            <th>Loan Type</th>
                                                            <th>Amount</th>
                                                            <th>Outstanding</th>
                                                            <th>Paid</th>
                                                            <th>Progress</th>
                                                            <th>Status</th>
                                                            <th>Loan Date</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {reportData.detailedReport.loans.map((loan, index) => (
                                                            <tr key={index}>
                                                                <td>
                                                                    <div>
                                                                        <div className="fw-medium">{loan.employee_name}</div>
                                                                        <small className="text-muted">{loan.employee_id}</small>
                                                                    </div>
                                                                </td>
                                                                <td>{loan.loan_type}</td>
                                                                <td>৳{formatCurrency(loan.loan_amount)}</td>
                                                                <td>৳{formatCurrency(loan.remaining_balance)}</td>
                                                                <td>৳{formatCurrency(loan.total_paid)}</td>
                                                                <td>
                                                                    <div className="d-flex align-items-center">
                                                                        <ProgressBar
                                                                            now={Math.min(loan.progress_percentage, 100)}
                                                                            style={{ width: '60px', height: '8px' }}
                                                                            className="me-2"
                                                                        />
                                                                        <span className="fs-12">{formatPercentage(loan.progress_percentage)}</span>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    {getStatusBadge(loan.status)}
                                                                </td>
                                                                <td>{formatDate(loan.loan_date)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Data Available</h5>
                                                <p className="text-muted">Try adjusting your filters or generate a report first.</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </>
                )}

                {/* Schedule Report Tab */}
                {activeTab === 'schedule' && !loading && (
                    <>
                        {/* Monthly Summary */}
                        <Row className="mb-4">
                            <Col xl={12}>
                                <Card>
                                    <CardHeader className="d-flex justify-content-between align-items-center">
                                        <CardTitle as={'h5'} className="mb-0">Monthly Collection Summary</CardTitle>
                                        {uiPermissions.canExport && reportData.scheduleReport.schedule_details.length > 0 && (
                                            <AppButton
                                                variant="outline-success"
                                                size="sm"
                                                onClick={() => exportToCSV(reportData.scheduleReport.schedule_details, 'schedule_report')}
                                            >
                                                <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                Export CSV
                                            </AppButton>
                                        )}
                                    </CardHeader>
                                    <CardBody className="p-0">
                                        {reportData.scheduleReport.monthly_summary.length > 0 ? (
                                            <div className="table-responsive">
                                                <Table striped className="mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th>Month</th>
                                                            <th>Total Collections</th>
                                                            <th>Loan Count</th>
                                                            <th>Principal</th>
                                                            <th>Interest</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {reportData.scheduleReport.monthly_summary.map((month, index) => (
                                                            <tr key={index}>
                                                                <td className="fw-medium">{month.month}</td>
                                                                <td>৳{formatCurrency(month.total_collections)}</td>
                                                                <td>{month.loan_count}</td>
                                                                <td>৳{formatCurrency(month.total_principal)}</td>
                                                                <td>৳{formatCurrency(month.total_interest)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Schedule Data</h5>
                                                <p className="text-muted">Generate a schedule report to view data.</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Schedule Details */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h5'}>Repayment Schedule Details</CardTitle>
                                    </CardHeader>
                                    <CardBody className="p-0">
                                        {reportData.scheduleReport.schedule_details.length > 0 ? (
                                            <div className="table-responsive">
                                                <Table striped hover className="mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th>Employee</th>
                                                            <th>Loan Type</th>
                                                            <th>Due Date</th>
                                                            <th>Installment #</th>
                                                            <th>Amount</th>
                                                            <th>Principal</th>
                                                            <th>Interest</th>
                                                            <th>Balance After</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {reportData.scheduleReport.schedule_details.map((schedule, index) => (
                                                            <tr key={index}>
                                                                <td>
                                                                    <div>
                                                                        <div className="fw-medium">{schedule.employee_name}</div>
                                                                        <small className="text-muted">{schedule.employee_id}</small>
                                                                    </div>
                                                                </td>
                                                                <td>{schedule.loan_type}</td>
                                                                <td>{formatDate(schedule.due_date)}</td>
                                                                <td>{schedule.installment_number}</td>
                                                                <td>৳{formatCurrency(schedule.installment_amount)}</td>
                                                                <td>৳{formatCurrency(schedule.principal_amount)}</td>
                                                                <td>৳{formatCurrency(schedule.interest_amount)}</td>
                                                                <td>৳{formatCurrency(schedule.balance_after)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Schedule Details</h5>
                                                <p className="text-muted">Generate a schedule report to view detailed data.</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </>
                )}

                {/* Loading */}
                {loading && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <div className="d-flex justify-content-center align-items-center">
                                        <Spinner animation="border" variant="primary" />
                                        <span className="ms-2">Generating report...</span>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanReportingPage;