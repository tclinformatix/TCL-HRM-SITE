'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { taskApi } from '../utils/schedulesApi';

export const taskProgressSchema = z.object({
  log_date: z.string().trim().min(1, 'Log date is required.'),
  progress_percentage: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100,
      'Enter a progress percentage between 0 and 100.'
    ),
  remarks: z.string().optional().default(''),
});

const ProgressModal = ({ show, onHide, task, onSuccess }) => {
  const form = useForm({
    resolver: zodResolver(taskProgressSchema),
    defaultValues: {
      log_date: todayDhaka(),
      progress_percentage: '',
      remarks: '',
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
    const key = task?.id ? `task:${task.id}` : 'new';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      log_date: todayDhaka(),
      progress_percentage: task?.progress_percentage != null ? String(task.progress_percentage) : '',
      remarks: '',
    });
  }, [show, task, reset]);

  const onValidSubmit = async (data) => {
    try {
      await taskApi.logProgress(task.id, {
        log_date: data.log_date,
        progress_percentage: Number(data.progress_percentage),
        remarks: data.remarks || '',
      });
      showToast('Progress logged.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to log progress.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Log Progress · ${task?.task_name || ''}`}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Log Progress"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDatePicker name="log_date" label="Log Date" required />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="progress_percentage"
            label="Progress %"
            min={0}
            max={100}
            required
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="remarks" label="Remarks" rows={2} />
        </Col>
      </Row>
      <Form.Text className="text-muted mt-2 d-block">
        ≥100% marks the task completed; &gt;0% marks it in-progress. Rolls up to parents.
      </Form.Text>
    </CrudModal>
  );
};

export default ProgressModal;
