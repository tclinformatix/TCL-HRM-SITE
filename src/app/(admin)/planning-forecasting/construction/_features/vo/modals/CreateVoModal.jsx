'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  ceilTo3Decimals,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { variationOrderApi } from '../../../utils/constructionApi';

const optionalRef = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

export const createVoSchema = z.object({
  project: z.string().trim().min(1, 'Project is required'),
  contract: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', 'Contract is required'),
  vo_no: z.string().optional().default(''),
  title: z.string().trim().min(1, 'Title is required'),
  vo_type: z.string().default('addition'),
  contract_value_impact: optionalRef,
  time_impact_days: optionalRef,
  scope_change_request: optionalRef,
  description: z.string().optional().default(''),
  justification: z.string().optional().default(''),
});

const VO_TYPE_CHOICES = [
  { value: 'addition', label: 'Addition' },
  { value: 'omission', label: 'Omission' },
  { value: 'rate_change', label: 'Rate Change' },
  { value: 'extra_item', label: 'Extra Item' },
];

const EMPTY = {
  project: '',
  contract: '',
  vo_no: '',
  title: '',
  vo_type: 'addition',
  contract_value_impact: '',
  time_impact_days: '',
  scope_change_request: '',
  description: '',
  justification: '',
};

const CreateVoModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createVoSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue } = form;
  const selectedProject = watch('project') || '';
  const selectedContract = watch('contract') || '';
  const selectedScopeCR = watch('scope_change_request') || '';

  const { options, fetchers, handleClearFilters } = useDependencyDropdowns(
    variationOrderApi.getUtils,
    {
      company: {
        value: companyId,
        queryParamKey: 'company_id',
      },
      project: {
        dependsOn: 'company',
        apiKey: 'project',
        responseKey: 'projects',
        queryParamKey: 'project_code',
        value: selectedProject,
        valueKey: 'project_code',
        labelKey: (p) => `${p.project_name} (${p.project_code})`,
      },
      contract: {
        dependsOn: 'company',
        apiKey: 'contract',
        queryParamKey: 'contract',
        value: selectedContract,
        valueKey: 'id',
        labelKey: (c) => `${c.contract_no} — ${c.title}`,
      },
      scope_change_request: {
        dependsOn: 'project',
        apiKey: 'scope_change_request',
        queryParamKey: 'project_code',
        value: selectedScopeCR,
        valueKey: 'id',
        labelKey: (cr) => `${cr.cr_number} — ${cr.title}`,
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

  const filteredContracts = useMemo(() => {
    const list = options.contract || [];
    if (selectedProject) {
      return list.filter((c) => String(c.project_code || c.project) === String(selectedProject));
    }
    return list;
  }, [options.contract, selectedProject]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        contract: values.contract,
        vo_no: values.vo_no?.trim() || undefined,
        title: values.title.trim(),
        description: values.description || '',
        justification: values.justification || '',
        vo_type: values.vo_type,
        contract_value_impact: values.contract_value_impact
          ? ceilTo3Decimals(values.contract_value_impact).toFixed(3)
          : '0.000',
        time_impact_days: values.time_impact_days ? Number(values.time_impact_days) : 0,
        scope_change_request: values.scope_change_request || null,
      };
      const created = await variationOrderApi.create(payload);
      showToast('Variation order created successfully.', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to create VO.',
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
      submitLabel="Create VO"
      title="New Variation Order"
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
              setValue('contract', '', { shouldValidate: false });
              setValue('scope_change_request', '', { shouldValidate: false });
            }}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="contract"
            label="Contract"
            options={filteredContracts}
            fetchOptions={fetchers.contract}
            placeholder={selectedProject ? 'Select contract' : 'Select a project first'}
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={!selectedProject}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="vo_no"
            label="VO Number"
            placeholder="Optional (auto-generated if empty)"
          />
        </Col>
        <Col md={6}>
          <RHFTextInput name="title" label="Title" placeholder="VO Title" required />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="vo_type"
            label="VO Type"
            options={VO_TYPE_CHOICES}
            placeholder="Select VO Type"
            showIcon={false}
            valueKey="value"
            labelKey="label"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="contract_value_impact"
            label="Value Impact (signed)"
            step="0.001"
            placeholder="e.g. 500000 or -200000"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="time_impact_days"
            label="Time Impact (days)"
            placeholder="e.g. 30"
          />
        </Col>
        <Col md={12}>
          <RHFSearchableDropdown
            name="scope_change_request"
            label="Scope Change Request"
            options={options.scope_change_request || []}
            fetchOptions={fetchers.scope_change_request}
            placeholder={
              selectedProject
                ? 'Select Scope Change Request (optional)'
                : 'Select a project first'
            }
            showIcon={false}
            valueKey="value"
            labelKey="label"
            disabled={!selectedProject}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            placeholder="Enter description"
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="justification"
            label="Justification"
            rows={2}
            placeholder="Enter justification"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CreateVoModal;
