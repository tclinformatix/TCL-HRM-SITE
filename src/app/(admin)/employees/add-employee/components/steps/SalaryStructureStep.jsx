'use client';

import React from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SalaryStructureStep = ({
  control,
  errors,
  filteredSalaryStructures = [],
  selectedCompany,
  uiPermissions = {}
}) => {
  return (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="salary_structure" className="form-label">Salary Structure *</label>
          <Controller
            name="salary_structure"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredSalaryStructures.map(str => ({ id: str.id, display: `${str.structure_name} - ${str.company_name}${str.base_salary ? ` (Base: ${str.base_salary})` : ''}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Salary Structure"
                name="salary_structure"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {errors.salary_structure && (
            <div className="invalid-feedback d-block">{errors.salary_structure.message}</div>
          )}
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredSalaryStructures.length === 0 && (
            <Form.Text className="text-warning">No salary structures available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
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

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="salary_effective_to"
            type="date"
            label="Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Leave blank if currently active</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="warning" className="py-2">
            <small>
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              <strong>Custom Salary Override:</strong> You can override the salary structure&apos;s default amounts below. Only fill if different from structure defaults.
            </small>
          </Alert>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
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
          <Form.Text className="text-muted">Override base salary if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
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
          <Form.Text className="text-muted">Override hourly rate if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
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
