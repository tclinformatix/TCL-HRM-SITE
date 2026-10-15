import { useMemo } from 'react';
import { buildSalaryIncrementDetailsSections } from '../config/detail.config';

export { buildSalaryIncrementDetailsSections };

/**
 * Declarative details sections hook (retained for backward compatibility)
 */
export const useSalaryIncrementDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildSalaryIncrementDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useSalaryIncrementDetailsConfig;
