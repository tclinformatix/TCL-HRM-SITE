'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import TextFormInput from '@/components/form/TextFormInput';

const PersonalInfoStep = ({
  control,
  errors,
  uiPermissions = {}
}) => {
  return (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_gender" className="form-label">Gender *</label>
          <Controller
            name="employee_gender"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={[
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                  { value: 'prefer_not_to_say', label: 'Prefer Not to Say' }
                ]}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Gender"
                name="employee_gender"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_date_of_birth"
            type="date"
            label="Date of Birth *"
            error={errors.employee_date_of_birth?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_fathers_name"
            placeholder="Father's Name"
            label="Father's Name *"
            error={errors.employee_fathers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_mothers_name"
            placeholder="Mother's Name"
            label="Mother's Name *"
            error={errors.employee_mothers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_religion" className="form-label">Religion *</label>
          <Controller
            name="employee_religion"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Islam', 'Hinduism', 'Christian', 'Buddhism'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Religion"
                name="employee_religion"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_marital_status" className="form-label">Marital Status *</label>
          <Controller
            name="employee_marital_status"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Single', 'Married', 'Divorced', 'Widowed', 'Widower'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Marital Status"
                name="employee_marital_status"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_spouse_name"
            placeholder="Spouse Name"
            label="Spouse Name (if married)"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_blood_group" className="form-label">Blood Group *</label>
          <Controller
            name="employee_blood_group"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Blood Group"
                name="employee_blood_group"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
    </Row>
  );
};

export default PersonalInfoStep;
