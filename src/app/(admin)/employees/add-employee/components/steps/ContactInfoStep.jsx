'use client';

import { guideAnchor } from '@/guidance/anchor';
import React, { useState, useEffect } from 'react';
import { Row, Col, Card, CardBody, Form } from 'react-bootstrap';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

const ContactInfoStep = ({
  control,
  watch,
  setValue,
  errors,
  uiPermissions = {},
  emergencyContacts = [],
  relationshipChoices = [],
  dropdownOptions = {},
  dropdownFetchers = {},
  hasMoreMap = {},
  loadingMoreMap = {},
  handleLoadMore = () => {},
  addEmergencyContact,
  removeEmergencyContact,
  updateEmergencyContact
}) => {
  const choices = (dropdownOptions?.relationship && dropdownOptions.relationship.length > 0)
    ? dropdownOptions.relationship
    : relationshipChoices;

  const [isSameAsPresent, setIsSameAsPresent] = useState(false);
  const presentAddress = watch ? watch('employee_present_address') : '';

  useEffect(() => {
    if (isSameAsPresent && setValue) {
      setValue('employee_permanent_address', presentAddress || '', { shouldValidate: true, shouldDirty: true });
    }
  }, [isSameAsPresent, presentAddress, setValue]);

  const handleToggleSameAsPresent = () => {
    if (uiPermissions.isReadOnly) return;
    const nextState = !isSameAsPresent;
    setIsSameAsPresent(nextState);
    if (nextState && setValue) {
      setValue('employee_permanent_address', presentAddress || '', { shouldValidate: true, shouldDirty: true });
    }
  };

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Contact & Address Details</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.employee_personal_contact_no')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_personal_contact_no"
            placeholder="+1234567890"
            label="Personal Contact *"
            error={errors.employee_personal_contact_no?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_alternative_contact_no')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_alternative_contact_no"
            placeholder="+1234567890"
            label="Alternative Contact"
            error={errors.employee_alternative_contact_no?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_office_contact_no')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_office_contact_no"
            placeholder="+1234567890"
            label="Office Contact"
            error={errors.employee_office_contact_no?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_personal_email')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_personal_email"
            type="email"
            placeholder="john@example.com"
            label="Personal Email *"
            error={errors.employee_personal_email?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_office_email')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_office_email"
            type="email"
            placeholder="john@company.com"
            label="Office Email"
            error={errors.employee_office_email?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.employee_present_address')}>
        <div className="mb-2">
          <TextAreaFormInput
            control={control}
            name="employee_present_address"
            label="Present Address *"
            rows={3}
            placeholder="Enter present address"
            error={errors.employee_present_address?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.employee_permanent_address')}>
        <div className="mb-2">
          <div className="d-flex align-items-center gap-3 mb-1 flex-wrap">
            <label className="form-label fw-semibold text-body fs-13 mb-0">Permanent Address *</label>
            {!uiPermissions.isReadOnly && (
              <Form.Check
                type="checkbox"
                id="same_as_present_address_checkbox"
                {...guideAnchor('add-employee.field.same_as_present_address')}
                label="Same as Present Address"
                checked={isSameAsPresent}
                onChange={handleToggleSameAsPresent}
                className="fs-12 text-muted fw-normal user-select-none cursor-pointer"
              />
            )}
          </div>
          <TextAreaFormInput
            control={control}
            name="employee_permanent_address"
            rows={3}
            placeholder="Enter permanent address"
            error={errors.employee_permanent_address?.message}
            disabled={isSameAsPresent || uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Emergency Contacts Section */}
      <Col lg={12} className="mt-4 mb-2" {...guideAnchor('add-employee.field.emergency_contacts')}>
        <div className="d-flex justify-content-between align-items-center mb-1">
          <div className="d-flex align-items-center gap-2">
            <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
            <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Emergency Contacts *</h6>
          </div>
          {!uiPermissions.isReadOnly && (
            <AppButton
              variant="outline-primary"
              size="sm"
              onClick={addEmergencyContact}
              className="py-1"
              icon="solar:add-circle-broken"
            >
              Add Contact
            </AppButton>
          )}
        </div>
        <hr className="my-1 text-muted mb-3" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={12}>
        <div className="mb-2">
          {emergencyContacts.length === 0 ? (
            <div 
              className="d-flex align-items-center gap-3 p-3 rounded-3 border border-warning text-warning fs-12"
              style={{ backgroundColor: 'rgba(255, 193, 7, 0.05)' }}
            >
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0 text-warning" />
              <span>At least one emergency contact is required. Click &quot;Add Contact&quot; to add emergency contact information.</span>
            </div>
          ) : (
            emergencyContacts.map((contact, index) => (
              <Card key={contact.id} className="mb-3 border shadow-none" style={{ borderColor: 'rgba(96, 74, 227, 0.08)' }}>
                <CardBody className="p-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="mb-0 fs-12 fw-bold text-muted">Emergency Contact #{index + 1} *</h6>
                    {!uiPermissions.isReadOnly && emergencyContacts.length > 1 && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        onClick={() => removeEmergencyContact(contact.id)}
                        className="py-1 px-2 fs-11"
                        icon="solar:trash-bin-trash-broken"
                      >
                        Remove
                      </AppButton>
                    )}
                  </div>

                  <Row className="g-2">
                    <Col md={6}>
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-body fs-13">Contact Name *</label>
                        <Form.Control
                          type="text"
                          placeholder="Emergency contact name"
                          value={contact.employee_emergency_contact_name}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_name', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-body fs-13">Relationship *</label>
                        <UniversalSearchableDropdown
                          options={choices}
                          valueKey="value"
                          labelKey="label"
                          value={contact.employee_emergency_contact_relationship}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_relationship', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                          placeholder="Select Relationship"
                          name={`relationship_${contact.id}`}
                          isClearable={false}
                          hasMore={hasMoreMap?.relationship}
                          loadingMore={loadingMoreMap?.relationship}
                          fetchOptions={dropdownFetchers?.relationship}
                          onLoadMore={() => handleLoadMore?.('relationship')}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-body fs-13">Contact Number *</label>
                        <Form.Control
                          type="text"
                          placeholder="+1234567890"
                          value={contact.employee_emergency_contact_no}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_no', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-2">
                        <label className="form-label fw-semibold text-body fs-13">Address</label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          placeholder="Emergency contact address"
                          value={contact.employee_emergency_contact_address}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_address', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            ))
          )}
        </div>
      </Col>
    </Row>
  );
};

export default ContactInfoStep;
