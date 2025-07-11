'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    InputGroup, Alert, Badge, Table, Spinner, Modal, ProgressBar
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const LeaveBalancesPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Hook for leave-balance permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-balance', ['view', 'create', 'update']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canManage: hasAnyPermission(['create', 'update']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // State Management
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [leaveBalances, setLeaveBalances] = useState([]);
    const [filteredBalances, setFilteredBalances] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedPolicy, setSelectedPolicy] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [searchTerm, setSearchTerm] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showCarryForwardModal, setShowCarryForwardModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedBalance, setSelectedBalance] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        employee: '',
        leave_policy: '',
        year: new Date().getFullYear(),
        total_used_days: '',
        carry_forward_balance: ''
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Year options (current year ± 5 years)
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 2; i <= currentYear + 2; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    // API Functions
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
            showAlert('Failed to load companies', 'danger');
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_employee/employee/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
        }
    };

    const fetchLeavePolicies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(data);
            }
        } catch (error) {
            console.error('Error fetching leave policies:', error);
            showAlert('Failed to load leave policies', 'danger');
        }
    };

    const fetchLeaveBalances = async () => {
        try {
            const params = new URLSearchParams();
            if (selectedCompany) params.append('company_id', selectedCompany);
            if (selectedEmployee) params.append('employee_id', selectedEmployee);
            if (selectedPolicy) params.append('policy_id', selectedPolicy);
            if (selectedYear) params.append('year', selectedYear);

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/fetch-all/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeaveBalances(data);
            }
        } catch (error) {
            console.error('Error fetching leave balances:', error);
            showAlert('Failed to load leave balances', 'danger');
        }
    };

    const createBalance = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave balance created successfully', 'success');
                fetchLeaveBalances();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create balance: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error creating balance:', error);
            showAlert('Failed to create leave balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateBalance = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${selectedBalance.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Leave balance updated successfully', 'success');
                fetchLeaveBalances();
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update balance: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error updating balance:', error);
            showAlert('Failed to update leave balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const carryForwardBalance = async (balanceId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to carry forward balances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/${balanceId}/carry-forward/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Balance carried forward successfully', 'success');
                fetchLeaveBalances();
            } else {
                const error = await response.json();
                showAlert(`Failed to carry forward: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error carrying forward balance:', error);
            showAlert('Failed to carry forward balance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const bulkCarryForward = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to carry forward balances', 'warning');
            return;
        }

        if (!selectedCompany) {
            showAlert('Please select a company for bulk carry forward', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/balances/bulk-carry-forward/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company_id: selectedCompany,
                    year: parseInt(selectedYear)
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(`${result.message}`, 'success');
                fetchLeaveBalances();
                setShowCarryForwardModal(false);
            } else {
                const error = await response.json();
                showAlert(`Failed to bulk carry forward: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error bulk carrying forward:', error);
            showAlert('Failed to bulk carry forward balances', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Modal Handlers
    const handleShowModal = (mode, balance = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create leave balances', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update leave balances', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedBalance(balance);

        if (mode === 'create') {
            setFormData({
                employee: selectedEmployee,
                leave_policy: selectedPolicy,
                year: parseInt(selectedYear),
                total_used_days: '0',
                carry_forward_balance: '0'
            });
        } else if (balance) {
            setFormData({
                employee: balance.employee,
                leave_policy: balance.leave_policy,
                year: balance.year,
                total_used_days: balance.total_used_days,
                carry_forward_balance: balance.carry_forward_balance
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedBalance(null);
        setFormData({
            employee: '',
            leave_policy: '',
            year: new Date().getFullYear(),
            total_used_days: '',
            carry_forward_balance: ''
        });
    };

    const handleSubmit = () => {
        if (modalMode === 'create') {
            createBalance();
        } else if (modalMode === 'edit') {
            updateBalance();
        }
    };

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const getEmployeeName = (empId) => {
        const emp = employees.find(e => e.employee_id === empId);
        return emp ? `${emp.employee_first_name} ${emp.employee_last_name}` : 'Unknown';
    };

    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    const getUsagePercentage = (used, total) => {
        if (total <= 0) return 0;
        return Math.min((used / total) * 100, 100);
    };

    const getUsageColor = (percentage) => {
        if (percentage <= 50) return 'success';
        if (percentage <= 80) return 'warning';
        return 'danger';
    };

    // ✅ PERMISSIONS: Modified initial data loading
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            console.log('✅ User has view permission, loading data...');
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchCompanies(),
                    fetchEmployees(),
                    fetchLeavePolicies()
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            console.log('❌ User does not have view permission');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // Load balances when filters change
    useEffect(() => {
        if (selectedCompany && uiPermissions.canView) {
            fetchLeaveBalances();
        }
    }, [selectedCompany, selectedEmployee, selectedPolicy, selectedYear, uiPermissions.canView]);

    // Filter balances
    useEffect(() => {
        let filtered = leaveBalances;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(balance =>
                balance.employee_name?.toLowerCase().includes(searchLower) ||
                balance.leave_type?.toLowerCase().includes(searchLower) ||
                balance.employee?.toString().includes(searchTerm)
            );
        }

        setFilteredBalances(filtered);
    }, [leaveBalances, searchTerm]);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Balances" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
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
                <PageTitle subName="Leave Management" title="Leave Balances" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading leave balances...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-balance" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Balances" />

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
                                        Employee Leave Balances
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canUpdate && (
                                            <Button
                                                variant="warning"
                                                onClick={() => setShowCarryForwardModal(true)}
                                                disabled={submitting || !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                                Bulk Carry Forward
                                            </Button>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={() => handleShowModal('create')}
                                                disabled={submitting}
                                            >
                                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                Add Balance
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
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
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">Year</Form.Label>
                                            <Form.Select
                                                value={selectedYear}
                                                onChange={(e) => setSelectedYear(e.target.value)}
                                            >
                                                {yearOptions.map(year => (
                                                    <option key={year.value} value={year.value}>
                                                        {year.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Employee</Form.Label>
                                            <Form.Select
                                                value={selectedEmployee}
                                                onChange={(e) => setSelectedEmployee(e.target.value)}
                                            >
                                                <option value="">All Employees</option>
                                                {employees
                                                    .filter(emp => !selectedCompany || emp.employee_company?.toString() === selectedCompany)
                                                    .map(emp => (
                                                        <option key={emp.employee_id} value={emp.employee_id}>
                                                            {emp.employee_first_name} {emp.employee_last_name} ({emp.employee_id})
                                                        </option>
                                                    ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by employee name..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody className="p-0">
                                {!selectedCompany ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:buildings-broken" className="fs-48 text-primary mb-3" />
                                        <h5 className="text-primary">Select a Company</h5>
                                        <p className="text-muted">
                                            Please select a company to view employee leave balances.
                                        </p>
                                    </div>
                                ) : filteredBalances.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Leave Balances Found</h5>
                                        <p className="text-muted">
                                            {leaveBalances.length === 0 ?
                                                'No leave balances found for the selected filters.' :
                                                'No balances match your current search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Employee</th>
                                                    <th>Leave Type</th>
                                                    <th>Year</th>
                                                    <th>Allocated</th>
                                                    <th>Used</th>
                                                    <th>Available</th>
                                                    <th>Carry Forward</th>
                                                    <th>Usage</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredBalances.map((balance, idx) => {
                                                    const policy = leavePolicies.find(p => p.id === balance.leave_policy);
                                                    const allocatedDays = policy ? policy.leave_days_per_year : 0;
                                                    const usedDays = balance.total_used_days || 0;
                                                    const carryForward = balance.carry_forward_balance || 0;
                                                    const availableDays = allocatedDays + carryForward - usedDays;
                                                    const usagePercentage = getUsagePercentage(usedDays, allocatedDays + carryForward);

                                                    return (
                                                        <tr key={balance.id}>
                                                            <td>{idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <div className="avatar-sm bg-light rounded-circle d-flex align-items-center justify-content-center me-2">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-muted" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="fw-medium">{balance.employee_name}</div>
                                                                        <small className="text-muted">ID: {balance.employee}</small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg="info">{balance.leave_type}</Badge>
                                                            </td>
                                                            <td>
                                                                <Badge bg="secondary">{balance.year}</Badge>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium">{allocatedDays}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium text-danger">{usedDays}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className={`fw-medium ${availableDays > 0 ? 'text-success' : 'text-danger'}`}>
                                                                        {Math.max(0, availableDays)}
                                                                    </div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="text-center">
                                                                    <div className="fw-medium text-primary">{carryForward}</div>
                                                                    <small className="text-muted">days</small>
                                                                </div>
                                                            </td>
                                                            <td style={{ width: '120px' }}>
                                                                <div className="mb-1">
                                                                    <ProgressBar
                                                                        variant={getUsageColor(usagePercentage)}
                                                                        now={usagePercentage}
                                                                        style={{ height: '8px' }}
                                                                    />
                                                                </div>
                                                                <small className="text-muted">
                                                                    {usagePercentage.toFixed(1)}% used
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <Button
                                                                        variant="outline-info"
                                                                        size="sm"
                                                                        onClick={() => handleShowModal('view', balance)}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                    {uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => handleShowModal('edit', balance)}
                                                                            disabled={submitting}
                                                                            title="Edit Balance"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}
                                                                    {uiPermissions.canUpdate && availableDays > 0 && (
                                                                        <Button
                                                                            variant="outline-warning"
                                                                            size="sm"
                                                                            onClick={() => carryForwardBalance(balance.id)}
                                                                            disabled={submitting}
                                                                            title="Carry Forward to Next Year"
                                                                        >
                                                                            <IconifyIcon icon="solar:arrow-right-broken" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </CardBody>

                            <CardFooter>
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="text-muted">
                                        Showing {filteredBalances.length} of {leaveBalances.length} balances
                                    </span>
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>

                {/* Balance Form Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-add-broken" className="me-2" />
                            {modalMode === 'create' ? 'Create Leave Balance' :
                                modalMode === 'edit' ? 'Edit Leave Balance' : 'Balance Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.employee}
                                            onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            required
                                        >
                                            <option value="">Select Employee</option>
                                            {employees
                                                .filter(emp => !selectedCompany || emp.employee_company?.toString() === selectedCompany)
                                                .map(emp => (
                                                    <option key={emp.employee_id} value={emp.employee_id}>
                                                        {emp.employee_first_name} {emp.employee_last_name} ({emp.employee_id})
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Policy <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.leave_policy}
                                            onChange={(e) => setFormData({ ...formData, leave_policy: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            required
                                        >
                                            <option value="">Select Leave Policy</option>
                                            {leavePolicies
                                                .filter(policy => !selectedCompany || policy.company?.toString() === selectedCompany)
                                                .map(policy => (
                                                    <option key={policy.id} value={policy.id}>
                                                        {policy.leave_type} ({policy.leave_days_per_year} days)
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Year <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.year}
                                            onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                            disabled={modalMode === 'view' || submitting}
                                            required
                                        >
                                            {yearOptions.map(year => (
                                                <option key={year.value} value={year.value}>
                                                    {year.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Used Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.total_used_days}
                                            onChange={(e) => setFormData({ ...formData, total_used_days: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            min="0"
                                            placeholder="0"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Carry Forward</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.carry_forward_balance}
                                            onChange={(e) => setFormData({ ...formData, carry_forward_balance: e.target.value })}
                                            disabled={modalMode === 'view' || submitting}
                                            min="0"
                                            placeholder="0"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {modalMode === 'view' && selectedBalance && (
                                <div className="bg-light p-3 rounded">
                                    <h6>Balance Summary</h6>
                                    <div className="row">
                                        <div className="col-md-3">
                                            <strong>Available Balance:</strong><br />
                                            <span className="text-success fs-5">{selectedBalance.available_balance} days</span>
                                        </div>
                                        <div className="col-md-9">
                                            <div className="small text-muted">
                                                Allocated: {leavePolicies.find(p => p.id === selectedBalance.leave_policy)?.leave_days_per_year || 0} days |
                                                Used: {selectedBalance.total_used_days} days |
                                                Carry Forward: {selectedBalance.carry_forward_balance} days
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal} disabled={submitting}>
                            {modalMode === 'view' ? 'Close' : 'Cancel'}
                        </Button>
                        {modalMode !== 'view' && (
                            <Button
                                variant="primary"
                                onClick={handleSubmit}
                                disabled={submitting || !formData.employee || !formData.leave_policy}
                            >
                                {submitting ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-1" />
                                        {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        {modalMode === 'create' ? 'Create Balance' : 'Update Balance'}
                                    </>
                                )}
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Bulk Carry Forward Modal */}
                <Modal show={showCarryForwardModal} onHide={() => setShowCarryForwardModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:arrow-right-broken" className="me-2" />
                            Bulk Carry Forward
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            This will carry forward unused leave balances for all employees in the selected company from {selectedYear} to {parseInt(selectedYear) + 1}.
                        </Alert>

                        <div className="mb-3">
                            <strong>Company:</strong> {companies.find(c => c.id.toString() === selectedCompany)?.name || 'None Selected'}
                        </div>
                        <div className="mb-3">
                            <strong>From Year:</strong> {selectedYear}
                        </div>
                        <div className="mb-3">
                            <strong>To Year:</strong> {parseInt(selectedYear) + 1}
                        </div>

                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-broken" className="me-2" />
                            This action cannot be undone. Please ensure you have selected the correct company and year.
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCarryForwardModal(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={bulkCarryForward}
                            disabled={submitting || !selectedCompany}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:arrow-right-broken" className="me-1" />
                                    Carry Forward All
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default LeaveBalancesPage;