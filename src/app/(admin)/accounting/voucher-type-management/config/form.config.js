import { z } from 'zod';
import { voucherTypeApi } from '../utils/voucherTypeApi';
import JournalCustomFieldsEditor from '../components/JournalCustomFieldsEditor';

const toTitleCase = (val) => {
  const s = String(val || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

const customFieldSchema = z.object({
  name: z.string().optional().default(''),
  type: z.enum(['string', 'int', 'float']).optional().default('string'),
  value: z.union([z.string(), z.number()]).optional().default(''),
});

export const journalFormSchema = z
  .object({
    company: z.string().min(1, 'Company is required'),
    name: z.string().trim().min(1, 'Voucher type name is required').max(150),
    code: z.string().optional().default(''),
    type: z.string().min(1, 'Type is required'),
    default_currency: z.string().min(1, 'Default currency is required'),
    custom_fields: z.array(customFieldSchema).optional().default([]),
  })
  .superRefine((vals, ctx) => {
    const fields = vals.custom_fields || [];
    const seen = new Set();
    for (const field of fields) {
      const trimmedName = String(field?.name || '').trim();
      if (!trimmedName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['custom_fields'],
          message: 'Every custom required field must have a name (or remove the empty row).',
        });
        return;
      }
      if (seen.has(trimmedName.toLowerCase())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['custom_fields'],
          message: `Duplicate custom field name "${trimmedName}".`,
        });
        return;
      }
      seen.add(trimmedName.toLowerCase());

      const rawVal = String(field?.value ?? '').trim();
      if (field?.type === 'int' && rawVal !== '' && !/^-?\d+$/.test(rawVal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['custom_fields'],
          message: `Field "${trimmedName}" must be a whole number.`,
        });
        return;
      }
      if (field?.type === 'float' && rawVal !== '' && Number.isNaN(Number(rawVal))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['custom_fields'],
          message: `Field "${trimmedName}" must be a valid decimal number.`,
        });
        return;
      }
    }
  });

export function getDefaultJournalValues(record = null) {
  if (!record) {
    return {
      company: '',
      name: '',
      code: '',
      type: '',
      default_currency: '',
      custom_fields: [],
    };
  }

  return {
    company: String(record.company || ''),
    name: record.name || '',
    code: record.code || '',
    type: toTitleCase(record.type),
    default_currency: String(record.default_currency || ''),
    custom_fields: Object.entries(record.required_fields || {}).map(([name, type]) => ({
      name,
      type: type || 'string',
      value: String(record.required_fields_values?.[name] ?? ''),
    })),
  };
}

export function normalizeJournalPayload(values) {
  const required_fields = {};
  const required_fields_values = {};

  (values.custom_fields || []).forEach((f) => {
    const k = String(f?.name || '').trim();
    if (!k) return;
    const t = f.type || 'string';
    required_fields[k] = t;
    const raw = String(f?.value ?? '').trim();
    if (raw !== '') {
      required_fields_values[k] =
        t === 'int' ? parseInt(raw, 10) : t === 'float' ? parseFloat(raw) : raw;
    }
  });

  return {
    company: values.company,
    name: String(values.name || '').trim(),
    type: String(values.type || '').toUpperCase(),
    default_currency: values.default_currency,
    required_fields,
    required_fields_values,
  };
}

export const VOUCHER_TYPE_FORM_CONFIG = {
  modelName: 'Voucher Type',
  size: 'lg',
  schema: journalFormSchema,
  utilsApi: voucherTypeApi.getUtils,
  defaultValues: getDefaultJournalValues(null),
  initialValues: (record) => getDefaultJournalValues(record),
  transformSubmit: (values) => normalizeJournalPayload(values),
  afterFields: ({ form }) => <JournalCustomFieldsEditor form={form} />,
  fields: [
    {
      name: 'company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['default_currency'],
    },
    {
      name: 'name',
      type: 'text',
      label: 'Voucher Type Name',
      placeholder: 'e.g. Sales Journal',
      required: true,
      col: 6,
    },
    {
      name: 'code',
      type: 'text',
      label: 'Voucher Type Code',
      when: (_vals, { isEdit }) => isEdit,
      editDisabled: true,
      col: 6,
    },
    {
      name: 'type',
      type: 'dropdown',
      registryType: 'erp_acc_journal_category',
      label: 'Type',
      placeholder: 'Select Type',
      required: true,
      col: 6,
      initialOption: (record) => {
        const val = toTitleCase(record?.type);
        return val ? { value: val, label: val } : undefined;
      },
    },
    {
      name: 'default_currency',
      type: 'dropdown',
      registryType: 'erp_acc_journal_currency',
      label: 'Default Currency',
      placeholder: 'Select Currency',
      required: true,
      col: 6,
      initialOption: (record) =>
        record?.default_currency
          ? {
              value: String(record.default_currency),
              label: record.default_currency_name || String(record.default_currency),
            }
          : undefined,
    },
  ],
};
