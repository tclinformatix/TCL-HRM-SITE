import { useMemo } from 'react';
import {
  buildTerminationPolicyDetailsSections,
  TERMINATION_POLICY_DETAIL_CONFIG,
} from '../config/detail.config';

export { buildTerminationPolicyDetailsSections, TERMINATION_POLICY_DETAIL_CONFIG };

/**
 * useTerminationPolicyDetailsConfig Hook
 * Declarative details section configuration for Termination Policy.
 *
 * @param {object} params
 * @param {object} params.details - Policy details
 * @returns {object} { sections }
 */
export const useTerminationPolicyDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildTerminationPolicyDetailsSections(details), [details]);
  return { sections };
};

export default useTerminationPolicyDetailsConfig;
