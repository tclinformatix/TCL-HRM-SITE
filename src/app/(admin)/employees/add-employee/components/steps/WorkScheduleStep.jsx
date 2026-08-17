'use client';

import React from 'react';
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
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_workshift" className="form-label">Work Shift *</label>
          <Controller
            name="employee_workshift"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredWorkShifts.map(shift => ({ id: shift.id, display: `${shift.name} (${shift.start_time} - ${shift.end_time})${shift.flexible_hours ? ' - Flexible Hours' : ''}${shift.is_night_shift ? ' - Night Shift' : ''}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Work Shift"
                name="employee_workshift"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {errors.employee_workshift && (
            <div className="invalid-feedback d-block">{errors.employee_workshift.message}</div>
          )}
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first to see available work shifts</Form.Text>
          )}
          {selectedCompany && filteredWorkShifts.length === 0 && (
            <Form.Text className="text-warning">No work shifts available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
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

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="schedule_effective_to"
            type="date"
            label="Schedule Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Leave blank if this is a permanent schedule</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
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
          <Form.Text className="text-muted">
            Check this if this should be the employee&apos;s current active schedule
          </Form.Text>
        </div>
      </Col>
    </Row>
  );
};

export default WorkScheduleStep;
