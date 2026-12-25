import { createCrudApi } from '@/core';
import {
  getCountryOptions,
  getCountryName,
  getCountryFlag,
  getCityOptions,
} from '@/utils/geoData';
import { COMPANY_LOCATION_CONFIG } from '../config/module.config';

export { getCountryOptions, getCountryName, getCountryFlag, getCityOptions };

export const companyLocationApi = createCrudApi(COMPANY_LOCATION_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
});

export default companyLocationApi;
