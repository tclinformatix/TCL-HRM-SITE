'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { delayEventApi } from '../../utils/forecastApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const delayEventSchema = z.object({
  delay_type: z.string().optional().default('weather'),
  task: optStr,
  start_date: z.string().trim().min(1, 'Start date is required.'),
  expected_days: optStr,
  actual_days: optStr,
  description: z.string().optional().default(''),
});

export default function DelayModal({
  show,
  onHide,
  editingRow,
  scheduleId,
  onSuccess,
  delayTypeOptions = [],
  taskOptions = [],
}) {
  const isEdit = Boolean(editingRow?.id);

  const form = useForm({
    resolver: zodResolver(delayEventSchema),
    defaultValues: {
      delay_type: 'weather',
      task: '',
      start_date: '',
      expected_days: '',
      actual_days: '',
      description: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = editingRow?.id ? `edit:${editingRow.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    if (editingRow) {
      reset({
        delay_type: editingRow.delay_type || 'weather',
        task: editingRow.task ? String(editingRow.task) : '',
        start_date: editingRow.start_date || '',
        expected_days: editingRow.expected_days != null ? String(editingRow.expected_days) : '',
        actual_days: editingRow.actual_days != null ? String(editingRow.actual_days) : '',
        description: editingRow.description || '',
      });
    } else {
      reset({
        delay_type: delayTypeOptions?.[0]?.value || 'weather',
        task: '',
        start_date: '',
        expected_days: '',
        actual_days: '',
        description: '',
      });
    }
  }, [show, editingRow, delayTypeOptions, reset]);

  const onValidSubmit = async (data) => {
    try {
      const payload = {
        schedule: scheduleId,
        task: data.task || null,
        delay_type: data.delay_type,
        start_date: data.start_date,
        expected_days: data.expected_days === '' ? null : Number(data.expected_days),
        actual_days: data.actual_days === '' ? null : Number(data.actual_days),
        description: data.description,
      };
      if (isEdit) {
        await delayEventApi.update(editingRow.id, payload);
        showToast('Delay updated.', 'success');
      } else {
        await delayEventApi.create(payload);
        showToast('Delay logged.', 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: `Failed to ${isEdit ? 'update' : 'log'} delay.`,
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Delay Event' : 'Log Delay Event'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="delay_type"
            label="Delay Type"
            options={delayTypeOptions}
            placeholder="Select delay type"
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="task"
            label="Task"
            options={taskOptions}
            placeholder="Select task"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="start_date" label="Start Date" required />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="expected_days" label="Expected Days" />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="actual_days" label="Actual Days" placeholder="e.g. 5" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
