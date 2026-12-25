import { createCrudApi } from '@/core';

const normalizeChoiceMap = (data) => {
  if (!data || typeof data !== 'object') return data;
  const out = { ...data };
  if (out.attendance_choices && !Array.isArray(out.attendance_choices)) {
    out.attendance_choices = Object.entries(out.attendance_choices).map(([val, name]) => ({
      value: val,
      label: name,
    }));
  }
  if (out.status && !Array.isArray(out.status)) {
    out.status = Object.entries(out.status).map(([val, name]) => ({
      value: val,
      label: name,
    }));
  }
  return out;
};

const normalizeDetailRecord = (data) => {
  if (!data || typeof data !== 'object') return data;
  const hasExplicitEditFlags =
    data.can_edit !== undefined || data.can_hr_edit !== undefined;
  return {
    ...data,
    status: data.status ?? data.regularization_details?.status,
    ...(hasExplicitEditFlags
      ? { can_edit: Boolean(data.can_edit || data.can_hr_edit) }
      : {}),
  };
};

const baseApi = createCrudApi('/api/service_attendance/employee-regularization', {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

const fetchDetail = async (id, params = {}) => {
  const data = await baseApi.getById(id, params);
  return normalizeDetailRecord(data);
};

const { create: _unusedCreate, ...apiWithoutCreate } = baseApi;

export const employeeRegularizationApi = {
  ...apiWithoutCreate,
  getUtils: async (params = {}) => {
    const data = await baseApi.getUtils(params);
    return normalizeChoiceMap(data);
  },
  getById: fetchDetail,
  getDetail: fetchDetail,
};

export default employeeRegularizationApi;
