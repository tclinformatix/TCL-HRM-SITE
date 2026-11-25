import { http } from '@/utils/httpClient';

const BASE_PATH = '/api/service_attendance/employee-specific-holiday';

const PARAM_KEY_MAP = {
  companyId: 'company_id',
  locationId: 'location_id',
  departmentId: 'department_id',
  designationId: 'designation_id',
  pageSize: 'page_size',
};

const normalizeParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      const apiKey = PARAM_KEY_MAP[key] || key;
      out[apiKey] = val;
    }
  });
  return out;
};

const assertNoBodyError = (res, fallbackMsg) => {
  if (res && typeof res === 'object' && res.error) {
    throw new Error(typeof res.error === 'object' ? JSON.stringify(res.error) : res.error || fallbackMsg);
  }
  return res;
};

const fetchList = (params = {}) =>
  http.get(`${BASE_PATH}/fetch-employee-specific-holidays/`, {
    params: normalizeParams(params),
  });

export const employeeSpecificHolidayApi = {
  basePath: BASE_PATH,

  getUtils: (params = {}) =>
    http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    }),

  get: fetchList,

  list: fetchList,

  create: async (data) => {
    const res = await http.post(`${BASE_PATH}/create-employee-specific-holidays/`, data);
    return assertNoBodyError(res, 'Failed to create employee specific holiday');
  },

  update: async (id, data) => {
    const res = await http.patch(`${BASE_PATH}/${id}/update-employee-specific-holidays/`, data);
    return assertNoBodyError(res, 'Failed to update employee specific holiday');
  },

  delete: (id) => http.delete(`${BASE_PATH}/${id}/delete-employee-specific-holidays/`),

  bulkUpdate: (data) => http.post(`${BASE_PATH}/bulk-update/`, data),

  getHistory: (id = null) =>
    http.get(id ? `${BASE_PATH}/${id}/history/` : `${BASE_PATH}/model-history/`),

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),
};

export default employeeSpecificHolidayApi;
