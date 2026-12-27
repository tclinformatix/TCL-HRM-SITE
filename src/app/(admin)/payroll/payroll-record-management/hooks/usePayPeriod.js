import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { payrollRecordApi } from '../utils/payrollRecordApi';

/** The pay period in the URL, or else the newest one with records. */
export const usePayPeriod = (companyId) => {
  const chosenId = useSearchParams()?.get('pay_period_id') || '';
  const latest = useQuery({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'latest-period', companyId],
    queryFn: () => payrollRecordApi.getUtils({ pay_period: 'true', company_id: companyId }),
    enabled: Boolean(companyId && !chosenId),
    staleTime: 60 * 1000,
  });
  return {
    periodId: chosenId || String(latest.data?.payperiods?.results?.[0]?.id || ''),
    loading: latest.isLoading,
    error: latest.error,
  };
};

export default usePayPeriod;
