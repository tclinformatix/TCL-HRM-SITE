'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, ButtonGroup
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const PayrollRunManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('payroll-run-management', [
        'view', 'create', 'update', 'delete', 'approve', 'generate', 'export'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canGenerate: hasPermission('generate'),
        canExport: hasPermission('export'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'approve']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // States
    const [loading, setLoading] = useState(true);
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [employees, setEmployees] = useState([]);

    // Filter states
    const [filters, setFilters] = useState({
        companyId: '',
        status: '',
        startDate: '',
        endDate: ''
    });

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showCalculationModal, setShowCalculationModal] = useState(false);
    const [showExcelModal, setShowExcelModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showSummaryModal, setShowSummaryModal] = useState(false);
    const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
    const [payrollSummary, setPayrollSummary] = useState(null);

    // Form states
    const [formData, setFormData] = useState({
        company: '',
        pay_period: '',
        run_name: '',
        notes: ''
    });

    // Calculation states
    const [calculationData, setCalculationData] = useState({
        include_overtime: true,
        include_bonuses: true,
        include_loans: true,
        include_advances: true,
        allowance_taxable: true,
        overtime_taxable: true,
        bonus_taxable: true,
        employee_ids: [],
        generate_excel_file: true
    });

    // Excel-like data for payroll calculation results
    const [excelData, setExcelData] = useState([]);
    const [originalExcelData, setOriginalExcelData] = useState([]);
    const [hasExcelChanges, setHasExcelChanges] = useState(false);

    // Processing states
    const [submitting, setSubmitting] = useState(false);
    const [calculating, setCalculating] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Active tab
    const [activeTab, setActiveTab] = useState('list');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // ==================== API FUNCTIONS ====================

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchPayrollRuns(),
                fetchCompanies(),
                fetchPayPeriods()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchPayrollRuns = async () => {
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
            console.error('Error fetching payroll runs:', error);
        }
    };

    const fetchCompanies = async () => {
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
            console.error('Error fetching companies:', error);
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
                setPayPeriods(data || []);
            }
        } catch (error) {
            console.error('Error fetching pay periods:', error);
        }
    };

    const fetchEmployees = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employee-basic-information/fetch-by-company/?company_id=${companyId}`, {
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

    const createPayrollRun = async () => {
        if (!uiPermissions.canCreate && !selectedPayrollRun) {
            showAlert('You do not have permission to create payroll runs', 'warning');
            return;
        }

        if (!uiPermissions.canUpdate && selectedPayrollRun) {
            showAlert('You do not have permission to update payroll runs', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const url = selectedPayrollRun
                ? `${API_BASE_URL}/api/service_payroll/payroll-runs/${selectedPayrollRun.id}/update/`
                : `${API_BASE_URL}/api/service_payroll/payroll-runs/create/`;

            const method = selectedPayrollRun ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert(`Payroll run ${selectedPayrollRun ? 'updated' : 'created'} successfully`, 'success');
                setShowCreateModal(false);
                resetForm();
                setSelectedPayrollRun(null);
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || `Failed to ${selectedPayrollRun ? 'update' : 'create'} payroll run`, 'danger');
            }
        } catch (error) {
            console.error(`Error ${selectedPayrollRun ? 'updating' : 'creating'} payroll run:`, error);
            showAlert(`Failed to ${selectedPayrollRun ? 'update' : 'create'} payroll run`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const calculatePayroll = async (payrollRunId) => {
        if (!uiPermissions.canGenerate) {
            showAlert('You do not have permission to calculate payroll', 'warning');
            return;
        }

        try {
            setCalculating(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/calculate/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(calculationData)
            });

            if (response.ok) {
                const result = await response.json();
                showAlert('Payroll calculated successfully', 'success');

                // Load calculation results into Excel-like interface
                await loadCalculationResults(payrollRunId);
                setShowExcelModal(true);
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to calculate payroll', 'danger');
            }
        } catch (error) {
            console.error('Error calculating payroll:', error);
            showAlert('Failed to calculate payroll', 'danger');
        } finally {
            setCalculating(false);
            setShowCalculationModal(false);
        }
    };

    const loadCalculationResults = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/?payroll_run_id=${payrollRunId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setExcelData(data || []);
                setOriginalExcelData(JSON.parse(JSON.stringify(data || [])));
                setHasExcelChanges(false);
            }
        } catch (error) {
            console.error('Error loading calculation results:', error);
        }
    };

    const updatePayrollRun = async (payrollRunId, updateData) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll runs', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/update/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                showAlert('Payroll run updated successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to update payroll run', 'danger');
            }
        } catch (error) {
            console.error('Error updating payroll run:', error);
            showAlert('Failed to update payroll run', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deletePayrollRun = async (payrollRunId) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete payroll runs', 'warning');
            return;
        }

        if (!confirm('Are you sure you want to delete this payroll run?')) {
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Payroll run deleted successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete payroll run', 'danger');
            }
        } catch (error) {
            console.error('Error deleting payroll run:', error);
            showAlert('Failed to delete payroll run', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const approvePayroll = async (payrollRunId) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve payroll', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            // Get username from localStorage
            const username = localStorage.getItem('username') || localStorage.getItem('user_name') || 'CURRENT_USER';

            const approverData = {
                approved_by: username,
                approval_notes: 'Approved via system'
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/approve/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(approverData)
            });

            if (response.ok) {
                showAlert('Payroll approved successfully', 'success');
                setShowApprovalModal(false);
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to approve payroll', 'danger');
            }
        } catch (error) {
            console.error('Error approving payroll:', error);
            showAlert('Failed to approve payroll', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const finalizePayroll = async (payrollRunId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to finalize payroll', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/finalize/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Payroll finalized successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to finalize payroll', 'danger');
            }
        } catch (error) {
            console.error('Error finalizing payroll:', error);
            showAlert('Failed to finalize payroll', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const markAsPaid = async (payrollRunId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to mark payroll as paid', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/mark-paid/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    payment_date: new Date().toISOString().split('T')[0]
                })
            });

            if (response.ok) {
                showAlert('Payroll marked as paid successfully', 'success');
                fetchPayrollRuns();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to mark payroll as paid', 'danger');
            }
        } catch (error) {
            console.error('Error marking payroll as paid:', error);
            showAlert('Failed to mark payroll as paid', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const fetchPayrollSummary = async (payrollRunId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-runs/${payrollRunId}/summary/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollSummary(data);
                setShowSummaryModal(true);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to fetch payroll summary', 'danger');
            }
        } catch (error) {
            console.error('Error fetching payroll summary:', error);
            showAlert('Failed to fetch payroll summary', 'danger');
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const resetForm = () => {
        setFormData({
            company: '',
            pay_period: '',
            run_name: '',
            notes: ''
        });
        setSelectedPayrollRun(null);
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleCalculationChange = (e) => {
        const { name, value, type, checked } = e.target;
        setCalculationData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // Excel-like data update handler
    const handleExcelDataUpdate = (recordId, field, value) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        setExcelData(prev => {
            const updated = prev.map(record => {
                if (record.id === recordId) {
                    const updatedRecord = { ...record, [field]: parseFloat(value) || 0 };

                    // Recalculate totals
                    if (['base_salary', 'total_allowances', 'total_overtime', 'total_bonuses'].includes(field)) {
                        updatedRecord.gross_salary =
                            updatedRecord.base_salary +
                            updatedRecord.total_allowances +
                            updatedRecord.total_overtime +
                            updatedRecord.total_bonuses;

                        updatedRecord.net_salary = updatedRecord.gross_salary - updatedRecord.total_deductions;
                    }

                    if (field === 'total_deductions') {
                        updatedRecord.net_salary = updatedRecord.gross_salary - updatedRecord.total_deductions;
                    }

                    return updatedRecord;
                }
                return record;
            });

            setHasExcelChanges(true);
            return updated;
        });
    };

    const saveExcelChanges = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Update each modified record
            for (const record of excelData) {
                const originalRecord = originalExcelData.find(orig => orig.id === record.id);

                // Check if record has changes
                const hasChanges = Object.keys(record).some(key =>
                    key !== 'id' && record[key] !== originalRecord?.[key]
                );

                if (hasChanges) {
                    await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/${record.id}/update/`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${API_TOKEN}`,
                        },
                        body: JSON.stringify(record)
                    });
                }
            }

            showAlert('Payroll records updated successfully', 'success');
            setOriginalExcelData(JSON.parse(JSON.stringify(excelData)));
            setHasExcelChanges(false);

        } catch (error) {
            console.error('Error saving Excel changes:', error);
            showAlert('Failed to save changes', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'DRAFT': 'secondary',
            'PROCESSING': 'warning',
            'CALCULATED': 'info',
            'APPROVED': 'primary',
            'FINALIZED': 'success',
            'PAID': 'success',
            'CANCELLED': 'danger'
        };
        return statusColors[status] || 'secondary';
    };

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    // Filter data
    const filteredPayrollRuns = useMemo(() => {
        let filtered = payrollRuns;

        if (filters.companyId) {
            // Find the selected company name
            const selectedCompany = companies.find(company => company.id.toString() === filters.companyId);
            if (selectedCompany) {
                filtered = filtered.filter(run => run.company_name === selectedCompany.name);
            }
        }

        if (filters.status) {
            filtered = filtered.filter(run => run.status === filters.status);
        }

        return filtered;
    }, [payrollRuns, filters, companies]);

    // Pagination
    const totalPages = Math.ceil(filteredPayrollRuns.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredPayrollRuns.slice(start, end);
    }, [filteredPayrollRuns, currentPage, itemsPerPage]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    useEffect(() => {
        if (formData.company) {
            fetchEmployees(formData.company);
        }
    }, [formData.company]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />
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
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />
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
        <PageAccessGuard featureName="payroll-run-management" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Payroll Run Management" />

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
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Payroll Runs
                                        {uiPermissions.isReadOnly && (
                                            <Badge bg="secondary" className="ms-2">Read Only</Badge>
                                        )}
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={() => setShowCreateModal(true)}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Create Payroll Run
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
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                name="status"
                                                value={filters.status}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Status</option>
                                                <option value="DRAFT">Draft</option>
                                                <option value="PROCESSING">Processing</option>
                                                <option value="CALCULATED">Calculated</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="FINALIZED">Finalized</option>
                                                <option value="PAID">Paid</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:calculator-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Payroll Runs Found</h5>
                                        <p className="text-muted">Create your first payroll run to get started.</p>
                                        {uiPermissions.canCreate && (
                                            <Button
                                                variant="primary"
                                                onClick={() => setShowCreateModal(true)}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Payroll Run
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Run Name</th>
                                                        <th>Company</th>
                                                        <th>Pay Period</th>
                                                        <th>Status</th>
                                                        <th>Employees</th>
                                                        <th>Total Net Pay</th>
                                                        <th>Created</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentData.map((run) => (
                                                        <tr key={run.id}>
                                                            <td>
                                                                <div className="fw-medium">{run.run_name}</div>
                                                                {run.notes && (
                                                                    <small className="text-muted">{run.notes}</small>
                                                                )}
                                                            </td>
                                                            <td>{run.company_name}</td>
                                                            <td>{run.pay_period_name}</td>
                                                            <td>
                                                                <Badge bg={getStatusColor(run.status)}>
                                                                    {run.status}
                                                                </Badge>
                                                            </td>
                                                            <td>{run.total_employees}</td>
                                                            <td>{formatCurrency(run.total_net_pay)}</td>
                                                            <td>{new Date(run.created_at).toLocaleDateString()}</td>
                                                            <td>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    {/* View Details Button - Always visible */}
                                                                    <Button
                                                                        variant="outline-primary"
                                                                        size="sm"
                                                                        onClick={() => loadCalculationResults(run.id).then(() => setShowExcelModal(true))}
                                                                        title="View Details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>

                                                                    {/* Calculate Button - Only for DRAFT/PROCESSING */}
                                                                    {(run.status === 'DRAFT' || run.status === 'PROCESSING') && uiPermissions.canGenerate && (
                                                                        <Button
                                                                            variant="outline-info"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                setSelectedPayrollRun(run);
                                                                                setShowCalculationModal(true);
                                                                            }}
                                                                            title="Calculate Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:calculator-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Approve Button - Only for CALCULATED */}
                                                                    {run.status === 'CALCULATED' && uiPermissions.canApprove && (
                                                                        <Button
                                                                            variant="outline-success"
                                                                            size="sm"
                                                                            onClick={() => approvePayroll(run.id)}
                                                                            disabled={submitting}
                                                                            title="Approve Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Finalize Button - Only for APPROVED */}
                                                                    {run.status === 'APPROVED' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-warning"
                                                                            size="sm"
                                                                            onClick={() => finalizePayroll(run.id)}
                                                                            disabled={submitting}
                                                                            title="Finalize Payroll"
                                                                        >
                                                                            <IconifyIcon icon="solar:shield-check-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Mark as Paid Button - Only for FINALIZED */}
                                                                    {run.status === 'FINALIZED' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            onClick={() => markAsPaid(run.id)}
                                                                            disabled={submitting}
                                                                            title="Mark as Paid"
                                                                        >
                                                                            <IconifyIcon icon="solar:dollar-minimalistic-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Export Button - Always visible if user has permission */}
                                                                    {uiPermissions.canExport && (
                                                                        <Button
                                                                            variant="outline-secondary"
                                                                            size="sm"
                                                                            title="Export"
                                                                        >
                                                                            <IconifyIcon icon="solar:download-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Edit Button - For DRAFT status */}
                                                                    {run.status === 'DRAFT' && uiPermissions.canUpdate && (
                                                                        <Button
                                                                            variant="outline-secondary"
                                                                            size="sm"
                                                                            onClick={() => {
                                                                                setSelectedPayrollRun(run);
                                                                                setFormData({
                                                                                    company: run.company,
                                                                                    pay_period: run.pay_period,
                                                                                    run_name: run.run_name,
                                                                                    notes: run.notes || ''
                                                                                });
                                                                                setShowCreateModal(true);
                                                                            }}
                                                                            title="Edit"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Delete Button - For DRAFT status */}
                                                                    {run.status === 'DRAFT' && uiPermissions.canDelete && (
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            onClick={() => deletePayrollRun(run.id)}
                                                                            disabled={submitting}
                                                                            title="Delete"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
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

                {/* Create/Edit Payroll Run Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon={selectedPayrollRun ? "solar:pen-2-broken" : "solar:add-circle-broken"} className="me-2" />
                            {selectedPayrollRun ? 'Edit Payroll Run' : 'Create Payroll Run'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleFormChange}
                                            required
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
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="pay_period"
                                            value={formData.pay_period}
                                            onChange={handleFormChange}
                                            required
                                        >
                                            <option value="">Select Pay Period</option>
                                            {payPeriods
                                                .filter(period => !formData.company || period.company.toString() === formData.company)
                                                .map(period => (
                                                    <option key={period.id} value={period.id}>
                                                        {period.period_name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Run Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="run_name"
                                            value={formData.run_name}
                                            onChange={handleFormChange}
                                            placeholder="e.g., Regular Payroll - January 2025"
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Notes</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleFormChange}
                                            placeholder="Optional notes about this payroll run..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createPayrollRun}
                            disabled={submitting || !formData.company || !formData.pay_period || !formData.run_name}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {selectedPayrollRun ? 'Updating...' : 'Creating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {selectedPayrollRun ? 'Update Payroll Run' : 'Create Payroll Run'}
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Calculation Modal */}
                <Modal show={showCalculationModal} onHide={() => setShowCalculationModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                            Calculate Payroll
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6>Calculation Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_overtime"
                                        checked={calculationData.include_overtime}
                                        onChange={handleCalculationChange}
                                        label="Include Overtime"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_bonuses"
                                        checked={calculationData.include_bonuses}
                                        onChange={handleCalculationChange}
                                        label="Include Bonuses"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_loans"
                                        checked={calculationData.include_loans}
                                        onChange={handleCalculationChange}
                                        label="Include Loan Deductions"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="include_advances"
                                        checked={calculationData.include_advances}
                                        onChange={handleCalculationChange}
                                        label="Include Advance Deductions"
                                    />
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Tax Settings</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="allowance_taxable"
                                        checked={calculationData.allowance_taxable}
                                        onChange={handleCalculationChange}
                                        label="Include Taxable Allowances"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="overtime_taxable"
                                        checked={calculationData.overtime_taxable}
                                        onChange={handleCalculationChange}
                                        label="Tax Overtime Pay"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="bonus_taxable"
                                        checked={calculationData.bonus_taxable}
                                        onChange={handleCalculationChange}
                                        label="Tax Bonus Pay"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Check
                                        type="checkbox"
                                        name="generate_excel_file"
                                        checked={calculationData.generate_excel_file}
                                        onChange={handleCalculationChange}
                                        label="Generate Excel Report"
                                    />
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCalculationModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => calculatePayroll(selectedPayrollRun?.id)}
                            disabled={calculating || !selectedPayrollRun}
                        >
                            {calculating ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Calculating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:play-broken" className="me-1" />
                                    Start Calculation
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Excel-like Modal for Payroll Results */}
                <Modal show={showExcelModal} onHide={() => setShowExcelModal(false)} size="xl" fullscreen="lg-down">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:table-broken" className="me-2" />
                            Payroll Calculation Results
                            {hasExcelChanges && (
                                <Badge bg="warning" className="ms-2">
                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                    Changes Pending
                                </Badge>
                            )}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ padding: 0 }}>
                        <div style={{ height: '70vh', overflowY: 'auto' }}>
                            <Table striped bordered hover size="sm" className="mb-0">
                                <thead className="bg-light border-bottom sticky-top">
                                    <tr>
                                        <th style={{ minWidth: '120px' }}>Employee</th>
                                        <th style={{ minWidth: '100px' }}>Base Salary</th>
                                        <th style={{ minWidth: '100px' }}>Allowances</th>
                                        <th style={{ minWidth: '100px' }}>Overtime</th>
                                        <th style={{ minWidth: '100px' }}>Bonuses</th>
                                        <th style={{ minWidth: '100px' }}>Gross Salary</th>
                                        <th style={{ minWidth: '100px' }}>Deductions</th>
                                        <th style={{ minWidth: '100px' }}>Tax</th>
                                        <th style={{ minWidth: '100px' }}>Net Salary</th>
                                        <th style={{ minWidth: '80px' }}>Days Worked</th>
                                        <th style={{ minWidth: '80px' }}>OT Hours</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {excelData.map((record, index) => (
                                        <tr key={record.id || index}>
                                            <td>
                                                <div className="fw-medium" style={{ fontSize: '0.85rem' }}>
                                                    {record.employee_name}
                                                </div>
                                                <small className="text-muted">{record.employee_id_display}</small>
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={record.base_salary || 0}
                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'base_salary', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                    style={{ fontSize: '0.85rem' }}
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={record.total_allowances || 0}
                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'total_allowances', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                    style={{ fontSize: '0.85rem' }}
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={record.total_overtime || 0}
                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'total_overtime', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                    style={{ fontSize: '0.85rem' }}
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={record.total_bonuses || 0}
                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'total_bonuses', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                    style={{ fontSize: '0.85rem' }}
                                                />
                                            </td>
                                            <td>
                                                <div className="fw-bold" style={{ fontSize: '0.85rem' }}>
                                                    {formatCurrency(record.gross_salary)}
                                                </div>
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={record.total_deductions || 0}
                                                    onChange={(e) => handleExcelDataUpdate(record.id, 'total_deductions', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                    style={{ fontSize: '0.85rem' }}
                                                />
                                            </td>
                                            <td>
                                                <div style={{ fontSize: '0.85rem' }}>
                                                    {formatCurrency(record.tax_deductions)}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="fw-bold" style={{ fontSize: '0.85rem' }}>
                                                    {formatCurrency(record.net_salary)}
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontSize: '0.85rem' }}>
                                                    {record.days_worked || 0}/{record.total_working_days || 0}
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontSize: '0.85rem' }}>
                                                    {parseFloat(record.overtime_hours || 0).toFixed(1)}h
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <div className="d-flex justify-content-between align-items-center w-100">
                            <div>
                                <small className="text-muted">
                                    Showing {excelData.length} employee records
                                    {hasExcelChanges && (
                                        <span className="text-warning ms-2">
                                            • Unsaved changes detected
                                        </span>
                                    )}
                                </small>
                            </div>
                            <div className="d-flex gap-2">
                                {hasExcelChanges && uiPermissions.canUpdate && (
                                    <Button
                                        variant="outline-secondary"
                                        onClick={() => {
                                            setExcelData(JSON.parse(JSON.stringify(originalExcelData)));
                                            setHasExcelChanges(false);
                                        }}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                        Reset Changes
                                    </Button>
                                )}
                                <Button variant="secondary" onClick={() => setShowExcelModal(false)}>
                                    Close
                                </Button>
                                {hasExcelChanges && uiPermissions.canUpdate && (
                                    <Button
                                        variant="primary"
                                        onClick={saveExcelChanges}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <>
                                                <Spinner animation="border" size="sm" className="me-1" />
                                                Saving...
                                            </>
                                        ) : (
                                            <>
                                                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                                                Save Changes
                                            </>
                                        )}
                                    </Button>
                                )}
                                {uiPermissions.canExport && (
                                    <Button variant="success">
                                        <IconifyIcon icon="solar:download-broken" className="me-1" />
                                        Export Excel
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default PayrollRunManagementPage;