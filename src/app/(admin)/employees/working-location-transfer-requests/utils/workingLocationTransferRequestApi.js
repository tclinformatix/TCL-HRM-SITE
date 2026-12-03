import { createCrudApi } from '@/core';
import { WORKING_LOCATION_TRANSFER_REQUEST_CONFIG } from '../config/module.config';

export const workingLocationTransferRequestApi = createCrudApi(
  WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath,
  {
    listPath: '/fetch/',
    detailPath: '/details/',
    defaultPageSize: 20,
    paramKeyMap: {
      company: 'company_id',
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

export default workingLocationTransferRequestApi;
