import { createCrudApi } from '@/core';
import { BONUS_RECORD_CONFIG } from '../config/module.config';

export const bonusRecordsApi = createCrudApi(BONUS_RECORD_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  paramKeyMap: {
    bonusTypeId: 'bonus_type_id',
    payPeriodId: 'pay_period_id',
  },
  custom: ({ base, http }) => ({
    /**
     * Approve a bonus record.
     * POST /api/service_payroll/bonus-records/{id}/approve/
     */
    approve: (id, remarks = '') => {
      const payload = remarks ? { remarks: String(remarks).trim() } : {};
      return http.post(`${base}/${id}/approve/`, payload);
    },

    /**
     * Reject a bonus record.
     * POST /api/service_payroll/bonus-records/{id}/reject/
     */
    reject: (id, remarks = '') => {
      const payload = { remarks: String(remarks || '').trim() };
      return http.post(`${base}/${id}/reject/`, payload);
    },

    /**
     * Mark a bonus record as paid.
     * POST /api/service_payroll/bonus-records/{id}/mark-as-paid/
     */
    markAsPaid: (id) => http.post(`${base}/${id}/mark-as-paid/`, {}),

    /**
     * Approve or reject many pending bonus records at once.
     * POST /api/service_payroll/bonus-records/bulk-action/
     */
    bulkAction: ({ action, bonus_record_ids = [], remarks = '' }) => {
      const payload = {
        action,
        bonus_record_ids: bonus_record_ids.map(Number),
        ...(remarks && String(remarks).trim() ? { remarks: String(remarks).trim() } : {}),
      };
      return http.post(`${base}/bulk-action/`, payload);
    },

    /**
     * Fetch the calculated bonus amount and breakdown
     * GET /api/service_payroll/bonus-records/calculate-amount/?employee_id=...&bonus_type_id=...
     */
    fetchBonusAmount: (employeeId, bonusTypeId) => {
      if (!employeeId || !bonusTypeId) return Promise.resolve(null);
      return http.get(`${base}/calculate-amount/`, {
        params: {
          employee_id: employeeId,
          bonus_type_id: bonusTypeId,
        },
      });
    },
  }),
});

export default bonusRecordsApi;
