import { createCrudApi } from '@/core';

export const UOM_CONVERSION_BASE_PATH = '/api/inventory-management/uom-conversion';
export const UOM_CONVERSION_UTILS_URL = `${UOM_CONVERSION_BASE_PATH}/utils/`;

export const uomConversionApi = createCrudApi(UOM_CONVERSION_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-conversions/',
  detailPath: '/details/',
  createPath: '/create-conversion/',
  updatePath: '/update-conversion/',
  deletePath: '/delete-conversion/',
  updateMethod: 'patch',
  historyPath: '/get-conversion-history/',
  modelHistoryPath: '/get-conversion-model-history/',
  utilsUrl: UOM_CONVERSION_UTILS_URL,
  defaultPageSize: 20,
});

export default uomConversionApi;
