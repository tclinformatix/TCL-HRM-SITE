'use client';

import React, { useEffect, useState } from 'react';
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  UniversalSearchableDropdown,
  getDropdownConfig,
  parseDropdownOptions,
  subAnchor,
  useDropdownSource,
  zodResolver,
} from '@/core';

import { hierarchyApi } from '../utils/hierarchyApi';
import { buildBulkAssignPayload, bulkAssignSchema } from '../schemas/hierarchySchema';

/**
 * Bulk assign one manager to multiple employees at a given hierarchy level.
 * Uses `@/core` CrudModal + RHF + Zod validation; all rows succeed or none do.
 */
export default function BulkAssignManagerModal({
  show,
  onHide,
  onSubmit,
  company,
  submitting = false,
  error = null,
}) {
  const guideId = 'employee-hierarchy.bulk-assign';
  const [pickerValue, setPickerValue] = useState('');

  const form = useForm({
    resolver: zodResolver(bulkAssignSchema),
    defaultValues: {
      manager: '',
      hierarchy_level: 1,
      is_primary: true,
      employees: [],
    },
  });

  const { reset, watch, setValue, formState, clearErrors } = form;
  const selectedEmployees = watch('employees') || [];

  const employeeDropdownCfg = getDropdownConfig('employee');
  const employeeSource = useDropdownSource('employee', {
    utilsApi: hierarchyApi.getUtils,
    companyId: company,
    enabled: Boolean(show && company),
  });

  const mappedPickerOptions = parseDropdownOptions(
    employeeSource.options,
    employeeDropdownCfg.valueKey,
    employeeDropdownCfg.labelKey
  );

  useEffect(() => {
    if (!show) return;
    reset({
      manager: '',
      hierarchy_level: 1,
      is_primary: true,
      employees: [],
    });
    setPickerValue('');
  }, [show, reset]);

  const handleAddEmployee = () => {
    if (!pickerValue) return;
    const valStr = String(pickerValue);
    if (selectedEmployees.some((item) => String(item.value) === valStr)) {
      setPickerValue('');
      return;
    }
    const found = mappedPickerOptions.find((opt) => String(opt.value) === valStr);
    const nextList = [
      ...selectedEmployees,
      { value: valStr, label: found?.label || valStr },
    ];
    setValue('employees', nextList, { shouldValidate: true });
    clearErrors('employees');
    setPickerValue('');
  };

  const handleRemoveEmployee = (val) => {
    const nextList = selectedEmployees.filter((item) => String(item.value) !== String(val));
    setValue('employees', nextList, { shouldValidate: true });
  };

  const serverError =
    error ||
    formState.errors?.root?.serverError?.message ||
    formState.errors?.non_field_errors?.message ||
    null;

  const employeesError = formState.errors?.employees?.message;

  const handleValidSubmit = (values) => {
    const assignments = buildBulkAssignPayload(values);
    onSubmit(assignments, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Bulk Assign Manager"
      titleIcon="solar:users-group-two-rounded-broken"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Assign"
      guideId={guideId}
    >
      {serverError && (
        <Alert variant="danger" className="mb-3">
          {serverError}
        </Alert>
      )}

      <p className="text-muted fs-13 mb-3">
        Assign one manager to several employees at once. The new assignment replaces any
        existing active line at the chosen level for each selected employee. If any employee
        fails validation (for instance a circular chain), none of the rows are saved.
      </p>

      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.manager')}>
          <RHFDropdown
            name="manager"
            type="employee"
            label="Manager"
            utilsApi={hierarchyApi.getUtils}
            companyId={company}
            placeholder="Select manager (leave empty for none)"
            isClearable
          />
        </Col>

        <Col md={3} {...subAnchor(guideId, 'field.level')}>
          <RHFNumberInput
            name="hierarchy_level"
            label="Level"
            min={1}
            step={1}
            required
          />
        </Col>

        <Col
          md={3}
          className="d-flex align-items-center pt-3"
          {...subAnchor(guideId, 'field.primary_line')}
        >
          <RHFSwitch name="is_primary" label="Primary line" />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.employees')}>
          <Form.Label className="fs-13 fw-semibold">
            Employees <span className="text-danger">*</span>
          </Form.Label>
          <div className="d-flex gap-2">
            <div className="flex-grow-1">
              <UniversalSearchableDropdown
                name="bulk_employees"
                options={employeeSource.options}
                value={pickerValue}
                onChange={(e) => setPickerValue(e.target?.value || '')}
                valueKey={employeeDropdownCfg.valueKey}
                labelKey={employeeDropdownCfg.labelKey}
                fetchOptions={employeeSource.fetchOptions}
                hasMore={employeeSource.hasMore}
                nextUrl={employeeSource.nextUrl}
                placeholder="Search an employee to add..."
                loading={employeeSource.loading}
                disabled={!company}
              />
            </div>
            <AppButton
              variant="outline-primary"
              icon="solar:add-circle-broken"
              onClick={handleAddEmployee}
              disabled={!pickerValue}
            >
              Add
            </AppButton>
          </div>
          {employeesError && (
            <div className="text-danger mt-1 small fw-semibold">{employeesError}</div>
          )}
        </Col>

        {selectedEmployees.length > 0 && (
          <Col xs={12}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="fw-semibold fs-13">
                Selected <Badge bg="primary">{selectedEmployees.length}</Badge>
              </span>
              <AppButton
                variant="outline-secondary"
                onClick={() => setValue('employees', [], { shouldValidate: true })}
              >
                Clear all
              </AppButton>
            </div>

            <div style={{ maxHeight: 240, overflowY: 'auto' }} className="border rounded">
              <Table size="sm" hover className="mb-0 align-middle">
                <tbody>
                  {selectedEmployees.map((row) => (
                    <tr key={row.value}>
                      <td className="fs-13">{row.label}</td>
                      <td className="text-end" style={{ width: 60 }}>
                        <AppButton
                          variant="outline-danger"
                          onClick={() => handleRemoveEmployee(row.value)}
                          aria-label={`Remove ${row.label}`}
                        >
                          <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </AppButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
