'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { chequeApi } from '../utils/chequeApi';
import { toArray } from '../utils/helper';

export function useChequeBankAccounts(companyId) {
  const { data: bankAccountsRes, isLoading } = useQuery({
    queryKey: ['cheque-mgmt-bank-accounts', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => chequeApi.lookups.bankAccounts(companyId),
  });

  const bankAccounts = useMemo(
    () => toArray(bankAccountsRes?.bank_accounts),
    [bankAccountsRes?.bank_accounts]
  );

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  return {
    bankAccounts,
    bankAccountOptions,
    isLoading,
  };
}

export default useChequeBankAccounts;
