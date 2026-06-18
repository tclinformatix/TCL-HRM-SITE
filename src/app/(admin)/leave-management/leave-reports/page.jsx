'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, Nav, ProgressBar } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

const LeaveReportsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for leave-reports permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('leave-reports', ['view', 'export', 'generate']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canExport: hasPermission('export'),
        canGenerate: hasPermission('generate'),
        canManage: hasAnyPermission(['export', 'generate']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['export', 'generate']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Searchable Employee Dropdown Component
    const SearchableEmployeeDropdown = ({
        employees,
        value,
        onChange,
        placeholder = "Select Employee",
        isInvalid = false,
        name = "employee",
        disabled = false
    }) => {
        const [isOpen, setIsOpen] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');
        const [selectedEmployee, setSelectedEmployee] = useState(null);
        const dropdownRef = useRef(null);

        useEffect(() => {
            if (value) {
                const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
                setSelectedEmployee(employee);
            } else {
                setSelectedEmployee(null);
            }
        }, [value, employees]);

        useEffect(() => {
            const handleClickOutside = (event) => {
                if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                    setIsOpen(false);
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }, []);

        const filteredEmployees = useMemo(() => {
            if (!searchTerm) return employees;
            return employees.filter(employee =>
                `${employee.employee_full_name}`
                    .toLowerCase().includes(searchTerm.toLowerCase()) ||
                employee.employee_id?.toString().includes(searchTerm)
            );
        }, [employees, searchTerm]);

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
                    className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                    style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                >
                    <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                        {selectedEmployee ?
                            `${selectedEmployee.employee_full_name} (ID: ${selectedEmployee.employee_id})` :
                            placeholder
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
                            maxHeight: '350px',
                            overflow: 'auto'
                        }}
                    >
                        <div className="p-2 sticky-top">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search employees by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        {filteredEmployees.length === 0 ? (
                            <div className="dropdown-item-text text-muted text-center py-3">
                                No employees found
                            </div>
                        ) : (
                            filteredEmployees.map(employee => (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className="dropdown-item d-flex align-items-center"
                                    onClick={() => handleSelect(employee)}
                                >
                                    <div className="me-2">
                                        <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">
                                            {employee.employee_full_name}
                                        </div>
                                        <small className="text-muted">ID: {employee.employee_id}</small>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>
        );
    };

    // State Management
    const [activeTab, setActiveTab] = useState('employee');
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [reportData, setReportData] = useState(null);
    const [locations, setLocations] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [selectedLocationForDept, setSelectedLocationForDept] = useState('');


    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Year options (current year ± 3 years)
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 3; i <= currentYear + 1; i++) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, []);

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
    const fetchCompanies = useCallback(async () => {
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
            // console.error('Error fetching companies:', error);
            showAlert('Failed to load companies', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(data);
            }
        } catch (error) {
            showAlert('Failed to load locations', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(data);
            }
        } catch (error) {
            // console.error('Error fetching departments:', error);
            showAlert('Failed to load departments', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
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
            // console.error('Error fetching employees:', error);
            showAlert('Failed to load employees', 'danger');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const generateEmployeeReport = async () => {
        if (!selectedEmployee) {
            showAlert('Please select an employee', 'warning');
            return;
        }

        try {
            setGenerating(true);
            const params = new URLSearchParams({
                employee_id: selectedEmployee,
                year: selectedYear
            });

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/employee-summary/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setReportData(data);
                showAlert('Employee report generated successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to generate report: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error generating employee report:', error);
            showAlert('Failed to generate employee report', 'danger');
        } finally {
            setGenerating(false);
        }
    };

    const generateDepartmentReport = async () => {
        if (!selectedDepartment) {
            showAlert('Please select a department', 'warning');
            return;
        }

        if (!selectedLocationForDept) {
            showAlert('Please select a location', 'warning');
            return;
        }

        try {
            setGenerating(true);
            const params = new URLSearchParams({
                department_id: selectedDepartment,
                location_id: selectedLocationForDept, // Add location parameter
                year: selectedYear
            });

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/department-summary/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setReportData(data);
                showAlert('Department report generated successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to generate report: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to generate department report', 'danger');
        } finally {
            setGenerating(false);
        }
    };

    const generateCompanyReport = async () => {
        if (!selectedCompany) {
            showAlert('Please select a company', 'warning');
            return;
        }

        try {
            setGenerating(true);
            const params = new URLSearchParams({
                company_id: selectedCompany,
                year: selectedYear
            });

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/reports/company-summary/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setReportData(data);
                showAlert('Company report generated successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to generate report: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            // console.error('Error generating company report:', error);
            showAlert('Failed to generate company report', 'danger');
        } finally {
            setGenerating(false);
        }
    };

    const handleGenerateReport = () => {
        if (!uiPermissions.canGenerate) {
            showAlert('You do not have permission to generate reports', 'warning');
            return;
        }

        switch (activeTab) {
            case 'employee':
                generateEmployeeReport();
                break;
            case 'department':
                generateDepartmentReport();
                break;
            case 'company':
                generateCompanyReport();
                break;
            default:
                break;
        }
    };

    const exportReport = () => {
        if (!uiPermissions.canExport) {
            showAlert('You do not have permission to export reports', 'warning');
            return;
        }

        if (!reportData) {
            showAlert('No report data to export', 'warning');
            return;
        }

        // Simple CSV export
        let csvContent = '';
        let filename = '';

        if (activeTab === 'employee' && reportData.employee_id) {
            filename = `employee_leave_report_${reportData.employee_id}_${selectedYear}.csv`;
            csvContent = 'Leave Type,Total Requests,Approved Requests,Days Taken,Available Balance\n';
            reportData.balances?.forEach(balance => {
                csvContent += `${balance.leave_type},${reportData.requests?.filter(r => r.leave_policy === balance.leave_policy).length || 0},${reportData.requests?.filter(r => r.leave_policy === balance.leave_policy && r.status === 'Approved').length || 0},${balance.total_used_days},${balance.available_balance}\n`;
            });
        } else if (activeTab === 'department' && reportData.department_id) {
            filename = `department_leave_report_${reportData.department_id}_${selectedYear}.csv`;
            csvContent = 'Employee ID,Employee Name,Total Requests,Approved Days,Pending Days\n';
            reportData.employee_summaries?.forEach(emp => {
                csvContent += `${emp.employee_id},${emp.employee_name},${emp.total_requests},${emp.approved_days},${emp.pending_days}\n`;
            });
        } else if (activeTab === 'company' && reportData.company_id) {
            filename = `company_leave_report_${reportData.company_id}_${selectedYear}.csv`;
            csvContent = 'Leave Type,Total Requests,Approved Requests,Total Days Taken\n';
            Object.values(reportData.policy_statistics || {}).forEach(policy => {
                csvContent += `${policy.leave_type},${policy.total_requests},${policy.approved_requests},${policy.total_days_taken}\n`;
            });
        }

        if (csvContent) {
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            if (link.download !== undefined) {
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', filename);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showAlert('Report exported successfully', 'success');
            }
        }
    };

    const getDepartmentDetails = (departmentId) => {
        const department = departments.find(dept => dept.id === parseInt(departmentId));
        if (department) {
            const company = companies.find(comp => comp.id === department.company);
            return {
                name: department.name,
                companyName: company?.name || 'Unknown Company',
                locationName: department.location_name || 'Unknown Location'
            };
        }
        return {
            name: `Department ${departmentId}`,
            companyName: 'Unknown Company',
            locationName: 'Unknown Location'
        };
    };

    const getStatusColor = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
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
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchCompanies(),
                    fetchDepartments(),
                    fetchEmployees(),
                    fetchLocations() // Add this line
                ]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchDepartments, fetchEmployees, fetchLocations]);

    // Clear report data when tab changes
    useEffect(() => {
        setReportData(null);
        setSelectedLocationForDept(''); // Add this line
    }, [activeTab]);

    useEffect(() => {
        // Reset location and department when company changes in department tab
        if (activeTab === 'department') {
            setSelectedLocationForDept('');
            setSelectedDepartment('');
        }
    }, [selectedCompany, activeTab]);

    // Reset department when location changes in department tab
    useEffect(() => {
        if (activeTab === 'department') {
            setSelectedDepartment('');
        }
    }, [selectedLocationForDept, activeTab]);

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Reports" />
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
                <PageTitle subName="Leave Management" title="Leave Reports" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading report data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="leave-reports" requiredAction="view">
            <>
                <PageTitle subName="Leave Management" title="Leave Reports" />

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
                                        Leave Reports & Analytics
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canGenerate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={handleGenerateReport}
                                                disabled={generating}
                                            >
                                                {generating ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-1" />
                                                        Generating...
                                                    </>
                                                ) : (
                                                    <>
                                                        <IconifyIcon icon="solar:chart-broken" className="me-1" />
                                                        Generate Report
                                                    </>
                                                )}
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Tabs */}
                                <Nav variant="tabs">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'employee'}
                                            onClick={() => setActiveTab('employee')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:user-broken" className="me-1" />
                                            Employee Report
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'department'}
                                            onClick={() => setActiveTab('department')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:users-group-broken" className="me-1" />
                                            Department Report
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'company'}
                                            onClick={() => setActiveTab('company')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                                            Company Report
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardHeader>

                            <CardBody>
                                {/* Filter Section */}
                                <div className="bg-light p-3 rounded mb-4">
                                    <Row className="g-3">
                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label className="small">Year <span className="text-danger">*</span></Form.Label>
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

                                        {(activeTab === 'company' || activeTab === 'department' || activeTab === 'employee') && (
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
                                        )}

                                        {activeTab === 'department' && (
                                            <>
                                                <Col md={3}>
                                                    <Form.Group>
                                                        <Form.Label className="small">Location <span className="text-danger">*</span></Form.Label>
                                                        <Form.Select
                                                            value={selectedLocationForDept}
                                                            onChange={(e) => setSelectedLocationForDept(e.target.value)}
                                                            disabled={!selectedCompany}
                                                        >
                                                            <option value="">Select Location</option>
                                                            {selectedCompany && companies.find(c => c.id.toString() === selectedCompany) &&
                                                                locations
                                                                    .filter(loc => loc.company?.toString() === selectedCompany)
                                                                    .map(location => (
                                                                        <option key={location.id} value={location.id}>
                                                                            {location.name}
                                                                        </option>
                                                                    ))}
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                                <Col md={3}>
                                                    <Form.Group>
                                                        <Form.Label className="small">Department <span className="text-danger">*</span></Form.Label>
                                                        <Form.Select
                                                            value={selectedDepartment}
                                                            onChange={(e) => setSelectedDepartment(e.target.value)}
                                                            disabled={!selectedLocationForDept}
                                                        >
                                                            <option value="">Select Department</option>
                                                            {selectedLocationForDept && departments
                                                                .filter(dept =>
                                                                    dept.company?.toString() === selectedCompany &&
                                                                    dept.location?.toString() === selectedLocationForDept
                                                                )
                                                                .map(dept => (
                                                                    <option key={dept.id} value={dept.id}>
                                                                        {dept.name}
                                                                    </option>
                                                                ))}
                                                        </Form.Select>
                                                    </Form.Group>
                                                </Col>
                                            </>
                                        )}

                                        {activeTab === 'employee' && (
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label className="small">Employee <span className="text-danger">*</span></Form.Label>
                                                    <SearchableEmployeeDropdown
                                                        employees={employees.filter(emp => !selectedCompany || emp.employee_company?.toString() === selectedCompany)}
                                                        value={selectedEmployee}
                                                        onChange={(e) => setSelectedEmployee(e.target.value)}
                                                        placeholder="Select Employee"
                                                        disabled={false}
                                                        name="selectedEmployee"
                                                    />
                                                </Form.Group>
                                            </Col>
                                        )}
                                    </Row>
                                </div>

                                {/* Report Content */}
                                {!reportData ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Report Generated</h5>
                                        <p className="text-muted">
                                            Select the required filters and click &quot;Generate Report&quot; to view the {activeTab} leave summary.
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        {/* Employee Report */}
                                        {activeTab === 'employee' && reportData.employee_id && (
                                            <div>
                                                <Row className="mb-4">
                                                    <Col md={8}>
                                                        <h5>Employee Leave Summary - {selectedYear}</h5>
                                                        <p className="text-muted mb-0">
                                                            Employee ID: {reportData.employee_id} |
                                                            Total Leave Days Taken: <strong>{reportData.total_leave_days_taken || 0}</strong> days
                                                        </p>
                                                    </Col>
                                                    <Col md={4} className="text-end">
                                                        <div className="d-flex justify-content-end gap-3">
                                                            <div className="text-center">
                                                                <div className="text-success fs-4 fw-bold">{reportData.leave_status_summary?.approved || 0}</div>
                                                                <small className="text-muted">Approved</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-warning fs-4 fw-bold">{reportData.leave_status_summary?.pending || 0}</div>
                                                                <small className="text-muted">Pending</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-danger fs-4 fw-bold">{reportData.leave_status_summary?.rejected || 0}</div>
                                                                <small className="text-muted">Rejected</small>
                                                            </div>
                                                        </div>
                                                    </Col>
                                                </Row>

                                                {/* Leave Balance Cards */}
                                                {reportData.balances && reportData.balances.length > 0 && (
                                                    <div className="mb-4">
                                                        <h6>Leave Balance Overview</h6>
                                                        <Row>
                                                            {reportData.balances.map((balance, idx) => {
                                                                const usagePercentage = getUsagePercentage(balance.total_used_days, balance.available_balance + balance.total_used_days);
                                                                return (
                                                                    <Col md={6} lg={4} key={idx} className="mb-3">
                                                                        <Card className="border">
                                                                            <CardBody>
                                                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                                                    <h6 className="mb-0">{balance.leave_type}</h6>
                                                                                    <Badge bg="primary">{selectedYear}</Badge>
                                                                                </div>
                                                                                <div className="mb-2">
                                                                                    <ProgressBar
                                                                                        variant={getUsageColor(usagePercentage)}
                                                                                        now={usagePercentage}
                                                                                        style={{ height: '8px' }}
                                                                                    />
                                                                                    <small className="text-muted">
                                                                                        {usagePercentage.toFixed(1)}% used
                                                                                    </small>
                                                                                </div>
                                                                                <div className="d-flex justify-content-between">
                                                                                    <span>Used: <strong>{balance.total_used_days}</strong></span>
                                                                                    <span>Available: <strong>{balance.available_balance}</strong></span>
                                                                                </div>
                                                                            </CardBody>
                                                                        </Card>
                                                                    </Col>
                                                                );
                                                            })}
                                                        </Row>
                                                    </div>
                                                )}

                                                {/* Recent Requests */}
                                                {reportData.requests && reportData.requests.length > 0 && (
                                                    <div>
                                                        <h6>Recent Leave Requests</h6>
                                                        <div className="table-responsive">
                                                            <Table className="table-sm">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Leave Type</th>
                                                                        <th>Start Date</th>
                                                                        <th>End Date</th>
                                                                        <th>Days</th>
                                                                        <th>Status</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {reportData.requests.slice(0, 10).map((request, idx) => (
                                                                        <tr key={idx}>
                                                                            <td>{request.leave_type}</td>
                                                                            <td>{formatDate(request.leave_start_date)}</td>
                                                                            <td>{formatDate(request.leave_end_date)}</td>
                                                                            <td>{request.leave_days}</td>
                                                                            <td>
                                                                                <Badge bg={getStatusColor(request.status)}>
                                                                                    {request.status}
                                                                                </Badge>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Department Report */}
                                        {activeTab === 'department' && reportData.department_id && (
                                            <div>
                                                <Row className="mb-4">
                                                    <Col md={8}>
                                                        <h5>Department Leave Summary - {selectedYear}</h5>
                                                        <p className="text-muted mb-0">
                                                            Department ID: {reportData.department_id} |
                                                            Total Employees: <strong>{reportData.total_employees}</strong> |
                                                            Total Leave Days: <strong>{reportData.total_leave_days_taken}</strong>
                                                        </p>
                                                    </Col>
                                                    <Col md={4} className="text-end">
                                                        <div className="d-flex justify-content-end gap-3">
                                                            <div className="text-center">
                                                                <div className="text-success fs-4 fw-bold">{reportData.approved_requests || 0}</div>
                                                                <small className="text-muted">Approved</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-warning fs-4 fw-bold">{reportData.pending_requests || 0}</div>
                                                                <small className="text-muted">Pending</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-danger fs-4 fw-bold">{reportData.rejected_requests || 0}</div>
                                                                <small className="text-muted">Rejected</small>
                                                            </div>
                                                        </div>
                                                    </Col>
                                                </Row>

                                                {reportData.employee_summaries && reportData.employee_summaries.length > 0 && (
                                                    <div>
                                                        <h6>Employee-wise Summary</h6>
                                                        <div className="table-responsive">
                                                            <Table className="table-sm">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Employee</th>
                                                                        <th>Total Requests</th>
                                                                        <th>Approved Days</th>
                                                                        <th>Pending Days</th>
                                                                        <th>Utilization</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {reportData.employee_summaries.map((emp, idx) => (
                                                                        <tr key={idx}>
                                                                            <td>
                                                                                <div>
                                                                                    <div className="fw-medium">{emp.employee_name}</div>
                                                                                    <small className="text-muted">ID: {emp.employee_id}</small>
                                                                                </div>
                                                                            </td>
                                                                            <td>{emp.total_requests}</td>
                                                                            <td>
                                                                                <Badge bg="success">{emp.approved_days} days</Badge>
                                                                            </td>
                                                                            <td>
                                                                                <Badge bg="warning">{emp.pending_days} days</Badge>
                                                                            </td>
                                                                            <td>
                                                                                <ProgressBar
                                                                                    variant="info"
                                                                                    now={Math.min((emp.approved_days / 20) * 100, 100)}
                                                                                    style={{ height: '6px', width: '80px' }}
                                                                                />
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Company Report */}
                                        {activeTab === 'company' && reportData.company_id && (
                                            <div>
                                                <Row className="mb-4">
                                                    <Col md={8}>
                                                        <h5>Company Leave Summary - {selectedYear}</h5>
                                                        <p className="text-muted mb-0">
                                                            Company ID: {reportData.company_id} |
                                                            Total Employees: <strong>{reportData.total_employees}</strong> |
                                                            Total Leave Days: <strong>{reportData.total_leave_days_taken}</strong>
                                                        </p>
                                                    </Col>
                                                    <Col md={4} className="text-end">
                                                        <div className="d-flex justify-content-end gap-3">
                                                            <div className="text-center">
                                                                <div className="text-success fs-4 fw-bold">{reportData.approved_requests || 0}</div>
                                                                <small className="text-muted">Approved</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-warning fs-4 fw-bold">{reportData.pending_requests || 0}</div>
                                                                <small className="text-muted">Pending</small>
                                                            </div>
                                                            <div className="text-center">
                                                                <div className="text-primary fs-4 fw-bold">{reportData.total_leave_requests || 0}</div>
                                                                <small className="text-muted">Total</small>
                                                            </div>
                                                        </div>
                                                    </Col>
                                                </Row>

                                                {/* Policy Statistics */}
                                                {reportData.policy_statistics && Object.keys(reportData.policy_statistics).length > 0 && (
                                                    <div className="mb-4">
                                                        <h6>Leave Type Statistics</h6>
                                                        <Row>
                                                            {Object.values(reportData.policy_statistics).map((policy, idx) => (
                                                                <Col md={6} lg={4} key={idx} className="mb-3">
                                                                    <Card className="border">
                                                                        <CardBody>
                                                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                                                <h6 className="mb-0">{policy.leave_type}</h6>
                                                                                <Badge bg={policy.is_paid ? 'success' : 'warning'}>
                                                                                    {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                                                </Badge>
                                                                            </div>
                                                                            <div className="row text-center">
                                                                                <div className="col">
                                                                                    <div className="fw-bold text-primary">{policy.total_requests}</div>
                                                                                    <small className="text-muted">Requests</small>
                                                                                </div>
                                                                                <div className="col">
                                                                                    <div className="fw-bold text-success">{policy.approved_requests}</div>
                                                                                    <small className="text-muted">Approved</small>
                                                                                </div>
                                                                                <div className="col">
                                                                                    <div className="fw-bold text-info">{policy.total_days_taken}</div>
                                                                                    <small className="text-muted">Days</small>
                                                                                </div>
                                                                            </div>
                                                                            <div className="mt-2">
                                                                                <small className="text-muted">
                                                                                    Allocation: {policy.days_per_year} days/year
                                                                                </small>
                                                                            </div>
                                                                        </CardBody>
                                                                    </Card>
                                                                </Col>
                                                            ))}
                                                        </Row>
                                                    </div>
                                                )}

                                                {/* Monthly Statistics */}
                                                {reportData.monthly_statistics && Object.keys(reportData.monthly_statistics).length > 0 && (
                                                    <div className="mb-4">
                                                        <h6>Monthly Leave Distribution</h6>
                                                        <div className="table-responsive">
                                                            <Table className="table-sm">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Month</th>
                                                                        <th>Total Requests</th>
                                                                        <th>Total Days</th>
                                                                        <th>Average Days/Request</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {Object.values(reportData.monthly_statistics).map((month, idx) => (
                                                                        <tr key={idx}>
                                                                            <td>
                                                                                {new Date(selectedYear, month.month - 1).toLocaleDateString('en-US', { month: 'long' })}
                                                                            </td>
                                                                            <td>{month.total_requests}</td>
                                                                            <td>{month.total_days}</td>
                                                                            <td>
                                                                                {month.total_requests > 0 ?
                                                                                    (month.total_days / month.total_requests).toFixed(1) :
                                                                                    '0'
                                                                                }
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Department Statistics */}
                                                {reportData.department_statistics && Object.keys(reportData.department_statistics).length > 0 && (
                                                    <div>
                                                        <h6>Department-wise Summary</h6>
                                                        <div className="table-responsive">
                                                            <Table className="table-sm">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Department</th>
                                                                        <th>Total Employees</th>
                                                                        <th>Total Requests</th>
                                                                        <th>Approved Requests</th>
                                                                        <th>Total Days</th>
                                                                        <th>Avg Days/Employee</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {Object.values(reportData.department_statistics).map((dept, idx) => {
                                                                        const departmentDetails = getDepartmentDetails(dept.department_id);
                                                                        return (
                                                                            <tr key={idx}>
                                                                                <td>
                                                                                    <div>
                                                                                        <div className="fw-medium">{departmentDetails.name}</div>
                                                                                        <small className="text-muted">
                                                                                            <span>Company: {departmentDetails.companyName}</span>
                                                                                            <span> | Location: {departmentDetails.locationName}</span>
                                                                                        </small>
                                                                                    </div>
                                                                                </td>
                                                                                <td>{dept.total_employees}</td>
                                                                                <td>{dept.total_requests}</td>
                                                                                <td>{dept.approved_requests}</td>
                                                                                <td>{dept.total_days_taken}</td>
                                                                                <td>
                                                                                    {dept.total_employees > 0 ?
                                                                                        (dept.total_days_taken / dept.total_employees).toFixed(1) :
                                                                                        '0'
                                                                                    }
                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                    })}
                                                                </tbody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardBody>

                            <CardFooter>
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="text-muted">
                                        {reportData ?
                                            `Report generated for ${activeTab} - ${selectedYear}` :
                                            'No report data available'
                                        }
                                    </span>
                                    {reportData && (
                                        <small className="text-muted">
                                            Last generated: {new Date().toLocaleString()}
                                        </small>
                                    )}
                                </div>
                            </CardFooter>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default LeaveReportsPage;