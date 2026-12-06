import { z } from 'zod';

const baseLayerFields = {
  name: z
    .string()
    .trim()
    .min(1, 'Layer name is required')
    .max(255, 'Layer name cannot exceed 255 characters'),
  signatories: z
    .array(z.string().min(1))
    .min(1, 'At least one signatory must be selected'),
  can_override: z.boolean().default(false),
};

export const createLayerSchema = z.object({
  ...baseLayerFields,
});

export const editLayerSchema = z.object({
  ...baseLayerFields,
});

export const LAYER_DEFAULT_VALUES = {
  name: '',
  signatories: [],
  can_override: false,
};

export function extractSignatoryIds(signatories = []) {
  if (!Array.isArray(signatories)) return [];
  return signatories
    .map((s) => {
      if (typeof s === 'string' || typeof s === 'number') return String(s);
      return String(s?.employee_id || s?.id || '');
    })
    .filter(Boolean);
}

export function buildLayerCreatePayload(values, engineId) {
  return {
    ...(engineId ? { engine: engineId } : {}),
    name: values.name.trim(),
    signatories: values.signatories,
    can_override: Boolean(values.can_override),
  };
}

export function buildLayerUpdatePayload(values) {
  return {
    name: values.name.trim(),
    signatories: values.signatories,
    can_override: Boolean(values.can_override),
  };
}
