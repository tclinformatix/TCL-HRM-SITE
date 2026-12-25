'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { schedulesApi } from '../utils/schedulesApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const projectScheduleSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required.'),
    calendar: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => (v == null ? '' : String(v).trim()))
      .refine((v) => v.length > 0, 'A calendar is required (drives date math).'),
    planning_start_date: z.string().trim().min(1, 'Planning Start is required.'),
    planning_end_date: z.string().trim().min(1, 'Planning End is required.'),
    program: optStr,
  })
  .superRefine((data, ctx) => {
    if (
      data.planning_start_date &&
      data.planning_end_date &&
      data.planning_end_date < data.planning_start_date
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['planning_end_date'],
        message: 'Planning End cannot fall before Planning Start.',
      });
    }
  });

const EMPTY = {
  title: '',
  calendar: '',
  planning_start_date: '',
  planning_end_date: '',
  program: '',
};

const ScheduleModal = ({
  show,
  onHide,
  projectCode,
  calendarOptions = [],
  programOptions = [],
  onSuccess,
}) => {
  const form = useForm({
    resolver: zodResolver(projectScheduleSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    reset,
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
    reset(EMPTY);
  }, [show, reset]);

  const onValidSubmit = async (data) => {
    try {
      const res = await schedulesApi.create({
        project: projectCode,
        title: data.title.trim(),
        calendar: data.calendar,
        planning_start_date: data.planning_start_date,
        planning_end_date: data.planning_end_date,
        program: data.program || null,
      });
      showToast('Schedule created.', 'success');
      onSuccess?.(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to create schedule.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Schedule"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Create"
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFTextInput name="title" label="Title" required autoFocus />
      </div>
      <div className="mb-3">
        <RHFSearchableDropdown
          name="calendar"
          label="Calendar"
          options={calendarOptions}
          placeholder="Select calendar"
          required
          showIcon={false}
        />
      </div>
      <Row className="g-3">
        <Col md={6}>
          <RHFDatePicker name="planning_start_date" label="Planning Start" required />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="planning_end_date" label="Planning End" required />
        </Col>
        <Col md={12}>
          <RHFSearchableDropdown
            name="program"
            label="Program"
            options={programOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ScheduleModal;
