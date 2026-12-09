import BaseURL from '@/components/utils/BaseURL';
import { createCrudApi } from '@/core';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { PAYROLL_SETTINGS_CONFIG } from '../config/module.config';

const ROOT = PAYROLL_SETTINGS_CONFIG.apiBasePath;

const isMissingSettingsError = (status, message = '') =>
  status === 404 ||
  (status === 400 && /no\s+[\w\s]+matches the given query|not\s+found/i.test(String(message)));

const fetchCompanyPayrollSettings = async (base, companyId) => {
  if (!companyId) return null;
  const response = await authenticatedFetch(
    `${BaseURL}${base}/company-payroll-settings/?company_id=${encodeURIComponent(companyId)}`,
    { method: 'GET' }
  );
  if (response.status === 404) return null;
  try {
    return await handleApiError(response);
  } catch (err) {
    if (isMissingSettingsError(response.status, err?.message)) {
      return null;
    }
    if (err && typeof err === 'object') {
      err.status = response.status;
    }
    throw err;
  }
};

export const payrollSettingsApi = createCrudApi(ROOT, {
  listPath: '/company-payroll-settings/',
  custom: ({ base, http }) => ({
    getCompanySettings: (companyId) => fetchCompanyPayrollSettings(base, companyId),
    getConfig: (companyId) => fetchCompanyPayrollSettings(base, companyId),
    getLookups: () => http.get(`${base}/utils/`, { params: { static: 'true' } }),
  }),
});

export default payrollSettingsApi;
