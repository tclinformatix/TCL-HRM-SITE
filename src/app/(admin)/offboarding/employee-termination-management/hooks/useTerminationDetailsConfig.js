import { useMemo } from 'react';
import {
  buildTerminationDetailsSections,
  TERMINATION_DETAIL_CONFIG,
} from '../config/detail.config';

export { buildTerminationDetailsSections, TERMINATION_DETAIL_CONFIG };

/**
 * useTerminationDetailsConfig Hook
 * Declarative details section configuration for Employee Termination Management.
 *
 * @param {object} params
 * @param {object} params.details - Record details from API
 * @returns {object} { sections }
 */
export const useTerminationDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildTerminationDetailsSections(details), [details]);
  return { sections };
};

export default useTerminationDetailsConfig;
