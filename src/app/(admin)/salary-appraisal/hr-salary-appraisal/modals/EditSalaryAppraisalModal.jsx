'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal } from '@/components/crud/CrudModal';
import { zodResolver } from '@/core';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSwitch,
} from '@/components/form/rhf';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import { editSalaryAppraisalSchema } from '../schemas/hrSalaryAppraisalSchema';
import { formatCurrency } from '@/utils/numberFormatter';

const APPRAISAL_TYPE_OPTIONS = [
  { value: 'increment', label: 'Increment' },
  { value: 'decrement', label: 'Decrement' },
];

export default function EditSalaryAppraisalModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
}) {
  const effectiveCompanyId =
    companyId ||
    record?.company_id ||
    record?.company_details?.id ||
    record?.company?.id ||
    record?.current_working_location_details?.company_id ||
    record?.company ||
    '1';

  const baseSalary = useMemo(() => {
    return parseFloat(record?.current_salary || 0);
  }, [record?.current_salary]);

  const form = useForm({
    resolver: zodResolver(editSalaryAppraisalSchema),
    defaultValues: {
      appraisal_type: 'increment',
      change_by: '',
      final_amount: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      effective_to: '',
      exclude: false,
    },
  });

  const { reset, setValue, watch } = form;
  const watchedFinalAmount = watch('final_amount');
  const watchedChangeBy = watch('change_by');
  const watchedAppraisalType = watch('appraisal_type');
  const selectedLocation = watch('final_working_location');
  const watchedEffectiveFrom = watch('effective_from');


  // Synchronize form values when modal opens or record changes
  useEffect(() => {
    if (show && record) {
      const initialFinal = record.final_salary ?? record.projected_salary ?? '';
      const initialChange = record.change_by ? String(parseFloat(record.change_by)) : '';

      reset({
        appraisal_type: record.appraisal_type || 'increment',
        final_amount: initialFinal ? String(parseFloat(initialFinal)) : '',
        change_by: initialChange,
        final_designation: record.final_designation
          ? Number(record.final_designation)
          : record.final_designation_details?.id
          ? Number(record.final_designation_details.id)
          : record.current_designation_details?.id
          ? Number(record.current_designation_details.id)
          : '',
        final_salary_structure: record.final_salary_structure
          ? Number(record.final_salary_structure)
          : record.final_salary_structure_details?.id
          ? Number(record.final_salary_structure_details.id)
          : record.current_salary_structure_details?.id
          ? Number(record.current_salary_structure_details.id)
          : '',
        final_working_location: record.final_working_location
          ? Number(record.final_working_location)
          : record.final_working_location_details?.id
          ? Number(record.final_working_location_details.id)
          : record.current_working_location_details?.id
          ? Number(record.current_working_location_details.id)
          : '',
        final_department: record.final_department
          ? Number(record.final_department)
          : record.final_department_details?.id
          ? Number(record.final_department_details.id)
          : record.current_department_details?.id
          ? Number(record.current_department_details.id)
          : '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        exclude: Boolean(record.is_skipped_from_policy ?? record.exclude),
      });
    }
  }, [show, record, reset]);

  // Bi-directional math: Final Amount change -> Change By %
  const handleFinalAmountChange = (val) => {
    setValue('final_amount', val, { shouldValidate: true });
    const parsed = parseFloat(val);
    if (baseSalary > 0 && !isNaN(parsed) && parsed > 0) {
      if (watchedAppraisalType === 'increment' && parsed > baseSalary) {
        const pct = (((parsed - baseSalary) / baseSalary) * 100).toFixed(2);
        setValue('change_by', pct, { shouldValidate: true });
      } else if (watchedAppraisalType === 'decrement' && parsed < baseSalary) {
        const pct = (((baseSalary - parsed) / baseSalary) * 100).toFixed(2);
        setValue('change_by', pct, { shouldValidate: true });
      } else {
        setValue('change_by', '', { shouldValidate: false });
      }
    } else {
      setValue('change_by', '', { shouldValidate: false });
    }
  };

  // Bi-directional math: Change By % change -> Final Amount
  const handleChangeByChange = (val) => {
    setValue('change_by', val, { shouldValidate: true });
    const pct = parseFloat(val);
    if (baseSalary > 0 && !isNaN(pct) && pct > 0) {
      if (watchedAppraisalType === 'increment') {
        const finalAmt = (baseSalary * (1 + pct / 100)).toFixed(2);
        setValue('final_amount', finalAmt, { shouldValidate: true });
      } else if (watchedAppraisalType === 'decrement') {
        const finalAmt = Math.max(0, baseSalary * (1 - pct / 100)).toFixed(2);
        setValue('final_amount', finalAmt, { shouldValidate: true });
      }
    } else {
      setValue('final_amount', '', { shouldValidate: false });
    }
  };

  const handleAppraisalTypeChange = (typeVal) => {
    setValue('appraisal_type', typeVal, { shouldValidate: true });
    setValue('final_amount', '');
    setValue('change_by', '');
  };

  // Live calculation block
  const calculation = useMemo(() => {
    const isInc = watchedAppraisalType === 'increment';
    let parsedFinal = parseFloat(watchedFinalAmount);
    if (isNaN(parsedFinal) || parsedFinal <= 0) {
      const pct = parseFloat(watchedChangeBy) || 0;
      parsedFinal = isInc ? baseSalary * (1 + pct / 100) : Math.max(0, baseSalary * (1 - pct / 100));
    }
    return {
      baseSalary,
      deltaAmount: Math.abs(parsedFinal - baseSalary),
      finalSalary: parsedFinal,
    };
  }, [baseSalary, watchedFinalAmount, watchedChangeBy, watchedAppraisalType]);

  const handleFormSubmit = (data) => {
    const payload = {
      appraisal_type: data.appraisal_type,
      change_by: String(parseFloat(data.change_by).toFixed(2)),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
      effective_to: data.effective_to || null,
      exclude: Boolean(data.exclude),
    };
    onSubmit?.(payload);
  };

  const emp = record?.employee_details || {};
  const isIncrement = watchedAppraisalType === 'increment';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Employee Salary Appraisal"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        {/* 1. Employee Profile Header */}
        <Col md={12}>
          <div className="p-3 border rounded-2 bg-light-subtle">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-22" />
                <div>
                  <span className="fw-semibold text-dark fs-14 d-block">
                    {emp.employee_full_name || emp.name || 'Employee'}
                  </span>
                  <span className="text-muted fs-11 font-monospace">
                    ID: {emp.employee_id || '—'}
                  </span>
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <StatusBadge value={emp.employee_status || 'Active'} />
                <StatusBadge value={record?.is_applied !== undefined ? (record.is_applied ? 'applied' : 'scheduled') : (record?.auto_created_approval_status || 'Pending')} />
              </div>
            </div>

            {/* Live Appraisal Metric Bar */}
            <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <span className="text-muted fs-11 d-block">Current Salary</span>
                <span className="fw-bold text-dark fs-13 font-monospace">
                  {formatCurrency(calculation.baseSalary)}
                </span>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Adjustment Rate</span>
                <Badge
                  bg={isIncrement ? 'success' : 'danger'}
                  className={`fs-12 fw-semibold px-2 ${
                    isIncrement ? 'badge-soft-success' : 'badge-soft-danger'
                  }`}
                >
                  {watchedChangeBy ? `${isIncrement ? '+' : '-'}${watchedChangeBy}%` : '0.00%'}
                </Badge>
              </div>
              <div className="text-center">
                <span className="text-muted fs-11 d-block">Delta Amount</span>
                <span className="fw-semibold text-primary fs-13 font-monospace">
                  {isIncrement ? '+' : '-'}{formatCurrency(calculation.deltaAmount)}
                </span>
              </div>
              <div className="text-end">
                <span className="text-muted fs-11 d-block">Final Approved Salary</span>
                <span className="fw-bold text-success fs-14 font-monospace">
                  {formatCurrency(calculation.finalSalary)}
                </span>
              </div>
            </div>
          </div>
        </Col>

        {/* 2. Appraisal Type */}
        <Col md={4}>
          <RHFDropdown
            name="appraisal_type"
            label="Appraisal Type"
            placeholder="Select Type..."
            options={APPRAISAL_TYPE_OPTIONS}
            onValueChange={handleAppraisalTypeChange}
            required
          />
        </Col>

        {/* 3. Change By % & Final Amount */}
        <Col md={4}>
          <RHFPercentInput
            name="change_by"
            label={`Adjustment Rate (${isIncrement ? '+' : '-'}%)`}
            placeholder="e.g. 10.00"
            onChangeCapture={(e) => handleChangeByChange(e.target.value)}
            required
          />
        </Col>

        <Col md={4}>
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
            placeholder={
              baseSalary > 0
                ? isIncrement
                  ? `e.g. ${baseSalary + 5000}`
                  : `e.g. ${Math.max(0, baseSalary - 5000)}`
                : 'Enter final amount'
            }
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
          />
        </Col>

        {/* 4. Placement Dropdowns (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_designation_details || record?.current_designation_details
                ? {
                    value: String(
                      record?.final_designation_details?.id ||
                        record?.current_designation_details?.id
                    ),
                    label:
                      record?.final_designation_details?.title ||
                      record?.current_designation_details?.title,
                  }
                : undefined
            }
            label="Final Designation"
            placeholder="Select Designation..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={effectiveCompanyId}
            initialOption={
              record?.final_salary_structure_details || record?.current_salary_structure_details
                ? {
                    value: String(
                      record?.final_salary_structure_details?.id ||
                        record?.current_salary_structure_details?.id
                    ),
                    label:
                      record?.final_salary_structure_details?.structure_name ||
                      record?.current_salary_structure_details?.structure_name,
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
              record?.final_working_location_details || record?.current_working_location_details
                ? {
                    value: String(
                      record?.final_working_location_details?.id ||
                        record?.current_working_location_details?.id
                    ),
                    label:
                      record?.final_working_location_details?.name ||
                      record?.current_working_location_details?.name,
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
            initialOption={
              record?.final_department_details || record?.current_department_details
                ? {
                    value: String(
                      record?.final_department_details?.id ||
                        record?.current_department_details?.id
                    ),
                    label:
                      record?.final_department_details?.name ||
                      record?.current_department_details?.name,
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
