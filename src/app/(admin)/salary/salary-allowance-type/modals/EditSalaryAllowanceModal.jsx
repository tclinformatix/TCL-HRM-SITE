'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFCurrencyInput,
  RHFPercentInput,
  RHFTextarea,
  RHFSwitch,
  zodResolver,
} from '@/core';
import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import { editSalaryAllowanceSchema } from '../config/form.config';

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

export default function EditSalaryAllowanceModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(editSalaryAllowanceSchema),
    defaultValues: {
      allowance_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      is_taxable: true,
      is_mandatory: false,
      is_active: true,
      description: '',
    },
  });

  const { reset, watch } = form;
  const watchedCalcType = watch('calculation_type');

  useEffect(() => {
    if (show && record) {
      reset({
        allowance_name: record.allowance_name || '',
        calculation_type: record.calculation_type || 'FIXED',
        default_amount:
          record.default_amount !== undefined && record.default_amount !== null
            ? Number(record.default_amount)
            : '',
        is_taxable: record.is_taxable !== undefined ? Boolean(record.is_taxable) : true,
        is_mandatory: record.is_mandatory !== undefined ? Boolean(record.is_mandatory) : false,
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

  const handleSubmit = (values) => {
    if (!record?.id) return;

    const payload = {
      allowance_name: values.allowance_name,
      calculation_type: values.calculation_type,
      default_amount: String(values.default_amount),
      is_taxable: Boolean(values.is_taxable),
      is_mandatory: Boolean(values.is_mandatory),
      is_active: Boolean(values.is_active),
      description: values.description || '',
    };

    onSubmit?.(payload, form);
  };

  const isPercentage = watchedCalcType === 'PERCENTAGE';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={record?.allowance_name ? `Edit Allowance: ${record.allowance_name}` : 'Edit Salary Allowance'}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Read-only Company Context Banner */}
        <RHFCompanyField
          name="company"
          record={record}
          isEdit={true}
          utilsApi={salaryAllowanceApi.getUtils}
        />

        {/* Read-only Allowance Code Info Banner */}
        {record?.allowance_code && (
          <Col md={12}>
            <div className="p-2 px-3 rounded bg-body-tertiary border d-flex align-items-center justify-content-between">
              <span className="text-muted fs-12">System Allowance Code</span>
              <span className="font-monospace fw-semibold fs-13 text-body-emphasis">{record.allowance_code}</span>
            </div>
          </Col>
        )}

        <Col md={12}>
          <RHFTextInput
            name="allowance_name"
            label="Allowance Name"
            placeholder="e.g. Medical Allowance, House Rent"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="calculation_type"
            label="Calculation Type"
            options={CALCULATION_TYPES}
            required
          />
        </Col>

        <Col md={6}>
          {isPercentage ? (
            <RHFPercentInput
              name="default_amount"
              label="Default Percentage"
              placeholder="e.g. 15.00"
              required
            />
          ) : (
            <RHFCurrencyInput
              name="default_amount"
              label="Default Amount (৳)"
              placeholder="0.00"
              required
            />
          )}
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_taxable"
            label="Taxable Allowance"
            description="Subject to income tax"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_mandatory"
            label="Mandatory"
            description="Applies to all employees"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            description="Available for assignment"
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description & Guidelines"
            rows={3}
            placeholder="Enter allowance description or policy notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
