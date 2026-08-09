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

const LoanCalculatorPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('installment');
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loanTypes, setLoanTypes] = useState([]);
    const [employeeSpecificLoanAmounts, setEmployeeSpecificLoanAmounts] = useState({});
    const [currentUser, setCurrentUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [showEligibilityEmployeeDropdown, setShowEligibilityEmployeeDropdown] = useState(false);
    const [eligibilityEmployeeSearchTerm, setEligibilityEmployeeSearchTerm] = useState('');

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

    const [validationErrors, setValidationErrors] = useState({
        installment: {},
        schedule: {},
        eligibility: {},
        settlement: {}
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
    }), [hasPermission, isSuperUser]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.position-relative')) {
                setShowEligibilityEmployeeDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    // ==================== API FUNCTIONS ====================

    const fetchLoans = useCallback(async () => {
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
            // console.error('Error fetching loans:', error);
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
                setLoanTypes(data.filter(type => type.is_active));
            }
        } catch (error) {
            // console.error('Error fetching loan types:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Add this function after the existing API functions
    const fetchEmployeeSpecificLoanAmounts = useCallback(async (employeeId) => {
        if (!employeeId || loanTypes.length === 0) return;

        try {
            const amounts = {};

            // For each loan type, check eligibility to get employee-specific max amount
            for (const loanType of loanTypes) {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/service_payroll/calculator/check-eligibility/`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${API_TOKEN}`,
                        },
                        body: JSON.stringify({
                            employee_id: employeeId,
                            loan_type_id: String(loanType.id),
                            requested_amount: 1 // Minimal amount just to get the max limit
                        }),
                    });

                    if (response.ok) {
                        const data = await response.json();
                        amounts[loanType.id] = data.details?.max_loan_amount || loanType.max_loan_amount;
                    }
                } catch (error) {
                    // Fallback to original amount if API fails
                    amounts[loanType.id] = loanType.max_loan_amount;
                }
            }

            setEmployeeSpecificLoanAmounts(amounts);
        } catch (error) {
            console.error('Error fetching employee-specific loan amounts:', error);
        }
    }, [API_BASE_URL, API_TOKEN, loanTypes]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchLoans();
            fetchEmployees();
            fetchLoanTypes();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchLoans, fetchEmployees, fetchLoanTypes]);

    useEffect(() => {
        const username = localStorage.getItem('username');
        const isUserAdmin = username === 'admin';
        setIsAdmin(isUserAdmin);

        // If not admin, find and auto-select current user
        if (!isUserAdmin && employees.length > 0 && username) {
            const loggedInUser = employees.find(emp =>
                emp.employee_id === username ||
                emp.username === username // adjust this based on your user identification logic
            );

            if (loggedInUser && !eligibilityData.employee_id) {
                setCurrentUser(loggedInUser);
                setEligibilityData(prev => ({ ...prev, employee_id: loggedInUser.employee_id }));
                // Fetch employee-specific loan amounts for the current user
                fetchEmployeeSpecificLoanAmounts(loggedInUser.employee_id);
            }
        }
    }, [employees, isAdmin, eligibilityData.employee_id, fetchEmployeeSpecificLoanAmounts]);

    const calculateInstallment = async () => {
        if (!uiPermissions.canCalculate) {
            showAlert('You do not have permission to perform calculations', 'warning');
            return;
        }

        // Add validation check
        if (!validateInstallmentForm()) {
            showAlert('Please fill in all required fields correctly', 'danger');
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
            // console.error('Error calculating installment:', error);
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

        // Add validation check
        if (!validateScheduleForm()) {
            showAlert('Please fill in all required fields correctly', 'danger');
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
            // console.error('Error generating schedule:', error);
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

        // Add validation check
        if (!validateEligibilityForm()) {
            showAlert('Please fill in all required fields correctly', 'danger');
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
            // console.error('Error checking eligibility:', error);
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

        // Add validation check
        if (!validateSettlementForm()) {
            showAlert('Please fill in all required fields correctly', 'danger');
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
            // console.error('Error calculating early settlement:', error);
            showAlert(error.message, 'danger');
        } finally {
            setLoading(false);
        }
    };

    const validateInstallmentForm = () => {
        const errors = {};

        if (!installmentData.loan_amount || parseFloat(installmentData.loan_amount) <= 0) {
            errors.loan_amount = 'Loan amount is required and must be greater than 0';
        }

        if (!installmentData.interest_rate || parseFloat(installmentData.interest_rate) < 0) {
            errors.interest_rate = 'Interest rate is required and must be 0 or greater';
        }

        if (!installmentData.total_installments || parseInt(installmentData.total_installments) <= 0) {
            errors.total_installments = 'Total installments is required and must be greater than 0';
        }

        setValidationErrors(prev => ({ ...prev, installment: errors }));
        return Object.keys(errors).length === 0;
    };

    const validateScheduleForm = () => {
        const errors = {};

        if (!scheduleData.loan_amount || parseFloat(scheduleData.loan_amount) <= 0) {
            errors.loan_amount = 'Loan amount is required and must be greater than 0';
        }

        if (!scheduleData.interest_rate || parseFloat(scheduleData.interest_rate) < 0) {
            errors.interest_rate = 'Interest rate is required and must be 0 or greater';
        }

        if (!scheduleData.total_installments || parseInt(scheduleData.total_installments) <= 0) {
            errors.total_installments = 'Total installments is required and must be greater than 0';
        }

        if (!scheduleData.start_date) {
            errors.start_date = 'Start date is required';
        }

        setValidationErrors(prev => ({ ...prev, schedule: errors }));
        return Object.keys(errors).length === 0;
    };

    // Update the validateEligibilityForm function
    const validateEligibilityForm = () => {
        const errors = {};

        if (!eligibilityData.employee_id) {
            errors.employee_id = 'Employee selection is required';
        }

        if (!eligibilityData.loan_type_id) {
            errors.loan_type_id = 'Loan type selection is required';
        }

        if (!eligibilityData.requested_amount || parseFloat(eligibilityData.requested_amount) <= 0) {
            errors.requested_amount = 'Requested amount is required and must be greater than 0';
        } else if (eligibilityData.loan_type_id && eligibilityData.employee_id) {
            // Check against employee-specific max amount
            const maxAmount = employeeSpecificLoanAmounts[eligibilityData.loan_type_id];
            if (maxAmount && parseFloat(eligibilityData.requested_amount) > parseFloat(maxAmount)) {
                errors.requested_amount = `Requested amount cannot exceed ৳${formatCurrency(maxAmount)} for this employee`;
            }
        }

        setValidationErrors(prev => ({ ...prev, eligibility: errors }));
        return Object.keys(errors).length === 0;
    };

    const validateSettlementForm = () => {
        const errors = {};

        if (!settlementData.loan_id) {
            errors.loan_id = 'Loan selection is required';
        }

        if (!settlementData.settlement_date) {
            errors.settlement_date = 'Settlement date is required';
        }

        setValidationErrors(prev => ({ ...prev, settlement: errors }));
        return Object.keys(errors).length === 0;
    };

    // ==================== HELPER FUNCTIONS ====================

    const getEmployeeNameForEligibility = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    const handleEmployeeSelectForEligibility = (employeeId) => {
        setEligibilityData(prev => ({ ...prev, employee_id: employeeId, loan_type_id: '', requested_amount: '' })); // Reset dependent fields
        setEligibilityEmployeeSearchTerm('');
        setShowEligibilityEmployeeDropdown(false);
        // Fetch employee-specific loan amounts
        if (employeeId) {
            fetchEmployeeSpecificLoanAmounts(employeeId);
        }
    };

    const getFilteredEmployeesForEligibility = (searchTerm) => {
        let availableEmployees = employees;

        // If not admin, only show current user
        if (!isAdmin && currentUser) {
            availableEmployees = [currentUser];
        }

        if (!searchTerm.trim()) return availableEmployees;
        const searchLower = searchTerm.toLowerCase();
        return availableEmployees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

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
                setValidationErrors(prev => ({ ...prev, installment: {} }));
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
                setValidationErrors(prev => ({ ...prev, schedule: {} }));
                break;
            case 'eligibility':
                if (isAdmin) {
                    setEligibilityData({
                        employee_id: '',
                        loan_type_id: '',
                        requested_amount: ''
                    });
                    setEligibilityEmployeeSearchTerm('');
                } else {
                    // For non-admin, keep the current user selected but clear other fields
                    setEligibilityData(prev => ({
                        employee_id: prev.employee_id, // Keep current user
                        loan_type_id: '',
                        requested_amount: ''
                    }));
                }
                setEligibilityResult(null);
                setEmployeeSpecificLoanAmounts({});
                setValidationErrors(prev => ({ ...prev, eligibility: {} }));
                break;
            case 'settlement':
                setSettlementData({
                    loan_id: '',
                    settlement_date: '',
                    penalty_rate: '0'
                });
                setSettlementResult(null);
                setValidationErrors(prev => ({ ...prev, settlement: {} }));
                break;
        }
    };

    // Helper function to render form field with validation
    const renderFormField = (formType, fieldName, label, type = 'text', options = {}) => {
        const errors = validationErrors[formType];
        const hasError = errors && errors[fieldName];

        return (
            <Form.Group className="mb-3">
                <Form.Label>
                    {label}
                    {options.required && <span className="text-danger"> *</span>}
                </Form.Label>
                <Form.Control
                    type={type}
                    name={fieldName}
                    value={getData(formType)[fieldName]}
                    onChange={(e) => {
                        handleInputChange(formType, e);
                        // Clear validation error when user starts typing
                        if (hasError) {
                            setValidationErrors(prev => ({
                                ...prev,
                                [formType]: {
                                    ...prev[formType],
                                    [fieldName]: ''
                                }
                            }));
                        }
                    }}
                    placeholder={options.placeholder}
                    step={options.step}
                    min={options.min}
                    max={options.max}
                    isInvalid={hasError}
                    {...(options.additionalProps || {})}
                />
                {hasError && (
                    <Form.Control.Feedback type="invalid">
                        {errors[fieldName]}
                    </Form.Control.Feedback>
                )}
            </Form.Group>
        );
    };

    // Helper function to get data based on form type
    const getData = (formType) => {
        switch (formType) {
            case 'installment':
                return installmentData;
            case 'schedule':
                return scheduleData;
            case 'eligibility':
                return eligibilityData;
            case 'settlement':
                return settlementData;
            default:
                return {};
        }
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Loan Calculator" />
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
                <PageTitle title="Loan Calculator" />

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
                                                    onChange={(e) => {
                                                        handleInputChange('installment', e);
                                                        // Clear validation error when user starts typing
                                                        if (validationErrors.installment?.loan_amount) {
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                installment: {
                                                                    ...prev.installment,
                                                                    loan_amount: ''
                                                                }
                                                            }));
                                                        }
                                                    }}
                                                    placeholder="Enter loan amount"
                                                    step="0.01"
                                                    min="0"
                                                    isInvalid={!!validationErrors.installment?.loan_amount}
                                                />
                                                {validationErrors.installment?.loan_amount && (
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.installment.loan_amount}
                                                    </Form.Control.Feedback>
                                                )}
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="interest_rate"
                                                    value={installmentData.interest_rate}
                                                    onChange={(e) => {
                                                        handleInputChange('installment', e);
                                                        if (validationErrors.installment?.interest_rate) {
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                installment: {
                                                                    ...prev.installment,
                                                                    interest_rate: ''
                                                                }
                                                            }));
                                                        }
                                                    }}
                                                    placeholder="Enter interest rate"
                                                    step="0.01"
                                                    min="0"
                                                    max="100"
                                                    isInvalid={!!validationErrors.installment?.interest_rate}
                                                />
                                                {validationErrors.installment?.interest_rate && (
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.installment.interest_rate}
                                                    </Form.Control.Feedback>
                                                )}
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
                                                    onChange={(e) => {
                                                        handleInputChange('installment', e);
                                                        if (validationErrors.installment?.total_installments) {
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                installment: {
                                                                    ...prev.installment,
                                                                    total_installments: ''
                                                                }
                                                            }));
                                                        }
                                                    }}
                                                    placeholder="Enter total installments"
                                                    min="1"
                                                    isInvalid={!!validationErrors.installment?.total_installments}
                                                />
                                                {validationErrors.installment?.total_installments && (
                                                    <Form.Control.Feedback type="invalid">
                                                        {validationErrors.installment.total_installments}
                                                    </Form.Control.Feedback>
                                                )}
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
                                        <AppButton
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
                                        </AppButton>
                                        <AppButton
                                            variant="outline-secondary"
                                            onClick={() => clearForm('installment')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </AppButton>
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
                                            onChange={(e) => {
                                                handleInputChange('schedule', e);
                                                if (validationErrors.schedule?.loan_amount) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        schedule: {
                                                            ...prev.schedule,
                                                            loan_amount: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            placeholder="Enter loan amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!validationErrors.schedule?.loan_amount}
                                        />
                                        {validationErrors.schedule?.loan_amount && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.schedule.loan_amount}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Interest Rate (%) <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="interest_rate"
                                            value={scheduleData.interest_rate}
                                            onChange={(e) => {
                                                handleInputChange('schedule', e);
                                                if (validationErrors.schedule?.interest_rate) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        schedule: {
                                                            ...prev.schedule,
                                                            interest_rate: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            placeholder="Enter interest rate"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                            isInvalid={!!validationErrors.schedule?.interest_rate}
                                        />
                                        {validationErrors.schedule?.interest_rate && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.schedule.interest_rate}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_installments"
                                            value={scheduleData.total_installments}
                                            onChange={(e) => {
                                                handleInputChange('schedule', e);
                                                if (validationErrors.schedule?.total_installments) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        schedule: {
                                                            ...prev.schedule,
                                                            total_installments: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            placeholder="Enter total installments"
                                            min="1"
                                            isInvalid={!!validationErrors.schedule?.total_installments}
                                        />
                                        {validationErrors.schedule?.total_installments && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.schedule.total_installments}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="start_date"
                                            value={scheduleData.start_date}
                                            onChange={(e) => {
                                                handleInputChange('schedule', e);
                                                if (validationErrors.schedule?.start_date) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        schedule: {
                                                            ...prev.schedule,
                                                            start_date: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            isInvalid={!!validationErrors.schedule?.start_date}
                                        />
                                        {validationErrors.schedule?.start_date && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.schedule.start_date}
                                            </Form.Control.Feedback>
                                        )}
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
                                        <AppButton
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
                                        </AppButton>
                                        <AppButton
                                            variant="outline-secondary"
                                            onClick={() => clearForm('schedule')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </AppButton>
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
                                        {isAdmin ? (
                                            // Admin view - show dropdown as before
                                            <div className="position-relative">
                                                <InputGroup>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search and select employee..."
                                                        value={eligibilityData.employee_id ? getEmployeeNameForEligibility(eligibilityData.employee_id) : eligibilityEmployeeSearchTerm}
                                                        onChange={(e) => {
                                                            setEligibilityEmployeeSearchTerm(e.target.value);
                                                            if (eligibilityData.employee_id) {
                                                                setEligibilityData(prev => ({ ...prev, employee_id: '' }));
                                                            }
                                                            // Clear validation error when user starts typing
                                                            if (validationErrors.eligibility?.employee_id) {
                                                                setValidationErrors(prev => ({
                                                                    ...prev,
                                                                    eligibility: {
                                                                        ...prev.eligibility,
                                                                        employee_id: ''
                                                                    }
                                                                }));
                                                            }
                                                        }}
                                                        onFocus={() => setShowEligibilityEmployeeDropdown(true)}
                                                        onBlur={() => setTimeout(() => setShowEligibilityEmployeeDropdown(false), 200)}
                                                        className={validationErrors.eligibility?.employee_id ? 'is-invalid' : ''}
                                                    />
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                </InputGroup>
                                                {showEligibilityEmployeeDropdown && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                                                        <div className="p-2">
                                                            {getFilteredEmployeesForEligibility(eligibilityEmployeeSearchTerm).map(employee => (
                                                                <div
                                                                    key={employee.employee_id}
                                                                    className="py-2 px-3 cursor-pointer hover-bg-light"
                                                                    onClick={() => handleEmployeeSelectForEligibility(employee.employee_id)}
                                                                >
                                                                    {employee.employee_full_name} ({employee.employee_id})
                                                                </div>
                                                            ))}
                                                            {getFilteredEmployeesForEligibility(eligibilityEmployeeSearchTerm).length === 0 && (
                                                                <div className="py-2 px-3 text-muted">
                                                                    <em>No employees found</em>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                                {validationErrors.eligibility?.employee_id && (
                                                    <div className="invalid-feedback d-block">
                                                        {validationErrors.eligibility.employee_id}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            // Non-admin view - show read-only current user
                                            <Form.Control
                                                type="text"
                                                value={currentUser ? `${currentUser.employee_full_name} (${currentUser.employee_id})` : 'Loading...'}
                                                readOnly
                                                className="bg-light"
                                            />
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="loan_type_id"
                                            value={eligibilityData.loan_type_id}
                                            onChange={(e) => {
                                                handleInputChange('eligibility', e);
                                                if (validationErrors.eligibility?.loan_type_id) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        eligibility: {
                                                            ...prev.eligibility,
                                                            loan_type_id: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            isInvalid={!!validationErrors.eligibility?.loan_type_id}
                                        >
                                            <option value="">Select Loan Type</option>
                                            {loanTypes.map(loanType => {
                                                const maxAmount = eligibilityData.employee_id && employeeSpecificLoanAmounts[loanType.id]
                                                    ? employeeSpecificLoanAmounts[loanType.id]
                                                    : loanType.max_loan_amount;

                                                return (
                                                    <option key={loanType.id} value={loanType.id}>
                                                        {loanType.loan_name} (Max: ৳{formatCurrency(maxAmount)})
                                                    </option>
                                                );
                                            })}
                                        </Form.Select>
                                        {validationErrors.eligibility?.loan_type_id && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.eligibility.loan_type_id}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Requested Amount <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="requested_amount"
                                            value={eligibilityData.requested_amount}
                                            onChange={(e) => {
                                                handleInputChange('eligibility', e);
                                                if (validationErrors.eligibility?.requested_amount) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        eligibility: {
                                                            ...prev.eligibility,
                                                            requested_amount: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            placeholder="Enter requested amount"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!validationErrors.eligibility?.requested_amount}
                                        />
                                        {validationErrors.eligibility?.requested_amount && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.eligibility.requested_amount}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <div className="d-flex gap-2">
                                        <AppButton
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
                                        </AppButton>
                                        <AppButton
                                            variant="outline-secondary"
                                            onClick={() => clearForm('eligibility')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </AppButton>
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
                                            onChange={(e) => {
                                                handleInputChange('settlement', e);
                                                if (validationErrors.settlement?.loan_id) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        settlement: {
                                                            ...prev.settlement,
                                                            loan_id: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            isInvalid={!!validationErrors.settlement?.loan_id}
                                        >
                                            <option value="">Select Active Loan</option>
                                            {loans.map(loan => (
                                                <option key={loan.id} value={loan.id}>
                                                    {loan.employee_name} - {loan.loan_type_name} (৳{formatCurrency(loan.remaining_balance)} remaining)
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {validationErrors.settlement?.loan_id && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.settlement.loan_id}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Settlement Date <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            name="settlement_date"
                                            value={settlementData.settlement_date}
                                            onChange={(e) => {
                                                handleInputChange('settlement', e);
                                                if (validationErrors.settlement?.settlement_date) {
                                                    setValidationErrors(prev => ({
                                                        ...prev,
                                                        settlement: {
                                                            ...prev.settlement,
                                                            settlement_date: ''
                                                        }
                                                    }));
                                                }
                                            }}
                                            isInvalid={!!validationErrors.settlement?.settlement_date}
                                        />
                                        {validationErrors.settlement?.settlement_date && (
                                            <Form.Control.Feedback type="invalid">
                                                {validationErrors.settlement.settlement_date}
                                            </Form.Control.Feedback>
                                        )}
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
                                        <AppButton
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
                                        </AppButton>
                                        <AppButton
                                            variant="outline-secondary"
                                            onClick={() => clearForm('settlement')}
                                        >
                                            <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                            Clear
                                        </AppButton>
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

                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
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