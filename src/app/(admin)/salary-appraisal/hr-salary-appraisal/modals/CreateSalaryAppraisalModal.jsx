'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Spinner, Alert, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSwitch,
  zodResolver,
  formatCurrency,
  showToast,
} from '@/core';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import { createSalaryAppraisalSchema } from '../config/form.config';
import {
  DEFAULT_ACTION_TYPE,
  ACTION_TYPE_OPTIONS,
  isDesignationAction,
  toActionTypeOptions,
} from '../utils/actionTypes';
import DocumentField from '@/components/salary-appraisal/DocumentField';
import { withDocument } from '@/components/salary-appraisal/supportingDocument';

export default function CreateSalaryAppraisalModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  actionTypeOptions: propActionTypeOptions,
  submitting = false,
  guideId,
}) {
  const [currentSalaryData, setCurrentSalaryData] = useState(null);
  const [loadedEmployeeId, setLoadedEmployeeId] = useState('');
  const [loadingCurrentSalary, setLoadingCurrentSalary] = useState(false);
  const [salaryFetchError, setSalaryFetchError] = useState('');
  const [actionTypeOptions, setActionTypeOptions] = useState(
    propActionTypeOptions || ACTION_TYPE_OPTIONS
  );

  // Initial option labels so prefilled placement dropdowns display labels before options load
  const [initialDesignation, setInitialDesignation] = useState(null);
  const [initialSalaryStructure, setInitialSalaryStructure] = useState(null);
  const [initialLocation, setInitialLocation] = useState(null);
  const [initialDepartment, setInitialDepartment] = useState(null);

  // Monotonic request ID for current salary fetches; older responses are ignored
  const salaryRequestIdRef = useRef(0);

  const form = useForm({
    resolver: zodResolver(createSalaryAppraisalSchema),
    defaultValues: {
      company: companyId ? String(companyId) : '',
      employee: '',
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

  const { reset, setValue, watch } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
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

  const applyPlacement = useCallback(
    (placement) => {
      const toOption = (obj, labelKey, fallback) =>
        obj?.id ? { value: String(obj.id), label: obj[labelKey] || `${fallback} #${obj.id}` } : null;

      const des = toOption(placement?.designation, 'title', 'Designation');
      const sal = toOption(placement?.salary_structure, 'structure_name', 'Structure');
      const loc = toOption(placement?.working_location, 'name', 'Location');
      const dept = toOption(placement?.department, 'name', 'Department');

      setInitialDesignation(des);
      setInitialSalaryStructure(sal);
      setInitialLocation(loc);
      setInitialDepartment(dept);

      setValue('final_designation', des ? Number(des.value) : '', { shouldValidate: Boolean(des) });
      setValue('final_salary_structure', sal ? Number(sal.value) : '', { shouldValidate: Boolean(sal) });
      setValue('final_working_location', loc ? Number(loc.value) : '', { shouldValidate: Boolean(loc) });
      setValue('final_department', dept ? Number(dept.value) : '', { shouldValidate: Boolean(dept) });
    },
    [setValue]
  );

  // Synchronize state on modal open and invalidate pending requests on close/reset
  useEffect(() => {
    salaryRequestIdRef.current += 1;
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    setLoadingCurrentSalary(false);
    setSalaryFetchError('');
    setInitialDesignation(null);
    setInitialSalaryStructure(null);
    setInitialLocation(null);
    setInitialDepartment(null);
    if (show) {
      reset({
        company: companyId ? String(companyId) : '',
        employee: '',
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
      });
    }
    return () => {
      salaryRequestIdRef.current += 1;
    };
  }, [show, companyId, reset]);

  const handleCompanyChange = () => {
    salaryRequestIdRef.current += 1;
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    setLoadingCurrentSalary(false);
    setSalaryFetchError('');
    applyPlacement(null);
    setValue('employee', '', { shouldValidate: false });
    setValue('final_salary', '', { shouldValidate: false });
    setValue('effective_from', '', { shouldValidate: false });
    setValue('effective_to', '', { shouldValidate: false });
  };

  // Fetch current salary & placement when employee is selected
  const handleEmployeeChange = (empVal) => {
    const empStr = empVal ? String(empVal) : '';
    const requestId = ++salaryRequestIdRef.current;

    setValue('employee', empStr, { shouldValidate: true });
    setCurrentSalaryData(null);
    setLoadedEmployeeId('');
    setSalaryFetchError('');
    setValue('final_salary', '', { shouldValidate: false });
    applyPlacement(null);

    if (!empStr) {
      setLoadingCurrentSalary(false);
      return;
    }

    setLoadingCurrentSalary(true);
    hrSalaryAppraisalApi
      .getCurrentSalary({
        employee_id: empStr,
        company_id: watchedCompany,
      })
      .then((data) => {
        if (salaryRequestIdRef.current !== requestId) return;
        setCurrentSalaryData(data);
        setLoadedEmployeeId(empStr);

        // Default the final salary to the current one; HR changes it only when salary moves
        const current = Number(
          data?.custom_base_salary ??
            data?.base_salary ??
            data?.salary_structure?.base_salary ??
            0
        );
        setValue('final_salary', current > 0 ? current.toFixed(2) : '', { shouldValidate: false });

        // Default final placement to the employee's current placement
        applyPlacement({
          designation: data?.current_placement?.designation || data?.designation,
          salary_structure: data?.current_placement?.salary_structure || data?.salary_structure,
          working_location: data?.current_placement?.working_location || data?.working_location,
          department: data?.current_placement?.department || data?.department,
        });
      })
      .catch((err) => {
        if (salaryRequestIdRef.current !== requestId) return;
        const msg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.message ||
          'Could not load current salary details for this employee.';
        showToast(msg, 'warning');
        setCurrentSalaryData(null);
        setLoadedEmployeeId('');
        setValue('final_salary', '', { shouldValidate: false });
        applyPlacement(null);
        setSalaryFetchError('Could not load current salary details for this employee.');
      })
      .finally(() => {
        if (salaryRequestIdRef.current === requestId) setLoadingCurrentSalary(false);
      });
  };

  // Derive change percentage & direction from final salary against current salary
  const calculation = useMemo(() => {
    const currentSalary = Number(
      currentSalaryData?.custom_base_salary ??
        currentSalaryData?.base_salary ??
        currentSalaryData?.salary_structure?.base_salary ??
        0
    );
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
  }, [currentSalaryData, watchedFinalSalary]);

  // Promotion / demotion must move the designation; a salary change must move the salary
  const currentDesignationObj =
    currentSalaryData?.current_placement?.designation || currentSalaryData?.designation;
  const currentDesignationId = currentDesignationObj?.id ? String(currentDesignationObj.id) : '';
  const designationAction = isDesignationAction(watchedActionType);
  const actionLabel = (
    actionTypeOptions.find((o) => o.value === watchedActionType)?.label || 'Action'
  ).toLowerCase();
  const designationUnchanged =
    Boolean(currentSalaryData) &&
    Boolean(currentDesignationId) &&
    String(watchedFinalDesignation || '') === currentDesignationId;
  const designationError =
    designationAction && designationUnchanged
      ? `Select a new designation for this ${actionLabel}.`
      : '';

  const salaryError = (() => {
    if (watchedFinalSalary === '' || watchedFinalSalary === undefined || !currentSalaryData) {
      return '';
    }
    if (calculation.direction === null) return 'Enter a valid final salary.';
    if (!designationAction && calculation.direction === 'no_change') {
      return 'Final salary must differ from the current salary for a salary change.';
    }
    return '';
  })();

  const isProfileLoadedForSelection = Boolean(
    watchedEmployee &&
      currentSalaryData &&
      !loadingCurrentSalary &&
      loadedEmployeeId === String(watchedEmployee)
  );

  const handleFormSubmit = (data) => {
    if (!isProfileLoadedForSelection || loadedEmployeeId !== String(data.employee || '')) {
      showToast('Please select an employee with valid salary details.', 'warning');
      return;
    }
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
      employee: String(data.employee),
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

  const currentDepartmentObj =
    currentSalaryData?.current_placement?.department || currentSalaryData?.department;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Promotion / Appraisal"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save as Draft"
      submitDisabled={Boolean(salaryError || designationError) || !isProfileLoadedForSelection}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Global Company Selector via RHFCompanyField */}
        <RHFCompanyField
          name="company"
          utilsApi={hrSalaryAppraisalApi.getUtils}
          onValueChange={handleCompanyChange}
          autoSelectSingle
          required
        />

        {/* 2. Employee Selector */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={watchedCompany}
            onValueChange={handleEmployeeChange}
            label="Employee"
            placeholder={watchedCompany ? 'Select Employee...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        {/* 3. Current Salary & Compensation Profile Banner */}
        {salaryFetchError && (
          <Col md={12}>
            <Alert variant="warning" className="py-2 fs-12 mb-0">
              {salaryFetchError}
            </Alert>
          </Col>
        )}

        {watchedEmployee && (loadingCurrentSalary || currentSalaryData) && (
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

              {currentSalaryData && (
                <Row className="g-2 text-body-emphasis fs-13">
                  <Col sm={6} md={currentDesignationObj || currentDepartmentObj ? 3 : 6}>
                    <span className="text-muted fs-11 d-block">Base Salary:</span>
                    <span className="fw-bold font-monospace text-primary fs-14">
                      {formatCurrency(calculation.currentSalary)}
                    </span>
                  </Col>
                  {(currentDesignationObj?.title || currentSalaryData?.employee_designation) && (
                    <Col sm={6} md={3}>
                      <span className="text-muted fs-11 d-block">Designation:</span>
                      <span className="fw-semibold">
                        {currentDesignationObj?.title || currentSalaryData?.employee_designation}
                      </span>
                    </Col>
                  )}
                  <Col sm={6} md={currentDesignationObj || currentDepartmentObj ? 3 : 6}>
                    <span className="text-muted fs-11 d-block">Structure:</span>
                    <span className="fw-semibold">
                      {currentSalaryData?.salary_structure?.structure_name ||
                        currentSalaryData?.structure_name ||
                        '—'}
                    </span>
                  </Col>
                  {(currentDepartmentObj?.name || currentSalaryData?.employee_department) && (
                    <Col sm={6} md={3}>
                      <span className="text-muted fs-11 d-block">Department:</span>
                      <span className="fw-semibold">
                        {currentDepartmentObj?.name || currentSalaryData?.employee_department}
                      </span>
                    </Col>
                  )}
                </Row>
              )}
            </div>
          </Col>
        )}

        {/* 4. Action Type & Final Salary */}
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
              ? 'Choose the new designation below. Keep the final salary as it is to leave the salary unchanged.'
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
            disabled={!currentSalaryData}
            required
          />
          {salaryError && <div className="text-danger fs-12 mt-1">{salaryError}</div>}
        </Col>

        {/* 5. Live Salary Projection Box */}
        {currentSalaryData && calculation.direction && (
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

        {/* 6. Proposed Placement Fields */}
        <Col md={6}>
          <RHFDropdown
            name="final_designation"
            type="designation"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={watchedCompany}
            initialOption={initialDesignation || undefined}
            label="Final Designation"
            placeholder={watchedCompany ? 'Select Designation...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
          {designationError && <div className="text-danger fs-12 mt-1">{designationError}</div>}
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_salary_structure"
            type="salary_structure"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={watchedCompany}
            initialOption={initialSalaryStructure || undefined}
            label="Final Salary Structure"
            placeholder={watchedCompany ? 'Select Salary Structure...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_working_location"
            type="location"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={watchedCompany}
            initialOption={initialLocation || undefined}
            resetFieldsOnChange={['final_department']}
            label="Final Working Location"
            placeholder={watchedCompany ? 'Select Location...' : 'Select Company first'}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="final_department"
            type="department"
            utilsApi={hrSalaryAppraisalApi.getUtils}
            companyId={watchedCompany}
            dependencies={{ locationId: selectedLocation }}
            initialOption={
              initialDepartment &&
              String(selectedLocation) === String(initialLocation?.value ?? '')
                ? initialDepartment
                : undefined
            }
            disabled={!watchedCompany || !selectedLocation}
            disabledPlaceholder={
              !watchedCompany ? 'Select Company first...' : 'Select Location first...'
            }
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

        <DocumentField />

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
