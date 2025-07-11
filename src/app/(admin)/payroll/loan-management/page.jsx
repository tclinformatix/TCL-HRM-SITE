'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown, Nav, Table, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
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

const LoanManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [activeTab, setActiveTab] = useState('types');
    const [loading, setLoading] = useState(true);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Loan Types States
    const [loanTypes, setLoanTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [selectedLoanType, setSelectedLoanType] = useState(null);
    const [showCreateTypeModal, setShowCreateTypeModal] = useState(false);
    const [showEditTypeModal, setShowEditTypeModal] = useState(false);
    const [showDeleteTypeModal, setShowDeleteTypeModal] = useState(false);
    const [showViewTypeModal, setShowViewTypeModal] = useState(false);

    // Loan Repayments States
    const [loanRepayments, setLoanRepayments] = useState([]);
    const [loans, setLoans] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [selectedRepayment, setSelectedRepayment] = useState(null);
    const [showCreateRepaymentModal, setShowCreateRepaymentModal] = useState(false);
    const [showEditRepaymentModal, setShowEditRepaymentModal] = useState(false);
    const [showDeleteRepaymentModal, setShowDeleteRepaymentModal] = useState(false);
    const [showViewRepaymentModal, setShowViewRepaymentModal] = useState(false);

    // Analytics States
    const [analyticsData, setAnalyticsData] = useState({
        portfolio: {
            total_loans: 145,
            active_loans: 89,
            total_disbursed: 2500000,
            collection_rate: 92.5
        },
        disbursement: {
            trend_data: [
                { month: '2024-01', total_amount: 180000 },
                { month: '2024-02', total_amount: 220000 },
                { month: '2024-03', total_amount: 195000 },
                { month: '2024-04', total_amount: 250000 },
                { month: '2024-05', total_amount: 280000 },
                { month: '2024-06', total_amount: 235000 }
            ]
        },
        collections: {
            collections_data: [
                { month: '2024-01', total_collections: 165000 },
                { month: '2024-02', total_collections: 185000 },
                { month: '2024-03', total_collections: 178000 },
                { month: '2024-04', total_collections: 195000 },
                { month: '2024-05', total_collections: 205000 },
                { month: '2024-06', total_collections: 188000 }
            ]
        }
    });
    const [analyticsLoading, setAnalyticsLoading] = useState(false);

    // Calculator States
    const [calculatorData, setCalculatorData] = useState({
        loan_amount: '',
        interest_rate: '',
        total_installments: '',
        calculation_method: 'simple'
    });
    const [calculatorResult, setCalculatorResult] = useState(null);
    const [amortizationSchedule, setAmortizationSchedule] = useState([]);

    // Reporting States
    const [reportData, setReportData] = useState([]);
    const [reportFilters, setReportFilters] = useState({
        company_id: '',
        status: '',
        loan_type_id: '',
        date_from: '',
        date_to: ''
    });

    // Search and Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [repaymentTypeFilter, setRepaymentTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Form States
    const [typeFormData, setTypeFormData] = useState({
        company: '',
        loan_name: '',
        loan_code: '',
        max_loan_amount: '',
        interest_rate: '',
        max_repayment_period_months: '',
        repayment_type: 'MONTHLY',
        is_active: true,
        description: ''
    });

    const [repaymentFormData, setRepaymentFormData] = useState({
        loan: '',
        pay_period: '',
        repayment_date: '',
        amount_paid: '',
        principal_amount: '',
        interest_amount: '',
        remarks: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);

    // Constants
    const REPAYMENT_TYPE_CHOICES = [
        { value: 'MONTHLY', label: 'Monthly Installments' },
        { value: 'QUARTERLY', label: 'Quarterly Installments' },
        { value: 'LUMP_SUM', label: 'Lump Sum' },
        { value: 'DEDUCTION', label: 'Salary Deduction' }
    ];

    const LOAN_STATUS_CHOICES = [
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
    } = usePagePermissions('loan-management', [
        'view', 'create', 'update', 'delete', 'approve', 'analysis'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canAnalysis: hasPermission('analysis'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, activeTab]);

    // Mock data initialization
    useEffect(() => {
        const initializeData = () => {
            setLoanTypes([
                {
                    id: 1,
                    company: 1,
                    loan_name: 'Personal Loan',
                    loan_code: 'PL001',
                    max_loan_amount: 500000,
                    interest_rate: 12.5,
                    max_repayment_period_months: 36,
                    repayment_type: 'MONTHLY',
                    is_active: true,
                    description: 'Personal loan for employees'
                },
                {
                    id: 2,
                    company: 1,
                    loan_name: 'Emergency Loan',
                    loan_code: 'EL001',
                    max_loan_amount: 100000,
                    interest_rate: 8.0,
                    max_repayment_period_months: 12,
                    repayment_type: 'MONTHLY',
                    is_active: true,
                    description: 'Emergency loan for urgent needs'
                }
            ]);

            setCompanies([
                { id: 1, name: 'ABC Corporation' },
                { id: 2, name: 'XYZ Industries' }
            ]);

            setLoanRepayments([
                {
                    id: 1,
                    employee_id: 'EMP001',
                    loan_type_name: 'Personal Loan',
                    repayment_date: '2024-01-15',
                    amount_paid: 15000,
                    principal_amount: 12000,
                    interest_amount: 3000
                },
                {
                    id: 2,
                    employee_id: 'EMP002',
                    loan_type_name: 'Emergency Loan',
                    repayment_date: '2024-01-20',
                    amount_paid: 9500,
                    principal_amount: 8500,
                    interest_amount: 1000
                }
            ]);

            setReportData([
                {
                    employee_id: 'EMP001',
                    employee_name: 'John Doe',
                    loan_type: 'Personal Loan',
                    loan_amount: 300000,
                    total_paid: 120000,
                    remaining_balance: 180000,
                    status: 'ACTIVE',
                    progress_percentage: 40
                },
                {
                    employee_id: 'EMP002',
                    employee_name: 'Jane Smith',
                    loan_type: 'Emergency Loan',
                    loan_amount: 50000,
                    total_paid: 50000,
                    remaining_balance: 0,
                    status: 'COMPLETED',
                    progress_percentage: 100
                }
            ]);
        };

        if (!permissionsLoading) {
            setTimeout(() => {
                initializeData();
                setLoading(false);
            }, 1000);
        }
    }, [permissionsLoading]);

    // ==================== API FUNCTIONS ====================

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchCompanies(),
                activeTab === 'types' && fetchLoanTypes(),
                activeTab === 'repayments' && fetchLoanRepayments(),
                activeTab === 'analytics' && fetchAnalyticsData(),
                activeTab === 'reporting' && fetchReportData()
            ].filter(Boolean));
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to fetch data', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/companies/fetch-all/`, {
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
            console.error('Error fetching companies:', error);
        }
    };

    const fetchLoanTypes = async () => {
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
                setLoanTypes(data);
            } else {
                throw new Error('Failed to fetch loan types');
            }
        } catch (error) {
            console.error('Error fetching loan types:', error);
            showAlert('Failed to fetch loan types', 'danger');
        }
    };

    const fetchLoanRepayments = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/loan-repayments/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoanRepayments(data);
            }

            // Also fetch loans and pay periods for dropdowns
            await Promise.all([fetchLoans(), fetchPayPeriods()]);
        } catch (error) {
            console.error('Error fetching loan repayments:', error);
            showAlert('Failed to fetch loan repayments', 'danger');
        }
    };

    const fetchLoans = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-loans/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLoans(data);
            }
        } catch (error) {
            console.error('Error fetching loans:', error);
        }
    };

    const fetchPayPeriods = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data);
            }
        } catch (error) {
            console.error('Error fetching pay periods:', error);
        }
    };

    const fetchAnalyticsData = async () => {
        try {
            setAnalyticsLoading(true);

            const endpoints = [
                'portfolio-summary',
                'disbursement-trend',
                'repayment-performance',
                'loan-type-analysis',
                'monthly-collections'
            ];

            const responses = await Promise.all(
                endpoints.map(endpoint =>
                    fetch(`${API_BASE_URL}/api/service_payroll/analytics/${endpoint}/`, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${API_TOKEN}`,
                        },
                    })
                )
            );

            const data = await Promise.all(responses.map(r => r.json()));

            setAnalyticsData({
                portfolio: data[0],
                disbursement: data[1],
                repayment: data[2],
                loanTypes: data[3],
                collections: data[4]
            });
        } catch (error) {
            console.error('Error fetching analytics data:', error);
            showAlert('Failed to fetch analytics data', 'danger');
        } finally {
            setAnalyticsLoading(false);
        }
    };

    const fetchReportData = async () => {
        try {
            const queryParams = new URLSearchParams(reportFilters).toString();
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/reports/detailed-report/?${queryParams}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setReportData(data.loans || []);
            }
        } catch (error) {
            console.error('Error fetching report data:', error);
            showAlert('Failed to fetch report data', 'danger');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetTypeForm = () => {
        setTypeFormData({
            company: '',
            loan_name: '',
            loan_code: '',
            max_loan_amount: '',
            interest_rate: '',
            max_repayment_period_months: '',
            repayment_type: 'MONTHLY',
            is_active: true,
            description: ''
        });
        setFormErrors({});
        setSelectedLoanType(null);
    };

    const resetRepaymentForm = () => {
        setRepaymentFormData({
            loan: '',
            pay_period: '',
            repayment_date: '',
            amount_paid: '',
            principal_amount: '',
            interest_amount: '',
            remarks: ''
        });
        setFormErrors({});
        setSelectedRepayment(null);
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const getRepaymentTypeBadge = (repaymentType) => {
        const colors = {
            'MONTHLY': 'primary',
            'QUARTERLY': 'info',
            'LUMP_SUM': 'warning',
            'DEDUCTION': 'secondary'
        };
        const type = REPAYMENT_TYPE_CHOICES.find(c => c.value === repaymentType);
        return <Badge bg={colors[repaymentType]} className="fs-12">{type?.label}</Badge>;
    };

    // ==================== LOAN TYPES HANDLERS ====================

    const handleCreateTypeClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create loan types', 'warning');
            return;
        }
        resetTypeForm();
        setShowCreateTypeModal(true);
    };

    const handleEditTypeClick = async (loanType) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update loan types', 'warning');
            return;
        }

        setSelectedLoanType(loanType);
        setTypeFormData({
            company: loanType.company,
            loan_name: loanType.loan_name,
            loan_code: loanType.loan_code,
            max_loan_amount: loanType.max_loan_amount,
            interest_rate: loanType.interest_rate,
            max_repayment_period_months: loanType.max_repayment_period_months,
            repayment_type: loanType.repayment_type,
            is_active: loanType.is_active,
            description: loanType.description || ''
        });
        setFormErrors({});
        setShowEditTypeModal(true);
    };

    const handleViewTypeClick = (loanType) => {
        setSelectedLoanType(loanType);
        setShowViewTypeModal(true);
    };

    const handleDeleteTypeClick = (loanType) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete loan types', 'warning');
            return;
        }
        setSelectedLoanType(loanType);
        setShowDeleteTypeModal(true);
    };

    // ==================== CALCULATOR HANDLERS ====================

    const handleCalculateInstallment = () => {
        const { loan_amount, interest_rate, total_installments } = calculatorData;

        if (!loan_amount || !interest_rate || !total_installments) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        const loanAmt = parseFloat(loan_amount);
        const rate = parseFloat(interest_rate) / 100 / 12; // Monthly rate
        const installments = parseInt(total_installments);

        // Simple installment calculation
        const monthlyPayment = loanAmt * (rate * Math.pow(1 + rate, installments)) / (Math.pow(1 + rate, installments) - 1);
        const totalPayable = monthlyPayment * installments;
        const totalInterest = totalPayable - loanAmt;

        setCalculatorResult({
            installment_amount: monthlyPayment,
            total_interest: totalInterest,
            total_payable: totalPayable,
            effective_rate: (totalInterest / loanAmt) * 100
        });

        showAlert('Calculation completed successfully!', 'success');
    };

    const handleGenerateSchedule = () => {
        const { loan_amount, interest_rate, total_installments } = calculatorData;

        if (!loan_amount || !interest_rate || !total_installments) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        const loanAmt = parseFloat(loan_amount);
        const rate = parseFloat(interest_rate) / 100 / 12;
        const installments = parseInt(total_installments);

        const monthlyPayment = loanAmt * (rate * Math.pow(1 + rate, installments)) / (Math.pow(1 + rate, installments) - 1);

        let schedule = [];
        let remainingBalance = loanAmt;

        for (let i = 1; i <= installments; i++) {
            const interestPayment = remainingBalance * rate;
            const principalPayment = monthlyPayment - interestPayment;
            remainingBalance -= principalPayment;

            const dueDate = new Date();
            dueDate.setMonth(dueDate.getMonth() + i);

            schedule.push({
                installment_number: i,
                due_date: dueDate.toISOString().split('T')[0],
                installment_amount: monthlyPayment,
                principal_amount: principalPayment,
                interest_amount: interestPayment,
                balance_after: Math.max(0, remainingBalance)
            });
        }

        setAmortizationSchedule(schedule);
        showAlert('Schedule generated successfully!', 'success');
    };

    // ==================== COMPUTED VALUES ====================

    const filteredLoanTypes = useMemo(() => {
        return loanTypes.filter(loanType => {
            const matchesSearch = searchTerm === '' ||
                loanType.loan_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                loanType.loan_code?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || loanType.company.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && loanType.is_active) ||
                (statusFilter === 'inactive' && !loanType.is_active);
            const matchesRepaymentType = repaymentTypeFilter === '' || loanType.repayment_type === repaymentTypeFilter;

            return matchesSearch && matchesCompany && matchesStatus && matchesRepaymentType;
        });
    }, [loanTypes, searchTerm, companyFilter, statusFilter, repaymentTypeFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredLoanTypes.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentLoanTypes = filteredLoanTypes.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter, repaymentTypeFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setRepaymentTypeFilter('');
        setCurrentPage(1);
    };

    // Chart data configuration
    const disbursementChartData = {
        labels: analyticsData.disbursement?.trend_data?.map(item => item.month) || [],
        datasets: [
            {
                label: 'Disbursement Amount',
                data: analyticsData.disbursement?.trend_data?.map(item => item.total_amount) || [],
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.1,
            },
        ],
    };

    const collectionChartData = {
        labels: analyticsData.collections?.collections_data?.map(item => item.month) || [],
        datasets: [
            {
                label: 'Collections',
                data: analyticsData.collections?.collections_data?.map(item => item.total_collections) || [],
                backgroundColor: 'rgba(54, 162, 235, 0.8)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1,
            },
        ],
    };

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
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Loan Management" />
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
                <PageTitle subName="Payroll Management" title="Loan Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading loan data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="loan-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Loan Management" />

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

                {/* Navigation Tabs */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom-0">
                                <Nav variant="tabs" activeKey={activeTab} onSelect={setActiveTab}>
                                    <Nav.Item>
                                        <Nav.Link eventKey="types">
                                            <IconifyIcon icon="solar:banknote-2-broken" className="me-2" />
                                            Loan Types
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link eventKey="repayments">
                                            <IconifyIcon icon="solar:card-receive-broken" className="me-2" />
                                            Repayments
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link eventKey="analytics">
                                            <IconifyIcon icon="solar:chart-broken" className="me-2" />
                                            Analytics
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link eventKey="calculator">
                                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                                            Calculator
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link eventKey="reporting">
                                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                                            Reports
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardHeader>
                        </Card>
                    </Col>
                </Row>

                {/* Tab Content */}
                {activeTab === 'types' && (
                    <div>
                        {/* Loan Types Tab */}
                        {/* Stats Cards */}
                        <Row className="mb-4">
                            <Col md={3}>
                                <Card className="border-0 bg-primary bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-24 mb-2" />
                                        <h4 className="mb-1 text-primary">{loanTypes.length}</h4>
                                        <p className="text-muted mb-0 fs-12">Total Loan Types</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-success bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                        <h4 className="mb-1 text-success">{loanTypes.filter(lt => lt.is_active).length}</h4>
                                        <p className="text-muted mb-0 fs-12">Active Types</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-warning bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:calendar-broken" className="text-warning fs-24 mb-2" />
                                        <h4 className="mb-1 text-warning">{loanTypes.filter(lt => lt.repayment_type === 'MONTHLY').length}</h4>
                                        <p className="text-muted mb-0 fs-12">Monthly Repayment</p>
                                    </CardBody>
                                </Card>
                            </Col>
                            <Col md={3}>
                                <Card className="border-0 bg-info bg-opacity-10">
                                    <CardBody className="text-center">
                                        <IconifyIcon icon="solar:percent-broken" className="text-info fs-24 mb-2" />
                                        <h4 className="mb-1 text-info">
                                            {loanTypes.length > 0 ?
                                                (loanTypes.reduce((sum, lt) => sum + parseFloat(lt.interest_rate || 0), 0) / loanTypes.length).toFixed(1)
                                                : '0'
                                            }%
                                        </h4>
                                        <p className="text-muted mb-0 fs-12">Avg Interest Rate</p>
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
                                                Loan Types
                                                {uiPermissions.isReadOnly && (
                                                    <Badge bg="secondary" className="ms-2">
                                                        <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                        Read Only
                                                    </Badge>
                                                )}
                                            </CardTitle>
                                            <div className="d-flex gap-2">
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" size="sm" onClick={handleCreateTypeClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Loan Type
                                                    </Button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Search and Filters */}
                                        <Row className="g-3">
                                            <Col md={3}>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search loan types..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>
                                            </Col>
                                            <Col md={2}>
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
                                                <Form.Select
                                                    value={repaymentTypeFilter}
                                                    onChange={(e) => setRepaymentTypeFilter(e.target.value)}
                                                >
                                                    <option value="">All Repayment Types</option>
                                                    {REPAYMENT_TYPE_CHOICES.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Select
                                                    value={statusFilter}
                                                    onChange={(e) => setStatusFilter(e.target.value)}
                                                >
                                                    <option value="">All Status</option>
                                                    <option value="active">Active</option>
                                                    <option value="inactive">Inactive</option>
                                                </Form.Select>
                                            </Col>
                                            <Col md={3}>
                                                <Button
                                                    variant="outline-secondary"
                                                    className="w-100"
                                                    onClick={clearFilters}
                                                    disabled={!searchTerm && !companyFilter && !statusFilter && !repaymentTypeFilter}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear Filters
                                                </Button>
                                            </Col>
                                        </Row>
                                    </CardHeader>

                                    <CardBody className="p-0">
                                        {currentLoanTypes.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:banknote-2-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Loan Types Found</h5>
                                                <p className="text-muted mb-3">
                                                    {filteredLoanTypes.length === 0 && loanTypes.length > 0
                                                        ? "Try adjusting your search or filter criteria"
                                                        : "Get started by creating your first loan type"
                                                    }
                                                </p>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" onClick={handleCreateTypeClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Loan Type
                                                    </Button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th style={{ width: '50px' }}>#</th>
                                                            <th>Loan Type</th>
                                                            <th>Company</th>
                                                            <th>Max Amount</th>
                                                            <th>Interest Rate</th>
                                                            <th>Repayment</th>
                                                            <th>Status</th>
                                                            <th style={{ width: '200px' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {currentLoanTypes.map((loanType, idx) => (
                                                            <tr key={loanType.id}>
                                                                <td>{startIndex + idx + 1}</td>
                                                                <td>
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                            <IconifyIcon icon="solar:banknote-2-broken" className="text-primary fs-18" />
                                                                        </div>
                                                                        <div>
                                                                            <span className="text-dark fw-medium fs-15">
                                                                                {loanType.loan_name}
                                                                            </span>
                                                                            <small className="text-muted d-block">
                                                                                Code: {loanType.loan_code}
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <span className="fw-medium text-dark">
                                                                        {companies.find(c => c.id === loanType.company)?.name || 'N/A'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <div className="fw-medium text-dark">
                                                                        ৳{formatCurrency(loanType.max_loan_amount)}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="fw-medium text-dark">
                                                                        {loanType.interest_rate}% per year
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div>
                                                                        {getRepaymentTypeBadge(loanType.repayment_type)}
                                                                        <small className="text-muted d-block">
                                                                            Max: {loanType.max_repayment_period_months} months
                                                                        </small>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    {getStatusBadge(loanType.is_active)}
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => handleViewTypeClick(loanType)}
                                                                            className="d-flex align-items-center"
                                                                            title="View loan type details"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                            <span className="d-none d-xl-inline">View</span>
                                                                        </Button>

                                                                        <Dropdown>
                                                                            <Dropdown.Toggle
                                                                                variant="outline-secondary"
                                                                                size="sm"
                                                                                className="d-flex align-items-center"
                                                                            >
                                                                                <IconifyIcon icon="solar:menu-dots-broken" className="me-1" />
                                                                                <span className="d-none d-xl-inline">More</span>
                                                                            </Dropdown.Toggle>

                                                                            <Dropdown.Menu align="end">
                                                                                {uiPermissions.canUpdate && (
                                                                                    <>
                                                                                        <Dropdown.Item onClick={() => handleEditTypeClick(loanType)}>
                                                                                            <IconifyIcon icon="solar:pen-2-broken" className="me-2 text-primary" />
                                                                                            Edit Loan Type
                                                                                        </Dropdown.Item>
                                                                                        <Dropdown.Divider />
                                                                                    </>
                                                                                )}
                                                                                {uiPermissions.canDelete && (
                                                                                    <Dropdown.Item
                                                                                        onClick={() => handleDeleteTypeClick(loanType)}
                                                                                        className="text-danger"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                                                                                        Delete Loan Type
                                                                                    </Dropdown.Item>
                                                                                )}
                                                                            </Dropdown.Menu>
                                                                        </Dropdown>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </div>
                )}

                {activeTab === 'repayments' && (
                    <div>
                        {/* Loan Repayments Tab */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader className="border-bottom">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <CardTitle as={'h4'} className="mb-0">
                                                Loan Repayments
                                            </CardTitle>
                                            <div className="d-flex gap-2">
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary" size="sm">
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Record Repayment
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardBody className="p-0">
                                        {loanRepayments.length === 0 ? (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:card-receive-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Repayments Found</h5>
                                                <p className="text-muted mb-3">
                                                    No loan repayments have been recorded yet
                                                </p>
                                                {uiPermissions.canCreate && (
                                                    <Button variant="primary">
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Record First Repayment
                                                    </Button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                    <thead className="bg-light-subtle">
                                                        <tr>
                                                            <th style={{ width: '50px' }}>#</th>
                                                            <th>Employee</th>
                                                            <th>Loan Type</th>
                                                            <th>Date</th>
                                                            <th>Amount Paid</th>
                                                            <th>Principal</th>
                                                            <th>Interest</th>
                                                            <th style={{ width: '150px' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loanRepayments.map((repayment, idx) => (
                                                            <tr key={repayment.id}>
                                                                <td>{idx + 1}</td>
                                                                <td>
                                                                    <div>
                                                                        <span className="text-dark fw-medium">
                                                                            {repayment.employee_id}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <span className="text-dark">
                                                                        {repayment.loan_type_name}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className="text-dark">
                                                                        {new Date(repayment.repayment_date).toLocaleDateString()}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <div className="fw-medium text-dark">
                                                                        ৳{formatCurrency(repayment.amount_paid)}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="text-dark">
                                                                        ৳{formatCurrency(repayment.principal_amount)}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="text-dark">
                                                                        ৳{formatCurrency(repayment.interest_amount)}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" />
                                                                        </Button>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="outline-warning"
                                                                                size="sm"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="outline-danger"
                                                                                size="sm"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </div>
                )}

                {activeTab === 'analytics' && (
                    <div>
                        {/* Analytics Tab */}
                        {analyticsLoading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading analytics...</p>
                            </div>
                        ) : (
                            <Row>
                                {/* Portfolio Summary Cards */}
                                <Col md={3}>
                                    <Card className="border-0 bg-primary bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary fs-24 mb-2" />
                                            <h4 className="mb-1 text-primary">{analyticsData.portfolio?.total_loans || 0}</h4>
                                            <p className="text-muted mb-0 fs-12">Total Loans</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-success bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                            <h4 className="mb-1 text-success">{analyticsData.portfolio?.active_loans || 0}</h4>
                                            <p className="text-muted mb-0 fs-12">Active Loans</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-warning bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:money-bag-broken" className="text-warning fs-24 mb-2" />
                                            <h4 className="mb-1 text-warning">৳{formatCurrency(analyticsData.portfolio?.total_disbursed || 0)}</h4>
                                            <p className="text-muted mb-0 fs-12">Total Disbursed</p>
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col md={3}>
                                    <Card className="border-0 bg-info bg-opacity-10">
                                        <CardBody className="text-center">
                                            <IconifyIcon icon="solar:chart-2-broken" className="text-info fs-24 mb-2" />
                                            <h4 className="mb-1 text-info">{analyticsData.portfolio?.collection_rate?.toFixed(1) || 0}%</h4>
                                            <p className="text-muted mb-0 fs-12">Collection Rate</p>
                                        </CardBody>
                                    </Card>
                                </Col>

                                {/* Charts */}
                                <Col xl={6} className="mt-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Monthly Disbursement Trend</CardTitle>
                                        </CardHeader>
                                        <CardBody>
                                            <div style={{ height: '300px' }}>
                                                <Line data={disbursementChartData} options={{ ...chartOptions, maintainAspectRatio: false }} />
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>

                                <Col xl={6} className="mt-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Collection Performance</CardTitle>
                                        </CardHeader>
                                        <CardBody>
                                            <div style={{ height: '300px' }}>
                                                <Bar data={collectionChartData} options={{ ...chartOptions, maintainAspectRatio: false }} />
                                            </div>
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}
                    </div>
                )}

                {activeTab === 'calculator' && (
                    <div>
                        {/* Calculator Tab */}
                        <Row>
                            <Col xl={6}>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Loan Calculator</CardTitle>
                                    </CardHeader>
                                    <CardBody>
                                        <Form>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Loan Amount</Form.Label>
                                                        <Form.Control
                                                            type="number"
                                                            value={calculatorData.loan_amount}
                                                            onChange={(e) => setCalculatorData(prev => ({
                                                                ...prev,
                                                                loan_amount: e.target.value
                                                            }))}
                                                            placeholder="Enter loan amount"
                                                        />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Interest Rate (%)</Form.Label>
                                                        <Form.Control
                                                            type="number"
                                                            step="0.01"
                                                            value={calculatorData.interest_rate}
                                                            onChange={(e) => setCalculatorData(prev => ({
                                                                ...prev,
                                                                interest_rate: e.target.value
                                                            }))}
                                                            placeholder="Enter interest rate"
                                                        />
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Total Installments</Form.Label>
                                                        <Form.Control
                                                            type="number"
                                                            value={calculatorData.total_installments}
                                                            onChange={(e) => setCalculatorData(prev => ({
                                                                ...prev,
                                                                total_installments: e.target.value
                                                            }))}
                                                            placeholder="Enter number of installments"
                                                        />
                                                    </Form.Group>
                                                </Col>
                                                <Col md={6}>
                                                    <Form.Group className="mb-3">
                                                        <Form.Label>Calculation Method</Form.Label>
                                                        <Form.Select
                                                            value={calculatorData.calculation_method}
                                                            onChange={(e) => setCalculatorData(prev => ({
                                                                ...prev,
                                                                calculation_method: e.target.value
                                                            }))}
                                                        >
                                                            <option value="simple">Simple Interest</option>
                                                            <option value="compound">Compound Interest</option>
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                            </Row>
                                            <div className="d-flex gap-2">
                                                <Button
                                                    variant="primary"
                                                    onClick={handleCalculateInstallment}
                                                    disabled={submitLoading}
                                                >
                                                    {submitLoading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Calculating...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                                            Calculate
                                                        </>
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="outline-primary"
                                                    onClick={handleGenerateSchedule}
                                                    disabled={submitLoading}
                                                >
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                    Generate Schedule
                                                </Button>
                                            </div>
                                        </Form>
                                    </CardBody>
                                </Card>
                            </Col>

                            <Col xl={6}>
                                {calculatorResult && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Calculation Results</CardTitle>
                                        </CardHeader>
                                        <CardBody>
                                            <div className="row g-3">
                                                <div className="col-6">
                                                    <div className="text-center p-3 bg-light rounded">
                                                        <h5 className="mb-1">৳{formatCurrency(calculatorResult.installment_amount)}</h5>
                                                        <small className="text-muted">Monthly Installment</small>
                                                    </div>
                                                </div>
                                                <div className="col-6">
                                                    <div className="text-center p-3 bg-light rounded">
                                                        <h5 className="mb-1">৳{formatCurrency(calculatorResult.total_interest)}</h5>
                                                        <small className="text-muted">Total Interest</small>
                                                    </div>
                                                </div>
                                                <div className="col-6">
                                                    <div className="text-center p-3 bg-light rounded">
                                                        <h5 className="mb-1">৳{formatCurrency(calculatorResult.total_payable)}</h5>
                                                        <small className="text-muted">Total Payable</small>
                                                    </div>
                                                </div>
                                                <div className="col-6">
                                                    <div className="text-center p-3 bg-light rounded">
                                                        <h5 className="mb-1">{calculatorResult.effective_rate?.toFixed(2)}%</h5>
                                                        <small className="text-muted">Effective Rate</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardBody>
                                    </Card>
                                )}

                                {amortizationSchedule.length > 0 && (
                                    <Card className="mt-3">
                                        <CardHeader>
                                            <CardTitle>Amortization Schedule</CardTitle>
                                        </CardHeader>
                                        <CardBody style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                            <Table striped bordered hover size="sm">
                                                <thead>
                                                    <tr>
                                                        <th>#</th>
                                                        <th>Due Date</th>
                                                        <th>Payment</th>
                                                        <th>Principal</th>
                                                        <th>Interest</th>
                                                        <th>Balance</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {amortizationSchedule.map((item, index) => (
                                                        <tr key={index}>
                                                            <td>{item.installment_number}</td>
                                                            <td>{new Date(item.due_date).toLocaleDateString()}</td>
                                                            <td>৳{formatCurrency(item.installment_amount)}</td>
                                                            <td>৳{formatCurrency(item.principal_amount)}</td>
                                                            <td>৳{formatCurrency(item.interest_amount)}</td>
                                                            <td>৳{formatCurrency(item.balance_after)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </CardBody>
                                    </Card>
                                )}
                            </Col>
                        </Row>
                    </div>
                )}

                {activeTab === 'reporting' && (
                    <div>
                        {/* Reporting Tab */}
                        <Row>
                            <Col xl={12}>
                                <Card>
                                    <CardHeader>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <CardTitle>Loan Reports</CardTitle>
                                            <Button variant="outline-primary" size="sm">
                                                <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                Export Report
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardBody>
                                        {/* Report Filters */}
                                        <Row className="mb-4">
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>Company</Form.Label>
                                                    <Form.Select
                                                        value={reportFilters.company_id}
                                                        onChange={(e) => setReportFilters(prev => ({
                                                            ...prev,
                                                            company_id: e.target.value
                                                        }))}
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
                                                    <Form.Label>Status</Form.Label>
                                                    <Form.Select
                                                        value={reportFilters.status}
                                                        onChange={(e) => setReportFilters(prev => ({
                                                            ...prev,
                                                            status: e.target.value
                                                        }))}
                                                    >
                                                        <option value="">All Status</option>
                                                        {LOAN_STATUS_CHOICES.map(choice => (
                                                            <option key={choice.value} value={choice.value}>
                                                                {choice.label}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>From Date</Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={reportFilters.date_from}
                                                        onChange={(e) => setReportFilters(prev => ({
                                                            ...prev,
                                                            date_from: e.target.value
                                                        }))}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>To Date</Form.Label>
                                                    <Form.Control
                                                        type="date"
                                                        value={reportFilters.date_to}
                                                        onChange={(e) => setReportFilters(prev => ({
                                                            ...prev,
                                                            date_to: e.target.value
                                                        }))}
                                                    />
                                                </Form.Group>
                                            </Col>
                                            <Col md={2}>
                                                <Form.Group>
                                                    <Form.Label>&nbsp;</Form.Label>
                                                    <div>
                                                        <Button variant="primary" onClick={fetchReportData}>
                                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                            Generate
                                                        </Button>
                                                    </div>
                                                </Form.Group>
                                            </Col>
                                        </Row>

                                        {/* Report Data */}
                                        {reportData.length > 0 ? (
                                            <div className="table-responsive">
                                                <Table striped bordered hover>
                                                    <thead>
                                                        <tr>
                                                            <th>Employee ID</th>
                                                            <th>Employee Name</th>
                                                            <th>Loan Type</th>
                                                            <th>Loan Amount</th>
                                                            <th>Total Paid</th>
                                                            <th>Remaining</th>
                                                            <th>Status</th>
                                                            <th>Progress</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {reportData.map((loan, index) => (
                                                            <tr key={index}>
                                                                <td>{loan.employee_id}</td>
                                                                <td>{loan.employee_name}</td>
                                                                <td>{loan.loan_type}</td>
                                                                <td>৳{formatCurrency(loan.loan_amount)}</td>
                                                                <td>৳{formatCurrency(loan.total_paid)}</td>
                                                                <td>৳{formatCurrency(loan.remaining_balance)}</td>
                                                                <td>
                                                                    <Badge bg={loan.status === 'COMPLETED' ? 'success' : 'primary'}>
                                                                        {loan.status}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <ProgressBar
                                                                        now={loan.progress_percentage}
                                                                        label={`${loan.progress_percentage?.toFixed(1)}%`}
                                                                        style={{ minWidth: '100px' }}
                                                                    />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                                <h5 className="text-muted">No Report Data</h5>
                                                <p className="text-muted">Apply filters and generate report to view data</p>
                                            </div>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </div>
                )}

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

export default LoanManagementPage;