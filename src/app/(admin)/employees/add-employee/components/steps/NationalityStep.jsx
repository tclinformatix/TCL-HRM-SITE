'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const NationalityStep = ({
  control,
  uiPermissions = {},
  handleFileChange
}) => {
  return (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_nationality" className="form-label">Nationality *</label>
          <Controller
            name="employee_nationality"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Bangladeshi', 'Indian', 'Emirati', 'Nepali', 'Bhutanese', 'Sri Lankan', 'Pakistani', 'Afghani', 'Other'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Nationality"
                name="employee_nationality"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_national_id"
            placeholder="National ID Number"
            label="National ID Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_passport_number"
            placeholder="Passport Number"
            label="Passport Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employe_ssn"
            placeholder="Social Security Number"
            label="SSN"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Identity Documents Upload */}
      <Col lg={12}>
        <h5 className="mb-3 mt-4">Identity Documents</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">National ID Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Passport Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <label className="form-label">Other Nationality Document</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Any other nationality-related document (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default NationalityStep;
