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
  return {
    ...data,
    status: data.status ?? data.regularization_details?.status,
  };
};

const baseApi = createCrudApi('/api/service_attendance/my-regularization-request', {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  custom: ({ base, http }) => ({
    submit: (id) => http.patch(`${base}/${id}/submit/`),
    fetchAttendance: (companyId, date) => {
      if (!companyId || !date) {
        return Promise.reject(
          new Error('company_id and date are required to fetch attendance record')
        );
      }
      return http.get(`${base}/fetch-attendance/`, {
        params: { company_id: companyId, date },
      });
    },
  }),
});

const fetchDetail = async (id, params = {}) => {
  const data = await baseApi.getById(id, params);
  return normalizeDetailRecord(data);
};

export const myRegularizationRequestApi = {
  ...baseApi,
  getUtils: async (params = {}) => {
    const data = await baseApi.getUtils(params);
    return normalizeChoiceMap(data);
  },
  getById: fetchDetail,
  getDetail: fetchDetail,
};

export default myRegularizationRequestApi;
