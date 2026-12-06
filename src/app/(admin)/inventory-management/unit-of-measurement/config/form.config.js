import { z } from 'zod';

const requiredCompany = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Company is required.' });

export const uomCreateSchema = z.object({
  company: requiredCompany,
  name: z
    .string()
    .trim()
    .min(1, 'UOM name is required.')
    .max(100, 'UOM name must be 100 characters or fewer.'),
  symbol: z
    .string()
    .trim()
    .min(1, 'Symbol is required.')
    .max(20, 'Symbol must be 20 characters or fewer.'),
});

export const uomEditSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  name: z
    .string()
    .trim()
    .min(1, 'UOM name is required.')
    .max(100, 'UOM name must be 100 characters or fewer.'),
  symbol: z
    .string()
    .trim()
    .min(1, 'Symbol is required.')
    .max(20, 'Symbol must be 20 characters or fewer.'),
});

export function getDefaultUomValues(record = null, companyId = '') {
  const resolvedCompany =
    record?.company?.id ?? record?.company_id ?? record?.company ?? companyId ?? '';
  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
    name: record?.name || '',
    symbol: record?.symbol || '',
  };
}

export function normalizeUomPayload(values, { isEdit = false } = {}) {
  const base = {
    name: String(values?.name || '').trim(),
    symbol: String(values?.symbol || '').trim(),
  };

  if (isEdit) {
    return base;
  }

  const companyNum = Number(values?.company);
  return {
    company: Number.isFinite(companyNum) && String(values?.company).trim() !== '' ? companyNum : values?.company,
    ...base,
  };
}
