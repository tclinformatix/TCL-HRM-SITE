'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const TaxManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [fiscalYearStart, setFiscalYearStart] = useState('');
    const [fiscalYearEnd, setFiscalYearEnd] = useState('');
    const [selectedPayrollRun, setSelectedPayrollRun] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [selectedCompany, setSelectedCompany] = useState('');


    // Add these new state variables
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [selectedFiscalPeriod, setSelectedFiscalPeriod] = useState(null);
    const [showFiscalSelection, setShowFiscalSelection] = useState(true);

    // Modal states
    const [showFiscalSummaryModal, setShowFiscalSummaryModal] = useState(false);
    const [showPayrollRunSummaryModal, setShowPayrollRunSummaryModal] = useState(false);
    const [showEmployeesWithTaxModal, setShowEmployeesWithTaxModal] = useState(false);
    const [showEmployeeTaxDetailsModal, setShowEmployeeTaxDetailsModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);

    // Data states
    const [fiscalYearSummary, setFiscalYearSummary] = useState(null);
    const [payrollRunSummary, setPayrollRunSummary] = useState(null);
    const [employeesWithTax, setEmployeesWithTax] = useState([]);
    const [selectedEmployeeTaxDetails, setSelectedEmployeeTaxDetails] = useState(null);
    const [selectedPayrollRunForDetails, setSelectedPayrollRunForDetails] = useState(null);

    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('tax-management', [
        'view', 'excel_export'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canExportExcel: hasPermission('excel_export'),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['excel_export']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Helper functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return '৳0';
        const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numAmount);
    };

    // API Functions
    const fetchPayrollRuns = useCallback(async () => {
        // Only fetch if fiscal dates are selected
        if (!selectedFiscalPeriod) return;

        try {
            setLoading(true);
            let url = `${API_BASE_URL}/api/service_payroll/tax/fetch-all/`;

            const params = new URLSearchParams();
            params.append('fiscal_start_year', selectedFiscalPeriod.start);
            params.append('fiscal_end_year', selectedFiscalPeriod.end);

            url += `?${params.toString()}`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRuns(data || []);
            } else {
                throw new Error('Failed to fetch payroll runs');
            }
        } catch (error) {
            showAlert('Failed to fetch payroll runs', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, selectedFiscalPeriod, showAlert]);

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
                setCompanies(data);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
            showAlert('Failed to fetch companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchFiscalYearSummary = async () => {
        if (!fiscalYearStart || !fiscalYearEnd) {
            showAlert('Please select both fiscal year start and end dates', 'warning');
            return;
        }

        try {
            setSubmitLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/tax/fiscal-year-summary/?fiscal_start_year=${fiscalYearStart}&fiscal_end_year=${fiscalYearEnd}`,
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
                setFiscalYearSummary(data);
                setShowFiscalSummaryModal(true);
            } else {
                throw new Error('Failed to fetch fiscal year summary');
            }
        } catch (error) {
            showAlert('Failed to fetch fiscal year summary', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const fetchPayrollRunSummary = async (payrollRunId) => {
        try {
            setSubmitLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/tax/${payrollRunId}/payroll-run-summary/`,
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
                setPayrollRunSummary(data);
                setSelectedPayrollRunForDetails(payrollRuns.find(run => run.id === payrollRunId));
                setShowPayrollRunSummaryModal(true);
            } else {
                throw new Error('Failed to fetch payroll run summary');
            }
        } catch (error) {
            showAlert('Failed to fetch payroll run summary', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const fetchEmployeesWithTax = async (payrollRunId) => {
        try {
            setSubmitLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/tax/employee-with-tax/?payroll_run_id=${payrollRunId}`,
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
                setEmployeesWithTax(data.employees || []);
                setSelectedPayrollRunForDetails(payrollRuns.find(run => run.id === payrollRunId));
                setShowEmployeesWithTaxModal(true);
            } else {
                throw new Error('Failed to fetch employees with tax');
            }
        } catch (error) {
            showAlert('Failed to fetch employees with tax', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const fetchEmployeeTaxDetails = async (payrollRunId, employeeId) => {
        try {
            setSubmitLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/tax/employee-tax-details/?payroll_run_id=${payrollRunId}&employee_id=${employeeId}`,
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
                setSelectedEmployeeTaxDetails(data);
                setShowEmployeeTaxDetailsModal(true);
            } else {
                throw new Error('Failed to fetch employee tax details');
            }
        } catch (error) {
            showAlert('Failed to fetch employee tax details', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleExport = async (format) => {
        if (!selectedCompany) {
            showAlert('Please select a company to export', 'warning');
            return;
        }

        try {
            setSubmitLoading(true);

            const params = new URLSearchParams();
            params.append('type', format);
            params.append('company', selectedCompany); // Add required company parameter

            if (fiscalYearStart) params.append('fiscal_start_year', fiscalYearStart);
            if (fiscalYearEnd) params.append('fiscal_end_year', fiscalYearEnd);
            if (selectedPayrollRun) params.append('payroll_run', selectedPayrollRun);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/tax/export-report/?${params.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;

                // Get filename from backend response headers
                const contentDisposition = response.headers.get('content-disposition');
                let filename = `tax_report_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.${format}`;

                if (contentDisposition && contentDisposition.indexOf('filename=') !== -1) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) {
                        filename = filenameMatch[1];
                    }
                }

                link.download = filename;

                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);

                showAlert(`Tax report exported successfully as ${format.toUpperCase()}`, 'success');
                setShowExportModal(false);
                setSelectedCompany(''); // Reset selection
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
                throw new Error(errorData.error || 'Failed to export tax report');
            }
        } catch (error) {
            showAlert(`Failed to export tax report: ${error.message}`, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    useEffect(() => {
        if (!permissionsLoading) {
            if (uiPermissions.canView) {
                if (selectedFiscalPeriod) {
                    // User has permissions and fiscal period is selected
                    setLoading(true);
                    fetchPayrollRuns();
                    fetchCompanies();
                } else {
                    // User has permissions but no fiscal period selected - show selection form
                    setLoading(false);
                }
            } else {
                // User has no permissions
                setLoading(false);
            }
        }
    }, [permissionsLoading, uiPermissions.canView, selectedFiscalPeriod, fetchPayrollRuns, fetchCompanies]);


    const handleFiscalPeriodSubmit = () => {
        if (!fiscalYearStart || !fiscalYearEnd) {
            showAlert('Please select both fiscal year start and end dates', 'warning');
            return;
        }

        setSelectedFiscalPeriod({
            start: fiscalYearStart,
            end: fiscalYearEnd
        });
        setShowFiscalSelection(false);
    };

    const handleReselectFiscalPeriod = () => {
        setSelectedFiscalPeriod(null);
        setShowFiscalSelection(true);
        setPayrollRuns([]);
    };

    // Add this computed value with your other useMemo hooks
    const filteredEmployeesWithTax = useMemo(() => {
        return employeesWithTax.filter(employee => {
            const matchesSearch = employeeSearchTerm === '' ||
                employee.employee_id?.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                employee.employee_name?.toLowerCase().includes(employeeSearchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [employeesWithTax, employeeSearchTerm]);

    const handleBackToEmployeesList = () => {
        setShowEmployeeTaxDetailsModal(false);
        setShowEmployeesWithTaxModal(true);
        // Don't clear the employeesWithTax data - keep it for back navigation
    };

    // Computed values
    const filteredPayrollRuns = useMemo(() => {
        return payrollRuns.filter(run => {
            const matchesSearch = searchTerm === '' ||
                run.run_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                run.company_name?.toLowerCase().includes(searchTerm.toLowerCase()); // Fix: use company_name instead of run.company?.name

            const matchesCompany = companyFilter === '' || run.company?.toString() === companyFilter; // Fix: use company_id

            return matchesSearch && matchesCompany;
        });
    }, [payrollRuns, searchTerm, companyFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredPayrollRuns.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPayrollRuns = filteredPayrollRuns.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, fiscalYearStart, fiscalYearEnd]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setFiscalYearStart('');
        setFiscalYearEnd('');
        setSelectedPayrollRun('');
        setCurrentPage(1);
    };

    // Calculate statistics
    const stats = useMemo(() => {
        const totalRuns = payrollRuns.length;
        const totalNetPay = payrollRuns.reduce((sum, run) => sum + (parseFloat(run.total_net_pay) || 0), 0);
        const totalEmployees = payrollRuns.reduce((sum, run) => sum + (parseInt(run.total_employees) || 0), 0);
        const avgNetPay = totalEmployees > 0 ? totalNetPay / totalEmployees : 0;

        return {
            totalRuns,
            totalNetPay,
            totalEmployees,
            avgNetPay
        };
    }, [payrollRuns]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Tax Management" />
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
                <PageTitle subName="Payroll Management" title="Tax Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading tax data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="tax-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Tax Management" />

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

                {showFiscalSelection ? (
                    // Fiscal Year Selection Card
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h4'}>Select Fiscal Year Period</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <div className="text-center mb-4">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-primary mb-3" />
                                        <h5>Select Fiscal Year Range</h5>
                                        <p className="text-muted">Choose the fiscal year period to view tax management data</p>
                                    </div>

                                    <Row className="justify-content-center">
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year Start Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={fiscalYearStart}
                                                    onChange={(e) => setFiscalYearStart(e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={4}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Fiscal Year End Date</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={fiscalYearEnd}
                                                    onChange={(e) => setFiscalYearEnd(e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <div className="text-center">
                                        <Button
                                            variant="primary"
                                            onClick={handleFiscalPeriodSubmit}
                                            disabled={!fiscalYearStart || !fiscalYearEnd}
                                        >
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                            Submit & View Data
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <>


                        {/* Selected Fiscal Period Info */}
                        <Row className="mb-3">
                            <Col xl={12}>
                                <Alert variant="info" className="d-flex justify-content-between align-items-center">
                                    <span>
                                        <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                                        Selected Fiscal Period: <strong>{selectedFiscalPeriod.start}</strong> to <strong>{selectedFiscalPeriod.end}</strong>
                                    </span>
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={handleReselectFiscalPeriod}
                                    >
                                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                        Reselect Period
                                    </Button>
                                </Alert>
                            </Col>
                        </Row>

                        {/* Stats Cards */}
                        <Row className="mb-4">
                            <Col md={3}>
                                <Card className="border-0 bg-primary bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-24 mb-2" />
                                        <h4 className="mb-1 text-primary">{stats.totalRuns}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Payroll Runs</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-success bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-success fs-24 mb-2" />
                                        <h4 className="mb-1 text-success">{stats.totalEmployees}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Employees</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-warning bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="text-warning fs-24 mb-2" />
                                        <h4 className="mb-1 text-warning">৳{formatCurrency(stats.totalNetPay)}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Net Pay</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-info bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:chart-square-broken" className="text-info fs-24 mb-2" />
                                        <h4 className="mb-1 text-info">৳{formatCurrency(stats.avgNetPay)}</h4>
                                        <p className="text-muted mb-0 fs-12">Avg Net Pay</p>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader className="border-bottom">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <CardTitle as={'h4'} className="mb-0">
                                                Tax Management
                                            </CardTitle>
                                            <div className="d-flex gap-2">
                                                <Button
                                                    variant="outline-info"
                                                    size="sm"
                                                    onClick={fetchFiscalYearSummary}
                                                    disabled={submitLoading || !fiscalYearStart || !fiscalYearEnd}
                                                >
                                                    <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                                    Fiscal Summary
                                                </Button>
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => setShowExportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    Export Report
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Search and Filters */}
                                        <Row className="g-3">
                                            <Col md={6}>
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
                                            </Col>
                                            <Col md={4}>
                                                <Form.Select
                                                    value={companyFilter}
                                                    onChange={(e) => setCompanyFilter(e.target.value)}
                                                >
                                                    <option value="">All Companies</option>
                                                    {companies.map(company => (
                                                        <option key={company.id} value={company.id}>
                                                            {company.name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                            <Col md={2}>
                                                <Button
                                                    variant="outline-secondary"
                                                    className="w-100"
                                                    onClick={clearFilters}
                                                    disabled={!searchTerm && !companyFilter && !fiscalYearStart && !fiscalYearEnd && !selectedPayrollRun}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear
                                                </Button>
                                            </Col>
                                        </Row>

                                        {/* Filter Summary */}
                                        {(searchTerm || companyFilter || fiscalYearStart || fiscalYearEnd || selectedPayrollRun) && (
                                            <div className="mt-3">
                                                <small className="text-muted">
                                                    Showing {filteredPayrollRuns.length} of {payrollRuns.length} payroll runs
                                                    {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                                    {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id.toString() === companyFilter)?.name}</span>}
                                                    {fiscalYearStart && <span className="ms-1">• Fiscal Start: {fiscalYearStart}</span>}
                                                    {fiscalYearEnd && <span className="ms-1">• Fiscal End: {fiscalYearEnd}</span>}
                                                </small>
                                            </div>
                                        )}
                                    </CardHeader>

                                    <CardBody className="p-0">
                                        {currentPayrollRuns.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:calculator-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Payroll Runs Found</h5>
                                                <p className="text-muted mb-3">
                                                    {filteredPayrollRuns.length === 0 && payrollRuns.length > 0
                                                        ? "Try adjusting your search or filter criteria"
                                                        : "No payroll runs available for tax management"
                                                    }
                                                </p>
                                                {filteredPayrollRuns.length === 0 && payrollRuns.length > 0 && (
                                                    <Button variant="outline-primary" onClick={clearFilters}>
                                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                        Clear Filters
                                                    </Button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th style={{ width: '50px' }}>#</th>
                                                            <th>Payroll Run</th>
                                                            <th>Company</th>
                                                            <th>Pay Period</th>
                                                            <th>Fiscal Year</th>
                                                            <th>Employees</th>
                                                            <th>Total Net Pay</th>
                                                            <th>Status</th>
                                                            <th style={{ width: '250px' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {currentPayrollRuns.map((run, idx) => (
                                                            <tr key={run.id}>
                                                                <td>{startIndex + idx + 1}</td>
                                                                <td>
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                                                                        </div>
                                                                        <div>
                                                                            <span className="text-dark fw-medium fs-15">
                                                                                {run.run_name}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <span className="fw-medium text-dark">
                                                                        {run.company_name || 'N/A'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className="text-muted">
                                                                        {run.pay_period_name || 'N/A'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        <small className="text-muted">
                                                                            {run.fiscal_start_year && run.fiscal_end_year
                                                                                ? `${run.fiscal_start_year} to ${run.fiscal_end_year}`
                                                                                : 'N/A'
                                                                            }
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Badge bg="info" className="fs-12">
                                                                        {run.total_employees || 0}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <span className="fw-medium text-dark">
                                                                        ৳{formatCurrency(run.total_net_pay || 0)}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <Badge
                                                                        bg={run.status === 'PAID' ? 'success' : run.status === 'APPROVED' ? 'info' : 'warning'}
                                                                        className="fs-12"
                                                                    >
                                                                        {run.status || 'Unknown'}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                        <Button
                                                                            variant="soft-info"
                                                                            size="sm"
                                                                            onClick={() => fetchPayrollRunSummary(run.id)}
                                                                            className="d-flex align-items-center"
                                                                            title="View tax summary"
                                                                            disabled={submitLoading}
                                                                        >
                                                                            <IconifyIcon icon="solar:chart-square-broken" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="soft-primary"
                                                                            size="sm"
                                                                            onClick={() => fetchEmployeesWithTax(run.id)}
                                                                            className="d-flex align-items-center"
                                                                            title="View employees with tax"
                                                                            disabled={submitLoading}
                                                                        >
                                                                            <IconifyIcon icon="solar:users-group-two-rounded-broken" />
                                                                        </Button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </CardBody>

                                    {/* Pagination */}
                                    {totalPages > 1 && (
                                        <CardFooter>
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div className="text-muted">
                                                    Showing {startIndex + 1} to {Math.min(endIndex, filteredPayrollRuns.length)} of {filteredPayrollRuns.length} payroll runs
                                                </div>
                                                <nav aria-label="Page navigation">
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

                    </>

                )}


                {/* Fiscal Year Summary Modal */}
                <Modal show={showFiscalSummaryModal} onHide={() => setShowFiscalSummaryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                            Fiscal Year Tax Summary
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {fiscalYearSummary && (
                            <div>
                                <div className="row mb-4">
                                    <div className="col-md-6">
                                        <div className="bg-primary bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                            <h4 className="text-primary mb-1">৳{formatCurrency(fiscalYearSummary.total_net_salary)}</h4>
                                            <p className="text-muted mb-0">Total Net Salary</p>
                                        </div>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                                            <h4 className="text-warning mb-1">৳{formatCurrency(fiscalYearSummary.total_tax_deducted)}</h4>
                                            <p className="text-muted mb-0">Total Tax Deducted</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="row mb-4">
                                    <div className="col-md-6">
                                        <div className="bg-info bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:documents-broken" className="text-info fs-24 mb-2" />
                                            <h4 className="text-info mb-1">{fiscalYearSummary.payroll_runs_count}</h4>
                                            <p className="text-muted mb-0">Payroll Runs</p>
                                        </div>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="bg-success bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:calendar-broken" className="text-success fs-24 mb-2" />
                                            <h4 className="text-success mb-1">
                                                {fiscalYearSummary.fiscal_year.start_date} to {fiscalYearSummary.fiscal_year.end_date}
                                            </h4>
                                            <p className="text-muted mb-0">Fiscal Period</p>
                                        </div>
                                    </div>
                                </div>

                                <h6 className="mb-3">Payroll Runs Summary</h6>
                                <div className="table-responsive">
                                    <table className="table table-sm">
                                        <thead className="bg-light">
                                            <tr>
                                                <th>Payroll Run</th>
                                                <th>Pay Period</th>
                                                <th>Employees</th>
                                                <th>Net Salary</th>
                                                <th>Tax Deducted</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {fiscalYearSummary.payroll_runs?.map(run => (
                                                <tr key={run.id}>
                                                    <td>{run.run_name}</td>
                                                    <td>{run.pay_period}</td>
                                                    <td>{run.employees_count}</td>
                                                    <td>৳{formatCurrency(run.total_net_salary)}</td>
                                                    <td>৳{formatCurrency(run.total_tax_deducted)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowFiscalSummaryModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Payroll Run Summary Modal */}
                <Modal show={showPayrollRunSummaryModal} onHide={() => setShowPayrollRunSummaryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                            Payroll Run Tax Summary
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {payrollRunSummary && (
                            <div>
                                <div className="bg-light rounded p-3 mb-4">
                                    <h6 className="mb-2">Payroll Run Details</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted">Run Name:</small>
                                            <div className="fw-medium">{payrollRunSummary.payroll_run.run_name}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted">Company:</small>
                                            <div className="fw-medium">{payrollRunSummary.payroll_run.company}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted">Pay Period:</small>
                                            <div className="fw-medium">{payrollRunSummary.payroll_run.pay_period}</div>
                                        </div>
                                        <div className="col-md-6 mt-2">
                                            <small className="text-muted">Employees:</small>
                                            <div className="fw-medium">{payrollRunSummary.employees_count}</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="col-md-6">
                                        <div className="bg-primary bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                            <h4 className="text-primary mb-1">৳{formatCurrency(payrollRunSummary.total_net_salary)}</h4>
                                            <p className="text-muted mb-0">Total Net Salary</p>
                                        </div>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                                            <h4 className="text-warning mb-1">৳{formatCurrency(payrollRunSummary.total_tax_deducted)}</h4>
                                            <p className="text-muted mb-0">Total Tax Deducted</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowPayrollRunSummaryModal(false)}>
                            Close
                        </Button>
                        {selectedPayrollRunForDetails && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowPayrollRunSummaryModal(false);
                                    fetchEmployeesWithTax(selectedPayrollRunForDetails.id);
                                }}
                            >
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                View Employees
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Employees with Tax Modal */}
                <Modal show={showEmployeesWithTaxModal} onHide={() => setShowEmployeesWithTaxModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                            Employees with Tax Deductions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {employeesWithTax.length > 0 ? (
                            <div>
                                {/* Search Bar */}
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by Employee ID or Name..."
                                                value={employeeSearchTerm}
                                                onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={6}>
                                        <small className="text-muted">
                                            Showing {filteredEmployeesWithTax.length} of {employeesWithTax.length} employees with tax deductions
                                        </small>
                                    </Col>
                                </Row>

                                <div className="table-responsive">
                                    <table className="table table-sm">
                                        <thead className="bg-light">
                                            <tr>
                                                <th>Employee ID</th>
                                                <th>Employee Name</th>
                                                <th>Net Salary</th>
                                                <th>Tax Deducted</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredEmployeesWithTax.map(employee => (
                                                <tr key={employee.employee_id}>
                                                    <td>{employee.employee_id}</td>
                                                    <td>{employee.employee_name}</td>
                                                    <td>৳{formatCurrency(employee.net_salary)}</td>
                                                    <td>৳{formatCurrency(employee.total_tax_deducted)}</td>
                                                    <td>
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={() => {
                                                                setShowEmployeesWithTaxModal(false);
                                                                fetchEmployeeTaxDetails(selectedPayrollRunForDetails?.id, employee.employee_id);
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:eye-broken" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {filteredEmployeesWithTax.length === 0 && employeeSearchTerm && (
                                    <div className="text-center py-4">
                                        <IconifyIcon icon="solar:magnifer-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No employees found</h5>
                                        <p className="text-muted">Try adjusting your search criteria</p>
                                        <Button variant="outline-secondary" onClick={() => setEmployeeSearchTerm('')}>
                                            Clear Search
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">No employees with tax deductions found</h5>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEmployeesWithTaxModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Employee Tax Details Modal */}
                <Modal show={showEmployeeTaxDetailsModal} onHide={() => setShowEmployeeTaxDetailsModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Employee Tax Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedEmployeeTaxDetails && (
                            <div>
                                <div className="bg-light rounded p-3 mb-4">
                                    <h6 className="mb-2">Employee Information</h6>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <small className="text-muted">Employee ID:</small>
                                            <div className="fw-medium">{selectedEmployeeTaxDetails.employee.employee_id}</div>
                                        </div>
                                        <div className="col-md-6">
                                            <small className="text-muted">Employee Name:</small>
                                            <div className="fw-medium">{selectedEmployeeTaxDetails.employee.name}</div>
                                        </div>
                                        <div className="col-md-12 mt-2">
                                            <small className="text-muted">Net Salary:</small>
                                            <div className="fw-medium">৳{formatCurrency(selectedEmployeeTaxDetails.net_salary)}</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="row mb-4">
                                    <div className="col-md-12">
                                        <div className="bg-warning bg-opacity-10 rounded p-3 text-center">
                                            <IconifyIcon icon="solar:calculator-broken" className="text-warning fs-24 mb-2" />
                                            <h4 className="text-warning mb-1">৳{formatCurrency(selectedEmployeeTaxDetails.tax_summary.total_tax_deducted)}</h4>
                                            <p className="text-muted mb-0">Total Tax Deducted</p>
                                        </div>
                                    </div>
                                </div>

                                {selectedEmployeeTaxDetails.tax_summary.tax_breakdown && Object.keys(selectedEmployeeTaxDetails.tax_summary.tax_breakdown).length > 0 && (
                                    <div className="mb-4">
                                        <h6 className="mb-3">Tax Breakdown</h6>
                                        <div className="table-responsive">
                                            <table className="table table-sm">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Tax Type</th>
                                                        <th>Amount</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {Object.entries(selectedEmployeeTaxDetails.tax_summary.tax_breakdown).map(([taxType, amount]) => (
                                                        <tr key={taxType}>
                                                            <td>{taxType}</td>
                                                            <td>৳{formatCurrency(amount)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {selectedEmployeeTaxDetails.detailed_tax_information && selectedEmployeeTaxDetails.detailed_tax_information.length > 0 && (
                                    <div>
                                        <h6 className="mb-3">Detailed Tax Information</h6>
                                        <div className="table-responsive">
                                            <table className="table table-sm table-striped">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th>Tax Type</th>
                                                        <th>Description</th>
                                                        <th>Amount</th>
                                                        <th>Formula</th>
                                                        <th>Explanation</th>
                                                        <th>Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedEmployeeTaxDetails.detailed_tax_information.map((taxInfo, index) => (
                                                        <tr key={index}>
                                                            <td>
                                                                <Badge bg="info" className="fs-12">
                                                                    {taxInfo.line_item_type}
                                                                </Badge>
                                                            </td>
                                                            <td>{taxInfo.description}</td>
                                                            <td className="fw-medium">৳{formatCurrency(taxInfo.amount)}</td>
                                                            <td>
                                                                <code className="fs-12">{taxInfo.formula}</code>
                                                            </td>
                                                            <td>
                                                                <small className="text-muted">{taxInfo.explanation}</small>
                                                            </td>
                                                            <td>
                                                                <small className="text-muted">
                                                                    {new Date(taxInfo.created_at).toLocaleDateString()}
                                                                </small>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="outline-secondary" onClick={handleBackToEmployeesList}>
                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                            Back to Employee List
                        </Button>
                        <Button variant="secondary" onClick={() => setShowEmployeeTaxDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Export Modal */}
                <Modal show={showExportModal} onHide={() => setShowExportModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-broken" className="me-2" />
                            Export Tax Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-primary mb-3" />
                            <h5>Export Tax Report</h5>
                            <p className="text-muted">
                                Select company and export format to generate tax report.
                            </p>
                        </div>

                        {/* Company Selection */}
                        <Form.Group className="mb-3">
                            <Form.Label>Select Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={selectedCompany}
                                onChange={(e) => setSelectedCompany(e.target.value)}
                                required
                            >
                                <option value="">Choose Company...</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {selectedCompany && (
                            <div className="d-flex gap-3 justify-content-center">
                                <Button
                                    variant="outline-danger"
                                    onClick={() => handleExport('pdf')}
                                    disabled={submitLoading}
                                    className="d-flex align-items-center"
                                >
                                    <IconifyIcon icon="solar:file-text-broken" className="me-2" />
                                    Export as PDF
                                </Button>

                                {uiPermissions.canExportExcel && (
                                    <Button
                                        variant="outline-success"
                                        onClick={() => handleExport('excel')}
                                        disabled={submitLoading}
                                        className="d-flex align-items-center"
                                    >
                                        <IconifyIcon icon="solar:file-download-broken" className="me-2" />
                                        Export as Excel
                                    </Button>
                                )}
                            </div>
                        )}

                        {!uiPermissions.canExportExcel && (
                            <div className="mt-3">
                                <small className="text-muted">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    Excel export requires additional permissions. Contact your administrator.
                                </small>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setShowExportModal(false);
                                setSelectedCompany('');
                            }}
                            disabled={submitLoading}
                        >
                            Cancel
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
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

export default TaxManagementPage;