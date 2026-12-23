'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { subcontractPackageApi } from '../../utils/subcontractApi';

const optionalRef = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

const requiredValue = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Package value is required' })
    .positive('Package value must be greater than 0')
);

export const createPackageSchema = z
  .object({
    project: z.string().trim().min(1, 'Project is required'),
    title: z.string().trim().min(1, 'Title is required'),
    execution_mode: z.string().default('subcontract'),
    subcontractor: optionalRef,
    package_value: requiredValue,
    retention_pct: optionalRef,
    advance_pct: optionalRef,
    advance_recovery_pct: optionalRef,
    is_back_to_back: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.execution_mode === 'subcontract' && !String(data.subcontractor ?? '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['subcontractor'],
        message: 'Subcontractor is required for subcontract packages',
      });
    }
  });

const EMPTY = {
  project: '',
  title: '',
  execution_mode: 'subcontract',
  subcontractor: '',
  package_value: '',
  retention_pct: '',
  advance_pct: '',
  advance_recovery_pct: '',
  is_back_to_back: false,
};

const pctOrZero = (v) => (v === '' || v == null ? 0 : Number(v));

const CreatePackageModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createPackageSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch } = form;
  const executionMode = watch('execution_mode') || 'subcontract';
  const modalCompanyId = show ? companyId : '';

  useEffect(() => {
    if (show) {
      reset(EMPTY);
    }
  }, [show, reset]);

  const handleValidatedSubmit = async (values) => {
    const isSubcontract = values.execution_mode === 'subcontract';
    setSubmitting(true);
    try {
      const created = await subcontractPackageApi.create({
        company: companyId,
        project: values.project,
        execution_mode: values.execution_mode,
        subcontractor: isSubcontract ? values.subcontractor : null,
        title: values.title.trim(),
        package_value: Number(values.package_value),
        retention_pct: pctOrZero(values.retention_pct),
        advance_pct: pctOrZero(values.advance_pct),
        advance_recovery_pct: pctOrZero(values.advance_recovery_pct),
        is_back_to_back: Boolean(values.is_back_to_back),
      });
      showToast('Package created.', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to create package.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Create"
      title="New Subcontract Package"
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDropdown
            name="project"
            type="construction_pkg_project"
            label="Project"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            valueKey="project_code"
            labelKey={(item) => `${item.project_name} (${item.project_code})`}
            placeholder="Select Project"
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="title"
            label="Title"
            placeholder="Enter package title"
            required
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="execution_mode"
            type="construction_pkg_execution_mode"
            label="Execution Mode"
            utilsApi={subcontractPackageApi.getUtils}
            isStatic
            responseKey="execution_mode"
            valueKey="id"
            labelKey="name"
            placeholder="Select Mode"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="subcontractor"
            type="construction_pkg_vendor"
            label="Subcontractor"
            utilsApi={subcontractPackageApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="vendor"
            valueKey="id"
            labelKey={(item) => {
              const name = item.supplier_name || item.name || '';
              const code = item.vendor_code || '';
              if (name && code) return `${name} - ${code}`;
              return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
            }}
            placeholder="Select subcontractor"
            disabled={executionMode !== 'subcontract'}
            showIcon={false}
            required={executionMode === 'subcontract'}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="package_value"
            label="Package Value"
            step="0.001"
            placeholder="0.000"
            required
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="retention_pct"
            label="Retention %"
            step="0.01"
            placeholder="0.00"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="advance_pct" label="Advance %" step="0.01" placeholder="0.00" />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="advance_recovery_pct"
            label="Adv. Recovery %"
            step="0.01"
            placeholder="0.00"
          />
        </Col>
        <Col md={12}>
          <RHFSwitch name="is_back_to_back" label="Back-to-back package" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CreatePackageModal;
