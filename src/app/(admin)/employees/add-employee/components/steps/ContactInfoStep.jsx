'use client';

import React from 'react';
import { Row, Col, Alert, Card, CardBody, Form } from 'react-bootstrap';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

const ContactInfoStep = ({
  control,
  errors,
  uiPermissions = {},
  emergencyContacts = [],
  addEmergencyContact,
  removeEmergencyContact,
  updateEmergencyContact
}) => {
  return (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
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
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_alternative_contact_no"
            placeholder="+1234567890"
            label="Alternative Contact"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_office_contact_no"
            placeholder="+1234567890"
            label="Office Contact"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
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
      <Col lg={6}>
        <div className="mb-3">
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
      <Col lg={12}>
        <div className="mb-3">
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
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="employee_permanent_address"
            label="Permanent Address *"
            rows={3}
            placeholder="Enter permanent address"
            error={errors.employee_permanent_address?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Emergency Contacts Section */}
      <Col lg={12}>
        <div className="mb-3 mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0">
              <IconifyIcon icon="solar:phone-calling-broken" className="me-2" />
              Emergency Contacts
            </h6>
            {!uiPermissions.isReadOnly && (
              <AppButton
                variant="outline-primary"
                size="sm"
                onClick={addEmergencyContact}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Add Contact
              </AppButton>
            )}
          </div>

          {emergencyContacts.length === 0 ? (
            <Alert variant="info" className="py-2">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
              No emergency contacts added yet. Click &quot;Add Contact&quot; to add emergency contact information.
            </Alert>
          ) : (
            emergencyContacts.map((contact, index) => (
              <Card key={contact.id} className="mb-3 border">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="mb-0">Emergency Contact {index + 1}</h6>
                    {!uiPermissions.isReadOnly && (
                      <AppButton
                        variant="outline-danger"
                        size="sm"
                        onClick={() => removeEmergencyContact(contact.id)}
                      >
                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                      </AppButton>
                    )}
                  </div>

                  <Row>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Contact Name *</label>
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
                      <div className="mb-3">
                        <label className="form-label">Relationship *</label>
                        <UniversalSearchableDropdown
                          options={['Father', 'Mother', 'Brother', 'Sister', 'Spouse', 'Friend', 'Others'].map(v => ({ value: v, label: v }))}
                          valueKey="value"
                          labelKey="label"
                          value={contact.employee_emergency_contact_relationship}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_relationship', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                          placeholder="Select Relationship"
                          name={`relationship_${contact.id}`}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Contact Number *</label>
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
                      <div className="mb-3">
                        <label className="form-label">Address</label>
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
