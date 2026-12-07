import { z } from 'zod';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const CUSTOMER_GROUP_SCHEMA = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Code is required.')
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, 'Name is required.'),
  description: z.string().optional().default(''),
  default_payment_term: optStr(),
  ar_account: optStr(),
  default_credit_limit: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '0' : String(v).trim()))
    .refine(
      (v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0),
      'Default credit limit cannot be negative.'
    ),
  is_active: z.boolean().default(true),
});

export function getCustomerGroupDefaults(record = null) {
  if (!record) {
    return {
      code: '',
      name: '',
      description: '',
      default_payment_term: '',
      ar_account: '',
      default_credit_limit: '0',
      is_active: true,
    };
  }
  return {
    code: record.code || '',
    name: record.name || '',
    description: record.description || '',
    default_payment_term: record.default_payment_term
      ? String(record.default_payment_term)
      : '',
    ar_account: record.ar_account ? String(record.ar_account) : '',
    default_credit_limit: String(record.default_credit_limit ?? '0'),
    is_active: record.is_active !== false,
  };
}

export function toCustomerGroupPayload(values, companyId) {
  return {
    company: companyId,
    code: String(values.code || '').trim().toUpperCase(),
    name: String(values.name || '').trim(),
    description: values.description || '',
    default_payment_term: values.default_payment_term || null,
    ar_account: values.ar_account || null,
    default_credit_limit: values.default_credit_limit || '0',
    is_active: Boolean(values.is_active),
  };
}
