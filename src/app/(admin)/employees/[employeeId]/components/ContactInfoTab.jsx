'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const ContactInfoTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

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
        <div className="w-100">
            <div style={{
                borderRadius: '14px',
                border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                borderLeft: '4px solid #10b981',
                background: isDark ? '#1a2236' : '#ffffff',
                overflow: 'hidden',
                boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(16,185,129,0.06)'
            }}>
                {/* Header */}
                <div style={{
                    padding: '12px 18px',
                    background: isDark
                        ? 'linear-gradient(90deg, #132a22 0%, #1a2236 100%)'
                        : 'linear-gradient(90deg, #ecfdf5 0%, #f8faff 100%)',
                    borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10
                }}>
                    <div className="d-flex align-items-center gap-2">
                        <div style={{
                            width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                            background: 'linear-gradient(135deg, #10b981, #059669)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            <IconifyIcon icon="solar:phone-calling-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#6ee7b7' : '#065f46', letterSpacing: '-0.1px' }}>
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
                                    <a href={`tel:${employee.contact_information.employee_personal_contact_no}`} style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>
                                        {employee.contact_information.employee_personal_contact_no}
                                    </a>
                                ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                            },
                            {
                                label: 'Alternative Contact',
                                custom: employee.contact_information.employee_alternative_contact_no ? (
                                    <a href={`tel:${employee.contact_information.employee_alternative_contact_no}`} style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>
                                        {employee.contact_information.employee_alternative_contact_no}
                                    </a>
                                ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                            },
                            {
                                label: 'Office Contact',
                                custom: employee.contact_information.employee_office_contact_no ? (
                                    <a href={`tel:${employee.contact_information.employee_office_contact_no}`} style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>
                                        {employee.contact_information.employee_office_contact_no}
                                    </a>
                                ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                            },
                            {
                                label: 'Personal Email',
                                custom: employee.contact_information.employee_personal_email ? (
                                    <a href={`mailto:${employee.contact_information.employee_personal_email}`} style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>
                                        {employee.contact_information.employee_personal_email}
                                    </a>
                                ) : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>
                            },
                            {
                                label: 'Office Email',
                                custom: employee.contact_information.employee_office_email ? (
                                    <a href={`mailto:${employee.contact_information.employee_office_email}`} style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>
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
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                    {f.label}
                                </div>
                                {f.custom || (
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b', lineHeight: 1.4 }}>
                                        {f.value || '—'}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Contact information has not been provided for this employee.
                        </Alert>
                    </div>
                )}
            </div>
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
        </div>
    );
};

export default ContactInfoTab;
