import React from 'react';
import { z } from 'zod';
import { AppBadge } from '@/core';
import {
  signatoryEngineApi,
  parseTaskTypeSelection,
  parseTimeLimit,
  formatTimeLimit,
} from '../utils/signatoryEngineApi';
import EngineRulesFields from '../components/EngineRulesFields';

const nonNegInt = (max, label) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a valid number` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} cannot be negative`)
    .max(max, `${label} cannot exceed ${max}`);

const baseEngineFields = {
  name: z
    .string()
    .trim()
    .min(1, 'Engine name is required')
    .max(255, 'Engine name cannot exceed 255 characters'),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
  allow_project_manager_override: z.boolean().default(false),
  allow_project_manager_first_signatory: z.boolean().default(false),
  allow_line_manager_first_signatory: z.boolean().default(false),
  allow_department_head_first_signatory: z.boolean().default(false),
  allow_roles_to_override: z.boolean().default(false),
  allow_project_signatory: z.boolean().default(false),
  allow_time_limit: z.boolean().default(false),
  time_limit_days: nonNegInt(365, 'Days').default(0),
  time_limit_hours: nonNegInt(23, 'Hours').default(0),
  time_limit_minutes: nonNegInt(59, 'Minutes').default(0),
  time_limit_seconds: nonNegInt(59, 'Seconds').default(0),
};

function refineTimeLimit(data, ctx) {
  if (!data.allow_time_limit) return;
  const formatted = formatTimeLimit({
    days: data.time_limit_days,
    hours: data.time_limit_hours,
    minutes: data.time_limit_minutes,
    seconds: data.time_limit_seconds,
  });
  if (!formatted) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['time_limit_hours'],
      message: 'Please specify a time limit greater than zero when time limit is enabled',
    });
  }
}

export const createEngineSchema = z
  .object({
    company: z.string().min(1, 'Company is required'),
    task_type_selection: z.string().min(1, 'Task type is required'),
    ...baseEngineFields,
  })
  .superRefine(refineTimeLimit);

export const editEngineSchema = z
  .object({
    company: z.union([z.string(), z.number()]).optional().default(''),
    ...baseEngineFields,
  })
  .superRefine(refineTimeLimit);

export const ENGINE_DEFAULT_VALUES = {
  company: '',
  task_type_selection: '',
  name: '',
  description: '',
  is_active: true,
  allow_project_manager_override: false,
  allow_project_manager_first_signatory: false,
  allow_line_manager_first_signatory: false,
  allow_department_head_first_signatory: false,
  allow_roles_to_override: false,
  allow_project_signatory: false,
  allow_time_limit: false,
  time_limit_days: 0,
  time_limit_hours: 0,
  time_limit_minutes: 0,
  time_limit_seconds: 0,
};

export function mapEngineRecordToFormValues(record) {
  if (!record) return { ...ENGINE_DEFAULT_VALUES };
  const parsed = parseTimeLimit(record.time_limit);
  return {
    company: String(record.company || record.company_id || ''),
    name: record.name || '',
    description: record.description || '',
    is_active: record.is_active ?? true,
    allow_project_manager_override: Boolean(record.allow_project_manager_override),
    allow_project_manager_first_signatory: Boolean(record.allow_project_manager_first_signatory),
    allow_line_manager_first_signatory: Boolean(record.allow_line_manager_first_signatory),
    allow_department_head_first_signatory: Boolean(record.allow_department_head_first_signatory),
    allow_roles_to_override: Boolean(record.allow_roles_to_override),
    allow_project_signatory: Boolean(record.allow_project_signatory),
    allow_time_limit: Boolean(record.allow_time_limit),
    time_limit_days: parsed.days,
    time_limit_hours: parsed.hours,
    time_limit_minutes: parsed.minutes,
    time_limit_seconds: parsed.seconds,
  };
}

function buildMutableEnginePayload(values) {
  const timeLimit = values.allow_time_limit
    ? formatTimeLimit({
        days: values.time_limit_days,
        hours: values.time_limit_hours,
        minutes: values.time_limit_minutes,
        seconds: values.time_limit_seconds,
      })
    : null;

  return {
    name: values.name.trim(),
    description: values.description?.trim() || '',
    is_active: Boolean(values.is_active),
    allow_project_manager_override: Boolean(values.allow_project_manager_override),
    allow_project_manager_first_signatory: Boolean(values.allow_project_manager_first_signatory),
    allow_line_manager_first_signatory: Boolean(values.allow_line_manager_first_signatory),
    allow_department_head_first_signatory: Boolean(values.allow_department_head_first_signatory),
    allow_roles_to_override: Boolean(values.allow_roles_to_override),
    allow_project_signatory: Boolean(values.allow_project_signatory),
    allow_time_limit: Boolean(values.allow_time_limit),
    time_limit: timeLimit,
  };
}

export function buildEngineCreatePayload(values) {
  const { task_content_type, task_type } = parseTaskTypeSelection(values.task_type_selection);
  return {
    company: values.company,
    task_content_type,
    ...(task_type !== undefined ? { task_type } : {}),
    ...buildMutableEnginePayload(values),
  };
}

export function buildEngineUpdatePayload(values) {
  return buildMutableEnginePayload(values);
}

export const ENGINE_FORM_CONFIG = {
  modelName: 'Signatory Engine',
  size: 'lg',
  fetchDetail: true,
  schema: createEngineSchema,
  editSchema: editEngineSchema,
  utilsApi: signatoryEngineApi.getUtils,
  defaultValues: ENGINE_DEFAULT_VALUES,
  initialValues: (record) => mapEngineRecordToFormValues(record),
  transformSubmit: (values, { isEdit }) =>
    isEdit ? buildEngineUpdatePayload(values) : buildEngineCreatePayload(values),
  beforeFields: ({ isEdit, record }) =>
    isEdit && record?.task_type ? (
      <div className="d-flex align-items-center justify-content-between mb-3 px-1">
        <span className="text-muted fs-12">
          Scope: <strong>{record.location_name || 'All Locations'}</strong> · Immutable after creation
        </span>
        <AppBadge variant="primary" size="sm">
          {record.task_type}
        </AppBadge>
      </div>
    ) : null,
  afterFields: ({ form, guideId }) => <EngineRulesFields control={form.control} guideId={guideId} />,
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 6,
      editDisabled: true,
    },
    {
      name: 'task_type_selection',
      guideAnchor: 'erp-signatory-engine.create.field.task_content_type',
      type: 'dropdown',
      registryType: 'erp_signatory_content_type',
      label: 'Task Type',
      placeholder: 'Select Task Type...',
      required: true,
      when: (_vals, { isEdit }) => !isEdit,
      col: 6,
    },
    {
      name: 'name',
      type: 'text',
      label: 'Engine Name',
      placeholder: 'e.g., Purchase Order Approval Engine',
      required: true,
      col: 12,
    },
  ],
};
