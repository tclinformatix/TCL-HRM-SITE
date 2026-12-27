'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CrudSubTable } from '@/core';
import { LOAN_SETTLEMENT_CONFIG, MY_LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import { buildSettlementColumns } from '../config/table.config';
import { mySettlementHref, settlementHref } from '../utils/settlementFormat';

/**
 * The settlements raised on one loan, or with no `loanId` every one the employee raised.
 *
 * @param {object} props.api - `loanSettlementApi` or `myLoanSettlementApi`
 * @param {boolean} [props.hideWhenEmpty] - most loans have none, so a detail page leaves it out
 */
export default function LoanSettlementsCard({
  api,
  loanId = null,
  companyId = '',
  enabled = true,
  hideWhenEmpty = false,
  headerActions = null,
  guideId,
}) {
  const { own } = api;
  const router = useRouter();
  const { queryKey } = own ? MY_LOAN_SETTLEMENT_CONFIG : LOAN_SETTLEMENT_CONFIG;
  const { data, isLoading, error } = useQuery({
    queryKey: [queryKey, 'for-loan', loanId ? String(loanId) : 'all'],
    queryFn: () => api.get({ ...(loanId ? { loan_id: loanId } : {}), page_size: 100 }),
    enabled,
  });
  const columns = useMemo(() => buildSettlementColumns({ own }), [own]);
  const rows = data?.results || [];

  if (!enabled || (hideWhenEmpty && !rows.length && !error)) return null;

  const open = (row) =>
    router.push((own ? mySettlementHref : settlementHref)(row.id, row.company_id || companyId));

  return (
    <CrudSubTable
      tableKey="settlements"
      title="Loan Settlements"
      titleIcon="solar:card-recive-broken"
      data={rows}
      columns={columns}
      loading={isLoading}
      syncUrl={false}
      colProps={false}
      headerActions={headerActions}
      onRowClick={open}
      rowActions={[
        { key: 'view', label: 'Open settlement', icon: 'solar:eye-broken', onClick: open },
      ]}
      emptyText={error ? error.message || 'Failed to load settlements.' : 'No settlements yet.'}
      guideId={guideId}
    />
  );
}
