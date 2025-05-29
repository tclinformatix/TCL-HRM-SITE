'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';

const EmployeeEditCard = ({ employee }) => {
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

    // Calculate profile completion
    const calculateProfileCompletion = () => {
        let totalSections = 6; // Basic, Personal, Contact, Education, Nationality, Bank
        let completedSections = 0;

        // Check each section
        if (employee.employee_first_name && employee.employee_last_name) completedSections++;
        if (employee.personal_information?.employee_date_of_birth) completedSections++;
        if (employee.contact_information?.employee_personal_email) completedSections++;
        if (employee.educational_information?.employee_highest_achieved_degree) completedSections++;
        if (employee.nationality_information?.employee_nationality) completedSections++;
        if (employee.bank_information?.bank_name) completedSections++;

        return Math.round((completedSections / totalSections) * 100);
    };

    // Calculate documents count
    const calculateDocumentsCount = () => {
        let count = 0;
        if (employee.educational_information) {
            const eduInfo = employee.educational_information;
            [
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
        if (employee.nationality_information) {
            const natInfo = employee.nationality_information;
            [
                'employee_national_id_scanned_copy',
                'employee_passport_scanned_copy',
                'employee_other_nationality_document'
            ].forEach(doc => {
                if (natInfo[doc]) count++;
            });
        }
        if (employee.work_experience?.employee_previous_organization_experience_certificate) {
            count++;
        }
        return count;
    };

    const profileCompletion = calculateProfileCompletion();
    const documentsCount = calculateDocumentsCount();

    return (
        <Col xl={3} lg={12}>
            <Card className="overflow-hidden">
                <CardBody>
                    <div className="customer-bg rounded position-relative">
                        {employee.employee_photo ? (
                            <Image
                                src={employee.employee_photo}
                                alt="employee"
                                className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5"
                                width={80}
                                height={80}
                            />
                        ) : (
                            <div className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center">
                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2rem' }} />
                            </div>
                        )}
                    </div>
                    <div className="mt-5 pt-3 ms-1">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h4 className="mb-0 text-dark fw-semibold">{employee.employee_full_name || 'Unknown'}</h4>
                            <div>
                                <span className={`badge ${getStatusBadgeClass(employee.employee_status)} fs-12 px-2 py-1`}>
                                    {employee.employee_status}
                                </span>
                            </div>
                        </div>

                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Employee ID : </span> {employee.employee_id}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Department : </span> {employee.employee_department_name || 'Not assigned'}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Designation : </span> {employee.employee_designation_name || 'Not assigned'}
                        </p>
                        <p className="text-muted fw-medium fs-14 mb-1">
                            <span className="text-dark me-1">Company : </span> {employee.employee_company_name || 'Not assigned'}
                        </p>

                        <Row className="mt-3 justify-content-between">
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Profile</p>
                                <h5 className="mb-0 fw-semibold text-dark">{profileCompletion}%</h5>
                            </Col>
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Documents</p>
                                <h5 className="mb-0 fw-semibold text-dark">{documentsCount}</h5>
                            </Col>
                            <Col lg={4}>
                                <p className="fw-medium mb-2">Status</p>
                                <h5 className="mb-0 fw-semibold text-dark">
                                    {employee.employee_joining_date ? 'Active' : 'New'}
                                </h5>
                            </Col>
                        </Row>

                        <h4 className="mt-3 fs-17">Information Status :</h4>
                        <div className="mt-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Basic Information</span>
                                <span className="badge bg-success text-white fs-11">Complete</span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Contact Information</span>
                                <span className={`badge ${employee.contact_information ? 'bg-success text-white' : 'bg-warning text-dark'} fs-11`}>
                                    {employee.contact_information ? 'Complete' : 'Incomplete'}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Personal Information</span>
                                <span className={`badge ${employee.personal_information ? 'bg-success text-white' : 'bg-danger text-white'} fs-11`}>
                                    {employee.personal_information ? 'Complete' : 'Missing'}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Educational Information</span>
                                <span className={`badge ${employee.educational_information ? 'bg-success text-white' : 'bg-danger text-white'} fs-11`}>
                                    {employee.educational_information ? 'Complete' : 'Missing'}
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted fs-14">Bank Information</span>
                                <span className={`badge ${employee.bank_information ? 'bg-success text-white' : 'bg-warning text-dark'} fs-11`}>
                                    {employee.bank_information ? 'Complete' : 'Incomplete'}
                                </span>
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-top">
                            <div className="d-grid gap-2">
                                <Link href={`/employees/${employee.employee_id}`}>
                                    <Button variant="outline-primary" size="sm" className="w-100">
                                        <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                        View Profile
                                    </Button>
                                </Link>
                                <Button variant="outline-secondary" size="sm">
                                    <IconifyIcon icon="solar:printer-broken" className="me-1" />
                                    Print Profile
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardBody>
            </Card>
        </Col>
    );
};

export default EmployeeEditCard;