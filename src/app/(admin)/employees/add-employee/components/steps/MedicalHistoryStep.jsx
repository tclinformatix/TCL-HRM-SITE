'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MedicalHistoryStep = ({
  control,
  uiPermissions = {}
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Medical Records (Optional)</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      {/* Styled Guidelines Banner */}
      <Col lg={12}>
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(96, 74, 227, 0.01)', 
            borderColor: 'rgba(96, 74, 227, 0.08)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '32px', 
              height: '32px', 
              backgroundColor: 'rgba(96, 74, 227, 0.06)', 
              color: 'var(--bs-primary, #604ae3)' 
            }}
          >
            <IconifyIcon icon="solar:health-broken" className="fs-16" />
          </div>
          <div>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>Medical history information is kept strictly confidential and helps in emergency support situations.</p>
          </div>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="asthma_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="asthma_history"
                label="Asthma History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="diabetes_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="diabetes_history"
                label="Diabetes History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="heart_disease_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="heart_disease_history"
                label="Heart Disease History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="epilepsy_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="epilepsy_history"
                label="Epilepsy History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="kidney_disease_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="kidney_disease_history"
                label="Kidney Disease History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <Controller
            name="blood_pressure_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="blood_pressure_history"
                label="Blood Pressure History"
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
            name="allergy_history"
            label="Allergy History"
            rows={3}
            placeholder="Describe any known allergies or leave blank if none"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );
};

export default MedicalHistoryStep;
