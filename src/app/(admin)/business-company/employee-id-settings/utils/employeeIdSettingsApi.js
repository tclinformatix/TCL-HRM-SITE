import { createCrudApi } from '@/core';
import { EMPLOYEE_ID_SETTINGS_CONFIG } from '../config/module.config';

export const ID_FORMAT_CHOICES = [
  { value: '{company_prefix}{location_prefix}{department_prefix}{id_number}', label: 'All Prefixes + Number' },
  { value: '{company_prefix}{location_prefix}{id_number}', label: 'Company + Location + Number' },
  { value: '{company_prefix}{department_prefix}{id_number}', label: 'Company + Department + Number' },
  { value: '{company_prefix}{id_number}', label: 'Company + Number' },
  { value: '{location_prefix}{department_prefix}{id_number}', label: 'Location + Department + Number' },
  { value: '{location_prefix}{id_number}', label: 'Location + Number' },
  { value: '{department_prefix}{id_number}', label: 'Department + Number' },
  { value: '{id_number}', label: 'Number Only' },
  { value: '{company_prefix}-{location_prefix}-{department_prefix}-{id_number}', label: 'All Prefixes with Hyphens' },
  { value: '{company_prefix}-{location_prefix}-{id_number}', label: 'Company-Location-Number' },
  { value: '{company_prefix}-{department_prefix}-{id_number}', label: 'Company-Department-Number' },
  { value: '{company_prefix}-{id_number}', label: 'Company-Number' },
];

export const PADDING_CHOICES = [
  { value: '0', label: 'Zero Padding (001, 002, 003)' },
  { value: 'none', label: 'No Padding (1, 2, 3)' },
];

export const CASE_FORMAT_CHOICES = [
  { value: 'upper', label: 'UPPERCASE' },
  { value: 'lower', label: 'lowercase' },
  { value: 'title', label: 'Title Case' },
  { value: 'original', label: 'Original Case' },
];

/**
 * Extracts and standardizes Location & Department options from utils response.
 */
export const extractUtilsDropdownOptions = (res = {}) => {
  const rawLocations = Array.isArray(res?.locations)
    ? res.locations
    : res?.locations?.results || res?.data?.locations?.results || res?.data?.locations || [];

  const rawDepartments = Array.isArray(res?.departments)
    ? res.departments
    : res?.departments?.results || res?.data?.departments?.results || res?.data?.departments || [];

  const locations = rawLocations.map((l) => ({
    value: String(l.id),
    label: `${l.name || l.location_name || ''} ${
      l.location_id_prefix || l.location_code
        ? `[${l.location_id_prefix || l.location_code}]`
        : ''
    }`.trim(),
    name: l.name || l.location_name || '',
    prefix: l.location_id_prefix || l.location_code || '',
  }));

  const departments = rawDepartments.map((d) => ({
    value: String(d.id),
    label: `${d.name || d.department_name || ''} ${
      d.department_id_prefix || d.department_code
        ? `[${d.department_id_prefix || d.department_code}]`
        : ''
    }`.trim(),
    name: d.name || d.department_name || '',
    prefix: d.department_id_prefix || d.department_code || '',
  }));

  return { locations, departments };
};

/**
 * Client-side live preview generator helper.
 */
export const simulateEmployeeIdPreview = (formData = {}, sampleData = {}) => {
  const {
    use_company_prefix = true,
    use_location_prefix = true,
    use_department_prefix = false,
    id_format = '{company_prefix}{location_prefix}{id_number}',
    id_length = 4,
    padding_type = '0',
    starting_number = 1,
    case_format = 'upper',
  } = formData;

  const companyPrefix = use_company_prefix ? sampleData.companyPrefix || 'CMP' : '';
  const locationPrefix = use_location_prefix ? sampleData.locationPrefix || 'LOC' : '';
  const departmentPrefix = use_department_prefix ? sampleData.departmentPrefix || 'DEP' : '';

  const formatCase = (str) => {
    if (!str) return '';
    if (case_format === 'lower') return str.toLowerCase();
    if (case_format === 'title') return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    if (case_format === 'original') return str;
    return str.toUpperCase();
  };

  const num = Number(starting_number) || 1;
  const len = Math.max(1, Math.min(10, Number(id_length) || 4));
  const numStr = padding_type === '0' ? String(num).padStart(len, '0') : String(num);

  const template = id_format || '{company_prefix}{location_prefix}{id_number}';
  return template
    .replace(/{company_prefix}/g, formatCase(companyPrefix))
    .replace(/{location_prefix}/g, formatCase(locationPrefix))
    .replace(/{department_prefix}/g, formatCase(departmentPrefix))
    .replace(/{id_number}/g, numStr);
};

export const employeeIdSettingsApi = createCrudApi(
  EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath,
  {
    listPath: '/fetch-all/',
    detailPath: '/details/',
    defaultPageSize: 20,
    custom: ({ base, http }) => ({
      getUtils: async (params = {}) => {
        const res = await http.get(`${base}/utils/`, { params });
        if (params?.static && (!res?.id_format || res.id_format.length === 0)) {
          return {
            ...(res || {}),
            id_format: ID_FORMAT_CHOICES.map((c) => [c.value, c.label]),
          };
        }
        return res;
      },

      preview: (payload) => http.post(`${base}/preview/`, payload),

      generate: (payload) => http.post(`${base}/generate-employee-id/`, payload),

      analyze: (id) => http.get(`${base}/${id}/analyze-existing-ids/`),

      analyzeSpecific: (payload) =>
        http.post(`${base}/analyze-specific-combination/`, payload),

      validate: (id) => http.post(`${base}/${id}/validate-settings/`),

      syncWithData: (id) => http.post(`${base}/${id}/sync-with-existing-data/`),

      getUsageStatistics: () => http.get(`${base}/usage-statistics/`),

      validateEmployeeId: (payload) =>
        http.post(`${base}/validate-employee-id/`, payload),
    }),
  }
);

export default employeeIdSettingsApi;
