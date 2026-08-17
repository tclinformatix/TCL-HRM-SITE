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
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: '#9333ea' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Nationality & Identity</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_nationality" className="form-label fw-semibold text-dark fs-13">Nationality *</label>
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
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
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
        <div className="mb-2">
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
        <div className="mb-2">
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
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: '#9333ea' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Identity Documents</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">National ID Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Passport Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Other Nationality Document</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">Any other nationality-related document (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default NationalityStep;
