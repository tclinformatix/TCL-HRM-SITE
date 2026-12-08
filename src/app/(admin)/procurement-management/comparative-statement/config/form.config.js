import { z } from 'zod';

export const CREATE_CS_SCHEMA = z.object({
  company: z.string().optional().default(''),
  rfq_id: z.string().trim().min(1, 'RFQ selection is required.'),
  compared_quotation_ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Please select at least one supplier quotation to compare.'),
  recommendation_notes: z.string().optional().default(''),
});

export const CREATE_CS_DEFAULTS = {
  company: '',
  rfq_id: '',
  compared_quotation_ids: [],
  recommendation_notes: '',
};

export function toCreateCsPayload(values = {}) {
  return {
    rfq_id: String(values.rfq_id || '').trim(),
    compared_quotation_ids: Array.isArray(values.compared_quotation_ids)
      ? values.compared_quotation_ids.map(String)
      : [],
    recommendation_notes: values.recommendation_notes || '',
  };
}

export const AWARD_ALL_SCHEMA = z.object({
  supplier_quotation_id: z
    .string()
    .trim()
    .min(1, 'Please select a supplier quotation.'),
  award_notes: z.string().optional().default(''),
});

export const AWARD_ALL_DEFAULTS = {
  supplier_quotation_id: '',
  award_notes: '',
};

export function toAwardAllPayload(values = {}) {
  return {
    supplier_quotation_id: String(values.supplier_quotation_id || '').trim(),
    award_notes: values.award_notes || '',
  };
}

export const AWARD_LINE_SCHEMA = z.object({
  award_notes: z.string().optional().default(''),
});

export const AWARD_LINE_DEFAULTS = {
  award_notes: '',
};
