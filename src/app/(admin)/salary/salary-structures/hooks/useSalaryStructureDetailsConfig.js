import { useMemo } from 'react';
import {
  buildSalaryStructureDetailsSections,
  SALARY_STRUCTURE_DETAILS_ACTIONS,
  SALARY_STRUCTURE_DETAILS_CONFIG,
} from '../config/detail.config';

export {
  buildSalaryStructureDetailsSections,
  SALARY_STRUCTURE_DETAILS_ACTIONS,
  SALARY_STRUCTURE_DETAILS_CONFIG,
};

/**
 * Hook to return declarative details sections configuration for Salary Structures.
 */
export function useSalaryStructureDetailsConfig({ details } = {}) {
  const sections = useMemo(() => buildSalaryStructureDetailsSections(details), [details]);
  return { sections };
}

export default useSalaryStructureDetailsConfig;
