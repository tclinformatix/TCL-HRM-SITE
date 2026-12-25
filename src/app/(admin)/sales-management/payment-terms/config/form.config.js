import { z } from 'zod';
import { paymentTermsCrudApi } from '../../customers/utils/customerApi';
import PaymentTermInstallmentsField from '../components/PaymentTermInstallmentsField';

const optNum = (fallback = '0') =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) =>
      v == null || String(v).trim() === '' ? fallback : String(v).trim()
    );

export const PAYMENT_TERM_INSTALLMENT_SCHEMA = z.object({
  percent: optNum(''),
  due_days: optNum('0'),
});

export const PAYMENT_TERM_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    code: z
      .string()
      .trim()
      .min(1, 'Code is required.')
      .transform((v) => v.toUpperCase()),
    name: z.string().trim().min(1, 'Name is required.'),
    description: z.string().optional().default(''),
    due_days: optNum('0'),
    discount_percent: optNum('0'),
    discount_days: optNum('0'),
    is_active: z.boolean().default(true),
    installments: z.array(PAYMENT_TERM_INSTALLMENT_SCHEMA).default([]),
  })
  .superRefine((vals, ctx) => {
    const inst = vals.installments || [];
    if (inst.length > 0) {
      const total = inst.reduce(
        (sum, row) => sum + Number(row.percent || 0),
        0
      );
      if (Math.abs(total - 100) > 0.0005) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['installments'],
          message: 'Instalments must add up to 100%.',
        });
      }
    }
  });

export function getPaymentTermDefaults(record = null) {
  if (!record) {
    return {
      company: '',
      code: '',
      name: '',
      description: '',
      due_days: '0',
      discount_percent: '0',
      discount_days: '0',
      is_active: true,
      installments: [],
    };
  }
  return {
    company: record.company ? String(record.company?.id ?? record.company) : '',
    code: record.code || '',
    name: record.name || '',
    description: record.description || '',
    due_days: String(record.due_days ?? '0'),
    discount_percent: String(record.discount_percent ?? '0'),
    discount_days: String(record.discount_days ?? '0'),
    is_active: record.is_active !== false,
    installments: (record.installments || []).map((i) => ({
      percent: String(i.percent ?? ''),
      due_days: String(i.due_days ?? '0'),
    })),
  };
}

export function toPaymentTermPayload(values, companyId) {
  return {
    company: companyId || values.company || '',
    code: String(values.code || '').trim().toUpperCase(),
    name: String(values.name || '').trim(),
    description: values.description || '',
    due_days: values.due_days || '0',
    discount_percent: values.discount_percent || '0',
    discount_days: values.discount_days || '0',
    is_active: Boolean(values.is_active),
    installments: (values.installments || []).map((i) => ({
      percent: String(i.percent ?? '0'),
      due_days: String(i.due_days ?? '0'),
    })),
  };
}

export const PAYMENT_TERM_FORM_CONFIG = {
  modelName: 'Payment Term',
  size: 'lg',
  schema: PAYMENT_TERM_SCHEMA,
  utilsApi: paymentTermsCrudApi.getUtils,
  defaultValues: getPaymentTermDefaults(null),
  initialValues: (record) => getPaymentTermDefaults(record),
  transformSubmit: (values) => toPaymentTermPayload(values),
  afterFields: ({ form }) => <PaymentTermInstallmentsField form={form} />,
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
    },
    {
      name: 'code',
      type: 'text',
      label: 'Code',
      placeholder: 'e.g. NET30',
      required: true,
      col: 4,
    },
    {
      name: 'name',
      type: 'text',
      label: 'Name',
      placeholder: 'e.g. Net 30',
      required: true,
      col: 8,
    },
    {
      name: 'due_days',
      type: 'number',
      label: 'Due After (days)',
      min: '0',
      disabled: (vals) => (vals?.installments?.length || 0) > 0,
      col: 4,
    },
    {
      name: 'discount_percent',
      type: 'number',
      label: 'Early-payment Discount %',
      min: '0',
      max: '100',
      step: '0.01',
      col: 4,
    },
    {
      name: 'discount_days',
      type: 'number',
      label: 'If Paid Within (days)',
      min: '0',
      col: 4,
    },
    {
      name: 'is_active',
      type: 'switch',
      label: 'Active',
      col: 12,
    },
  ],
};
