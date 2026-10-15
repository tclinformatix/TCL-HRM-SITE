'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal } from '@/components/crud/CrudModal';
import { zodResolver } from '@/core';
import {
  RHFCompanyFilter,
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSwitch,
} from '@/components/form/rhf';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import { createSalaryAppraisalSchema } from '../schemas/hrSalaryAppraisalSchema';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

const APPRAISAL_TYPE_OPTIONS = [
  { value: 'increment', label: 'Increment' },
  { value: 'decrement', label: 'Decrement' },
];

export default function CreateSalaryAppraisalModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) {
  const [selectedCompany, setSelectedCompany] = useState(preselectedCompany);
  const [currentSalaryData, setCurrentSalaryData] = useState(null);
  const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);

  const form = useForm({
    resolver: zodResolver(createSalaryAppraisalSchema),
    defaultValues: {
      employee: '',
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
  const watchedEmployee = watch('employee');
  const watchedAppraisalType = watch('appraisal_type');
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

  // Synchronize company state on modal open
  useEffect(() => {
    if (show) {
      setSelectedCompany(preselectedCompany || (companies.length === 1 ? companies[0]?.id : ''));
      setCurrentSalaryData(null);
      reset({
        employee: '',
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
      });
    }
  }, [show, preselectedCompany, companies, reset]);

  // Fetch current salary details when employee is selected
  const handleEmployeeChange = (empVal) => {
    setValue('employee', empVal ? String(empVal) : '', { shouldValidate: true });
    if (!empVal) {
      setCurrentSalaryData(null);
      return;
    }
    setLoadingCurrentSalary(true);
    hrSalaryAppraisalApi
      .getCurrentSalary({
        employee_id: empVal,
        company_id: selectedCompany,
      })
      .then((data) => {
        setCurrentSalaryData(data);
        setValue('final_amount', '');
        setValue('change_by', '');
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
        showToast(err.message || 'Failed to fetch employee salary details', 'warning');
        setCurrentSalaryData(null);
      })
      .finally(() => {
        setLoadingCurrentSalary(false);
      });
  };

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

  const handleFormSubmit = (data) => {
    const payload = {
      employee: String(data.employee),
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

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Employee Salary Appraisal"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Appraisal"
    >
      <Row className="g-3">
        {/* 1. Global Company Selector (Self-managing col-12 and auto-hiding internally) */}
        <RHFCompanyFilter
          options={companies}
          value={selectedCompany}
          onChange={(c) => {
            const comp = typeof c === 'object' ? c?.target?.value : c;
            setSelectedCompany(comp);
            setCurrentSalaryData(null);
            reset({
              employee: '',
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
            });
          }}
        />

        {/* 2. Employee Selector (Abstracted via Dropdown Registry) */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={selectedCompany}
            onValueChange={handleEmployeeChange}
            label="Employee"
            placeholder={selectedCompany ? 'Select Employee...' : 'Select Company first'}
            disabled={!selectedCompany}
            required
          />
        </Col>

        {/* 3. Current Salary & Compensation Profile Banner */}
        {watchedEmployee && (
          <Col md={12}>
            <div className="p-3 border rounded bg-light-subtle">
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

              <Row className="g-2 text-dark fs-13">
                <Col sm={6} md={currentSalaryData?.designation || currentSalaryData?.department ? 3 : 6}>
                  <span className="text-muted fs-11 d-block">Base Salary:</span>
                  <span className="fw-bold font-monospace text-primary fs-14">
                    {formatCurrency(baseSalary)}
                  </span>
                </Col>
                {(currentSalaryData?.designation?.title || currentSalaryData?.employee_designation) && (
                  <Col sm={6} md={3}>
                    <span className="text-muted fs-11 d-block">Designation:</span>
                    <span className="fw-semibold">
                      {currentSalaryData?.designation?.title || currentSalaryData?.employee_designation}
                    </span>
                  </Col>
                )}
                <Col sm={6} md={currentSalaryData?.designation || currentSalaryData?.department ? 3 : 6}>
                  <span className="text-muted fs-11 d-block">Structure:</span>
                  <span className="fw-semibold">
                    {currentSalaryData?.salary_structure?.structure_name || currentSalaryData?.structure_name || '—'}
                  </span>
                </Col>
                {(currentSalaryData?.department?.name || currentSalaryData?.employee_department) && (
                  <Col sm={6} md={3}>
                    <span className="text-muted fs-11 d-block">Department:</span>
                    <span className="fw-semibold">
                      {currentSalaryData?.department?.name || currentSalaryData?.employee_department}
                    </span>
                  </Col>
                )}
              </Row>
            </div>
          </Col>
        )}

        {/* 4. Appraisal Type */}
        <Col md={4}>
          <RHFDropdown
            name="appraisal_type"
            label="Appraisal Type"
            placeholder="Select Type..."
            options={APPRAISAL_TYPE_OPTIONS}
            onValueChange={handleAppraisalTypeChange}
            disabled={!watchedEmployee}
            required
          />
        </Col>

        {/* 5. Change By Percentage & Proposed Final Salary */}
        <Col md={4}>
          <RHFPercentInput
            name="change_by"
            label={`Adjustment Rate (${watchedAppraisalType === 'decrement' ? '-' : '+'}%)`}
            placeholder="e.g. 10.00"
            onChangeCapture={(e) => handleChangeByChange(e.target.value)}
            disabled={!watchedEmployee}
            required
          />
        </Col>

        <Col md={4}>
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
            placeholder={
              baseSalary > 0
                ? watchedAppraisalType === 'decrement'
                  ? `e.g. ${Math.max(0, baseSalary - 5000)}`
                  : `e.g. ${baseSalary + 5000}`
                : 'Enter final amount'
            }
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
            disabled={!watchedEmployee}
          />
        </Col>

        {/* 6. Proposed Placement Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={selectedCompany}
            label="Final Designation"
            placeholder={selectedCompany ? 'Select Designation...' : 'Select Company first'}
            disabled={!selectedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={selectedCompany}
            label="Final Salary Structure"
            placeholder={selectedCompany ? 'Select Salary Structure...' : 'Select Company first'}
            disabled={!selectedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={selectedCompany}
            resetFieldsOnChange={['final_department']}
            label="Final Working Location"
            placeholder={selectedCompany ? 'Select Location...' : 'Select Company first'}
            disabled={!selectedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={selectedCompany}
            dependencies={{ locationId: selectedLocation }}
            disabled={!selectedCompany || !selectedLocation}
            disabledPlaceholder={!selectedCompany ? 'Select Company first...' : 'Select Location first...'}
            label="Final Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 7. Effective Date & Policy Exclusion */}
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
            label="Effective To Date"
            placeholder="Select effective end date (Optional)..."
            min={watchedEffectiveFrom || 'today'}
          />
        </Col>

        <Col md={12} className="d-flex align-items-center pt-2">
          <RHFSwitch
            name="exclude"
            label="Exclude from Appraisal Policy Rules"
            description="Skip this record from standard automated policy evaluation."
            disabled={!watchedEmployee}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
