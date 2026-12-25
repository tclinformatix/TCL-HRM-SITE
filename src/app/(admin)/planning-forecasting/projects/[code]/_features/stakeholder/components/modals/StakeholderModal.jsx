'use client';

import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { stakeholderApi } from '../../utils/stakeholderApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const stakeholderSchema = z
  .object({
    stakeholder_kind: z.string().optional().default('internal'),
    employee: optStr,
    external_name: z.string().optional().default(''),
    external_org: z.string().optional().default(''),
    external_email: z.string().optional().default(''),
    external_phone: z.string().optional().default(''),
    role: z.string().optional().default('other'),
    influence: z.string().optional().default('low'),
    interest: z.string().optional().default('low'),
    engagement_current: z.string().optional().default('neutral'),
    engagement_desired: z.string().optional().default('supportive'),
    sentiment: z.string().optional().default('neutral'),
    notes: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.stakeholder_kind === 'internal' && !data.employee) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee'],
        message: 'Employee is required for internal stakeholders.',
      });
    }
    if (data.stakeholder_kind !== 'internal' && !data.external_name?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['external_name'],
        message: 'Name is required for external stakeholders.',
      });
    }
  });

const StakeholderModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  kindOptions = [],
  roleOptions = [],
  influenceOptions = [],
  interestOptions = [],
  engagementOptions = [],
  sentimentOptions = [],
  employeeOptions = [],
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(stakeholderSchema),
    defaultValues: {
      stakeholder_kind: 'internal',
      employee: '',
      external_name: '',
      external_org: '',
      external_email: '',
      external_phone: '',
      role: 'other',
      influence: 'low',
      interest: 'low',
      engagement_current: 'neutral',
      engagement_desired: 'supportive',
      sentiment: 'neutral',
      notes: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const isInternal = (useWatch({ control, name: 'stakeholder_kind' }) || 'internal') === 'internal';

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
      stakeholder_kind: record?.stakeholder_kind || 'internal',
      employee: record?.employee ? String(record.employee) : '',
      external_name: record?.external_name || '',
      external_org: record?.external_org || '',
      external_email: record?.external_email || '',
      external_phone: record?.external_phone || '',
      role: record?.role || 'other',
      influence: record?.influence || 'low',
      interest: record?.interest || 'low',
      engagement_current: record?.engagement_current || 'neutral',
      engagement_desired: record?.engagement_desired || 'supportive',
      sentiment: record?.sentiment || 'neutral',
      notes: record?.notes || '',
    });
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      const internal = data.stakeholder_kind === 'internal';
      const body = {
        level: 'project',
        project: projectCode,
        stakeholder_kind: data.stakeholder_kind,
        role: data.role,
        influence: data.influence,
        interest: data.interest,
        engagement_current: data.engagement_current,
        engagement_desired: data.engagement_desired,
        sentiment: data.sentiment,
        notes: data.notes,
        employee: internal ? data.employee : null,
        external_name: internal ? null : data.external_name.trim(),
        external_org: internal ? null : data.external_org,
        external_email: internal ? null : data.external_email,
        external_phone: internal ? null : data.external_phone,
      };
      if (isEdit) {
        await stakeholderApi.update(record.id, body);
      } else {
        await stakeholderApi.create(body);
      }
      showToast(`Stakeholder ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Stakeholder' : 'New Stakeholder'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Create'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFSearchableDropdown
            name="stakeholder_kind"
            label="Kind"
            options={kindOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        {isInternal ? (
          <Col md={8}>
            <RHFSearchableDropdown
              name="employee"
              label="Employee"
              options={employeeOptions}
              placeholder="Select Employee"
              required
              showIcon={false}
            />
          </Col>
        ) : (
          <>
            <Col md={8}>
              <RHFTextInput name="external_name" label="Name" required autoFocus />
            </Col>
            <Col md={6}>
              <RHFTextInput name="external_org" label="Organisation" />
            </Col>
            <Col md={6}>
              <RHFTextInput name="external_email" label="Email" type="email" />
            </Col>
            <Col md={6}>
              <RHFTextInput name="external_phone" label="Phone" />
            </Col>
          </>
        )}
        <Col md={6}>
          <RHFSearchableDropdown
            name="role"
            label="Role"
            options={roleOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="influence"
            label="Influence"
            options={influenceOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="interest"
            label="Interest"
            options={interestOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="engagement_current"
            label="Engagement (now)"
            options={engagementOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="engagement_desired"
            label="Engagement (target)"
            options={engagementOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="sentiment"
            label="Sentiment"
            options={sentimentOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="notes" label="Notes" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default StakeholderModal;
