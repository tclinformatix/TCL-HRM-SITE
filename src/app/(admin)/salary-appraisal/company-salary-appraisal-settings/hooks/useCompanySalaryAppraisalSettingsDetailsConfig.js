import { useMemo } from 'react';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_DETAIL_CONFIG } from '../config/detail.config';

/**
 * Pure function to build salary appraisal settings details sections (delegated to detail.config.js)
 */
export const buildCompanySalaryAppraisalSettingsDetailsSections =
  COMPANY_SALARY_APPRAISAL_SETTINGS_DETAIL_CONFIG.sections;

/**
 * Declarative details sections hook
 */
export const useCompanySalaryAppraisalSettingsDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => (details ? buildCompanySalaryAppraisalSettingsDetailsSections(details) : []),
    [details]
  );

  return { sections };
};

export default useCompanySalaryAppraisalSettingsDetailsConfig;
