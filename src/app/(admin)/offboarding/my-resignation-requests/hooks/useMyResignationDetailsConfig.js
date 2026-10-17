import { useMemo } from 'react';
import { buildMyResignationDetailsSections } from '../config/detail.config';

export { buildMyResignationDetailsSections };

/**
 * useMyResignationDetailsConfig Hook
 * Declarative details section configuration for My Resignation Requests.
 * Re-exports the canonical pure section builder from detail.config.js for complete DRY compliance.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useMyResignationDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildMyResignationDetailsSections(details), [details]);
  return { sections };
};

export default useMyResignationDetailsConfig;
