'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextarea,
  zodResolver,
  guideAnchor,
} from '@/core';
import { overtimeTypeApi } from '../utils/overtimeTypeApi';
import {
  CALCULATION_TYPE_CHOICES,
  overtimeTypeSchema,
  buildOvertimeTypePayload,
} from '../config/form.config';

/**
 * CreateEditOvertimeTypeModal
 * Built with @/core CrudModal + RHF suite and autonomous RHFCompanyField.
 */
export default function CreateEditOvertimeTypeModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'overtime.type.form',
}) {
  const isEdit = Boolean(record);
  const searchParams = useSearchParams();

  const form = useForm({
    resolver: zodResolver(overtimeTypeSchema),
    defaultValues: {
      company: '',
      overtime_name: '',
      calculation_type: 'HOURLY',
      rate_multiplier: 1.5,
      is_active: true,
      description: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        company: record.company != null ? String(record.company) : '',
        overtime_name: record.overtime_name || '',
        calculation_type: record.calculation_type || 'HOURLY',
        rate_multiplier: record.rate_multiplier ?? 1.5,
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        description: record.description || '',
      });
    } else {
      const urlCompany = searchParams?.get('company_id') || searchParams?.get('company') || '';
      reset({
        company: urlCompany,
        overtime_name: '',
        calculation_type: 'HOURLY',
        rate_multiplier: 1.5,
        is_active: true,
        description: '',
      });
    }
  }, [show, isEdit, record, searchParams, reset]);

  const handleFormSubmit = (values) => {
    onSubmit?.(buildOvertimeTypePayload(values), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Overtime Type' : 'Add Overtime Type'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={12}
          isEdit={isEdit}
          record={record}
          companyName={record?.company_name}
          utilsApi={overtimeTypeApi.getUtils}
          required
          {...guideAnchor('overtime.type.form.field.company')}
        />

        <Col xs={12} {...guideAnchor('overtime.type.form.field.overtime_name')}>
          <RHFTextInput
            name="overtime_name"
            label="Overtime Name"
            placeholder="e.g. Regular Overtime"
            required
          />
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.type.form.field.calculation_type')}>
          <RHFDropdown
            name="calculation_type"
            label="Calculation Type"
            placeholder="Select Calculation Type"
            options={CALCULATION_TYPE_CHOICES}
            isClearable={false}
            required
          />
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.type.form.field.rate_multiplier')}>
          <RHFNumberInput
            name="rate_multiplier"
            label="Rate Multiplier"
            step={0.01}
            min={0.01}
            max={10}
            placeholder="e.g. 1.50"
            required
          />
        </Col>

        <Col xs={12} {...guideAnchor('overtime.type.form.field.is_active')}>
          <RHFSwitch name="is_active" label="Is Active" />
        </Col>

        <Col xs={12} {...guideAnchor('overtime.type.form.field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="Provide a brief description of this overtime type..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
