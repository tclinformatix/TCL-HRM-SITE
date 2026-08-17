'use client';

import React from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MedicalHistoryStep = ({
  control,
  uiPermissions = {}
}) => {
  return (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:health-broken" className="me-2" />
            Medical history information is confidential and optional. This information helps in emergency situations.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <h5 className="mb-3">Medical History</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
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
        <div className="mb-3">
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
        <div className="mb-3">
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
        <div className="mb-3">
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
        <div className="mb-3">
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
        <div className="mb-3">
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
      <Col lg={12}>
        <div className="mb-3">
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
