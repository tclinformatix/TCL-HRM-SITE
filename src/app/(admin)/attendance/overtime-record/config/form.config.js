import { z } from 'zod';

const preprocessNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : Number(trimmed);
  }
  return typeof val === 'number' ? val : Number(val);
};

const baseOvertimeRecordFields = {
  company: z.union([z.string(), z.number()]).optional().default(''),
  overtime_type: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
    message: 'Overtime type is required',
  }),
  pay_period: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
    message: 'Pay period is required',
  }),
  overtime_date: z.string().trim().min(1, 'Overtime date is required'),
  hours_worked: z.preprocess(
    preprocessNumber,
    z
      .number({
        error: (issue) =>
          issue.input === undefined
            ? 'Hours worked is required'
            : 'Hours worked must be a valid number',
      })
      .gt(0, 'Hours worked must be greater than 0')
      .max(24, 'Hours worked cannot exceed 24')
  ),
  hourly_rate: z.preprocess(
    preprocessNumber,
    z
      .number({
        error: (issue) =>
          issue.input === undefined
            ? 'Hourly rate is required'
            : 'Hourly rate must be a valid number',
      })
      .min(0, 'Hourly rate cannot be negative')
  ),
};

/**
 * Mode B Validation Schema — Create Overtime Record
 */
export const createOvertimeRecordSchema = z.object({
  ...baseOvertimeRecordFields,
  employee: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
    message: 'Employee is required',
  }),
});

/**
 * Mode B Validation Schema — Edit Overtime Record (employee is immutable)
 */
export const editOvertimeRecordSchema = z.object({
  ...baseOvertimeRecordFields,
  employee: z.union([z.string(), z.number()]).optional().default(''),
});

/**
 * Builds the exact backend payload for POST /overtime-record/create/ and PATCH /overtime-record/:id/update/
 */
export function buildOvertimeRecordPayload(values) {
  return {
    employee: values.employee,
    overtime_type: Number(values.overtime_type),
    pay_period: Number(values.pay_period),
    overtime_date: values.overtime_date,
    hours_worked: Number(values.hours_worked),
    hourly_rate: Number(values.hourly_rate),
  };
}

/**
 * Mode B Validation Schema — Approve / Reject Overtime Record
 */
export const overtimeApprovalSchema = z
  .object({
    status: z.enum(['APPROVED', 'REJECTED']),
    remarks: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'REJECTED' && !String(data.remarks || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['remarks'],
        message: 'Remarks/Comment is mandatory for rejection.',
      });
    }
  });
