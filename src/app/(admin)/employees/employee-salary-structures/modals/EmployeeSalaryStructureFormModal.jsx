'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSwitch,
  RHFTextarea,
  zodResolver,
  subAnchor,
  todayDhaka,
} from '@/core';

import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import {
  createEmployeeSalaryStructureSchema,
  editEmployeeSalaryStructureSchema,
  buildEmployeeSalaryStructurePayload,
} from '../schemas/employeeSalaryStructureSchema';

export default function EmployeeSalaryStructureFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  preselectedCompany = '',
  companies = [],
  submitting = false,
  guideId,
}) {
  const resolvedDefaultCompany = defaultCompany || preselectedCompany || '';
  const schema = isEdit ? editEmployeeSalaryStructureSchema : createEmployeeSalaryStructureSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      employee: '',
      salary_structure: '',
      custom_base_salary: '',
      custom_hourly_rate: '',
      effective_from: todayDhaka(),
      effective_to: '',
      is_active: true,
      remarks: '',
    },
  });

  const { reset, watch } = form;
  const activeCompany =
    watch('company') ||
    (isEdit && record
      ? String(
          record.company_id ||
            record.company ||
            record.employee_details?.company_id ||
            resolvedDefaultCompany ||
            ''
        )
      : resolvedDefaultCompany);

  const effectiveFrom = watch('effective_from');

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      const recCompany =
        record.company_id ||
        record.company ||
        record.employee_details?.company_id ||
        resolvedDefaultCompany ||
        '';
      const recStruct =
        record.salary_structure !== undefined && record.salary_structure !== null
          ? String(record.salary_structure)
          : record.salary_structure_details?.id
          ? String(record.salary_structure_details.id)
          : '';

      reset({
        company: recCompany ? String(recCompany) : '',
        employee: record.employee ? String(record.employee) : '',
        salary_structure: recStruct,
        custom_base_salary:
          record.custom_base_salary !== null && record.custom_base_salary !== undefined
            ? String(record.custom_base_salary)
            : '',
        custom_hourly_rate:
          record.custom_hourly_rate !== null && record.custom_hourly_rate !== undefined
            ? String(record.custom_hourly_rate)
            : '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        remarks: record.remarks || '',
      });
    } else {
      reset({
        company: resolvedDefaultCompany ? String(resolvedDefaultCompany) : '',
        employee: '',
        salary_structure: '',
        custom_base_salary: '',
        custom_hourly_rate: '',
        effective_from: todayDhaka(),
        effective_to: '',
        is_active: true,
        remarks: '',
      });
    }
  }, [show, isEdit, record, resolvedDefaultCompany, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildEmployeeSalaryStructurePayload(values, { isEdit });
    onSubmit(payload, form);
  };

  const emp = record?.employee_details || {};
  const fullName = record?.employee_full_name || emp?.employee_full_name || record?.employee || 'Employee';
  const employeeId = record?.employee_code || emp?.employee_id || record?.employee || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Employee Salary Structure' : 'Assign Employee Salary Structure'}
      titleIcon={isEdit ? 'solar:pen-2-broken' : 'solar:wallet-money-broken'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Structure' : 'Assign Structure'}
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <Col md={12}>
            <div className="p-2 px-3 rounded bg-body-tertiary border d-flex align-items-center justify-content-between">
              <div>
                <span className="fw-semibold text-body-emphasis fs-13 d-block">{fullName}</span>
                <span className="text-muted fs-11 font-monospace">
                  ID: {employeeId}
                  {emp?.department ? ` • ${emp.department}` : ''}
                  {emp?.designation ? ` • ${emp.designation}` : ''}
                </span>
              </div>
              <span className="badge bg-secondary-subtle text-secondary fs-11">Employee Fixed</span>
            </div>
          </Col>
        ) : (
          <>
            <Col md={6} {...subAnchor(guideId, 'field.company')}>
              <RHFCompanyField
                name="company"
                label="Company"
                utilsApi={employeeSalaryStructureApi.getUtils}
                companies={companies}
                resetFieldsOnChange={['employee', 'salary_structure']}
                required
                wrapCol={false}
              />
            </Col>

            <Col md={6} {...subAnchor(guideId, 'field.employee')}>
              <RHFDropdown
                name="employee"
                type="employee"
                label="Employee"
                utilsApi={employeeSalaryStructureApi.getUtils}
                companyId={activeCompany}
                placeholder={activeCompany ? 'Select Employee...' : 'Select company first...'}
                required
              />
            </Col>
          </>
        )}

        <Col md={12} {...subAnchor(guideId, 'field.salary_structure')}>
          <RHFDropdown
            name="salary_structure"
            type="salary_structure_id"
            label="Salary Structure"
            utilsApi={employeeSalaryStructureApi.getUtils}
            companyId={activeCompany}
            placeholder={activeCompany ? 'Select Salary Structure...' : 'Select company first...'}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.custom_base_salary')}>
          <RHFCurrencyInput
            name="custom_base_salary"
            label="Custom Base Salary (Optional Override)"
            placeholder="Leave blank to use structure default"
            min={0}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.custom_hourly_rate')}>
          <RHFCurrencyInput
            name="custom_hourly_rate"
            label="Custom Hourly Rate (Optional Override)"
            placeholder="Leave blank to use structure default"
            min={0}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.effective_from')}>
          <RHFDatePicker
            name="effective_from"
            label="Effective From"
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.effective_to')}>
          <RHFDatePicker
            name="effective_to"
            label="Effective To (Optional)"
            min={effectiveFrom || undefined}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.active_assignment')}>
          <RHFSwitch
            name="is_active"
            label="Active Assignment"
            helperText="Sets this salary structure as currently active for the employee."
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            rows={3}
            placeholder="Enter any notes or promotion/transfer justification..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
