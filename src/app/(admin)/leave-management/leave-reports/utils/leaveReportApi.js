import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { LEAVE_REPORTS_CONFIG } from '../config/module.config';

/**
 * leaveReportApi — the leave reports hub's single import surface.
 *
 * Mounted under the same `reports/` prefix as the module's older summary and
 * PDF-download endpoints; no path collides and both keep working.
 */
export const REPORTS_BASE_PATH = LEAVE_REPORTS_CONFIG.apiBasePath;

export const leaveReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });

export default leaveReportApi;
