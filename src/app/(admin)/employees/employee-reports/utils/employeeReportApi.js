import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { EMPLOYEE_REPORTS_CONFIG } from '../config/module.config';

/** employeeReportApi — the employee reports hub, served by HRM. */
export const REPORTS_BASE_PATH = EMPLOYEE_REPORTS_CONFIG.apiBasePath;

export const employeeReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });

export default employeeReportApi;
