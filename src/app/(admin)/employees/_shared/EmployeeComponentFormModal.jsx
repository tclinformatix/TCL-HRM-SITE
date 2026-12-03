'use client';

import React, { useEffect } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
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

/**
 * Shared RHF + Zod modal for assigning/editing Employee Benefits and Employee Deductions.
 */
export default function EmployeeComponentFormModal({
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
  utilsApi,
  schema,
  buildPayload,
  typeField,
  dropdownType,
  typeLabel,
  typePlaceholder,
  typeColProps = {},
  createTitle,
  editTitle,
  createSubmitLabel,
  editSubmitLabel,
  amountLabel = 'Amount',
  bannerRoleLabel = 'Employee',
  activeSwitchLabel = 'Is Active',
  includeEmployeeOnEdit = false,
}) {
  const resolvedDefaultCompany = defaultCompany || preselectedCompany || '';

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      employee: '',
      [typeField]: '',
      amount: '',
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
      const detailsKey = `${typeField}_details`;
      const recType =
        record[typeField] !== undefined && record[typeField] !== null
          ? String(record[typeField])
          : record[detailsKey]?.id
          ? String(record[detailsKey].id)
          : '';

      reset({
        company: recCompany ? String(recCompany) : '',
        employee: record.employee ? String(record.employee) : '',
        [typeField]: recType,
        amount: record.amount !== undefined && record.amount !== null ? String(record.amount) : '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        remarks: record.remarks || '',
      });
    } else {
      reset({
        company: resolvedDefaultCompany ? String(resolvedDefaultCompany) : '',
        employee: '',
        [typeField]: '',
        amount: '',
        effective_from: todayDhaka(),
        effective_to: '',
        is_active: true,
        remarks: '',
      });
    }
  }, [show, isEdit, record, resolvedDefaultCompany, reset, typeField]);

  const handleValidSubmit = (values) => {
    const payload = buildPayload(values, { isEdit, record, includeEmployeeOnEdit });
    onSubmit(payload, form);
  };

  const emp = record?.employee_details || {};
  const employeeName = emp?.employee_full_name || record?.employee_full_name || '—';
  const employeeId = emp?.employee_id || record?.employee_code || record?.employee || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? editTitle : createTitle}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? editSubmitLabel : createSubmitLabel}
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <Col md={12}>
            <Card className="border bg-body-tertiary mb-1">
              <Card.Body className="p-3">
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
                  <div>
                    <div className="text-muted fs-11 text-uppercase fw-semibold">
                      {bannerRoleLabel}
                    </div>
                    <div className="fw-semibold text-body-emphasis fs-14">{employeeName}</div>
                    <div className="text-muted fs-12 font-monospace">ID: {employeeId}</div>
                  </div>
                  <div className="text-sm-end">
                    {emp.department && (
                      <div className="text-muted fs-12">
                        Dept: <span className="text-body-emphasis fw-medium">{emp.department}</span>
                      </div>
                    )}
                    {emp.designation && (
                      <div className="text-muted fs-12">
                        Designation: <span className="text-body-emphasis fw-medium">{emp.designation}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              label="Company"
              utilsApi={utilsApi}
              companies={companies}
              resetFieldsOnChange={['employee', typeField]}
              required
              col={12}
            />

            <Col md={12} {...subAnchor(guideId, 'field.employee')}>
              <RHFDropdown
                name="employee"
                type="employee"
                label="Employee"
                utilsApi={utilsApi}
                companyId={activeCompany}
                placeholder={activeCompany ? 'Search and select employee...' : 'Select company first...'}
                required
              />
            </Col>
          </>
        )}

        <Col md={6} {...typeColProps}>
          <RHFDropdown
            name={typeField}
            type={dropdownType}
            label={typeLabel}
            utilsApi={utilsApi}
            companyId={activeCompany}
            placeholder={typePlaceholder}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.amount')}>
          <RHFCurrencyInput
            name="amount"
            label={amountLabel}
            placeholder="0.00"
            min={0.01}
            required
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
            helperText="Leave blank for ongoing / open-ended assignment."
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.is_active')}>
          <RHFSwitch
            name="is_active"
            label={activeSwitchLabel}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            rows={2}
            placeholder="Additional notes or remarks..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
