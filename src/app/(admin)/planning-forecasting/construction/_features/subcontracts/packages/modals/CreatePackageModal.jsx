'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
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

const num = (v) => (v === '' || v == null ? null : Number(v));

const CreatePackageModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createPackageSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch } = form;
  const executionMode = watch('execution_mode') || 'subcontract';

  const { options, fetchers, hasMoreMap, nextUrlMap } = useDependencyDropdowns(
    subcontractPackageApi.getUtils,
    {
      company: {
        value: show ? companyId : '',
        queryParamKey: 'company_id',
      },
      project: {
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      execution_mode: {
        dependsOn: 'company',
        apiKey: 'static',
        responseKey: 'execution_mode',
      },
      subcontractor: {
        dependsOn: 'company',
        apiKey: 'vendor',
        queryParamKey: 'company_id',
        valueKey: 'id',
        labelKey: (item) => {
          const name = item.supplier_name || item.name || '';
          const code = item.vendor_code || '';
          if (name && code) return `${name} - ${code}`;
          return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`;
        },
      },
    },
    { syncUrl: false }
  );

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
        retention_pct: num(values.retention_pct),
        advance_pct: num(values.advance_pct),
        advance_recovery_pct: num(values.advance_recovery_pct),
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
          <RHFSearchableDropdown
            name="project"
            label="Project"
            options={options.project || []}
            fetchOptions={fetchers.project}
            hasMore={hasMoreMap.project}
            nextUrl={nextUrlMap.project}
            placeholder="Select Project"
            showIcon={false}
            valueKey="value"
            labelKey="label"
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
          <RHFSearchableDropdown
            name="execution_mode"
            label="Execution Mode"
            options={options.execution_mode || []}
            placeholder="Select Mode"
            showIcon={false}
            valueKey="id"
            labelKey="name"
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="subcontractor"
            label="Subcontractor"
            options={options.subcontractor || []}
            fetchOptions={fetchers.subcontractor}
            hasMore={hasMoreMap.subcontractor}
            nextUrl={nextUrlMap.subcontractor}
            placeholder="Select subcontractor"
            disabled={executionMode !== 'subcontract'}
            showIcon={false}
            valueKey="value"
            labelKey="label"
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
