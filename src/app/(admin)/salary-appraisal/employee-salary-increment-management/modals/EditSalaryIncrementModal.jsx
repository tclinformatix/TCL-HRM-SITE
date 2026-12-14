'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  zodResolver,
  AppBadge,
  StatusBadge,
  IconifyIcon,
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
  formatCurrency,
} from '@/core';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { editSalaryIncrementSchema } from '../config/form.config';

export default function EditSalaryIncrementModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
  guideId,
}) {
  const effectiveCompanyId = companyId || record?.company_id || record?.company || undefined;
  const baseSalary = useMemo(() => {
    return parseFloat(record?.current_salary || 0);
  }, [record?.current_salary]);

  const form = useForm({
    resolver: zodResolver(editSalaryIncrementSchema),
    defaultValues: {
      increment_percentage: '',
      final_amount: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      effective_to: '',
      remarks: '',
    },
  });

  const { reset, setValue, watch } = form;
  const watchedFinalAmount = watch('final_amount');
  const watchedIncrementPct = watch('increment_percentage');
  const selectedLocation = watch('final_working_location');
  const watchedEffectiveFrom = watch('effective_from');

  // Synchronize form values when modal opens or record changes
  useEffect(() => {
    if (show && record) {
      const base = parseFloat(record?.current_salary || 0);
      const pct = record?.increment_percentage ? parseFloat(record.increment_percentage) : 0;
      const computedFinal =
        base > 0 && pct > 0
          ? (base * (1 + pct / 100)).toFixed(2)
          : record?.final_salary
          ? String(parseFloat(record.final_salary))
          : '';

      reset({
        increment_percentage: record?.increment_percentage ? String(record.increment_percentage) : '',
        final_amount: computedFinal,
        final_designation: record?.final_designation
          ? Number(record.final_designation)
          : record?.final_designation_details?.id
          ? Number(record.final_designation_details.id)
          : '',
        final_salary_structure: record?.final_salary_structure
          ? Number(record.final_salary_structure)
          : record?.final_salary_structure_details?.id
          ? Number(record.final_salary_structure_details.id)
          : '',
        final_working_location: record?.final_working_location
          ? Number(record.final_working_location)
          : record?.final_working_location_details?.id
          ? Number(record.final_working_location_details.id)
          : '',
        final_department: record?.final_department
          ? Number(record.final_department)
          : record?.final_department_details?.id
          ? Number(record.final_department_details.id)
          : '',
        effective_from: record?.effective_from || '',
        effective_to: record?.effective_to || '',
        remarks: record?.remarks || '',
      });
    }
  }, [show, record, reset]);

  // Bi-directional calculation: Final Amount change -> Percentage
  const handleFinalAmountChange = (val) => {
    setValue('final_amount', val, { shouldValidate: true });
    const parsed = parseFloat(val);
    if (baseSalary > 0 && !isNaN(parsed) && parsed > baseSalary) {
      const pct = (((parsed - baseSalary) / baseSalary) * 100).toFixed(2);
      setValue('increment_percentage', pct, { shouldValidate: true });
    } else if (isNaN(parsed) || parsed <= baseSalary) {
      setValue('increment_percentage', '', { shouldValidate: false });
    }
  };

  // Bi-directional calculation: Percentage change -> Final Amount
  const handlePercentageChange = (val) => {
    setValue('increment_percentage', val, { shouldValidate: true });
    const pct = parseFloat(val);
    if (baseSalary > 0 && !isNaN(pct) && pct > 0) {
      const finalAmt = (baseSalary * (1 + pct / 100)).toFixed(2);
      setValue('final_amount', finalAmt, { shouldValidate: true });
    } else if (isNaN(pct) || pct <= 0) {
      setValue('final_amount', '', { shouldValidate: false });
    }
  };

  // Live calculation breakdown
  const calculation = useMemo(() => {
    const parsedFinal = parseFloat(watchedFinalAmount);
    const pct = parseFloat(watchedIncrementPct);

    if (isNaN(parsedFinal) || parsedFinal <= baseSalary || isNaN(pct) || pct <= 0 || baseSalary <= 0) {
      return {
        baseSalary,
        incrementAmount: 0,
        finalSalary: baseSalary,
      };
    }

    return {
      baseSalary,
      incrementAmount: parsedFinal - baseSalary,
      finalSalary: parsedFinal,
    };
  }, [baseSalary, watchedFinalAmount, watchedIncrementPct]);

  const handleFormSubmit = (data) => {
    const payload = {
      increment_percentage: String(parseFloat(data.increment_percentage).toFixed(2)),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
      effective_to: data.effective_to ? data.effective_to : null,
      remarks: data.remarks || '',
    };
    onSubmit?.(payload, form);
  };

  const emp = record?.employee_details || {};

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Increment Request"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Employee Profile Header */}
        <Col md={12}>
          <div className="p-3 border rounded-2 bg-body-tertiary">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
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
                {emp.employee_status && <StatusBadge value={emp.employee_status} />}
                <StatusBadge value={record?.status_display || record?.status} />
              </div>
            </div>

            {/* Live Increment Metric Bar */}
            <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <span className="text-muted fs-11 d-block">Current Salary</span>
                <span className="fw-bold text-body-emphasis fs-13 font-monospace">
                  {formatCurrency(calculation.baseSalary)}
                </span>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Increment Percentage</span>
                <AppBadge variant="primary" size="sm" className="px-2">
                  {watchedIncrementPct ? `+${watchedIncrementPct}%` : '0.00%'}
                </AppBadge>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Increment Amount</span>
                <span className="fw-semibold text-primary fs-13 font-monospace">
                  +{formatCurrency(calculation.incrementAmount)}
                </span>
              </div>
              <div className="text-end">
                <span className="text-muted fs-11 d-block">Final Proposed Salary</span>
                <span className="fw-bold text-success fs-14 font-monospace">
                  {formatCurrency(calculation.finalSalary)}
                </span>
              </div>
            </div>
          </div>
        </Col>

        {/* 2. Increment Percentage & Final Amount */}
        <Col md={6}>
          <RHFPercentInput
            name="increment_percentage"
            label="Increment Percentage"
            placeholder="e.g. 10.00"
            max={500}
            onChangeCapture={(e) => handlePercentageChange(e.target.value)}
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
            placeholder={baseSalary > 0 ? `e.g. ${baseSalary + 5000}` : 'Enter final amount'}
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
          />
        </Col>

        {/* 3. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_designation_details
                ? {
                    value: String(record.final_designation_details.id),
                    label: record.final_designation_details.title,
                  }
                : undefined
            }
            label="Proposed Designation"
            placeholder="Select Designation..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_salary_structure_details
                ? {
                    value: String(record.final_salary_structure_details.id),
                    label: record.final_salary_structure_details.structure_name,
                  }
                : undefined
            }
            label="Proposed Salary Structure"
            placeholder="Select Salary Structure..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={effectiveCompanyId}
            resetFieldsOnChange={['final_department']}
            initialOption={
              record?.final_working_location_details
                ? {
                    value: String(record.final_working_location_details.id),
                    label: record.final_working_location_details.name,
                  }
                : undefined
            }
            label="Proposed Working Location"
            placeholder="Select Location..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={effectiveCompanyId}
            dependencies={{ locationId: selectedLocation }}
            disabled={!selectedLocation}
            disabledPlaceholder="Select Location first..."
            initialOption={
              record?.final_department_details &&
              String(selectedLocation) ===
                String(record?.final_working_location_details?.id ?? record?.final_working_location ?? '')
                ? {
                    value: String(record.final_department_details.id),
                    label: record.final_department_details.name,
                  }
                : undefined
            }
            label="Proposed Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 4. Effective Dates */}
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
            label="Effective To Date (Optional)"
            placeholder="Select effective end date..."
            min={watchedEffectiveFrom || undefined}
          />
        </Col>

        {/* 5. Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Justification & Remarks"
            placeholder="Provide context or performance highlights for this increment request..."
            rows={3}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
