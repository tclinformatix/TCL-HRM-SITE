'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form, Card, CardBody, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import CardEditActions from '@/components/ui/CardEditActions';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const isValidPhoneNumber = (value) => {
    if (!value || typeof value !== 'string' || value.trim() === '') return false;
    const digitsOnly = value.replace(/\D/g, '');
    const phoneRegex = /^(\+?[0-9\s\-()]{6,20})$/;
    return phoneRegex.test(value.trim()) && digitsOnly.length >= 6 && digitsOnly.length <= 20;
};

const ContactInfoTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: contactPermissionsLoading, can: canContact } = useModulePermissions('employee-contact-information');
    const { loading: emergencyPermissionsLoading, can: canEmergency } = useModulePermissions('employee-emergency-contact-information');

    const contactPermissions = {
        ...parentPermissions,
        canView: contactPermissionsLoading ? true : (canContact.view || parentPermissions?.canView !== false),
        canCreate: contactPermissionsLoading ? false : (canContact.create || parentPermissions?.canCreate),
        canUpdate: contactPermissionsLoading ? false : (canContact.update || parentPermissions?.canUpdate),
        canDelete: contactPermissionsLoading ? false : (canContact.delete || parentPermissions?.canDelete),
        canAuditView: contactPermissionsLoading ? false : (canContact.auditView || parentPermissions?.canAuditView),
        canAuditViewModel: contactPermissionsLoading ? false : (canContact.auditViewModel || parentPermissions?.canAuditViewModel)
    };

    const emergencyPermissions = {
        ...parentPermissions,
        canView: emergencyPermissionsLoading ? true : (canEmergency.view || parentPermissions?.canView !== false),
        canCreate: emergencyPermissionsLoading ? false : (canEmergency.create || parentPermissions?.canCreate),
        canUpdate: emergencyPermissionsLoading ? false : (canEmergency.update || parentPermissions?.canUpdate),
        canDelete: emergencyPermissionsLoading ? false : (canEmergency.delete || parentPermissions?.canDelete),
        canAuditView: emergencyPermissionsLoading ? false : (canEmergency.auditView || parentPermissions?.canAuditView),
        canAuditViewModel: emergencyPermissionsLoading ? false : (canEmergency.auditViewModel || parentPermissions?.canAuditViewModel)
    };

    // ==========================================
    // CONTACT INFORMATION STATE
    // ==========================================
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

    // ==========================================
    // EMERGENCY CONTACT INFORMATION STATE
    // ==========================================
    const [emergencyContacts, setEmergencyContacts] = useState([]);
    const [loadingEmergencyContacts, setLoadingEmergencyContacts] = useState(false);
    const [relationshipChoices, setRelationshipChoices] = useState([]);

    const [showEmergencyModal, setShowEmergencyModal] = useState(false);
    const [editingEmergencyContact, setEditingEmergencyContact] = useState(null);
    const [submittingEmergency, setSubmittingEmergency] = useState(false);

    const [emergencyForm, setEmergencyForm] = useState({
        employee_emergency_contact_name: '',
        employee_emergency_contact_relationship: '',
        employee_emergency_contact_no: '',
        employee_emergency_contact_address: ''
    });

    const [showDeleteEmergencyModal, setShowDeleteEmergencyModal] = useState(false);
    const [contactToDelete, setContactToDelete] = useState(null);
    const [deletingEmergency, setDeletingEmergency] = useState(false);

    const [showEmergencyRecordHistoryModal, setShowEmergencyRecordHistoryModal] = useState(false);
    const [showEmergencyModelHistoryModal, setShowEmergencyModelHistoryModal] = useState(false);

    // Fetch Emergency Contacts
    const fetchEmergencyContacts = useCallback(async () => {
        if (!employee?.employee_id) return;
        try {
            setLoadingEmergencyContacts(true);
            const contacts = await employeeDetailAPI.getEmergencyContactsList(employee.employee_id);
            setEmergencyContacts(Array.isArray(contacts) ? contacts : (contacts?.results || []));
        } catch (err) {
            console.error('[ContactInfoTab] Failed to fetch emergency contacts:', err);
            setEmergencyContacts([]);
        } finally {
            setLoadingEmergencyContacts(false);
        }
    }, [employee?.employee_id]);

    // Fetch Utils (relationship choices from backend)
    const fetchEmergencyUtils = useCallback(async () => {
        try {
            const data = await employeeDetailAPI.getEmergencyContactUtils();
            if (data?.emergency_contact_relationship_choice) {
                const options = Object.entries(data.emergency_contact_relationship_choice).map(([k, v]) => ({
                    value: k,
                    label: v
                }));
                setRelationshipChoices(options);
            }
        } catch (err) {
            console.error('[ContactInfoTab] Failed to fetch emergency contact utils from backend:', err);
            setRelationshipChoices([]);
        }
    }, []);

    useEffect(() => {
        if (employee?.employee_id) {
            fetchEmergencyContacts();
            fetchEmergencyUtils();
        }
    }, [employee?.employee_id, fetchEmergencyContacts, fetchEmergencyUtils]);

    if (!employee) return null;

    // ==========================================
    // CONTACT INFORMATION HANDLERS
    // ==========================================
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

            // Proper validation checks
            if (!contactForm.employee_personal_contact_no?.trim()) {
                throw new Error('Personal contact number is required.');
            }
            if (!isValidPhoneNumber(contactForm.employee_personal_contact_no)) {
                throw new Error('Please enter a valid personal contact number (6-20 digits).');
            }
            if (contactForm.employee_alternative_contact_no?.trim() && !isValidPhoneNumber(contactForm.employee_alternative_contact_no)) {
                throw new Error('Please enter a valid alternative contact number (6-20 digits).');
            }
            if (contactForm.employee_office_contact_no?.trim() && !isValidPhoneNumber(contactForm.employee_office_contact_no)) {
                throw new Error('Please enter a valid office contact number (6-20 digits).');
            }
            if (!contactForm.employee_personal_email?.trim()) {
                throw new Error('Personal email is required.');
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(contactForm.employee_personal_email.trim())) {
                throw new Error('Please enter a valid personal email address.');
            }
            if (contactForm.employee_office_email?.trim() && !emailRegex.test(contactForm.employee_office_email.trim())) {
                throw new Error('Please enter a valid office email address.');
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

    // ==========================================
    // EMERGENCY CONTACT HANDLERS & MODAL
    // ==========================================
    const handleOpenAddEmergency = () => {
        setEditingEmergencyContact(null);
        setEmergencyForm({
            employee_emergency_contact_name: '',
            employee_emergency_contact_relationship: relationshipChoices[0]?.value || '',
            employee_emergency_contact_no: '',
            employee_emergency_contact_address: ''
        });
        setShowEmergencyModal(true);
    };

    const handleOpenEditEmergency = (contact) => {
        setEditingEmergencyContact(contact);
        setEmergencyForm({
            employee_emergency_contact_name: contact.employee_emergency_contact_name || '',
            employee_emergency_contact_relationship: contact.employee_emergency_contact_relationship || '',
            employee_emergency_contact_no: contact.employee_emergency_contact_no || '',
            employee_emergency_contact_address: contact.employee_emergency_contact_address || ''
        });
        setShowEmergencyModal(true);
    };

    const handleEmergencyFormSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        // Strict Validation with toast only
        if (!emergencyForm.employee_emergency_contact_name?.trim()) {
            showToast('Emergency contact name is required.', 'danger');
            return;
        }
        if (!emergencyForm.employee_emergency_contact_relationship) {
            showToast('Please select a relationship.', 'danger');
            return;
        }
        if (!emergencyForm.employee_emergency_contact_no?.trim()) {
            showToast('Emergency contact phone number is required.', 'danger');
            return;
        }
        if (!isValidPhoneNumber(emergencyForm.employee_emergency_contact_no)) {
            showToast('Please enter a valid phone number (6 to 20 digits, digits, optional +, -, spaces).', 'danger');
            return;
        }

        try {
            setSubmittingEmergency(true);
            const payload = {
                employee_emergency_contact_name: emergencyForm.employee_emergency_contact_name.trim(),
                employee_emergency_contact_relationship: emergencyForm.employee_emergency_contact_relationship,
                employee_emergency_contact_no: emergencyForm.employee_emergency_contact_no.trim(),
                employee_emergency_contact_address: emergencyForm.employee_emergency_contact_address?.trim() || ''
            };

            if (editingEmergencyContact) {
                const contactId = editingEmergencyContact.id || editingEmergencyContact.employee_id;
                await employeeDetailAPI.updateEmergencyContact(contactId, payload);
                showToast('Emergency contact updated successfully', 'success');
            } else {
                payload.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createEmergencyContact(payload);
                showToast('Emergency contact created successfully', 'success');
            }

            setShowEmergencyModal(false);
            fetchEmergencyContacts();
            if (onRefresh) {
                onRefresh();
            }
        } catch (err) {
            console.error('Error saving emergency contact:', err);
            showToast(err.message || 'Failed to save emergency contact', 'danger');
        } finally {
            setSubmittingEmergency(false);
        }
    };

    const handlePromptDeleteEmergency = (contact) => {
        setContactToDelete(contact);
        setShowDeleteEmergencyModal(true);
    };

    const handleConfirmDeleteEmergency = async () => {
        if (!contactToDelete) return;
        try {
            setDeletingEmergency(true);
            const contactId = contactToDelete.id || contactToDelete.employee_id;
            await employeeDetailAPI.deleteEmergencyContact(contactId);
            showToast('Emergency contact deleted successfully', 'success');
            setShowDeleteEmergencyModal(false);
            setContactToDelete(null);
            fetchEmergencyContacts();
            if (onRefresh) {
                onRefresh();
            }
        } catch (err) {
            console.error('Error deleting emergency contact:', err);
            showToast(err.message || 'Failed to delete emergency contact', 'danger');
        } finally {
            setDeletingEmergency(false);
        }
    };

    // ==========================================
    // RENDER HELPERS
    // ==========================================
    const renderContactHeaderActions = () => {
        return (
            <div className="d-flex flex-wrap gap-2 align-items-center">
                <CardEditActions
                    isEditing={isEditingContact}
                    onEdit={handleStartEditContact}
                    onCancel={handleCancelEditContact}
                    onSave={handleSaveContact}
                    submitting={submittingContact}
                    canUpdate={contactPermissions.canUpdate}
                    canCreate={contactPermissions.canCreate}
                    hasData={!!employee.contact_information}
                    editLabel="Edit Info"
                    addLabel="Add Info"
                    extraActions={
                        <>
                            {contactPermissions.canAuditView && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowRecordHistoryModal(true)}
                                    label="Contact Info History"
                                    type="button"
                                />
                            )}
                            {contactPermissions.canAuditViewModel && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowModelHistoryModal(true)}
                                    label="Audit History"
                                    type="button"
                                />
                            )}
                        </>
                    }
                />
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
                                    placeholder="e.g. +8801712345678"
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
                                    placeholder="e.g. +8801812345678"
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
                                    placeholder="e.g. +88029876543"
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
                                    placeholder="e.g. personal@example.com"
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
                                    placeholder="e.g. office@company.com"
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
                                    placeholder="Enter full present address"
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
                                    placeholder="Enter full permanent address"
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

    if (!contactPermissionsLoading && !emergencyPermissionsLoading && !contactPermissions.canView && !emergencyPermissions.canView) {
        return (
            <div className="p-3 text-muted fs-13 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-16 flex-shrink-0" />
                <span>You do not have permission to view contact or emergency contact information.</span>
            </div>
        );
    }

    return (
        <div className="w-100 d-flex flex-column gap-4">
            {/* 1. Contact & Address Information Card */}
            {contactPermissions.canView && (
                <div style={{
                    borderRadius: '8px',
                    border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                    background: isDark ? '#1e293b' : '#ffffff',
                    overflow: 'hidden',
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '12px 18px',
                        background: isDark ? '#1e293b' : '#fafafa',
                        borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10
                    }}>
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:phone-calling-broken" className="fs-17 text-primary" />
                            <span style={{ fontWeight: 600, fontSize: '0.875rem', color: isDark ? '#f1f5f9' : '#111827' }}>
                                Contact & Address Information
                            </span>
                        </div>

                        {renderContactHeaderActions()}
                    </div>

                    {isEditingContact ? (
                        <div style={{ padding: '16px 18px' }}>
                            {renderContactEditForm()}
                        </div>
                    ) : employee.contact_information ? (
                        <div style={{
                            padding: '16px 18px',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px'
                        }}>
                            {[
                                {
                                    label: 'Personal Contact',
                                    custom: employee.contact_information.employee_personal_contact_no ? (
                                        <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                                            {employee.contact_information.employee_personal_contact_no}
                                        </a>
                                    ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                                },
                                {
                                    label: 'Alternative Contact',
                                    custom: employee.contact_information.employee_alternative_contact_no ? (
                                        <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                                            {employee.contact_information.employee_alternative_contact_no}
                                        </a>
                                    ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                                },
                                {
                                    label: 'Office Contact',
                                    custom: employee.contact_information.employee_office_contact_no ? (
                                        <a href={`tel:${employee.contact_information.employee_office_contact_no}`} style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                                            {employee.contact_information.employee_office_contact_no}
                                        </a>
                                    ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                                },
                                {
                                    label: 'Personal Email',
                                    custom: employee.contact_information.employee_personal_email ? (
                                        <a href={`mailto:${employee.contact_information.employee_personal_email}`} style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                                            {employee.contact_information.employee_personal_email}
                                        </a>
                                    ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                                },
                                {
                                    label: 'Office Email',
                                    custom: employee.contact_information.employee_office_email ? (
                                        <a href={`mailto:${employee.contact_information.employee_office_email}`} style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                                            {employee.contact_information.employee_office_email}
                                        </a>
                                    ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                                },
                                {
                                    label: 'Present Address',
                                    value: employee.contact_information.employee_present_address
                                },
                                {
                                    label: 'Permanent Address',
                                    value: employee.contact_information.employee_permanent_address
                                }
                            ].map((f, i) => (
                                <div key={i} style={f.label.includes('Address') ? { gridColumn: 'span 2' } : {}}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        {f.label}
                                    </div>
                                    {f.custom || (
                                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#f8fafc' : '#1e293b', lineHeight: 1.4 }}>
                                            {f.value || <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ padding: '20px 18px' }}>
                            <div className="text-muted fs-13 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-16 flex-shrink-0" />
                                <span>Contact information has not been provided for this employee.</span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 2. Emergency Contact Information Section */}
            {emergencyPermissions.canView && (
                <div style={{
                    borderRadius: '8px',
                    border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                    background: isDark ? '#1e293b' : '#ffffff',
                    overflow: 'hidden',
                }}>
                {/* Header */}
                <div style={{
                    padding: '12px 18px',
                    background: isDark ? '#1e293b' : '#fafafa',
                    borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10
                }}>
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-17 text-primary" />
                        <span style={{ fontWeight: 600, fontSize: '0.875rem', color: isDark ? '#f1f5f9' : '#111827' }}>
                            Emergency Contact Information
                        </span>
                        {emergencyContacts.length > 0 && (
                            <Badge bg="soft-primary" className="text-primary rounded-pill px-2 fs-11">
                                {emergencyContacts.length}
                            </Badge>
                        )}
                    </div>

                    <div className="d-flex flex-wrap gap-2 align-items-center">
                        {emergencyPermissions.canAuditView && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowEmergencyRecordHistoryModal(true)}
                                label="Emergency History"
                                type="button"
                            />
                        )}
                        {emergencyPermissions.canAuditViewModel && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowEmergencyModelHistoryModal(true)}
                                label="Audit History"
                                type="button"
                            />
                        )}
                        {(emergencyPermissions.canCreate || emergencyPermissions.canUpdate) && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleOpenAddEmergency}
                                icon="solar:add-circle-broken"
                            >
                                Add Emergency Contact
                            </AppButton>
                        )}
                    </div>
                </div>

                {/* Emergency Contact Body */}
                <div style={{ padding: '16px 18px' }}>
                    {loadingEmergencyContacts ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" size="sm" className="me-2 text-primary" />
                            <span className="text-muted fs-13">Loading emergency contacts...</span>
                        </div>
                    ) : emergencyContacts.length === 0 ? (
                        <div 
                            className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded text-center"
                            style={{
                                background: isDark ? 'rgba(30, 41, 59, 0.5)' : '#f8fafc',
                                border: isDark ? '1px dashed #334155' : '1px dashed #cbd5e1'
                            }}
                        >
                            <div 
                                className="rounded-circle d-flex align-items-center justify-content-center mb-2"
                                style={{ width: 44, height: 44, background: isDark ? '#334155' : '#e2e8f0' }}
                            >
                                <IconifyIcon icon="solar:shield-user-broken" className="fs-22 text-muted" />
                            </div>
                            <h6 className="fw-semibold text-dark fs-13 mb-1">No Emergency Contacts Registered</h6>
                            <p className="text-muted fs-12 mb-3" style={{ maxWidth: 360 }}>
                                Add primary and secondary emergency contacts who can be reached in urgent situations.
                            </p>
                            {(emergencyPermissions.canCreate || emergencyPermissions.canUpdate) && (
                                <AppButton
                                    variant="primary"
                                    size="sm"
                                    onClick={handleOpenAddEmergency}
                                    icon="solar:add-circle-broken"
                                >
                                    Add Emergency Contact
                                </AppButton>
                            )}
                        </div>
                    ) : (
                        <Row className="g-3">
                            {emergencyContacts.map((contact, index) => (
                                <Col md={6} key={contact.id || index}>
                                    <div 
                                        className="h-100 p-3 rounded position-relative transition-all"
                                        style={{
                                            background: isDark ? '#0f172a' : '#ffffff',
                                            border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                                            boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.2)' : '0 1px 3px rgba(0,0,0,0.03)'
                                        }}
                                    >
                                        <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                                            <div>
                                                <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                                                    <h6 className="fw-bold text-dark fs-14 mb-0">
                                                        {contact.employee_emergency_contact_name || 'Unnamed Contact'}
                                                    </h6>
                                                    <Badge 
                                                        bg="primary" 
                                                        className="bg-opacity-10 text-primary border border-primary border-opacity-25 fs-11 px-2 py-0.5"
                                                    >
                                                        {contact.employee_emergency_contact_relationship || 'Contact'}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {(emergencyPermissions.canUpdate || emergencyPermissions.canDelete) && (
                                                <div className="d-flex align-items-center gap-1">
                                                    {emergencyPermissions.canUpdate && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenEditEmergency(contact)}
                                                            className="btn btn-sm btn-icon btn-ghost-secondary p-1"
                                                            title="Edit Contact"
                                                            style={{ lineHeight: 1 }}
                                                        >
                                                            <IconifyIcon icon="solar:pen-2-broken" className="fs-15 text-primary" />
                                                        </button>
                                                    )}
                                                    {emergencyPermissions.canDelete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handlePromptDeleteEmergency(contact)}
                                                            className="btn btn-sm btn-icon btn-ghost-danger p-1"
                                                            title="Delete Contact"
                                                            style={{ lineHeight: 1 }}
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-15 text-danger" />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="d-flex flex-column gap-2 mt-3 pt-2 border-top" style={{ borderColor: isDark ? '#1e293b' : '#f1f5f9' }}>
                                            <div className="d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:phone-calling-broken" className="fs-15 text-muted flex-shrink-0" />
                                                <span className="text-muted fs-12 fw-medium">Contact No:</span>
                                                {contact.employee_emergency_contact_no ? (
                                                    <a 
                                                        href={`tel:${contact.employee_emergency_contact_no}`} 
                                                        className="fw-semibold text-primary fs-12 text-decoration-none"
                                                    >
                                                        {contact.employee_emergency_contact_no}
                                                    </a>
                                                ) : (
                                                    <span className="text-muted fs-12">—</span>
                                                )}
                                            </div>

                                            <div className="d-flex align-items-start gap-2">
                                                <IconifyIcon icon="solar:map-point-broken" className="fs-15 text-muted flex-shrink-0 mt-0.5" />
                                                <span className="text-muted fs-12 fw-medium">Address:</span>
                                                <span className="text-dark fs-12 fw-normal flex-grow-1">
                                                    {contact.employee_emergency_contact_address || <span className="text-muted">Not Provided</span>}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Col>
                            ))}
                        </Row>
                    )}
                </div>
            </div>
            )}

            {/* Emergency Contact Create / Edit Modal */}
            <AppModal
                show={showEmergencyModal}
                onHide={() => !submittingEmergency && setShowEmergencyModal(false)}
                onSubmit={handleEmergencyFormSubmit}
                title={
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary fs-18" />
                        <span className="fw-bold fs-15 text-dark">
                            {editingEmergencyContact ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
                        </span>
                    </div>
                }
                size="md"
                submitLabel={editingEmergencyContact ? 'Update Contact' : 'Add Contact'}
                submitIcon={editingEmergencyContact ? 'solar:check-read-broken' : 'solar:add-circle-broken'}
                submitDisabled={submittingEmergency}
                submitting={submittingEmergency}
                cancelLabel="Cancel"
            >
                <Form onSubmit={handleEmergencyFormSubmit}>
                    <Row className="gy-3">
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Contact Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter full name of emergency contact"
                                    value={emergencyForm.employee_emergency_contact_name}
                                    onChange={(e) => setEmergencyForm(prev => ({ ...prev, employee_emergency_contact_name: e.target.value }))}
                                    required
                                    disabled={submittingEmergency}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Relationship *</Form.Label>
                                <UniversalSearchableDropdown
                                    options={relationshipChoices}
                                    valueKey="value"
                                    labelKey="label"
                                    value={emergencyForm.employee_emergency_contact_relationship}
                                    onChange={(e) => setEmergencyForm(prev => ({ ...prev, employee_emergency_contact_relationship: e.target.value }))}
                                    placeholder="Select Relationship"
                                    name="employee_emergency_contact_relationship"
                                    isClearable={false}
                                    disabled={submittingEmergency}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Contact Number *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g. +8801712345678"
                                    value={emergencyForm.employee_emergency_contact_no}
                                    onChange={(e) => setEmergencyForm(prev => ({ ...prev, employee_emergency_contact_no: e.target.value }))}
                                    required
                                    disabled={submittingEmergency}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Address</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    placeholder="Enter contact address (optional)"
                                    value={emergencyForm.employee_emergency_contact_address}
                                    onChange={(e) => setEmergencyForm(prev => ({ ...prev, employee_emergency_contact_address: e.target.value }))}
                                    disabled={submittingEmergency}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Form>
            </AppModal>

            {/* Emergency Contact Delete Confirmation Modal */}
            <AppModal
                show={showDeleteEmergencyModal}
                onHide={() => !deletingEmergency && setShowDeleteEmergencyModal(false)}
                onSubmit={handleConfirmDeleteEmergency}
                title={
                    <span className="text-danger d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-triangle-broken" />
                        Delete Emergency Contact
                    </span>
                }
                size="sm"
                submitLabel="Yes, Delete"
                submitVariant="danger"
                submitIcon="solar:trash-bin-trash-broken"
                submitDisabled={deletingEmergency}
                submitting={deletingEmergency}
                cancelLabel="Cancel"
            >
                <div className="text-center py-2">
                    <p className="fs-13 text-muted mb-2">
                        Are you sure you want to delete emergency contact <strong>{contactToDelete?.employee_emergency_contact_name}</strong>?
                    </p>
                    <small className="text-muted">This action cannot be undone.</small>
                </div>
            </AppModal>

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

            {/* Emergency Contact Record History Modal */}
            {showEmergencyRecordHistoryModal && (
                <RecordHistoryModal
                    show={showEmergencyRecordHistoryModal}
                    onHide={() => setShowEmergencyRecordHistoryModal(false)}
                    fetchData={() => employeeApi.getEmergencyContactInfoHistory(employee.employee_id)}
                    modelName="Emergency Contact Information"
                />
            )}

            {/* Emergency Contact Global Model History Modal */}
            {showEmergencyModelHistoryModal && (
                <HistoryViewModal
                    show={showEmergencyModelHistoryModal}
                    onHide={() => setShowEmergencyModelHistoryModal(false)}
                    fetchData={() => employeeApi.getEmergencyContactInfoHistory()}
                    modelName="Emergency Contact"
                />
            )}
        </div>
    );
};

export default ContactInfoTab;
