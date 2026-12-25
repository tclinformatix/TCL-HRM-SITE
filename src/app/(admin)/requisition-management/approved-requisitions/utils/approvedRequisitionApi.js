import { createCrudApi, erpHttp } from '@/core';
import {
  REQUISITION_BASE_PATH,
  REQUISITION_UTILS_URL,
} from '../../requisition-list/utils/requisitionApi';

export const approvedRequisitionApi = createCrudApi(REQUISITION_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch-requisitions/',
  detailPath: '/get-requisition/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  utilsUrl: REQUISITION_UTILS_URL,
  includeDelete: false,
  transformListParams: (params) => ({
    ...params,
    status: 'APPROVED',
  }),
  custom: ({ http }) => ({
    getLineItems: async (requisitionId) => {
      const data = await http.get(
        `/api/requisition-management/line-items/by-requisition/${requisitionId}/`
      );
      const items = Array.isArray(data) ? data : (data?.line_items ?? data?.results ?? []);
      const total = data?.total_amount ?? null;
      return { items, total };
    },
  }),
});

export default approvedRequisitionApi;
