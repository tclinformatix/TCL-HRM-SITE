import { createCrudApi } from '@/core';

const baseApi = createCrudApi('/api/service_attendance/company-holiday', {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

export const companyHolidayApi = {
  ...baseApi,
  list: baseApi.get,
  details: baseApi.getById,
};

export default companyHolidayApi;
