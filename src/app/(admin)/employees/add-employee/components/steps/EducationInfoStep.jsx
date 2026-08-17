'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const EducationInfoStep = ({
  control,
  errors,
  uiPermissions = {},
  handleFileChange
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: '#9333ea' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Academic Credentials</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_highest_achieved_degree" className="form-label fw-semibold text-dark fs-13">Highest Degree *</label>
          <Controller
            name="employee_highest_achieved_degree"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['PSC', 'JSC', 'SSC', 'HSC', 'Diploma', 'Bachelor', 'Master', 'PhD'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Highest Degree"
                name="employee_highest_achieved_degree"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_highest_achieving_institution_name"
            placeholder="Enter University/Institution Name"
            label="Institution Name *"
            error={errors.employee_highest_achieving_institution_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Educational Certificates Upload */}
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: '#9333ea' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Educational Certificates</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">PSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_psc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">JSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_jsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">SSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_ssc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">HSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_hsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Diploma Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_diploma_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Bachelor Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_bachelor_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Master Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_master_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">PhD Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_phd_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default EducationInfoStep;
