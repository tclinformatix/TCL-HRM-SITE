import { z } from 'zod';
import { todayDhaka } from '@/core';
import { projectWorkApi } from '../utils/projectWorkApi';

export const getTodayDhaka = todayDhaka;

const workNameSchema = z
  .string()
  .trim()
  .min(2, 'Work Name must be at least 2 characters.');

export const projectWorkCreateSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().trim().min(1, 'Project is required.'),
  project_work_name: workNameSchema,
  expected_delivery_date: z
    .string()
    .optional()
    .default('')
    .refine((d) => !d || d >= getTodayDhaka(), {
      message: 'Expected delivery date cannot be in the past.',
    }),
  parent_work: z.string().optional().default(''),
});

export const projectWorkEditSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().optional().default(''),
  project_work_name: workNameSchema,
  project_work_status: z.string().trim().min(1, 'Status is required.'),
  expected_delivery_date: z.string().optional().default(''),
  parent_work: z.string().optional().default(''),
});

export const projectWorkSchema = projectWorkCreateSchema;

export const getDefaultProjectWorkValues = (
  record = null,
  { companyId = '', projectCode = '' } = {}
) => {
  if (record) {
    const parentVal =
      typeof record.parent_work === 'object'
        ? record.parent_work?.project_work_id || ''
        : record.parent_work || '';
    return {
      company: String(
        record?.project_type?.company?.id || record?.company?.id || record?.company_id || companyId || ''
      ),
      project: String(record?.project_code || record?.project?.project_code || projectCode || ''),
      project_work_name: record?.project_work_name ?? '',
      project_work_status: record?.project_work_status || 'pending',
      expected_delivery_date: record?.expected_delivery_date
        ? String(record.expected_delivery_date).slice(0, 10)
        : '',
      parent_work: String(parentVal),
    };
  }

  return {
    company: String(companyId || ''),
    project: String(projectCode || ''),
    project_work_name: '',
    project_work_status: 'pending',
    expected_delivery_date: '',
    parent_work: '',
  };
};

export const normalizeProjectWorkPayload = (values, { isEdit = false } = {}) => {
  const deliveryDate = String(values.expected_delivery_date ?? '').trim();
  const parentWork = String(values.parent_work ?? '').trim();

  if (isEdit) {
    return {
      project_work_name: String(values.project_work_name ?? '').trim(),
      project_work_status: String(values.project_work_status ?? 'pending').trim(),
      expected_delivery_date: deliveryDate || null,
      parent_work: parentWork || null,
    };
  }

  const payload = {
    project: String(values.project).trim(),
    project_work_name: String(values.project_work_name ?? '').trim(),
    expected_delivery_date: deliveryDate || null,
  };

  if (parentWork) {
    payload.parent_work = parentWork;
  }

  return payload;
};

export const PROJECT_WORKS_FORM_CONFIG = {
  modelName: 'Work',
  size: 'lg',
  schema: projectWorkCreateSchema,
  editSchema: projectWorkEditSchema,
  utilsApi: projectWorkApi.getUtils,
  defaultValues: getDefaultProjectWorkValues(),
  initialValues: (record) => getDefaultProjectWorkValues(record),
  transformSubmit: (values, { isEdit }) => normalizeProjectWorkPayload(values, { isEdit }),
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['project', 'parent_work'],
    },
    {
      name: 'project',
      type: 'dropdown',
      registryType: 'erp_pm_project',
      label: 'Project',
      required: true,
      col: 12,
      editDisabled: true,
      initialOption: (record) =>
        record?.project_code
          ? {
              value: String(record.project_code),
              label: record.project_name
                ? `${record.project_name} (${record.project_code})`
                : String(record.project_code),
            }
          : undefined,
      onChange: (_val, form) => form?.setValue?.('parent_work', ''),
    },
    {
      name: 'project_work_name',
      type: 'text',
      label: 'Work Name',
      placeholder: 'e.g. Foundation Work Phase 1',
      required: true,
      col: (_vals, { isEdit }) => (isEdit ? 4 : 6),
    },
    {
      name: 'expected_delivery_date',
      type: 'date',
      label: 'Expected Delivery Date',
      minDate: (_vals, { isEdit, record }) => {
        const isDone = ['completed', 'closed'].includes(
          String(record?.project_work_status || '').toLowerCase()
        );
        return isEdit && isDone ? undefined : todayDhaka();
      },
      col: (_vals, { isEdit }) => (isEdit ? 4 : 6),
    },
    {
      name: 'project_work_status',
      type: 'dropdown',
      registryType: 'erp_pm_project_work_status',
      label: 'Status',
      required: true,
      when: (_vals, { isEdit }) => isEdit,
      col: 4,
    },
    {
      name: 'parent_work',
      type: 'dropdown',
      registryType: 'erp_pm_project_work',
      label: 'Parent Work',
      placeholder: 'None (optional)',
      col: 12,
      dependencies: (vals, { record }) => ({
        project_code: vals?.project || record?.project_code || '',
      }),
      initialOption: (record) => {
        const parentId =
          typeof record?.parent_work === 'object'
            ? record.parent_work?.project_work_id
            : record?.parent_work;
        if (!parentId) return undefined;
        return {
          value: String(parentId),
          label: record?.parent_work_name || String(parentId),
        };
      },
      disabled: (vals, { record }) => !(vals?.project || record?.project_code),
    },
  ],
};
