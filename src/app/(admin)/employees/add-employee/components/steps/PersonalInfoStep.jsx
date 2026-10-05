'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Spinner } from 'react-bootstrap';
import { Controller, useWatch } from 'react-hook-form';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import TextFormInput from '@/components/form/TextFormInput';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi';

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

  const {
    options: dropdownOptions,
    fetchers: dropdownFetchers,
    hasMoreMap,
    loadingMoreMap,
    handleLoadMore,
    nextUrlMap,
    loading: dropdownLoading,
  } = useDependencyDropdowns(
    employeeDetailAPI.getPersonalDetailsUtils,
    {
      gender: {
        apiKey: 'static',
        responseKey: 'gender_choice_list',
        valueKey: 'id',
        labelKey: 'name',
      },
      marital_status: {
        apiKey: 'static',
        responseKey: 'marital_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
      religion: {
        apiKey: 'static',
        responseKey: 'religion_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
      blood_group: {
        apiKey: 'static',
        responseKey: 'blood_group_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const genderOptions = dropdownOptions.gender || [];
  const maritalOptions = dropdownOptions.marital_status || [];
  const religionOptions = dropdownOptions.religion || [];
  const bloodGroupOptions = dropdownOptions.blood_group || [];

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
                hasMore={hasMoreMap.gender}
                nextUrl={nextUrlMap?.gender}
                loadingMore={loadingMoreMap.gender}
                fetchOptions={dropdownFetchers?.gender}
                onLoadMore={() => handleLoadMore('gender')}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_date_of_birth')}>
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
      <Col lg={6} {...guideAnchor('add-employee.field.employee_fathers_name')}>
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
      <Col lg={6} {...guideAnchor('add-employee.field.employee_mothers_name')}>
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
      <Col lg={6} {...guideAnchor('add-employee.field.employee_religion')}>
        <div className="mb-2">
          <label htmlFor="employee_religion" className="form-label fw-semibold text-dark fs-13">Religion</label>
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
                isClearable={true}
                hasMore={hasMoreMap.religion}
                nextUrl={nextUrlMap?.religion}
                loadingMore={loadingMoreMap.religion}
                fetchOptions={dropdownFetchers?.religion}
                onLoadMore={() => handleLoadMore('religion')}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_marital_status')}>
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
                hasMore={hasMoreMap.marital_status}
                nextUrl={nextUrlMap?.marital_status}
                loadingMore={loadingMoreMap.marital_status}
                fetchOptions={dropdownFetchers?.marital_status}
                onLoadMore={() => handleLoadMore('marital_status')}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_spouse_name')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="employee_spouse_name"
            placeholder="Enter Spouse Name"
            label="Spouse Name"
            error={errors.employee_spouse_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6} {...guideAnchor('add-employee.field.employee_blood_group')}>
        <div className="mb-2">
          <label htmlFor="employee_blood_group" className="form-label fw-semibold text-dark fs-13">Blood Group</label>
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
                isClearable={true}
                hasMore={hasMoreMap.blood_group}
                nextUrl={nextUrlMap?.blood_group}
                loadingMore={loadingMoreMap.blood_group}
                fetchOptions={dropdownFetchers?.blood_group}
                onLoadMore={() => handleLoadMore('blood_group')}
              />
            )}
          />
        </div>
      </Col>
    </Row>
  );
};

export default PersonalInfoStep;
