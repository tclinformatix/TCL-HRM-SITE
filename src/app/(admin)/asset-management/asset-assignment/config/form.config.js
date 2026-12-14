import { z } from 'zod';
import { assetAssignmentApi } from '../utils/assetAssignmentApi';

const optionalStringId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const toDateInput = (value) => {
  if (!value) return '';
  const raw = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
};

export const assetAssignmentCreateSchema = z
  .object({
    company: optionalStringId,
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
    company: optionalStringId,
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

export const getDefaultAssetAssignmentValues = (record = null, defaultCompanyId = '') => ({
  company: String(
    record?.company_id || record?.company?.id || record?.company || defaultCompanyId || ''
  ),
  asset: String(record?.asset_information?.asset_pk ?? record?.asset ?? ''),
  asset_display: record?.asset_information?.asset_name
    ? `${record.asset_information.asset_name} (${record.asset_information.asset_code})`
    : record?.asset_name || '',
  operator: String(record?.operator_information?.employee_id ?? record?.operator ?? ''),
  operator_display: record?.operator_information?.employee_full_name
    ? `${record.operator_information.employee_full_name} (${record.operator_information.employee_id})`
    : '',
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

export const ASSET_ASSIGNMENT_FORM_CONFIG = {
  modelName: 'Asset Assignment',
  icon: 'solar:clipboard-add-broken',
  size: 'lg',
  fetchDetail: true,
  utilsApi: assetAssignmentApi.getUtils,
  schema: assetAssignmentCreateSchema,
  editSchema: assetAssignmentEditSchema,
  defaultValues: getDefaultAssetAssignmentValues(null),
  initialValues: (record) => getDefaultAssetAssignmentValues(record),
  transformSubmit: (values, { isEdit }) => normalizeAssetAssignmentPayload(values, { isEdit }),
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'company',
      col: 12,
      editDisabled: true,
      resetOnChange: ['asset', 'operator', 'location', 'project'],
      required: true,
    },
    {
      name: 'asset_display',
      label: 'Asset',
      type: 'text',
      col: 6,
      disabled: true,
      when: (_, { isEdit }) => isEdit,
    },
    {
      name: 'asset',
      label: 'Asset',
      type: 'dropdown',
      registryType: 'erp_asset_item',
      utilsApi: assetAssignmentApi.getUtils,
      dependsOn: 'company',
      required: true,
      isClearable: false,
      col: 6,
      when: (_, { isEdit }) => !isEdit,
    },
    {
      name: 'operator_display',
      label: 'Operator',
      type: 'text',
      col: 6,
      disabled: true,
      when: (_, { isEdit }) => isEdit,
    },
    {
      name: 'operator',
      label: 'Operator',
      type: 'dropdown',
      registryType: 'erp_asset_assignment_operator',
      utilsApi: assetAssignmentApi.getUtils,
      dependsOn: 'company',
      required: true,
      isClearable: false,
      col: 6,
      when: (_, { isEdit }) => !isEdit,
    },
    {
      name: 'condition',
      label: 'Condition',
      type: 'text',
      placeholder: 'e.g. Good / Operational',
      col: 6,
    },
    {
      name: 'assigned_from',
      label: 'Assigned From',
      type: 'date',
      col: 6,
    },
    {
      name: 'assigned_to',
      label: 'Assigned To',
      type: 'date',
      min: (values) => values?.assigned_from || undefined,
      col: 6,
    },
    {
      name: 'location',
      label: 'Location',
      type: 'dropdown',
      registryType: 'erp_asset_assignment_location',
      utilsApi: assetAssignmentApi.getUtils,
      dependsOn: 'company',
      isClearable: true,
      col: 6,
      helperText: (_, { isEdit, record }) =>
        isEdit && record?.location_information?.location_name && !record?.location_information?.id
          ? `Current location: ${record.location_information.location_name}`
          : undefined,
      initialOption: (record) =>
        record?.location_information?.id && record?.location_information?.location_name
          ? {
              value: String(record.location_information.id),
              label: record.location_information.location_name,
            }
          : undefined,
    },
    {
      name: 'project',
      label: 'Project',
      type: 'dropdown',
      registryType: 'erp_asset_project',
      utilsApi: assetAssignmentApi.getUtils,
      dependsOn: 'company',
      isClearable: true,
      col: 6,
      initialOption: (record) => {
        const code = record?.project_information?.project_code;
        const name = record?.project_information?.project_name;
        if (!code) return undefined;
        return {
          value: String(code),
          label: name ? `${name} (${code})` : String(code),
        };
      },
    },
    {
      name: 'notes',
      label: 'Notes',
      type: 'textarea',
      rows: 3,
      placeholder: 'Optional assignment remarks...',
      col: 12,
    },
  ],
};
