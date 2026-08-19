'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getEmployeeEmergencyContacts } from '@/helpers/employeeData';

const ContactInfoTab = ({ employee }) => {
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

    return (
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
};

export default ContactInfoTab;
