'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { getEmployeeEmergencyContacts } from '@/helpers/employeeData';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

const ContactInfoTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-contact-information': ['view', 'update', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-contact-information', 'view'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-contact-information', 'update'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-contact-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-contact-information', 'audit-view-model')
    };

    const [emergencyContacts, setEmergencyContacts] = useState([]);
    const [emergencyContactsLoading, setEmergencyContactsLoading] = useState(false);

    const [isEditingContact, setIsEditingContact] = useState(false);
    const [submittingContact, setSubmittingContact] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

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

        try {
            const hasContactInfo = !!employee.contact_information;
            let body = { ...contactForm };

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

            if (hasContactInfo) {
                await employeeDetailAPI.updateContactDetails(employee.employee_id, body);
            } else {
                body.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createContactDetails(body);
            }

            showToast('Contact information updated successfully', 'success');
            setIsEditingContact(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving contact info:', err);
            showToast(err.message || 'Failed to save contact information', 'danger');
        } finally {
            setSubmittingContact(false);
        }
    };

    const renderContactHeaderActions = () => {
        return (
            <div className="d-flex gap-2 align-items-center">
                {!isEditingContact && uiPermissions.canAuditView && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowRecordHistoryModal(true)}
                        label="Contact Information History"
                        type="button"
                    />
                )}
                {!isEditingContact && uiPermissions.canAuditViewModel && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowModelHistoryModal(true)}
                        label="Audit History"
                        type="button"
                    />
                )}
                {isEditingContact ? (
                    <div className="d-flex gap-2">
                        <AppButton
                            variant="light"
                            size="xs"
                            onClick={handleCancelEditContact}
                            disabled={submittingContact}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            size="xs"
                            onClick={handleSaveContact}
                            disabled={submittingContact}
                            loading={submittingContact}
                            icon="solar:diskette-broken"
                        >
                            Save
                        </AppButton>
                    </div>
                ) : (
                    (() => {
                        const hasContactInfo = !!employee.contact_information;
                        const canAction = hasContactInfo ? uiPermissions.canUpdate : (uiPermissions.canCreate || uiPermissions.canUpdate);
                        return canAction && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleStartEditContact}
                                icon={hasContactInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
                            >
                                {hasContactInfo ? 'Edit Info' : 'Add Info'}
                            </AppButton>
                        );
                    })()
                )}
            </div>
        );
    };

    const renderContactEditForm = () => {
        return (
            <Form onSubmit={handleSaveContact}>
                <div className="w-100">
                    <h6 className="text-primary fw-bold mb-3 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:phone-calling-broken" className="me-2" />
                        Contact Numbers
                    </h6>
                    <Row className="gy-3 mb-4">
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Personal Contact *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Personal Contact"
                                    value={contactForm.employee_personal_contact_no}
                                    onChange={(e) => setContactForm(prev => ({ ...prev, employee_personal_contact_no: e.target.value }))}
                                    required
                                    disabled={submittingContact}
                                />
                            </Form.Group>
                        </Col>
                        
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Alternative Contact</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Alternative Contact"
                                    value={contactForm.employee_alternative_contact_no}
                                    onChange={(e) => setContactForm(prev => ({ ...prev, employee_alternative_contact_no: e.target.value }))}
                                    disabled={submittingContact}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Office Contact</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Office Contact"
                                    value={contactForm.employee_office_contact_no}
                                    onChange={(e) => setContactForm(prev => ({ ...prev, employee_office_contact_no: e.target.value }))}
                                    disabled={submittingContact}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <h6 className="text-primary fw-bold mb-3 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:letter-broken" className="me-2" />
                        Email Addresses
                    </h6>
                    <Row className="gy-3 mb-4">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Personal Email *</Form.Label>
                                <Form.Control
                                    type="email"
                                    placeholder="Enter Personal Email"
                                    value={contactForm.employee_personal_email}
                                    onChange={(e) => setContactForm(prev => ({ ...prev, employee_personal_email: e.target.value }))}
                                    required
                                    disabled={submittingContact}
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
                                    disabled={submittingContact}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <h6 className="text-primary fw-bold mb-3 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:map-point-wave-broken" className="me-2" />
                        Address Details
                    </h6>
                    <Row className="gy-3">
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
                                    disabled={submittingContact}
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
                                    disabled={submittingContact}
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
                                    disabled={contactForm.same_as_present_address || submittingContact}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </div>
            </Form>
        );
    };

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view contact information.
            </Alert>
        );
    }

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Contact & Address Details
                </h5>
                {renderContactHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingContact ? (
                    renderContactEditForm()
                ) : (
                    <div className="w-100">
                        <Row className="gy-4">
                            <Col md={12}>
                                <Card className="shadow-none border mb-0">
                                    <CardBody className="p-3">
                                        <h6 className="text-primary fw-bold mb-3 fs-13 d-flex align-items-center">
                                            <IconifyIcon icon="solar:phone-calling-broken" className="me-2" />
                                            Contact & Address Information
                                        </h6>
                                        {employee.contact_information ? (
                                            <Row className="gy-3">
                                                <DetailsField
                                                    label="Personal Contact"
                                                    value={employee.contact_information.employee_personal_contact_no ? (
                                                        <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} className="text-primary fw-medium">
                                                            {employee.contact_information.employee_personal_contact_no}
                                                        </a>
                                                    ) : '—'}
                                                    lg={6}
                                                />
                                                <DetailsField
                                                    label="Alternative Contact"
                                                    value={employee.contact_information.employee_alternative_contact_no ? (
                                                        <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} className="text-primary fw-medium">
                                                            {employee.contact_information.employee_alternative_contact_no}
                                                        </a>
                                                    ) : '—'}
                                                    lg={6}
                                                />
                                                <DetailsField
                                                    label="Office Contact"
                                                    value={employee.contact_information.employee_office_contact_no ? (
                                                        <a href={`tel:${employee.contact_information.employee_office_contact_no}`} className="text-primary fw-medium">
                                                            {employee.contact_information.employee_office_contact_no}
                                                        </a>
                                                    ) : '—'}
                                                    lg={6}
                                                />
                                                <DetailsField
                                                    label="Personal Email"
                                                    value={employee.contact_information.employee_personal_email ? (
                                                        <a href={`mailto:${employee.contact_information.employee_personal_email}`} className="text-primary fw-medium">
                                                            {employee.contact_information.employee_personal_email}
                                                        </a>
                                                    ) : '—'}
                                                    lg={6}
                                                />
                                                <DetailsField
                                                    label="Office Email"
                                                    value={employee.contact_information.employee_office_email ? (
                                                        <a href={`mailto:${employee.contact_information.employee_office_email}`} className="text-primary fw-medium">
                                                            {employee.contact_information.employee_office_email}
                                                        </a>
                                                    ) : '—'}
                                                    lg={6}
                                                />
                                                <DetailsField
                                                    label="Present Address"
                                                    value={employee.contact_information.employee_present_address || '—'}
                                                    lg={12}
                                                />
                                                <DetailsField
                                                    label="Permanent Address"
                                                    value={employee.contact_information.employee_permanent_address || '—'}
                                                    lg={12}
                                                />
                                            </Row>
                                        ) : (
                                            <Alert variant="info" className="mb-0">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                Contact information has not been provided for this employee.
                                            </Alert>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>

                            <Col md={12}>
                                <Card className="shadow-none border mb-0">
                                    <CardBody className="p-3">
                                        <h6 className="text-primary fw-bold mb-3 fs-13 d-flex align-items-center">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-2" />
                                            Emergency Contacts
                                        </h6>
                                        {emergencyContactsLoading ? (
                                            <div className="text-center py-3">
                                                <div className="spinner-border spinner-border-sm me-2 text-primary" />
                                                Loading emergency contacts...
                                            </div>
                                        ) : emergencyContacts && emergencyContacts.length > 0 ? (
                                            <Row className="gy-3">
                                                {emergencyContacts.map((contact, index) => (
                                                    <Col md={6} key={contact.id || index}>
                                                        <div className="border rounded p-3 bg-light bg-opacity-50">
                                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                                <h6 className="mb-0 text-dark fw-bold">{contact.employee_emergency_contact_name}</h6>
                                                                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-10 fs-10 px-2 py-0.5 select-none">
                                                                    {contact.employee_emergency_contact_relationship}
                                                                </span>
                                                            </div>
                                                            <hr className="my-1.5 opacity-5" />
                                                            <p className="mb-1.5 fs-12 text-muted">
                                                                <IconifyIcon icon="solar:phone-calling-linear" className="me-1.5 text-primary" />
                                                                <strong>Phone:</strong>{' '}
                                                                <a href={`tel:${contact.employee_emergency_contact_no}`} className="text-primary">
                                                                    {contact.employee_emergency_contact_no}
                                                                </a>
                                                            </p>
                                                            {contact.employee_emergency_contact_address && (
                                                                <p className="mb-0 fs-12 text-muted d-flex align-items-start">
                                                                    <IconifyIcon icon="solar:map-point-linear" className="me-1.5 mt-0.5 text-primary flex-shrink-0" />
                                                                    <span>
                                                                        <strong>Address:</strong> {contact.employee_emergency_contact_address}
                                                                    </span>
                                                                </p>
                                                            )}
                                                        </div>
                                                    </Col>
                                                ))}
                                            </Row>
                                        ) : (
                                            <Alert variant="info" className="mb-0 py-2">
                                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                No emergency contacts have been provided for this employee.
                                            </Alert>
                                        )}
                                    </CardBody>
                                </Card>
                            </Col>
                        </Row>
                    </div>
                )}
            {/* Contact Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeApi.getContactInfoHistory(employee.employee_id)}
                    modelName="Contact Information"
                />
            )}

            {/* Global Contact History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeApi.getContactInfoHistory()}
                    modelName="Employee"
                />
            )}
        </>
    );
};

export default ContactInfoTab;
