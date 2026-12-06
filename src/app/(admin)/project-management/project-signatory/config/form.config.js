import { z } from 'zod';

const signatoriesArraySchema = z
  .array(z.string().trim().min(1))
  .min(1, 'At least one signatory is required.');

export const projectSignatoryCreateSchema = z.object({
  project: z.string().trim().min(1, 'Please select a project first.'),
  name: z.string().trim().min(1, 'Layer Name is required.'),
  signatories: signatoriesArraySchema,
});

export const projectSignatoryEditSchema = z.object({
  project: z.string().optional().default(''),
  name: z.string().trim().min(1, 'Layer Name is required.'),
  signatories: signatoriesArraySchema,
});

export const projectSignatorySchema = projectSignatoryCreateSchema;

export const extractSignatoryIds = (record = null) => {
  const list = record?.signatories || [];
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item?.employee_id || item?.id || item || ''))
    .filter(Boolean);
};

export const getDefaultProjectSignatoryValues = (record = null, projectCode = '') => {
  if (record) {
    return {
      project: String(record?.project || projectCode || ''),
      name: record?.name ?? '',
      signatories: extractSignatoryIds(record),
    };
  }

  return {
    project: String(projectCode || ''),
    name: '',
    signatories: [],
  };
};

export const normalizeProjectSignatoryPayload = (values, { isEdit = false } = {}) => {
  const signatories = Array.isArray(values.signatories)
    ? values.signatories.map((id) => String(id).trim()).filter(Boolean)
    : [];

  if (isEdit) {
    return {
      name: String(values.name ?? '').trim(),
      signatories,
    };
  }

  return {
    project: String(values.project ?? '').trim(),
    name: String(values.name ?? '').trim(),
    signatories,
  };
};
