'use client';

import { useQuery } from '@tanstack/react-query';
import { FEATURE_KEYS } from '@/core';
import { grnApi } from '../utils/grnApi';

/**
 * Read-only GRN transport exchange rate for (currency, receive date) fetched from
 * Accounting -> FX Rates. Cached cleanly by TanStack Query.
 */
export function useTransportRate(companyId, currencyId, receiveDate) {
  const enabled = Boolean(companyId && currencyId);

  const { data, isFetching, error } = useQuery({
    queryKey: [
      FEATURE_KEYS.MANAGE_METERIALS_RECEIVED,
      'transport-rate',
      companyId,
      currencyId,
      receiveDate || '',
    ],
    queryFn: () => grnApi.getTransportRate(companyId, currencyId, receiveDate),
    enabled,
    retry: false,
  });

  if (!enabled) {
    return { rate: null, asOf: null, error: '', loading: false };
  }

  return {
    rate: data?.rate ?? null,
    asOf: data?.as_of ?? null,
    error: error?.message || '',
    loading: isFetching,
  };
}

export default useTransportRate;
