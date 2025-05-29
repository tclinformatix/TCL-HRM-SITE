'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';

const EmployeeProfileCard = ({ employee }) => {
    if (!employee) return null;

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

    return (
        <Card>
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
                            />
                        ) : (
                            <div className="avatar-xl bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center img-thumbnail">
                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2.5rem' }} />
                            </div>
                        )}
                    </div>
                    <div className="flex-grow-1">
                        <h3 className="fw-semibold mb-1">{employee.contact_information.employee_id_details.employee_full_name || 'N/A'}</h3>
                        <p className="text-muted mb-1">Employee ID: {employee.employee_id}</p>
                        <p className="text-muted mb-0">
                            {employee.employee_designation_name} • {employee.employee_department_name}
                        </p>
                    </div>
                    <div>
                        <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-3 py-2`}>
                            {employee.employee_status}
                        </span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mt-3">
                    <div>
                        <Link href={`/employees/${employee.employee_id}/edit`}>
                            <Button variant="primary" className="me-2">
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Employee
                            </Button>
                        </Link>
                        <Button variant="outline-primary">
                            <IconifyIcon icon="solar:printer-broken" className="me-1" />
                            Print Profile
                        </Button>
                    </div>
                    <div className="d-flex gap-1">
                        <Button variant="dark" className="avatar-sm d-flex align-items-center justify-content-center fs-20">
                            <IconifyIcon icon="solar:share-broken" />
                        </Button>
                        <Button variant="primary" className="avatar-sm d-flex align-items-center justify-content-center fs-20">
                            <IconifyIcon icon="solar:bookmark-broken" />
                        </Button>
                    </div>
                </div>

                {/* Basic Information Grid */}
                <Row className="my-4">
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Company:</p>
                        <p className="mb-0">{employee.employee_company_name || 'Not Assigned'}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Department:</p>
                        <p className="mb-0">{employee.employee_department_name || 'Not Assigned'}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Designation:</p>
                        <p className="mb-0">{employee.employee_designation_name || 'Not Assigned'}</p>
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
                        <p className="mb-0">{employee.employee_working_location || 'Not Set'}</p>
                    </Col>
                    <Col lg={3}>
                        <p className="text-dark fw-semibold fs-16 mb-1">Appointment Location:</p>
                        <p className="mb-0">{employee.employee_appointment_location || 'Not Set'}</p>
                    </Col>
                </Row>

                {/* Contact Information */}
                {employee.contact_information && (
                    <Row className="my-4">
                        <Col lg={6}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Email Address:</p>
                            <p className="mb-0">
                                <a href={`mailto:${employee.contact_information.employee_personal_email}`} className="text-primary">
                                    {employee.contact_information.employee_personal_email || 'Not Provided'}
                                </a>
                            </p>
                        </Col>
                        <Col lg={6}>
                            <p className="text-dark fw-semibold fs-16 mb-1">Phone Number:</p>
                            <p className="mb-0">
                                <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} className="text-primary">
                                    {employee.contact_information.employee_personal_contact_no || 'Not Provided'}
                                </a>
                            </p>
                        </Col>
                    </Row>
                )}

                {/* Address Information */}
                {employee.contact_information && (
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
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeProfileCard;