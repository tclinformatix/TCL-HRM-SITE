import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi } from '@/core';
import { secureTokenManager } from '@/utils/secureTokenManager';
import downloadBlobResponse from '@/utils/downloadBlob';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath;

const serializeExportParams = (params = {}, keyAliases = {}) => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const paramKey = keyAliases[key] || key;
    if (
      value !== undefined &&
      value !== null &&
      value !== '' &&
      value !== 'undefined' &&
      value !== 'null'
    ) {
      queryParams.append(paramKey, String(value));
    }
  });
  return queryParams;
};

const downloadAdvanceBlob = async (endpoint, queryParams, fallbackFilename) => {
  const token = secureTokenManager.getToken('access_token');
  const queryString = queryParams.toString();
  const url = `${BaseURL}${endpoint}${queryString ? `?${queryString}` : ''}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return downloadBlobResponse(response, fallbackFilename);
};

export const salaryAdvanceApi = createCrudApi(BASE, {
  listPath: '/fetch-all/',
  detailPath: '/fetch-advance/',
  // The salary advances backend exposes collection-level model history on `/history/`.
  modelHistoryPath: '/history/',
  defaultPageSize: 10,
  custom: ({ base, http, normalizeParams }) => ({
    /**
     * Not-migrated Emergency Advance records the create modal can import.
     * Importing one sends `source_emergency_record` with the create payload.
     */
    getImportableEmergencyRecords: ({ companyId, employeeId, search, page = 1, pageSize = 50 } = {}) =>
      http.get(`${base}/importable-emergency-records/`, {
        params: {
          ...normalizeParams({ companyId, employeeId, search }),
          page,
          page_size: pageSize,
        },
      }),

    /**
     * The basic-salary / projected-net-pay caps for `employeeId` against a period.
     * `loanAdjustments` (`[{loan, amount}]`) prices the salary with HR's skipped or reduced
     * loan installments; omitted, the excluded advance's saved ones apply.
     */
    getAdvanceHeadroom: ({
      employeeId,
      recoveryStartPeriod,
      excludeAdvance,
      loanAdjustments,
      outstandingSkips,
    } = {}) =>
      http.get(`${base}/advance-headroom/`, {
        params: {
          ...(employeeId ? { employee: employeeId } : {}),
          ...(recoveryStartPeriod ? { recovery_start_period: recoveryStartPeriod } : {}),
          ...(excludeAdvance ? { exclude_advance: excludeAdvance } : {}),
          ...(loanAdjustments
            ? {
                loan_adjustments:
                  typeof loanAdjustments === 'string'
                    ? loanAdjustments
                    : JSON.stringify(loanAdjustments),
              }
            : {}),
          ...(outstandingSkips
            ? {
                outstanding_skips:
                  typeof outstandingSkips === 'string'
                    ? outstandingSkips
                    : JSON.stringify(outstandingSkips),
              }
            : {}),
        },
      }),

    submit: (id) => http.post(`${base}/${id}/submit/`),

    /**
     * Pay out an approved advance and post the ERP voucher.
     */
    disburse: (id, payload = {}) => http.post(`${base}/${id}/disburse/`, payload),

    /**
     * Pay out several approved advances on ONE voucher.
     */
    disburseBatch: (items, payload = {}) =>
      http.post(`${base}/disburse-batch/`, { ...payload, items }),

    voidDisbursement: (disbursementId, payload = {}) =>
      http.post(`${base}/${disbursementId}/void-disbursement/`, payload),

    /** Disbursements against one advance, each with the ERP voucher it produced. */
    getDisbursements: (id) => http.get(`${base}/${id}/disbursements/`),

    /** Pay what is left of an advance as part of its period's approved salary. */
    convertToSalaryPayment: (id, payload = {}) =>
      http.post(`${base}/${id}/convert-to-salary-payment/`, payload),

    /** Bank accounts an advance may be paid from. Proxied from ERP, which owns the list. */
    getErpBankAccounts: (companyId) =>
      http.get(`${base}/erp-bank-accounts/`, { params: { company_id: companyId } }),

    getCompanyStatistics: (params = {}) =>
      http.get(`${base}/company-statistics/`, { params: normalizeParams(params) }),

    /**
     * Recovery schedule + advance history for the employee who holds this advance.
     */
    getEmployeeStatistics: (advanceId, employeeId) =>
      http.get(`${base}/employee-statistics/`, {
        params: {
          advance_id: advanceId,
          ...(employeeId ? { employee_id: employeeId } : {}),
        },
      }),

    exportReports: async (format, params = {}) => {
      const queryParams = serializeExportParams(params, {
        companyId: 'company_id',
        employeeId: 'employee_id',
        status: 'status_filter',
      });
      if (!queryParams.get('company_id')) {
        console.warn('[salaryAdvanceApi.exportReports] Ignored call: company_id is required.');
        throw new Error('Company ID is required');
      }
      const endpoint = format === 'excel' ? `${base}/export-excel/` : `${base}/export-pdf/`;
      const fallbackFilename =
        format === 'excel' ? 'salary_advance_reports.xlsx' : 'salary_advance_reports.pdf';
      return downloadAdvanceBlob(endpoint, queryParams, fallbackFilename);
    },

    exportPeriodicBreakdown: async (format, params = {}) => {
      const queryParams = serializeExportParams(params, {
        companyId: 'company_id',
        employeeId: 'employee_id',
        status: 'status_filter',
      });
      queryParams.set('export_type', format);
      if (!queryParams.get('company_id')) {
        console.warn('[salaryAdvanceApi.exportPeriodicBreakdown] Ignored call: company_id is required.');
        throw new Error('Company ID is required');
      }
      const fallbackFilename =
        format === 'excel'
          ? 'salary_advance_periodic_breakdown.xlsx'
          : 'salary_advance_periodic_breakdown.pdf';
      return downloadAdvanceBlob(
        `${base}/export-employee-advance-breakdown/`,
        queryParams,
        fallbackFilename
      );
    },

    exportCompanyReport: async (format, params = {}) => {
      const queryParams = serializeExportParams(params, { companyId: 'company_id' });
      const pathSuffix = format === 'excel' ? 'company/excel/' : 'company/';
      const fallbackFilename =
        format === 'excel'
          ? 'company_wise_salary_advance_report.xlsx'
          : 'company_wise_salary_advance_report.pdf';
      return downloadAdvanceBlob(`${base}/reports/${pathSuffix}`, queryParams, fallbackFilename);
    },

    exportPayPeriodReport: async (format, params = {}) => {
      const queryParams = serializeExportParams(params, {
        companyId: 'company_id',
        payPeriodId: 'pay_period_id',
      });
      const pathSuffix = format === 'excel' ? 'pay-period/excel/' : 'pay-period/';
      const fallbackFilename =
        format === 'excel'
          ? 'pay_period_wise_salary_advance_report.xlsx'
          : 'pay_period_wise_salary_advance_report.pdf';
      return downloadAdvanceBlob(`${base}/reports/${pathSuffix}`, queryParams, fallbackFilename);
    },

    exportEmployeeReport: async (format, params = {}) => {
      const queryParams = serializeExportParams(params, {
        companyId: 'company_id',
        employeeId: 'employee_id',
      });
      const pathSuffix = format === 'excel' ? 'employee/excel/' : 'employee/';
      const fallbackFilename =
        format === 'excel'
          ? 'employee_wise_salary_advance_report.xlsx'
          : 'employee_wise_salary_advance_report.pdf';
      return downloadAdvanceBlob(`${base}/reports/${pathSuffix}`, queryParams, fallbackFilename);
    },

    statementPdfPath: (id) => `${base}/reports/${id}/advance-detail/`,
  }),
});

export default salaryAdvanceApi;
