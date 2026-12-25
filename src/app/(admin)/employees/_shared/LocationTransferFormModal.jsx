'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
  subAnchor,
  todayDhaka,
} from '@/core';

/**
 * Shared RHF + Zod form modal for Working Location Transfer (HR Management & Self-Service).
 */
export default function LocationTransferFormModal({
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
  requireEmployee = false,
  allowCompanyChangeOnEdit = false,
  minTodayOnCreate = false,
  title,
  submitLabel,
  companyGuideProps = {},
  reasonPlaceholder = 'Enter transfer reason and justification...',
}) {
  const resolvedDefaultCompany =
    defaultCompany ||
    preselectedCompany ||
    (companies?.length > 0 ? String(companies[0].id) : '');

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      ...(requireEmployee ? { employee: '' } : {}),
      transferred_location: '',
      transfer_date: todayDhaka(),
      reason: '',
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

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      const recCompany =
        record.company_id ||
        record.company ||
        record.employee_details?.company_id ||
        resolvedDefaultCompany ||
        '';
      const recLocation =
        record.transferred_location !== undefined && record.transferred_location !== null
          ? String(record.transferred_location)
          : record.transferred_location_details?.id
          ? String(record.transferred_location_details.id)
          : '';

      reset({
        company: recCompany ? String(recCompany) : '',
        ...(requireEmployee ? { employee: record.employee ? String(record.employee) : '' } : {}),
        transferred_location: recLocation,
        transfer_date: record.transfer_date || '',
        reason: record.reason || '',
      });
    } else {
      reset({
        company: resolvedDefaultCompany ? String(resolvedDefaultCompany) : '',
        ...(requireEmployee ? { employee: '' } : {}),
        transferred_location: '',
        transfer_date: todayDhaka(),
        reason: '',
      });
    }
  }, [show, isEdit, record, resolvedDefaultCompany, requireEmployee, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildPayload(values, { isEdit });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={submitLabel}
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit && (record?.employee_details || record?.current_location_details) && (
          <Col md={12}>
            <div className="p-2 px-3 border rounded bg-body-tertiary d-flex flex-column gap-1">
              {requireEmployee && record?.employee_details && (
                <div className="d-flex justify-content-between align-items-center">
                  <span className="fs-12 text-muted fw-semibold">Employee:</span>
                  <span className="fs-12 fw-medium text-body-emphasis font-monospace">
                    {record.employee_details.employee_full_name} ({record.employee_details.employee_id})
                  </span>
                </div>
              )}
              {record?.current_location_details && (
                <div className="d-flex justify-content-between align-items-center">
                  <span className="fs-12 text-muted fw-semibold">Current Location:</span>
                  <span className="fs-12 fw-medium text-body-emphasis font-monospace">
                    {record.current_location_details.name}
                    {record.current_location_details.location_code
                      ? ` (${record.current_location_details.location_code})`
                      : ''}
                  </span>
                </div>
              )}
            </div>
          </Col>
        )}

        {(!isEdit || allowCompanyChangeOnEdit) && (
          <RHFCompanyField
            name="company"
            label={allowCompanyChangeOnEdit ? 'Target Company' : 'Company'}
            isEdit={isEdit && !allowCompanyChangeOnEdit}
            utilsApi={utilsApi}
            companies={companies}
            resetFieldsOnChange={
              requireEmployee ? ['employee', 'transferred_location'] : ['transferred_location']
            }
            required
            col={12}
            {...companyGuideProps}
          />
        )}

        {!isEdit && requireEmployee && (
          <Col md={12} {...subAnchor(guideId, 'field.target_employee')}>
            <RHFDropdown
              name="employee"
              type="employee"
              label="Target Employee"
              utilsApi={utilsApi}
              companyId={activeCompany}
              placeholder={activeCompany ? 'Search & select employee...' : 'Select company first...'}
              required
            />
          </Col>
        )}

        <Col md={8} {...subAnchor(guideId, 'field.destination_working_location')}>
          <RHFDropdown
            name="transferred_location"
            type="transferred_location"
            label="Destination Working Location"
            utilsApi={utilsApi}
            companyId={activeCompany}
            placeholder={activeCompany ? 'Select destination location...' : 'Select company first...'}
            required
          />
        </Col>

        <Col md={4} {...subAnchor(guideId, 'field.transfer_date')}>
          <RHFDatePicker
            name="transfer_date"
            label="Transfer Date"
            min={!isEdit && minTodayOnCreate ? todayDhaka() : undefined}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.transfer_reason_justification')}>
          <RHFTextarea
            name="reason"
            label="Transfer Reason & Justification"
            rows={3}
            placeholder={reasonPlaceholder}
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
