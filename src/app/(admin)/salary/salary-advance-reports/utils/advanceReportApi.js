import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { SALARY_ADVANCE_REPORTS_CONFIG } from '../config/module.config';

/** advanceReportApi — the salary advance reports hub, served by HRM. */
export const REPORTS_BASE_PATH = SALARY_ADVANCE_REPORTS_CONFIG.apiBasePath;

export const advanceReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });

export default advanceReportApi;
