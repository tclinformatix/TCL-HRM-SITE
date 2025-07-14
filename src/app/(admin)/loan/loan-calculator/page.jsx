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

const LoanCalculatorPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // States
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('installment');
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);

    // Calculator states
    const [installmentData, setInstallmentData] = useState({
        loan_amount: '',
        interest_rate: '',
        total_installments: '',
        calculation_method: 'simple'
    });

    const [scheduleData, setScheduleData] = useState({
        loan_amount: '',
        interest_rate: '',
        total_installments: '',
        start_date: '',
        calculation_method: 'simple'
    });

    const [eligibilityData, setEligibilityData] = useState({
        employee_id: '',
        loan_type_id: '',
        requested_amount: ''
    });

    const [settlementData, setSettlementData] = useState({
        loan_id: '',
        settlement_date: '',
        penalty_rate: '0'
    });

    // Results states
    const [installmentResult, setInstallmentResult] = useState(null);
    const [scheduleResult, setScheduleResult] = useState(null);
    const [eligibilityResult, setEligibilityResult] = useState(null);
    const [settlementResult, setSettlementResult] = useState(null);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-calculator', [
        'view', 'calculate'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCalculate: hasPermission('calculate'),
        isReadOnly: hasPermission('view') && !hasPermission('calculate'),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchLoans();
            fetchEmployees();
            fetchLoanTypes();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // ==================== API FUNCTIONS ====================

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
                setLoans(data.filter(loan => loan.status === 'ACTIVE'));
            }
        } catch (error) {
            console.error('Error fetching loans:', error);
        }
    };

    const fetchEmployees = async () => {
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
            console.error('Error fetching employees:', error);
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
                setLoanTypes(data.filter(type => type.is_active));
            }
        } catch (error) {
            console.error('Error fetching loan types:', error);
        }
    };

    const calculateInstallment = async () => {
        if (!uiPermissions.canCalculate) {
            showAlert('You do not have permission to perform calculations', 'warning');
            return;
        }

        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/calculate-installment/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(installmentData),
            });

            if (response.ok) {
                const data = await response.json();
                setInstallmentResult(data);
                showAlert('Installment calculated successfully!', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to calculate installment');
            }
        } catch (error) {
            console.error('Error calculating installment:', error);
            showAlert(error.message, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const generateSchedule = async () => {
        if (!uiPermissions.canCalculate) {
            showAlert('You do not have permission to perform calculations', 'warning');
            return;
        }

        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/generate-schedule/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(scheduleData),
            });

            if (response.ok) {
                const data = await response.json();
                setScheduleResult(data);
                showAlert('Amortization schedule generated successfully!', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to generate schedule');
            }
        } catch (error) {
            console.error('Error generating schedule:', error);
            showAlert(error.message, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const checkEligibility = async () => {
        if (!uiPermissions.canCalculate) {
            showAlert('You do not have permission to perform calculations', 'warning');
            return;
        }

        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/check-eligibility/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(eligibilityData),
            });

            if (response.ok) {
                const data = await response.json();
                setEligibilityResult(data);
                showAlert('Eligibility check completed!', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to check eligibility');
            }
        } catch (error) {
            console.error('Error checking eligibility:', error);
            showAlert(error.message, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const calculateEarlySettlement = async () => {
        if (!uiPermissions.canCalculate) {
            showAlert('You do not have permission to perform calculations', 'warning');
            return;
        }

        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/${settlementData.loan_id}/early-settlement/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    settlement_date: settlementData.settlement_date,
                    penalty_rate: settlementData.penalty_rate
                }),
            });

            if (response.ok) {
                const data = await response.json();
                setSettlementResult(data);
                showAlert('Early settlement calculated successfully!', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to calculate early settlement');
            }
        } catch (error) {
            console.error('Error calculating early settlement:', error);
            showAlert(error.message, 'danger');
        } finally {
            setLoading(false);
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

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

    const handleInputChange = (formType, e) => {
        const { name, value } = e.target;

        switch (formType) {
            case 'installment':
                setInstallmentData(prev => ({ ...prev, [name]: value }));
                break;
            case 'schedule':
                setScheduleData(prev => ({ ...prev, [name]: value }));
                break;
            case 'eligibility':
                setEligibilityData(prev => ({ ...prev, [name]: value }));
                break;
            case 'settlement':
                setSettlementData(prev => ({ ...prev, [name]: value }));
                break;
        }
    };

    const clearForm = (formType) => {
        switch (formType) {
            case 'installment':
                setInstallmentData({
                    loan_amount: '',
                    interest_rate: '',
                    total_installments: '',
                    calculation_method: 'simple'
                });
                setInstallmentResult(null);
                break;
            case 'schedule':
                setScheduleData({
                    loan_amount: '',
                    interest_rate: '',
                    total_installments: '',
                    start_date: '',
                    calculation_method: 'simple'
                });
                setScheduleResult(null);
                break;
            case 'eligibility':
                setEligibilityData({
                    employee_id: '',
                    loan_type_id: '',
                    requested_amount: ''
                });
                setEligibilityResult(null);
                break;
            case 'settlement':
                setSettlementData({
                    loan_id: '',
                    settlement_date: '',
                    penalty_rate: '0'
                });
                setSettlementResult(null);
                break;
        }
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Loan Calculator" />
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
        <PageAccessGuard featureName="loan-calculator" requiredAction="view">
            <>
                <PageTitle subName="Loan Management" title="Loan Calculator" />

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
                                            active={activeTab === 'installment'}
                                            onClick={() => setActiveTab('installment')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                            Installment Calculator
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'schedule'}
                                            onClick={() => setActiveTab('schedule')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                            Amortization Schedule
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'eligibility'}
                                            onClick={() => setActiveTab('eligibility')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                            Eligibility Check
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'settlement'}
                                            onClick={() => setActiveTab('settlement')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:banknote-2-broken" className="me-1" />
                                            Early Settlement
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Installment Calculator Tab */}
                {activeTab === 'installment' && (
                    <Row>
                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Loan Installment Calculator</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="loan_amount"
                                                    value={installmentData.loan_amount}
                                                    onChange={(e) => handleInputChange('installment', e)}
                                                    placeholder="Enter loan amount"
                                                    step="0.01"
                                                    min="0"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="interest_rate"
                                                    value={installmentData.interest_rate}
                                                    onChange={(e) => handleInputChange('installment', e)}
                                                    placeholder="Enter interest rate"
                                                    step="0.01"
                                                    min="0"
                                                    max="100"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="total_installments"
                                                    value={installmentData.total_installments}
                                                    onChange={(e) => handleInputChange('installment', e)}
                                                    placeholder="Enter total installments"
                                                    min="1"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Calculation Method</Form.Label>
                                                <Form.Select
                                                    name="calculation_method"
                                                    value={installmentData.calculation_method}
                                                    onChange={(e) => handleInputChange('installment', e)}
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
                                            onClick={calculateInstallment}
                                            disabled={loading || !uiPermissions.canCalculate}
                                        >
                                            {loading ? (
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
                                            variant="outline-secondary"
                                            onClick={() => clearForm('installment')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Calculation Result</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {installmentResult ? (
                                        <div className="space-y-3">
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Loan Amount</label>
                                                        <div className="fw-medium">৳{formatCurrency(installmentResult.loan_amount)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Interest Rate</label>
                                                        <div className="fw-medium">{formatPercentage(installmentResult.interest_rate)}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Total Installments</label>
                                                        <div className="fw-medium">{installmentResult.total_installments}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Calculation Method</label>
                                                        <div className="fw-medium text-capitalize">{installmentResult.calculation_method}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <hr />

                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Monthly Installment</label>
                                                        <div className="fw-bold text-primary fs-18">৳{formatCurrency(installmentResult.installment_amount)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Total Interest</label>
                                                        <div className="fw-medium text-warning">৳{formatCurrency(installmentResult.total_interest)}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Total Payable</label>
                                                        <div className="fw-medium text-success">৳{formatCurrency(installmentResult.total_payable)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Effective Rate</label>
                                                        <div className="fw-medium">{formatPercentage(installmentResult.effective_rate)}</div>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </div>
                                    ) : (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:calculator-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Calculation Yet</h5>
                                            <p className="text-muted">Enter loan details and click calculate to see results.</p>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Schedule Tab */}
                {activeTab === 'schedule' && (
                    <Row>
                        <Col lg={4}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Generate Amortization Schedule</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="loan_amount"
                                            value={scheduleData.loan_amount}
                                            onChange={(e) => handleInputChange('schedule', e)}
                                            placeholder="Enter loan amount"
                                            step="0.01"
                                            min="0"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="interest_rate"
                                            value={scheduleData.interest_rate}
                                            onChange={(e) => handleInputChange('schedule', e)}
                                            placeholder="Enter interest rate"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_installments"
                                            value={scheduleData.total_installments}
                                            onChange={(e) => handleInputChange('schedule', e)}
                                            placeholder="Enter total installments"
                                            min="1"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Start Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="start_date"
                                            value={scheduleData.start_date}
                                            onChange={(e) => handleInputChange('schedule', e)}
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Calculation Method</Form.Label>
                                        <Form.Select
                                            name="calculation_method"
                                            value={scheduleData.calculation_method}
                                            onChange={(e) => handleInputChange('schedule', e)}
                                        >
                                            <option value="simple">Simple Interest</option>
                                            <option value="compound">Compound Interest</option>
                                        </Form.Select>
                                    </Form.Group>

                                    <div className="d-flex gap-2">
                                        <Button
                                            variant="primary"
                                            onClick={generateSchedule}
                                            disabled={loading || !uiPermissions.canCalculate}
                                        >
                                            {loading ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Generating...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                    Generate
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            variant="outline-secondary"
                                            onClick={() => clearForm('schedule')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={8}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Amortization Schedule</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {scheduleResult ? (
                                        <>
                                            {/* Summary */}
                                            <Row className="mb-4">
                                                <Col md={3}>
                                                    <Card className="border-0 bg-primary bg-opacity-10">
                                                        <CardBody className="text-center p-3">
                                                            <div className="fw-bold text-primary">৳{formatCurrency(scheduleResult.summary.total_payable)}</div>
                                                            <small className="text-muted">Total Payable</small>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                                <Col md={3}>
                                                    <Card className="border-0 bg-warning bg-opacity-10">
                                                        <CardBody className="text-center p-3">
                                                            <div className="fw-bold text-warning">৳{formatCurrency(scheduleResult.summary.total_interest)}</div>
                                                            <small className="text-muted">Total Interest</small>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                                <Col md={3}>
                                                    <Card className="border-0 bg-success bg-opacity-10">
                                                        <CardBody className="text-center p-3">
                                                            <div className="fw-bold text-success">৳{formatCurrency(scheduleResult.summary.monthly_installment)}</div>
                                                            <small className="text-muted">Monthly Installment</small>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                                <Col md={3}>
                                                    <Card className="border-0 bg-info bg-opacity-10">
                                                        <CardBody className="text-center p-3">
                                                            <div className="fw-bold text-info">{scheduleResult.schedule.length}</div>
                                                            <small className="text-muted">Total Installments</small>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                            </Row>

                                            {/* Schedule Table */}
                                            <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                                <Table striped size="sm">
                                                    <thead className="bg-light-subtle sticky-top">
                                                        <tr>
                                                            <th>#</th>
                                                            <th>Due Date</th>
                                                            <th>Installment</th>
                                                            <th>Principal</th>
                                                            <th>Interest</th>
                                                            <th>Balance</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {scheduleResult.schedule.map((item, index) => (
                                                            <tr key={index}>
                                                                <td>{item.installment_number}</td>
                                                                <td>{formatDate(item.due_date)}</td>
                                                                <td>৳{formatCurrency(item.installment_amount)}</td>
                                                                <td>৳{formatCurrency(item.principal_amount)}</td>
                                                                <td>৳{formatCurrency(item.interest_amount)}</td>
                                                                <td>৳{formatCurrency(item.balance_after)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Schedule Generated</h5>
                                            <p className="text-muted">Enter loan details and generate schedule to view amortization table.</p>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Eligibility Check Tab */}
                {activeTab === 'eligibility' && (
                    <Row>
                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Loan Eligibility Check</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="employee_id"
                                            value={eligibilityData.employee_id}
                                            onChange={(e) => handleInputChange('eligibility', e)}
                                        >
                                            <option value="">Select Employee</option>
                                            {employees.map(employee => (
                                                <option key={employee.employee_id} value={employee.employee_id}>
                                                    {employee.employee_first_name} {employee.employee_last_name} ({employee.employee_id})
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="loan_type_id"
                                            value={eligibilityData.loan_type_id}
                                            onChange={(e) => handleInputChange('eligibility', e)}
                                        >
                                            <option value="">Select Loan Type</option>
                                            {loanTypes.map(loanType => (
                                                <option key={loanType.id} value={loanType.id}>
                                                    {loanType.loan_name} (Max: ৳{formatCurrency(loanType.max_loan_amount)})
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Requested Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="requested_amount"
                                            value={eligibilityData.requested_amount}
                                            onChange={(e) => handleInputChange('eligibility', e)}
                                            placeholder="Enter requested amount"
                                            step="0.01"
                                            min="0"
                                        />
                                    </Form.Group>

                                    <div className="d-flex gap-2">
                                        <Button
                                            variant="primary"
                                            onClick={checkEligibility}
                                            disabled={loading || !uiPermissions.canCalculate}
                                        >
                                            {loading ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Checking...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                                    Check Eligibility
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            variant="outline-secondary"
                                            onClick={() => clearForm('eligibility')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Eligibility Result</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {eligibilityResult ? (
                                        <div>
                                            <div className="text-center mb-4">
                                                <div className={`fs-48 mb-3 ${eligibilityResult.eligible ? 'text-success' : 'text-danger'}`}>
                                                    <IconifyIcon icon={eligibilityResult.eligible ? 'solar:check-circle-broken' : 'solar:close-circle-broken'} />
                                                </div>
                                                <h5 className={eligibilityResult.eligible ? 'text-success' : 'text-danger'}>
                                                    {eligibilityResult.eligible ? 'Eligible for Loan' : 'Not Eligible'}
                                                </h5>
                                            </div>

                                            <Row className="mb-3">
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Recommended Amount</label>
                                                        <div className="fw-medium">৳{formatCurrency(eligibilityResult.recommended_amount)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Estimated Installment</label>
                                                        <div className="fw-medium">৳{formatCurrency(eligibilityResult.estimated_installment)}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <div className="mb-3">
                                                <label className="form-label text-muted">Eligibility Checks</label>
                                                <div className="border rounded p-3">
                                                    {eligibilityResult.checks && eligibilityResult.checks.map((check, index) => (
                                                        <div key={index} className="d-flex align-items-center justify-content-between mb-2">
                                                            <span>{check.check}</span>
                                                            <Badge bg={check.passed ? 'success' : 'danger'}>
                                                                {check.passed ? 'Passed' : 'Failed'}
                                                            </Badge>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Eligibility Check</h5>
                                            <p className="text-muted">Select employee and loan type to check eligibility.</p>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Early Settlement Tab */}
                {activeTab === 'settlement' && (
                    <Row>
                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Early Settlement Calculator</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Active Loan <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="loan_id"
                                            value={settlementData.loan_id}
                                            onChange={(e) => handleInputChange('settlement', e)}
                                        >
                                            <option value="">Select Active Loan</option>
                                            {loans.map(loan => (
                                                <option key={loan.id} value={loan.id}>
                                                    {loan.employee_name} - {loan.loan_type_name} (৳{formatCurrency(loan.remaining_balance)} remaining)
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Settlement Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="settlement_date"
                                            value={settlementData.settlement_date}
                                            onChange={(e) => handleInputChange('settlement', e)}
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Penalty Rate (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="penalty_rate"
                                            value={settlementData.penalty_rate}
                                            onChange={(e) => handleInputChange('settlement', e)}
                                            placeholder="Enter penalty rate"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                        />
                                    </Form.Group>

                                    <div className="d-flex gap-2">
                                        <Button
                                            variant="primary"
                                            onClick={calculateEarlySettlement}
                                            disabled={loading || !uiPermissions.canCalculate}
                                        >
                                            {loading ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Calculating...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:banknote-2-broken" className="me-1" />
                                                    Calculate
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            variant="outline-secondary"
                                            onClick={() => clearForm('settlement')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            <Card>
                                <CardHeader>
                                    <CardTitle as={'h5'}>Settlement Calculation</CardTitle>
                                </CardHeader>
                                <CardBody>
                                    {settlementResult ? (
                                        <div>
                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Remaining Principal</label>
                                                        <div className="fw-medium">৳{formatCurrency(settlementResult.remaining_principal)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Accrued Interest</label>
                                                        <div className="fw-medium text-warning">৳{formatCurrency(settlementResult.accrued_interest)}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <Row>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Penalty Amount</label>
                                                        <div className="fw-medium text-danger">৳{formatCurrency(settlementResult.penalty_amount)}</div>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-3">
                                                        <label className="form-label text-muted">Settlement Date</label>
                                                        <div className="fw-medium">{formatDate(settlementResult.settlement_date)}</div>
                                                    </div>
                                                </Col>
                                            </Row>

                                            <hr />

                                            <Card className="border-0 bg-primary bg-opacity-10">
                                                <CardBody className="text-center p-3">
                                                    <label className="form-label text-muted">Total Settlement Amount</label>
                                                    <div className="fw-bold text-primary fs-18">৳{formatCurrency(settlementResult.total_settlement_amount)}</div>
                                                </CardBody>
                                            </Card>

                                            <div className="mt-3 text-center">
                                                <small className="text-muted">
                                                    Days since last payment: {settlementResult.days_since_last_payment}
                                                </small>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:banknote-2-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Settlement Calculation</h5>
                                            <p className="text-muted">Select a loan and calculate to see settlement amount.</p>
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

                    .fs-12 {
                        font-size: 0.75rem;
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

                    .sticky-top {
                        position: sticky;
                        top: 0;
                        z-index: 10;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanCalculatorPage;