'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const NationalityStep = ({
  control,
  errors = {},
  isActive = false,
  uiPermissions = {},
  handleFileChange
}) => {
  const [nationalityUtils, setNationalityUtils] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isActive && !nationalityUtils && !loading) {
      (async () => {
        setLoading(true);
        try {
          const token = secureTokenManager.getToken('access_token');
          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          };
          const res = await fetch(`${BaseURL}/api/employee/employee/nationality-information/utils/?static=true`, { headers });
          if (res.ok) {
            const data = await res.json();
            setNationalityUtils(data || {});
          }
        } catch (err) {
          console.error('[NationalityStep] Failed to fetch utils:', err);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isActive, nationalityUtils, loading]);

  const { nationality_choice = {} } = nationalityUtils || {};

  const nationalityOptions = Object.entries(nationality_choice).map(([key, val]) => ({
    value: key,
    label: val
  }));

  if (isActive && loading && !nationalityUtils) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center py-5">
        <Spinner animation="border" variant="primary" className="mb-2" />
        <span className="text-muted fs-13">Loading options...</span>
      </div>
    );
  }

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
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
                options={nationalityOptions}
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
            error={errors.employee_national_id?.message}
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
            error={errors.employee_passport_number?.message}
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
            error={errors.employe_ssn?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Identity Documents Upload */}
      <Col lg={12} className="mt-4 mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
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
