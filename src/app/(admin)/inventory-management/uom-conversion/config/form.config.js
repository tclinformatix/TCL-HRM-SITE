import { z } from 'zod';

const requiredId = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, { message: `${label} is required.` });

const conversionFieldsRefinement = (data, ctx) => {
  if (data.from_uom && data.to_uom && String(data.from_uom) === String(data.to_uom)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['to_uom'],
      message: 'From UOM and To UOM cannot be the same.',
    });
  }

  if (data.conversion_type === 'FACTOR') {
    const parsed = Number(data.factor);
    if (String(data.factor ?? '').trim() === '' || Number.isNaN(parsed) || parsed <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['factor'],
        message: 'Factor must be a number greater than 0.',
      });
    }
  } else if (data.conversion_type === 'FORMULA') {
    if (!String(data.formula || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['formula'],
        message: 'Forward formula is required.',
      });
    }
    if (!String(data.inverse_formula || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inverse_formula'],
        message: 'Inverse formula is required.',
      });
    }
  }
};

export const uomConversionCreateSchema = z
  .object({
    company: requiredId('Company'),
    from_uom: requiredId('From UOM'),
    to_uom: requiredId('To UOM'),
    conversion_type: z.enum(['FACTOR', 'FORMULA']),
    factor: z.union([z.string(), z.number()]).optional(),
    formula: z.string().optional(),
    inverse_formula: z.string().optional(),
    is_active: z.boolean().default(true),
  })
  .superRefine(conversionFieldsRefinement);

export const uomConversionEditSchema = z
  .object({
    company: z.union([z.string(), z.number()]).optional(),
    from_uom: z.union([z.string(), z.number()]).optional(),
    to_uom: z.union([z.string(), z.number()]).optional(),
    conversion_type: z.enum(['FACTOR', 'FORMULA']),
    factor: z.union([z.string(), z.number()]).optional(),
    formula: z.string().optional(),
    inverse_formula: z.string().optional(),
    is_active: z.boolean().default(true),
  })
  .superRefine(conversionFieldsRefinement);

export function getDefaultUomConversionValues(record = null, companyId = '', initialFilters = {}) {
  const resolvedCompany =
    record?.company?.id ?? record?.company_id ?? record?.company ?? companyId ?? '';
  const resolvedFrom = record?.from_uom?.id ?? record?.from_uom ?? initialFilters?.from_uom ?? '';
  const resolvedTo = record?.to_uom?.id ?? record?.to_uom ?? initialFilters?.to_uom ?? '';

  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
    from_uom: resolvedFrom ? String(resolvedFrom) : '',
    to_uom: resolvedTo ? String(resolvedTo) : '',
    conversion_type: record?.conversion_type || 'FACTOR',
    factor:
      record?.factor !== null && record?.factor !== undefined ? String(record.factor) : '',
    formula: record?.formula || '',
    inverse_formula: record?.inverse_formula || '',
    is_active: record?.is_active ?? true,
  };
}

export function normalizeUomConversionPayload(values, { isEdit = false } = {}) {
  const payload = {
    conversion_type: values?.conversion_type || 'FACTOR',
    is_active: Boolean(values?.is_active ?? true),
  };

  if (!isEdit) {
    const compNum = Number(values?.company);
    const fromNum = Number(values?.from_uom);
    const toNum = Number(values?.to_uom);
    payload.company =
      Number.isFinite(compNum) && String(values?.company).trim() !== '' ? compNum : values?.company;
    payload.from_uom =
      Number.isFinite(fromNum) && String(values?.from_uom).trim() !== '' ? fromNum : values?.from_uom;
    payload.to_uom =
      Number.isFinite(toNum) && String(values?.to_uom).trim() !== '' ? toNum : values?.to_uom;
  }

  if (payload.conversion_type === 'FACTOR') {
    const parsedFactor = parseFloat(values?.factor);
    payload.factor = Number.isFinite(parsedFactor) ? parseFloat(parsedFactor.toFixed(3)) : null;
  } else {
    payload.formula = String(values?.formula || '').trim();
    payload.inverse_formula = String(values?.inverse_formula || '').trim();
  }

  return payload;
}
