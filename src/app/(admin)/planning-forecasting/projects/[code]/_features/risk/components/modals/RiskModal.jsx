'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { riskApi } from '../../utils/riskApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const riskRegisterSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required.'),
    risk_type: z.string().optional().default('threat'),
    description: z.string().optional().default(''),
    probability_level: optStr.transform((v) => v || '3'),
    impact_level: optStr.transform((v) => v || '3'),
    status: z.string().optional().default('identified'),
    response_strategy: optStr,
    schedule_impact_days: optStr,
    cost_impact_amount: optStr,
    category: optStr,
    owner: optStr,
    project_schedule: optStr,
    schedule_task: optStr,
    cause: z.string().optional().default(''),
    effect: z.string().optional().default(''),
    impact_areas: z.array(z.string()).optional().default([]),
    identified_by: optStr,
    identified_date: optStr,
    review_date: optStr,
    next_review_date: optStr,
    residual_probability_level: optStr,
    residual_impact_level: optStr,
    acceptance_justification: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.response_strategy === 'accept' && !data.acceptance_justification?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['acceptance_justification'],
        message: 'Acceptance justification is required when response strategy is Accept.',
      });
    }
  });

const IMPACT_AREAS = ['schedule', 'cost', 'quality', 'safety', 'reputation'];

export default function RiskModal({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  threatTypeOptions = [],
  responseStrategyOptions = [],
  riskStatusOptions = [],
  probabilityLevelOptions = [],
  impactLevelOptions = [],
  riskCategoryOptions = [],
  employeeOptions = [],
  projectScheduleOptions = [],
  scheduleTaskOptions = [],
  setScheduleId,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(riskRegisterSchema),
    defaultValues: {
      title: '',
      risk_type: 'threat',
      description: '',
      probability_level: '3',
      impact_level: '3',
      status: 'identified',
      response_strategy: '',
      schedule_impact_days: '',
      cost_impact_amount: '',
      category: '',
      owner: '',
      project_schedule: '',
      schedule_task: '',
      cause: '',
      effect: '',
      impact_areas: [],
      identified_by: '',
      identified_date: '',
      review_date: '',
      next_review_date: '',
      residual_probability_level: '',
      residual_impact_level: '',
      acceptance_justification: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const projectScheduleVal = useWatch({ control, name: 'project_schedule' }) || '';
  const responseStrategy = useWatch({ control, name: 'response_strategy' }) || '';
  const impactAreas = useWatch({ control, name: 'impact_areas' }) || [];

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    const scheduleVal = record?.project_schedule ? String(record.project_schedule) : '';
    setScheduleId?.(scheduleVal);
    reset({
      title: record?.title || '',
      risk_type: record?.risk_type || 'threat',
      description: record?.description || '',
      probability_level: String(record?.probability_level || 3),
      impact_level: String(record?.impact_level || 3),
      status: record?.status || 'identified',
      response_strategy: record?.response_strategy || '',
      schedule_impact_days:
        record?.schedule_impact_days != null ? String(record.schedule_impact_days) : '',
      cost_impact_amount:
        record?.cost_impact_amount != null ? String(record.cost_impact_amount) : '',
      category: record?.category ? String(record.category) : '',
      owner: record?.owner ? String(record.owner) : '',
      project_schedule: scheduleVal,
      schedule_task: record?.schedule_task ? String(record.schedule_task) : '',
      cause: record?.cause || '',
      effect: record?.effect || '',
      impact_areas: Array.isArray(record?.impact_areas)
        ? record.impact_areas
        : typeof record?.impact_areas === 'object' && record?.impact_areas !== null
          ? Object.keys(record.impact_areas)
          : [],
      identified_by: record?.identified_by ? String(record.identified_by) : '',
      identified_date: record?.identified_date || '',
      review_date: record?.review_date || '',
      next_review_date: record?.next_review_date || '',
      residual_probability_level: record?.residual_probability_level
        ? String(record.residual_probability_level)
        : '',
      residual_impact_level: record?.residual_impact_level
        ? String(record.residual_impact_level)
        : '',
      acceptance_justification: record?.acceptance_justification || '',
    });
  }, [show, record, setScheduleId, reset]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        title: data.title.trim(),
        risk_type: data.risk_type,
        description: data.description,
        probability_level: Number(data.probability_level),
        impact_level: Number(data.impact_level),
        status: data.status,
        response_strategy: data.response_strategy || null,
        schedule_impact_days:
          data.schedule_impact_days === '' ? null : Number(data.schedule_impact_days),
        cost_impact_amount:
          data.cost_impact_amount === '' ? null : Number(data.cost_impact_amount),
        category: data.category || null,
        owner: data.owner || null,
        project_schedule: data.project_schedule || null,
        schedule_task: data.schedule_task || null,
        cause: data.cause || null,
        effect: data.effect || null,
        impact_areas: data.impact_areas || [],
        identified_by: data.identified_by || null,
        identified_date: data.identified_date || null,
        review_date: data.review_date || null,
        next_review_date: data.next_review_date || null,
        residual_probability_level: data.residual_probability_level
          ? Number(data.residual_probability_level)
          : null,
        residual_impact_level: data.residual_impact_level
          ? Number(data.residual_impact_level)
          : null,
        acceptance_justification: data.acceptance_justification || null,
      };
      const saved = isEdit
        ? await riskApi.update(record.id, body)
        : await riskApi.create({ level: 'project', project: projectCode, ...body });
      showToast(`Risk ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.(saved);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save risk.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Risk' : 'New Risk'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Create'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="title" label="Title" required autoFocus />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="risk_type"
            label="Type"
            options={threatTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
        <Col md={6}>
          <RHFTextInput name="cause" label="Cause" placeholder="e.g. Port congestion" />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="effect"
            label="Effect"
            placeholder="e.g. Schedule slip on milestone"
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="probability_level"
            label="Probability"
            options={probabilityLevelOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="impact_level"
            label="Impact"
            options={impactLevelOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="residual_probability_level"
            label="Residual Probability"
            options={probabilityLevelOptions}
            showIcon={false}
            placeholder="Optional"
          />
        </Col>
        <Col md={3}>
          <RHFSearchableDropdown
            name="residual_impact_level"
            label="Residual Impact"
            options={impactLevelOptions}
            showIcon={false}
            placeholder="Optional"
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="response_strategy"
            label="Response Strategy"
            options={responseStrategyOptions}
            placeholder="None"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={riskStatusOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="category"
            label="Category"
            options={riskCategoryOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="schedule_impact_days" label="Schedule Impact (d)" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="cost_impact_amount" label="Cost Impact" />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="owner"
            label="Owner"
            options={employeeOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="identified_by"
            label="Identified By"
            options={employeeOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="identified_date" label="Identified Date" />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="review_date" label="Review Date" />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="next_review_date" label="Next Review Date" />
        </Col>
        <Col md={4}>
          <Controller
            name="project_schedule"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={field.value || ''}
                label="Linked Schedule"
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  setScheduleId?.(val);
                  setValue('schedule_task', '');
                }}
                placeholder="Optional"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="schedule_task"
            label="Linked Task"
            options={scheduleTaskOptions}
            placeholder="Optional"
            showIcon={false}
            disabled={!projectScheduleVal}
          />
        </Col>
        <Col md={12}>
          <Form.Label className="d-block mb-1">Impact Areas</Form.Label>
          {IMPACT_AREAS.map((area) => (
            <Form.Check
              inline
              key={area}
              type="checkbox"
              label={area.charAt(0).toUpperCase() + area.slice(1)}
              checked={impactAreas.includes(area)}
              onChange={(e) => {
                const next = e.target.checked
                  ? [...impactAreas, area]
                  : impactAreas.filter((a) => a !== area);
                setValue('impact_areas', next, { shouldDirty: true });
              }}
            />
          ))}
        </Col>
        {responseStrategy === 'accept' && (
          <Col md={12}>
            <RHFTextarea
              name="acceptance_justification"
              label="Acceptance Justification"
              rows={2}
              required
              placeholder="Why is this risk accepted? (e.g. Cost of mitigation exceeds impact)"
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
