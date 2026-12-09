'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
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
  const modalCompanyId = show ? companyId : '';

  useEffect(() => {
    if (show) {
      reset(EMPTY);
    }
  }, [show, reset]);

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
          <RHFDropdown
            name="project"
            type="construction_ra_project"
            label="Project"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="project"
            valueKey="project_code"
            labelKey="project_name"
            placeholder="Select project"
            showIcon={false}
            onValueChange={() => {
              setValue('package', '', { shouldValidate: false });
              setValue('work_order', '', { shouldValidate: false });
            }}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="package"
            type="construction_ra_package"
            label="Package"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="subcontractor_package"
            dependencies={{ project_code: projectCode }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey={(p) => `${p.package_no} — ${p.title || ''}`}
            placeholder="Select package"
            disabledPlaceholder="Select project first"
            showIcon={false}
            onValueChange={() => setValue('work_order', '', { shouldValidate: false })}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="work_order"
            type="construction_ra_work_order"
            label="Work Order"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="work_order"
            dependencies={{ project_code: projectCode, subcontractor_package_id: packageId }}
            requiredDependencies={['project_code']}
            valueKey="id"
            labelKey="wo_no"
            placeholder="Select work order"
            disabledPlaceholder="Select project first"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="subcontractor"
            type="construction_ra_vendor"
            label="Subcontractor (override)"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="vendor"
            valueKey="id"
            labelKey="vendor_code"
            placeholder="Defaults to package's"
            showIcon={false}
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
