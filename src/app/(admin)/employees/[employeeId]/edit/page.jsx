'use client';

import PageTitle from '@/components/ui/PageTitle';
import EmployeeEditCard from './components/EmployeeEditCard';
import EditEmployee from './components/EditEmployee';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
    getEmployeeCurrentSalaryStructure,  // ✅ Fixed import
    getSalaryStructureRelatedData       // ✅ Fixed import
} from '@/helpers/employeeData';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const EmployeeEditPage = () => {
    const params = useParams();
    const employeeId = params.employeeId;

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
    const [allSalaryStructures, setAllSalaryStructures] = useState([]);
    const [workShifts, setWorkShifts] = useState([]);
    const [currentWorkSchedule, setCurrentWorkSchedule] = useState(null);

    // ✅ Fixed salary structure state management
    const [currentSalaryAssignment, setCurrentSalaryAssignment] = useState(null);
    const [salaryStructureLoading, setSalaryStructureLoading] = useState(false);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const fetchAllData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`
            };

            // Fetch basic profile data first, then all tab details in parallel using tab-specific detail endpoints
            const basicDetails = await employeeApi.getById(employeeId);
            const [
                personalRes,
                contactRes,
                educationRes,
                experienceRes,
                nationalityRes,
                medicalRes,
                policeRes,
                bankRes
            ] = await Promise.allSettled([
                employeeDetailAPI.getPersonalDetails(employeeId),
                employeeDetailAPI.getContactDetails(employeeId),
                employeeDetailAPI.getEducationalDetails(employeeId),
                employeeDetailAPI.getWorkExperience(employeeId),
                employeeDetailAPI.getNationalityDetails(employeeId),
                employeeDetailAPI.getMedicalHistory(employeeId),
                employeeDetailAPI.getPoliceCase(employeeId),
                employeeDetailAPI.getBankInfo(employeeId)
            ]);

            const employeeRes = {
                ...basicDetails,
                personal_information: personalRes.status === 'fulfilled' ? personalRes.value : null,
                contact_information: contactRes.status === 'fulfilled' ? contactRes.value : null,
                educational_information: educationRes.status === 'fulfilled' ? educationRes.value : null,
                work_experience: experienceRes.status === 'fulfilled' ? experienceRes.value : null,
                nationality_information: nationalityRes.status === 'fulfilled' ? nationalityRes.value : null,
                medical_history: medicalRes.status === 'fulfilled' ? medicalRes.value : null,
                police_case_information: policeRes.status === 'fulfilled' ? policeRes.value : null,
                bank_information: bankRes.status === 'fulfilled' ? bankRes.value : null,
            };

            // Fetch dropdown data concurrently
            const [companiesRes, departmentsRes, designationsRes, locationsRes, salaryStructuresRes, workShiftsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
                fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers }),
                getSalaryStructureRelatedData(),
                fetch(`${API_BASE_URL}/api/service_attendance/workshifts/get-workshifts/`, { headers })
            ]);

            // Set employee data
            setOriginalEmployee(employeeRes);

            // Process companies, departments, designations, locations (existing code remains same)
            if (companiesRes.ok) {
                const companiesData = await companiesRes.json();
                setCompanies(Array.isArray(companiesData) ? companiesData : []);
            } else {
                throw new Error(`Failed to fetch companies: ${companiesRes.status}`);
            }

            if (departmentsRes.ok) {
                const departmentsData = await departmentsRes.json();
                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
            } else {
                throw new Error(`Failed to fetch departments: ${departmentsRes.status}`);
            }

            if (designationsRes.ok) {
                const designationsData = await designationsRes.json();
                setDesignations(Array.isArray(designationsData) ? designationsData : []);
            } else {
                throw new Error(`Failed to fetch designations: ${designationsRes.status}`);
            }

            if (locationsRes.ok) {
                const locationsData = await locationsRes.json();
                setLocations(Array.isArray(locationsData) ? locationsData : []);
            } else {
                throw new Error(`Failed to fetch locations: ${locationsRes.status}`);
            }

            // Fixed salary structures processing
            if (salaryStructuresRes && salaryStructuresRes.salary_structures) {
                setAllSalaryStructures(salaryStructuresRes.salary_structures);
            } else {
                setAllSalaryStructures([]);
            }

            // Fetch current salary structure assignment separately
            try {
                setSalaryStructureLoading(true);
                const currentAssignment = await getEmployeeCurrentSalaryStructure(employeeId);
                setCurrentSalaryAssignment(currentAssignment);

                // Merge salary assignment into employee data for form population
                if (currentAssignment && employeeRes) {
                    employeeRes.salary_assignment = {
                        id: currentAssignment.id,
                        salary_structure: currentAssignment.salary_structure.id,
                        salary_structure_name: currentAssignment.structure_name,
                        effective_from: currentAssignment.effective_from,
                        effective_to: currentAssignment.effective_to,
                        custom_base_salary: currentAssignment.custom_base_salary,
                        custom_hourly_rate: currentAssignment.custom_hourly_rate,
                        remarks: currentAssignment.remarks,
                        base_salary: currentAssignment.base_salary,
                        hourly_rate: currentAssignment.hourly_rate
                    };
                    setOriginalEmployee({ ...employeeRes });
                }
            } catch (salaryError) {
                console.error('No salary structure found for employee:', salaryError.message);
                setCurrentSalaryAssignment(null);
            } finally {
                setSalaryStructureLoading(false);
            }

            // ✅ UPDATED: Process work shifts with proper array handling
            if (workShiftsRes.ok) {
                const workShiftsData = await workShiftsRes.json();
                // Ensure we have an array and log the structure for debugging
                const shiftsArray = Array.isArray(workShiftsData) ? workShiftsData : [];
                setWorkShifts(shiftsArray);
            } else {
                console.warn('Failed to fetch work shifts, continuing without them');
                setWorkShifts([]);
            }

            // Fetch current work schedule assignment separately
            try {
                const currentSchedule = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/current/`, {
                    method: 'GET',
                    headers
                });

                if (currentSchedule.ok) {
                    const scheduleData = await currentSchedule.json();
                    setCurrentWorkSchedule(scheduleData);

                    // Merge work schedule into employee data for form population
                    if (scheduleData && employeeRes) {
                        employeeRes.work_schedule = scheduleData;
                        setOriginalEmployee({ ...employeeRes });
                    }
                } else if (currentSchedule.status !== 404) {
                    console.error('No current work schedule found for employee');
                }
            } catch (scheduleError) {
                console.error('No work schedule found for employee:', scheduleError.message);
                setCurrentWorkSchedule(null);
            }

        } catch (error) {
            console.error('Error fetching data:', error);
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
                        currentSalaryAssignment={currentSalaryAssignment}
                        currentWorkSchedule={currentWorkSchedule}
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
                            currentSalaryAssignment={currentSalaryAssignment}
                            allSalaryStructures={allSalaryStructures}
                            workShifts={workShifts} 
                            currentWorkSchedule={currentWorkSchedule} 
                            uiPermissions={uiPermissions}
                        />
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default EmployeeEditPage;