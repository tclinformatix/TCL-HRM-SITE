'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
  formatCurrency,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { editSalaryIncrementRequestSchema } from '../config/form.config';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

export default function EditSalaryIncrementRequestModal({
  show,
  onHide,
  record = null,
  companyId = '',
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) {
  const { companyId: employeeCompanyId } = useCurrentEmployee();
  const [internalSubmitting, setInternalSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(editSalaryIncrementRequestSchema),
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
  const selectedLocation = watch('final_working_location');

  const baseSalary = useMemo(() => {
    return parseFloat(record?.current_salary || 0);
  }, [record?.current_salary]);

  const activeCompanyId = useMemo(() => {
    return (
      companyId ||
      record?.company_id ||
      record?.company ||
      employeeCompanyId ||
      ''
    );
  }, [companyId, record, employeeCompanyId]);

  // Pre-populate form state on modal open
  useEffect(() => {
    if (show && record) {
      const base = parseFloat(record?.current_salary || 0);
      const pct =
        record.increment_percentage !== undefined && record.increment_percentage !== null
          ? parseFloat(record.increment_percentage)
          : 0;
      const computedFinal =
        base > 0 && pct > 0
          ? (base * (1 + pct / 100)).toFixed(2)
          : record?.final_salary
          ? String(parseFloat(record.final_salary))
          : '';

      reset({
        increment_percentage:
          record.increment_percentage !== undefined && record.increment_percentage !== null
            ? String(record.increment_percentage)
            : '',
        final_amount: computedFinal,
        final_designation:
          record.final_designation || record.final_designation_details?.id
            ? Number(record.final_designation || record.final_designation_details?.id)
            : '',
        final_salary_structure:
          record.final_salary_structure || record.final_salary_structure_details?.id
            ? Number(record.final_salary_structure || record.final_salary_structure_details?.id)
            : '',
        final_working_location:
          record.final_working_location || record.final_working_location_details?.id
            ? Number(record.final_working_location || record.final_working_location_details?.id)
            : '',
        final_department:
          record.final_department || record.final_department_details?.id
            ? Number(record.final_department || record.final_department_details?.id)
            : '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        remarks: record.remarks || '',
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

  const handleFormSubmit = async (data) => {
    const payload = {
      increment_percentage: String(parseFloat(data.increment_percentage).toFixed(2)),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
      remarks: data.remarks || '',
    };
    if (data.effective_to) {
      payload.effective_to = data.effective_to;
    }

    if (onSubmit) {
      onSubmit(payload, form);
      return;
    }

    setInternalSubmitting(true);
    try {
      const res = await employeeSalaryIncrementRequestApi.update(record?.id, payload);
      showToast('Salary increment request updated successfully.', 'success');
      onHide();
      onSuccess?.(res);
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) {
        showToast(err?.detail || err?.message || err?.msg || 'Failed to update salary increment request.', 'danger');
      }
    } finally {
      setInternalSubmitting(false);
    }
  };

  const isSubmitting = submitting || internalSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Increment Request"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={isSubmitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Base Salary & Current Compensation Context */}
        <Col md={12}>
          <div className="p-3 border rounded bg-body-tertiary d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div>
              <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                Current Base Salary
              </span>
              <span className="fw-bold text-primary font-monospace fs-15">
                {formatCurrency(baseSalary)}
              </span>
            </div>
            <div>
              <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle fs-12">
                {record?.status_display || record?.status}
              </Badge>
            </div>
          </div>
        </Col>

        {/* 2. Proposed Increment Percentage & Final Amount */}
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
            placeholder="e.g. 55,000"
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
          />
        </Col>

        {/* 3. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={activeCompanyId}
            initialOption={
              record?.final_designation_details
                ? {
                    value: String(record.final_designation_details.id),
                    label: record.final_designation_details.title,
                  }
                : null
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
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={activeCompanyId}
            initialOption={
              record?.final_salary_structure_details
                ? {
                    value: String(record.final_salary_structure_details.id),
                    label: record.final_salary_structure_details.structure_name,
                  }
                : null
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
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={activeCompanyId}
            initialOption={
              record?.final_working_location_details
                ? {
                    value: String(record.final_working_location_details.id),
                    label: record.final_working_location_details.name,
                  }
                : null
            }
            resetFieldsOnChange={['final_department']}
            label="Proposed Working Location"
            placeholder="Select Location..."
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={activeCompanyId}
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
                : null
            }
            label="Proposed Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 4. Effective Date */}
        <Col md={12}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From Date"
            placeholder="Select effective start date..."
            required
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
