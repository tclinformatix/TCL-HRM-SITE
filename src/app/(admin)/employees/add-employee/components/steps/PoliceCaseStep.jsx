'use client';

import React from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PoliceCaseStep = ({
  control,
  uiPermissions = {}
}) => {
  return (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="warning">
            <IconifyIcon icon="solar:shield-broken" className="me-2" />
            Police case information is confidential and optional. This information is required for security clearance purposes.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <h5 className="mb-3">Police Case Information</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="police_case_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="police_case_history"
                label="Any Police Case History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="police_case_description"
            label="Police Case Description (if any)"
            rows={4}
            placeholder="Describe any police case history or leave blank if none"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );
};

export default PoliceCaseStep;
