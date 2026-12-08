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
  RHFSwitch,
  RHFTextInput,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { contractApi } from '../../../utils/constructionApi';

const optionalRef = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

const requiredValue = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Contract value is required' })
    .positive('Contract value must be greater than 0')
);

export const createContractSchema = z.object({
  project: z.string().trim().min(1, 'Project is required'),
  title: z.string().trim().min(1, 'Title is required'),
  customer: optionalRef,
  client_name: z.string().optional().default(''),
  client_ref: z.string().optional().default(''),
  contract_type: z.string().optional().default(''),
  contract_value: requiredValue,
  currency: optionalRef,
  cost_center: optionalRef,
  retention_pct: optionalRef,
  retention_cap_pct: optionalRef,
  mobilization_advance_pct: optionalRef,
  advance_recovery_pct: optionalRef,
  defect_liability_days: optionalRef,
  start_date: z.string().optional().default(''),
  completion_date: z.string().optional().default(''),
  has_escalation: z.boolean().default(false),
  escalation_formula: z.string().optional().default(''),
});

const EMPTY = {
  project: '',
  title: '',
  customer: '',
  client_name: '',
  client_ref: '',
  contract_type: '',
  contract_value: '',
  currency: '',
  cost_center: '',
  retention_pct: '',
  retention_cap_pct: '',
  mobilization_advance_pct: '',
  advance_recovery_pct: '',
  defect_liability_days: '',
  start_date: '',
  completion_date: '',
  has_escalation: false,
  escalation_formula: '',
};

const num = (v) => (v === '' || v == null ? null : Number(v));

const CreateContractModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createContractSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue, getValues } = form;
  const projectVal = watch('project') || '';
  const currencyVal = watch('currency') || '';
  const costCenterVal = watch('cost_center') || '';
  const customerVal = watch('customer') || '';
  const hasEscalation = watch('has_escalation');

  const { options, fetchers } = useDependencyDropdowns(
    contractApi.getUtils,
    {
      company: {
        value: show ? companyId || '' : '',
        queryParamKey: 'company_id',
      },
      project: {
        value: projectVal,
        dependsOn: 'company',
        apiKey: 'project',
        queryParamKey: 'project_code',
        responseKey: 'projects',
        searchParam: 'project_search',
        pageParam: 'projects_page',
        label: 'Project',
        valueKey: 'project_code',
        labelKey: (item) => `${item.project_name} (${item.project_code})`,
      },
      currency: {
        value: currencyVal,
        dependsOn: 'company',
        apiKey: 'currency',
        queryParamKey: 'currency_id',
        responseKey: 'currency',
        searchParam: 'currency_search',
        pageParam: 'currency_page',
        label: 'Currency',
        valueKey: 'id',
        labelKey: 'name',
      },
      cost_center: {
        value: costCenterVal,
        dependsOn: 'company',
        apiKey: 'cost_center',
        queryParamKey: 'cost_center_id',
        responseKey: 'cost_center',
        searchParam: 'cost_center_search',
        pageParam: 'cost_center_page',
        label: 'Cost Center',
        valueKey: 'id',
        labelKey: 'cost_center_name',
      },
      contract_type: {
        apiKey: 'static',
        responseKey: 'contract_typer_choice',
        queryParamKey: 'contract_type',
        label: 'Contract Type',
        valueKey: 'id',
        labelKey: 'name',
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
    setSubmitting(true);

    let escalationFormula = null;
    if (values.has_escalation && values.escalation_formula) {
      try {
        escalationFormula = JSON.parse(values.escalation_formula);
      } catch {
        escalationFormula = { formula: values.escalation_formula };
      }
    }

    try {
      const created = await contractApi.create({
        project: values.project,
        title: values.title.trim(),
        client_name: values.client_name || '',
        client_ref: values.client_ref || '',
        customer: values.customer || null,
        contract_type: values.contract_type,
        contract_value: ceilTo3Decimals(values.contract_value).toFixed(3),
        currency: values.currency || null,
        cost_center: values.cost_center || null,
        retention_pct: values.retention_pct
          ? ceilTo3Decimals(values.retention_pct).toFixed(3)
          : null,
        retention_cap_pct: values.retention_cap_pct
          ? ceilTo3Decimals(values.retention_cap_pct).toFixed(3)
          : null,
        mobilization_advance_pct: values.mobilization_advance_pct
          ? ceilTo3Decimals(values.mobilization_advance_pct).toFixed(3)
          : null,
        advance_recovery_pct: values.advance_recovery_pct
          ? ceilTo3Decimals(values.advance_recovery_pct).toFixed(3)
          : null,
        has_escalation: Boolean(values.has_escalation),
        escalation_formula: escalationFormula,
        defect_liability_days: num(values.defect_liability_days),
        start_date: values.start_date || null,
        completion_date: values.completion_date || null,
      });
      showToast('Contract created.', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to create contract.',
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
      title="New Contract"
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
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="title"
            label="Title"
            placeholder="Enter contract title"
            required
          />
        </Col>

        <Col md={4}>
          <CustomerPicker
            companyId={companyId}
            value={customerVal}
            onChange={(id, customer) => {
              setValue('customer', id ?? '', { shouldDirty: true });
              if (!getValues('client_name') && customer?.customer_name) {
                setValue('client_name', customer.customer_name, { shouldDirty: true });
              }
            }}
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="client_name"
            label="Client Name"
            placeholder="Enter client name"
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="client_ref"
            label="Client Ref"
            placeholder="Enter client reference ID"
          />
        </Col>

        <Col md={4}>
          <RHFSearchableDropdown
            name="contract_type"
            label="Contract Type"
            options={options.contract_type || []}
            placeholder="Select contract type"
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="contract_value"
            label="Contract Value"
            step="0.001"
            placeholder="Enter contract value"
            required
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="currency"
            label="Currency"
            options={options.currency || []}
            fetchOptions={fetchers.currency}
            placeholder="Select currency"
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>

        <Col md={4}>
          <RHFSearchableDropdown
            name="cost_center"
            label="Cost Center (GL tag)"
            options={options.cost_center || []}
            fetchOptions={fetchers.cost_center}
            placeholder="Select cost center"
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="retention_pct"
            label="Retention %"
            step="0.01"
            placeholder="e.g. 10.00"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="retention_cap_pct"
            label="Retention Cap %"
            step="0.01"
            placeholder="e.g. 5.00"
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput
            name="mobilization_advance_pct"
            label="Advance %"
            step="0.01"
            placeholder="e.g. 10.00"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="advance_recovery_pct"
            label="Advance Recovery %"
            step="0.01"
            placeholder="e.g. 20.00"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="defect_liability_days"
            label="DLP (days)"
            placeholder="e.g. 365"
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker name="start_date" label="Start Date" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="completion_date" label="Completion Date" />
        </Col>

        <Col md={12}>
          <RHFSwitch name="has_escalation" label="Has price escalation" />
        </Col>

        {hasEscalation && (
          <Col md={12}>
            <RHFTextInput
              name="escalation_formula"
              label="Escalation Formula"
              placeholder="e.g. 0.4*(M1/M0)+0.6"
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default CreateContractModal;
