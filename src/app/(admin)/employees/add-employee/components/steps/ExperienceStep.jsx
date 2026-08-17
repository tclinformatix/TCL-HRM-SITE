'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import TextFormInput from '@/components/form/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ExperienceStep = ({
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
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Work History (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      {/* Styled Guidelines banner */}
      <Col lg={12}>
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(147, 51, 234, 0.01)', 
            borderColor: 'rgba(147, 51, 234, 0.08)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '32px', 
              height: '32px', 
              backgroundColor: 'rgba(147, 51, 234, 0.06)', 
              color: '#9333ea' 
            }}
          >
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
          </div>
          <div>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>Work experience information is optional. Fill only if the employee has previous employment records.</p>
          </div>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_name"
            placeholder="Enter Previous Organization Name"
            label="Previous Organization Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_previous_organization_designation"
            placeholder="Enter Previous Designation"
            label="Previous Designation"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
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
        <div className="mb-2">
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
