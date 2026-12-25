import { erpHttp, normalizeParams } from '@/core';
import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { getDownloadFilename } from '@/utils/downloadBlob';

const HEADER_BASE = '/api/requisition-management/daily-requisition-summary-header';
const LINE_BASE = '/api/requisition-management/daily-requisition-summary-line-item';
export const SUMMARY_HEADER_UTILS_URL =
  '/api/requisition-management/requisition-management-utils/summary-header/informations/utils/';
export const SUMMARY_LINES_UTILS_URL =
  '/api/requisition-management/requisition-management-utils/summary-lines/informations/utils/';

/** Read through useDashboardQuery (service 'erp') so it is cached and de-duplicated. */
export const SUMMARIZER_ANALYTICS_ENDPOINT = `${HEADER_BASE}/analytics/`;

const EXPORT_PATHS = {
  'top-sheet': '/api/requisition-management/daily-site-requisition-top-sheet-export/',
  'daily-site': '/api/requisition-management/daily-site-requisition-export/',
};

const FILE_EXTENSIONS = { pdf: 'pdf', image: 'png', excel: 'xlsx' };

/** "A4 landscape; font=8.5; scale=0.82" -> { page: 'A4 landscape', font: 8.5, scale: 0.82 } */
export const parseExportPageFit = (header) => {
  if (!header) return null;
  const [page, ...pairs] = header.split(';').map((part) => part.trim());
  const values = Object.fromEntries(pairs.map((pair) => pair.split('=')));
  return { page, font: Number(values.font), scale: Number(values.scale) };
};

export const summarizerApi = {
  // ─── TOP SHEET (HEADERS) ENDPOINTS ──────────────────────────────────────────

  /**
   * MetadataBuilder contract: `?static=true` / `?dates=true&company_id=X` / `?project=true&company_id=X`.
   */
  getSummaryHeaderUtils: (paramsOrCompanyId = { static: 'true' }) => {
    const params =
      typeof paramsOrCompanyId === 'string'
        ? { company_id: paramsOrCompanyId, static: 'true' }
        : paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
        ? paramsOrCompanyId
        : { static: 'true' };
    return erpHttp.get(SUMMARY_HEADER_UTILS_URL, {
      params: normalizeParams(params),
    });
  },

  getSummaryHeaders: (params = {}) =>
    erpHttp.get(`${HEADER_BASE}/list/`, {
      params: normalizeParams({
        company_id: params.company_id,
        project_id: params.project_id,
        date: params.date,
        search: params.search,
        page: params.page,
        page_size: params.page_size,
      }),
    }),

  getHeaderDetails: (pk) => erpHttp.get(`${HEADER_BASE}/${pk}/details/`),

  updateHeader: (pk, data) => erpHttp.patch(`${HEADER_BASE}/${pk}/update/`, data),

  getSummarizeStatus: (date) =>
    erpHttp.get(`${HEADER_BASE}/summarize-status/`, {
      params: normalizeParams({ date }),
    }),

  summarize: (date, { force = false, headerIds = null } = {}) =>
    erpHttp.post(`${HEADER_BASE}/summarize/`, {
      date,
      force,
      ...(headerIds?.length ? { header_ids: headerIds } : {}),
    }),

  getHeaderHistory: (pk) => erpHttp.get(`${HEADER_BASE}/${pk}/history/`),

  getHeaderModelHistory: (params = {}) =>
    erpHttp.get(`${HEADER_BASE}/model-history/`, {
      params: normalizeParams(params),
    }),

  // ─── DAILY SITE REQUISITIONS (LINE ITEMS) ENDPOINTS ───────────────────────

  /**
   * MetadataBuilder contract:
   * - `?static=true` -> `{ companies, header_type }`
   * - `?projects=true&company_id=X` -> `{ projects: { count, next, results } }`
   * - `?requisitions=true&company_id=X&project_code=P` -> `{ requisitions: { count, next, results } }`
   * - `?requisition_lines=true&company_id=X&requisition_id=R` -> `{ requisition_lines: [...] }`
   */
  getLineItemUtils: (params = { static: 'true' }) =>
    erpHttp.get(SUMMARY_LINES_UTILS_URL, {
      params: normalizeParams(params),
    }),

  getLineItems: (params = {}) =>
    erpHttp.get(`${LINE_BASE}/list/`, {
      params: normalizeParams({
        company_id: params.company_id,
        summary_header_id: params.summary_header_id,
        header_type: params.header_type,
        date: params.date,
        project_id: params.project_id,
        search: params.search,
        page: params.page,
        page_size: params.page_size,
      }),
    }),

  createLineItem: (data) => erpHttp.post(`${LINE_BASE}/create/`, data),

  getLineItemDetails: (pk) => erpHttp.get(`${LINE_BASE}/${pk}/details/`),

  updateLineItem: (pk, data) => erpHttp.patch(`${LINE_BASE}/${pk}/update/`, data),

  deleteLineItem: async (pk) => {
    await erpHttp.delete(`${LINE_BASE}/${pk}/delete/`);
    return true;
  },

  bulkDeleteLineItems: (ids) => erpHttp.post(`${LINE_BASE}/bulk-delete/`, { ids }),

  getLineItemHistory: (pk) => erpHttp.get(`${LINE_BASE}/${pk}/history/`),

  getLineItemModelHistory: (params = {}) =>
    erpHttp.get(`${LINE_BASE}/model-history/`, {
      params: normalizeParams(params),
    }),

  // ─── EXPORTS (PDF / PNG / EXCEL) ───────────────────────────────────────────

  exportReport: async (kind, format, { date, projectCode, download = false } = {}) => {
    const query = new URLSearchParams();
    if (date) query.append('date', date);
    if (projectCode) query.append('project_code', projectCode);
    if (download) query.append('download', '1');

    const url = `${ERP_BASE_URL}${EXPORT_PATHS[kind]}${format}/?${query.toString()}`;
    const response = await authenticatedFetch(url);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || error.detail || `Failed to export ${format.toUpperCase()}`);
    }
    const blob = await response.blob();
    if (!blob.size) {
      throw new Error(`The ${format.toUpperCase()} came back empty. Please try again.`);
    }
    return {
      blob,
      fileName: getDownloadFilename(
        response,
        `${kind === 'top-sheet' ? 'Top-Sheet' : 'Daily-Site-Requisition'}_${date}.${FILE_EXTENSIONS[format]}`
      ),
      pageFit: parseExportPageFit(response.headers.get('X-Page-Fit')),
    };
  },
};

export default summarizerApi;
