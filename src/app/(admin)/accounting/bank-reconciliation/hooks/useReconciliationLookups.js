'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reconciliationApi } from '../utils/reconciliationApi';

export function useReconciliationLookups(companyId) {
  const { data: companyUtils, isLoading } = useQuery({
    queryKey: ['bank-reconciliation-utils', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => reconciliationApi.lookups.utils(companyId),
  });

  const bankAccounts = useMemo(
    () => companyUtils?.bank_accounts || [],
    [companyUtils?.bank_accounts]
  );

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  const bankStatementStatuses = useMemo(
    () => companyUtils?.bank_statement_status || {},
    [companyUtils?.bank_statement_status]
  );

  return {
    bankAccounts,
    bankAccountOptions,
    bankStatementStatuses,
    isLoading,
  };
}

export default useReconciliationLookups;
