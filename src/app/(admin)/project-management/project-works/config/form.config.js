import { z } from 'zod';

export const getTodayDhaka = () => {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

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
