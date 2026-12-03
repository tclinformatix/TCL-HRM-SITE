'use client';

import React from 'react';
import { guideAnchor } from '@/guidance/anchor';
import { Row, Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const WorkScheduleStep = ({
  control,
  errors,
  filteredWorkShifts = [],
  selectedCompany,
  uiPermissions = {}
}) => {
  return (
    <Row className="g-3">
      {/* Section Header */}
      <Col lg={12} className="mb-2">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="rounded-pill" style={{ width: '4px', height: '14px', backgroundColor: 'var(--bs-primary, #604ae3)' }}></span>
          <h6 className="m-0 fs-12 fw-bold text-uppercase tracking-wider text-muted" style={{ letterSpacing: '0.04em' }}>Work Schedule & Shifts</h6>
        </div>
        <hr className="my-1 text-muted" style={{ opacity: 0.15 }} />
      </Col>

      <Col lg={12} {...guideAnchor('add-employee.field.employee_workshift')}>
        <div className="mb-2">
          <label htmlFor="employee_workshift" className="form-label fw-semibold text-body fs-13">Work Shift *</label>
          <Controller
            name="employee_workshift"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredWorkShifts.map((shift) => {
                  const labelStr = `${shift.name || 'Shift'} (${shift.start_time || ''} - ${shift.end_time || ''})${shift.flexible_hours ? ' - Flexible Hours' : ''}${shift.is_night_shift ? ' - Night Shift' : ''}`;
                  return {
                    id: String(shift.id),
                    value: String(shift.id),
                    label: labelStr,
                    name: labelStr,
                    display: labelStr,
                  };
                })}
                valueKey="id"
                labelKey="label"
                value={field.value ? String(field.value) : ''}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Work Shift"
                name="employee_workshift"
                disabled={!selectedCompany || uiPermissions.isReadOnly}
                isClearable={false}
              />
            )}
          />
          {errors.employee_workshift && (
            <div className="invalid-feedback d-block">{errors.employee_workshift.message}</div>
          )}
          {selectedCompany && filteredWorkShifts.length === 0 && (
            <Form.Text className="text-warning fs-11 mt-1 d-block">No work shifts available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.schedule_effective_from')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="schedule_effective_from"
            type="date"
            label="Schedule Effective From *"
            error={errors.schedule_effective_from?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      <Col lg={6} {...guideAnchor('add-employee.field.schedule_effective_to')}>
        <div className="mb-2">
          <TextFormInput
            control={control}
            name="schedule_effective_to"
            type="date"
            label="Schedule Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">Leave blank if this is a permanent schedule</Form.Text>
        </div>
      </Col>

      <Col lg={12} className="mt-3" {...guideAnchor('add-employee.field.schedule_is_current')}>
        <div className="mb-2">
          <Controller
            name="schedule_is_current"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="schedule_is_current"
                label="Set as Current Active Schedule"
                checked={!!field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          <Form.Text className="text-muted fs-11 mt-1 d-block">
            Check this if this should be the employee&apos;s current active schedule
          </Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default WorkScheduleStep;
