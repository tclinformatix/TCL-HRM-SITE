'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { escalationApi } from '../../utils/stakeholderApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const escalationSchema = z
  .object({
    level: z.string().optional().default('project'),
    portfolio: optStr,
    program: optStr,
    raised_by: optStr,
    escalated_to: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => (v == null ? '' : String(v).trim()))
      .refine((v) => v.length > 0, 'Escalated To is required.'),
    reason: z.string().trim().min(1, 'Reason is required.'),
    severity: z.string().optional().default('medium'),
    linked_decision: optStr,
    linked_meeting: optStr,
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

const EscalationModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  levelOptions = [],
  severityOptions = [],
  employeeOptions = [],
  meetingOptions = [],
  portfolioOptions = [],
  programOptions = [],
}) => {
  const isEdit = Boolean(record?.id);
  const [decisionLogs, setDecisionLogs] = useState([]);

  const form = useForm({
    resolver: zodResolver(escalationSchema),
    defaultValues: {
      level: 'project',
      portfolio: '',
      program: '',
      raised_by: '',
      escalated_to: '',
      reason: '',
      severity: 'medium',
      linked_decision: '',
      linked_meeting: '',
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
  const linkedMeetingVal = useWatch({ control, name: 'linked_meeting' }) || '';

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
      raised_by: record?.raised_by ? String(record.raised_by) : '',
      escalated_to: record?.escalated_to ? String(record.escalated_to) : '',
      reason: record?.reason || '',
      severity: record?.severity || 'medium',
      linked_decision: record?.linked_decision ? String(record.linked_decision) : '',
      linked_meeting: record?.linked_meeting ? String(record.linked_meeting) : '',
    });
  }, [show, record, reset]);

  useEffect(() => {
    if (!show || !projectCode) return;
    if (!linkedMeetingVal) {
      setDecisionLogs([]);
      return;
    }
    let active = true;
    escalationApi
      .utils(projectCode, linkedMeetingVal)
      .then((res) => {
        if (active) setDecisionLogs(res?.decision_logs || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [show, projectCode, linkedMeetingVal]);

  const decisionOptions = useMemo(
    () => decisionLogs.map((d) => ({ value: String(d.id), label: d.title })),
    [decisionLogs]
  );

  const onValidSubmit = async (data) => {
    try {
      const body = {
        level: data.level || 'project',
        portfolio: data.level === 'portfolio' ? data.portfolio || null : null,
        program: data.level === 'program' ? data.program || null : null,
        project: projectCode,
        raised_by: data.raised_by || null,
        escalated_to: data.escalated_to,
        reason: data.reason.trim(),
        severity: data.severity || 'medium',
        linked_decision: data.linked_decision || null,
        linked_meeting: data.linked_meeting || null,
      };
      const res = isEdit
        ? await escalationApi.update(record.id, body)
        : await escalationApi.create(body);
      showToast(`Escalation ${isEdit ? 'updated' : 'raised'}.`, 'success');
      onSuccess?.(res);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save escalation.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Escalation' : 'Raise Escalation'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Raise'}
      submitting={isSubmitting}
      scrollable
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason"
            rows={3}
            required
            placeholder="Describe the escalation reason..."
            autoFocus
          />
        </Col>
        <Col md={6}>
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
        <Col md={6}>
          <RHFSearchableDropdown
            name="severity"
            label="Severity"
            options={severityOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        {levelVal === 'portfolio' && (
          <Col md={12}>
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
          <Col md={12}>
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
        <Col md={6}>
          <RHFSearchableDropdown
            name="raised_by"
            label="Raised By"
            options={employeeOptions}
            placeholder="Select Employee"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="escalated_to"
            label="Escalated To"
            options={employeeOptions}
            placeholder="Select Employee"
            required
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <Controller
            name="linked_meeting"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={meetingOptions}
                value={field.value || ''}
                label="Linked Meeting"
                placeholder="Select Meeting"
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setValue('linked_decision', '');
                }}
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="linked_decision"
            label="Linked Decision"
            options={decisionOptions}
            placeholder={linkedMeetingVal ? 'Select Decision' : 'Select a meeting first'}
            showIcon={false}
            disabled={!linkedMeetingVal}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EscalationModal;
