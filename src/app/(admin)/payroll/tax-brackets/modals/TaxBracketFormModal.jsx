'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import {
  CrudModal,
  GlobalDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFDatePicker,
  RHFSwitch,
  RHFDropdown,
  readEventValue,
  zodResolver,
} from '@/core';
import { taxBracketSchema, toTaxBracketPayload } from '../schemas/taxBracketSchema';

const DEFAULT_GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const getInitialValues = ({ isEdit, record, companyId }) => ({
  company: String(isEdit ? record?.company ?? '' : companyId ?? ''),
  gender: isEdit ? record?.gender || '' : '',
  bracket_name: isEdit ? record?.bracket_name || '' : '',
  min_amount: isEdit ? String(record?.min_amount ?? '0.00') : '0.00',
  max_amount:
    isEdit && record?.max_amount !== null && record?.max_amount !== undefined
      ? String(record.max_amount)
      : '',
  tax_rate: isEdit ? String(record?.tax_rate ?? '') : '',
  effective_from: isEdit ? record?.effective_from || '' : '',
  effective_to: isEdit ? record?.effective_to || '' : '',
  is_active: isEdit ? Boolean(record?.is_active ?? true) : true,
});

export default function TaxBracketFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  companyId = '',
  genderOptions = DEFAULT_GENDER_OPTIONS,
  submitting = false,
  guideId,
}) {
  const isEdit = mode === 'edit';

  const resolvedGenderOptions = useMemo(
    () => (Array.isArray(genderOptions) && genderOptions.length > 0 ? genderOptions : DEFAULT_GENDER_OPTIONS),
    [genderOptions]
  );

  const form = useForm({
    resolver: zodResolver(taxBracketSchema),
    mode: 'onChange',
    defaultValues: getInitialValues({ isEdit, record, companyId }),
  });

  const { control, reset, handleSubmit, watch } = form;
  const effectiveFrom = watch('effective_from');

  useEffect(() => {
    if (show) {
      reset(getInitialValues({ isEdit, record, companyId }));
    }
  }, [show, isEdit, record, companyId, reset]);

  const handleFormSubmit = handleSubmit((values) => {
    const payload = toTaxBracketPayload(values, record);
    onSubmit(payload, form);
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Tax Bracket' : 'Create Tax Bracket'}
      size="md"
      onSubmit={handleFormSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Tax Bracket'}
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
                  onChange={(val) => field.onChange(readEventValue(val))}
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

        <Col md={6}>
          <RHFDropdown
            name="gender"
            control={control}
            label="Gender"
            required={!isEdit}
            options={resolvedGenderOptions}
            placeholder="Select Gender"
            isClearable={false}
            disabled={isEdit}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="bracket_name"
            control={control}
            label="Bracket Name"
            required
            placeholder="e.g. Next 100000"
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="min_amount"
            control={control}
            label="Min Amount"
            required
            step="0.01"
            min={0}
            placeholder="0.00"
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="max_amount"
            control={control}
            label="Max Amount"
            helpText="Leave empty for unlimited"
            step="0.01"
            min={0}
            placeholder="e.g. 100000.00"
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="tax_rate"
            control={control}
            label="Tax Rate (%)"
            required
            step="0.01"
            min={0}
            max={100}
            placeholder="e.g. 12.50"
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="effective_from"
            control={control}
            label="Effective From"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="effective_to"
            control={control}
            label="Effective To"
            min={effectiveFrom || undefined}
          />
        </Col>

        <Col md={6} className="d-flex align-items-end pb-2">
          <RHFSwitch
            name="is_active"
            control={control}
            label="Is Active"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
