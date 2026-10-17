import { useMemo } from 'react';
import {
  buildResignationPolicyDetailsSections,
  RESIGNATION_POLICY_DETAIL_CONFIG,
} from '../config/detail.config';

export { buildResignationPolicyDetailsSections, RESIGNATION_POLICY_DETAIL_CONFIG };

/**
 * useResignationPolicyDetailsConfig Hook
 * Declarative details section configuration for Resignation Policy.
 *
 * @param {object} params
 * @param {object} params.details - Policy details
 * @returns {object} { sections }
 */
export const useResignationPolicyDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildResignationPolicyDetailsSections(details), [details]);
  return { sections };
};

export default useResignationPolicyDetailsConfig;
