'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, Tabs, Tab } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const PayrollRecordManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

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
    const [locations, setLocations] = useState([]); // Add this
    const [employees, setEmployees] = useState([]);
    const [payrollRecords, setPayrollRecords] = useState([]);
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
    const [exportPayrollRun, setExportPayrollRun] = useState(null);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [recordsSearchTerm, setRecordsSearchTerm] = useState('');
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportFormat, setExportFormat] = useState('excel');
    const [exporting, setExporting] = useState(false);
    const [exportLocations, setExportLocations] = useState('');
    const [showRecordsModal, setShowRecordsModal] = useState(false); // Add this
    const [exportType, setExportType] = useState('summary'); // Add this (summary or statement)

    // Modify filters state - remove payrollRunId, employeeId, status, dates
    const [filters, setFilters] = useState({
        companyId: '',
        locationId: '',
    });

    // Modal states
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);

    // Edit form states
    const [editData, setEditData] = useState({
        base_salary: '',
        total_allowances: '',
        total_overtime: '',
        total_bonuses: '',
        total_deductions: '',
        tax_deductions: '',
        loan_deductions: '',
        advance_deductions: '',
        total_working_days: '',
        days_worked: '',
        days_absent: '',
        days_on_leave: '',
        overtime_hours: '',
        remarks: ''
    });

    // Processing states
    const [submitting, setSubmitting] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Active tab
    const [activeTab, setActiveTab] = useState('records');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(15);

    // Search
    const [searchTerm, setSearchTerm] = useState('');

    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const fetchPayrollRunRecords = useCallback(async (payrollRunId) => {
        try {
            setLoadingRecords(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/?payroll_run_id=${payrollRunId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayrollRecords(data || []);
            } else {
                showAlert('Failed to fetch payroll records', 'danger');
            }
        } catch (error) {
            showAlert('Failed to fetch payroll records', 'danger');
        } finally {
            setLoadingRecords(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchCompanies(),
                fetchLocations(),
                fetchPayrollRuns(),
            ]);
        } catch (error) {
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchCompanies, fetchLocations, fetchPayrollRuns, showAlert]);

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
                setEditData({
                    base_salary: data.base_salary || '',
                    total_allowances: data.total_allowances || '',
                    total_overtime: data.total_overtime || '',
                    total_bonuses: data.total_bonuses || '',
                    total_deductions: data.total_deductions || '',
                    tax_deductions: data.tax_deductions || '',
                    loan_deductions: data.loan_deductions || '',
                    advance_deductions: data.advance_deductions || '',
                    total_working_days: data.total_working_days || '',
                    days_worked: data.days_worked || '',
                    days_absent: data.days_absent || '',
                    days_on_leave: data.days_on_leave || '',
                    overtime_hours: data.overtime_hours || '',
                    remarks: data.remarks || ''
                });
            }
        } catch (error) {
            // console.error('Error fetching record detail:', error);
            showAlert('Failed to fetch record details', 'danger');
        }
    };

    const updatePayrollRecord = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update payroll records', 'warning');
            return;
        }

        try {
            setSubmitting(true);

            // Calculate gross and Net Wages
            const grossSalary = parseFloat(editData.base_salary || 0) +
                parseFloat(editData.total_allowances || 0) +
                parseFloat(editData.total_overtime || 0) +
                parseFloat(editData.total_bonuses || 0);

            const netSalary = grossSalary - parseFloat(editData.total_deductions || 0);

            const updatePayload = {
                ...editData,
                gross_salary: grossSalary,
                net_salary: netSalary
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/payroll-records/${selectedRecord.id}/update/individual/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(updatePayload)
            });

            if (response.ok) {
                showAlert('Payroll record updated successfully', 'success');
                setShowEditModal(false);
                if (selectedPayrollRun?.id) fetchPayrollRunRecords(selectedPayrollRun.id);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to update payroll record', 'danger');
            }
        } catch (error) {
            // console.error('Error updating payroll record:', error);
            showAlert('Failed to update payroll record', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ==================== HELPER FUNCTIONS ====================

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const getPaymentStatusColor = (isPaid) => {
        return isPaid ? 'success' : 'warning';
    };

    const getPaymentStatusText = (isPaid) => {
        return isPaid ? 'Paid' : 'Pending';
    };

    // Filter and search data
    const filteredPayrollRuns = useMemo(() => {
        let filtered = payrollRuns;

        // Filter by company
        if (filters.companyId) {
            filtered = filtered.filter(run => run.company.toString() === filters.companyId);
        }

        // Filter by location
        if (filters.locationId) {
            filtered = filtered.filter(run =>
                run.location?.includes(parseInt(filters.locationId))  // Changed from locations to location
            );
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(run =>
                run.run_name?.toLowerCase().includes(searchLower) ||
                run.company_name?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [payrollRuns, filters, searchTerm]);

    const handleExport = async () => {
        try {
            setExporting(true);

            let url;
            const params = new URLSearchParams();

            // Check if this is a statement export (uses different endpoint)
            if (exportType === 'statement') {
                url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll-batch-doc/`;
                params.append('company', selectedPayrollRun.company);
                params.append('payroll_run_id', selectedPayrollRun.id);

                // // Add location if selected
                // if (exportLocations.length > 0) {
                //     params.append('location', exportLocations[0]); // Backend accepts single location
                // }
            } else {
                // Original export endpoint for summary
                url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll/`;
                params.append('company', selectedPayrollRun.company);
                params.append('type', exportFormat);
                params.append('payroll_run', selectedPayrollRun.id);

                // if (exportLocations.length > 0) {
                //     params.append('locations', exportLocations.join(','));
                // }
            }

            const response = await fetch(`${url}?${params}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();

                // Extract filename from Content-Disposition header
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/"/g, ''); // Remove any quotes
                    }
                }

                // Fallback filename if not provided by backend
                if (!filename) {
                    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
                    const fileExtension = exportType === 'statement' ? 'pdf' : (exportFormat === 'excel' ? 'xlsx' : 'pdf');
                    filename = `payroll_${exportType}_${selectedPayrollRun.run_name}_${timestamp}.${fileExtension}`;
                }

                // Create download link
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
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

    // Pagination
    const totalPages = Math.ceil(filteredPayrollRuns.length / itemsPerPage);
    const currentData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredPayrollRuns.slice(start, end);
    }, [filteredPayrollRuns, currentPage, itemsPerPage]);

    // Add this useMemo for filtering records in the modal
    const filteredModalRecords = useMemo(() => {
        if (!recordsSearchTerm.trim()) return payrollRecords;

        const searchLower = recordsSearchTerm.toLowerCase().trim();
        return payrollRecords.filter(record =>
            record.employee_name?.toLowerCase().includes(searchLower) ||
            record.employee_id_display?.toLowerCase().includes(searchLower)
        );
    }, [payrollRecords, recordsSearchTerm]);

    // Add this useMemo for modal summary stats
    const modalSummaryStats = useMemo(() => {
        return {
            totalGrossSalary: filteredModalRecords.reduce((sum, r) => sum + parseFloat(r.base_salary || 0), 0),
            totalGrossPay: filteredModalRecords.reduce((sum, r) => sum + parseFloat(r.gross_salary || 0), 0),
            totalDeductions: filteredModalRecords.reduce((sum, r) => sum + parseFloat(r.total_deductions || 0), 0),
            totalNetPay: filteredModalRecords.reduce((sum, r) => sum + parseFloat(r.net_salary || 0), 0),
            totalEmployees: filteredModalRecords.length
        };
    }, [filteredModalRecords]);

    // Effects
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    useEffect(() => {
        if (!filters.companyId) {
            setFilters(prev => ({ ...prev, locationId: '', payrollRunId: '', employeeId: '' }));
        }
    }, [filters.companyId]);

    useEffect(() => {
        if (!filters.locationId) {
            setFilters(prev => ({ ...prev, employeeId: '' }));
        }
    }, [filters.locationId]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Payroll Record Management" />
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
                <PageTitle title="Payroll Record Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading payroll records...</p>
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
                <PageTitle title="Payroll Record Management" />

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
                                    </CardTitle>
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
                                            <Form.Label>Location</Form.Label>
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
                                            <Form.Label>Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search payroll runs..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {currentData.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Payroll Runs Found</h5>
                                        <p className="text-muted">
                                            {filteredPayrollRuns.length === 0
                                                ? 'No payroll runs match your current filters.'
                                                : 'Try adjusting your search criteria.'
                                            }
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <Row className="g-3">
                                            {currentData.map((run) => (
                                                <Col md={6} lg={4} key={run.id}>
                                                    <Card className="border h-100">
                                                        <CardBody>
                                                            <div className="d-flex justify-content-between align-items-start mb-3">
                                                                <div className="flex-grow-1">
                                                                    <h5 className="mb-1">{run.run_name}</h5>
                                                                    <p className="text-muted mb-2 small">{run.company_name}</p>
                                                                    <Badge bg={
                                                                        run.status === 'APPROVED' ? 'success' :
                                                                            run.status === 'PAID' ? 'info' :
                                                                                run.status === 'PENDING' ? 'warning' : 'secondary'
                                                                    }>
                                                                        {run.status_display}
                                                                    </Badge>
                                                                </div>
                                                            </div>

                                                            <div className="mb-3">
                                                                <div className="d-flex justify-content-between mb-2">
                                                                    <small className="text-muted">Fiscal Period:</small>
                                                                    <small className="fw-medium">
                                                                        {run.pay_period_name}
                                                                    </small>
                                                                </div>
                                                                <div className="d-flex justify-content-between mb-2">
                                                                    <small className="text-muted">Locations:</small>
                                                                    <small className="fw-medium">{run.location_names || run.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || '—'}</small>
                                                                </div>
                                                                <div className="d-flex justify-content-between mb-2">
                                                                    <small className="text-muted">Employees:</small>
                                                                    <small className="fw-medium">{run.total_employees || 0}</small>
                                                                </div>
                                                                <div className="d-flex justify-content-between">
                                                                    <small className="text-muted">Total Net Pay:</small>
                                                                    <small className="fw-medium text-primary">
                                                                        {formatCurrency(run.total_net_pay || 0)}
                                                                    </small>
                                                                </div>
                                                            </div>

                                                            <div className="d-flex gap-2">
                                                                {!(run.status === 'DRAFT') && (
                                                                    <>
                                                                        <AppButton
                                                                            variant="primary"
                                                                            size="sm"
                                                                            className="flex-grow-1"
                                                                            onClick={() => {
                                                                                setSelectedPayrollRun(run);
                                                                                fetchPayrollRunRecords(run.id);
                                                                                setShowRecordsModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                                                            View
                                                                        </AppButton>
                                                                        {uiPermissions.canExport && (
                                                                            <AppButton
                                                                                variant="success"
                                                                                size="sm"
                                                                                className="flex-grow-1"
                                                                                onClick={() => {
                                                                                    setSelectedPayrollRun(run);
                                                                                    setShowExportModal(true);
                                                                                }}
                                                                            >
                                                                                <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                                                Export
                                                                            </AppButton>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </CardBody>
                                                    </Card>
                                                </Col>
                                            ))}
                                        </Row>

                                        {/* Pagination */}
                                        {totalPages > 1 && (
                                            <div className="d-flex justify-content-center mt-4">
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

                {/* Detail Modal */}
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
                                                <span>Gross Salary:</span>
                                                <span className="fw-medium" disabled={true}>{formatCurrency(selectedRecord.base_salary)}</span>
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
                                                <span className="fw-medium text-danger">{formatCurrency(selectedRecord.tax_deductions?.MonthlyTax)}</span>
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
                                                <span className="fw-bold">Net Wages:</span>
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
                        <AppButton variant="secondary" onClick={() => setShowDetailModal(false)}>
                            Close
                        </AppButton>
                        {/* {uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowDetailModal(false);
                                    setShowEditModal(true);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Record
                            </AppButton>
                        )} */}
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Payroll Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6>Salary Components</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Gross Salary</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="base_salary"
                                            value={editData.base_salary}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Allowances</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_allowances"
                                            value={editData.total_allowances}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Overtime</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_overtime"
                                            value={editData.total_overtime}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Bonuses</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_bonuses"
                                            value={editData.total_bonuses}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Deductions</h6>
                                    <hr />
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Tax Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="tax_deductions"
                                            value={editData.tax_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Loan Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="loan_deductions"
                                            value={editData.loan_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="advance_deductions"
                                            value={editData.advance_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Total Deductions</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            name="total_deductions"
                                            value={editData.total_deductions}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <h6 className="mt-3">Attendance</h6>
                                    <hr />
                                </Col>

                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Total Working Days</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="total_working_days"
                                            value={editData.total_working_days}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days Worked</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_worked"
                                            value={editData.days_worked}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days Absent</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_absent"
                                            value={editData.days_absent}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Days on Leave</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="days_on_leave"
                                            value={editData.days_on_leave}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Overtime Hours</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.1"
                                            name="overtime_hours"
                                            value={editData.overtime_hours}
                                            onChange={handleEditChange}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="remarks"
                                            value={editData.remarks}
                                            onChange={handleEditChange}
                                            placeholder="Any additional notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={updatePayrollRecord}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Record
                                </>
                            )}
                        </AppButton>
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
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label>Export Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={exportType}
                                        onChange={(e) => setExportType(e.target.value)}
                                        required
                                    >
                                        <option value="summary">Payroll Summary</option>
                                        {(selectedPayrollRun?.status === 'APPROVED' || selectedPayrollRun?.status === 'PAID' || selectedPayrollRun?.status === 'FINALIZED') && (
                                            <option value="statement">Salary Statement for Everyone</option>
                                        )}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        {exportType === 'summary' && "Export payroll summary with salary details"}
                                        {exportType === 'statement' && "Export individual payroll statements for all employees in a single PDF"}
                                    </Form.Text>
                                </Form.Group>
                            </Col>

                            {/* Only show format selection for summary */}
                            {exportType === 'summary' && (
                                <Col md={12} className='mt-3'>
                                    <Form.Group>
                                        <Form.Label>Export Format <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={exportFormat}
                                            onChange={(e) => setExportFormat(e.target.value)}
                                            required
                                        >
                                            <option value="pdf">PDF (.pdf)</option>
                                            {uiPermissions.canExport && (
                                                <option value="excel">Excel (.xlsx)</option>
                                            )}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            )}

                            {/* Location selection - optional for both types */}
                            {/* <Col md={12}>
                <Form.Group>
                    <Form.Label>Location (Optional)</Form.Label>
                    <Form.Select
                        value={exportLocations[0] || ''}
                        onChange={(e) => {
                            if (e.target.value) {
                                setExportLocations([e.target.value]);
                            } else {
                                setExportLocations([]);
                            }
                        }}
                    >
                        <option value="">All Locations</option>
                        {locations
                            .filter(location => !filters.companyId || location.company === selectedPayrollRun.company)
                            .map(location => (
                                <option key={location.id} value={location.id}>
                                    {location.name || location.location_name}
                                </option>
                            ))}
                    </Form.Select>
                    <Form.Text className="text-muted">
                        {exportType === 'statement' 
                            ? "Leave empty to export statements for all locations"
                            : "Leave empty to include all locations in summary"
                        }
                    </Form.Text>
                </Form.Group>
            </Col> */}

                            {selectedPayrollRun && (
                                <div className="bg-light p-3 rounded mt-3">
                                    <h6 className="mb-2">Payroll Run Details:</h6>
                                    <ul className="mb-0 small">
                                        <li>Run Name: {selectedPayrollRun.run_name}</li>
                                        <li>Company: {selectedPayrollRun.company_name}</li>
                                        <li>Pay Period: {selectedPayrollRun.pay_period_name}</li>
                                        <li>Locations: {selectedPayrollRun.location_names || selectedPayrollRun.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || '—'}</li>
                                        <li>Employees: {selectedPayrollRun.total_employees || 0}</li>
                                        <li>Status: {selectedPayrollRun.status_display}</li>
                                        <li>Export Type: {exportType === 'summary' ? 'Summary' : 'Statement'}</li>
                                    </ul>
                                </div>
                            )}
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowExportModal(false)} disabled={exporting}>
                            Cancel
                        </AppButton>
                        <AppButton variant="success" onClick={handleExport} disabled={exporting}>
                            {exporting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Export
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
                {/* Payroll Records Modal */}
                <Modal
                    show={showRecordsModal}
                    onHide={() => {
                        setShowRecordsModal(false);
                        setRecordsSearchTerm('');
                        setPayrollRecords([]);
                    }}
                    size="xl"
                    centered
                    fullscreen
                >
                    <Modal.Header closeButton className="border-bottom">
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            {selectedPayrollRun?.run_name} - Payroll Records
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="p-0">
                        {selectedPayrollRun && (
                            <>
                                {/* Fixed Header Section */}
                                <div className="p-3 border-bottom" style={{
                                    position: 'sticky',
                                    top: 0,
                                    zIndex: 100,
                                    backgroundColor: 'var(--bs-body-bg)'
                                }}>
                                    {/* Payroll Run Info */}
                                    <div className="bg-light p-3 rounded mb-3">
                                        <Row>
                                            <Col md={2}>
                                                <small className="text-muted">Company:</small>
                                                <div className="fw-medium">{selectedPayrollRun.company_name}</div>
                                            </Col>
                                            <Col md={2}>
                                                <small className="text-muted">Pay Period:</small>
                                                <div className="fw-medium">{selectedPayrollRun.pay_period_name}</div>
                                            </Col>
                                            <Col md={2}>
                                                <small className="text-muted">Locations:</small>
                                                <div className="fw-medium">{selectedPayrollRun.location_names || selectedPayrollRun.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || '—'}</div>
                                            </Col>
                                            <Col md={2}>
                                                <small className="text-muted">Status:</small>
                                                <div>
                                                    <Badge bg={
                                                        selectedPayrollRun.status === 'APPROVED' ? 'success' :
                                                            selectedPayrollRun.status === 'PAID' ? 'info' :
                                                                selectedPayrollRun.status === 'PENDING' ? 'warning' : 'secondary'
                                                    }>
                                                        {selectedPayrollRun.status_display}
                                                    </Badge>
                                                </div>
                                            </Col>
                                            <Col md={2}>
                                                <small className="text-muted">Employees:</small>
                                                <div className="fw-medium">{filteredModalRecords.length || 0}</div>
                                            </Col>
                                            <Col md={2}>
                                                <small className="text-muted">Total Net Pay:</small>
                                                <div className="fw-medium text-primary">{formatCurrency(modalSummaryStats.totalNetPay || 0)}</div>
                                            </Col>
                                        </Row>
                                    </div>

                                    {/* Search and Export */}
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <div className="position-relative" style={{ minWidth: '300px' }}>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search by employee name or ID..."
                                                value={recordsSearchTerm}
                                                onChange={(e) => setRecordsSearchTerm(e.target.value)}
                                                size="sm"
                                                style={{
                                                    paddingLeft: '2.5rem',
                                                    border: '1px solid var(--bs-border-color)',
                                                    borderRadius: '6px'
                                                }}
                                            />
                                            <IconifyIcon
                                                icon="solar:magnifer-broken"
                                                className="position-absolute top-50 translate-middle-y text-muted"
                                                style={{ left: '0.75rem', fontSize: '16px' }}
                                            />
                                            {recordsSearchTerm && (
                                                <AppButton
                                                    variant="link"
                                                    size="sm"
                                                    className="position-absolute top-50 translate-middle-y p-0 text-muted"
                                                    style={{ right: '0.5rem', fontSize: '14px' }}
                                                    onClick={() => setRecordsSearchTerm('')}
                                                    title="Clear search"
                                                >
                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                </AppButton>
                                            )}
                                        </div>

                                        <div className="d-flex align-items-center gap-2">
                                            {recordsSearchTerm && (
                                                <div className="text-muted small">
                                                    {filteredModalRecords.length} of {payrollRecords.length} employees
                                                </div>
                                            )}

                                            {uiPermissions.canExport && !loadingRecords && (
                                                <AppButton
                                                    variant="success"
                                                    size="sm"
                                                    onClick={() => {
                                                        setExportPayrollRun(selectedPayrollRun);
                                                        setShowExportModal(true);
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                    Export Data
                                                </AppButton>
                                            )}
                                        </div>
                                    </div>

                                    {/* Summary Cards */}
                                    <Row className="g-2">
                                        <Col md={3}>
                                            <Card className="border-0 bg-secondary bg-opacity-10">
                                                <CardBody className="text-center py-2">
                                                    <small className="text-muted d-block">Gross Salary</small>
                                                    <div className="fw-bold text-secondary">{formatCurrency(modalSummaryStats.totalGrossSalary)}</div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-primary bg-opacity-10">
                                                <CardBody className="text-center py-2">
                                                    <small className="text-muted d-block">Gross Pay</small>
                                                    <div className="fw-bold text-primary">{formatCurrency(modalSummaryStats.totalGrossPay)}</div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-danger bg-opacity-10">
                                                <CardBody className="text-center py-2">
                                                    <small className="text-muted d-block">Total Deductions</small>
                                                    <div className="fw-bold text-danger">{formatCurrency(modalSummaryStats.totalDeductions)}</div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-success bg-opacity-10">
                                                <CardBody className="text-center py-2">
                                                    <small className="text-muted d-block">Net Pay</small>
                                                    <div className="fw-bold text-success">{formatCurrency(modalSummaryStats.totalNetPay)}</div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                </div>

                                {/* Scrollable Table Content */}
                                <div style={{
                                    height: 'calc(100vh - 450px)',
                                    overflowY: 'auto',
                                    overflowX: 'auto'  // Add horizontal scroll
                                }}>
                                    {loadingRecords ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="mt-2 text-muted">Loading payroll records...</p>
                                        </div>
                                    ) : filteredModalRecords.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Records Found</h5>
                                            <p className="text-muted">
                                                {recordsSearchTerm ? 'No employees match your search criteria.' : 'No payroll records available.'}
                                            </p>
                                        </div>
                                    ) : (
                                        <Table striped hover className="mb-0" style={{ minWidth: '1400px' }}>  {/* Add minWidth for horizontal scroll */}
                                            <thead className="table-light" style={{
                                                position: 'sticky',
                                                top: 0,
                                                zIndex: 10,
                                                boxShadow: '0 2px 2px -1px rgba(0, 0, 0, 0.1)'  // Add shadow to sticky header
                                            }}>
                                                <tr>
                                                    <th style={{ minWidth: '150px', position: 'sticky', left: 0, backgroundColor: 'var(--bs-table-bg)', zIndex: 11 }}>Employee</th>
                                                    <th style={{ minWidth: '150px' }}>Location</th>
                                                    <th style={{ minWidth: '120px' }}>Department</th>
                                                    <th style={{ minWidth: '120px' }}>Designation</th>
                                                    <th style={{ minWidth: '120px', textAlign: 'right' }}>Gross Salary</th>
                                                    <th style={{ minWidth: '120px', textAlign: 'right' }}>Gross Pay</th>
                                                    <th style={{ minWidth: '120px', textAlign: 'right' }}>Deductions</th>
                                                    <th style={{ minWidth: '120px', textAlign: 'right' }}>Net Wages</th>
                                                    <th style={{ minWidth: '100px', textAlign: 'center' }}>Days Worked</th>
                                                    <th style={{ minWidth: '100px', textAlign: 'center' }}>Absent</th>
                                                    <th style={{ minWidth: '100px', textAlign: 'center' }}>OT Hours</th>
                                                    <th style={{ minWidth: '100px', textAlign: 'center' }}>Status</th>
                                                    {/* <th style={{ minWidth: '80px', textAlign: 'center', position: 'sticky', right: 0, backgroundColor: 'var(--bs-table-bg)', zIndex: 11 }}>Actions</th> */}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredModalRecords.map((record, index) => (
                                                    <tr key={record.id}>
                                                        <td style={{ position: 'sticky', left: 0, backgroundColor: index % 2 === 0 ? 'var(--bs-table-striped-bg)' : 'var(--bs-table-bg)', zIndex: 9 }}>
                                                            <div className="fw-medium">{record.employee_name}</div>
                                                            <small className="text-muted">ID: {record.employee_id_display}</small>
                                                        </td>
                                                        <td>{record.employee_payroll_location || record.employee_working_location}</td>
                                                        <td>{record.employee_department || '-'}</td>
                                                        <td>{record.employee_designation || '-'}</td>
                                                        <td style={{ textAlign: 'right' }}>{formatCurrency(record.base_salary)}</td>
                                                        <td style={{ textAlign: 'right' }} className="fw-bold text-primary">
                                                            {formatCurrency(record.gross_salary)}
                                                        </td>
                                                        <td style={{ textAlign: 'right' }} className="text-danger">
                                                            {formatCurrency(record.total_deductions)}
                                                        </td>
                                                        <td style={{ textAlign: 'right' }} className="fw-bold text-success">
                                                            {formatCurrency(record.net_salary)}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <div>{record.days_worked}</div>
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            {record.days_absent > 0 ? (
                                                                <Badge bg="warning">{record.days_absent}</Badge>
                                                            ) : (
                                                                <span className="text-muted">0</span>
                                                            )}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <Badge bg={record.overtime_hours > 0 ? "info" : "secondary"}>
                                                                {parseFloat(record.overtime_hours || 0).toFixed(1)}h
                                                            </Badge>
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <Badge bg={record.is_paid ? 'success' : 'warning'}>
                                                                {record.is_paid ? 'Paid' : 'Pending'}
                                                            </Badge>
                                                        </td>
                                                        {/* <td style={{ textAlign: 'center', position: 'sticky', right: 0, backgroundColor: index % 2 === 0 ? 'var(--bs-table-striped-bg)' : 'var(--bs-table-bg)', zIndex: 9 }}>
                                            <AppButton
                                                variant="soft-primary"
                                                size="sm"
                                                onClick={() => {
                                                    fetchRecordDetail(record.id);
                                                    setShowDetailModal(true);
                                                }}
                                                title="View Details"
                                            >
                                                <IconifyIcon icon="solar:eye-broken" />
                                            </AppButton>
                                        </td> */}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    )}
                                </div>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-top">
                        <div className="d-flex justify-content-between align-items-center w-100">
                            <div className="text-muted small">
                                {filteredModalRecords.length} employees
                                {recordsSearchTerm && filteredModalRecords.length !== payrollRecords.length && (
                                    <span className="text-info ms-1">(filtered from {payrollRecords.length})</span>
                                )}
                            </div>
                            <AppButton
                                variant="secondary"
                                onClick={() => {
                                    setShowRecordsModal(false);
                                    setRecordsSearchTerm('');
                                    setPayrollRecords([]);
                                }}
                            >
                                Close
                            </AppButton>
                        </div>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default PayrollRecordManagementPage;