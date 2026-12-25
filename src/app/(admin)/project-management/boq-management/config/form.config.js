import { z } from 'zod';

export const boqCreateSchema = z.object({
  project: z.string().trim().min(1, 'Project is required'),
  project_work: z.string().trim().min(1, 'Project work is required'),
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(255, 'Title must not exceed 255 characters'),
});

export const boqEditSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  status: z.enum(['draft', 'pending', 'approved'], {
    errorMap: () => ({ message: 'Status must be Draft, Pending, or Approved' }),
  }),
});

export const BOQ_DEFAULT_VALUES = {
  project: '',
  project_work: '',
  title: '',
  status: 'draft',
};

export function normalizeBoqPayload(values, mode = 'create') {
  if (mode === 'edit') {
    return {
      title: String(values.title || '').trim(),
      status: values.status || 'draft',
    };
  }
  return {
    project: String(values.project || '').trim(),
    project_work: String(values.project_work || '').trim(),
    title: String(values.title || '').trim(),
  };
}
