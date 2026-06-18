'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Nav, Table, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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

const LoanAnalyticsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Searchable Employee Dropdown Component
    const SearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        disabled = false,
        name = "employeeId",
        companyId = null
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);
        const dropdownRef = useRef(null);

        // Filter employees based on company
        const filteredEmployees = useMemo(() => {
            if (!companyId) return employees;
            return employees.filter(emp => emp.employee_company?.toString() === companyId.toString());
        }, [employees, companyId]);

        useEffect(() => {
            if (value) {
                const employee = filteredEmployees.find(emp => emp.employee_id === value);
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, filteredEmployees]);

        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }, []);

        const searchFilteredEmployees = useMemo(() => {
            if (!searchTerm) return filteredEmployees;
            const searchLower = searchTerm.toLowerCase();
            return filteredEmployees.filter(employee =>
                employee.employee_full_name?.toLowerCase().includes(searchLower) ||
                employee.employee_id?.toLowerCase().includes(searchLower) ||
                employee.employee_first_name?.toLowerCase().includes(searchLower) ||
                employee.employee_last_name?.toLowerCase().includes(searchLower)
            );
        }, [filteredEmployees, searchTerm]);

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

        const handleClear = (e) => {
            e.stopPropagation();
            setSelectedEmployee(null);
            onChange({
                target: {
                    name: name,
                    value: ''
                }
            });
            setSearchTerm('');
        };

        return (
            <div className="position-relative" ref={dropdownRef}>
                <div
                    className={`form-control d-flex align-items-center justify-content-between ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee
                            ? `${selectedEmployee.employee_full_name} (${selectedEmployee.employee_id})`
                            : placeholder
                        }
                    </span>
                    <div className="d-flex align-items-center gap-1">
                        {selectedEmployee && !disabled && (
                            <span
                                onClick={handleClear}
                                style={{ cursor: 'pointer', padding: '2px' }}
                                className="text-muted"
                                title="Clear selection"
                            >
                                <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                            </span>
                        )}
                        <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                    </div>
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
                            maxHeight: '300px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2 sticky-top">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        {!companyId ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                <em>Please select a company first</em>
                            </div>
                        ) : searchFilteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No employees found
                            </div>
                        ) : (
                            searchFilteredEmployees.map(employee => (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className="dropdown-item"
                                    onClick={() => handleSelect(employee)}
                                >
                                    <div className="fw-medium">{employee.employee_full_name}</div>
                                    <small className="text-muted">
                                        ID: {employee.employee_id} • {employee.employee_company_name}
                                    </small>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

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
    const [employeeLoanSummary, setEmployeeLoanSummary] = useState(null);
    const [isViewingIndividualEmployee, setIsViewingIndividualEmployee] = useState(false);
    const [individualEmployeeData, setIndividualEmployeeData] = useState(null);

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

    const fetchEmployeeLoanSummary = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/employee-summary/?${params}`,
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
                setEmployeeLoanSummary(data);

                // If viewing individual employee, store the data
                if (filters.employeeId) {
                    setIndividualEmployeeData(data);
                    setIsViewingIndividualEmployee(true);
                } else {
                    setIsViewingIndividualEmployee(false);
                    setIndividualEmployeeData(null);
                }
            }
        } catch (error) {
            // console.error('Error fetching employee loan summary:', error);
        }
    }, [filters.companyId, filters.employeeId, API_BASE_URL, API_TOKEN]);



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
                fetchMonthlyCollections(),
                fetchEmployeeLoanSummary()
            ]);
        } catch (error) {
            // console.error('Error fetching analytics:', error);
            showAlert('Failed to fetch analytics data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchPortfolioSummary, fetchDisbursementTrend, fetchRepaymentPerformance, fetchLoanTypeAnalysis, fetchOverduePayments, fetchMonthlyCollections, fetchEmployeeLoanSummary, showAlert]);


    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchEmployees();
            fetchAllAnalytics();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchAllAnalytics]);

    const filteredEmployees = useMemo(() => {
        if (!filters.companyId) {
            return employees; // Show all employees if no company selected
        }
        // Use employee_company field which matches the company ID
        return employees.filter(employee => employee.employee_company?.toString() === filters.companyId.toString());
    }, [employees, filters.companyId]);

    const clearEmployeeFilter = () => {
        setFilters(prev => ({ ...prev, employeeId: '' }));
        fetchEmployeeLoanSummary();
    };

    const viewIndividualEmployee = async (employeeId) => {
        try {
            const params = new URLSearchParams();
            if (filters.companyId) params.append('company_id', filters.companyId);
            params.append('employee_id', employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/analytics/employee-summary/?${params}`,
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
                setIndividualEmployeeData(data);
                setIsViewingIndividualEmployee(true);
                setFilters(prev => ({ ...prev, employeeId }));
            }
        } catch (error) {
            console.error('Error fetching individual employee data:', error);
            showAlert('Failed to fetch employee details', 'danger');
        }
    };

    // 4. Add function to go back to all employees view
    const goBackToAllEmployees = () => {
        setIsViewingIndividualEmployee(false);
        setIndividualEmployeeData(null);
        setFilters(prev => ({ ...prev, employeeId: '' }));
        fetchEmployeeLoanSummary();
    };


    useEffect(() => {
        // Clear employee selection and search term when company changes
        if (filters.companyId && filters.employeeId) {
            // Check if selected employee still belongs to the new company
            const employeeInCompany = filteredEmployees.find(emp => emp.employee_id === filters.employeeId);
            if (!employeeInCompany) {
                setFilters(prev => ({ ...prev, employeeId: '' }));
            }
        }
    }, [filters.companyId, filteredEmployees, filters.employeeId]);

    // ==================== HELPER FUNCTIONS ====================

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
            // Reset employee view
            setIsViewingIndividualEmployee(false);
            setIndividualEmployeeData(null);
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
        setIsViewingIndividualEmployee(false);
        setIndividualEmployeeData(null);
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
                                    <Col md={2}>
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
                                    <Col md={2}>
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
                                            <SearchableEmployeeDropdown
                                                employees={employees}
                                                value={filters.employeeId}
                                                onChange={(e) => {
                                                    const employeeId = e.target.value;
                                                    setFilters(prev => ({ ...prev, employeeId }));

                                                    // If employee is selected, view individual employee
                                                    if (employeeId) {
                                                        viewIndividualEmployee(employeeId);
                                                    } else {
                                                        // If cleared, go back to all employees
                                                        goBackToAllEmployees();
                                                    }
                                                }}
                                                placeholder={filters.companyId ? "Search employee..." : "Select company first..."}
                                                disabled={!filters.companyId}
                                                name="employeeId"
                                                companyId={filters.companyId}
                                            />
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
                                    <Col md={2} className='d-flex flex-wrap align-content-center justify-content-start'>
                                        <AppButton
                                            variant="outline-secondary"
                                            onClick={clearFilters}
                                            disabled={!filters.companyId && !filters.employeeId && filters.months === 12 && filters.daysOverdue === 30}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear Filters
                                        </AppButton>
                                    </Col>
                                </Row>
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
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'employee-summary'}
                                            onClick={() => setActiveTab('employee-summary')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
                                            Employee Summary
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


                {/* Employee Summary Tab */}
                {activeTab === 'employee-summary' && (
                    <>
                        {employeeLoanSummary && (
                            <>
                                {/* Back Button (show when viewing individual employee) */}
                                {isViewingIndividualEmployee && (
                                    <Row className="mb-3">
                                        <Col xl={12}>
                                            <AppButton
                                                variant="outline-secondary"
                                                onClick={goBackToAllEmployees}
                                                className="d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:arrow-left-broken" className="me-2" />
                                                Back to All Employees
                                            </AppButton>
                                        </Col>
                                    </Row>
                                )}

                                {/* Overall Summary Cards (only show when viewing all employees) */}
                                {!isViewingIndividualEmployee && employeeLoanSummary.summary && (
                                    <Row className="mb-4">
                                        <Col md={3}>
                                            <Card className="border-0 bg-primary bg-opacity-10">
                                                <CardBody className="text-center">
                                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-24 mb-2" />
                                                    <h4 className="mb-1 text-primary">{employeeLoanSummary.summary.employees_with_loans || 0}</h4>
                                                    <p className="text-muted mb-0 fs-12">Employees with Loans</p>
                                                    <small className="text-muted">of {employeeLoanSummary.summary.total_employees_in_scope} total</small>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-success bg-opacity-10">
                                                <CardBody className="text-center">
                                                    <IconifyIcon icon="solar:banknote-2-broken" className="text-success fs-24 mb-2" />
                                                    <h4 className="mb-1 text-success">{employeeLoanSummary.summary.total_loans || 0}</h4>
                                                    <p className="text-muted mb-0 fs-12">Total Loans</p>
                                                    <small className="text-muted">Active: {employeeLoanSummary.summary.total_active_loans}</small>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-warning bg-opacity-10">
                                                <CardBody className="text-center">
                                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-warning fs-24 mb-2" />
                                                    <h4 className="mb-1 text-warning">৳{formatCurrency(employeeLoanSummary.summary.total_borrowed || 0)}</h4>
                                                    <p className="text-muted mb-0 fs-12">Total Borrowed</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-info bg-opacity-10">
                                                <CardBody className="text-center">
                                                    <IconifyIcon icon="solar:card-broken" className="text-info fs-24 mb-2" />
                                                    <h4 className="mb-1 text-info">৳{formatCurrency(employeeLoanSummary.summary.total_outstanding || 0)}</h4>
                                                    <p className="text-muted mb-0 fs-12">Total Outstanding</p>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}

                                {/* Single Employee Details */}
                                {isViewingIndividualEmployee && individualEmployeeData && individualEmployeeData.employee_id && (
                                    <>
                                        <Row className="mb-4">
                                            <Col xl={12}>
                                                <Card className="border-0">
                                                    <CardBody>
                                                        <Row className="align-items-center">
                                                            <Col md={6}>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="p-3 rounded-circle me-3">
                                                                        <IconifyIcon icon="solar:user-broken" className="fs-24" />
                                                                    </div>
                                                                    <div>
                                                                        <h4 className="mb-1">{individualEmployeeData.employee_name}</h4>
                                                                        <p className="mb-0 opacity-75">ID: {individualEmployeeData.employee_id}</p>
                                                                        <p className="mb-0 opacity-75">
                                                                            {individualEmployeeData.department} • {individualEmployeeData.location}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </Col>
                                                            <Col md={6}>
                                                                <Row className="text-center">
                                                                    <Col md={4}>
                                                                        <h5 className="mb-0">{individualEmployeeData.total_loans || 0}</h5>
                                                                        <small className="opacity-75">Total Loans</small>
                                                                    </Col>
                                                                    <Col md={4}>
                                                                        <h5 className="mb-0">{individualEmployeeData.active_loans || 0}</h5>
                                                                        <small className="opacity-75">Active</small>
                                                                    </Col>
                                                                    <Col md={4}>
                                                                        <h5 className="mb-0">{individualEmployeeData.completed_loans || 0}</h5>
                                                                        <small className="opacity-75">Completed</small>
                                                                    </Col>
                                                                </Row>
                                                            </Col>
                                                        </Row>
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        </Row>

                                        {/* Single Employee Loan Details Table */}
                                        <Row>
                                            <Col xl={12}>
                                                <Card>
                                                    <CardHeader>
                                                        <CardTitle as={'h5'}>Loan Details</CardTitle>
                                                    </CardHeader>
                                                    <CardBody>
                                                        {individualEmployeeData.loans && individualEmployeeData.loans.length > 0 ? (
                                                            <div className="table-responsive">
                                                                <Table striped hover>
                                                                    <thead>
                                                                        <tr>
                                                                            <th>#</th>
                                                                            <th>Loan Type</th>
                                                                            <th>Loan Amount</th>
                                                                            <th>Remaining Balance</th>
                                                                            <th>Total Paid</th>
                                                                            <th>Progress</th>
                                                                            <th>Installment</th>
                                                                            <th>Status</th>
                                                                            <th>Loan Date</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {individualEmployeeData.loans.map((loan, index) => (
                                                                            <tr key={loan.id}>
                                                                                <td>{index + 1}</td>
                                                                                <td>{loan.loan_type}</td>
                                                                                <td>৳{formatCurrency(loan.loan_amount)}</td>
                                                                                <td>৳{formatCurrency(loan.remaining_balance)}</td>
                                                                                <td>৳{formatCurrency(loan.total_paid)}</td>
                                                                                <td>
                                                                                    <div className="d-flex align-items-center">
                                                                                        <ProgressBar
                                                                                            now={(loan.total_paid / loan.loan_amount) * 100}
                                                                                            style={{ width: '60px', height: '8px' }}
                                                                                            className="me-2"
                                                                                            variant={loan.status === 'COMPLETED' ? 'success' : 'primary'}
                                                                                        />
                                                                                        <span className="fs-12">
                                                                                            {((loan.total_paid / loan.loan_amount) * 100).toFixed(1)}%
                                                                                        </span>
                                                                                    </div>
                                                                                    <small className="text-muted d-block">
                                                                                        {loan.repayments_made}/{loan.total_installments} paid
                                                                                    </small>
                                                                                </td>
                                                                                <td>৳{formatCurrency(loan.installment_amount)}</td>
                                                                                <td>
                                                                                    <Badge bg={
                                                                                        loan.status === 'ACTIVE' ? 'success' :
                                                                                            loan.status === 'COMPLETED' ? 'primary' :
                                                                                                loan.status === 'PENDING' ? 'warning' :
                                                                                                    loan.status === 'APPROVED' ? 'info' : 'secondary'
                                                                                    }>
                                                                                        {loan.status}
                                                                                    </Badge>
                                                                                </td>
                                                                                <td>{new Date(loan.loan_date).toLocaleDateString()}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </Table>
                                                            </div>
                                                        ) : (
                                                            <div className="text-center py-5">
                                                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-48 text-muted mb-3" />
                                                                <h5 className="text-muted">No Loan Records</h5>
                                                                <p className="text-muted">This employee has no loan history.</p>
                                                            </div>
                                                        )}
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        </Row>
                                    </>
                                )}

                                {/* All Employees Summary Table */}
                                {!isViewingIndividualEmployee && employeeLoanSummary.employee_details && (
                                    <Row>
                                        <Col xl={12}>
                                            <Card>
                                                <CardHeader>
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <CardTitle as={'h5'}>Employee Loan Summary</CardTitle>
                                                        <div className="text-muted">
                                                            <small>
                                                                Showing {employeeLoanSummary.employee_details.length} employees with loans
                                                                {filters.companyId && (
                                                                    <span> in {companies.find(c => c.id?.toString() === filters.companyId?.toString())?.name}</span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </CardHeader>
                                                <CardBody>
                                                    {employeeLoanSummary.employee_details.length > 0 ? (
                                                        <div className="table-responsive">
                                                            <Table striped hover>
                                                                <thead>
                                                                    <tr>
                                                                        <th>#</th>
                                                                        <th>Employee</th>
                                                                        <th>Department</th>
                                                                        <th>Total Loans</th>
                                                                        <th>Total Borrowed</th>
                                                                        <th>Outstanding</th>
                                                                        <th>Total Paid</th>
                                                                        <th>Active</th>
                                                                        <th>Completed</th>
                                                                        <th>Pending</th>
                                                                        <th>Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {employeeLoanSummary.employee_details.map((employee, index) => (
                                                                        <tr key={employee.employee_id}>
                                                                            <td>{index + 1}</td>
                                                                            <td>
                                                                                <div>
                                                                                    <div className="fw-medium">{employee.employee_name}</div>
                                                                                    <small className="text-muted">{employee.employee_id}</small>
                                                                                </div>
                                                                            </td>
                                                                            <td>
                                                                                <div>
                                                                                    <span>{employee.department || 'N/A'}</span>
                                                                                    {employee.location && (
                                                                                        <>
                                                                                            <br />
                                                                                            <small className="text-muted">{employee.location}</small>
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                            <td>
                                                                                <Badge bg="primary" className="fs-12">
                                                                                    {employee.total_loans}
                                                                                </Badge>
                                                                            </td>
                                                                            <td>৳{formatCurrency(employee.total_borrowed)}</td>
                                                                            <td>
                                                                                <span className="text-warning fw-medium">
                                                                                    ৳{formatCurrency(employee.total_outstanding)}
                                                                                </span>
                                                                            </td>
                                                                            <td>
                                                                                <span className="text-success fw-medium">
                                                                                    ৳{formatCurrency(employee.total_paid)}
                                                                                </span>
                                                                            </td>
                                                                            <td>
                                                                                <Badge bg="success" className="fs-12">
                                                                                    {employee.active_loans}
                                                                                </Badge>
                                                                            </td>
                                                                            <td>
                                                                                <Badge bg="info" className="fs-12">
                                                                                    {employee.completed_loans}
                                                                                </Badge>
                                                                            </td>
                                                                            <td>
                                                                                <Badge bg="warning" className="fs-12">
                                                                                    {employee.pending_loans}
                                                                                </Badge>
                                                                            </td>
                                                                            <td>
                                                                                <AppButton
                                                                                    variant="soft-primary"
                                                                                    onClick={() => viewIndividualEmployee(employee.employee_id)}
                                                                                    title="View employee details"
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                                </AppButton>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-5">
                                                            <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                                            <h5 className="text-muted">No Employee Data</h5>
                                                            <p className="text-muted">No employees found with loan records for the selected criteria.</p>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}
                            </>
                        )}
                    </>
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