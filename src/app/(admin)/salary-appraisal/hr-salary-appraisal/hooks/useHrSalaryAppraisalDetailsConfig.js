import { useMemo } from 'react';
import { buildHrSalaryAppraisalDetailsSections } from '../config/detail.config';

export { buildHrSalaryAppraisalDetailsSections };

/**
 * Declarative details sections hook (retained for backward compatibility)
 */
export const useHrSalaryAppraisalDetailsConfig = ({ details } = {}) => {
  const sections = useMemo(
    () => buildHrSalaryAppraisalDetailsSections(details),
    [details]
  );

  return { sections };
};

export default useHrSalaryAppraisalDetailsConfig;

