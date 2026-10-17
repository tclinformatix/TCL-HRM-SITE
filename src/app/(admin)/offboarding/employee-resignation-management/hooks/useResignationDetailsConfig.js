import { useMemo } from 'react';
import { buildResignationDetailsSections } from '../config/detail.config';

export { buildResignationDetailsSections };

/**
 * useResignationDetailsConfig Hook
 * Declarative details section configuration for Employee Resignation Management.
 * Re-exports the canonical pure section builder from detail.config.js for complete DRY compliance.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useResignationDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildResignationDetailsSections(details), [details]);
  return { sections };
};

export default useResignationDetailsConfig;
