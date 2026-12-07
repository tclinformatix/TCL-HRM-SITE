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

export function buildSignatoryLayerFormConfig({ companyId = '', engine = null, utilsApi } = {}) {
  return {
    modelName: 'Signatory Layer',
    size: 'lg',
    fetchDetail: true,
    schema: createLayerSchema,
    editSchema: editLayerSchema,
    defaultValues: LAYER_DEFAULT_VALUES,
    utilsApi,
    initialValues: (record) => ({
      name: record?.name || '',
      signatories: extractSignatoryIds(record?.signatories),
      can_override: Boolean(record?.can_override),
    }),
    transformSubmit: (values, { isEdit }) =>
      isEdit ? buildLayerUpdatePayload(values) : buildLayerCreatePayload(values, engine?.id),
    fields: [
      {
        name: 'name',
        type: 'text',
        label: 'Layer Name',
        placeholder: 'e.g., Department Head Review, Finance Approval',
        required: true,
        col: 12,
      },
      {
        name: 'signatories',
        type: 'multiSelect',
        registryType: 'employee',
        companyId: companyId || engine?.company_id || engine?.company?.id || engine?.company,
        label: 'Assigned Signatories',
        placeholder: 'Search and select employees...',
        required: true,
        helperText: 'Any selected employee can act on behalf of this approval layer.',
        initialSelectedItems: (record) =>
          Array.isArray(record?.signatories)
            ? record.signatories.map((s) => ({
                value: String(s?.employee_id || s?.id || s || ''),
                label: s?.employee_full_name
                  ? `${s.employee_full_name} (${s.employee_id || s.id})`
                  : String(s?.employee_id || s?.id || s || ''),
              }))
            : [],
        col: 12,
      },
      {
        name: 'can_override',
        type: 'switch',
        label: 'Allow Layer Override',
        description: 'Permits signatories in this layer to override lower approval layers.',
        col: 12,
      },
    ],
  };
}
