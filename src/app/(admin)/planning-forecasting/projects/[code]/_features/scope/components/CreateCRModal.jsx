'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { scopeApi } from '../utils/scopeApi';

const optNumStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const createChangeRequestSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  scope_baseline: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Scope baseline is required.'),
  change_type: z.string().optional().default('modification'),
  impact_schedule_days: optNumStr,
  impact_cost: optNumStr,
  description: z.string().optional().default(''),
  justification: z.string().optional().default(''),
});

export default function CreateCRModal({
  show,
  onHide,
  projectCode,
  changeTypeOptions = [],
  onSuccess,
}) {
  const [baselines, setBaselines] = useState([]);
  const [loadingBaselines, setLoadingBaselines] = useState(false);

  const form = useForm({
    resolver: zodResolver(createChangeRequestSchema),
    defaultValues: {
      title: '',
      scope_baseline: '',
      change_type: 'modification',
      impact_schedule_days: '',
      impact_cost: '',
      description: '',
      justification: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset({
      title: '',
      scope_baseline: '',
      change_type: changeTypeOptions[0]?.value || 'modification',
      impact_schedule_days: '',
      impact_cost: '',
      description: '',
      justification: '',
    });

    setLoadingBaselines(true);
    scopeApi
      .listBaselines(projectCode)
      .then((res) => {
        const list = res?.results || [];
        setBaselines(list);
        if (list.length > 0) {
          const activeBl = list.find((b) => b.is_current) || list[0];
          setValue('scope_baseline', String(activeBl.id));
        }
      })
      .catch((err) => showToast(err.message || 'Failed to load baselines.', 'danger'))
      .finally(() => setLoadingBaselines(false));
  }, [show, projectCode, changeTypeOptions, reset, setValue]);

  const baselineOptions = useMemo(
    () =>
      baselines.map((b) => ({
        value: String(b.id),
        label: `${b.version_code || 'No Code'} (${b.status}${b.is_current ? ' - Current' : ''})`,
      })),
    [baselines]
  );

  const onValidSubmit = async (data) => {
    try {
      await scopeApi.createCR({
        project: projectCode,
        scope_baseline: data.scope_baseline,
        title: data.title.trim(),
        change_type: data.change_type,
        impact_schedule_days:
          data.impact_schedule_days === '' ? null : Number(data.impact_schedule_days),
        impact_cost: data.impact_cost === '' ? null : Number(data.impact_cost),
        description: data.description,
        justification: data.justification,
      });
      showToast('Change request created successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to create CR.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Change Request"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Create"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput name="title" label="Title" required autoFocus />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="scope_baseline"
            label="Scope Baseline"
            options={baselineOptions}
            required
            showIcon={false}
            hidePlaceholderOption
            placeholder={loadingBaselines ? 'Loading baselines...' : 'Select baseline'}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="change_type"
            label="Change Type"
            options={changeTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="impact_schedule_days" label="Impact (schedule days)" />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="impact_cost" label="Impact (cost)" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="justification" label="Justification" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
