'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardHeader, CardTitle, Col, Nav, Row, Tab } from 'react-bootstrap';
import { useState } from 'react';

const EmployeeInformationTabs = ({ employee }) => {
    const [activeTab, setActiveTab] = useState('personal');

    if (!employee) return null;

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Provided';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    const renderPersonalInfo = () => (
        <Row>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Gender</label>
                    <p className="mb-0">{employee.personal_information?.employee_gender || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Date of Birth</label>
                    <p className="mb-0">{formatDate(employee.personal_information?.employee_date_of_birth)}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Father's Name</label>
                    <p className="mb-0">{employee.personal_information?.employee_fathers_name || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Mother's Name</label>
                    <p className="mb-0">{employee.personal_information?.employee_mothers_name || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Marital Status</label>
                    <p className="mb-0">{employee.personal_information?.employee_marital_status || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Spouse Name</label>
                    <p className="mb-0">{employee.personal_information?.employee_spouse_name || 'Not Applicable'}</p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Blood Group</label>
                    <p className="mb-0">
                        <span className="badge bg-danger text-white fs-12 px-2 py-1">
                            {employee.personal_information?.employee_blood_group || 'Not Provided'}
                        </span>
                    </p>
                </div>
            </Col>
        </Row>
    );

    const renderContactInfo = () => (
        <Row>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Personal Contact</label>
                    <p className="mb-0">
                        <a href={`tel:${employee.contact_information?.employee_personal_contact_no}`} className="text-primary">
                            {employee.contact_information?.employee_personal_contact_no || 'Not Provided'}
                        </a>
                    </p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Alternative Contact</label>
                    <p className="mb-0">
                        {employee.contact_information?.employee_alternative_contact_no ? (
                            <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} className="text-primary">
                                {employee.contact_information.employee_alternative_contact_no}
                            </a>
                        ) : 'Not Provided'}
                    </p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Personal Email</label>
                    <p className="mb-0">
                        <a href={`mailto:${employee.contact_information?.employee_personal_email}`} className="text-primary">
                            {employee.contact_information?.employee_personal_email || 'Not Provided'}
                        </a>
                    </p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Office Email</label>
                    <p className="mb-0">
                        {employee.contact_information?.employee_office_email ? (
                            <a href={`mailto:${employee.contact_information.employee_office_email}`} className="text-primary">
                                {employee.contact_information.employee_office_email}
                            </a>
                        ) : 'Not Provided'}
                    </p>
                </div>
            </Col>
            <Col md={12}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Present Address</label>
                    <p className="mb-0">{employee.contact_information?.employee_present_address || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={12}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Permanent Address</label>
                    <p className="mb-0">{employee.contact_information?.employee_permanent_address || 'Not Provided'}</p>
                </div>
            </Col>
        </Row>
    );

    const renderEducationalInfo = () => (
        <Row>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Highest Degree</label>
                    <p className="mb-0">
                        <span className="badge bg-primary text-white fs-12 px-2 py-1">
                            {employee.educational_information?.employee_highest_achieved_degree || 'Not Provided'}
                        </span>
                    </p>
                </div>
            </Col>
            <Col md={6}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Institution Name</label>
                    <p className="mb-0">{employee.educational_information?.employee_highest_achieving_institution_name || 'Not Provided'}</p>
                </div>
            </Col>
            <Col md={12}>
                <div className="mb-3">
                    <label className="form-label fw-semibold">Available Certificates</label>
                    <div className="d-flex flex-wrap gap-2">
                        {employee.educational_information ? (
                            <>
                                {employee.educational_information.employee_ssc_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">SSC Certificate</span>
                                )}
                                {employee.educational_information.employee_hsc_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">HSC Certificate</span>
                                )}
                                {employee.educational_information.employee_diploma_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">Diploma Certificate</span>
                                )}
                                {employee.educational_information.employee_bachelor_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">Bachelor Certificate</span>
                                )}
                                {employee.educational_information.employee_master_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">Master Certificate</span>
                                )}
                                {employee.educational_information.employee_phd_certificate && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">PhD Certificate</span>
                                )}
                            </>
                        ) : (
                            <span className="text-muted">No certificates uploaded</span>
                        )}
                    </div>
                </div>
            </Col>
        </Row>
    );

    const renderWorkExperience = () => (
        <Row>
            {employee.work_experience ? (
                <>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Previous Organization</label>
                            <p className="mb-0">{employee.work_experience.Employee_Previous_Organization_Name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Previous Designation</label>
                            <p className="mb-0">{employee.work_experience.employee_previous_organization_designation || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Joining Date</label>
                            <p className="mb-0">{formatDate(employee.work_experience.employee_previous_organization_joining_date)}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Leaving Date</label>
                            <p className="mb-0">{formatDate(employee.work_experience.employee_previous_organization_leaving_date)}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Experience Certificate</label>
                            <p className="mb-0">
                                {employee.work_experience.employee_previous_organization_experience_certificate ? (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                        Available
                                    </span>
                                ) : (
                                    <span className="text-muted">Not Available</span>
                                )}
                            </p>
                        </div>
                    </Col>
                </>
            ) : (
                <Col md={12}>
                    <p className="text-muted text-center py-4">No work experience information available</p>
                </Col>
            )}
        </Row>
    );

    const renderNationalityInfo = () => (
        <Row>
            {employee.nationality_information ? (
                <>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Nationality</label>
                            <p className="mb-0">
                                <span className="badge bg-info text-white fs-12 px-2 py-1">
                                    {employee.nationality_information.employee_nationality}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">National ID</label>
                            <p className="mb-0">{employee.nationality_information.employee_national_id || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Passport Number</label>
                            <p className="mb-0">{employee.nationality_information.employee_passport_number || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">SSN</label>
                            <p className="mb-0">{employee.nationality_information.employe_ssn || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Available Documents</label>
                            <div className="d-flex flex-wrap gap-2">
                                {employee.nationality_information.employee_national_id_scanned_copy && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">National ID Copy</span>
                                )}
                                {employee.nationality_information.employee_passport_scanned_copy && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">Passport Copy</span>
                                )}
                                {employee.nationality_information.employee_other_nationality_document && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">Other Documents</span>
                                )}
                                {!employee.nationality_information.employee_national_id_scanned_copy &&
                                    !employee.nationality_information.employee_passport_scanned_copy &&
                                    !employee.nationality_information.employee_other_nationality_document && (
                                        <span className="text-muted">No documents uploaded</span>
                                    )}
                            </div>
                        </div>
                    </Col>
                </>
            ) : (
                <Col md={12}>
                    <p className="text-muted text-center py-4">No nationality information available</p>
                </Col>
            )}
        </Row>
    );

    const renderBankInfo = () => (
        <Row>
            {employee.bank_information ? (
                <>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Bank Name</label>
                            <p className="mb-0">{employee.bank_information.bank_name}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Branch Name</label>
                            <p className="mb-0">{employee.bank_information.branch_name}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Number</label>
                            <p className="mb-0">
                                <code className="bg-light text-dark p-1 rounded">
                                    {employee.bank_information.account_number}
                                </code>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Type</label>
                            <p className="mb-0">
                                <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                    {employee.bank_information.account_type}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Holder</label>
                            <p className="mb-0">{employee.bank_information.account_holder_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Bank Address</label>
                            <p className="mb-0">{employee.bank_information.bank_address || 'Not Provided'}</p>
                        </div>
                    </Col>
                </>
            ) : (
                <Col md={12}>
                    <p className="text-muted text-center py-4">No bank information available</p>
                </Col>
            )}
        </Row>
    );

    const tabs = [
        { key: 'personal', label: 'Personal Info', icon: 'solar:user-broken', content: renderPersonalInfo },
        { key: 'contact', label: 'Contact Info', icon: 'solar:phone-broken', content: renderContactInfo },
        { key: 'education', label: 'Education', icon: 'solar:book-broken', content: renderEducationalInfo },
        { key: 'experience', label: 'Experience', icon: 'solar:case-broken', content: renderWorkExperience },
        { key: 'nationality', label: 'Nationality', icon: 'solar:flag-broken', content: renderNationalityInfo },
        { key: 'bank', label: 'Bank Info', icon: 'solar:card-broken', content: renderBankInfo }
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle as={'h4'}>Detailed Information</CardTitle>
            </CardHeader>
            <CardBody>
                <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
                    <Nav variant="pills" className="flex-row mb-4">
                        {tabs.map(tab => (
                            <Nav.Item key={tab.key}>
                                <Nav.Link
                                    eventKey={tab.key}
                                    className="d-flex align-items-center gap-2 me-2 mb-2"
                                >
                                    <IconifyIcon icon={tab.icon} />
                                    {tab.label}
                                </Nav.Link>
                            </Nav.Item>
                        ))}
                    </Nav>

                    <Tab.Content>
                        {tabs.map(tab => (
                            <Tab.Pane key={tab.key} eventKey={tab.key}>
                                {tab.content()}
                            </Tab.Pane>
                        ))}
                    </Tab.Content>
                </Tab.Container>
            </CardBody>
        </Card>
    );
};

export default EmployeeInformationTabs;