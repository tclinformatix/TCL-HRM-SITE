'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardHeader, CardTitle, Col, Nav, Row, Tab, Alert } from 'react-bootstrap';
import { useEffect, useState } from 'react';
import { getEmployeeEmergencyContacts } from '@/helpers/employeeData';

const EmployeeInformationTabs = ({ employee }) => {
    const [activeTab, setActiveTab] = useState('personal');
    const [emergencyContacts, setEmergencyContacts] = useState([]);
    const [emergencyContactsLoading, setEmergencyContactsLoading] = useState(false);

    useEffect(() => {
        const fetchEmergencyContacts = async () => {
            if (employee?.employee_id) {
                try {
                    setEmergencyContactsLoading(true);
                    const contacts = await getEmployeeEmergencyContacts(employee.employee_id);
                    setEmergencyContacts(contacts);
                } catch (error) {
                    console.error('Error fetching emergency contacts:', error);
                    setEmergencyContacts([]);
                } finally {
                    setEmergencyContactsLoading(false);
                }
            }
        };

        fetchEmergencyContacts();
    }, [employee?.employee_id]);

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
        <>
            {employee.personal_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Gender</label>
                            <p className="mb-0">
                                {employee.personal_information.employee_gender ?
                                    employee.personal_information.employee_gender.charAt(0).toUpperCase() +
                                    employee.personal_information.employee_gender.slice(1) :
                                    'Not Provided'
                                }
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Date of Birth</label>
                            <p className="mb-0">{formatDate(employee.personal_information.employee_date_of_birth)}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Father&apos;s Name</label>
                            <p className="mb-0">{employee.personal_information.employee_fathers_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Mother&apos;s Name</label>
                            <p className="mb-0">{employee.personal_information.employee_mothers_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Marital Status</label>
                            <p className="mb-0">{employee.personal_information.employee_marital_status || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Spouse Name</label>
                            <p className="mb-0">{employee.personal_information.employee_spouse_name || 'Not Applicable'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Blood Group</label>
                            <p className="mb-0">
                                <span className="badge bg-danger text-white fs-12 px-2 py-1">
                                    {employee.personal_information.employee_blood_group || 'Not Provided'}
                                </span>
                            </p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Personal information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderContactInfo = () => (
        <>
            {employee.contact_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Personal Contact</label>
                            <p className="mb-0">
                                {employee.contact_information.employee_personal_contact_no ? (
                                    <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} className="text-primary">
                                        {employee.contact_information.employee_personal_contact_no}
                                    </a>
                                ) : 'Not Provided'}
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Alternative Contact</label>
                            <p className="mb-0">
                                {employee.contact_information.employee_alternative_contact_no ? (
                                    <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} className="text-primary">
                                        {employee.contact_information.employee_alternative_contact_no}
                                    </a>
                                ) : 'Not Provided'}
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Office Contact</label>
                            <p className="mb-0">
                                {employee.contact_information.employee_office_contact_no ? (
                                    <a href={`tel:${employee.contact_information.employee_office_contact_no}`} className="text-primary">
                                        {employee.contact_information.employee_office_contact_no}
                                    </a>
                                ) : 'Not Provided'}
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Personal Email</label>
                            <p className="mb-0">
                                {employee.contact_information.employee_personal_email ? (
                                    <a href={`mailto:${employee.contact_information.employee_personal_email}`} className="text-primary">
                                        {employee.contact_information.employee_personal_email}
                                    </a>
                                ) : 'Not Provided'}
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Office Email</label>
                            <p className="mb-0">
                                {employee.contact_information.employee_office_email ? (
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
                            <p className="mb-0">{employee.contact_information.employee_present_address || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Permanent Address</label>
                            <p className="mb-0">{employee.contact_information.employee_permanent_address || 'Not Provided'}</p>
                        </div>
                    </Col>

                    {/* Emergency Contacts Section */}
                    <Col md={12}>
                        <div className="mb-3 mt-4">
                            <h6 className="fw-semibold text-primary">
                                <IconifyIcon icon="solar:phone-calling-broken" className="me-2" />
                                Emergency Contacts
                            </h6>
                            {emergencyContactsLoading ? (
                                <div className="text-center py-3">
                                    <div className="spinner-border spinner-border-sm me-2" />
                                    Loading emergency contacts...
                                </div>
                            ) : emergencyContacts && emergencyContacts.length > 0 ? (
                                <Row>
                                    {emergencyContacts.map((contact, index) => (
                                        <Col md={6} key={contact.id || index} className="mb-3">
                                            <div className="border rounded p-3 bg-light">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <h6 className="mb-0 text-dark">{contact.employee_emergency_contact_name}</h6>
                                                    <span className="badge bg-info text-white fs-11">
                                                        {contact.employee_emergency_contact_relationship}
                                                    </span>
                                                </div>
                                                <p className="mb-1">
                                                    <strong>Phone:</strong>{' '}
                                                    <a href={`tel:${contact.employee_emergency_contact_no}`} className="text-primary">
                                                        {contact.employee_emergency_contact_no}
                                                    </a>
                                                </p>
                                                {contact.employee_emergency_contact_address && (
                                                    <p className="mb-0 text-muted small">
                                                        <strong>Address:</strong> {contact.employee_emergency_contact_address}
                                                    </p>
                                                )}
                                            </div>
                                        </Col>
                                    ))}
                                </Row>
                            ) : (
                                <Alert variant="info" className="py-2">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    No emergency contacts have been provided for this employee.
                                </Alert>
                            )}
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Contact information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderEducationalInfo = () => (
        <>
            {employee.educational_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Highest Degree</label>
                            <p className="mb-0">
                                <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                    {employee.educational_information.employee_highest_achieved_degree || 'Not Provided'}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Institution Name</label>
                            <p className="mb-0">{employee.educational_information.employee_highest_achieving_institution_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Available Certificates</label>
                            <div className="d-flex flex-wrap gap-2">
                                {[
                                    {
 key: 'employee_psc_certificate',
label: 'PSC Certificate' 
},
                                    {
 key: 'employee_jsc_certificate',
label: 'JSC Certificate' 
},
                                    {
 key: 'employee_ssc_certificate',
label: 'SSC Certificate' 
},
                                    {
 key: 'employee_hsc_certificate',
label: 'HSC Certificate' 
},
                                    {
 key: 'employee_diploma_certificate',
label: 'Diploma Certificate' 
},
                                    {
 key: 'employee_bachelor_certificate',
label: 'Bachelor Certificate' 
},
                                    {
 key: 'employee_master_certificate',
label: 'Master Certificate' 
},
                                    {
 key: 'employee_phd_certificate',
label: 'PhD Certificate' 
}
                                ].map(cert => {
                                    if (employee.educational_information[cert.key]) {
                                        return (
                                            <span key={cert.key} className="badge bg-success text-white fs-12 px-2 py-1">
                                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                {cert.label}
                                            </span>
                                        );
                                    }
                                    return null;
                                })}
                                {![
                                    'employee_psc_certificate', 'employee_jsc_certificate', 'employee_ssc_certificate', 'employee_hsc_certificate', 'employee_diploma_certificate',
                                    'employee_bachelor_certificate', 'employee_master_certificate', 'employee_phd_certificate'
                                ].some(key => employee.educational_information[key]) && (
                                        <span className="text-muted">No certificates uploaded</span>
                                    )}
                            </div>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Educational information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderWorkExperience = () => (
        <>
            {employee.work_experience ? (
                <Row>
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
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Work experience information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderNationalityInfo = () => (
        <>
            {employee.nationality_information ? (
                <Row>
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
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:card-broken" className="me-1" />
                                        National ID Copy
                                    </span>
                                )}
                                {employee.nationality_information.employee_passport_scanned_copy && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:passport-broken" className="me-1" />
                                        Passport Copy
                                    </span>
                                )}
                                {employee.nationality_information.employee_other_nationality_document && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                        Other Documents
                                    </span>
                                )}
                                {!employee.nationality_information.employee_national_id_scanned_copy &&
                                    !employee.nationality_information.employee_passport_scanned_copy &&
                                    !employee.nationality_information.employee_other_nationality_document && (
                                        <span className="text-muted">No documents uploaded</span>
                                    )}
                            </div>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Nationality information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderBankInfo = () => (
        <>
            {employee.bank_information ? (
                <Row>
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
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Bank information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderMedicalInfo = () => (
        <>
            {employee.medical_history ? (
                <Row>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Medical Conditions</label>
                            <div className="d-flex flex-wrap gap-2 mb-3">
                                {[
                                    {
 key: 'asthma_history',
label: 'Asthma' 
},
                                    {
 key: 'diabetes_history',
label: 'Diabetes' 
},
                                    {
 key: 'heart_disease_history',
label: 'Heart Disease' 
},
                                    {
 key: 'epilepsy_history',
label: 'Epilepsy' 
},
                                    {
 key: 'kidney_disease_history',
label: 'Kidney Disease' 
},
                                    {
 key: 'blood_pressure_history',
label: 'Blood Pressure' 
}
                                ].map(condition => (
                                    <span
                                        key={condition.key}
                                        className={`badge fs-12 px-2 py-1 ${employee.medical_history[condition.key] ?
                                            'bg-warning text-dark' : 'bg-success text-white'
                                            }`}
                                    >
                                        {condition.label}: {employee.medical_history[condition.key] ? 'Yes' : 'No'}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Allergy History</label>
                            <p className="mb-0">{employee.medical_history.allergy_history || 'No known allergies'}</p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Medical history has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const renderPoliceCaseInfo = () => (
        <>
            {employee.police_case_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Police Case History</label>
                            <p className="mb-0">
                                <span className={`badge fs-12 px-2 py-1 ${employee.police_case_information.police_case_history ?
                                    'bg-warning text-dark' : 'bg-success text-white'
                                    }`}>
                                    {employee.police_case_information.police_case_history ? 'Yes' : 'No'}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Case Description</label>
                            <p className="mb-0">
                                {employee.police_case_information.police_case_description || 'No description provided'}
                            </p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Police case information has not been provided for this employee.
                </Alert>
            )}
        </>
    );

    const tabs = [
        {
 key: 'personal',
label: 'Personal Info',
icon: 'solar:user-broken',
content: renderPersonalInfo,
available: !!employee.personal_information 
},
        {
 key: 'contact',
label: 'Contact Info',
icon: 'solar:phone-broken',
content: renderContactInfo,
available: !!employee.contact_information 
},
        {
 key: 'education',
label: 'Education',
icon: 'solar:book-broken',
content: renderEducationalInfo,
available: !!employee.educational_information 
},
        {
 key: 'experience',
label: 'Experience',
icon: 'solar:case-broken',
content: renderWorkExperience,
available: !!employee.work_experience 
},
        {
 key: 'nationality',
label: 'Nationality',
icon: 'solar:flag-broken',
content: renderNationalityInfo,
available: !!employee.nationality_information 
},
        {
 key: 'bank',
label: 'Bank Info',
icon: 'solar:card-broken',
content: renderBankInfo,
available: !!employee.bank_information 
},
        {
 key: 'medical',
label: 'Medical History',
icon: 'solar:medical-kit-broken',
content: renderMedicalInfo,
available: !!employee.medical_history 
},
        {
 key: 'police_case',
label: 'Police Case',
icon: 'solar:shield-broken',
content: renderPoliceCaseInfo,
available: !!employee.police_case_information 
}
    ];

    return (
        <Card className="mb-3">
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
                                    className={`d-flex align-items-center gap-2 me-2 mb-2 ${!tab.available ? 'opacity-50' : ''
                                        }`}
                                >
                                    <IconifyIcon icon={tab.icon} />
                                    {tab.label}
                                    {!tab.available && (
                                        <IconifyIcon icon="solar:info-circle-broken" className="text-warning ms-1" />
                                    )}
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