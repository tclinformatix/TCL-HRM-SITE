'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeDetailAPI } from '@/app/(admin)/employees/[employeeId]/utils/employeeDetailApi';

const SalaryStructureStep = ({
  control,
  errors,
  isActive = false,
  selectedCompany,
  uiPermissions = {}
}) => {
  const {
    options: dropdownOptions,
    fetchers: dropdownFetchers,
    hasMoreMap,
    loadingMoreMap,
    handleLoadMore,
    nextUrlMap,
    loading: loadingStructures,
  } = useDependencyDropdowns(
    employeeDetailAPI.getSalaryStructureUtils,
    {
      company: {
        value: selectedCompany,
        queryParamKey: 'company_id',
      },
      salary_structure: {
        value: selectedCompany ? 'true' : '',
        dependsOn: 'company',
        apiKey: 'salary_structure',
        responseKey: 'salary_structure',
        searchParam: 'salary_structure_search',
        pageParam: 'salary_structure_page',
        valueKey: 'id',
        labelKey: (str) => `${str.structure_name || str.name || 'Structure'}${str.base_salary ? ` (Base: ${str.base_salary})` : ''}${str.hourly_rate ? ` (Hourly: ${str.hourly_rate})` : ''}`,
      }
    },
    { syncUrl: false }
  );

  const structureOptions = dropdownOptions.salary_structure || [];

  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Salary & Pay Structure</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={12} {...guideAnchor('add-employee.field.salary_structure')}>
        <div className="mb-2">
          <label htmlFor="salary_structure" className="form-label fw-semibold text-body fs-13">Salary Structure *</label>
          <Controller
            name="salary_structure"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={structureOptions}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Salary Structure"
                name="salary_structure"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                isClearable={false}
                hasMore={hasMoreMap.salary_structure}
                nextUrl={nextUrlMap?.salary_structure}
                loadingMore={loadingMoreMap.salary_structure}
                fetchOptions={dropdownFetchers?.salary_structure}
                onLoadMore={() => handleLoadMore('salary_structure')}
                isInvalid={!!errors.salary_structure}
              />
            )}
          />
          {errors.salary_structure && (
            <div className="invalid-feedback d-block">{errors.salary_structure.message}</div>
          )}
          {selectedCompany && !loadingStructures && structureOptions.length === 0 && !hasMoreMap?.salary_structure && (
            <Form.Text className="text-warning fs-11 mt-1 d-block">No salary structures available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.salary_effective_from')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="salary_effective_from"
            type="date"
            label="Effective From *"
            error={errors.salary_effective_from?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.salary_effective_to')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="salary_effective_to"
            type="date"
            label="Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">Leave blank if currently active</Form.Text>
        </div>
      </Col>

      {/* Styled Override Alert Banner */}
      <Col lg={12} className="mt-4 mb-2">
        <div 
          className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3 border" 
          style={{ 
            backgroundColor: 'rgba(245, 158, 11, 0.01)', 
            borderColor: 'rgba(245, 158, 11, 0.08)' 
          }}
        >
          <div 
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" 
            style={{ 
              width: '32px', 
              height: '32px', 
              backgroundColor: 'rgba(245, 158, 11, 0.06)', 
              color: '#d97706' 
            }}
          >
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
          </div>
          <div>
            <h6 className="mb-0 fs-12 fw-bold text-body">Custom Salary Override (Optional)</h6>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>You can override the salary structure&apos;s default amounts below. Only fill if different from structure defaults.</p>
          </div>
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.custom_base_salary')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="custom_base_salary"
            type="number"
            step="0.01"
            placeholder="0.00"
            label="Custom Base Salary (Optional)"
            error={errors.custom_base_salary?.message}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">Override base salary if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.custom_hourly_rate')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="custom_hourly_rate"
            type="number"
            step="0.01"
            placeholder="0.00"
            label="Custom Hourly Rate (Optional)"
            error={errors.custom_hourly_rate?.message}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">Override hourly rate if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={12} className="mt-3" {...guideAnchor('add-employee.field.salary_remarks')}>
        <div className="mb-2">
          <TextAreaFormInput
            control={control}
            name="salary_remarks"
            label="Salary Assignment Remarks"
            rows={3}
            placeholder="Any additional notes about this salary assignment"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );
};

export default SalaryStructureStep;
