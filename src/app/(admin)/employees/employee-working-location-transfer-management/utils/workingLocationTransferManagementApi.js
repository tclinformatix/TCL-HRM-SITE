import { createCrudApi } from '@/core';
import { WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG } from '../config/module.config';

export const workingLocationTransferManagementApi = createCrudApi(
  WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath,
  {
    listPath: '/fetch/',
    detailPath: '/details/',
    defaultPageSize: 20,
    paramKeyMap: {
      company: 'company_id',
      employeesPage: 'employees_page',
      locationsPage: 'locations_page',
    },
    custom: ({ base, http }) => ({
      submit: (id) => http.post(`${base}/${id}/submit/`),
      cancel: (id) => http.patch(`${base}/${id}/cancel/`),
      delete: async (id) => {
        try {
          return await http.delete(`${base}/${id}/delete/`);
        } catch (err) {
          const status = err?.status || err?.response?.status;
          if (status === 404 || status === 405) {
            return http.delete(`${base}/${id}/`);
          }
          throw err;
        }
      },
    }),
  }
);

export default workingLocationTransferManagementApi;
