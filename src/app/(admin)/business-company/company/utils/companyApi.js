import { createCrudApi } from '@/core';
import {
  getCountryOptions,
  getCountryName,
  getCountryFlag,
  getCityOptions,
} from '@/utils/geoData';
import { buildMultipartFormData } from '@/components/business-company/BrandAssets';
import { COMPANY_CONFIG } from '../config/module.config';

export { getCountryOptions, getCountryName, getCountryFlag, getCityOptions };

export const companyApi = createCrudApi(COMPANY_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  includeDelete: false,
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    create: (payload) => http.post(`${base}/create/`, buildMultipartFormData(payload)),
    update: (id, payload) =>
      http.patch(`${base}/${id}/update/`, buildMultipartFormData(payload, { clearEmpty: true })),
  }),
});

export default companyApi;
