'use client';

import PageTitle from '@/components/PageTitle';
import { getEmployeeDetailById, getEmployeeWorkSchedule } from '@/helpers/employeeData';
import EmployeeProfileCard from './components/EmployeeProfileCard';
import EmployeeStatsCards from './components/EmployeeStatsCards';
import EmployeeInformationTabs from './components/EmployeeInformationTabs';
import EmployeeWorkSchedule from './components/EmployeeWorkSchedule';
import EmployeeDocuments from './components/EmployeeDocuments';
import { Card, CardBody, Col, Row, Alert, Button } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const EmployeeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const employeeId = params.employeeId;

    // ✅ PERMISSIONS: Hook for employee-management permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-management', ['view', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isReadOnly: hasPermission('view') && !hasPermission('update') && !hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    // Main state
    const [employeeData, setEmployeeData] = useState(null);
    const [workScheduleData, setWorkScheduleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
        work_schedule: false
    });

    // API Configuration
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    const API_TOKEN = localStorage.getItem('access_token') || '';

    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission
        if (employeeId && !permissionsLoading && uiPermissions.canView) {
            fetchEmployeeDetails();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
            setError('You do not have permission to view employee details');
        }
    }, [employeeId, permissionsLoading, uiPermissions.canView]);

    const fetchEmployeeDetails = async () => {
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

            console.log('Fetched employee data:', employeeResponse);
            setEmployeeData(employeeResponse);

            // Process companies
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                console.log('Fetched companies:', companiesData);
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            } else {
                console.error('Failed to fetch companies:', companiesRes.status, companiesRes.statusText);
            }

            // Process departments
            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                console.log('Fetched departments:', departmentsData);
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            } else {
                console.error('Failed to fetch departments:', departmentsRes.status, departmentsRes.statusText);
            }

            // Process designations
            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                console.log('Fetched designations:', designationsData);
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            } else {
                console.error('Failed to fetch designations:', designationsRes.status, designationsRes.statusText);
            }

            // Process locations
            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                console.log('Fetched locations:', locationsData);
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            } else {
                console.error('Failed to fetch locations:', locationsRes.status, locationsRes.statusText);
            }

            // Check data availability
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
                work_schedule: false // Will be updated separately
            };

            // Fetch work schedule separately
            try {
                const scheduleResponse = await getEmployeeWorkSchedule(employeeId);
                setWorkScheduleData(scheduleResponse);
                availability.work_schedule = !!scheduleResponse;
            } catch (scheduleError) {
                console.log('No work schedule found for employee:', scheduleError.message);
                setWorkScheduleData(null);
            }

            setDataAvailability(availability);

        } catch (error) {
            console.error('Error fetching employee details:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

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
        router.push('/employees');
    };

    // Calculate completion statistics
    const calculateCompletionStats = () => {
        const totalSections = 9; // basic, personal, contact, educational, work_experience, nationality, medical, police_case, bank
        const completedSections = Object.values(dataAvailability).filter(Boolean).length - 1; // Exclude work_schedule from count
        const completionPercentage = Math.round((completedSections / totalSections) * 100);

        return {
            totalSections,
            completedSections,
            completionPercentage,
            missingSections: Object.entries(dataAvailability)
                .filter(([key, value]) => !value && key !== 'work_schedule')
                .map(([key]) => key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()))
        };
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
            <PageAccessGuard featureName="employee-management" requiredAction="view">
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
            <PageAccessGuard featureName="employee-management" requiredAction="view">
                <>
                    <PageTitle subName="Employee Management" title="Employee Details" />
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:user-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Employee Not Found</h5>
                                    <p className="text-muted mb-3">The employee with ID "{employeeId}" could not be found.</p>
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
        <PageAccessGuard featureName="employee-management" requiredAction="view">
            <>
                <PageTitle subName="Employee Management" title="Employee Details" />

                {/* ✅ PERMISSIONS: Read-only access alert */}
                {uiPermissions.isReadOnly && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning" className="d-flex align-items-center">
                                <IconifyIcon icon="solar:eye-broken" className="me-2" />
                                You have read-only access to this employee's data. You cannot edit or delete this employee.
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* ✅ PERMISSIONS: Limited permissions alert */}
                {!uiPermissions.isReadOnly && (!uiPermissions.canUpdate || !uiPermissions.canDelete) && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="info" className="d-flex align-items-center">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                Limited permissions:
                                {!uiPermissions.canUpdate && <span className="ms-1">Cannot edit this employee.</span>}
                                {!uiPermissions.canDelete && <span className="ms-1">Cannot delete this employee.</span>}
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
                                    <strong>Profile Incomplete:</strong> This employee's profile is {completionStats.completionPercentage}% complete.
                                    {completionStats.missingSections.length > 0 && (
                                        <span> Missing: {completionStats.missingSections.join(', ')}</span>
                                    )}
                                </div>
                                {/* ✅ PERMISSIONS: Complete Profile button with permission check */}
                                {uiPermissions.canUpdate ? (
                                    <Button variant="outline-warning" size="sm" onClick={handleEditEmployee}>
                                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                        Complete Profile
                                    </Button>
                                ) : (
                                    <Button variant="outline-secondary" size="sm" disabled title="No permission to edit">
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
                        {/* Employee Profile Section with lookup data - Pass permissions */}
                        <EmployeeProfileCard
                            employee={employeeData}
                            companies={companies}
                            departments={departments}
                            designations={designations}
                            locations={locations}
                            uiPermissions={uiPermissions}
                        />

                        {/* Stats Cards */}
                        <EmployeeStatsCards employee={employeeData} />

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

                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <span>Completed Sections</span>
                                    <span>{completionStats.completedSections}/{completionStats.totalSections}</span>
                                </div>

                                <h6 className="mt-4 mb-2">Available Information:</h6>
                                <div className="d-flex flex-wrap gap-2">
                                    {Object.entries(dataAvailability).map(([key, available]) => {
                                        const label = key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                                        return (
                                            <span
                                                key={key}
                                                className={`badge fs-11 ${available ? 'bg-success' : 'bg-secondary'}`}
                                            >
                                                {label}
                                            </span>
                                        );
                                    })}
                                </div>

                                {/* ✅ PERMISSIONS: Action buttons with permission checks */}
                                <div className="mt-4 d-grid gap-2">
                                    {uiPermissions.canUpdate ? (
                                        <Button variant="outline-primary" onClick={handleEditEmployee}>
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Edit Employee
                                        </Button>
                                    ) : (
                                        <Button variant="outline-secondary" disabled title="No permission to edit">
                                            <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                            Edit Employee
                                        </Button>
                                    )}

                                    <Button variant="outline-secondary" onClick={handleBackToList}>
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </Button>
                                </div>

                                {/* ✅ PERMISSIONS: Permission summary */}
                                <div className="mt-3 pt-3 border-top">
                                    <h6 className="mb-2">Your Permissions:</h6>
                                    <div className="d-flex flex-wrap gap-1">
                                        <span className={`badge fs-11 ${uiPermissions.canView ? 'bg-success' : 'bg-secondary'}`}>
                                            View
                                        </span>
                                        <span className={`badge fs-11 ${uiPermissions.canUpdate ? 'bg-success' : 'bg-secondary'}`}>
                                            Edit
                                        </span>
                                        <span className={`badge fs-11 ${uiPermissions.canDelete ? 'bg-success' : 'bg-secondary'}`}>
                                            Delete
                                        </span>
                                        {uiPermissions.isSuperUser && (
                                            <span className="badge fs-11 bg-warning text-dark">
                                                Super User
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeDetailsPage;