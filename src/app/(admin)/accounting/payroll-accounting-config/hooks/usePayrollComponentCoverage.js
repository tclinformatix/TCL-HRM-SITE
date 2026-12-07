import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  hrmComponentCatalogueApi,
  payrollComponentMapApi,
} from '../utils/payrollMapApi';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

const unwrapPayrollCatalog = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.allowances)) return res.allowances;
  if (Array.isArray(res?.deductions)) return res.deductions;
  return unwrapUtilsList(res);
};

export function usePayrollComponentCoverage({
  erpCompanyId,
  hrmCompanyId,
  config = null,
}) {
  const queryClient = useQueryClient();
  const enabled = Boolean(erpCompanyId);

  const { data, isFetching: loading } = useQuery({
    queryKey: [
      'payroll-component-coverage',
      erpCompanyId,
      hrmCompanyId || '',
      Boolean(config?.allowance_expense_default),
      Boolean(config?.other_deductions_payable_default),
    ],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const [mappingsRes, allowancesRes, deductionsRes] = await Promise.all([
        payrollComponentMapApi.getMappings(erpCompanyId).catch(() => []),
        hrmComponentCatalogueApi.getAllowanceTypes(hrmCompanyId).catch(() => []),
        hrmComponentCatalogueApi.getDeductionTypes(hrmCompanyId).catch(() => []),
      ]);

      const mappings = unwrapPayrollCatalog(mappingsRes);
      const allowances = unwrapPayrollCatalog(allowancesRes);
      const deductions = unwrapPayrollCatalog(deductionsRes);

      const mapped = new Set(
        mappings
          .filter((m) => m.is_active !== false)
          .map(
            (m) =>
              `${m.component_kind}:${m.component_ref_id ?? m.component_reference}`
          )
      );

      const hasAllowanceDefault = Boolean(config?.allowance_expense_default);
      const hasDeductionDefault = Boolean(config?.other_deductions_payable_default);

      const unmappedAllowances = allowances.filter((a) => !mapped.has(`ALLOWANCE:${a.id}`));
      const unmappedDeductions = deductions.filter((d) => !mapped.has(`DEDUCTION:${d.id}`));
      const unmappedCount = unmappedAllowances.length + unmappedDeductions.length;

      const unpostable = [
        ...(!hasAllowanceDefault
          ? unmappedAllowances.map((a) => ({
              kind: 'ALLOWANCE',
              name: a.allowance_name || a.name || String(a.id),
            }))
          : []),
        ...(!hasDeductionDefault
          ? unmappedDeductions.map((d) => ({
              kind: 'DEDUCTION',
              name: d.deduction_name || d.name || String(d.id),
            }))
          : []),
      ];

      const totalCount = allowances.length + deductions.length;
      return {
        unmappedCount,
        totalCount,
        mappedCount: totalCount - unmappedCount,
        unpostable,
      };
    },
  });

  const refresh = useCallback(() => {
    if (!erpCompanyId) return Promise.resolve();
    return queryClient.invalidateQueries({
      queryKey: ['payroll-component-coverage', erpCompanyId],
    });
  }, [erpCompanyId, queryClient]);

  return {
    unmappedCount: enabled ? data?.unmappedCount ?? 0 : 0,
    totalCount: enabled ? data?.totalCount ?? 0 : 0,
    mappedCount: enabled ? data?.mappedCount ?? 0 : 0,
    unpostable: enabled ? data?.unpostable ?? [] : [],
    loading,
    refresh,
  };
}

export default usePayrollComponentCoverage;
