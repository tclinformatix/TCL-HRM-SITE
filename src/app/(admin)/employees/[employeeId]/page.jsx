'use client';

import PageTitle from '@/components/PageTitle';
import {
    getEmployeeDetailById,
    getEmployeeWorkSchedule,
    getEmployeeCurrentSalaryStructure,
    deleteEmployeeSalaryStructureAssignment
} from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import EmployeeStatsCards from './components/EmployeeStatsCards';
import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeDocuments from './components/EmployeeDocuments';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import { Card, CardBody, Col, Row, Alert, Button, Modal, Form } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const EmployeeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const employeeId = params.employeeId;

    // ✅ PERMISSIONS: Hook for employee-list permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-list', ['view', 'update', 'delete', 'export', 'excel_export']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'), // Add this line
        canExportExcel: hasPermission('excel_export'),
        isReadOnly: hasPermission('view') && !hasPermission('update') && !hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // Main state
    const [employeeData, setEmployeeData] = useState(null);
    const [workScheduleData, setWorkScheduleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [payrollExportFormat, setPayrollExportFormat] = useState('pdf'); // Add this line

    const [salaryStructureData, setSalaryStructureData] = useState(null);
    const [salaryStructureLoading, setSalaryStructureLoading] = useState(false);
    const [showSalaryDeleteModal, setShowSalaryDeleteModal] = useState(false);
    const [salaryToDelete, setSalaryToDelete] = useState(null);

    const [showPayrollExportModal, setShowPayrollExportModal] = useState(false);
    const [payrollExportLoading, setPayrollExportLoading] = useState(false);
    const [payrollExportConfig, setPayrollExportConfig] = useState({
        month: new Date().getMonth() + 1, // Current month
        year: new Date().getFullYear()    // Current year
    });
    const [payrollExportError, setPayrollExportError] = useState('');

    // ✅ MODAL: State for delete confirmation modal (for sidebar button)
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // Lookup data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [locations, setLocations] = useState([]);

    // Data availability states
    const [dataAvailability, setDataAvailability] = useState({
        basic: false,
        personal: false,
        contact: false,
        educational: false,
        work_experience: false,
        nationality: false,
        medical: false,
        police_case: false,
        bank: false,
        work_schedule: false,
        salary_structure: false
    });

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const fetchEmployeeDetails = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch comprehensive employee data and lookup data concurrently
            const [
                employeeResponse,
                companiesRes,
                departmentsRes,
                designationsRes,
                locationsRes
            ] = await Promise.all([
                getEmployeeDetailById(employeeId),
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers })
            ]);

            setEmployeeData(employeeResponse);

            // Process companies, departments, designations, locations (existing code remains same)
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            }

            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            }

            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            }

            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            }

            // Check data availability (existing code)
            const availability = {
                basic: !!employeeResponse,
                personal: !!employeeResponse.personal_information,
                contact: !!employeeResponse.contact_information,
                educational: !!employeeResponse.educational_information,
                work_experience: !!employeeResponse.work_experience,
                nationality: !!employeeResponse.nationality_information,
                medical: !!employeeResponse.medical_history,
                police_case: !!employeeResponse.police_case_information,
                bank: !!employeeResponse.bank_information,
                work_schedule: false, // Will be updated separately
                salary_structure: false // Will be updated separately
            };

            // Fetch work schedule separately (existing code)
            try {
                const scheduleResponse = await getEmployeeWorkSchedule(employeeId);
                setWorkScheduleData(scheduleResponse);
                availability.work_schedule = !!scheduleResponse;
            } catch (scheduleError) {
                setWorkScheduleData(null);
            }

            // Fetch salary structure separately
            try {
                setSalaryStructureLoading(true);
                const salaryResponse = await getEmployeeCurrentSalaryStructure(employeeId);
                setSalaryStructureData(salaryResponse);
                availability.salary_structure = !!salaryResponse;
            } catch (salaryError) {
                console.log('No salary structure found for employee:', salaryError.message);
                setSalaryStructureData(null);
            } finally {
                setSalaryStructureLoading(false);
            }

            setDataAvailability(availability);

        } catch (error) {
            console.error('Error fetching employee details:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, employeeId]);

    const handlePayrollExportModalOpen = () => {
        if (!uiPermissions.canExport) {
            setError('You do not have permission to export payroll statements');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowPayrollExportModal(true);
        setPayrollExportError('');
        setPayrollExportFormat('pdf'); // Add this line
        setPayrollExportConfig({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear()
        });
    };

    const handlePayrollExportModalClose = () => {
        setShowPayrollExportModal(false);
        setPayrollExportError('');
        setPayrollExportFormat('pdf'); // Add this line
        setPayrollExportConfig({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear()
        });
    };

    const handlePayrollExportDownload = async () => {
        if (!payrollExportConfig.month || !payrollExportConfig.year) {
            setPayrollExportError('Please select both month and year');
            return;
        }

        // For Employee List
        // if (!selectedEmployeeForPayroll) {
        //     setPayrollExportError('No employee selected for export');
        //     return;
        // }

        // For Employee Details
        if (!employeeData?.employee_company) {
            setPayrollExportError('Employee company information is required for export');
            return;
        }

        try {
            setPayrollExportLoading(true);
            setPayrollExportError('');

            const queryParams = new URLSearchParams();
            queryParams.append('month', payrollExportConfig.month);
            queryParams.append('year', payrollExportConfig.year);
            queryParams.append('file_format', payrollExportFormat); // Add this line

            // For Employee List:
            // queryParams.append('company', selectedEmployeeForPayroll.employee_company);
            // queryParams.append('employee_id', selectedEmployeeForPayroll.employee_id);
            // if (selectedEmployeeForPayroll.employee_working_location) {
            //     queryParams.append('location', selectedEmployeeForPayroll.employee_working_location);
            // }
            // if (selectedEmployeeForPayroll.employee_department) {
            //     queryParams.append('department', selectedEmployeeForPayroll.employee_department);
            // }

            // For Employee Details:
            queryParams.append('company', employeeData.employee_company);
            queryParams.append('employee_id', employeeId);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/payroll-runs/export-payroll-doc/?${queryParams.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`
                    }
                }
            );

            if (response.ok) {
                const contentDisposition = response.headers.get('content-disposition');
                const fileExt = payrollExportFormat === 'excel' ? 'xlsx' : 'pdf';

                // For Employee List:
                // let filename = `payroll_statement_${selectedEmployeeForPayroll.employee_id}_${payrollExportConfig.month}_${payrollExportConfig.year}.${fileExt}`;

                // For Employee Details:
                let filename = `payroll_statement_${employeeId}_${payrollExportConfig.month}_${payrollExportConfig.year}.${fileExt}`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);

                setShowPayrollExportModal(false);
            } else {
                const errorData = await response.json().catch(() => ({}));
                setPayrollExportError(errorData.error || 'Failed to export payroll statement');
            }
        } catch (error) {
            console.error('Error exporting payroll statement:', error);
            setPayrollExportError('Failed to export payroll statement. Please try again.');
        } finally {
            setPayrollExportLoading(false);
        }
    };

    // ✅ DELETE: Handle delete employee functionality
    const handleDeleteEmployee = async (employeeId, employeeName) => {
        try {
            setDeleteLoading(true);
            setError(null);

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/delete/`, {
                method: 'DELETE',
                headers
            });

            if (response.ok) {
                // Show success message
                alert(`Employee "${employeeName}" has been successfully deleted.`);

                // Redirect to employee list
                router.push('/employees/employee-list');
            } else {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Failed to delete employee. Status: ${response.status}`);
            }
        } catch (error) {
            console.error('Error deleting employee:', error);
            setError(`Failed to delete employee: ${error.message}`);

            // Clear error after 5 seconds
            setTimeout(() => setError(null), 5000);
        } finally {
            setDeleteLoading(false);
        }
    };

    // ✅ MODAL: Handle sidebar delete button click
    const handleSidebarDeleteClick = () => {
        if (!uiPermissions.canDelete) {
            setError('You do not have permission to delete employees');
            setTimeout(() => setError(''), 3000);
            return;
        }
        setShowDeleteModal(true);
    };

    // ✅ MODAL: Handle modal confirmation
    const handleConfirmDelete = () => {
        const employeeName = `${employeeData.employee_first_name} ${employeeData.employee_last_name}`.trim();
        setShowDeleteModal(false);
        handleDeleteEmployee(employeeData.employee_id, employeeName);
    };

    // ✅ MODAL: Handle modal cancellation
    const handleCancelDelete = () => {
        setShowDeleteModal(false);
    };

    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission
        if (employeeId && !permissionsLoading && uiPermissions.canView) {
            fetchEmployeeDetails();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [employeeId, permissionsLoading, uiPermissions.canView, fetchEmployeeDetails]);

    const handleRetry = () => {
        fetchEmployeeDetails();
    };

    // ✅ PERMISSIONS: Handle edit employee with permission check
    const handleEditEmployee = () => {
        if (!uiPermissions.canUpdate) {
            setError('You do not have permission to edit employees');
            setTimeout(() => setError(''), 3000);
            return;
        }
        router.push(`/employees/${employeeId}/edit`);
    };

    const handleBackToList = () => {
        router.push('/employees/employee-list');
    };

    // Calculate completion statistics
    const calculateCompletionStats = () => {
        const totalSections = 11; // Updated to include salary_structure
        const completedSections = Object.values(dataAvailability).filter(Boolean).length;
        const completionPercentage = Math.round((completedSections / totalSections) * 100);

        return {
            totalSections,
            completedSections,
            completionPercentage,
            missingSections: Object.entries(dataAvailability)
                .filter(([key, value]) => !value && key !== 'work_schedule') // work_schedule is optional
                .map(([key]) => key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()))
        };
    };

    // Helper function to get employee name
    const getEmployeeName = () => {
        if (!employeeData) return 'Employee';
        const nameParts = [
            employeeData.employee_first_name,
            employeeData.employee_middle_name,
            employeeData.employee_last_name
        ].filter(Boolean);
        return nameParts.length > 0 ? nameParts.join(' ') : 'Employee';
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Alert variant="info" className="d-flex align-items-center justify-content-center">
                                    <div className="spinner-border spinner-border-sm me-2" role="status" />
                                    Checking permissions...
                                </Alert>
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
                <PageTitle subName="Employee Management" title="Employee Details" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading employee details...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (error) {
        return (
            // ✅ PERMISSIONS: Still wrap with PageAccessGuard for consistent behavior
            <PageAccessGuard featureName="employee-list" requiredAction="view">
                <>
                    <PageTitle subName="Employee Management" title="Employee Details" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5 className="text-danger">Error Loading Employee</h5>
                                    <p className="text-muted mb-3">{error}</p>
                                    <div className="d-flex gap-2 justify-content-center">
                                        {uiPermissions.canView && (
                                            <Button variant="primary" onClick={handleRetry}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Try Again
                                            </Button>
                                        )}
                                        <Button variant="outline-secondary" onClick={handleBackToList}>
                                            <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                            Back to List
                                        </Button>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    if (!employeeData) {
        return (
            <PageAccessGuard featureName="employee-list" requiredAction="view">
                <>
                    <PageTitle subName="Employee Management" title="Employee Details" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Employee Not Found</h5>
                                    <p className="text-muted mb-3">The employee with ID &quot;{employeeId}&quot; could not be found.</p>
                                    <Button variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    const completionStats = calculateCompletionStats();

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />

                {/* ✅ DELETE: Delete loading overlay */}
                {deleteLoading && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning" className="d-flex align-items-center justify-content-center">
                                <div className="spinner-border spinner-border-sm me-2" role="status" />
                                Deleting employee... Please wait.
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Data Completion Alert - Enhanced with permission context */}
                {completionStats.completionPercentage < 100 && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning" className="d-flex justify-content-between align-items-center">
                                <div>
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <strong>Profile Incomplete:</strong> This employee&apos;s profile is {completionStats.completionPercentage}% complete.
                                    {completionStats.missingSections.length > 0 && (
                                        <span> Missing: {completionStats.missingSections.join(', ')}</span>
                                    )}
                                </div>
                                {/* ✅ PERMISSIONS: Complete Profile button with permission check */}
                                {uiPermissions.canUpdate && (
                                    <Button variant="outline-warning" size="sm" onClick={handleEditEmployee}>
                                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                        Complete Profile
                                    </Button>
                                )}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={8} lg={12}>
                        {/* Employee Profile Section with lookup data - Pass permissions, delete handler and loading */}
                        <EmployeeProfileCard
                            employee={employeeData}
                            companies={companies}
                            departments={departments}
                            designations={designations}
                            locations={locations}
                            uiPermissions={uiPermissions}
                            onDeleteEmployee={handleDeleteEmployee}
                            deleteLoading={deleteLoading}
                            onPayrollExport={handlePayrollExportModalOpen}
                        />

                        {/* Stats Cards - Pass completion stats */}
                        <EmployeeStatsCards
                            employee={employeeData}
                            completionStats={completionStats}
                        />

                        {/* Salary Structure Information Card */}
                        <Card className="mb-3">
                            <CardBody>
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h5 className="mb-0">
                                        <IconifyIcon icon="solar:dollar-broken" className="me-2" />
                                        Salary Structure Assignment
                                    </h5>
                                </div>

                                {salaryStructureLoading ? (
                                    <div className="text-center py-3">
                                        <div className="spinner-border spinner-border-sm me-2" />
                                        Loading salary structure...
                                    </div>
                                ) : salaryStructureData ? (
                                    <div>
                                        <Row>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Structure Name:</p>
                                                <p className="mb-2">{salaryStructureData.structure_name || 'N/A'}</p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Company:</p>
                                                <p className="mb-2">{salaryStructureData.company_name || 'N/A'}</p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Base Salary:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.base_salary ?
                                                        `৳${parseFloat(salaryStructureData.base_salary).toLocaleString()}` : 'N/A'}
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Salary Type:</p>
                                                <p className="mb-2">
                                                    <span className="badge bg-info text-white fs-12 px-2 py-1">
                                                        {salaryStructureData.salary_type || 'N/A'}
                                                    </span>
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Effective From:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.effective_from
                                                        ? new Date(salaryStructureData.effective_from).toLocaleDateString()
                                                        : 'N/A'
                                                    }
                                                </p>
                                            </Col>
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Effective To:</p>
                                                <p className="mb-2">
                                                    {salaryStructureData.effective_to
                                                        ? new Date(salaryStructureData.effective_to).toLocaleDateString()
                                                        : 'Active'
                                                    }
                                                </p>
                                            </Col>
                                            {salaryStructureData.custom_base_salary && (
                                                <Col lg={6}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Custom Base Salary:</p>
                                                    <p className="mb-2">
                                                        <span className="badge bg-warning text-dark fs-12 px-2 py-1">
                                                            ৳{parseFloat(salaryStructureData.custom_base_salary).toLocaleString()}
                                                        </span>
                                                    </p>
                                                </Col>
                                            )}
                                            {salaryStructureData.custom_hourly_rate && (
                                                <Col lg={6}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Custom Hourly Rate:</p>
                                                    <p className="mb-2">
                                                        <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                                            ৳{parseFloat(salaryStructureData.custom_hourly_rate).toLocaleString()}/hr
                                                        </span>
                                                    </p>
                                                </Col>
                                            )}
                                            <Col lg={6}>
                                                <p className="text-dark fw-semibold fs-16 mb-1">Status:</p>
                                                <p className="mb-2">
                                                    <span className={`badge fs-12 px-2 py-1 ${salaryStructureData.is_active
                                                        ? 'bg-success text-white'
                                                        : 'bg-secondary text-white'
                                                        }`}>
                                                        {salaryStructureData.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </p>
                                            </Col>
                                            {salaryStructureData.remarks && (
                                                <Col lg={12}>
                                                    <p className="text-dark fw-semibold fs-16 mb-1">Remarks:</p>
                                                    <p className="mb-2">{salaryStructureData.remarks}</p>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>
                                ) : (
                                    <Alert variant="info">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        No salary structure has been assigned to this employee.
                                    </Alert>
                                )}
                            </CardBody>
                        </Card>

                        {/* Detailed Information Tabs */}
                        <EmployeeInformationTabs employee={employeeData} />
                    </Col>

                    <Col xl={4} lg={12}>
                        {/* Work Schedule Widget - Only show if we have data or if it's expected */}
                        <EmployeeWorkSchedule
                            employeeId={employeeId}
                            scheduleData={workScheduleData}
                            hasSchedule={dataAvailability.work_schedule}
                        />

                        {/* Documents */}
                        <EmployeeDocuments employee={employeeData} />

                        {/* Data Summary Card - Enhanced with permissions */}
                        <Card>
                            <CardBody>
                                <h5 className="mb-3">
                                    <IconifyIcon icon="solar:database-broken" className="me-2" />
                                    Data Summary
                                </h5>

                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span>Total Profile Completion</span>
                                    <span className="badge bg-primary">{completionStats.completionPercentage}%</span>
                                </div>

                                {/* <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span>Completed Sections</span>
                                    <span>{completionStats.completedSections}/{completionStats.totalSections}</span>
                                </div> */}

                                <h6 className="mt-4 mb-2">Available Information:</h6>
                                <div className="d-flex flex-wrap gap-2">
                                    {Object.entries(dataAvailability).map(([key, available]) => {
                                        const label = key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                                        return (
                                            <span
                                                key={key}
                                                className={`badge fs-11 ${available ? 'bg-success' : 'bg-secondary'} ${key === 'work_schedule' ? 'opacity-75' : ''
                                                    }`}
                                            >
                                                {label} {key === 'work_schedule' && !available ? '(Optional)' : ''}
                                            </span>
                                        );
                                    })}
                                </div>

                                {/* Action buttons remain the same */}
                                <div className="mt-4 d-grid gap-2">
                                    {uiPermissions.canUpdate && (
                                        <Button variant="outline-primary" onClick={handleEditEmployee}>
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Edit Employee
                                        </Button>
                                    )}

                                    {uiPermissions.canDelete && (
                                        <Button
                                            variant="outline-danger"
                                            onClick={handleSidebarDeleteClick}
                                            disabled={deleteLoading}
                                        >
                                            <IconifyIcon icon="solar:trash-bin-broken" className="me-1" />
                                            {deleteLoading ? 'Deleting...' : 'Delete Employee'}
                                        </Button>
                                    )}

                                    {uiPermissions.canExport && (
                                        <Button
                                            variant="outline-info"
                                            onClick={handlePayrollExportModalOpen}
                                            disabled={payrollExportLoading}
                                        >
                                            <IconifyIcon icon="solar:document-broken" className="me-1" />
                                            {payrollExportLoading ? 'Exporting...' : 'Export Payroll Statement'}
                                        </Button>
                                    )}

                                    <Button variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ✅ MODAL: Delete Confirmation Modal for sidebar button */}
                <DeleteConfirmationModal
                    show={showDeleteModal}
                    onHide={handleCancelDelete}
                    onConfirm={handleConfirmDelete}
                    loading={deleteLoading}
                    employeeName={getEmployeeName()}
                    employeeId={employeeData?.employee_id}
                />

                {/* Payroll Export Modal */}
                <Modal
                    show={showPayrollExportModal}
                    onHide={handlePayrollExportModalClose}
                    centered
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-broken" className="me-2" />
                            Export Payroll Statement
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="info" className="mb-4">
                            <h6 className="alert-heading">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                Export Information
                            </h6>
                            <div className="mb-2">
                                <strong>Employee:</strong> {getEmployeeName()}
                            </div>
                            <div className="mb-2">
                                <strong>Employee ID:</strong> {employeeData?.employee_id}
                            </div>
                            <div className="mb-0">
                                Select the month and year for the payroll statement you want to export.
                            </div>
                        </Alert>

                        {/* Add Error Display */}
                        {payrollExportError && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {payrollExportError}
                            </Alert>
                        )}

                        {/* Format Selection - Only show if user has excel export permission */}
                        {uiPermissions.canExportExcel && (
                            <Row className="mb-3">
                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Export Format <span className="text-danger">*</span>
                                        </Form.Label>
                                        <div className="d-flex gap-3">
                                            <Form.Check
                                                type="radio"
                                                id="format-pdf"
                                                name="exportFormat"
                                                label="PDF Format"
                                                checked={payrollExportFormat === 'pdf'}
                                                onChange={() => setPayrollExportFormat('pdf')}
                                                disabled={payrollExportLoading}
                                            />
                                            <Form.Check
                                                type="radio"
                                                id="format-excel"
                                                name="exportFormat"
                                                label="Excel Format"
                                                checked={payrollExportFormat === 'excel'}
                                                onChange={() => setPayrollExportFormat('excel')}
                                                disabled={payrollExportLoading}
                                            />
                                        </div>
                                    </Form.Group>
                                </Col>
                            </Row>
                        )}

                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-medium">
                                        Month <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={payrollExportConfig.month}
                                        onChange={(e) => {
                                            setPayrollExportConfig(prev => ({
                                                ...prev,
                                                month: e.target.value
                                            }));
                                            setPayrollExportError(''); // Clear error when user makes changes
                                        }}
                                        disabled={payrollExportLoading}
                                    >
                                        <option value="">Select Month...</option>
                                        <option value="1">January</option>
                                        <option value="2">February</option>
                                        <option value="3">March</option>
                                        <option value="4">April</option>
                                        <option value="5">May</option>
                                        <option value="6">June</option>
                                        <option value="7">July</option>
                                        <option value="8">August</option>
                                        <option value="9">September</option>
                                        <option value="10">October</option>
                                        <option value="11">November</option>
                                        <option value="12">December</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-medium">
                                        Year <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={payrollExportConfig.year}
                                        onChange={(e) => {
                                            setPayrollExportConfig(prev => ({
                                                ...prev,
                                                year: e.target.value
                                            }));
                                            setPayrollExportError(''); // Clear error when user makes changes
                                        }}
                                        disabled={payrollExportLoading}
                                    >
                                        <option value="">Select Year...</option>
                                        {Array.from({ length: 5 }, (_, i) => {
                                            const year = new Date().getFullYear() - 2 + i;
                                            return (
                                                <option key={year} value={year}>{year}</option>
                                            );
                                        })}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handlePayrollExportModalClose}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePayrollExportDownload}
                            disabled={!payrollExportConfig.month || !payrollExportConfig.year || payrollExportLoading}
                        >
                            {payrollExportLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:download-broken" className="me-1" />
                                    Export Statement
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeDetailsPage;