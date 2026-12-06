import { z } from 'zod';

const vatField = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
  z
    .number({ invalid_type_error: 'VAT must be a valid number' })
    .min(0, 'VAT cannot be negative')
    .max(100, 'VAT cannot exceed 100%')
);

export const budgetCreateSchema = z.object({
  project: z.string().trim().min(1, 'Project is required'),
  boq_header: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, 'BOQ Header is required')
  ),
  boq_header_line: z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, 'BOQ Item is required')
  ),
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  vat: vatField,
});

export const budgetEditSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title must not exceed 255 characters'),
  vat: vatField,
});

export const BUDGET_DEFAULT_VALUES = {
  project: '',
  boq_header: '',
  boq_header_line: '',
  title: '',
  vat: '0',
};

export function normalizeBudgetPayload(values, mode = 'create') {
  const base = {
    title: String(values.title || '').trim(),
    vat: values.vat === '' || values.vat === null || values.vat === undefined ? 0 : Number(values.vat),
  };

  if (mode === 'edit') {
    return base;
  }

  return {
    boq_header_line: String(values.boq_header_line || '').trim(),
    ...base,
  };
}
