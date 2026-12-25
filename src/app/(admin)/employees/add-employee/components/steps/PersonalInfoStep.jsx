'use client';

import React, { useMemo } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  RHFDatePicker,
  RHFTextInput,
  UniversalSearchableDropdown,
  guideAnchor,
  parseDropdownOptions,
  todayDhaka,
} from '@/core';
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi';

const getMaxBirthDate = () => {
  const [y, m, d] = todayDhaka().split('-').map(Number);
  const targetYear = y - 18;
  const maxDay = m === 2 && d === 29 ? 28 : d;
  return `${targetYear}-${String(m).padStart(2, '0')}-${String(maxDay).padStart(2, '0')}`;
};

const PersonalInfoStep = ({
  control,
  isActive = false,
  uiPermissions = {},
}) => {
  const { data: personalUtils, isLoading: dropdownLoading } = useQuery({
    queryKey: ['onboarding-personal-utils'],
    queryFn: () => employeeDetailAPI.getPersonalDetailsUtils({ static: 'true' }),
    staleTime: Infinity,
  });

  const genderOptions = useMemo(
    () => parseDropdownOptions(personalUtils, { responseKey: 'gender_choice_list' }),
    [personalUtils]
  );
  const maritalOptions = useMemo(
    () => parseDropdownOptions(personalUtils, { responseKey: 'marital_choice' }),
    [personalUtils]
  );
  const religionOptions = useMemo(
    () => parseDropdownOptions(personalUtils, { responseKey: 'religion_choice' }),
    [personalUtils]
  );
  const bloodGroupOptions = useMemo(
    () => parseDropdownOptions(personalUtils, { responseKey: 'blood_group_choice' }),
    [personalUtils]
  );
  const maxBirthDate = getMaxBirthDate();

  if (isActive && dropdownLoading && genderOptions.length === 0) {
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

      <Col lg={6} {...guideAnchor('add-employee.field.employee_gender')}>
        <div className="mb-2">
          <label id="employee_gender-label" htmlFor="employee_gender" className="form-label fw-semibold text-body fs-13">Gender *</label>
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
                aria-labelledby="employee_gender-label"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_date_of_birth')}>
        <div className="mb-2">
          <RHFDatePicker
            control={control}
            name="employee_date_of_birth"
            label="Date of Birth"
            required
            max={maxBirthDate}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_fathers_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="employee_fathers_name"
            placeholder="Enter Father's Name"
            label="Father's Name"
            required
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_mothers_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="employee_mothers_name"
            placeholder="Enter Mother's Name"
            label="Mother's Name"
            required
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_religion')}>
        <div className="mb-2">
          <label id="employee_religion-label" htmlFor="employee_religion" className="form-label fw-semibold text-body fs-13">Religion</label>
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
                aria-labelledby="employee_religion-label"
                disabled={uiPermissions.isReadOnly}
                isClearable={true}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_marital_status')}>
        <div className="mb-2">
          <label id="employee_marital_status-label" htmlFor="employee_marital_status" className="form-label fw-semibold text-body fs-13">Marital Status *</label>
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
                aria-labelledby="employee_marital_status-label"
                disabled={uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_spouse_name')}>
        <div className="mb-2">
          <RHFTextInput
            control={control}
            name="employee_spouse_name"
            placeholder="Enter Spouse Name"
            label="Spouse Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_blood_group')}>
        <div className="mb-2">
          <label id="employee_blood_group-label" htmlFor="employee_blood_group" className="form-label fw-semibold text-body fs-13">Blood Group</label>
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
                aria-labelledby="employee_blood_group-label"
                disabled={uiPermissions.isReadOnly}
                isClearable={true}
              />
            )}
          />
        </div>
      </Col>
    </Row>
  );
};

export default PersonalInfoStep;
