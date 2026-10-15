import { useMemo } from 'react';
import { AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG } from '../config/detail.config';

/**
 * Pure function to build automated salary appraisal details sections.
 * Delegates to canonical detail.config.js sections resolver.
 *
 * @param {object} details - Appraisal record data
 * @returns {Array} List of section configurations
 */
export const buildAutomatedSalaryAppraisalDetailsSections = (details = {}) => {
  return AUTOMATED_SALARY_APPRAISAL_DETAIL_CONFIG.sections(details);
};

/**
 * Declarative details sections hook
 */
export const useAutomatedSalaryAppraisalDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildAutomatedSalaryAppraisalDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useAutomatedSalaryAppraisalDetailsConfig;
