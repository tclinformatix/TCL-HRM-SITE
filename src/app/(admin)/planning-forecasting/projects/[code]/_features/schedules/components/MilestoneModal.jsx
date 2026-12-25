'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { milestoneApi } from '../utils/schedulesApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const scheduleMilestoneSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  milestone_type: z.string().optional().default('internal'),
  task: optStr,
  target_date: z.string().trim().min(1, 'Target date is required.'),
  is_contractual: z.boolean().optional().default(false),
  requires_sign_off: z.boolean().optional().default(false),
  penalty_clause: z.string().optional().default(''),
});

const MilestoneModal = ({
  show,
  onHide,
  scheduleId,
  record,
  taskOptions = [],
  milestoneTypeOptions = [],
  onSuccess,
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(scheduleMilestoneSchema),
    defaultValues: {
      name: '',
      milestone_type: 'internal',
      task: '',
      target_date: '',
      is_contractual: false,
      requires_sign_off: false,
      penalty_clause: '',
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
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      name: record?.name || '',
      milestone_type: record?.milestone_type || 'internal',
      task: record?.task ? String(record.task) : '',
      target_date: record?.target_date || '',
      is_contractual: record?.is_contractual ?? false,
      requires_sign_off: record?.requires_sign_off ?? false,
      penalty_clause: record?.penalty_clause || '',
    });
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        name: data.name.trim(),
        milestone_type: data.milestone_type,
        task: data.task || null,
        target_date: data.target_date,
        is_contractual: Boolean(data.is_contractual),
        requires_sign_off: Boolean(data.requires_sign_off),
        penalty_clause: data.penalty_clause || '',
      };
      if (isEdit) {
        await milestoneApi.update(record.id, body);
      } else {
        await milestoneApi.create({ schedule: scheduleId, ...body });
      }
      showToast(`Milestone ${isEdit ? 'updated' : 'added'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save milestone.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Milestone' : 'Add Milestone'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="name" label="Name" required autoFocus />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="milestone_type"
            label="Type"
            options={milestoneTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="task"
            label="Linked Task"
            options={taskOptions}
            placeholder="Optional"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="target_date" label="Target Date" required />
        </Col>
      </Row>
      <div className="d-flex gap-3 mt-3">
        <RHFSwitch name="is_contractual" label="Contractual" />
        <RHFSwitch name="requires_sign_off" label="Requires sign-off" />
      </div>
    </CrudModal>
  );
};

export default MilestoneModal;
