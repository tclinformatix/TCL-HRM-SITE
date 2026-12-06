import { createCrudApi } from '@/core';

export const REASON_ACCOUNT_BASE_PATH = '/api/inventory-management/adjustment/reason-account';
export const REASON_ACCOUNT_UTILS_URL = `${REASON_ACCOUNT_BASE_PATH}/utils/`;

export const reasonAccountApi = createCrudApi(REASON_ACCOUNT_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  utilsUrl: REASON_ACCOUNT_UTILS_URL,
  includeHistory: false,
  custom: ({ base, http: client }) => ({
    remove: (id) => client.delete(`${base}/${id}/delete/`),
  }),
});

export default reasonAccountApi;
