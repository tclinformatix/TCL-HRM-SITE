import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { showToast, useUrlFilter } from '@/core';
import { reportApi } from '../../utils/reportApi';

/**
 * Drives the Trial Balance / Account Movement screen via TanStack Query.
 *
 * Owns the drill-down stack of parent accounts (the breadcrumb trail) and
 * queries `fetch-accounting-movement` whenever the top of the stack, the
 * company, or the date window changes.
 */
export const useReportData = ({ companyId, startDate, endDate, accountsById }) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const accountId = searchParams.get('account') || '';
  const pathParam = searchParams.get('path') || '';

  // Derive the stack from search parameters using accountsById.
  const stack = useMemo(() => {
    if (!pathParam) {
      if (accountId) {
        const acc = accountsById?.get(String(accountId));
        if (acc) return [{ id: acc.id, code: acc.code, name: acc.name }];
      }
      return [];
    }
    return pathParam
      .split(',')
      .map((id) => {
        const acc = accountsById?.get(String(id));
        return acc ? { id: acc.id, code: acc.code, name: acc.name } : null;
      })
      .filter(Boolean);
  }, [pathParam, accountId, accountsById]);

  const current = stack[stack.length - 1] || null;

  const {
    data: movement = null,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['accounting-movement', companyId, current?.id, startDate, endDate],
    queryFn: () =>
      reportApi.fetchMovement({
        companyId,
        accountId: current.id,
        startDate,
        endDate,
      }),
    enabled: Boolean(companyId && current?.id),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) {
      showToast(error.message || 'Failed to load account movement', 'danger');
    }
  }, [error]);

  /** Pick a fresh root account from the picker — starts a new breadcrumb trail. */
  const selectRoot = useCallback(
    (account) => {
      if (account) {
        patchUrl({ account: String(account.id), path: String(account.id) });
      } else {
        patchUrl({}, ['account', 'path']);
      }
    },
    [patchUrl]
  );

  /** Drill into a parent child row (pushes onto the trail). */
  const drillInto = useCallback(
    (account) => {
      const currentPathIds = stack.map((node) => String(node.id));
      const newPathIds = [...currentPathIds, String(account.id)];
      patchUrl({ account: String(account.id), path: newPathIds.join(',') });
    },
    [stack, patchUrl]
  );

  /** Jump to a breadcrumb level (truncates the trail). */
  const goTo = useCallback(
    (index) => {
      const sliced = stack.slice(0, index + 1);
      const slicedIds = sliced.map((node) => String(node.id));
      const activeAccount = sliced[sliced.length - 1];
      if (activeAccount) {
        patchUrl({ account: String(activeAccount.id), path: slicedIds.join(',') });
      } else {
        patchUrl({}, ['account', 'path']);
      }
    },
    [stack, patchUrl]
  );

  const reset = useCallback(() => {
    patchUrl({}, ['account', 'path']);
  }, [patchUrl]);

  return {
    stack,
    current,
    movement,
    loading: isLoading || isFetching,
    error,
    refetch,
    selectRoot,
    drillInto,
    goTo,
    reset,
  };
};
