'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  zodResolver,
  RHFCompanyField,
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
  AppBadge,
  StatusBadge,
  IconifyIcon,
  formatCurrency,
  showToast,
} from '@/core';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { createSalaryIncrementSchema } from '../config/form.config';

export default function CreateSalaryIncrementModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  submitting = false,
  guideId,
}) {
  const [currentSalaryData, setCurrentSalaryData] = useState(null);
  const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);
  const [loadedEmployeeId, setLoadedEmployeeId] = useState('');
  const salaryRequestIdRef = useRef(0);

  const form = useForm({
    resolver: zodResolver(createSalaryIncrementSchema),
    defaultValues: {
      company: companyId ? String(companyId) : '',
      employee: '',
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
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedFinalAmount = watch('final_amount');
  const watchedIncrementPct = watch('increment_percentage');
  const selectedLocation = watch('final_working_location');
  const watchedEffectiveFrom = watch('effective_from');

  const baseSalary = useMemo(() => {
    return parseFloat(
      currentSalaryData?.custom_base_salary ??
        currentSalaryData?.base_salary ??
        currentSalaryData?.salary_structure?.base_salary ??
        0
    );
  }, [currentSalaryData]);

  const clearEmployeeProposal = useCallback(() => {
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    setValue('final_amount', '', { shouldValidate: false });
    setValue('increment_percentage', '', { shouldValidate: false });
    setValue('final_designation', '', { shouldValidate: false });
    setValue('final_salary_structure', '', { shouldValidate: false });
    setValue('final_working_location', '', { shouldValidate: false });
    setValue('final_department', '', { shouldValidate: false });
  }, [setValue]);

  // Synchronize company state on modal open and invalidate pending requests on close/reset
  useEffect(() => {
    salaryRequestIdRef.current += 1;
    setLoadingCurrentSalary(false);
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    if (show) {
      reset({
        company: companyId ? String(companyId) : '',
        employee: '',
        increment_percentage: '',
        final_amount: '',
        final_designation: '',
        final_salary_structure: '',
        final_working_location: '',
        final_department: '',
        effective_from: '',
        effective_to: '',
        remarks: '',
      });
    }
    return () => {
      salaryRequestIdRef.current += 1;
    };
  }, [show, companyId, reset]);

  const handleCompanyChange = () => {
    salaryRequestIdRef.current += 1;
    setLoadingCurrentSalary(false);
    clearEmployeeProposal();
    setValue('employee', '', { shouldValidate: false });
    setValue('effective_from', '', { shouldValidate: false });
    setValue('effective_to', '', { shouldValidate: false });
    setValue('remarks', '', { shouldValidate: false });
  };

  // Fetch current salary details when an employee is selected
  const handleEmployeeChange = (empVal) => {
    const empStr = empVal ? String(empVal) : '';
    const requestId = ++salaryRequestIdRef.current;

    setValue('employee', empStr, { shouldValidate: true });
    clearEmployeeProposal();

    if (!empStr) {
      setLoadingCurrentSalary(false);
      return;
    }

    setLoadingCurrentSalary(true);
    salaryIncrementManagementApi
      .getCurrentSalary({
        employee_id: empStr,
        employee: empStr,
        company_id: watchedCompany,
      })
      .then((data) => {
        if (salaryRequestIdRef.current !== requestId) return;
        setCurrentSalaryData(data);
        setLoadedEmployeeId(empStr);
        setValue('final_amount', '', { shouldValidate: false });
        setValue('increment_percentage', '', { shouldValidate: false });
        if (data?.designation?.id) {
          setValue('final_designation', Number(data.designation.id), { shouldValidate: true });
        }
        if (data?.salary_structure?.id) {
          setValue('final_salary_structure', Number(data.salary_structure.id), { shouldValidate: true });
        }
        if (data?.working_location?.id) {
          setValue('final_working_location', Number(data.working_location.id), { shouldValidate: true });
        }
        if (data?.department?.id) {
          setValue('final_department', Number(data.department.id), { shouldValidate: true });
        }
      })
      .catch((err) => {
        if (salaryRequestIdRef.current !== requestId) return;
        showToast(err?.detail || err?.message || 'Failed to fetch employee salary details', 'warning');
        setCurrentSalaryData(null);
        setLoadedEmployeeId('');
      })
      .finally(() => {
        if (salaryRequestIdRef.current === requestId) {
          setLoadingCurrentSalary(false);
        }
      });
  };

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

  const isEmployeeLookupReady = Boolean(
    watchedEmployee &&
      currentSalaryData &&
      !loadingCurrentSalary &&
      loadedEmployeeId === String(watchedEmployee)
  );

  const handleFormSubmit = (data) => {
    if (!isEmployeeLookupReady) {
      showToast('Please wait until the selected employee salary profile has loaded.', 'warning');
      return;
    }
    const payload = {
      employee: String(data.employee),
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
      submitDisabled={submitting || !isEmployeeLookupReady}
      submitLabel="Submit Request"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Universal Company Selector via RHFCompanyField */}
        <RHFCompanyField
          name="company"
          utilsApi={salaryIncrementManagementApi.getUtils}
          label="Company"
          placeholder="Select Company..."
          onValueChange={handleCompanyChange}
          autoSelectSingle
          required
        />

        {/* 2. Employee Selector (Abstracted via Dropdown Registry) */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
            onValueChange={handleEmployeeChange}
            label="Employee"
            placeholder={watchedCompany ? 'Select Employee...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        {/* 3. Current Salary & Compensation Profile Banner */}
        {watchedEmployee && (
          <Col md={12}>
            <div className="p-3 border rounded-2 bg-body-tertiary">
              {loadingCurrentSalary ? (
                <div className="text-center py-2 text-muted fs-12">
                  <Spinner size="sm" animation="border" className="me-2 text-primary" />
                  Loading employee salary information...
                </div>
              ) : currentSalaryData ? (
                <div>
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-22" />
                      <div>
                        <span className="fw-semibold text-body-emphasis fs-14 d-block">
                          {currentSalaryData?.employee?.full_name ||
                            currentSalaryData?.employee_full_name ||
                            'Selected Employee'}
                        </span>
                        <span className="text-muted fs-11 font-monospace">
                          ID: {currentSalaryData?.employee?.employee_id || currentSalaryData?.employee_id || watchedEmployee}
                        </span>
                      </div>
                    </div>
                    {currentSalaryData?.employee?.employee_status && (
                      <StatusBadge value={currentSalaryData.employee.employee_status} />
                    )}
                  </div>

                  <Row className="g-2 text-muted fs-12 mb-2">
                    <Col sm={6} md={currentSalaryData?.department || currentSalaryData?.designation ? 3 : 6}>
                      <span className="text-secondary d-block">Base Salary:</span>
                      <span className="fw-bold font-monospace text-primary fs-13">
                        {formatCurrency(baseSalary)}
                      </span>
                    </Col>
                    {(currentSalaryData?.department?.name || currentSalaryData?.employee_department) && (
                      <Col sm={6} md={3}>
                        <span className="text-secondary d-block">Department:</span>
                        <span className="fw-semibold text-body-emphasis">
                          {currentSalaryData?.department?.name || currentSalaryData?.employee_department}
                        </span>
                      </Col>
                    )}
                    {(currentSalaryData?.designation?.title || currentSalaryData?.employee_designation) && (
                      <Col sm={6} md={3}>
                        <span className="text-secondary d-block">Designation:</span>
                        <span className="fw-semibold text-body-emphasis">
                          {currentSalaryData?.designation?.title || currentSalaryData?.employee_designation}
                        </span>
                      </Col>
                    )}
                    <Col sm={6} md={currentSalaryData?.department || currentSalaryData?.designation ? 3 : 6}>
                      <span className="text-secondary d-block">Current Salary Structure:</span>
                      <span className="fw-semibold text-body-emphasis">
                        {currentSalaryData?.salary_structure?.structure_name || currentSalaryData?.structure_name || '—'}
                      </span>
                    </Col>
                  </Row>

                  {/* Live Increment Metric Bar */}
                  <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div>
                      <span className="text-muted fs-11 d-block">Current Base Salary</span>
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
              ) : (
                <div className="text-muted fs-12 text-center py-1">
                  No active salary structure found for this employee.
                </div>
              )}
            </div>
          </Col>
        )}

        {/* 4. Proposed Increment Percentage & Final Amount */}
        <Col md={6}>
          <RHFPercentInput
            name="increment_percentage"
            label="Increment Percentage"
            placeholder="e.g. 10.00"
            max={500}
            onChangeCapture={(e) => handlePercentageChange(e.target.value)}
            disabled={!isEmployeeLookupReady}
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
            placeholder="e.g. 55,000"
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
            disabled={!isEmployeeLookupReady}
          />
        </Col>

        {/* 5. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
            initialOption={
              currentSalaryData?.designation?.id
                ? {
                    value: String(currentSalaryData.designation.id),
                    label: currentSalaryData.designation.title,
                  }
                : undefined
            }
            label="Proposed Designation"
            placeholder={watchedCompany ? 'Select Designation...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
            initialOption={
              currentSalaryData?.salary_structure?.id
                ? {
                    value: String(currentSalaryData.salary_structure.id),
                    label: currentSalaryData.salary_structure.structure_name,
                  }
                : undefined
            }
            label="Proposed Salary Structure"
            placeholder={watchedCompany ? 'Select Salary Structure...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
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
            placeholder={watchedCompany ? 'Select Location...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
            dependencies={{ locationId: selectedLocation }}
            initialOption={
              currentSalaryData?.department?.id &&
              String(selectedLocation) === String(currentSalaryData?.working_location?.id ?? '')
                ? {
                    value: String(currentSalaryData.department.id),
                    label: currentSalaryData.department.name,
                  }
                : undefined
            }
            disabled={!watchedCompany || !selectedLocation}
            disabledPlaceholder={!watchedCompany ? 'Select Company first...' : 'Select Location first...'}
            label="Proposed Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 6. Effective Dates */}
        <Col md={6}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From Date"
            placeholder="Select effective start date..."
            min="today"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="effective_to"
            label="Effective To Date (Optional)"
            placeholder="Select effective end date..."
            min={watchedEffectiveFrom || 'today'}
          />
        </Col>

        {/* 7. Remarks */}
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
