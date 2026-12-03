import { z } from 'zod';

const toTrimmedString = (v) => (v === undefined || v === null ? '' : String(v).trim());

export const PAYROLL_GROUP_DEFAULT_VALUES = {
  company: '',
  name: '',
  description: '',
  is_active: true,
  employee_ids: [],
};

export const payrollGroupSchema = z.object({
  company: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Company is required')
  ),
  name: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Group name is required').max(100, 'Group name cannot exceed 100 characters')
  ),
  description: z.preprocess(toTrimmedString, z.string().optional().default('')),
  is_active: z.boolean().default(true),
  employee_ids: z.array(z.preprocess((v) => String(v), z.string())).default([]),
});

export const toPayload = (form = {}) => ({
  company: Number(form.company),
  name: String(form.name || '').trim(),
  description: String(form.description || '').trim(),
  is_active: form.is_active !== undefined ? Boolean(form.is_active) : true,
  employee_ids: (form.employee_ids || []).map(String),
  move_existing: Boolean(form.move_existing),
});

export default payrollGroupSchema;
