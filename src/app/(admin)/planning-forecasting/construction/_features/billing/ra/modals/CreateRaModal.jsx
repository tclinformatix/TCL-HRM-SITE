'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { raBillApi } from '../../../../utils/constructionApi';

const optionalRef = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

const requiredNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Gross work value is required' })
    .positive('Gross work value must be greater than 0')
);

export const createRaSchema = z.object({
  project: z.string().trim().min(1, 'Project is required'),
  package: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', 'Package is required'),
  work_order: optionalRef,
  subcontractor: optionalRef,
  gross_work_value: requiredNumber,
  period_from: z.string().optional().default(''),
  period_to: z.string().optional().default(''),
  escalation_amount: optionalRef,
  material_recovery_amount: optionalRef,
  ait_amount: optionalRef,
  vat_amount: optionalRef,
});

const EMPTY = {
  project: '',
  package: '',
  work_order: '',
  subcontractor: '',
  gross_work_value: '',
  period_from: '',
  period_to: '',
  escalation_amount: '',
  material_recovery_amount: '',
  ait_amount: '',
  vat_amount: '',
};

const CreateRaModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createRaSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue } = form;
  const projectCode = watch('project') || '';
  const packageId = watch('package') || '';
  const workOrderId = watch('work_order') || '';
  const subcontractorId = watch('subcontractor') || '';

  const { options, fetchers, handleClearFilters } = useDependencyDropdowns(
    raBillApi.getUtils,
    {
      company: {
        value: companyId,
        queryParamKey: 'company_id',
      },
      project: {
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        value: projectCode,
        valueKey: 'project_code',
        labelKey: 'project_name',
      },
      package: {
        dependsOn: 'project',
        apiKey: 'subcontractor_package',
        queryParamKey: 'subcontractor_package_id',
        value: packageId,
        valueKey: 'id',
        labelKey: (p) => `${p.package_no} — ${p.title || ''}`,
      },
      work_order: {
        dependsOn: 'project',
        optionalDependsOn: 'package',
        apiKey: 'work_order',
        value: workOrderId,
        valueKey: 'id',
        labelKey: 'wo_no',
      },
      subcontractor: {
        dependsOn: 'company',
        apiKey: 'vendor',
        value: subcontractorId,
        valueKey: 'id',
        labelKey: 'vendor_code',
      },
    },
    { syncUrl: false }
  );

  useEffect(() => {
    if (show) {
      reset(EMPTY);
      handleClearFilters();
    }
  }, [show, reset, handleClearFilters]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await raBillApi.create({
        package: values.package,
        work_order: values.work_order || null,
        subcontractor: values.subcontractor || null,
        gross_work_value: Number(values.gross_work_value),
        period_from: values.period_from || null,
        period_to: values.period_to || null,
        escalation_amount: values.escalation_amount ? Number(values.escalation_amount) : 0,
        material_recovery_amount: values.material_recovery_amount
          ? Number(values.material_recovery_amount)
          : 0,
        ait_amount: values.ait_amount ? Number(values.ait_amount) : 0,
        vat_amount: values.vat_amount ? Number(values.vat_amount) : 0,
      });
      showToast('RA bill created successfully.', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to create RA bill.',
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
      submitLabel="Create RA Bill"
      title="New Subcontractor RA Bill"
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="project"
            label="Project"
            options={options.project || []}
            fetchOptions={fetchers.project}
            placeholder="Select project"
            showIcon={false}
            valueKey="value"
            labelKey="label"
            onChange={() => {
              setValue('package', '', { shouldValidate: false });
              setValue('work_order', '', { shouldValidate: false });
            }}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="package"
            label="Package"
            options={options.package || []}
            fetchOptions={fetchers.package}
            placeholder={projectCode ? 'Select package' : 'Select project first'}
            showIcon={false}
            disabled={!projectCode}
            valueKey="value"
            labelKey="label"
            onChange={() => setValue('work_order', '', { shouldValidate: false })}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="work_order"
            label="Work Order"
            options={options.work_order || []}
            fetchOptions={fetchers.work_order}
            placeholder={projectCode ? 'Select work order' : 'Select project first'}
            showIcon={false}
            disabled={!projectCode}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="subcontractor"
            label="Subcontractor (override)"
            options={options.subcontractor || []}
            fetchOptions={fetchers.subcontractor}
            placeholder="Defaults to package's"
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="gross_work_value"
            label="Gross Work Value"
            step="0.001"
            placeholder="0.000"
            required
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="escalation_amount"
            label="Escalation"
            step="0.001"
            placeholder="0.000"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="material_recovery_amount"
            label="Material Recovery"
            step="0.001"
            placeholder="0.000"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="ait_amount"
            label="AIT (Withholding Tax)"
            step="0.001"
            placeholder="0.000"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="vat_amount" label="VAT" step="0.001" placeholder="0.000" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CreateRaModal;
