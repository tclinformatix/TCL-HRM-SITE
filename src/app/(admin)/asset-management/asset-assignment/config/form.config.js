import { z } from 'zod';

const toDateInput = (value) => {
  if (!value) return '';
  const raw = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
};

export const assetAssignmentCreateSchema = z
  .object({
    asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Asset is required.',
    }),
    operator: z.string().trim().min(1, 'Operator is required.'),
    assigned_from: z.string().optional().default(''),
    assigned_to: z.string().optional().default(''),
    location: z.string().optional().default(''),
    project: z.string().optional().default(''),
    condition: z.string().optional().default(''),
    notes: z.string().optional().default(''),
  })
  .refine(
    (data) => {
      if (!data.assigned_from || !data.assigned_to) return true;
      return data.assigned_to >= data.assigned_from;
    },
    {
      message: 'Assigned To date cannot be earlier than Assigned From date.',
      path: ['assigned_to'],
    }
  );

export const assetAssignmentEditSchema = z
  .object({
    asset: z.union([z.string(), z.number()]).optional().default(''),
    operator: z.string().optional().default(''),
    assigned_from: z.string().optional().default(''),
    assigned_to: z.string().optional().default(''),
    location: z.string().optional().default(''),
    project: z.string().optional().default(''),
    condition: z.string().optional().default(''),
    notes: z.string().optional().default(''),
  })
  .refine(
    (data) => {
      if (!data.assigned_from || !data.assigned_to) return true;
      return data.assigned_to >= data.assigned_from;
    },
    {
      message: 'Assigned To date cannot be earlier than Assigned From date.',
      path: ['assigned_to'],
    }
  );

export const assetAssignmentSchema = assetAssignmentCreateSchema;

export const getDefaultAssetAssignmentValues = (record = null) => ({
  asset: String(record?.asset_information?.asset_pk ?? record?.asset ?? ''),
  operator: String(record?.operator_information?.employee_id ?? record?.operator ?? ''),
  assigned_from: toDateInput(record?.assigned_from),
  assigned_to: toDateInput(record?.assigned_to),
  location: String(record?.location_information?.id ?? record?.location ?? ''),
  project: String(record?.project_information?.project_code ?? record?.project ?? ''),
  condition: record?.condition ?? '',
  notes: record?.notes ?? '',
});

export const normalizeAssetAssignmentPayload = (values, { isEdit = false } = {}) => {
  if (isEdit) {
    const payload = {
      notes: String(values.notes ?? '').trim(),
      condition: String(values.condition ?? '').trim(),
    };
    if (values.assigned_from) payload.assigned_from = values.assigned_from;
    if (values.assigned_to) payload.assigned_to = values.assigned_to;
    if (values.location) payload.location = String(values.location).trim();
    if (values.project) payload.project = String(values.project).trim();
    return payload;
  }

  return {
    asset: Number(values.asset),
    operator: String(values.operator ?? '').trim(),
    assigned_from: values.assigned_from || undefined,
    assigned_to: values.assigned_to || undefined,
    location: values.location ? String(values.location).trim() : undefined,
    project: values.project ? String(values.project).trim() : undefined,
    condition: String(values.condition ?? '').trim() || undefined,
    notes: String(values.notes ?? '').trim(),
  };
};
