import BaseURL from '@/components/utils/BaseURL';
import { createReportApi } from '@/core';
import { ATTENDANCE_REPORTS_CONFIG } from '../config/module.config';

/** attendanceReportApi — the attendance reports hub, served by HRM. */
export const REPORTS_BASE_PATH = ATTENDANCE_REPORTS_CONFIG.apiBasePath;

export const attendanceReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL });

export default attendanceReportApi;
