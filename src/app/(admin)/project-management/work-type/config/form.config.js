import { z } from 'zod';
import { workTypeApi } from '../utils/workTypeApi';

const workTypeNameSchema = z
  .string()
  .trim()
  .min(2, 'Work Type Name must be at least 2 characters.');

export const workTypeCreateSchema = z.object({
  company: z.string().trim().min(1, 'Company is required.'),
  project: z.string().trim().min(1, 'Project is required.'),
  work_type: workTypeNameSchema,
});

export const workTypeEditSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().optional().default(''),
  work_type: workTypeNameSchema,
});

export const workTypeSchema = workTypeCreateSchema;

const formatProjectDisplay = (record) => {
  if (record?.project?.project_name) {
    return `${record.project.project_name}${
      record.project.project_code ? ` (${record.project.project_code})` : ''
    }`;
  }
  return record?.project?.project_code || '—';
};

export const getDefaultWorkTypeValues = (record = null, fallbackCompanyId = '') => ({
  company: String(record?.company?.id || record?.company || fallbackCompanyId || ''),
  project: String(record?.project?.project_code || record?.project || ''),
  project_display: record ? formatProjectDisplay(record) : '',
  work_type: record?.work_type ?? '',
});

export const normalizeWorkTypePayload = (values, { isEdit = false } = {}) => {
  const payload = {
    work_type: String(values.work_type ?? '').trim(),
  };

  if (!isEdit) {
    payload.company = String(values.company).trim();
    payload.project = String(values.project).trim();
  }

  return payload;
};

export const WORK_TYPE_FORM_CONFIG = {
  modelName: 'Work Type',
  icon: 'solar:layers-broken',
  size: 'md',
  fetchDetail: true,
  utilsApi: workTypeApi.getUtils,
  schema: workTypeCreateSchema,
  editSchema: workTypeEditSchema,
  defaultValues: getDefaultWorkTypeValues(),
  initialValues: (record) => getDefaultWorkTypeValues(record),
  transformSubmit: (values, { isEdit }) => normalizeWorkTypePayload(values, { isEdit }),
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'company',
      col: 12,
      editDisabled: true,
      companyName: (record) => record?.company?.company_name,
      resetOnChange: ['project'],
      required: true,
    },
    {
      name: 'project_display',
      label: 'Project',
      type: 'text',
      col: 12,
      disabled: true,
      when: (_, { isEdit }) => isEdit,
    },
    {
      name: 'project',
      label: 'Project',
      type: 'dropdown',
      registryType: 'erp_pm_project',
      utilsApi: workTypeApi.getUtils,
      dependsOn: 'company',
      required: true,
      isClearable: false,
      col: 12,
      when: (_, { isEdit }) => !isEdit,
    },
    {
      name: 'work_type',
      label: 'Work Type Name',
      type: 'text',
      col: 12,
      required: true,
      placeholder: 'e.g. Civil Construction, Electrical Works',
    },
  ],
};
