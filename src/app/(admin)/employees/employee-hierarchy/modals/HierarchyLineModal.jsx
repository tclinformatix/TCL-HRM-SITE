'use client';

import React, { useEffect, useMemo } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  zodResolver,
  subAnchor,
} from '@/core';

import { hierarchyApi } from '../utils/hierarchyApi';
import { buildHierarchyLinePayload, hierarchyLineSchema } from '../schemas/hierarchySchema';

const formatEmployeeOption = (id, name, designation) => {
  if (!id) return null;
  const label = name
    ? `${name} (${id})${designation ? ` - ${designation}` : ''}`
    : String(id);
  return { value: String(id), label };
};

/**
 * Create / edit reporting line modal backed by React Hook Form + Zod.
 */
export default function HierarchyLineModal({
  show,
  onHide,
  onSubmit,
  company,
  record = null,
  selectedRecord = null,
  submitting = false,
  error = null,
}) {
  const guideId = 'employee-hierarchy.line';
  const activeRecord = record || selectedRecord;
  const isEdit = Boolean(activeRecord);

  const form = useForm({
    resolver: zodResolver(hierarchyLineSchema),
    defaultValues: {
      employee: '',
      manager: '',
      hierarchy_level: 1,
      effective_from: '',
      is_primary: false,
      is_active: true,
    },
  });

  const { reset, formState } = form;

  useEffect(() => {
    if (!show) return;
    if (isEdit && activeRecord) {
      reset({
        employee: activeRecord.employee ? String(activeRecord.employee) : '',
        manager: activeRecord.manager ? String(activeRecord.manager) : '',
        hierarchy_level: activeRecord.hierarchy_level ?? 1,
        effective_from: activeRecord.effective_from || '',
        is_primary: Boolean(activeRecord.is_primary),
        is_active: activeRecord.is_active !== false,
      });
    } else {
      reset({
        employee: '',
        manager: '',
        hierarchy_level: 1,
        effective_from: '',
        is_primary: false,
        is_active: true,
      });
    }
  }, [show, isEdit, activeRecord, reset]);

  const initialEmployeeOption = useMemo(() => {
    if (!isEdit || !activeRecord) return null;
    return formatEmployeeOption(
      activeRecord.employee,
      activeRecord.employee_full_name,
      activeRecord.employee_designation
    );
  }, [isEdit, activeRecord]);

  const initialManagerOption = useMemo(() => {
    if (!isEdit || !activeRecord?.manager) return null;
    return formatEmployeeOption(
      activeRecord.manager,
      activeRecord.manager_full_name,
      activeRecord.manager_designation
    );
  }, [isEdit, activeRecord]);

  const serverError =
    error ||
    formState.errors?.root?.serverError?.message ||
    formState.errors?.non_field_errors?.message ||
    null;

  const handleValidSubmit = (values) => {
    const payload = buildHierarchyLinePayload(values);
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Reporting Line' : 'Add Reporting Line'}
      titleIcon={isEdit ? 'solar:pen-2-broken' : 'solar:users-group-rounded-broken'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      guideId={guideId}
    >
      {serverError && (
        <Alert variant="danger" className="mb-3">
          {serverError}
        </Alert>
      )}

      <p className="text-muted fs-13 mb-3">
        Each line connects an employee to one manager. If an employee has multiple managers
        (for example, a direct lead and a department head), add one line per manager in
        level order. Mark the line of record as <strong>primary</strong>.
      </p>

      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            utilsApi={hierarchyApi.getUtils}
            companyId={company}
            initialOption={initialEmployeeOption}
            placeholder={company ? 'Select employee...' : 'Select a company first...'}
            disabled={isEdit || !company}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.reports_to')}>
          <RHFDropdown
            name="manager"
            type="employee"
            label="Reports To"
            utilsApi={hierarchyApi.getUtils}
            companyId={company}
            initialOption={initialManagerOption}
            placeholder={company ? 'Select manager (leave empty for none)' : 'Select a company first...'}
            helperText="Leave empty for a top-level employee who reports to no one."
            disabled={!company}
            isClearable
          />
        </Col>

        <Col md={4} {...subAnchor(guideId, 'field.hierarchy_level')}>
          <RHFNumberInput
            name="hierarchy_level"
            label="Hierarchy Level"
            min={1}
            step={1}
            required
            helperText="1 = line manager, 2 = next level up"
          />
        </Col>

        <Col md={4} {...subAnchor(guideId, 'field.effective_from')}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From"
            helperText="Optional"
          />
        </Col>

        <Col
          md={4}
          className="d-flex flex-column justify-content-center gap-2 pt-2"
          {...subAnchor(guideId, 'field.primary_line_manager')}
        >
          <RHFSwitch name="is_primary" label="Primary line manager" />
          <RHFSwitch name="is_active" label="Active" />
        </Col>
      </Row>
    </CrudModal>
  );
}
