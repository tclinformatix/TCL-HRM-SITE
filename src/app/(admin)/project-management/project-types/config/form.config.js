import { z } from 'zod';
import { projectTypeApi } from '../utils/projectTypeApi';

const typeNameSchema = z
  .string()
  .trim()
  .min(2, 'Type Name must be at least 2 characters.');

export const projectTypeCreateSchema = z.object({
  company: z.string().trim().min(1, 'Company is required.'),
  type_name: typeNameSchema,
});

export const projectTypeEditSchema = z.object({
  company: z.string().optional().default(''),
  type_name: typeNameSchema,
});

export const projectTypeSchema = projectTypeCreateSchema;

export const getDefaultProjectTypeValues = (record = null, fallbackCompanyId = '') => ({
  company: String(record?.company?.id || record?.company || fallbackCompanyId || ''),
  type_name: record?.type_name ?? '',
});

export const normalizeProjectTypePayload = (values, { isEdit = false } = {}) => {
  const payload = {
    type_name: String(values.type_name ?? '').trim(),
  };

  if (!isEdit) {
    payload.company = String(values.company).trim();
  }

  return payload;
};

export const buildProjectTypeFormConfig = ({ defaultCompanyId = '' } = {}) => ({
  modelName: 'Project Type',
  icon: 'solar:folder-with-files-broken',
  size: 'md',
  fetchDetail: true,
  utilsApi: projectTypeApi.getUtils,
  schema: projectTypeCreateSchema,
  editSchema: projectTypeEditSchema,
  defaultValues: getDefaultProjectTypeValues(null, defaultCompanyId),
  initialValues: (record) => getDefaultProjectTypeValues(record, defaultCompanyId),
  transformSubmit: (values, { isEdit }) => normalizeProjectTypePayload(values, { isEdit }),
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'company',
      col: 12,
      editDisabled: true,
      companyName: (record) => record?.company?.company_name,
      required: true,
    },
    {
      name: 'type_name',
      label: 'Type Name',
      type: 'text',
      col: 12,
      required: true,
      placeholder: 'e.g. Residential, Commercial, Infrastructure',
    },
  ],
});

export const PROJECT_TYPES_FORM_CONFIG = buildProjectTypeFormConfig();
