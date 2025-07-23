'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Nav, Table, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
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

const LoanAnalyticsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('portfolio');
    const [analyticsData, setAnalyticsData] = useState({
        portfolioSummary: {},
        disbursementTrend: [],
        repaymentPerformance: {},
        loanTypeAnalysis: [],
        overduePayments: [],
        monthlyCollections: []
    });
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [showEmployeeFilterDropdown, setShowEmployeeFilterDropdown] = useState(false);
    const [employeeFilterSearchTerm, setEmployeeFilterSearchTerm] = useState('');
    const [filters, setFilters] = useState({
        companyId: '',
        months: 12,
        daysOverdue: 30,
        employeeId: ''
    });
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-analytics', [
        'view', 'analysis'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAnalysis: hasPermission('analysis'),
        isReadOnly: hasPermission('view') && !hasPermission('analysis'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchPortfolioSummary = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/portfolio-summary/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, portfolioSummary: data }));
            }
        } catch (error) {
            // console.error('Error fetching portfolio summary:', error);
        }
    }, [filters.companyId, filters.employeeId, API_BASE_URL, API_TOKEN]);

    const fetchDisbursementTrend = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);
            params.append('months', filters.months.toString());

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/disbursement-trend/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, disbursementTrend: data.trend_data || [] }));
            }
        } catch (error) {
            // console.error('Error fetching disbursement trend:', error);
        }
    }, [filters.companyId, filters.employeeId, filters.months, API_BASE_URL, API_TOKEN]);

    const fetchRepaymentPerformance = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/repayment-performance/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, repaymentPerformance: data }));
            }
        } catch (error) {
            // console.error('Error fetching repayment performance:', error);
        }
    }, [filters.companyId, filters.employeeId, API_BASE_URL, API_TOKEN]);

    const fetchLoanTypeAnalysis = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/loan-type-analysis/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, loanTypeAnalysis: data }));
            }
        } catch (error) {
            // console.error('Error fetching loan type analysis:', error);
        }
    }, [filters.companyId, filters.employeeId, API_BASE_URL, API_TOKEN]);

    const fetchOverduePayments = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            params.append('days_overdue', filters.daysOverdue.toString());
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/overdue-payments/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, overduePayments: data.overdue_loans || [] }));
            }
        } catch (error) {
            // console.error('Error fetching overdue payments:', error);
        }
    }, [filters.daysOverdue, filters.employeeId, API_BASE_URL, API_TOKEN]);

    const fetchMonthlyCollections = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);
            params.append('months', filters.months.toString());

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/monthly-collections/?${params}`,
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
                setAnalyticsData(prev => ({ ...prev, monthlyCollections: data.collections_data || [] }));
            }
        } catch (error) {
            // console.error('Error fetching monthly collections:', error);
        }
    }, [filters.companyId, filters.employeeId, filters.months, API_BASE_URL, API_TOKEN]);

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

    const fetchAllAnalytics = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchPortfolioSummary(),
                fetchDisbursementTrend(),
                fetchRepaymentPerformance(),
                fetchLoanTypeAnalysis(),
                fetchOverduePayments(),
                fetchMonthlyCollections()
            ]);
        } catch (error) {
            // console.error('Error fetching analytics:', error);
            showAlert('Failed to fetch analytics data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchPortfolioSummary, fetchDisbursementTrend, fetchRepaymentPerformance, fetchLoanTypeAnalysis, fetchOverduePayments, fetchMonthlyCollections, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchEmployees();
            fetchAllAnalytics();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchAllAnalytics]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.position-relative')) {
                setShowEmployeeFilterDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const filteredEmployees = useMemo(() => {
        if (!filters.companyId) {
            return employees; // Show all employees if no company selected
        }
        // Use employee_company field which matches the company ID
        return employees.filter(employee => employee.employee_company?.toString() === filters.companyId.toString());
    }, [employees, filters.companyId]);


    useEffect(() => {
        // Clear employee selection and search term when company changes
        if (filters.companyId && filters.employeeId) {
            // Check if selected employee still belongs to the new company
            const employeeInCompany = filteredEmployees.find(emp => emp.employee_id === filters.employeeId);
            if (!employeeInCompany) {
                setFilters(prev => ({ ...prev, employeeId: '' }));
                setEmployeeFilterSearchTerm('');
            }
        }
    }, [filters.companyId, filteredEmployees, filters.employeeId]);

    // ==================== HELPER FUNCTIONS ====================

    const getEmployeeNameForFilter = (employeeId) => {
        const employee = filteredEmployees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    const handleEmployeeSelectForFilter = (employeeId) => {
        setFilters(prev => ({ ...prev, employeeId }));
        setEmployeeFilterSearchTerm('');
        setShowEmployeeFilterDropdown(false);
    };

    const getFilteredEmployeesForFilter = (searchTerm) => {
        if (!searchTerm.trim()) return filteredEmployees;
        const searchLower = searchTerm.toLowerCase();
        return filteredEmployees.filter(employee =>
            employee.employee_full_name?.toLowerCase().includes(searchLower) ||
            employee.employee_id?.toLowerCase().includes(searchLower) ||
            employee.employee_first_name?.toLowerCase().includes(searchLower) ||
            employee.employee_last_name?.toLowerCase().includes(searchLower)
        );
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const formatPercentage = (value) => {
        return `${parseFloat(value || 0).toFixed(2)}%`;
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === 'companyId') {
            setFilters(prev => ({
                ...prev,
                [name]: value,
                employeeId: '' // Reset employee when company changes
            }));
            setEmployeeFilterSearchTerm(''); // Clear search term
        } else {
            setFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const applyFilters = () => {
        fetchAllAnalytics();
    };

    const clearFilters = () => {
        setFilters({
            companyId: '',
            months: 12,
            daysOverdue: 30,
            employeeId: ''
        });
        setEmployeeFilterSearchTerm('');
        fetchAllAnalytics();
    };

    // Chart configurations
    const chartOptions = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: false,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
            },
        },
    };

    const disbursementChartData = {
        labels: analyticsData.disbursementTrend.map(item => item.month || ''),
        datasets: [
            {
                label: 'Total Amount',
                data: analyticsData.disbursementTrend.map(item => item.total_amount || 0),
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
            },
            {
                label: 'Loan Count',
                data: analyticsData.disbursementTrend.map(item => item.loan_count || 0),
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
            },
        ],
    };

    const collectionsChartData = {
        labels: analyticsData.monthlyCollections.map(item => item.month || ''),
        datasets: [
            {
                label: 'Collections',
                data: analyticsData.monthlyCollections.map(item => item.total_collections || 0),
                backgroundColor: 'rgba(54, 162, 235, 0.8)',
            },
        ],
    };

    const loanTypePieData = {
        labels: analyticsData.loanTypeAnalysis.map(item => item.loan_type_name || ''),
        datasets: [
            {
                label: 'Total Loans',
                data: analyticsData.loanTypeAnalysis.map(item => item.total_loans || 0),
                backgroundColor: [
                    'rgba(255, 99, 132, 0.8)',
                    'rgba(54, 162, 235, 0.8)',
                    'rgba(255, 205, 86, 0.8)',
                    'rgba(75, 192, 192, 0.8)',
                    'rgba(153, 102, 255, 0.8)',
                    'rgba(255, 159, 64, 0.8)',
                ],
            },
        ],
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Loan Analytics Dashboard" />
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
                <PageTitle subName="Loan Management" title="Loan Analytics Dashboard" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading analytics data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="loan-analytics" requiredAction="view">
            <>
                <PageTitle subName="Loan Management" title="Loan Analytics Dashboard" />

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
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">Analytics Filters</CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3">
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
                                            <Form.Label>Months</Form.Label>
                                            <Form.Select
                                                name="months"
                                                value={filters.months}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="6">6 Months</option>
                                                <option value="12">12 Months</option>
                                                <option value="24">24 Months</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Days Overdue</Form.Label>
                                            <Form.Select
                                                name="daysOverdue"
                                                value={filters.daysOverdue}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="15">15 Days</option>
                                                <option value="30">30 Days</option>
                                                <option value="60">60 Days</option>
                                                <option value="90">90 Days</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Employee</Form.Label>
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder={filters.companyId ? "Search employee..." : "Select company first..."}
                                                        value={filters.employeeId ? getEmployeeNameForFilter(filters.employeeId) : employeeFilterSearchTerm}
                                                        onChange={(e) => {
                                                            setEmployeeFilterSearchTerm(e.target.value);
                                                            if (filters.employeeId) {
                                                                setFilters(prev => ({ ...prev, employeeId: '' }));
                                                            }
                                                        }}
                                                        onFocus={() => setShowEmployeeFilterDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowEmployeeFilterDropdown(false), 200)}
                                                        disabled={!filters.companyId} // Disable if no company selected
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showEmployeeFilterDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            {!filters.companyId ? (
                                                                <div className="py-2 px-3 text-muted">
                                                                    <em>Please select a company first</em>
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    {getFilteredEmployeesForFilter(employeeFilterSearchTerm).map(employee => (
                                                                        <div
                                                                            key={employee.employee_id}
                                                                            className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                            onClick={() => handleEmployeeSelectForFilter(employee.employee_id)}
                                                                        >
                                                                            <div className="fw-medium">{employee.employee_full_name}</div>
                                                                            <small className="text-muted">ID: {employee.employee_id} • {employee.employee_company_name}</small>
                                                                        </div>
                                                                    ))}
                                                                    {getFilteredEmployeesForFilter(employeeFilterSearchTerm).length === 0 && (
                                                                        <div className="py-2 px-3 text-muted">
                                                                            <em>No employees found in selected company</em>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            {filters.companyId && filteredEmployees.length === 0 && (
                                                <Form.Text className="text-muted">
                                                    No employees found for the selected company.
                                                </Form.Text>
                                            )}
                                            {filters.companyId && filteredEmployees.length > 0 && (
                                                <Form.Text className="text-muted">
                                                    {filteredEmployees.length} employee(s) available in {companies.find(c => c.id?.toString() === filters.companyId?.toString())?.name}
                                                </Form.Text>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <div className="mt-3 d-flex gap-2">
                                    <Button variant="primary" onClick={applyFilters}>
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Apply Filters
                                    </Button>
                                    <Button
                                        variant="outline-secondary"
                                        onClick={clearFilters}
                                        disabled={!filters.companyId && !filters.employeeId && filters.months === 12 && filters.daysOverdue === 30}
                                    >
                                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                        Clear Filters
                                    </Button>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* {(filters.companyId || filters.employeeId || filters.months !== 12 || filters.daysOverdue !== 30) && (
                    <Row className="mb-4">
                        <Col xl={12}>
                            <div className="p-3 bg-light rounded">
                                <h6 className="mb-2">Active Filters:</h6>
                                <div className="d-flex flex-wrap gap-2">
                                    {filters.companyId && (
                                        <Badge bg="primary">
                                            Company: {companies.find(c => c.id?.toString() === filters.companyId?.toString())?.name}
                                        </Badge>
                                    )}
                                    {filters.employeeId && (
                                        <Badge bg="info">
                                            Employee: {(() => {
                                                const employee = employees.find(emp => emp.employee_id === filters.employeeId);
                                                return employee ? `${employee.employee_full_name} (${employee.employee_id})` : filters.employeeId;
                                            })()}
                                        </Badge>
                                    )}
                                    {filters.months !== 12 && (
                                        <Badge bg="secondary">
                                            Period: {filters.months} months
                                        </Badge>
                                    )}
                                    {filters.daysOverdue !== 30 && (
                                        <Badge bg="warning">
                                            Overdue: {filters.daysOverdue}+ days
                                        </Badge>
                                    )}
                                </div>
                                {filters.companyId && (
                                    <small className="text-muted d-block mt-2">
                                        Showing data for {filteredEmployees.length} employee(s) in {companies.find(c => c.id?.toString() === filters.companyId?.toString())?.name}
                                    </small>
                                )}
                            </div>
                        </Col>
                    </Row>
                )} */}

                {/* Tab Navigation */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">
                                <Nav variant="tabs" className="nav-bordered">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'portfolio'}
                                            onClick={() => setActiveTab('portfolio')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:chart-broken" className="me-1" />
                                            Portfolio Overview
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'trends'}
                                            onClick={() => setActiveTab('trends')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:graph-broken" className="me-1" />
                                            Trends & Performance
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'overdue'}
                                            onClick={() => setActiveTab('overdue')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                            Overdue Analysis
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Portfolio Overview Tab */}
                {activeTab === 'portfolio' && (
                    <>
                        {/* Portfolio Summary Cards */}
                        <Row className="mb-4">
                            <Col md={3}>
                                <Card className="border-0 bg-primary bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-24 mb-2" />
                                        <h4 className="mb-1 text-primary">{analyticsData.portfolioSummary.total_loans || 0}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Loans</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-success bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                                        <h4 className="mb-1 text-success">৳{formatCurrency(analyticsData.portfolioSummary.total_disbursed || 0)}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Disbursed</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-warning bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:card-broken" className="text-warning fs-24 mb-2" />
                                        <h4 className="mb-1 text-warning">৳{formatCurrency(analyticsData.portfolioSummary.total_outstanding || 0)}</h4>
                                        <p className="text-muted mb-0 fs-12">Outstanding</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-info bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:graph-up-broken" className="text-info fs-24 mb-2" />
                                        <h4 className="mb-1 text-info">{formatPercentage(analyticsData.portfolioSummary.collection_rate)}</h4>
                                        <p className="text-muted mb-0 fs-12">Collection Rate</p>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>

                        {/* Loan Type Analysis */}
                        <Row className="mb-4">
                            <Col lg={6}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h5'}>Loan Type Distribution</CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        <div style={{ height: '300px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                            <Pie data={loanTypePieData} options={{ maintainAspectRatio: false }} />
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col lg={6}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle as={'h5'}>Loan Type Performance</CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        <div className="table-responsive">
                                            <Table striped>
                                                <thead>
                                                    <tr>
                                                        <th>Loan Type</th>
                                                        <th>Total Loans</th>
                                                        <th>Disbursed</th>
                                                        <th>Completion Rate</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {analyticsData.loanTypeAnalysis.map((loanType, index) => (
                                                        <tr key={index}>
                                                            <td>{loanType.loan_type_name}</td>
                                                            <td>{loanType.total_loans}</td>
                                                            <td>৳{formatCurrency(loanType.total_disbursed)}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <ProgressBar
                                                                        now={loanType.completion_rate}
                                                                        style={{ width: '60px', height: '8px' }}
                                                                        className="me-2"
                                                                    />
                                                                    <span className="fs-12">{formatPercentage(loanType.completion_rate)}</span>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </>
                )}

                {/* Trends & Performance Tab */}
                {activeTab === 'trends' && (
                    <Row className="mb-4">
                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Disbursement Trend</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <div style={{ height: '300px' }}>
                                        <Line data={disbursementChartData} options={{ ...chartOptions, maintainAspectRatio: false }} />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Monthly Collections</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <div style={{ height: '300px' }}>
                                        <Bar data={collectionsChartData} options={{ ...chartOptions, maintainAspectRatio: false }} />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Overdue Analysis Tab */}
                {activeTab === 'overdue' && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Overdue Payments ({filters.daysOverdue}+ days)</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {analyticsData.overduePayments.length > 0 ? (
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Employee</th>
                                                        <th>Loan Type</th>
                                                        <th>Amount</th>
                                                        <th>Days Overdue</th>
                                                        <th>Expected Date</th>
                                                        <th>Remaining Balance</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {analyticsData.overduePayments.map((payment, index) => (
                                                        <tr key={index}>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{payment.employee_name}</div>
                                                                    <small className="text-muted">{payment.employee_id}</small>
                                                                </div>
                                                            </td>
                                                            <td>{payment.loan_type}</td>
                                                            <td>৳{formatCurrency(payment.installment_amount)}</td>
                                                            <td>
                                                                <Badge bg="danger">
                                                                    {payment.days_overdue} days
                                                                </Badge>
                                                            </td>
                                                            <td>{new Date(payment.expected_payment_date).toLocaleDateString()}</td>
                                                            <td>৳{formatCurrency(payment.remaining_balance)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    ) : (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                                            <h5 className="text-muted">No Overdue Payments</h5>
                                            <p className="text-muted">All loan repayments are on track!</p>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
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

export default LoanAnalyticsPage;