import { erpHttp, openPdfPreview } from '@/core';
import { toPagination } from '../../_shared/planningApi';

/**
 * Reporting API (declarative 77-report catalogue + run + snapshot poll/export).
 * Verified against report_feature/views.py + utils.py + runner.py.
 * Base path /api/project-management/reports/...
 */
const REPORTS = '/api/project-management/reports';

export const reportApi = {
  /** Permission-filtered catalogue: { category, company_id, search }. */
  catalogue: (filters = {}) => erpHttp.get(`${REPORTS}/catalogue/`, { params: filters }),
  schema: (code) => erpHttp.get(`${REPORTS}/${code}/schema/`),
  /** Run a report: { code, params } → snapshot (200 done | 202 queued). */
  run: (data) => erpHttp.post(`${REPORTS}/run/`, data),
  getSnapshot: (id) => erpHttp.get(`${REPORTS}/${id}/get-snapshot/`),
  /** Export a done snapshot as a Blob via authenticated erpHttp. */
  exportBlob: (id, fmt) =>
    erpHttp.blob(`${REPORTS}/${id}/export/`, { params: { export_format: fmt } }),
  /** Open a done snapshot's PDF in a new tab. */
  openPdf: (id) =>
    openPdfPreview({ path: `${REPORTS}/${id}/export/`, query: { export_format: 'pdf' } }),
};

export { toPagination };

/** Report categories (verified against the provider registry @register categories). */
export const REPORT_CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'executive', label: 'Executive' },
  { value: 'planning', label: 'Planning' },
  { value: 'progress', label: 'Progress' },
  { value: 'financial', label: 'Financial' },
  { value: 'resource', label: 'Resource' },
  { value: 'risk', label: 'Risk' },
  { value: 'quality', label: 'Quality' },
  { value: 'forecast', label: 'Forecast' },
  { value: 'kpi', label: 'KPI' },
];
