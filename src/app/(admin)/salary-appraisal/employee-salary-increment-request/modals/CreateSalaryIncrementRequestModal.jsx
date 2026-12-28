'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFDatePicker,
  formatCurrency,
  showToast,
  zodResolver,
} from '@/core';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { salaryIncrementRequestSchema } from '../config/form.config';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import FinalSalaryFields from '@/components/salary-appraisal/FinalSalaryFields';
import { calculateIncrement } from '@/components/salary-appraisal/incrementCalculation';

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
      final_amount: '',
      final_designation: '',
      final_salary_structure: '',
      final_working_location: '',
      final_department: '',
      effective_from: '',
    },
  });

  const { reset, watch } = form;
  const selectedLocation = watch('final_working_location');

  // The salary the API works the increment out on; it also covers hourly-paid employees
  const baseSalary = Number(currentSalaryData?.current_salary) || 0;
  const currentPlacement = currentSalaryData?.current_placement;
  const isProfileReady = Boolean(currentSalaryData) && !loadingCurrentSalary;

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
    setCurrentSalaryData(null);
    reset();
    employeeSalaryIncrementRequestApi
      .getCurrentSalary()
      .then((data) => {
        if (!isActive) return;
        setCurrentSalaryData(data);
        // Default the proposed placement to the employee's current one
        const placement = data?.current_placement;
        reset({
          final_amount: '',
          final_designation: placement?.designation?.id ? Number(placement.designation.id) : '',
          final_salary_structure: placement?.salary_structure?.id ? Number(placement.salary_structure.id) : '',
          final_working_location: placement?.working_location?.id ? Number(placement.working_location.id) : '',
          final_department: placement?.department?.id ? Number(placement.department.id) : '',
          effective_from: '',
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

  const watchedFinalAmount = watch('final_amount');
  const calculation = useMemo(
    () => calculateIncrement(baseSalary, watchedFinalAmount),
    [baseSalary, watchedFinalAmount]
  );

  const handleFormSubmit = (data) => {
    if (!calculation.isValid) {
      showToast(calculation.error || 'Enter a valid final salary.', 'warning');
      return;
    }
    const payload = {
      final_salary: calculation.finalSalary.toFixed(2),
      final_designation: Number(data.final_designation),
      final_salary_structure: Number(data.final_salary_structure),
      final_working_location: Number(data.final_working_location),
      final_department: Number(data.final_department),
      effective_from: data.effective_from,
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
      submitDisabled={submitting || !isProfileReady || Boolean(calculation.error)}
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

        {/* 2. Final Salary (the increment percentage is worked out from it) */}
        <FinalSalaryFields calculation={calculation} disabled={!isProfileReady} />

        {/* 3. Proposed Assignment Fields (Abstracted via Dropdown Registry) */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            companyId={resolvedCompanyId}
            initialOption={
              currentPlacement?.designation?.id
                ? {
                    value: String(currentPlacement.designation.id),
                    label: currentPlacement.designation.title,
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
              currentPlacement?.salary_structure?.id
                ? {
                    value: String(currentPlacement.salary_structure.id),
                    label: currentPlacement.salary_structure.structure_name,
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
              currentPlacement?.working_location?.id
                ? {
                    value: String(currentPlacement.working_location.id),
                    label: currentPlacement.working_location.name,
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
              currentPlacement?.department?.id &&
              String(selectedLocation) === String(currentPlacement?.working_location?.id ?? '')
                ? {
                    value: String(currentPlacement.department.id),
                    label: currentPlacement.department.name,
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
      </Row>
    </CrudModal>
  );
}
