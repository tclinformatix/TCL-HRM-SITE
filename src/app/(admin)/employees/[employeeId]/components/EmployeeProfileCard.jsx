'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';

const EmployeeProfileCard = ({
    employee,
    companies = [],
    departments = [],
    designations = [],
    locations = [],
    // ✅ PERMISSIONS: Accept permissions prop
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, isReadOnly: true }
}) => {
    if (!employee) return null;

    // ✅ PERMISSIONS: Helper function to show permission alerts
    const showPermissionAlert = (action) => {
        alert(`You do not have permission to ${action} employees`);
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
                return 'bg-info text-white';
            case 'Terminated':
                return 'bg-danger text-white';
            case 'Retired':
                return 'bg-dark text-white';
            default:
                return 'bg-light text-dark';
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Set';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Extract employee name from nested structure or direct fields
    const getEmployeeName = () => {
        if (employee.contact_information?.employee_id_details?.employee_full_name) {
            return employee.contact_information.employee_id_details.employee_full_name;
        }

        // Fallback to constructing name from individual fields
        const nameParts = [
            employee.employee_first_name,
            employee.employee_middle_name,
            employee.employee_last_name
        ].filter(Boolean);

        return nameParts.length > 0 ? nameParts.join(' ') : 'N/A';
    };

    // Get company name with proper lookup
    const getCompanyName = () => {
        // Try direct name first
        if (employee.employee_company_name) {
            return employee.employee_company_name;
        }

        // Try lookup by ID if companies array is provided
        if (employee.employee_company && Array.isArray(companies) && companies.length > 0) {
            const company = companies.find(c => c.id && c.id.toString() === employee.employee_company.toString());
            return company?.name || 'Company Not Found';
        }

        return 'Not Assigned';
    };

    // Get department name with proper lookup
    const getDepartmentName = () => {
        // Try direct name first
        if (employee.employee_department_name) {
            return employee.employee_department_name;
        }

        // Try lookup by ID if departments array is provided
        if (employee.employee_department && Array.isArray(departments) && departments.length > 0) {
            const department = departments.find(d => d.id && d.id.toString() === employee.employee_department.toString());
            return department?.name || 'Department Not Found';
        }

        return 'Not Assigned';
    };

    // Get designation name with proper lookup
    const getDesignationName = () => {
        // Try direct name first
        if (employee.employee_designation_name) {
            return employee.employee_designation_name;
        }

        // Try lookup by ID if designations array is provided
        if (employee.employee_designation && Array.isArray(designations) && designations.length > 0) {
            const designation = designations.find(d => d.id && d.id.toString() === employee.employee_designation.toString());
            return designation?.title || 'Designation Not Found';
        }

        return 'Not Assigned';
    };

    // Get working location name with proper lookup
    const getWorkingLocation = () => {
        // Try direct name first
        if (employee.employee_working_location_name) {
            return employee.employee_working_location_name;
        }

        // Try lookup by ID if locations array is provided
        if (employee.employee_working_location && Array.isArray(locations) && locations.length > 0) {
            const location = locations.find(l => l.id && l.id.toString() === employee.employee_working_location.toString());
            return location ? `${location.name} - ${location.location_type}` : 'Location Not Found';
        }

        return 'Not Set';
    };

    // Get appointment location name with proper lookup
    const getAppointmentLocation = () => {
        // Try direct name first
        if (employee.employee_appointment_location_name) {
            return employee.employee_appointment_location_name;
        }

        // Try lookup by ID if locations array is provided
        if (employee.employee_appointment_location && Array.isArray(locations) && locations.length > 0) {
            const location = locations.find(l => l.id && l.id.toString() === employee.employee_appointment_location.toString());
            return location ? `${location.name} - ${location.location_type}` : 'Location Not Found';
        }

        return 'Not Set';
    };

    // ✅ PERMISSIONS: Handle edit employee with permission check
    const handleEditEmployee = () => {
        if (!uiPermissions.canUpdate) {
            showPermissionAlert('edit');
            return;
        }
        // Navigation will be handled by the Link component
    };

    return (
        <Card className="mb-3">
            <CardBody>
                {/* Profile Header */}
                <div className="d-flex align-items-center my-3 gap-3">
                    <div className="position-relative">
                        {employee.employee_photo ? (
                            <Image
                                src={employee.employee_photo}
                                alt="employee"
                                className="rounded-circle avatar-xl img-thumbnail"
                                width={80}
                                height={80}
                                style={{ objectFit: 'cover' }}
                            />
                        ) : (
                            <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center img-thumbnail">
                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2.5rem' }} />
                            </div>
                        )}
                    </div>
                    <div className="flex-grow-1">
                        <h3 className="fw-semibold mb-1">{getEmployeeName()}</h3>
                        <p className="text-muted mb-1">Employee ID: {employee.employee_id}</p>
                        <p className="text-muted mb-0">
                            {getDesignationName()} • {getDepartmentName()}
                        </p>
                    </div>
                    <div>
                        <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-3 py-2`}>
                            {employee.employee_status}
                        </span>
                    </div>
                </div>

                {/* ✅ PERMISSIONS: Action Buttons with permission checks */}
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mt-3">
                    <div>
                        {uiPermissions.canUpdate ? (
                            <Link href={`/employees/${employee.employee_id}/edit`}>
                                <Button variant="primary" className="me-2">
                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                    Edit Employee
                                </Button>
                            </Link>
                        ) : (
                            <Button
                                variant="outline-secondary"
                                className="me-2"
                                disabled
                                title="You don't have permission to edit employees"
                                onClick={() => showPermissionAlert('edit')}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Employee
                            </Button>
                        )}

                        {/* ✅ PERMISSIONS: Additional action buttons can be added here */}
                        {uiPermissions.canDelete && (
                            <Button variant="outline-danger" size="sm">
                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                Delete
                            </Button>
                        )}
                    </div>

                    {/* ✅ PERMISSIONS: Permission indicator */}
                    <div className="text-end">
                        <small className="text-muted d-block">Your Access Level:</small>
                        <div className="d-flex gap-1">
                            <span className={`badge fs-11 ${uiPermissions.canView ? 'bg-success' : 'bg-secondary'}`}>
                                View
                            </span>
                            <span className={`badge fs-11 ${uiPermissions.canUpdate ? 'bg-success' : 'bg-secondary'}`}>
                                Edit
                            </span>
                            <span className={`badge fs-11 ${uiPermissions.canDelete ? 'bg-success' : 'bg-secondary'}`}>
                                Delete
                            </span>
                        </div>
                    </div>
                </div>

                {/* Basic Information Grid */}
                <Row className="my-4">
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Company:</p>
                        <p className="mb-0">{getCompanyName()}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Department:</p>
                        <p className="mb-0">{getDepartmentName()}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Designation:</p>
                        <p className="mb-0">{getDesignationName()}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Status:</p>
                        <p className="mb-0">
                            <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-2 py-1`}>
                                {employee.employee_status}
                            </span>
                        </p>
                    </Col>
                </Row>

                <Row className="my-4">
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Hiring Date:</p>
                        <p className="mb-0">{formatDate(employee.employee_hiring_date)}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Joining Date:</p>
                        <p className="mb-0">{formatDate(employee.employee_joining_date)}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Working Location:</p>
                        <p className="mb-0">{getWorkingLocation()}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Appointment Location:</p>
                        <p className="mb-0">{getAppointmentLocation()}</p>
                    </Col>
                </Row>

                {/* Additional Personal Information */}
                {employee.personal_information && (
                    <Row className="my-4">
                        <Col lg={3}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Date of Birth:</p>
                            <p className="mb-0">{formatDate(employee.personal_information.employee_date_of_birth)}</p>
                        </Col>
                        <Col lg={3}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Blood Group:</p>
                            <p className="mb-0">
                                <span className="badge bg-danger text-white fs-12 px-2 py-1">
                                    {employee.personal_information.employee_blood_group || 'Not Provided'}
                                </span>
                            </p>
                        </Col>
                        <Col lg={3}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Gender:</p>
                            <p className="mb-0">{employee.personal_information.employee_gender?.charAt(0).toUpperCase() + employee.personal_information.employee_gender?.slice(1) || 'Not Provided'}</p>
                        </Col>
                        <Col lg={3}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Marital Status:</p>
                            <p className="mb-0">{employee.personal_information.employee_marital_status || 'Not Provided'}</p>
                        </Col>
                    </Row>
                )}

                {/* Contact Information */}
                {employee.contact_information && (
                    <>
                        <Row className="my-4">
                            <Col lg={6}>
                                <p className="text-dark fw-semibold fs-16 mb-1">Email Address:</p>
                                <p className="mb-0">
                                    {employee.contact_information.employee_personal_email ? (
                                        <a href={`mailto:${employee.contact_information.employee_personal_email}`} className="text-primary">
                                            {employee.contact_information.employee_personal_email}
                                        </a>
                                    ) : 'Not Provided'}
                                </p>
                            </Col>
                            <Col lg={6}>
                                <p className="text-dark fw-semibold fs-16 mb-1">Phone Number:</p>
                                <p className="mb-0">
                                    {employee.contact_information.employee_personal_contact_no ? (
                                        <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} className="text-primary">
                                            {employee.contact_information.employee_personal_contact_no}
                                        </a>
                                    ) : 'Not Provided'}
                                </p>
                            </Col>
                        </Row>

                        {/* Address Information */}
                        <Row className="my-4">
                            <Col lg={6}>
                                <p className="text-dark fw-semibold fs-16 mb-1">Present Address:</p>
                                <p className="mb-0">{employee.contact_information.employee_present_address || 'Not Provided'}</p>
                            </Col>
                            <Col lg={6}>
                                <p className="text-dark fw-semibold fs-16 mb-1">Permanent Address:</p>
                                <p className="mb-0">{employee.contact_information.employee_permanent_address || 'Not Provided'}</p>
                            </Col>
                        </Row>
                    </>
                )}

                {/* ✅ PERMISSIONS: Permission-based notice */}
                {uiPermissions.isReadOnly && (
                    <Row className="my-4">
                        <Col lg={12}>
                            <div className="alert alert-warning py-2">
                                <small>
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    You have read-only access to this employee's information.
                                </small>
                            </div>
                        </Col>
                    </Row>
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeProfileCard;