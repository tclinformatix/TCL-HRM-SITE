'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardBody, Col, Row, Badge, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';

const EmployeeEditCard = ({
    formData,
    photoPreview,
    completedTabs,
    originalEmployee,
    companies = [],
    departments = [],
    designations = [],
    locations = [],
    currentSalaryAssignment = null,
    currentWorkSchedule = null, // ✅ ADD THIS LINE
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, isReadOnly: true }
}) => {
    // Build full name from form data or fallback to original employee data
    const getFullName = () => {
        const parts = [
            formData?.employee_first_name || originalEmployee?.employee_first_name,
            formData?.employee_middle_name || originalEmployee?.employee_middle_name,
            formData?.employee_last_name || originalEmployee?.employee_last_name
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(' ') : originalEmployee?.employee_full_name || 'Employee Name';
    };

    // Get company name - More robust handling
    const getCompanyName = () => {
        const companyId = formData?.employee_company || originalEmployee?.employee_company;
        if (companyId && Array.isArray(companies) && companies.length > 0) {
            const company = companies.find(c => c.id && c.id.toString() === companyId.toString());
            return company?.name || originalEmployee?.employee_company_name || 'To be assigned';
        }
        return originalEmployee?.employee_company_name || 'To be assigned';
    };

    // Get department name - More robust handling
    const getDepartmentName = () => {
        const departmentId = formData?.employee_department || originalEmployee?.employee_department;
        if (departmentId && Array.isArray(departments) && departments.length > 0) {
            const department = departments.find(d => d.id && d.id.toString() === departmentId.toString());
            return department?.name || originalEmployee?.employee_department_name || 'To be assigned';
        }
        return originalEmployee?.employee_department_name || 'To be assigned';
    };

    // Get designation name - More robust handling
    const getDesignationName = () => {
        const designationId = formData?.employee_designation || originalEmployee?.employee_designation;
        if (designationId && Array.isArray(designations) && designations.length > 0) {
            const designation = designations.find(d => d.id && d.id.toString() === designationId.toString());
            return designation?.title || originalEmployee?.employee_designation_name || 'To be assigned';
        }
        return originalEmployee?.employee_designation_name || 'To be assigned';
    };

    // Get appointment location name - More robust handling
    const getAppointmentLocationName = () => {
        const locationId = formData?.employee_appointment_location || originalEmployee?.employee_appointment_location;
        if (locationId && Array.isArray(locations) && locations.length > 0) {
            const location = locations.find(l => l.id && l.id.toString() === locationId.toString());
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location assigned';
        }
        return 'Not assigned';
    };

    // Get working location name - More robust handling
    const getWorkingLocationName = () => {
        const locationId = formData?.employee_working_location || originalEmployee?.employee_working_location;
        if (locationId && Array.isArray(locations) && locations.length > 0) {
            const location = locations.find(l => l.id && l.id.toString() === locationId.toString());
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location assigned';
        }
        return 'Not assigned';
    };

    const getSalaryLocationName = () => {
        const locationId = formData?.employee_salary_location || originalEmployee?.employee_salary_location
        if (locationId && Array.isArray(locations) && locations.length > 0) {
            const location = locations.find(l => l.id && l.id.toString() === locationId.toString());
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location assigned';
        }
        return 'Not assigned';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Set';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // ✅ FIXED: Calculate completion percentage using same logic as details page (sections-based)
    const getCompletionPercentage = () => {
        const totalSections = 11; // Updated to include work schedule

        const dataAvailability = {
            basic: !!originalEmployee,
            personal: !!originalEmployee?.personal_information,
            contact: !!originalEmployee?.contact_information,
            educational: !!originalEmployee?.educational_information,
            work_experience: !!originalEmployee?.work_experience,
            nationality: !!originalEmployee?.nationality_information,
            medical: !!originalEmployee?.medical_history,
            police_case: !!originalEmployee?.police_case_information,
            bank: !!originalEmployee?.bank_information,
            salary_structure: !!originalEmployee?.salary_assignment,
            work_schedule: !!originalEmployee?.work_schedule // Add this line
        };

        const completedSections = Object.values(dataAvailability).filter(Boolean).length;
        return Math.round((completedSections / totalSections) * 100);
    };

    // Get tab status with permission context
    const getTabStatus = (tabKey) => {
        if (completedTabs?.[tabKey]) {
            return { label: 'Complete', class: 'bg-success text-white' };
        }
        // Check if any fields are filled for this tab
        const hasData = checkTabHasData(tabKey);
        if (hasData) {
            return { label: 'In Progress', class: 'bg-warning text-dark' };
        }

        return { label: 'Not Started', class: 'bg-danger text-white' };
    };

    const checkTabHasData = (tabKey) => {
        if (!formData && !originalEmployee) return false;

        // Combine form data with original employee data
        const combinedData = { ...originalEmployee, ...formData };

        switch (tabKey) {
            case 'basic':
                return !!(combinedData.employee_id || combinedData.employee_first_name || combinedData.employee_last_name);
            case 'personal':
                return !!(combinedData.employee_gender || combinedData.employee_fathers_name || combinedData.employee_date_of_birth ||
                    combinedData.personal_information?.employee_gender || combinedData.personal_information?.employee_fathers_name);
            case 'contact':
                return !!(combinedData.employee_personal_contact_no || combinedData.employee_personal_email ||
                    combinedData.contact_information?.employee_personal_contact_no || combinedData.contact_information?.employee_personal_email);
            case 'education':
                return !!(combinedData.employee_highest_achieved_degree || combinedData.employee_highest_achieving_institution_name ||
                    combinedData.educational_information?.employee_highest_achieved_degree);
            case 'work_experience':
                return !!(combinedData.employee_previous_organization_name || combinedData.employee_previous_organization_designation ||
                    combinedData.work_experience?.Employee_Previous_Organization_Name);
            case 'nationality':
                return !!(combinedData.employee_nationality || combinedData.employee_national_id ||
                    combinedData.nationality_information?.employee_nationality);
            case 'medical':
                return !!(combinedData.asthma_history || combinedData.diabetes_history || combinedData.allergy_history ||
                    combinedData.medical_history?.asthma_history);
            case 'police_case':
                return !!(combinedData.police_case_history || combinedData.police_case_description ||
                    combinedData.police_case_information?.police_case_history);
            case 'bank':
                return !!(combinedData.bank_name || combinedData.account_number ||
                    combinedData.bank_information?.bank_name);
            case 'salary_structure':
                return !!(combinedData.salary_structure ||
                    currentSalaryAssignment?.salary_structure?.id ||
                    combinedData.salary_effective_from ||
                    currentSalaryAssignment?.effective_from);
            case 'work_schedule':
                // ✅ FIXED: Handle both direct ID and object format
                const hasWorkShift = !!(
                    combinedData.employee_workshift ||
                    currentWorkSchedule?.workshift ||  // Direct ID
                    currentWorkSchedule?.workshift?.id || // Object format
                    originalEmployee?.work_schedule?.workshift ||  // Direct ID
                    originalEmployee?.work_schedule?.workshift?.id  // Object format
                );

                const hasEffectiveDate = !!(
                    combinedData.schedule_effective_from ||
                    currentWorkSchedule?.effective_from ||
                    originalEmployee?.work_schedule?.effective_from
                );

                return hasWorkShift && hasEffectiveDate;
            default:
                return false;
        }
    };

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'Active':
                return 'bg-success text-white';
            case 'Inactive':
                return 'bg-secondary text-white';
            case 'On Leave':
                return 'bg-warning text-dark';
            case 'Resigned':
                return 'bg-danger text-white';
            case 'Terminated':
                return 'bg-danger text-white';
            case 'Retired':
                return 'bg-info text-white';
            default:
                return 'bg-success text-white';
        }
    };

    // Count uploaded files
    const getDocumentCount = () => {
        let count = 0;

        // Count existing documents from original employee
        if (originalEmployee?.educational_information) {
            const eduInfo = originalEmployee.educational_information;
            [
                'employee_psc_certificate',
                'employee_jsc_certificate',
                'employee_ssc_certificate',
                'employee_hsc_certificate',
                'employee_diploma_certificate',
                'employee_bachelor_certificate',
                'employee_master_certificate',
                'employee_phd_certificate'
            ].forEach(cert => {
                if (eduInfo[cert]) count++;
            });
        }

        if (originalEmployee?.nationality_information) {
            const natInfo = originalEmployee.nationality_information;
            [
                'employee_national_id_scanned_copy',
                'employee_passport_scanned_copy',
                'employee_other_nationality_document'
            ].forEach(doc => {
                if (natInfo[doc]) count++;
            });
        }

        if (originalEmployee?.work_experience?.employee_previous_organization_experience_certificate) {
            count++;
        }

        return count;
    };

    const employeeId = originalEmployee?.employee_id || formData?.employee_id 
    const employeeStatus = originalEmployee?.employee_status || formData?.employee_status || 'Active';
    const completionPercentage = getCompletionPercentage();

    return (
        <Col xl={3} lg={12}>
            <Card className="overflow-hidden">
                <CardBody>

                    <div className="rounded position-relative" style={{ height: '80px' }}>
                        {photoPreview ? (
                            <Image
                                src={photoPreview}
                                alt="employee"
                                className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5"
                                width={80}
                                height={80}
                                style={{ objectFit: 'cover' }}
                            />
                        ) : originalEmployee?.employee_photo ? (
                            <Image
                                src={originalEmployee.employee_photo}
                                alt="employee"
                                className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5"
                                width={80}
                                height={80}
                                style={{ objectFit: 'cover' }}
                            />
                        ) : (
                            <div className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center">
                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2rem' }} />
                            </div>
                        )}
                    </div>
                    <div className="mt-5 pt-3 ms-1">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h4 className="mb-0 text-dark fw-semibold">{getFullName()}</h4>
                            <div className="d-flex flex-column gap-1">
                                <span className={`badge fs-12 px-2 py-1 ${getStatusBadgeClass(employeeStatus)}`}>
                                    {employeeStatus}
                                </span>
                            </div>
                        </div>

                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Employee ID : </span> {employeeId || 'EMP-XXXX'}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Department : </span> {getDepartmentName()}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Designation : </span> {getDesignationName()}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Company : </span> {getCompanyName()}
                        </p>

                        <Row className="mt-3 justify-content-between">
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Profile</p>
                                <h5 className="mb-0 fw-semibold text-dark">{completionPercentage}%</h5>
                            </Col>
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Documents</p>
                                <h5 className="mb-0 fw-semibold text-dark">{getDocumentCount()}</h5>
                            </Col>
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Status</p>
                                <h5 className="mb-0 fw-semibold text-dark">
                                    {/* ✅ PERMISSIONS: Status based on permissions */}
                                    {uiPermissions.isReadOnly ? 'Viewing' :
                                        completionPercentage === 100 ? 'Complete' : 'Updating'}
                                </h5>
                            </Col>
                        </Row>

                        {/* ✅ FIXED: Add completion note to show consistency */}
                        {completionPercentage < 100 && (
                            <div className="mt-3">
                                <Alert variant="info" className="py-2">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        <strong>Profile {completionPercentage}% complete.</strong> Add missing sections to reach 100%.
                                    </small>
                                </Alert>
                            </div>
                        )}

                        <h4 className="mt-3 fs-17">Quick Info :</h4>
                        <div className="mt-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Basic Information</span>
                                <span className={`badge fs-11 ${getTabStatus('basic').class}`}>
                                    {getTabStatus('basic').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Personal Information</span>
                                <span className={`badge fs-11 ${getTabStatus('personal').class}`}>
                                    {getTabStatus('personal').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Contact Information</span>
                                <span className={`badge fs-11 ${getTabStatus('contact').class}`}>
                                    {getTabStatus('contact').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Educational Information</span>
                                <span className={`badge fs-11 ${getTabStatus('education').class}`}>
                                    {getTabStatus('education').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Work Experience</span>
                                <span className={`badge fs-11 ${getTabStatus('work_experience').class}`}>
                                    {getTabStatus('work_experience').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Nationality Information</span>
                                <span className={`badge fs-11 ${getTabStatus('nationality').class}`}>
                                    {getTabStatus('nationality').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Medical & Legal</span>
                                <span className={`badge fs-11 ${getTabStatus('medical').class}`}>
                                    {getTabStatus('medical').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Police Case Information</span>
                                <span className={`badge fs-11 ${getTabStatus('police_case').class}`}>
                                    {getTabStatus('police_case').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Bank Information</span>
                                <span className={`badge fs-11 ${getTabStatus('bank').class}`}>
                                    {getTabStatus('bank').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Salary Structure</span>
                                <span className={`badge fs-11 ${getTabStatus('salary_structure').class}`}>
                                    {getTabStatus('salary_structure').label}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Work Schedule</span>
                                <span className={`badge fs-11 ${getTabStatus('work_schedule').class}`}>
                                    {getTabStatus('work_schedule').label}
                                </span>
                            </div>
                        </div>

                        {/* Additional Info Section */}
                        {(formData?.employee_personal_email || originalEmployee?.contact_information?.employee_personal_email ||
                            formData?.employee_personal_contact_no || originalEmployee?.contact_information?.employee_personal_contact_no) && (
                                <div className="mt-3">
                                    <h4 className="fs-17">Contact Info :</h4>
                                    <div className="mt-2">
                                        {(formData?.employee_personal_email || originalEmployee?.contact_information?.employee_personal_email) && (
                                            <p className="text-muted fw-medium fs-14 mb-1">
                                                <IconifyIcon icon="solar:letter-broken" className="me-2" />
                                                {formData?.employee_personal_email || originalEmployee?.contact_information?.employee_personal_email}
                                            </p>
                                        )}
                                        {(formData?.employee_personal_contact_no || originalEmployee?.contact_information?.employee_personal_contact_no) && (
                                            <p className="text-muted fw-medium fs-14 mb-1">
                                                <IconifyIcon icon="solar:phone-broken" className="me-2" />
                                                {formData?.employee_personal_contact_no || originalEmployee?.contact_information?.employee_personal_contact_no}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                        {/* Location Info */}
                        <div className="mt-3">
                            <h4 className="fs-17">Location Info :</h4>
                            <div className="mt-2">
                                <p className="text-muted fw-medium fs-14 mb-1">
                                    <span className="text-dark me-1">Appointment : </span> {getAppointmentLocationName()}
                                </p>
                                <p className="text-muted fw-medium fs-14 mb-1">
                                    <span className="text-dark me-1">Working : </span> {getWorkingLocationName()}
                                </p>
                                {getSalaryLocationName() && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Salary : </span> {getSalaryLocationName()}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Additional Employee Details */}
                        <div className="mt-3">
                            <h4 className="fs-17">Employment Dates :</h4>
                            <div className="mt-2">
                                {(formData?.employee_hiring_date || originalEmployee?.employee_hiring_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Hiring Date: </span>
                                        {formatDate(formData?.employee_hiring_date || originalEmployee?.employee_hiring_date)}
                                    </p>
                                )}
                                {(formData?.employee_joining_date || originalEmployee?.employee_joining_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Joining Date: </span>
                                        {formatDate(formData?.employee_joining_date || originalEmployee?.employee_joining_date)}
                                    </p>
                                )}
                                {(formData?.employee_termination_date || originalEmployee?.employee_termination_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Termination Date: </span>
                                        {formatDate(formData?.employee_termination_date || originalEmployee?.employee_termination_date)}
                                    </p>
                                )}
                                {(formData?.employee_resigned_date || originalEmployee?.employee_resigned_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Resignation Date: </span>
                                        {formatDate(formData?.employee_resigned_date || originalEmployee?.employee_resigned_date)}
                                    </p>
                                )}
                                {(formData?.employee_retired_date || originalEmployee?.employee_retired_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Retired Date: </span>
                                        {formatDate(formData?.employee_retired_date || originalEmployee?.employee_retired_date)}
                                    </p>
                                )}
                                {(formData?.employee_inactive_date || originalEmployee?.employee_inactive_date) && (
                                    <p className="text-muted fw-medium fs-14 mb-1">
                                        <span className="text-dark me-1">Inactive Date: </span>
                                        {formatDate(formData?.employee_inactive_date || originalEmployee?.employee_inactive_date)}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* ✅ PERMISSIONS: Enhanced footer with permission-aware messaging */}
                        <div className="mt-4 pt-3 border-top">
                            <div className="d-grid gap-2">
                                <div className="text-center">
                                    <small className="text-muted">
                                        {completionPercentage === 100
                                            ? 'All sections completed! Employee profile is up to date.'
                                            : `Update remaining sections to complete profile (${completionPercentage}% done)`
                                        }
                                    </small>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardBody>
            </Card>
        </Col>
    );
};

export default EmployeeEditCard;