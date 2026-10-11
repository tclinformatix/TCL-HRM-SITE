'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Spinner, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import {
  RHFDropdown,
  RHFPercentInput,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
} from '@/components/form/rhf';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { createSalaryIncrementSchema } from '../schemas/salaryIncrementSchema';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

export default function CreateSalaryIncrementModal({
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
    resolver: zodResolver(createSalaryIncrementSchema),
    defaultValues: {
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
  const watchedEmployee = watch('employee');
  const selectedLocation = watch('final_working_location');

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
  }, [show, preselectedCompany, companies, reset]);

  // Fetch current salary details when an employee is selected
  const handleEmployeeChange = (empVal) => {
    setValue('employee', empVal ? String(empVal) : '', { shouldValidate: true });
    if (!empVal) {
      setCurrentSalaryData(null);
      return;
    }
    setLoadingCurrentSalary(true);
    salaryIncrementManagementApi
      .getCurrentSalary({
        employee_id: empVal,
        employee: empVal,
        company_id: selectedCompany,
      })
      .then((data) => {
        setCurrentSalaryData(data);
        setValue('final_amount', '');
        setValue('increment_percentage', '');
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
    onSubmit?.(payload);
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
    >
      <Row className="g-3">
        {/* 1. Global Company Selector (if multiple exist) */}
        {companies.length > 1 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={selectedCompany}
              onChange={(e) => {
                const comp = e.target.value;
                setSelectedCompany(comp);
                setCurrentSalaryData(null);
                reset({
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
              }}
              label="Company"
              placeholder="Select Company..."
              required
            />
          </Col>
        )}

        {/* 2. Employee Selector (Abstracted via Dropdown Registry) */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={salaryIncrementManagementApi.getUtils}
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
                <Col sm={6} md={3}>
                  <span className="text-muted fs-11 d-block">Base Salary:</span>
                  <span className="fw-bold font-monospace text-primary fs-14">
                    {formatCurrency(baseSalary)}
                  </span>
                </Col>
                <Col sm={6} md={3}>
                  <span className="text-muted fs-11 d-block">Designation:</span>
                  <span className="fw-semibold">
                    {currentSalaryData?.designation?.title || '—'}
                  </span>
                </Col>
                <Col sm={6} md={3}>
                  <span className="text-muted fs-11 d-block">Structure:</span>
                  <span className="fw-semibold">
                    {currentSalaryData?.salary_structure?.structure_name || '—'}
                  </span>
                </Col>
                <Col sm={6} md={3}>
                  <span className="text-muted fs-11 d-block">Department:</span>
                  <span className="fw-semibold">
                    {currentSalaryData?.department?.name || '—'}
                  </span>
                </Col>
              </Row>
            </div>
          </Col>
        )}

        {/* 4. Proposed Increment Percentage & Final Amount */}
        <Col md={6}>
          <RHFPercentInput
            name="increment_percentage"
            label="Increment Percentage"
            placeholder="e.g. 10.00"
            onChangeCapture={(e) => handlePercentageChange(e.target.value)}
            disabled={!watchedEmployee}
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="final_amount"
            label="Proposed Final Salary"
            placeholder="e.g. 55,000"
            onChangeCapture={(e) => handleFinalAmountChange(e.target.value)}
            disabled={!watchedEmployee}
          />
        </Col>

        {/* 5. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={selectedCompany}
            label="Proposed Designation"
            placeholder="Select Designation..."
            disabled={!watchedEmployee}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={selectedCompany}
            label="Proposed Salary Structure"
            placeholder="Select Salary Structure..."
            disabled={!watchedEmployee}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={selectedCompany}
            resetFieldsOnChange={['final_department']}
            label="Proposed Working Location"
            placeholder="Select Location..."
            disabled={!watchedEmployee}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={salaryIncrementManagementApi.getUtils}
            companyId={selectedCompany}
            dependencies={{ locationId: selectedLocation }}
            disabled={!watchedEmployee || !selectedLocation}
            label="Proposed Department"
            placeholder="Select Department..."
            required
          />
        </Col>

        {/* 6. Effective Date */}
        <Col md={12}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From Date"
            placeholder="Select effective start date..."
            disabled={!watchedEmployee}
            required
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
