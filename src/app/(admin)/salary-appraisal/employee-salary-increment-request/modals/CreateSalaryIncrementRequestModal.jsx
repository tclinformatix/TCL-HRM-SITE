'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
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
  zodResolver,
} from '@/core';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { salaryIncrementRequestSchema } from '../config/form.config';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

export default function CreateSalaryIncrementRequestModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  submitting = false,
  guideId,
}) {
  const { companyId: employeeCompanyId } = useCurrentEmployee();
  const [currentSalaryData, setCurrentSalaryData] = useState(null);
  const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);

  const form = useForm({
    resolver: zodResolver(salaryIncrementRequestSchema),
    defaultValues: {
      increment_percentage: '',
      final_amount: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      remarks: '',
    },
  });

  const { reset, setValue, watch } = form;
  const selectedLocation = watch('final_working_location');

  const baseSalary = useMemo(() => {
    return parseFloat(
      currentSalaryData?.custom_base_salary ??
        currentSalaryData?.base_salary ??
        currentSalaryData?.salary_structure?.base_salary ??
        0
    );
  }, [currentSalaryData]);

  const resolvedCompanyId = useMemo(() => {
    return (
      companyId ||
      employeeCompanyId ||
      currentSalaryData?.salary_structure?.company ||
      currentSalaryData?.company ||
      ''
    );
  }, [companyId, employeeCompanyId, currentSalaryData]);

  // Fetch current salary details and init form on modal open
  useEffect(() => {
    if (!show) {
      setLoadingCurrentSalary(false);
      return undefined;
    }

    let isActive = true;
    setLoadingCurrentSalary(true);
    employeeSalaryIncrementRequestApi
      .getCurrentSalary()
      .then((data) => {
        if (!isActive) return;
        setCurrentSalaryData(data);
        reset({
          increment_percentage: '',
          final_amount: '',
          final_designation: data?.designation?.id ? Number(data.designation.id) : '',
          final_salary_structure: data?.salary_structure?.id ? Number(data.salary_structure.id) : '',
          final_working_location: data?.working_location?.id ? Number(data.working_location.id) : '',
          final_department: data?.department?.id ? Number(data.department.id) : '',
          effective_from: '',
          remarks: '',
        });
      })
      .catch((err) => {
        if (!isActive) return;
        showToast(err?.detail || err?.message || err?.msg || 'Failed to fetch current salary details.', 'warning');
      })
      .finally(() => {
        if (isActive) {
          setLoadingCurrentSalary(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [show, reset]);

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

  const handleFormSubmit = (data) => {
    const payload = {
      increment_percentage: String(parseFloat(data.increment_percentage).toFixed(2)),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
      remarks: data.remarks || '',
    };
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Increment Request"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Submit Request"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Current Salary & Compensation Context Banner */}
        <Col md={12}>
          <div className="p-3 border rounded bg-body-tertiary">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="text-muted fs-11 text-uppercase fw-semibold">
                Current Compensation Profile
              </span>
              {loadingCurrentSalary && (
                <span className="text-muted fs-11 d-flex align-items-center gap-1">
                  <Spinner size="sm" animation="border" style={{ width: '12px', height: '12px' }} />
                  Loading profile...
                </span>
              )}
            </div>

            <Row className="g-2 text-body-emphasis fs-13">
              <Col sm={6}>
                <span className="text-muted fs-11 d-block">Base Salary:</span>
                <span className="fw-bold font-monospace text-primary fs-14">
                  {formatCurrency(baseSalary)}
                </span>
              </Col>
              <Col sm={6}>
                <span className="text-muted fs-11 d-block">Structure:</span>
                <span className="fw-semibold">
                  {currentSalaryData?.salary_structure?.structure_name || '—'}
                </span>
              </Col>
            </Row>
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
            companyId={resolvedCompanyId}
            initialOption={
              currentSalaryData?.designation?.id
                ? {
                    value: String(currentSalaryData.designation.id),
                    label: currentSalaryData.designation.title,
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
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={resolvedCompanyId}
            initialOption={
              currentSalaryData?.salary_structure?.id
                ? {
                    value: String(currentSalaryData.salary_structure.id),
                    label: currentSalaryData.salary_structure.structure_name,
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
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={resolvedCompanyId}
            initialOption={
              currentSalaryData?.working_location?.id
                ? {
                    value: String(currentSalaryData.working_location.id),
                    label: currentSalaryData.working_location.name,
                  }
                : undefined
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
            companyId={resolvedCompanyId}
            dependencies={{ locationId: selectedLocation }}
            disabled={!selectedLocation}
            disabledPlaceholder="Select Location first..."
            initialOption={
              currentSalaryData?.department?.id &&
              String(selectedLocation) === String(currentSalaryData?.working_location?.id ?? '')
                ? {
                    value: String(currentSalaryData.department.id),
                    label: currentSalaryData.department.name,
                  }
                : undefined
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
            min="today"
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
