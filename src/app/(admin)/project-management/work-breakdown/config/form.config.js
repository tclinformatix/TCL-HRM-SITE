import { z } from 'zod';

const nameSchema = z.string().trim().min(1, 'Work Breakdown Name is required.');

export const workBreakdownCreateSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().optional().default(''),
  work_type: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0 && Number(v) > 0, {
      message: 'Work Type is required.',
    }),
  parent: z.union([z.string(), z.number()]).optional().default(''),
  name: nameSchema,
});

export const workBreakdownEditSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().optional().default(''),
  work_type: z.union([z.string(), z.number()]).optional().default(''),
  parent: z.union([z.string(), z.number()]).optional().default(''),
  name: nameSchema,
});

export const workBreakdownSchema = workBreakdownCreateSchema;

export const getDefaultWorkBreakdownValues = (
  record = null,
  { companyId = '', projectCode = '', workTypeId = '', parentId = '' } = {}
) => {
  if (record) {
    return {
      company: String(record?.work_type?.company?.id || companyId || ''),
      project: String(record?.project?.project_code || projectCode || ''),
      work_type: String(record?.work_type?.id || workTypeId || ''),
      parent: String(record?.parent?.id || ''),
      name: record?.name ?? '',
    };
  }

  return {
    company: String(companyId || ''),
    project: String(projectCode || ''),
    work_type: String(workTypeId || ''),
    parent: String(parentId || ''),
    name: '',
  };
};

export const normalizeWorkBreakdownPayload = (values, { isEdit = false } = {}) => {
  const trimmedName = String(values.name ?? '').trim();

  // PATCH on WorkBreakdownUpdateSerializer preserves existing work_type & parent when omitted
  if (isEdit) {
    return { name: trimmedName };
  }

  const parentId =
    values.parent !== '' && values.parent !== null && values.parent !== undefined
      ? Number(values.parent)
      : null;

  return {
    name: trimmedName,
    work_type: Number(values.work_type),
    parent: parentId && !Number.isNaN(parentId) ? parentId : null,
  };
};
