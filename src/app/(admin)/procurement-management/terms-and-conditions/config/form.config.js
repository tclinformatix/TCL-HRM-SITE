import { z } from 'zod';

const stripHtml = (val) => String(val || '').replace(/<[^>]*>/g, '').trim();

export const TERMS_AND_CONDITIONS_SCHEMA = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  terms_and_conditions: z
    .string()
    .refine((val) => stripHtml(val).length > 0, 'Terms and Conditions text is required.'),
  for_supplier: z.array(z.union([z.string(), z.number()])).default([]),
  is_active: z.boolean().default(true),
});

export const TERMS_DEFAULTS = {
  title: '',
  terms_and_conditions: '',
  for_supplier: [],
  is_active: true,
};

export function getTermsFormValues(record = null) {
  if (!record) return { ...TERMS_DEFAULTS };
  return {
    title: record.title || '',
    terms_and_conditions: record.terms_and_conditions || '',
    for_supplier: Array.isArray(record.for_supplier)
      ? record.for_supplier.map((s) => String(typeof s === 'object' ? s.id : s))
      : [],
    is_active: record.is_active ?? true,
  };
}

export function toTermsPayload(values, companyId) {
  const supplierIds = (values.for_supplier || []).map((id) =>
    Number.isNaN(Number(id)) ? String(id) : Number(id)
  );
  const payload = {
    title: String(values.title || '').trim(),
    terms_and_conditions: values.terms_and_conditions,
    for_supplier: supplierIds,
    is_active: Boolean(values.is_active),
  };
  if (companyId !== undefined && companyId !== null && companyId !== '') {
    payload.company = Number.isNaN(Number(companyId)) ? companyId : Number(companyId);
  }
  return payload;
}

export const TERMS_FORM_TEST_CASES = {
  validPayload: {
    title: 'Standard Purchase Terms',
    terms_and_conditions: '<p>Payment due within 30 days of delivery.</p>',
    for_supplier: ['sup-1'],
    is_active: true,
  },
  invalidCases: [
    {
      name: 'missing title',
      data: {
        title: '',
        terms_and_conditions: '<p>Pay in 30 days.</p>',
        for_supplier: [],
        is_active: true,
      },
    },
    {
      name: 'empty HTML body',
      data: {
        title: 'Standard Terms',
        terms_and_conditions: '<p>   </p>',
        for_supplier: [],
        is_active: true,
      },
    },
  ],
};
