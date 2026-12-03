import { createCrudApi } from '@/core';

const baseApi = createCrudApi('/api/service_attendance/overtime-type', {
  listPath: '/fetch-all/',
});

export const overtimeTypeApi = {
  ...baseApi,
  list: baseApi.get,
};

export default overtimeTypeApi;
