'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PoliceCaseStep = ({
  control,
  uiPermissions = {}
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Police Case Records (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      {/* Styled Guidelines Banner */}
      <Col lg={12}>
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(239, 68, 68, 0.01)', 
            borderColor: 'rgba(239, 68, 68, 0.08)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '32px', 
              height: '32px', 
              backgroundColor: 'rgba(239, 68, 68, 0.06)', 
              color: '#ef4444' 
            }}
          >
            <IconifyIcon icon="solar:shield-broken" className="fs-16" />
          </div>
          <div>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>Police case history records are confidential. They are only required for legal compliance and security screening.</p>
          </div>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-2">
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
      <Col lg={12} className="mt-3">
        <div className="mb-2">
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
