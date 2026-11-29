import applicationTemplateApi, { MODULE_LOAN } from '@/utils/applicationTemplateApi';

/**
 * Loan Settings API service bound to MODULE_LOAN.
 */
export const loanSettingsApi = {
  getUtils: () => applicationTemplateApi.getUtils(MODULE_LOAN),
  getCompanies: () => applicationTemplateApi.getCompanies(MODULE_LOAN),
  getSettings: (companyId) => applicationTemplateApi.getSettings(MODULE_LOAN, companyId),
  saveSettings: (settings, payload) =>
    applicationTemplateApi.saveSettings(MODULE_LOAN, settings, payload),
  listTemplates: (companyId) => applicationTemplateApi.list(MODULE_LOAN, companyId),
  getPlaceholders: () => applicationTemplateApi.placeholders(MODULE_LOAN),
};

export default loanSettingsApi;
