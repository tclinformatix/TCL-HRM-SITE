import { z } from 'zod';
import { projectSignatoryApi } from '../utils/projectSignatoryApi';

const signatoriesArraySchema = z
  .array(z.string().trim().min(1))
  .min(1, 'At least one signatory is required.');

export const projectSignatoryCreateSchema = z.object({
  company: z.string().optional().default(''),
  project: z.string().trim().min(1, 'Please select a project first.'),
  name: z.string().trim().min(1, 'Layer Name is required.'),
  signatories: signatoriesArraySchema,
});

export const projectSignatoryEditSchema = z.object({
  company: z.string().optional().default(''),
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
      company: String(record?.company || record?.company_id || ''),
      project: String(record?.project || projectCode || ''),
      name: record?.name ?? '',
      signatories: extractSignatoryIds(record),
    };
  }

  return {
    company: '',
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

export function buildProjectSignatoryFormConfig(projectCode = '') {
  return {
    modelName: 'Signatory Layer',
    size: 'lg',
    schema: projectSignatoryCreateSchema,
    editSchema: projectSignatoryEditSchema,
    utilsApi: projectSignatoryApi.getUtils,
    defaultValues: getDefaultProjectSignatoryValues(null, projectCode),
    initialValues: (record) => getDefaultProjectSignatoryValues(record, projectCode),
    transformSubmit: (values, { isEdit }) => normalizeProjectSignatoryPayload(values, { isEdit }),
    fields: [
      {
        name: 'company',
        type: 'company',
        col: 12,
        editDisabled: true,
        resetOnChange: ['project', 'signatories'],
      },
      {
        name: 'project',
        type: 'dropdown',
        registryType: 'erp_pm_signatory_project',
        label: 'Project',
        required: true,
        col: 12,
        editDisabled: true,
        initialOption: (record) =>
          record?.project
            ? {
                value: String(record.project),
                label: record.project_name
                  ? `${record.project_name} (${record.project})`
                  : String(record.project),
              }
            : undefined,
      },
      {
        name: 'name',
        type: 'text',
        label: 'Layer Name',
        placeholder: 'e.g. Project Engineer Review, Director Approval',
        required: true,
        col: 12,
      },
      {
        name: 'signatories',
        type: 'multiSelect',
        registryType: 'erp_pm_signatory_employee',
        label: 'Signatories',
        placeholder: 'Search and select signatories…',
        required: true,
        col: 12,
        initialSelectedItems: (record) =>
          Array.isArray(record?.signatories)
            ? record.signatories.map((s) => ({
                value: String(s.employee_id || s.id || ''),
                label: s.employee_full_name
                  ? `${s.employee_full_name} (${s.employee_id})`
                  : String(s.employee_id || s.id || ''),
              }))
            : [],
      },
    ],
  };
}
