'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { KpiStrip, formatCurrency, useWorkspaceList } from '@/core';
import RepaymentFilters, { WHO_FIELDS } from '../components/RepaymentFilters';
import RepaymentTable from '../components/RepaymentTable';
import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';
import { buildOpenLoanColumns } from '../config/table.config';
import SettlementFormModal from '../modals/SettlementFormModal';
import { loanRepaymentApi, loanSettlementApi } from '../utils/loanRepaymentApi';
import { amountOf, loanHref, settlementHref } from '../utils/settlementFormat';

const FIELDS = [
  ...WHO_FIELDS,
  {
    key: 'in_arrears',
    label: 'Carried Over',
    placeholder: 'All loans',
    options: [{ value: 'true', label: 'Only loans carried over from earlier payrolls' }],
  },
];

/** Loans still being repaid, and the way to settle one. */
export default function OpenLoansTab({ companyId, can }) {
  const router = useRouter();
  const [settling, setSettling] = useState(null);

  const list = useWorkspaceList({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'open-loans', companyId],
    queryFn: ({ page, pageSize, filters }) =>
      loanRepaymentApi.openLoans({ company_id: companyId, ...filters, page, page_size: pageSize }),
    enabled: Boolean(companyId),
    filterKeys: FIELDS.map((field) => field.key),
    defaultPageSize: 20,
    errorMessage: 'Failed to load open loans.',
  });
  const { activeFilters, rows } = list;

  const { data: summary } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'summary', companyId, activeFilters],
    queryFn: () => loanRepaymentApi.summary({ company_id: companyId, ...activeFilters }),
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });

  const showInterest = rows.some((row) => amountOf(row.interest_outstanding) > 0);
  const columns = useMemo(() => buildOpenLoanColumns({ showInterest }), [showInterest]);

  const openLoan = (row) => router.push(loanHref(row.id, row.company_id || companyId));

  return (
    <>
      <RepaymentFilters
        companyId={companyId}
        fields={FIELDS}
        list={list}
        guideId="loan-repayments.open-loan-filters"
      />
      {/* The totals cannot be narrowed to carried-over loans, so they step aside for that. */}
      {summary && !activeFilters.in_arrears && (
        <KpiStrip
          minWidth={190}
          items={[
            { key: 'count', label: 'Open Loans', value: summary.open_loans.count, variant: 'primary' },
            {
              key: 'owed',
              label: 'Still Owed',
              value: formatCurrency(summary.open_loans.outstanding),
              variant: 'danger',
            },
          ]}
        />
      )}
      <div className="mt-3">
        <RepaymentTable
          list={list}
          companyId={companyId}
          guideId="loan-repayments.open-loans"
          label="Open Loans"
          titleIcon="solar:wallet-money-broken"
          columns={columns}
          actions={[
            ...(can.create
              ? [
                  {
                    key: 'settle',
                    label: 'Settle this loan',
                    icon: 'solar:card-recive-broken',
                    visibleWhen: (row) => !row.settlement_id,
                    onClick: setSettling,
                  },
                ]
              : []),
            {
              key: 'settlement',
              label: 'Open settlement',
              icon: 'solar:document-text-broken',
              visibleWhen: (row) => Boolean(row.settlement_id),
              onClick: (row) => router.push(settlementHref(row.settlement_id, companyId)),
            },
            {
              key: 'loan',
              label: 'Open loan',
              icon: 'solar:hand-money-broken',
              onClick: openLoan,
            },
          ]}
          onRowClick={openLoan}
          searchPlaceholder="Search by employee, ID or loan type..."
          emptyText="No open loans match these filters."
        />
      </div>
      <SettlementFormModal
        show={Boolean(settling)}
        onHide={() => setSettling(null)}
        api={loanSettlementApi}
        companyId={companyId}
        loan={
          settling && {
            id: settling.id,
            label: `${settling.employee_full_name} (${settling.employee_id}) · ${settling.loan_type_name}`,
          }
        }
        onSaved={(saved) => router.push(settlementHref(saved.id, companyId))}
        guideId="loan-repayments.settle-modal"
      />
    </>
  );
}
