'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSwitch,
  zodResolver,
  StatusBadge,
  IconifyIcon,
  formatCurrency,
  showToast,
} from '@/core';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import { editSalaryAppraisalSchema } from '../config/form.config';
import {
  DEFAULT_ACTION_TYPE,
  ACTION_TYPE_OPTIONS,
  isDesignationAction,
  toActionTypeOptions,
} from '../utils/actionTypes';
import DocumentField from '@/components/salary-appraisal/DocumentField';
import { withDocument } from '@/components/salary-appraisal/supportingDocument';

export default function EditSalaryAppraisalModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  actionTypeOptions: propActionTypeOptions,
  submitting = false,
  guideId,
}) {
  const effectiveCompanyId = companyId || record?.company_id || record?.company_details?.id;
  const [actionTypeOptions, setActionTypeOptions] = useState(
    propActionTypeOptions || ACTION_TYPE_OPTIONS
  );

  const form = useForm({
    resolver: zodResolver(editSalaryAppraisalSchema),
    defaultValues: {
      action_type: DEFAULT_ACTION_TYPE,
      final_salary: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      effective_to: '',
      exclude: false,
      document: null,
    },
  });

  const { reset, watch } = form;
  const watchedActionType = watch('action_type') || DEFAULT_ACTION_TYPE;
  const watchedFinalSalary = watch('final_salary');
  const watchedFinalDesignation = watch('final_designation');
  const selectedLocation = watch('final_working_location');
  const watchedEffectiveFrom = watch('effective_from');

  // Load action_types from static utils if not provided via props
  useEffect(() => {
    if (propActionTypeOptions?.length) {
      setActionTypeOptions(propActionTypeOptions);
      return;
    }
    if (!show) return;
    let active = true;
    hrSalaryAppraisalApi
      .getUtils({ static: 'true' })
      .then((res) => {
        if (active) setActionTypeOptions(toActionTypeOptions(res?.action_types));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [show, propActionTypeOptions]);

  // Synchronize form values when modal opens or record changes
  useEffect(() => {
    if (show && record) {
      const initialFinal =
        record.final_salary !== undefined && record.final_salary !== null
          ? Number(record.final_salary).toFixed(2)
          : record.projected_salary !== undefined && record.projected_salary !== null
            ? Number(record.projected_salary).toFixed(2)
            : '';

      reset({
        action_type: record.action_type || DEFAULT_ACTION_TYPE,
        final_salary: initialFinal,
        final_designation:
          record.final_designation != null
            ? Number(record.final_designation)
            : record.final_designation_details?.id != null
              ? Number(record.final_designation_details.id)
              : '',
        final_salary_structure:
          record.final_salary_structure != null
            ? Number(record.final_salary_structure)
            : record.final_salary_structure_details?.id != null
              ? Number(record.final_salary_structure_details.id)
              : '',
        final_working_location:
          record.final_working_location != null
            ? Number(record.final_working_location)
            : record.final_working_location_details?.id != null
              ? Number(record.final_working_location_details.id)
              : '',
        final_department:
          record.final_department != null
            ? Number(record.final_department)
            : record.final_department_details?.id != null
              ? Number(record.final_department_details.id)
              : '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        exclude: Boolean(record.is_skipped_from_policy ?? record.exclude),
        document: null,
      });
    }
  }, [show, record, reset]);

  // Derive change percentage & direction from final salary against current salary
  const calculation = useMemo(() => {
    const currentSalary = Number(record?.current_salary || 0);
    const finalSalary = parseFloat(watchedFinalSalary);

    if (Number.isNaN(finalSalary) || finalSalary < 0) {
      return { currentSalary, finalSalary, deltaAmount: 0, direction: null, percent: 0 };
    }
    if (finalSalary === currentSalary) {
      return { currentSalary, finalSalary, deltaAmount: 0, direction: 'no_change', percent: 0 };
    }
    if (!currentSalary) {
      return { currentSalary, finalSalary, deltaAmount: 0, direction: null, percent: 0 };
    }

    const direction = finalSalary > currentSalary ? 'increment' : 'decrement';
    const deltaAmount = Math.abs(finalSalary - currentSalary);
    const percent = Number(((deltaAmount / currentSalary) * 100).toFixed(2));

    return { currentSalary, finalSalary, deltaAmount, direction, percent };
  }, [record?.current_salary, watchedFinalSalary]);

  // Promotion / demotion must move the designation; a salary change must move the salary
  const currentDesignationId = record?.current_designation_details?.id
    ? String(record.current_designation_details.id)
    : '';
  const designationAction = isDesignationAction(watchedActionType);
  const actionLabel = (
    actionTypeOptions.find((o) => o.value === watchedActionType)?.label || 'Action'
  ).toLowerCase();
  const designationError =
    designationAction &&
    Boolean(currentDesignationId) &&
    String(watchedFinalDesignation || '') === currentDesignationId
      ? `Select a new designation for this ${actionLabel}.`
      : '';

  const salaryError = (() => {
    if (watchedFinalSalary === '' || watchedFinalSalary === undefined) return '';
    if (calculation.direction === null) return 'Enter a valid final salary.';
    if (!designationAction && calculation.direction === 'no_change') {
      return 'Final salary must differ from the current salary for a salary change.';
    }
    return '';
  })();

  const handleFormSubmit = (data) => {
    if (salaryError) {
      showToast(salaryError, 'warning');
      return;
    }
    if (designationError) {
      showToast(designationError, 'warning');
      return;
    }
    if (calculation.direction === null) {
      showToast('Enter a valid final salary.', 'warning');
      return;
    }

    const payload = {
      action_type: data.action_type || DEFAULT_ACTION_TYPE,
      final_salary: calculation.finalSalary.toFixed(2),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
      effective_to: data.effective_to || null,
      exclude: Boolean(data.exclude),
    };
    onSubmit?.(withDocument(payload, data.document), form);
  };

  const emp = record?.employee_details || {};

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Promotion / Appraisal${emp.employee_full_name ? `: ${emp.employee_full_name}` : ''}`}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitDisabled={Boolean(salaryError || designationError) || calculation.direction === null}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Employee Profile Header */}
        <Col md={12}>
          <div className="p-3 border rounded-2 bg-body-tertiary">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-22" />
                <div>
                  <span className="fw-semibold text-body-emphasis fs-14 d-block">
                    {emp.employee_full_name || 'Employee'}
                  </span>
                  {emp.employee_id && (
                    <span className="text-muted fs-11 font-monospace">
                      ID: {emp.employee_id}
                    </span>
                  )}
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <StatusBadge value={emp.employee_status || 'Active'} />
                <StatusBadge
                  value={
                    record?.approval_status ||
                    record?.workflow_status ||
                    (record?.is_applied !== undefined
                      ? record.is_applied
                        ? 'applied'
                        : 'scheduled'
                      : record?.auto_created_approval_status || 'Pending')
                  }
                  status_display={
                    record?.approval_status ? record?.approval_status_display : undefined
                  }
                />
              </div>
            </div>
          </div>
        </Col>

        {/* 2. Action Type & Final Salary */}
        <Col md={6}>
          <RHFDropdown
            name="action_type"
            label="Action Type"
            placeholder="Select Action..."
            options={actionTypeOptions}
            isClearable={false}
            required
          />
          <Form.Text className="text-muted fs-12">
            {designationAction
              ? 'Choose the new designation below. Keep the final salary equal to the current salary to leave it unchanged.'
              : 'Only the salary changes. Placement fields stay as they are unless you change them.'}
          </Form.Text>
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="final_salary"
            label="Final Salary (৳)"
            placeholder={
              calculation.currentSalary > 0
                ? `Current: ${calculation.currentSalary.toFixed(2)}`
                : 'e.g. 55000.00'
            }
            required
          />
          {salaryError && <div className="text-danger fs-12 mt-1">{salaryError}</div>}
        </Col>

        {/* 3. Live Salary Projection Box */}
        {calculation.direction && (
          <Col md={12}>
            <div className="p-3 bg-body-tertiary rounded border d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <span className="text-muted fs-12 d-block">Current Salary</span>
                <span className="fs-14 fw-medium text-body-emphasis font-monospace">
                  {formatCurrency(calculation.currentSalary)}
                </span>
              </div>
              <div className="text-center">
                <span className="text-muted fs-12 d-block">Adjustment</span>
                {calculation.direction === 'no_change' ? (
                  <span className="badge bg-secondary-subtle text-secondary fs-12">
                    No salary change
                  </span>
                ) : (
                  <span
                    className={`badge ${
                      calculation.direction === 'increment'
                        ? 'bg-success-subtle text-success'
                        : 'bg-danger-subtle text-danger'
                    } fs-12 font-monospace`}
                  >
                    {calculation.direction === 'increment' ? '+' : '-'}
                    {formatCurrency(calculation.deltaAmount)} ({calculation.percent.toFixed(2)}%)
                  </span>
                )}
              </div>
              <div className="text-end">
                <span className="text-muted fs-12 d-block">Final Salary</span>
                <span className="fs-15 fw-bold text-primary font-monospace">
                  {formatCurrency(calculation.finalSalary)}
                </span>
              </div>
            </div>
          </Col>
        )}

        {/* 4. Placement Dropdowns */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_designation_details
                ? {
                    value: String(record.final_designation_details.id),
                    label: record.final_designation_details.title,
                  }
                : record?.current_designation_details
                  ? {
                      value: String(record.current_designation_details.id),
                      label: record.current_designation_details.title,
                    }
                  : undefined
            }
            label="Final Designation"
            placeholder="Select Designation..."
            required
          />
          {designationError && <div className="text-danger fs-12 mt-1">{designationError}</div>}
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_salary_structure_details
                ? {
                    value: String(record.final_salary_structure_details.id),
                    label: record.final_salary_structure_details.structure_name,
                  }
                : record?.current_salary_structure_details
                  ? {
                      value: String(record.current_salary_structure_details.id),
                      label: record.current_salary_structure_details.structure_name,
                    }
                  : undefined
            }
            label="Final Salary Structure"
            placeholder="Select Salary Structure..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            resetFieldsOnChange={['final_department']}
            initialOption={
              record?.final_working_location_details
                ? {
                    value: String(record.final_working_location_details.id),
                    label: record.final_working_location_details.name,
                  }
                : record?.current_working_location_details
                  ? {
                      value: String(record.current_working_location_details.id),
                      label: record.current_working_location_details.name,
                    }
                  : undefined
            }
            label="Final Working Location"
            placeholder="Select Location..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            dependencies={{ locationId: selectedLocation }}
            disabled={!selectedLocation}
            disabledPlaceholder="Select Location first..."
            initialOption={
              String(selectedLocation) !==
              String(
                record?.final_working_location_details?.id ??
                  record?.final_working_location ??
                  record?.current_working_location_details?.id ??
                  ''
              )
                ? undefined
                : record?.final_department_details
                  ? {
                      value: String(record.final_department_details.id),
                      label: record.final_department_details.name,
                    }
                  : record?.current_department_details
                    ? {
                        value: String(record.current_department_details.id),
                        label: record.current_department_details.name,
                      }
                    : undefined
            }
            label="Final Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 5. Effective Date & Policy Exclusion */}
        <Col md={6}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From Date"
            placeholder="Select effective start date..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="effective_to"
            label="Effective To Date"
            placeholder="Select effective end date (Optional)..."
            min={watchedEffectiveFrom}
          />
        </Col>

        <DocumentField currentUrl={record?.document} />

        <Col md={12} className="d-flex align-items-center pt-2">
          <RHFSwitch
            name="exclude"
            label="Exclude from Appraisal Policy Rules"
            description="Skip this record from standard automated policy evaluation."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
