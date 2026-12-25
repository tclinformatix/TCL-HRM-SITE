import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { LOAN_REPORTS_CONFIG } from '../config/module.config';

/**
 * loanReportApi — the loan reports hub's single import surface.
 *
 * Same shape as the four ERP hubs, built on the same factory, but pointed at
 * HRM: `report_engine` was ported into the HRM service, so the payroll reports
 * are served from port 8000 rather than from ERP.
 */
export const REPORTS_BASE_PATH = LOAN_REPORTS_CONFIG.apiBasePath;

export const loanReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });

export default loanReportApi;
