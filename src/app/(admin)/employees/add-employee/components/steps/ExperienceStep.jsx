'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form } from 'react-bootstrap';
import TextFormInput from '@/components/form/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ExperienceStep = ({
  control,
  errors = {},
  uiPermissions = {},
  handleFileChange
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Work History (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>


      <Col lg={12} {...guideAnchor('add-employee.field.employee_previous_organization_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_name"
            placeholder="Enter Previous Organization Name"
            label="Previous Organization Name"
            error={errors.employee_previous_organization_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12} {...guideAnchor('add-employee.field.employee_previous_organization_designation')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_designation"
            placeholder="Enter Previous Designation"
            label="Previous Designation"
            error={errors.employee_previous_organization_designation?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_previous_organization_joining_date')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_joining_date"
            type="date"
            label="Previous Job Joining Date"
            error={errors.employee_previous_organization_joining_date?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_previous_organization_leaving_date')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_leaving_date"
            type="date"
            label="Previous Job Leaving Date"
            error={errors.employee_previous_organization_leaving_date?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <label className="form-label fw-semibold text-dark fs-13">Experience Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_previous_organization_experience_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">
            PDF, DOC, or Image files (Max 10MB)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Disabled in read-only mode</span>}
          </Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default ExperienceStep;
