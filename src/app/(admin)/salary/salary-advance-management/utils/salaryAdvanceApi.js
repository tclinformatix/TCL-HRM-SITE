import BaseURL from '@/components/utils/BaseURL';
import { http } from '@/utils/httpClient';
import { secureTokenManager } from '@/utils/secureTokenManager';
import downloadBlobResponse from '@/utils/downloadBlob';
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath;
const API_BASE_URL = BaseURL;

export const salaryAdvanceApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Not-migrated Emergency Advance records the create modal can import.
   * Importing one sends `source_emergency_record` with the create payload.
   */
  getImportableEmergencyRecords: ({ companyId, employeeId, search, page = 1, pageSize = 50 } = {}) => {
    const params = {
      ...(companyId ? { company_id: companyId } : {}),
      ...(employeeId ? { employee_id: employeeId } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: pageSize,
    };
    return http.get(`${BASE}/importable-emergency-records/`, { params });
  },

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
  } = {}) => {
    const params = {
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
    };
    return http.get(`${BASE}/advance-headroom/`, { params });
  },

  get: ({
    companyId,
    company_id,
    status,
    employeeId,
    employee_id,
    pay_period_id,
    start_date,
    end_date,
    startDate,
    endDate,
    search,
    page = 1,
    pageSize = 10,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(status ? { status } : {}),
      ...(employeeId || employee_id ? { employee_id: employeeId || employee_id } : {}),
      ...(pay_period_id ? { pay_period_id } : {}),
      ...(start_date || startDate ? { start_date: start_date || startDate } : {}),
      ...(end_date || endDate ? { end_date: end_date || endDate } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: page_size || pageSize,
      ...rest,
    };
    return http.get(`${BASE}/fetch-all/`, { params });
  },

  getById: (id, options = {}) => http.get(`${BASE}/${id}/fetch-advance/`, options),

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/history/`;
    return http.get(url);
  },

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  /**
   * Pay out an approved advance and post the ERP voucher.
   */
  disburse: (id, payload = {}) => http.post(`${BASE}/${id}/disburse/`, payload),

  /**
   * Pay out several approved advances on ONE voucher.
   */
  disburseBatch: (items, payload = {}) => http.post(`${BASE}/disburse-batch/`, { ...payload, items }),

  voidDisbursement: (disbursementId, payload = {}) =>
    http.post(`${BASE}/${disbursementId}/void-disbursement/`, payload),

  /** Disbursements against one advance, each with the ERP voucher it produced. */
  getDisbursements: (id) => http.get(`${BASE}/${id}/disbursements/`),

  /** Pay what is left of an advance as part of its period's approved salary. */
  convertToSalaryPayment: (id, payload = {}) =>
    http.post(`${BASE}/${id}/convert-to-salary-payment/`, payload),

  /** Bank accounts an advance may be paid from. Proxied from ERP, which owns the list. */
  getErpBankAccounts: (companyId) =>
    http.get(`${BASE}/erp-bank-accounts/`, { params: { company_id: companyId } }),

  getCompanyStatistics: ({ companyId, company_id, pay_period_id, start_date, end_date } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(pay_period_id ? { pay_period_id } : {}),
      ...(start_date ? { start_date } : {}),
      ...(end_date ? { end_date } : {}),
    };
    return http.get(`${BASE}/company-statistics/`, { params });
  },

  /**
   * Recovery schedule + advance history for the employee who holds this advance.
   */
  getEmployeeStatistics: (advanceId, employeeId) => {
    const params = {
      advance_id: advanceId,
      ...(employeeId ? { employee_id: employeeId } : {}),
    };
    return http.get(`${BASE}/employee-statistics/`, { params });
  },

  exportReports: async (format, params = {}) => {
    const queryParams = new URLSearchParams();
    const cleanParams = {};

    Object.entries(params).forEach(([key, value]) => {
      let paramKey = key;
      if (key === 'companyId') paramKey = 'company_id';
      if (key === 'employeeId') paramKey = 'employee_id';
      if (key === 'status') paramKey = 'status_filter';
      if (key === 'status_filter') paramKey = 'status_filter';
      if (key === 'start_date') paramKey = 'start_date';
      if (key === 'end_date') paramKey = 'end_date';
      if (key === 'location_id') paramKey = 'location_id';

      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        cleanParams[paramKey] = String(value);
      }
    });

    if (!cleanParams.company_id) {
      console.warn('[salaryAdvanceApi.exportReports] Ignored call: company_id is required.');
      throw new Error('Company ID is required');
    }

    Object.entries(cleanParams).forEach(([key, value]) => {
      queryParams.set(key, value);
    });

    const endpoint = format === 'excel'
      ? `${BASE}/export-excel/`
      : `${BASE}/export-pdf/`;

    const token = secureTokenManager.getToken('access_token');
    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const response = await fetch(
      `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
      { headers }
    );

    const fallbackFilename = format === 'excel' ? 'salary_advance_reports.xlsx' : 'salary_advance_reports.pdf';
    return downloadBlobResponse(response, fallbackFilename);
  },

  exportPeriodicBreakdown: async (format, params = {}) => {
    const queryParams = new URLSearchParams();
    const cleanParams = {
      export_type: format,
    };

    Object.entries(params).forEach(([key, value]) => {
      let paramKey = key;
      if (key === 'companyId') paramKey = 'company_id';
      if (key === 'employeeId') paramKey = 'employee_id';
      if (key === 'status') paramKey = 'status_filter';
      if (key === 'status_filter') paramKey = 'status_filter';
      if (key === 'location_id') paramKey = 'location_id';
      if (key === 'pay_period_id') paramKey = 'pay_period_id';

      if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
        cleanParams[paramKey] = String(value);
      }
    });

    if (!cleanParams.company_id) {
      console.warn('[salaryAdvanceApi.exportPeriodicBreakdown] Ignored call: company_id is required.');
      throw new Error('Company ID is required');
    }

    Object.entries(cleanParams).forEach(([key, value]) => {
      queryParams.set(key, value);
    });

    const endpoint = `${BASE}/export-employee-advance-breakdown/`;
    const token = secureTokenManager.getToken('access_token');
    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const response = await fetch(
      `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
      { headers }
    );

    const fallbackFilename = format === 'excel' ? 'salary_advance_periodic_breakdown.xlsx' : 'salary_advance_periodic_breakdown.pdf';
    return downloadBlobResponse(response, fallbackFilename);
  },

  exportCompanyReport: async (format, params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        const apiKey = key === 'companyId' ? 'company_id' : key;
        queryParams.append(apiKey, value);
      }
    });
    const pathSuffix = format === 'excel' ? 'company/excel/' : 'company/';
    const url = `${API_BASE_URL}${BASE}/reports/${pathSuffix}?${queryParams.toString()}`;
    const token = secureTokenManager.getToken('access_token');
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const fallbackFilename = format === 'excel' ? 'company_wise_salary_advance_report.xlsx' : 'company_wise_salary_advance_report.pdf';
    return downloadBlobResponse(response, fallbackFilename);
  },

  exportPayPeriodReport: async (format, params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        const apiKey = key === 'companyId' ? 'company_id' : key === 'payPeriodId' || key === 'pay_period_id' ? 'pay_period_id' : key;
        queryParams.append(apiKey, value);
      }
    });
    const pathSuffix = format === 'excel' ? 'pay-period/excel/' : 'pay-period/';
    const url = `${API_BASE_URL}${BASE}/reports/${pathSuffix}?${queryParams.toString()}`;
    const token = secureTokenManager.getToken('access_token');
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const fallbackFilename = format === 'excel' ? 'pay_period_wise_salary_advance_report.xlsx' : 'pay_period_wise_salary_advance_report.pdf';
    return downloadBlobResponse(response, fallbackFilename);
  },

  exportEmployeeReport: async (format, params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        const apiKey = key === 'companyId' ? 'company_id' : key === 'employeeId' || key === 'employee_id' ? 'employee_id' : key;
        queryParams.append(apiKey, value);
      }
    });
    const pathSuffix = format === 'excel' ? 'employee/excel/' : 'employee/';
    const url = `${API_BASE_URL}${BASE}/reports/${pathSuffix}?${queryParams.toString()}`;
    const token = secureTokenManager.getToken('access_token');
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const fallbackFilename = format === 'excel' ? 'employee_wise_salary_advance_report.xlsx' : 'employee_wise_salary_advance_report.pdf';
    return downloadBlobResponse(response, fallbackFilename);
  },

  statementPdfPath: (id) => `${BASE}/reports/${id}/advance-detail/`,
};

export default salaryAdvanceApi;
