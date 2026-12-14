'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { decisionApi } from '../../utils/stakeholderApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const decisionLogSchema = z
  .object({
    level: z.string().optional().default('project'),
    portfolio: optStr,
    program: optStr,
    title: z.string().trim().min(1, 'Title is required.'),
    decision_type: z.string().optional().default('other'),
    description: z.string().optional().default(''),
    rationale: z.string().optional().default(''),
    decided_by: optStr,
    decision_date: optStr,
    status: z.string().optional().default('proposed'),
    linked_meeting: optStr,
    impact: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.level === 'portfolio' && !data.portfolio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['portfolio'],
        message: 'Portfolio is required when level is Portfolio.',
      });
    }
    if (data.level === 'program' && !data.program) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['program'],
        message: 'Program is required when level is Program.',
      });
    }
  });

const DecisionModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  levelOptions = [],
  portfolioOptions = [],
  programOptions = [],
  employeeOptions = [],
  meetingsOptions = [],
  decisionTypeOptions = [],
  decisionStatusOptions = [],
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(decisionLogSchema),
    defaultValues: {
      level: 'project',
      portfolio: '',
      program: '',
      title: '',
      decision_type: 'other',
      description: '',
      rationale: '',
      decided_by: '',
      decision_date: '',
      status: 'proposed',
      linked_meeting: '',
      impact: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const levelVal = useWatch({ control, name: 'level' }) || 'project';

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      level: record?.level || 'project',
      portfolio: record?.portfolio ? String(record.portfolio) : '',
      program: record?.program ? String(record.program) : '',
      title: record?.title || '',
      decision_type: record?.decision_type || 'other',
      description: record?.description || '',
      rationale: record?.rationale || '',
      decided_by: record?.decided_by ? String(record.decided_by) : '',
      decision_date: record?.decision_date || '',
      status: record?.status || 'proposed',
      linked_meeting: record?.linked_meeting ? String(record.linked_meeting) : '',
      impact: record?.impact || '',
    });
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        level: data.level || 'project',
        portfolio: data.level === 'portfolio' ? data.portfolio || null : null,
        program: data.level === 'program' ? data.program || null : null,
        project: projectCode,
        title: data.title.trim(),
        description: data.description || '',
        rationale: data.rationale || '',
        decision_type: data.decision_type || 'other',
        decided_by: data.decided_by || null,
        decision_date: data.decision_date || null,
        status: data.status || 'proposed',
        linked_meeting: data.linked_meeting || null,
        impact: data.impact || '',
      };
      const res = isEdit
        ? await decisionApi.update(record.id, body)
        : await decisionApi.create(body);
      showToast(`Decision ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.(res);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save decision.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Decision' : 'New Decision'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Create'}
      submitting={isSubmitting}
      scrollable
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="title" label="Title" required autoFocus />
        </Col>
        <Col md={4}>
          <Controller
            name="level"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={levelOptions}
                value={field.value || 'project'}
                label="Level"
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  if (val !== 'portfolio') setValue('portfolio', '');
                  if (val !== 'program') setValue('program', '');
                }}
                showIcon={false}
                hidePlaceholderOption
              />
            )}
          />
        </Col>

        {levelVal === 'portfolio' && (
          <Col md={6}>
            <RHFSearchableDropdown
              name="portfolio"
              label="Portfolio"
              options={portfolioOptions}
              placeholder="Select Portfolio"
              required
              showIcon={false}
            />
          </Col>
        )}

        {levelVal === 'program' && (
          <Col md={6}>
            <RHFSearchableDropdown
              name="program"
              label="Program"
              options={programOptions}
              placeholder="Select Program"
              required
              showIcon={false}
            />
          </Col>
        )}

        <Col md={levelVal === 'portfolio' || levelVal === 'program' ? 6 : 12}>
          <RHFSearchableDropdown
            name="decided_by"
            label="Decided By"
            options={employeeOptions}
            placeholder="Select Employee"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="decision_type"
            label="Type"
            options={decisionTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={decisionStatusOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="linked_meeting"
            label="Linked Meeting"
            options={meetingsOptions}
            placeholder="Select Meeting"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="decision_date" label="Decision Date" />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="impact"
            label="Impact"
            placeholder="e.g. Saves 3 weeks schedule"
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="rationale" label="Rationale" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default DecisionModal;
