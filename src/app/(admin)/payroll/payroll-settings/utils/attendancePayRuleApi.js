import { createCrudApi } from '@/core';
import { http } from '@/utils/httpClient';
import { ATTENDANCE_PAY_RULES_CONFIG } from '../config/module.config';

const ROOT = ATTENDANCE_PAY_RULES_CONFIG.apiBasePath;

export const attendancePayRuleApi = createCrudApi(ROOT, {
  listPath: '/',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    /**
     * Dry run: deductions this employee's rules would produce for a pay period.
     */
    preview: (employeeId, payPeriodId) =>
      http.get(`${base}/preview/`, {
        params: { employee_id: employeeId, pay_period_id: payPeriodId },
      }),
  }),
});

export default attendancePayRuleApi;
