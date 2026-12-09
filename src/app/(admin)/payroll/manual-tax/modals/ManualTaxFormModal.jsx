'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import {
  CrudModal,
  GlobalDropdown,
  RHFDropdown,
  RHFNumberInput,
  readEventValue,
  zodResolver,
} from '@/core';
import { manualTaxApi } from '../utils/manualTaxApi';
import {
  manualTaxCreateSchema,
  manualTaxEditSchema,
  toManualTaxPayload,
} from '../schemas/manualTaxSchema';

const getInitialValues = ({ isEdit, record, companyId }) => ({
  company: String(isEdit ? record?.company ?? '' : companyId ?? ''),
  employee: isEdit ? String(record?.employee ?? '') : '',
  amount: isEdit && record?.amount != null ? String(record.amount) : '',
});

export default function ManualTaxFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  companyId = '',
  submitting = false,
  guideId,
}) {
  const isEdit = mode === 'edit';

  const form = useForm({
    resolver: zodResolver(isEdit ? manualTaxEditSchema : manualTaxCreateSchema),
    mode: 'onChange',
    defaultValues: getInitialValues({ isEdit, record, companyId }),
  });

  const { control, reset, handleSubmit, watch, setValue } = form;
  const selectedCompany = watch('company');

  useEffect(() => {
    if (show) {
      reset(getInitialValues({ isEdit, record, companyId }));
    }
  }, [show, isEdit, record, companyId, reset]);

  const editEmployeeOptions = useMemo(() => {
    if (!isEdit || !record?.employee) return [];
    const label = record.employee_name
      ? `${record.employee} - ${record.employee_name}`
      : String(record.employee);
    return [{ value: String(record.employee), label }];
  }, [isEdit, record]);

  const handleFormSubmit = handleSubmit((values) => {
    const payload = toManualTaxPayload(values, mode);
    onSubmit(payload, form);
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Manual Tax' : 'Add Manual Tax'}
      size="md"
      onSubmit={handleFormSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Add Manual Tax'}
      submitting={submitting}
      guideId={guideId}
    >
      <Row className="g-3">
        {companies.length > 0 && (!isEdit || record?.company) && (
          <Col md={12}>
            <Controller
              name="company"
              control={control}
              render={({ field }) => (
                <GlobalDropdown
                  type="company"
                  options={companies}
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(readEventValue(val));
                    setValue('employee', '');
                  }}
                  label="Company"
                  placeholder="Select Company"
                  required
                  isClearable={false}
                  disabled={isEdit || Boolean(companyId)}
                  valueKey="id"
                  labelKey={(c) => c.name || c.company_name}
                />
              )}
            />
          </Col>
        )}

        {(!isEdit || record?.employee) && (
          <Col md={12}>
            <RHFDropdown
              name="employee"
              type="employee"
              control={control}
              label="Employee"
              required={!isEdit}
              placeholder="Select Employee"
              isClearable={false}
              disabled={isEdit || !selectedCompany}
              utilsApi={isEdit ? undefined : manualTaxApi.getUtils}
              companyId={selectedCompany}
              options={isEdit ? editEmployeeOptions : undefined}
            />
          </Col>
        )}

        <Col md={12}>
          <RHFNumberInput
            name="amount"
            control={control}
            label="Tax Amount"
            required
            step="0.01"
            min={0.01}
            placeholder="0.00"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
