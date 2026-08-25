'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { Controller, useWatch } from 'react-hook-form';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import TextFormInput from '@/components/form/TextFormInput';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const PersonalInfoStep = ({
  control,
  errors,
  isActive = false,
  uiPermissions = {}
}) => {
  const maritalStatus = useWatch({
    control,
    name: 'employee_marital_status',
    defaultValue: 'Single'
  });
  const isMarried = maritalStatus && typeof maritalStatus === 'string' && maritalStatus.toLowerCase() === 'married';

  const [personalUtils, setPersonalUtils] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isActive && !personalUtils && !loading) {
      (async () => {
        setLoading(true);
        try {
          const token = secureTokenManager.getToken('access_token');
          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          };
          const res = await fetch(`${BaseURL}/api/employee/employee/personal-information/utils/?static=true`, { headers });
          if (res.ok) {
            const data = await res.json();
            setPersonalUtils(data || {});
          }
        } catch (err) {
          console.error('[PersonalInfoStep] Failed to fetch utils:', err);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isActive, personalUtils, loading]);

  const {
    gender_choice_list = {},
    marital_choice = {},
    religion_choice = {},
    blood_group_choice = {}
  } = personalUtils || {};

  const getOptions = (choices) => {
    return Object.entries(choices || {}).map(([key, val]) => ({
      value: key,
      label: val
    }));
  };

  const genderOptions = getOptions(gender_choice_list);
  const maritalOptions = getOptions(marital_choice);
  const religionOptions = getOptions(religion_choice);
  const bloodGroupOptions = getOptions(blood_group_choice);

  if (isActive && loading && !personalUtils) {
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
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Personal Information</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_gender" className="form-label fw-semibold text-dark fs-13">Gender *</label>
          <Controller
            name="employee_gender"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={genderOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Gender"
                name="employee_gender"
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
            name="employee_date_of_birth"
            type="date"
            label="Date of Birth *"
            max={new Date(new Date().getFullYear() - 18, new Date().getMonth(), new Date().getDate()).toISOString().split('T')[0]}
            error={errors.employee_date_of_birth?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_fathers_name"
            placeholder="Enter Father's Name"
            label="Father's Name *"
            error={errors.employee_fathers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_mothers_name"
            placeholder="Enter Mother's Name"
            label="Mother's Name *"
            error={errors.employee_mothers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_religion" className="form-label fw-semibold text-dark fs-13">Religion *</label>
          <Controller
            name="employee_religion"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={religionOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Religion"
                name="employee_religion"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_marital_status" className="form-label fw-semibold text-dark fs-13">Marital Status *</label>
          <Controller
            name="employee_marital_status"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={maritalOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Marital Status"
                name="employee_marital_status"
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
            name="employee_spouse_name"
            placeholder="Enter Spouse Name"
            label={isMarried ? "Spouse Name *" : "Spouse Name (if married)"}
            error={errors.employee_spouse_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-2">
          <label htmlFor="employee_blood_group" className="form-label fw-semibold text-dark fs-13">Blood Group *</label>
          <Controller
            name="employee_blood_group"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={bloodGroupOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Blood Group"
                name="employee_blood_group"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
    </Row>
  );
};

export default PersonalInfoStep;
