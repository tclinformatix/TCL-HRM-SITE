import { useMemo } from 'react';
import { buildMyInvestmentRequestDetailsSections } from '../config/detail.config';

export { buildMyInvestmentRequestDetailsSections };

/**
 * useMyInvestmentRequestDetailsConfig Hook
 * Declarative details sections hook for My Investment Requests.
 * Re-exports canonical sections builder from detail.config.js for backward compatibility.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useMyInvestmentRequestDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildMyInvestmentRequestDetailsSections(details), [details]);
  return { sections };
};

export default useMyInvestmentRequestDetailsConfig;
