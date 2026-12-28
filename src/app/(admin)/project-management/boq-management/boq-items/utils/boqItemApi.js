import { createCrudApi, erpHttp, createBulkApi, openPdfPreview } from '@/core';
import { budgetApi } from '../../../budget-management/utils/budgetApi';

export const BOQ_ITEM_BASE_PATH =
  '/api/project-management/boq-management/boq-header-line-items';
export const BOQ_ITEM_UTILS_URL =
  '/api/project-management/project-management-utils/boq-header-line-items/utils/';
export const BOQ_ITEM_PDF_PATH =
  '/api/project-management/reports/boq-item-statement/pdf/';

export const boqLineItemApi = createCrudApi(BOQ_ITEM_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-company-boq-header-line-items/',
  detailPath: '/get-boq-header-line-item/',
  createPath: '/create-boq-header-line-item/',
  updatePath: '/update-boq-header-line-item/',
  deletePath: '/delete-boq-header-line-item/',
  updateMethod: 'patch',
  historyPath: '/get-boq-header-line-item-history/',
  modelHistoryPath: '/get-boq-header-line-item-model-history/',
  utilsUrl: BOQ_ITEM_UTILS_URL,
  paramKeyMap: {
    companyId: 'company_id',
    projectCode: 'project_code',
    boqHeaderCode: 'boq_header_code',
    workBreakdownId: 'work_breakdown_id',
    pageSize: 'page_size',
  },
  custom: {
    getByHeader: ({
      boqHeaderCode,
      boqHeaderPk,
      page = 1,
      pageSize = 20,
      search = '',
    } = {}) =>
      erpHttp.get(`${BOQ_ITEM_BASE_PATH}/fetch-boq-header-line-items/`, {
        boq_header_code: boqHeaderCode || undefined,
        boq_header_pk: boqHeaderPk || undefined,
        page,
        page_size: pageSize,
        search: search || undefined,
      }),

    getWorkBreakdownHierarchy: ({
      companyId,
      projectCode,
      workTypeId,
      parentId,
    } = {}) =>
      erpHttp.get(BOQ_ITEM_UTILS_URL, {
        work_breakdown_hierarchy: 'true',
        company_id: companyId || undefined,
        project_code: projectCode || undefined,
        work_type_id: workTypeId || undefined,
        parent_id: parentId || undefined,
      }),

    openPdf: (boqItemId) =>
      openPdfPreview({ path: BOQ_ITEM_PDF_PATH, query: { boq_item_id: boqItemId } }),
  },
});

export const boqLineItemBulkApi = createBulkApi(`${BOQ_ITEM_BASE_PATH}/bulk`);

// Backward-compatible re-export for BOQ item -> Budget auto-creation
export const boqBudgetingApi = budgetApi;

export default boqLineItemApi;
