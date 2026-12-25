import { z } from 'zod';

const optionalPositiveValueSchema = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .default('')
  .refine(
    (v) => {
      if (v === '' || v === null || v === undefined) return true;
      const num = Number(v);
      return !Number.isNaN(num) && num > 0;
    },
    { message: 'Project Value must be greater than 0.' }
  );

const sharedProjectFields = {
  company: z.string().optional().default(''),
  project_name: z
    .string()
    .trim()
    .min(3, 'Project Name must be at least 3 characters.'),
  short_name: z
    .string()
    .trim()
    .max(50, 'Short Name cannot exceed 50 characters.')
    .optional()
    .default(''),
  project_value: optionalPositiveValueSchema,
  customer: z.union([z.string(), z.number(), z.null()]).optional().default(''),
  project_location: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Location is required.',
    }),
  manager: z.string().optional().default(''),
};

export const projectCreateSchema = z.object({
  ...sharedProjectFields,
  project_type: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Project Type is required.',
    }),
});

export const projectEditSchema = z.object({
  ...sharedProjectFields,
  project_type: z.union([z.string(), z.number()]).optional().default(''),
});

export const projectSchema = projectCreateSchema;

export const getDefaultProjectValues = (
  record = null,
  { companyId = '', initialProjectType = '' } = {}
) => {
  if (record) {
    return {
      company: String(
        record?.project_type?.company?.id || record?.company?.id || record?.company || companyId || ''
      ),
      project_type: String(record?.project_type?.id || record?.project_type || ''),
      project_name: record?.project_name ?? '',
      short_name: record?.short_name ?? '',
      project_value:
        record?.project_value !== null && record?.project_value !== undefined
          ? String(record.project_value)
          : '',
      customer: record?.customer ? String(record.customer) : '',
      project_location: String(
        record?.project_location?.id || record?.project_location || ''
      ),
      manager: String(record?.manager?.employee_id || record?.manager || ''),
    };
  }

  return {
    company: String(companyId || ''),
    project_type: String(initialProjectType || ''),
    project_name: '',
    short_name: '',
    project_value: '',
    customer: '',
    project_location: '',
    manager: '',
  };
};

export const normalizeProjectPayload = (values, { isEdit = false } = {}) => {
  const shortName = String(values.short_name ?? '').trim();
  const valueStr = String(values.project_value ?? '').trim();
  const customerStr = String(values.customer ?? '').trim();
  const managerStr = String(values.manager ?? '').trim();

  const payload = {
    project_name: String(values.project_name ?? '').trim(),
    short_name: shortName || null,
    project_value: valueStr ? Number(valueStr) : null,
    project_location: String(values.project_location).trim(),
    manager: managerStr || null,
    customer: customerStr || null,
  };

  if (!isEdit) {
    payload.project_type = String(values.project_type).trim();
  }

  return payload;
};

export const PROJECT_FORM_META = {
  modelName: 'Project',
  fetchDetail: true,
  defaultValues: getDefaultProjectValues(),
  initialValues: (record) => getDefaultProjectValues(record),
  transformSubmit: (values, { isEdit }) => normalizeProjectPayload(values, { isEdit }),
};
