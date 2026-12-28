'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  zodResolver,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  StatusBadge,
  IconifyIcon,
  formatCurrency,
  showToast,
} from '@/core';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { calculateIncrement } from '@/components/salary-appraisal/incrementCalculation';
import { createSalaryIncrementSchema } from '../config/form.config';
import FinalSalaryFields from '@/components/salary-appraisal/FinalSalaryFields';
import DocumentField from '@/components/salary-appraisal/DocumentField';
import { withDocument } from '@/components/salary-appraisal/supportingDocument';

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
      final_amount: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
      effective_to: '',
      remarks: '',
      document: null,
    },
  });

  const { reset, setValue, watch } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedFinalAmount = watch('final_amount');
  const selectedLocation = watch('final_working_location');
  const watchedEffectiveFrom = watch('effective_from');

  // The salary the API works the increment out on; it also covers hourly-paid employees
  const baseSalary = Number(currentSalaryData?.current_salary) || 0;
  const currentPlacement = currentSalaryData?.current_placement;
  const calculation = useMemo(
    () => calculateIncrement(baseSalary, watchedFinalAmount),
    [baseSalary, watchedFinalAmount]
  );

  const clearEmployeeProposal = useCallback(() => {
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    setValue('final_amount', '', { shouldValidate: false });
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
        final_amount: '',
        final_designation: '',
        final_salary_structure: '',
        final_working_location: '',
        final_department: '',
        effective_from: '',
        effective_to: '',
        remarks: '',
        document: null,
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
        // Default the proposed placement to the employee's current one
        const placement = data?.current_placement;
        if (placement?.designation?.id) {
          setValue('final_designation', Number(placement.designation.id), { shouldValidate: true });
        }
        if (placement?.salary_structure?.id) {
          setValue('final_salary_structure', Number(placement.salary_structure.id), { shouldValidate: true });
        }
        if (placement?.working_location?.id) {
          setValue('final_working_location', Number(placement.working_location.id), { shouldValidate: true });
        }
        if (placement?.department?.id) {
          setValue('final_department', Number(placement.department.id), { shouldValidate: true });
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
    if (!calculation.isValid) {
      showToast(calculation.error || 'Enter a valid final salary.', 'warning');
      return;
    }
    const payload = {
      employee: String(data.employee),
      final_salary: calculation.finalSalary.toFixed(2),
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
    onSubmit?.(withDocument(payload, data.document), form);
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
      submitDisabled={submitting || !isEmployeeLookupReady || Boolean(calculation.error)}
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

                  <Row className="g-2 text-muted fs-12">
                    <Col sm={6} md={currentPlacement?.department || currentPlacement?.designation ? 3 : 6}>
                      <span className="text-secondary d-block">Base Salary:</span>
                      <span className="fw-bold font-monospace text-primary fs-13">
                        {formatCurrency(baseSalary)}
                      </span>
                    </Col>
                    {(currentPlacement?.department?.name || currentSalaryData?.employee_department) && (
                      <Col sm={6} md={3}>
                        <span className="text-secondary d-block">Department:</span>
                        <span className="fw-semibold text-body-emphasis">
                          {currentPlacement?.department?.name || currentSalaryData?.employee_department}
                        </span>
                      </Col>
                    )}
                    {(currentPlacement?.designation?.title || currentSalaryData?.employee_designation) && (
                      <Col sm={6} md={3}>
                        <span className="text-secondary d-block">Designation:</span>
                        <span className="fw-semibold text-body-emphasis">
                          {currentPlacement?.designation?.title || currentSalaryData?.employee_designation}
                        </span>
                      </Col>
                    )}
                    <Col sm={6} md={currentPlacement?.department || currentPlacement?.designation ? 3 : 6}>
                      <span className="text-secondary d-block">Current Salary Structure:</span>
                      <span className="fw-semibold text-body-emphasis">
                        {currentPlacement?.salary_structure?.structure_name || currentSalaryData?.structure_name || '—'}
                      </span>
                    </Col>
                  </Row>
                </div>
              ) : (
                <div className="text-muted fs-12 text-center py-1">
                  No active salary structure found for this employee.
                </div>
              )}
            </div>
          </Col>
        )}

        {/* 4. Final Salary (the increment percentage is worked out from it) */}
        <FinalSalaryFields calculation={calculation} disabled={!isEmployeeLookupReady} />

        {/* 5. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={watchedCompany}
            initialOption={
              currentPlacement?.designation?.id
                ? {
                    value: String(currentPlacement.designation.id),
                    label: currentPlacement.designation.title,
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
              currentPlacement?.salary_structure?.id
                ? {
                    value: String(currentPlacement.salary_structure.id),
                    label: currentPlacement.salary_structure.structure_name,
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
              currentPlacement?.working_location?.id
                ? {
                    value: String(currentPlacement.working_location.id),
                    label: currentPlacement.working_location.name,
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
              currentPlacement?.department?.id &&
              String(selectedLocation) === String(currentPlacement?.working_location?.id ?? '')
                ? {
                    value: String(currentPlacement.department.id),
                    label: currentPlacement.department.name,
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

        <DocumentField />
      </Row>
    </CrudModal>
  );
}
