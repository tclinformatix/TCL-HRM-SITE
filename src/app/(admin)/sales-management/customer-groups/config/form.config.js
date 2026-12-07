import { z } from 'zod';
import { customerGroupsCrudApi } from '../../customers/utils/customerApi';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const CUSTOMER_GROUP_SCHEMA = z.object({
  company: optStr(),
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
      company: '',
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
    company: record.company ? String(record.company?.id ?? record.company) : '',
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
    company: companyId || values.company || '',
    code: String(values.code || '').trim().toUpperCase(),
    name: String(values.name || '').trim(),
    description: values.description || '',
    default_payment_term: values.default_payment_term || null,
    ar_account: values.ar_account || null,
    default_credit_limit: values.default_credit_limit || '0',
    is_active: Boolean(values.is_active),
  };
}

const fetchCustomerLookups = async ({ company, company_id } = {}) => {
  const resolvedCompany = company_id || company;
  if (!resolvedCompany) return null;
  const res = await customerGroupsCrudApi.getLookups(resolvedCompany);
  return res?.data ?? res;
};

export const CUSTOMER_GROUP_FORM_CONFIG = {
  modelName: 'Customer Group',
  size: 'lg',
  schema: CUSTOMER_GROUP_SCHEMA,
  utilsApi: customerGroupsCrudApi.getUtils,
  defaultValues: getCustomerGroupDefaults(null),
  initialValues: (record) => getCustomerGroupDefaults(record),
  transformSubmit: (values) => toCustomerGroupPayload(values),
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['default_payment_term', 'ar_account'],
    },
    {
      name: 'code',
      type: 'text',
      label: 'Code',
      placeholder: 'e.g. WHOLESALE',
      required: true,
      col: 4,
    },
    {
      name: 'name',
      type: 'text',
      label: 'Name',
      placeholder: 'e.g. Wholesale Distributors',
      required: true,
      col: 8,
    },
    {
      name: 'default_payment_term',
      type: 'dropdown',
      registryType: 'erp_sales_payment_term',
      lookupFn: fetchCustomerLookups,
      label: 'Default Payment Term',
      placeholder: 'None',
      col: 6,
      initialOption: (r) =>
        r?.default_payment_term
          ? {
              value: String(r.default_payment_term),
              label: r.default_payment_term_name || String(r.default_payment_term),
            }
          : undefined,
    },
    {
      name: 'ar_account',
      type: 'dropdown',
      registryType: 'erp_sales_ar_account',
      lookupFn: fetchCustomerLookups,
      label: 'Receivable Account',
      placeholder: 'Sales configuration',
      col: 6,
      initialOption: (r) =>
        r?.ar_account
          ? {
              value: String(r.ar_account),
              label: r.ar_account_name || String(r.ar_account),
            }
          : undefined,
    },
    {
      name: 'default_credit_limit',
      type: 'number',
      label: 'Default Credit Limit',
      min: '0',
      step: '0.01',
      col: 6,
    },
    {
      name: 'is_active',
      type: 'switch',
      label: 'Active',
      col: 6,
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Description',
      placeholder: 'Optional description...',
      rows: 2,
      col: 12,
    },
  ],
};
