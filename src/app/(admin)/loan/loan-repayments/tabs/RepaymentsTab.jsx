'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton, KpiStrip, formatCurrency, useWorkspaceList } from '@/core';
import { useDownload } from '@/app/(admin)/payroll/payroll-record-management/hooks/useDownload';
import RepaymentFilters, { DATE_FIELDS, WHO_FIELDS } from '../components/RepaymentFilters';
import RepaymentTable from '../components/RepaymentTable';
import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';
import { buildRepaymentColumns } from '../config/table.config';
import { loanRepaymentApi } from '../utils/loanRepaymentApi';
import {
  REPAYMENT_SOURCE_OPTIONS,
  amountOf,
  loanHref,
  settlementHref,
} from '../utils/settlementFormat';

const FIELDS = [
  ...DATE_FIELDS,
  {
    key: 'source',
    label: 'Paid Through',
    placeholder: 'Any source',
    options: REPAYMENT_SOURCE_OPTIONS,
  },
  ...WHO_FIELDS,
];

/** Every repayment, whether payroll deducted it or the employee paid it in. */
export default function RepaymentsTab({ companyId, can }) {
  const router = useRouter();
  const { downloading, download } = useDownload();

  const list = useWorkspaceList({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'browse', companyId],
    queryFn: ({ page, pageSize, filters }) =>
      loanRepaymentApi.browse({ company_id: companyId, ...filters, page, page_size: pageSize }),
    enabled: Boolean(companyId),
    filterKeys: [...FIELDS.map((field) => field.key), 'loan_id'],
    defaultPageSize: 20,
    errorMessage: 'Failed to load loan repayments.',
  });
  const { activeFilters, handleFilterChange } = list;

  const { data: summary } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'summary', companyId, activeFilters],
    queryFn: () => loanRepaymentApi.summary({ company_id: companyId, ...activeFilters }),
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });

  const totals = summary?.repayments;
  const showInterest = amountOf(totals?.interest) > 0;
  const columns = useMemo(
    () => buildRepaymentColumns({ companyId, showInterest }),
    [companyId, showInterest]
  );

  const kpis = totals
    ? [
        {
          key: 'total',
          label: 'Total Repaid',
          value: formatCurrency(totals.amount),
          sub: showInterest
            ? `${formatCurrency(totals.interest)} of it interest`
            : `${totals.count} repayments`,
          variant: 'success',
        },
        ...summary.by_source
          .filter((row) => row.count > 0 || row.source === activeFilters.source)
          .map((row) => {
            const active = activeFilters.source === row.source;
            return {
              key: row.source,
              label: `Through ${row.label}`,
              value: formatCurrency(row.amount),
              sub: active ? 'Show all' : `${row.count} repayments`,
              variant: 'primary',
              active,
              onClick: () => handleFilterChange('source', active ? '' : row.source),
            };
          }),
      ]
    : [];

  const open = (row) =>
    router.push(
      row.settlement_id
        ? settlementHref(row.settlement_id, row.company_id)
        : loanHref(row.loan_id, row.company_id)
    );

  return (
    <>
      <RepaymentFilters
        companyId={companyId}
        fields={FIELDS}
        list={list}
        guideId="loan-repayments.filters"
      />
      <KpiStrip items={kpis} minWidth={190} guideId="loan-repayments.kpis" />
      <div className="mt-3">
        <RepaymentTable
          list={list}
          companyId={companyId}
          busy={downloading}
          guideId="loan-repayments.list"
          label="Loan Repayments"
          titleIcon="solar:money-bag-broken"
          columns={columns}
          actions={[
            {
              key: 'settlement',
              label: 'Open settlement',
              icon: 'solar:card-recive-broken',
              visibleWhen: (row) => Boolean(row.settlement_id),
              onClick: open,
            },
            {
              key: 'loan',
              label: 'Open loan',
              icon: 'solar:hand-money-broken',
              onClick: (row) => router.push(loanHref(row.loan_id, row.company_id)),
            },
          ]}
          onRowClick={open}
          searchPlaceholder="Search by employee, ID or loan type..."
          emptyText="No loan repayments match these filters."
          searchActions={
            can.export && list.rows.length > 0 ? (
              <AppButton
                variant="outline-success"
                size="sm"
                icon="solar:file-download-broken"
                disabled={downloading}
                onClick={() =>
                  download(() =>
                    loanRepaymentApi.exportExcel({ company_id: companyId, ...activeFilters })
                  )
                }
              >
                Export
              </AppButton>
            ) : null
          }
        />
      </div>
    </>
  );
}
