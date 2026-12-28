import { createCrudApi, erpHttp, createBulkApi, openPdfPreview } from '@/core';

export const BUDGET_BASE_PATH =
  '/api/project-management/budgeting-and-estimation/boq-budgeting-header';
export const BUDGET_UTILS_URL =
  '/api/project-management/project-management-utils/boq-budgeting-header/utils/';
export const BUDGET_VERSION_PDF_PATH =
  '/api/project-management/reports/boq-budgeting-header/version-breakdown/pdf/';

export const BUDGET_LINE_BASE_PATH =
  '/api/project-management/budgeting-and-estimation/boq-budgeting-line';
export const BUDGET_LINE_UTILS_URL =
  '/api/project-management/project-management-utils/boq-budgeting-line/utils/';

export const budgetApi = createCrudApi(BUDGET_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-boq-budgeting-header/',
  detailPath: '/get-boq-budgeting-header/',
  createPath: '/create-boq-budgeting-header/',
  updatePath: '/update-boq-budgeting-header/',
  deletePath: '/delete-boq-budgeting-header/',
  updateMethod: 'patch',
  historyPath: '/get-boq-budgeting-header-history/',
  modelHistoryPath: '/get-boq-budgeting-header-model-history/',
  utilsUrl: BUDGET_UTILS_URL,
  paramKeyMap: {
    companyId: 'company_id',
    projectCode: 'project_code',
    boqHeaderCode: 'boq_header_code',
    boqBudgetingHeaderCode: 'boq_budgeting_header_code',
    pageSize: 'page_size',
  },
  custom: {
    submit: (id) => erpHttp.post(`${BUDGET_BASE_PATH}/${id}/submit-for-approval/`),

    submitForApproval: (id) =>
      erpHttp.post(`${BUDGET_BASE_PATH}/${id}/submit-for-approval/`),

    resubmit: (id) => erpHttp.post(`${BUDGET_BASE_PATH}/${id}/resubmit-approval/`),

    revise: (id) =>
      erpHttp.post(`${BUDGET_BASE_PATH}/${id}/resubmit-after-approved/`),

    resubmitAfterApproved: (id) =>
      erpHttp.post(`${BUDGET_BASE_PATH}/${id}/resubmit-after-approved/`),

    changeStatus: (id, status) =>
      erpHttp.post(`${BUDGET_BASE_PATH}/${id}/change-status/`, { status }),

    getAnalysis: (id, { item_type, item_name } = {}) =>
      erpHttp.get(`${BUDGET_BASE_PATH}/${id}/analysis/`, {
        item_type: item_type || undefined,
        item_name: item_name || undefined,
      }),

    openPdf: (id) =>
      openPdfPreview({ path: BUDGET_VERSION_PDF_PATH, query: { boq_budgeting_header_id: id } }),
  },
});

export const budgetLineApi = createCrudApi(BUDGET_LINE_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-company-boq-budgeting-line/',
  detailPath: '/get-boq-budgeting-line/',
  createPath: '/create-boq-budgeting-line/',
  updatePath: '/update-boq-budgeting-line/',
  deletePath: '/delete-boq-budgeting-line/',
  updateMethod: 'patch',
  historyPath: '/get-boq-budgeting-line-history/',
  modelHistoryPath: '/get-boq-budgeting-line-model-history/',
  utilsUrl: BUDGET_LINE_UTILS_URL,
  paramKeyMap: {
    companyId: 'company_id',
    projectCode: 'project_code',
    boqHeaderPk: 'boq_header_pk',
    boqHeaderLineItemPk: 'boq_header_line_item_pk',
    boqBudgetingHeaderId: 'boq_budgeting_header_id',
    versionId: 'version_id',
    pageSize: 'page_size',
  },
  custom: {
    getByHeader: ({
      budgetHeaderId,
      versionId,
      page = 1,
      pageSize = 20,
      search = '',
    } = {}) =>
      erpHttp.get(`${BUDGET_LINE_BASE_PATH}/fetch-boq-budgeting-line/`, {
        boq_budgeting_header_id: budgetHeaderId || undefined,
        version_id: versionId || undefined,
        page,
        page_size: pageSize,
        search: search || undefined,
      }),

    canUpdate: (id) =>
      erpHttp.get(`${BUDGET_LINE_BASE_PATH}/${id}/can-update-boq-budgeting-line/`),

    recordConsumption: (id, { quantity, note = '' }) =>
      erpHttp.post(`${BUDGET_LINE_BASE_PATH}/${id}/record-consumption/`, {
        quantity,
        note,
      }),
  },
});

export const boqBudgetingLineBulkApi = createBulkApi(`${BUDGET_LINE_BASE_PATH}/bulk`);

/**
 * Checks whether the backend can-update-boq-budgeting-line response blocks editing.
 * Backend returns `{ "Can Edit": boolean }` (and tests/legacy may use `can_update`).
 */
export function isBudgetLineEditBlocked(check) {
  if (!check || typeof check !== 'object') return false;
  return check['Can Edit'] === false || check.can_update === false;
}

/**
 * Parses grouped budget line API responses (`results.item_types`) into section maps,
 * grand totals, page totals, and pagination metadata.
 */
export function parseGroupedBudgetLines(data) {
  const results = data?.results && !Array.isArray(data.results) ? data.results : {};
  const sections = {};

  for (const itemTypeObj of results.item_types || []) {
    const typeKey = Object.keys(itemTypeObj).find(
      (k) => k !== 'total_cost' && k !== 'total_quantity'
    );
    if (!typeKey) continue;

    const categories = (itemTypeObj[typeKey] || []).map((catObj) => {
      const [catName, catData] = Object.entries(catObj)[0] || ['', {}];
      return {
        name: catName,
        data: catData?.data || [],
        total_cost: catData?.total_cost,
        total_quantity: catData?.total_quantity,
      };
    });

    sections[typeKey] = {
      categories,
      total_cost: itemTypeObj.total_cost,
      total_quantity: itemTypeObj.total_quantity,
    };
  }

  const grandTotal = results.grand_total
    ? {
        ...results.grand_total,
        grand_total_before_vat_addition: results.grand_total_before_vat_addition || 0,
        grand_total_after_vat_addition: results.grand_total_after_vat_addition || 0,
      }
    : null;

  const pageTotal = results.page_total || null;
  const pagination = {
    currentPage: data?.current_page ?? 1,
    totalPage: data?.total_pages ?? 1,
    previousPage: data?.previous ?? null,
    nextPage: data?.next ?? null,
    totalRecords: data?.count ?? 0,
  };

  return { sections, grandTotal, pageTotal, pagination };
}

// Backward-compatible aliases
export const boqBudgetingApi = budgetApi;
export const boqBudgetingLineApi = budgetLineApi;

export default budgetApi;
