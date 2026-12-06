import { z } from 'zod';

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

export const getDefaultWorkTypeValues = (record = null, fallbackCompanyId = '') => ({
  company: String(record?.company?.id || record?.company || fallbackCompanyId || ''),
  project: String(record?.project?.project_code || record?.project || ''),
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
