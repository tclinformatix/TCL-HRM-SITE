'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { taskApi } from '../utils/schedulesApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const scheduleTaskSchema = z.object({
  task_name: z.string().trim().min(1, 'Task name is required.'),
  task_type: z.string().optional().default('activity'),
  parent_task: optStr,
  planned_start: z.string().trim().min(1, 'Planned start is required.'),
  planned_duration_days: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 1,
      'Duration must be at least 1 day.'
    ),
  weight: optStr,
  budget_at_completion: optStr,
  is_milestone: z.boolean().optional().default(false),
});

const TaskModal = ({
  show,
  onHide,
  scheduleId,
  record,
  parent,
  taskOptions = [],
  taskTypeOptions = [],
  onSuccess,
}) => {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(scheduleTaskSchema),
    defaultValues: {
      task_name: '',
      task_type: 'activity',
      parent_task: '',
      planned_start: '',
      planned_duration_days: '',
      weight: '',
      budget_at_completion: '',
      is_milestone: false,
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const taskType = useWatch({ control, name: 'task_type' }) || 'activity';

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : `create:${parent?.id || 'root'}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      task_name: record?.task_name || '',
      task_type: record?.task_type || 'activity',
      parent_task: record?.parent_task
        ? String(record.parent_task)
        : parent
          ? String(parent.id)
          : '',
      planned_start: record?.planned_start || '',
      planned_duration_days:
        record?.planned_duration_days != null ? String(record.planned_duration_days) : '',
      weight: record?.weight != null ? String(record.weight) : '',
      budget_at_completion:
        record?.budget_at_completion != null ? String(record.budget_at_completion) : '',
      is_milestone: record?.is_milestone ?? false,
    });
  }, [show, record, parent, reset]);

  const filteredTaskOptions = useMemo(
    () => taskOptions.filter((o) => String(o.value) !== String(record?.id)),
    [taskOptions, record?.id]
  );

  const onValidSubmit = async (data) => {
    try {
      const body = {
        task_name: data.task_name.trim(),
        task_type: data.task_type,
        parent_task: data.parent_task || null,
        planned_start: data.planned_start,
        planned_duration_days: Number(data.planned_duration_days),
        weight: data.weight === '' ? null : Number(data.weight),
        budget_at_completion:
          data.budget_at_completion === '' ? null : Number(data.budget_at_completion),
        is_milestone: data.task_type === 'milestone' ? true : Boolean(data.is_milestone),
      };
      if (isEdit) {
        await taskApi.update(record.id, body);
      } else {
        await taskApi.create({ schedule: scheduleId, ...body });
      }
      showToast(`Task ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save task.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Task' : 'Add Task'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="task_name" label="Task Name" required autoFocus />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="task_type"
            label="Type"
            options={taskTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="parent_task"
            label="Parent Task"
            options={filteredTaskOptions}
            placeholder="None (top-level)"
            showIcon={false}
            disabled={!isEdit && Boolean(parent)}
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="planned_start" label="Planned Start" required />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="planned_duration_days"
            label="Duration (days)"
            min={1}
            required
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="weight" label="Weight" />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="budget_at_completion" label="Budget at Completion" />
        </Col>
      </Row>
      {taskType === 'summary' && (
        <Form.Text className="text-muted mt-2 d-block">
          Give the summary a placeholder span now; once it has children its dates and progress roll
          up from them automatically.
        </Form.Text>
      )}
    </CrudModal>
  );
};

export default TaskModal;
