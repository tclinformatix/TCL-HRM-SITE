'use client';

import PageTitle from '@/components/PageTitle';
import EmployeeEditCard from './components/EmployeeEditCard';
import EditEmployee from './components/EditEmployee';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { getEmployeeDetailById } from '@/helpers/employeeData';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const EmployeeEditPage = () => {
    const params = useParams();
    const employeeId = params.employeeId;

    // ✅ PERMISSIONS: Hook for employee-list permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('employee-list', ['view', 'update']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isReadOnly: hasPermission('view') && !hasPermission('update'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // Main employee data state
    const [originalEmployee, setOriginalEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Shared state between form and preview card (like in AddEmployee)
    const [formData, setFormData] = useState({});
    const [photoPreview, setPhotoPreview] = useState('');
    const [completedTabs, setCompletedTabs] = useState({});

    // Dropdown data states
    const [companies, setCompanies] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [locations, setLocations] = useState([]);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const fetchAllData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch employee data and dropdown data concurrently
            const [employeeRes, companiesRes, departmentsRes, designationsRes, locationsRes] = await Promise.all([
                getEmployeeDetailById(employeeId),
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers })
            ]);

            // Set employee data
            // console.log('Fetched employee data:', employeeRes);
            setOriginalEmployee(employeeRes);

            // Process companies
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                // console.log('Fetched companies:', companiesData);
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            } else {
                // console.error('Failed to fetch companies:', companiesRes.status, companiesRes.statusText);
                throw new Error(`Failed to fetch companies: ${companiesRes.status}`);
            }

            // Process departments
            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                // console.log('Fetched departments:', departmentsData);
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            } else {
                // console.error('Failed to fetch departments:', departmentsRes.status, departmentsRes.statusText);
                throw new Error(`Failed to fetch departments: ${departmentsRes.status}`);
            }

            // Process designations
            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                // console.log('Fetched designations:', designationsData);
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            } else {
                // console.error('Failed to fetch designations:', designationsRes.status, designationsRes.statusText);
                throw new Error(`Failed to fetch designations: ${designationsRes.status}`);
            }

            // Process locations
            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                // console.log('Fetched locations:', locationsData);
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            } else {
                // console.error('Failed to fetch locations:', locationsRes.status, locationsRes.statusText);
                throw new Error(`Failed to fetch locations: ${locationsRes.status}`);
            }

        } catch (error) {
            // console.error('Error fetching data:', error);
            setError(`Failed to load employee data: ${error.message}. Please check your connection and try refreshing the page.`);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, employeeId]);

    // Fetch employee data and dropdown data on component mount
    useEffect(() => {
        // ✅ PERMISSIONS: Only fetch data if user has view permission and update permission
        if (employeeId && !permissionsLoading) {
            if (uiPermissions.canView) {
                fetchAllData();
            } else {
                setLoading(false);
            }
        }
    }, [employeeId, permissionsLoading, uiPermissions.canView, fetchAllData]);

    // Retry function for failed requests
    const handleRetry = () => {
        fetchAllData();
    };

    // Get employee name for page title
    const getEmployeeName = () => {
        if (!originalEmployee) return 'Employee';

        const nameParts = [
            originalEmployee.employee_first_name,
            originalEmployee.employee_middle_name,
            originalEmployee.employee_last_name
        ].filter(Boolean);

        return nameParts.length > 0 ? nameParts.join(' ') : 'Employee';
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Edit Employee" subName="Employee Management" />
                <Row>
                    <Col xl={12}>
                        <Alert variant="info" className="d-flex align-items-center">
                            <div className="spinner-border spinner-border-sm me-2" role="status" />
                            Checking permissions...
                        </Alert>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle title="Edit Employee" subName="Employee Management" />
                <Row>
                    <Col xl={12}>
                        <Alert variant="info" className="d-flex align-items-center">
                            <div className="spinner-border spinner-border-sm me-2" role="status" />
                            Loading employee data and form options...
                        </Alert>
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
                    <PageTitle title="Edit Employee" subName="Employee Management" />
                    <Row>
                        <Col xl={12}>
                            <Alert variant="danger" className="d-flex justify-content-between align-items-center">
                                <div>
                                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                    <strong>Error:</strong> {error}
                                </div>
                            </Alert>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    if (!originalEmployee) {
        return (
            <PageAccessGuard featureName="employee-list" requiredAction="view">
                <>
                    <PageTitle title="Edit Employee" subName="Employee Management" />
                    <Row>
                        <Col xl={12}>
                            <Alert variant="warning">
                                <IconifyIcon icon="solar:user-broken" className="me-2" />
                                <strong>Employee Not Found:</strong> The employee with ID &quot;{employeeId}&quot; could not be found.
                            </Alert>
                        </Col>
                    </Row>
                </>
            </PageAccessGuard>
        );
    }

    return (
        // ✅ PERMISSIONS: PageAccessGuard wrapper
        <PageAccessGuard featureName="employee-list" requiredAction="view">
            <>
                <PageTitle title={`Edit Employee - ${getEmployeeName()}`} subName="Employee Management" />

                {/* Main Content */}
                <Row>
                    <EmployeeEditCard
                        formData={formData}
                        photoPreview={photoPreview}
                        completedTabs={completedTabs}
                        originalEmployee={originalEmployee}
                        companies={companies}
                        departments={departments}
                        designations={designations}
                        locations={locations}
                        // ✅ PERMISSIONS: Pass permissions to child component
                        uiPermissions={uiPermissions}
                    />
                    <Col xl={9} lg={12}>
                        <EditEmployee
                            originalEmployee={originalEmployee}
                            setFormData={setFormData}
                            setPhotoPreview={setPhotoPreview}
                            setCompletedTabs={setCompletedTabs}
                            companies={companies}
                            departments={departments}
                            designations={designations}
                            locations={locations}
                            // ✅ PERMISSIONS: Pass permissions to child component
                            uiPermissions={uiPermissions}
                        />
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeEditPage;