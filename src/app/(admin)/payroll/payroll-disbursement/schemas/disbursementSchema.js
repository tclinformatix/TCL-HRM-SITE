import { z } from 'zod';

export const holdSalarySchema = z.object({
  category: z.string().trim().min(1, 'Hold category is required.'),
  reason: z.string().trim().min(1, 'Reason is required to hold a salary.'),
});

export const releaseHoldSchema = z.object({
  note: z.string().trim().min(1, 'A note is required to release a salary hold.'),
});

export function toHoldSalaryPayload(values, rows = []) {
  return {
    employee_ids: rows.map((row) => row.employee_id),
    category: values.category,
    reason: String(values.reason || '').trim(),
  };
}

export function toReleaseHoldPayload(values, holdIds = []) {
  return {
    hold_ids: holdIds,
    note: String(values.note || '').trim(),
  };
}
