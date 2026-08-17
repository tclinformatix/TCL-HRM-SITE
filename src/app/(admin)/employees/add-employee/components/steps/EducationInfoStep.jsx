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
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_highest_achieved_degree" className="form-label">Highest Degree *</label>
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
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_highest_achieving_institution_name"
            placeholder="University/Institution Name"
            label="Institution Name *"
            error={errors.employee_highest_achieving_institution_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Educational Certificates Upload */}
      <Col lg={12}>
        <h5 className="mb-3 mt-4">Educational Certificates</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">PSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_psc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">JSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_jsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">SSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_ssc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">HSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_hsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Diploma Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_diploma_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Bachelor Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_bachelor_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Master Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_master_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">PhD Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_phd_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default EducationInfoStep;
