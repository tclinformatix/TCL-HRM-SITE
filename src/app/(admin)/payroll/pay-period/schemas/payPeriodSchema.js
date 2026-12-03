import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isValidIsoDate = (val) => {
  if (!ISO_DATE_REGEX.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const requiredText = (label) =>
  z.preprocess(
    (v) => (v === undefined || v === null ? '' : String(v).trim()),
    z.string().min(1, `${label} is required`)
  );

const requiredCompanyId = () =>
  z.preprocess(
    (v) => (v === undefined || v === null ? '' : String(v).trim()),
    z
      .string()
      .min(1, 'Company is required')
      .refine((v) => {
        const n = Number(v);
        return Number.isFinite(n) && n > 0;
      }, 'Company must be a valid ID')
  );

const requiredDate = (label) =>
  z.preprocess(
    (v) => (v === undefined || v === null ? '' : String(v).trim()),
    z
      .string()
      .min(1, `${label} is required`)
      .refine(isValidIsoDate, `${label} must be a valid YYYY-MM-DD date`)
  );

export const PAY_PERIOD_DEFAULT_VALUES = {
  company: '',
  period_name: '',
  start_date: '',
  end_date: '',
  payment_date: '',
  status: 'OPEN',
};

export const payPeriodSchema = z
  .object({
    company: requiredCompanyId(),
    period_name: requiredText('Period name'),
    start_date: requiredDate('Start date'),
    end_date: requiredDate('End date'),
    payment_date: requiredDate('Payment date'),
    status: requiredText('Status'),
  })
  .superRefine((data, ctx) => {
    if (
      isValidIsoDate(data.start_date) &&
      isValidIsoDate(data.end_date) &&
      data.start_date > data.end_date
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End date must be on or after the start date',
      });
    }
  });

export const toPayPeriodPayload = (values = {}) => ({
  company: values.company ? Number(values.company) : undefined,
  period_name: String(values.period_name || '').trim(),
  start_date: values.start_date,
  end_date: values.end_date,
  payment_date: values.payment_date,
  status: values.status,
});

export const GENERATE_PERIODS_DEFAULT_VALUES = {
  company_id: '',
  start_date: '',
  periods_count: 12,
};

export const generatePeriodsSchema = z.object({
  company_id: requiredCompanyId(),
  start_date: requiredDate('Start date'),
  periods_count: z.coerce
    .number({ invalid_type_error: 'Periods count must be a number' })
    .int('Periods count must be a whole number')
    .min(1, 'Generate at least 1 period')
    .max(60, 'Cannot generate more than 60 periods at once'),
});

export const toGeneratePeriodsPayload = (values = {}) => ({
  company_id: Number(values.company_id),
  start_date: values.start_date,
  periods_count: Number(values.periods_count),
});

export const bulkStatusUpdateSchema = z.object({
  status: requiredText('Status'),
});

export default payPeriodSchema;
