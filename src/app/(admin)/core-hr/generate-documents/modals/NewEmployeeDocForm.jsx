'use client';

import React, { useMemo } from 'react';
import { Alert, Badge, Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  AppButton,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import {
  NEW_EMPLOYEE_DOC_DEFAULTS,
  newEmployeeDocSchema,
} from '../schemas/generateDocumentsSchema';

const EMPTY_ARRAY = [];

const formatMoney = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : '0';
};

const findFirstErrorMessage = (errors) => {
  if (!errors || typeof errors !== 'object') return null;
  if (typeof errors.message === 'string' && errors.message) return errors.message;
  for (const key of Object.keys(errors)) {
    const found = findFirstErrorMessage(errors[key]);
    if (found) return found;
  }
  return null;
};

export default function NewEmployeeDocForm({
  formId = 'generate-new-employee-doc-form',
  companies = EMPTY_ARRAY,
  locations = EMPTY_ARRAY,
  departments = EMPTY_ARRAY,
  designations = EMPTY_ARRAY,
  dropdownError = null,
  onRetryDropdowns = null,
  employees = EMPTY_ARRAY,
  employeesError = null,
  onRetryEmployees = null,
  salaryStructures = EMPTY_ARRAY,
  salaryStructuresLoading = false,
  salaryStructuresError = null,
  onRetrySalaryStructures = null,
  submitting = false,
  onSubmit,
}) {
  const form = useForm({
    resolver: zodResolver(newEmployeeDocSchema),
    defaultValues: NEW_EMPLOYEE_DOC_DEFAULTS,
  });

  const { control, watch, setValue, handleSubmit } = form;

  const selectedCompany = String(watch('employee_company') || '');
  const selectedWorkingLocation = String(watch('employee_working_location') || '');
  const selectedSalaryStructureId = String(watch('salary_structure') || '');

  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: String(c.id), label: c.name })),
    [companies]
  );

  const locationOptions = useMemo(
    () =>
      locations
        .filter((loc) => String(loc.company ?? '') === selectedCompany)
        .map((loc) => ({
          value: String(loc.id),
          label: loc.location_type ? `${loc.name} - ${loc.location_type}` : loc.name,
        })),
    [locations, selectedCompany]
  );

  const departmentOptions = useMemo(
    () =>
      departments
        .filter((dept) => String(dept.location ?? '') === selectedWorkingLocation)
        .map((dept) => ({ value: String(dept.id), label: dept.name })),
    [departments, selectedWorkingLocation]
  );

  const designationOptions = useMemo(
    () =>
      designations
        .filter((d) => String(d.company ?? '') === selectedCompany)
        .map((d) => ({ value: String(d.id), label: d.title || d.name })),
    [designations, selectedCompany]
  );

  const reportsToOptions = useMemo(
    () =>
      employees
        .filter((emp) => String(emp.employee_company ?? '') === selectedCompany)
        .map((emp) => ({
          value: String(emp.employee_id),
          label: `${emp.employee_full_name} (${emp.employee_id})`,
        })),
    [employees, selectedCompany]
  );

  const salaryStructureOptions = useMemo(
    () =>
      salaryStructures.map((s) => ({
        value: String(s.id),
        label: `${s.structure_name} - ${s.company_name || ''} - ${s.base_salary} (Range: ${s.min_salary} - ${s.max_salary})`,
      })),
    [salaryStructures]
  );

  const selectedSalaryStructureDetails = useMemo(() => {
    if (!selectedSalaryStructureId) return null;
    return (
      salaryStructures.find((s) => String(s.id) === selectedSalaryStructureId) || null
    );
  }, [salaryStructures, selectedSalaryStructureId]);

  const handleInvalid = (errors) => {
    const firstMsg = findFirstErrorMessage(errors);
    if (firstMsg) {
      showToast(firstMsg, 'danger');
    }
  };

  return (
    <Form id={formId} onSubmit={handleSubmit(onSubmit, handleInvalid)} noValidate>
      <h6 className="mb-3">Basic Information</h6>
      <Row className="g-3 mb-4">
        <Col md={4}>
          <RHFTextInput
            control={control}
            name="employee_first_name"
            label="First Name"
            disabled={submitting}
            required
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            control={control}
            name="employee_middle_name"
            label="Middle Name"
            disabled={submitting}
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            control={control}
            name="employee_last_name"
            label="Last Name"
            disabled={submitting}
            required
          />
        </Col>
      </Row>

      <h6 className="mb-3">Contact Information</h6>
      <Row className="g-3 mb-4">
        <Col md={6}>
          <RHFTextInput
            control={control}
            name="employee_personal_phone_no"
            label="Personal Phone"
            disabled={submitting}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            control={control}
            name="employee_email"
            label="Email"
            type="email"
            disabled={submitting}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            control={control}
            name="employee_present_address"
            label="Present Address"
            rows={2}
            disabled={submitting}
          />
        </Col>
      </Row>

      <h6 className="mb-3">Company Information</h6>
      {dropdownError && (
        <Alert
          variant="danger"
          className="d-flex align-items-center justify-content-between gap-2 mb-3 py-2 fs-13"
        >
          <span>
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
            {dropdownError?.message ||
              'Failed to load company, location, department, and designation options.'}
          </span>
          {onRetryDropdowns && (
            <AppButton
              type="button"
              variant="outline-danger"
              size="sm"
              disabled={submitting}
              onClick={onRetryDropdowns}
            >
              Retry
            </AppButton>
          )}
        </Alert>
      )}
      <Row className="g-3 mb-4">
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="employee_company"
            label="Company"
            options={companyOptions}
            placeholder="Select Company..."
            disabled={submitting}
            renderInPortal
            required
            onChange={() => {
              setValue('employee_working_location', '');
              setValue('employee_appointment_location', '');
              setValue('employee_department', '');
              setValue('employee_designation', '');
              setValue('reports_to', '');
            }}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="employee_working_location"
            label="Working Location"
            options={locationOptions}
            placeholder={selectedCompany ? 'Select Location...' : 'Select Company First'}
            disabled={!selectedCompany || submitting}
            renderInPortal
            required
            onChange={() => {
              setValue('employee_department', '');
            }}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="employee_appointment_location"
            label="Appointment Location"
            options={locationOptions}
            placeholder={selectedCompany ? 'Select Location...' : 'Select Company First'}
            disabled={!selectedCompany || submitting}
            renderInPortal
            isClearable
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="employee_department"
            label="Department"
            options={departmentOptions}
            placeholder={selectedWorkingLocation ? 'Select Department...' : 'Select Location First'}
            disabled={!selectedWorkingLocation || submitting}
            renderInPortal
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="employee_designation"
            label="Designation"
            options={designationOptions}
            placeholder={selectedCompany ? 'Select Designation...' : 'Select Company First'}
            disabled={!selectedCompany || submitting}
            renderInPortal
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="reports_to"
            label="Reports To"
            options={reportsToOptions}
            placeholder={selectedCompany ? 'Select Employee...' : 'Select Company First'}
            disabled={!selectedCompany || submitting}
            icon="solar:user-broken"
            showIcon
            searchByBothKeys
            renderInPortal
            required
          />
          {employeesError && (
            <div className="d-flex align-items-center justify-content-between gap-2 text-danger fs-12 mt-1">
              <span>{employeesError?.message || 'Failed to load employees for Reports To.'}</span>
              {onRetryEmployees && (
                <AppButton
                  type="button"
                  variant="outline-danger"
                  size="sm"
                  disabled={submitting}
                  onClick={onRetryEmployees}
                >
                  Retry
                </AppButton>
              )}
            </div>
          )}
        </Col>
      </Row>

      <h6 className="mb-3">Employment Dates</h6>
      <Row className="g-3 mb-4">
        <Col md={6}>
          <RHFDatePicker
            control={control}
            name="employee_joining_date"
            label="Joining Date"
            disabled={submitting}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker
            control={control}
            name="employee_hiring_date"
            label="Hiring Date"
            helperText="Leave empty to use joining date"
            disabled={submitting}
          />
        </Col>
      </Row>

      <h6 className="mb-3">Salary Information</h6>
      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFSearchableDropdown
            control={control}
            name="salary_structure"
            label="Salary Structure"
            options={salaryStructureOptions}
            loading={salaryStructuresLoading}
            placeholder="Select Salary Structure..."
            disabled={submitting || salaryStructuresLoading}
            renderInPortal
            required
          />
          {salaryStructuresError && (
            <div className="d-flex align-items-center justify-content-between gap-2 text-danger fs-12 mt-1">
              <span>
                {salaryStructuresError?.message || 'Failed to load salary structures.'}
              </span>
              {onRetrySalaryStructures && (
                <AppButton
                  type="button"
                  variant="outline-danger"
                  size="sm"
                  disabled={submitting}
                  onClick={onRetrySalaryStructures}
                >
                  Retry
                </AppButton>
              )}
            </div>
          )}
        </Col>
        <Col md={6}>
          <RHFNumberInput
            control={control}
            name="custom_base_salary"
            label="Custom Base Salary"
            placeholder="Leave empty to use structure default"
            min={0}
            step="0.01"
            disabled={submitting}
          />
        </Col>
      </Row>

      {selectedSalaryStructureDetails && (
        <Alert variant="info" className="mb-4">
          <h6 className="alert-heading mb-2">
            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
            Salary Structure Details
          </h6>
          <Row className="g-2 fs-13">
            <Col md={6}>
              <div>
                <strong>Structure Name:</strong> {selectedSalaryStructureDetails.structure_name}
              </div>
              <div>
                <strong>Min Salary:</strong> ৳{formatMoney(selectedSalaryStructureDetails.min_salary)}
              </div>
            </Col>
            <Col md={6}>
              <div>
                <strong>Base Salary:</strong> ৳{formatMoney(selectedSalaryStructureDetails.base_salary)}
              </div>
              <div>
                <strong>Max Salary:</strong> ৳{formatMoney(selectedSalaryStructureDetails.max_salary)}
              </div>
            </Col>
          </Row>
          {selectedSalaryStructureDetails.description && (
            <div className="mt-2 fs-13">
              <strong>Description:</strong> {selectedSalaryStructureDetails.description}
            </div>
          )}
          {(selectedSalaryStructureDetails.allowances_count > 0 ||
            selectedSalaryStructureDetails.deductions_count > 0) && (
            <div className="mt-2 d-flex gap-2">
              {selectedSalaryStructureDetails.allowances_count > 0 && (
                <Badge bg="success">
                  {selectedSalaryStructureDetails.allowances_count} Allowance(s)
                </Badge>
              )}
              {selectedSalaryStructureDetails.deductions_count > 0 && (
                <Badge bg="warning">
                  {selectedSalaryStructureDetails.deductions_count} Deduction(s)
                </Badge>
              )}
            </div>
          )}
        </Alert>
      )}

      <h6 className="mb-3">Additional Benefits</h6>
      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFNumberInput
            control={control}
            name="mobile_bill"
            label="Mobile Bill"
            min={0}
            step="0.01"
            disabled={submitting}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            control={control}
            name="overtime"
            label="Overtime"
            placeholder="e.g., No overtime is considered"
            disabled={submitting}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            control={control}
            name="notes"
            label="Notes"
            rows={2}
            disabled={submitting}
          />
        </Col>
      </Row>
    </Form>
  );
}
