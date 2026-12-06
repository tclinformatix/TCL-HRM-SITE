import { z } from 'zod';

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
