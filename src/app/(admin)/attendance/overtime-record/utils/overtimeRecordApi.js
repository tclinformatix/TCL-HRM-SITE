import { createCrudApi } from '@/core';

const normalizeDetailRecord = (data) => {
  if (!data || typeof data !== 'object') return data;
  const resolvedCanEdit =
    data.can_edit !== undefined
      ? Boolean(data.can_edit)
      : data.can_update !== undefined
        ? Boolean(data.can_update)
        : data.status !== 'PAID';
  const resolvedCanDelete =
    data.can_delete !== undefined ? Boolean(data.can_delete) : data.status === 'PENDING';
  return {
    ...data,
    can_edit: resolvedCanEdit,
    can_delete: resolvedCanDelete,
  };
};

const baseApi = createCrudApi('/api/service_attendance/overtime-record', {
  listPath: '/fetch-all/',
  detailPath: '/detail/',
  custom: ({ base, http }) => ({
    approveReject: (id, status, remarks = '') =>
      http.patch(`${base}/${id}/approve/`, { status, remarks }),
  }),
});

export const overtimeRecordApi = {
  ...baseApi,
  list: baseApi.get,
  getById: async (id, params = {}) => {
    const data = await baseApi.getById(id, params);
    return normalizeDetailRecord(data);
  },
};

export default overtimeRecordApi;
