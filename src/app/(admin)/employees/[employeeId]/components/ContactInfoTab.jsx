'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getEmployeeEmergencyContacts } from '@/helpers/employeeData';
import AppButton from '@/components/ui/AppButton';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';
import { DetailsField } from '@/components/details/DetailsCard';

const ContactInfoTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [emergencyContacts, setEmergencyContacts] = useState([]);
    const [emergencyContactsLoading, setEmergencyContactsLoading] = useState(false);

    const [isEditingContact, setIsEditingContact] = useState(false);
    const [submittingContact, setSubmittingContact] = useState(false);
    const [contactError, setContactError] = useState('');

    const [contactForm, setContactForm] = useState({
        employee_personal_contact_no: '',
        employee_alternative_contact_no: '',
        employee_office_contact_no: '',
        employee_personal_email: '',
        employee_office_email: '',
        employee_present_address: '',
        employee_permanent_address: '',
        same_as_present_address: false
    });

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

    const handleStartEditContact = () => {
        const info = employee.contact_information || {};
        setContactForm({
            employee_personal_contact_no: info.employee_personal_contact_no || '',
            employee_alternative_contact_no: info.employee_alternative_contact_no || '',
            employee_office_contact_no: info.employee_office_contact_no || '',
            employee_personal_email: info.employee_personal_email || '',
            employee_office_email: info.employee_office_email || '',
            employee_present_address: info.employee_present_address || '',
            employee_permanent_address: info.employee_permanent_address || '',
            same_as_present_address: false
        });
        setContactError('');
        setIsEditingContact(true);
    };

    const handleCancelEditContact = () => {
        setIsEditingContact(false);
    };

    const handlePresentAddressChange = (e) => {
        const val = e.target.value;
        setContactForm(prev => {
            const next = { ...prev, employee_present_address: val };
            if (prev.same_as_present_address) {
                next.employee_permanent_address = val;
            }
            return next;
        });
    };

    const handleSameAddressToggle = (e) => {
        const checked = e.target.checked;
        setContactForm(prev => {
            const next = { ...prev, same_as_present_address: checked };
            if (checked) {
                next.employee_permanent_address = prev.employee_present_address;
            }
            return next;
        });
    };

    const handleSaveContact = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingContact(true);
        setContactError('');

        try {
            const hasContactInfo = !!employee.contact_information;
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            let url = '';
            let method = '';
            let body = { ...contactForm };

            if (hasContactInfo) {
                url = `${BaseURL}/api/employee/employee/contact-information/${employee.employee_id}/update/`;
                method = 'PATCH';
            } else {
                url = `${BaseURL}/api/employee/employee/contact-information/create/`;
                method = 'POST';
                body.employee_id = employee.id;
            }

            // Simple validation checks
            if (!contactForm.employee_personal_contact_no?.trim()) {
                throw new Error('Personal contact number is required.');
            }
            if (!contactForm.employee_personal_email?.trim()) {
                throw new Error('Personal email is required.');
            }
            if (!contactForm.employee_present_address?.trim()) {
                throw new Error('Present address is required.');
            }
            if (!contactForm.employee_permanent_address?.trim()) {
                throw new Error('Permanent address is required.');
            }

            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(body)
            });

            if (response.ok) {
                showToast('Contact information updated successfully', 'success');
                setIsEditingContact(false);
                if (onRefresh) {
                    await onRefresh();
                }
            } else {
                const errData = await response.json().catch(() => ({}));
                const msg = errData.error || errData.message || errData.detail || 'Failed to update contact information';
                throw new Error(msg);
            }
        } catch (err) {
            console.error('Error saving contact info:', err);
            setContactError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save contact information', 'danger');
        } finally {
            setSubmittingContact(false);
        }
    };

    const renderContactHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingContact) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveContact}
                        disabled={submittingContact}
                        loading={submittingContact}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditContact}
                        disabled={submittingContact}
                    >
                        Cancel
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="soft-warning"
                size="sm"
                onClick={handleStartEditContact}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderContactEditForm = () => {
        return (
            <Form onSubmit={handleSaveContact}>
                {contactError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {contactError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Personal Contact *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Personal Contact"
                                value={contactForm.employee_personal_contact_no}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_personal_contact_no: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>
                    
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Alternative Contact</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Alternative Contact"
                                value={contactForm.employee_alternative_contact_no}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_alternative_contact_no: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Office Contact</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Office Contact"
                                value={contactForm.employee_office_contact_no}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_office_contact_no: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Personal Email *</Form.Label>
                            <Form.Control
                                type="email"
                                placeholder="Enter Personal Email"
                                value={contactForm.employee_personal_email}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_personal_email: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Office Email</Form.Label>
                            <Form.Control
                                type="email"
                                placeholder="Enter Office Email"
                                value={contactForm.employee_office_email}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_office_email: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Present Address *</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Enter Present Address"
                                value={contactForm.employee_present_address}
                                onChange={handlePresentAddressChange}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group className="mb-2">
                            <Form.Check
                                type="checkbox"
                                id="same_as_present_address"
                                label="Permanent Address same as Present Address"
                                checked={contactForm.same_as_present_address}
                                onChange={handleSameAddressToggle}
                                className="fs-13 text-muted"
                            />
                        </Form.Group>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Permanent Address *</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Enter Permanent Address"
                                value={contactForm.employee_permanent_address}
                                onChange={(e) => setContactForm(prev => ({ ...prev, employee_permanent_address: e.target.value }))}
                                required
                                disabled={contactForm.same_as_present_address}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Contact Information
                </h5>
                {renderContactHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingContact ? (
                renderContactEditForm()
            ) : (
                employee.contact_information ? (
                    <Row className="gy-3">
                        <DetailsField
                            label="Personal Contact"
                            value={employee.contact_information.employee_personal_contact_no ? (
                                <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} className="text-primary">
                                    {employee.contact_information.employee_personal_contact_no}
                                </a>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Alternative Contact"
                            value={employee.contact_information.employee_alternative_contact_no ? (
                                <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} className="text-primary">
                                    {employee.contact_information.employee_alternative_contact_no}
                                </a>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Office Contact"
                            value={employee.contact_information.employee_office_contact_no ? (
                                <a href={`tel:${employee.contact_information.employee_office_contact_no}`} className="text-primary">
                                    {employee.contact_information.employee_office_contact_no}
                                </a>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Personal Email"
                            value={employee.contact_information.employee_personal_email ? (
                                <a href={`mailto:${employee.contact_information.employee_personal_email}`} className="text-primary">
                                    {employee.contact_information.employee_personal_email}
                                </a>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Office Email"
                            value={employee.contact_information.employee_office_email ? (
                                <a href={`mailto:${employee.contact_information.employee_office_email}`} className="text-primary">
                                    {employee.contact_information.employee_office_email}
                                </a>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Present Address"
                            value={employee.contact_information.employee_present_address}
                            lg={12}
                        />
                        <DetailsField
                            label="Permanent Address"
                            value={employee.contact_information.employee_permanent_address}
                            lg={12}
                        />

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
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Contact information has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default ContactInfoTab;
