'use client';

import React from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import TextFormInput from '@/components/form/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ExperienceStep = ({
  control,
  uiPermissions = {},
  handleFileChange
}) => {
  return (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
            Work experience information is optional. Fill only if the employee has previous work experience.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_name"
            placeholder="Previous Organization Name"
            label="Previous Organization Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_designation"
            placeholder="Previous Designation"
            label="Previous Designation"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_joining_date"
            type="date"
            label="Previous Job Joining Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_leaving_date"
            type="date"
            label="Previous Job Leaving Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <label className="form-label">Experience Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_previous_organization_experience_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            PDF, DOC, or Image files (Max 10MB)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Disabled in read-only mode</span>}
          </Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default ExperienceStep;
