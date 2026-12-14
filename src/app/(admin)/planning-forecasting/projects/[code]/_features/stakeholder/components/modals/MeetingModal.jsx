'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { meetingApi } from '../../utils/stakeholderApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const meetingSchema = z
  .object({
    level: z.string().optional().default('project'),
    portfolio: optStr,
    program: optStr,
    title: z.string().trim().min(1, 'Title is required.'),
    meeting_type: z.string().optional().default('status'),
    scheduled_at: optStr,
    duration_min: optStr,
    location: z.string().optional().default(''),
    link: z.string().optional().default(''),
    organizer: optStr,
    agenda: z.string().optional().default(''),
    minutes: z.string().optional().default(''),
    status: z.string().optional().default('scheduled'),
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

const MeetingModal = ({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  meetingTypeOptions = [],
  meetingStatusOptions = [],
  levelOptions = [],
  portfolioOptions = [],
  programOptions = [],
  employeeOptions = [],
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      level: 'project',
      portfolio: '',
      program: '',
      title: '',
      meeting_type: 'status',
      scheduled_at: '',
      duration_min: '60',
      location: '',
      link: '',
      organizer: '',
      agenda: '',
      minutes: '',
      status: 'scheduled',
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
      meeting_type: record?.meeting_type || 'status',
      scheduled_at: record?.scheduled_at ? record.scheduled_at.slice(0, 16) : '',
      duration_min: record?.duration_min != null ? String(record.duration_min) : '60',
      location: record?.location || '',
      link: record?.link || '',
      organizer: record?.organizer ? String(record.organizer) : '',
      agenda: record?.agenda || '',
      minutes: record?.minutes || '',
      status: record?.status || 'scheduled',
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
        meeting_type: data.meeting_type,
        scheduled_at: data.scheduled_at || null,
        duration_min: data.duration_min === '' ? null : Number(data.duration_min),
        location: data.location || '',
        link: data.link || '',
        organizer: data.organizer || null,
        agenda: data.agenda || '',
        minutes: data.minutes || '',
        status: data.status,
      };
      if (isEdit) {
        await meetingApi.update(record.id, body);
      } else {
        await meetingApi.create(body);
      }
      showToast(`Meeting ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save meeting.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Meeting' : 'New Meeting'}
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
            name="organizer"
            label="Organizer"
            options={employeeOptions}
            placeholder="Select Organizer"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="meeting_type"
            label="Type"
            options={meetingTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={meetingStatusOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="duration_min" label="Duration (min)" />
        </Col>
        <Col md={6}>
          <Form.Label>Scheduled at</Form.Label>
          <Controller
            name="scheduled_at"
            control={control}
            render={({ field }) => (
              <UniversalDatePicker
                type="datetime-local"
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput name="location" label="Location" />
        </Col>
        <Col md={12}>
          <RHFTextInput name="link" label="Link" placeholder="https://" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="agenda" label="Agenda" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="minutes" label="Minutes" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default MeetingModal;
