'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryStructureStep = ({
  control,
  errors,
  isActive = false,
  selectedCompany,
  uiPermissions = {}
}) => {
  const [salaryUtils, setSalaryUtils] = useState(null);
  const [structures, setStructures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingStructures, setLoadingStructures] = useState(false);

  // Fetch static utils once active
  useEffect(() => {
    if (isActive && !salaryUtils && !loading) {
      (async () => {
        setLoading(true);
        try {
          const token = secureTokenManager.getToken('access_token');
          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          };
          const res = await fetch(`${BaseURL}/api/employee/employee/salary-structure/utils/?static=true`, { headers });
          if (res.ok) {
            const data = await res.json();
            setSalaryUtils(data || {});
          }
        } catch (err) {
          console.error('[SalaryStructureStep] Failed to fetch static utils:', err);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isActive, salaryUtils, loading]);

  // Fetch salary structures on selectedCompany change
  useEffect(() => {
    if (isActive && selectedCompany) {
      (async () => {
        setLoadingStructures(true);
        try {
          const token = secureTokenManager.getToken('access_token');
          const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          };
          const res = await fetch(`${BaseURL}/api/employee/employee/salary-structure/utils/?company_id=${selectedCompany}&salary_structure=true`, { headers });
          if (res.ok) {
            const data = await res.json();
            const results = data?.salary_structures?.results || [];
            setStructures(results);
          }
        } catch (err) {
          console.error('[SalaryStructureStep] Failed to fetch structures:', err);
        } finally {
          setLoadingStructures(false);
        }
      })();
    } else {
      setStructures([]);
    }
  }, [isActive, selectedCompany]);

  const structureOptions = structures.map(str => ({
    id: str.id,
    display: `${str.structure_name}${str.base_salary ? ` (Base: ${str.base_salary})` : ''}${str.hourly_rate ? ` (Hourly: ${str.hourly_rate})` : ''}`
  }));

  if (isActive && loading && !salaryUtils) {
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
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Salary & Pay Structure</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={12}>
        <div className="mb-2">
          <label htmlFor="salary_structure" className="form-label fw-semibold text-dark fs-13">Salary Structure *</label>
          <Controller
            name="salary_structure"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={structureOptions}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder={loadingStructures ? "Loading structures..." : "Select Salary Structure"}
                name="salary_structure"
                disabled={!selectedCompany || uiPermissions.isReadOnly || loadingStructures}
                isClearable={false}
              />
            )}
          />
          {errors.salary_structure && (
            <div className="invalid-feedback d-block">{errors.salary_structure.message}</div>
          )}
          {selectedCompany && !loadingStructures && structures.length === 0 && (
            <Form.Text className="text-warning fs-11 mt-1 d-block">No salary structures available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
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

      <Col lg={6}>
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
            <h6 className="mb-0 fs-12 fw-bold text-dark">Custom Salary Override (Optional)</h6>
            <p className="mb-0 text-muted fs-11" style={{ opacity: 0.85 }}>You can override the salary structure&apos;s default amounts below. Only fill if different from structure defaults.</p>
          </div>
        </div>
      </Col>

      <Col lg={6}>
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

      <Col lg={6}>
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

      <Col lg={12} className="mt-3">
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
