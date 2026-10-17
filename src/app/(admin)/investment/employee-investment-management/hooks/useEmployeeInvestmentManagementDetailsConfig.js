import { useMemo } from 'react';
import { buildEmployeeInvestmentDetailsSections } from '../config/detail.config';

export { buildEmployeeInvestmentDetailsSections };

/**
 * useEmployeeInvestmentManagementDetailsConfig Hook
 * Declarative details sections hook for Employee Investment Management.
 * Re-exports the canonical sections builder from detail.config.js for backward compatibility.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useEmployeeInvestmentManagementDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildEmployeeInvestmentDetailsSections(details), [details]);
  return { sections };
};

export default useEmployeeInvestmentManagementDetailsConfig;
