import { z } from 'zod';

const requiredString = (label) =>
  z.preprocess(
    (v) => (v === undefined || v === null ? '' : String(v).trim()),
    z.string().min(1, `${label} is required`)
  );

const optionalString = z.preprocess(
  (v) => (v === undefined || v === null ? '' : String(v).trim()),
  z.string()
);

export const PAYROLL_SETTINGS_DEFAULT_VALUES = {
  company: '',
  payroll_frequency: 'MONTHLY',
  currency: 'BDT',
  pay_period_start_day: 1,
  pay_period_end_day: 31,
  default_payment_date: 5,
  overtime_calculation_enabled: true,
  standard_working_hours_per_day: '8.00',
  overtime_multiplier: '1.50',
  tax_calculation_enabled: true,
  auto_calculate_tax: true,
  round_tax: true,
  auto_calculate_statutory_deductions: true,
  fiscal_start: '2026-07-01',
  fiscal_end: '2027-06-30',
  exemption_type: 'FIXED',
  exemption_amount: 450000,
  company_tax_percentage: '100.00',
  rebate_percentage: '3.00',
  allow_negative_pay: false,
  round_to_nearest_cent: true,
  allow_late_penalty: false,
  late_days_amount: '500.00',
  late_days_threshold: 3,
  late_penalty_percentage: '80.00',
  use_fixed_30_days: true,
};

export const payrollSettingsSchema = z
  .object({
    company: requiredString('Company'),
    payroll_frequency: requiredString('Payroll frequency'),
    currency: requiredString('Currency'),
    pay_period_start_day: z.coerce.number().int().min(1, 'Min day is 1').max(31, 'Max day is 31'),
    pay_period_end_day: z.coerce.number().int().min(1, 'Min day is 1').max(31, 'Max day is 31'),
    default_payment_date: z.coerce.number().int().min(1, 'Min day is 1').max(31, 'Max day is 31'),
    use_fixed_30_days: z.boolean().default(true),
    overtime_calculation_enabled: z.boolean().default(true),
    standard_working_hours_per_day: z.coerce.number().min(0, 'Cannot be negative').default(8),
    overtime_multiplier: z.coerce.number().default(1.5),
    allow_negative_pay: z.boolean().default(false),
    round_to_nearest_cent: z.boolean().default(true),
    tax_calculation_enabled: z.boolean().default(true),
    auto_calculate_tax: z.boolean().default(true),
    round_tax: z.boolean().default(true),
    auto_calculate_statutory_deductions: z.boolean().default(true),
    fiscal_start: optionalString,
    fiscal_end: optionalString,
    exemption_type: optionalString,
    exemption_amount: z.coerce.number().min(0, 'Cannot be negative').default(0),
    company_tax_percentage: z.coerce.number().min(0).max(100, 'Cannot exceed 100%').default(100),
    rebate_percentage: z.coerce.number().min(0).max(100, 'Cannot exceed 100%').default(3),
    allow_late_penalty: z.boolean().default(false),
    late_days_amount: z.coerce.number().min(0, 'Cannot be negative').default(0),
    late_days_threshold: z.coerce.number().int().min(0, 'Cannot be negative').default(0),
    late_penalty_percentage: z.coerce.number().min(0).max(100, 'Cannot exceed 100%').default(0),
  })
  .superRefine((data, ctx) => {
    if (
      data.overtime_calculation_enabled &&
      (!Number.isFinite(data.overtime_multiplier) || data.overtime_multiplier < 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['overtime_multiplier'],
        message: 'Cannot be negative',
      });
    }
    if (data.tax_calculation_enabled && data.auto_calculate_tax) {
      if (!data.fiscal_start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fiscal_start'],
          message: 'Fiscal year start is required when auto tax calculation is enabled',
        });
      }
      if (!data.fiscal_end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fiscal_end'],
          message: 'Fiscal year end is required when auto tax calculation is enabled',
        });
      }
      if (data.fiscal_start && data.fiscal_end && data.fiscal_start > data.fiscal_end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fiscal_end'],
          message: 'Fiscal year end must be after fiscal year start',
        });
      }
    }
  });

export const toPayrollSettingsPayload = (values = {}) => {
  const payload = {
    ...values,
    company: Number(values.company),
    standard_working_hours_per_day: Number(values.standard_working_hours_per_day ?? 8).toFixed(2),
    overtime_multiplier: Number(values.overtime_multiplier ?? 1.5).toFixed(2),
    company_tax_percentage: Number(values.company_tax_percentage ?? 100).toFixed(2),
    rebate_percentage: Number(values.rebate_percentage ?? 3).toFixed(2),
    late_days_amount: Number(values.late_days_amount ?? 0).toFixed(2),
    late_penalty_percentage: Number(values.late_penalty_percentage ?? 0).toFixed(2),
  };

  if (!payload.tax_calculation_enabled || !payload.auto_calculate_tax) {
    delete payload.round_tax;
    delete payload.fiscal_start;
    delete payload.fiscal_end;
    delete payload.exemption_type;
    delete payload.exemption_amount;
    delete payload.company_tax_percentage;
    delete payload.rebate_percentage;
  }

  return payload;
};

export const MODE_PER_OCCURRENCE = 'PER_OCCURRENCE';
export const MODE_THRESHOLD = 'THRESHOLD';
export const STATUS_UNRECORDED = 'unrecorded';

export const ATTENDANCE_PAY_RULE_DEFAULT_VALUES = {
  company: '',
  location: '',
  department: '',
  status: '',
  mode: MODE_PER_OCCURRENCE,
  pay_percentage: '100.00',
  occurrence_threshold: '1',
  penalty_days: '1.00',
  penalty_percentage: '100.00',
  effective_from: '',
  effective_to: '',
  is_active: true,
};

export const attendancePayRuleSchema = z
  .object({
    company: requiredString('Company'),
    location: optionalString,
    department: optionalString,
    status: requiredString('Attendance status'),
    mode: requiredString('Rule type'),
    pay_percentage: z.coerce.number().min(0, 'Must be between 0 and 100').max(100, 'Must be between 0 and 100').default(100),
    occurrence_threshold: z.coerce.number().int().min(1, 'Threshold must be at least 1 day').default(1),
    penalty_days: z.coerce.number().min(0, 'Penalty days cannot be negative').default(1),
    penalty_percentage: z.coerce.number().min(0, 'Must be between 0 and 100').max(100, 'Must be between 0 and 100').default(100),
    effective_from: requiredString('Effective from date'),
    effective_to: optionalString,
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.effective_to && data.effective_from > data.effective_to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['effective_to'],
        message: 'Effective to date must be on or after effective from date',
      });
    }
  });

export const toAttendancePayRulePayload = (values = {}) => ({
  company: Number(values.company),
  location: values.location ? Number(values.location) : null,
  department: values.department ? Number(values.department) : null,
  status: values.status,
  mode: values.mode,
  pay_percentage: Number(values.pay_percentage ?? 100).toFixed(2),
  occurrence_threshold: Number(values.occurrence_threshold || 1),
  penalty_days: Number(values.penalty_days ?? 0).toFixed(2),
  penalty_percentage: Number(values.penalty_percentage ?? 0).toFixed(2),
  effective_from: values.effective_from,
  effective_to: values.effective_to || null,
  is_active: Boolean(values.is_active),
});

export default payrollSettingsSchema;
