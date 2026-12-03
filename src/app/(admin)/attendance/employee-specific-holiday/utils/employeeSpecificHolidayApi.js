import { createCrudApi } from '@/core';

const assertNoBodyError = (res, fallbackMsg) => {
  if (res && typeof res === 'object' && res.error) {
    throw new Error(typeof res.error === 'object' ? JSON.stringify(res.error) : res.error || fallbackMsg);
  }
  return res;
};

const baseApi = createCrudApi('/api/service_attendance/employee-specific-holiday', {
  listPath: '/fetch-employee-specific-holidays/',
  createPath: '/create-employee-specific-holidays/',
  updatePath: '/update-employee-specific-holidays/',
  deletePath: '/delete-employee-specific-holidays/',
  custom: ({ base, http }) => ({
    bulkUpdate: (data) => http.post(`${base}/bulk-update/`, data),
  }),
});

export const employeeSpecificHolidayApi = {
  ...baseApi,
  list: baseApi.get,
  create: async (data) => {
    const res = await baseApi.create(data);
    return assertNoBodyError(res, 'Failed to create employee specific holiday');
  },
  update: async (id, data) => {
    const res = await baseApi.update(id, data);
    return assertNoBodyError(res, 'Failed to update employee specific holiday');
  },
};

export default employeeSpecificHolidayApi;
