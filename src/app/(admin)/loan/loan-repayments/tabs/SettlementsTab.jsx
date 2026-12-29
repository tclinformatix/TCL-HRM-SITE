'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton, KpiStrip, formatCurrency, guideAnchor, useModal, useWorkspaceList } from '@/core';
import RepaymentFilters, { DATE_FIELDS, WHO_FIELDS } from '../components/RepaymentFilters';
import RepaymentTable from '../components/RepaymentTable';
import { LOAN_REPAYMENTS_CONFIG, LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import { buildSettlementColumns } from '../config/table.config';
import SettlementFormModal from '../modals/SettlementFormModal';
import { loanRepaymentApi, loanSettlementApi } from '../utils/loanRepaymentApi';
import {
  SETTLEMENT_STATUS_OPTIONS,
  SETTLEMENT_TYPE_OPTIONS,
  settlementHref,
} from '../utils/settlementFormat';

const AWAITING_PAYMENT = 'APPROVED,PARTIALLY_RECEIVED';

const FIELDS = [
  {
    key: 'status',
    label: 'Status',
    placeholder: 'Any status',
    // The combined entry is what the "Awaiting Payment" tile filters by.
    options: [
      { value: AWAITING_PAYMENT, label: 'Payment still expected' },
      ...SETTLEMENT_STATUS_OPTIONS,
    ],
  },
  {
    key: 'settlement_type',
    label: 'Type',
    placeholder: 'Any type',
    options: SETTLEMENT_TYPE_OPTIONS.map(({ value, label }) => ({ value, label })),
  },
  ...DATE_FIELDS,
  ...WHO_FIELDS,
];

const WHO_KEYS = WHO_FIELDS.map((field) => field.key);

/** Requests to pay a loan outside payroll, and what each is waiting for. */
export default function SettlementsTab({ companyId, can }) {
  const router = useRouter();
  const createModal = useModal();

  const list = useWorkspaceList({
    queryKey: [LOAN_SETTLEMENT_CONFIG.queryKey, 'list', companyId],
    queryFn: ({ page, pageSize, filters }) =>
      loanSettlementApi.get({ company_id: companyId, ...filters, page, page_size: pageSize }),
    enabled: Boolean(companyId),
    filterKeys: [...FIELDS.map((field) => field.key), 'loan_id'],
    defaultPageSize: 20,
    errorMessage: 'Failed to load loan settlements.',
  });
  const { activeFilters, handleFilterChange } = list;

  const who = useMemo(
    () =>
      Object.fromEntries(
        WHO_KEYS.filter((key) => activeFilters[key]).map((key) => [key, activeFilters[key]])
      ),
    [activeFilters]
  );
  const { data: summary } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'summary', companyId, who],
    queryFn: () => loanRepaymentApi.summary({ company_id: companyId, ...who }),
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });
  const waiting = summary?.settlements;

  const tile = (key, label, status, count, variant, sub) => {
    const active = activeFilters.status === status;
    return {
      key,
      label,
      value: count,
      sub: active ? 'Show all' : sub,
      variant,
      active,
      onClick: () => handleFilterChange('status', active ? '' : status),
    };
  };

  const kpis = waiting
    ? [
        tile('pending', 'Pending Approval', 'PENDING', waiting.pending_approval, 'warning', 'with approvers'),
        tile(
          'payment',
          'Awaiting Payment',
          AWAITING_PAYMENT,
          waiting.awaiting_payment,
          'info',
          `${formatCurrency(waiting.awaiting_amount)} expected`
        ),
        {
          key: 'overdue',
          label: 'Payment Late',
          value: waiting.payment_overdue,
          sub: 'past the expected date',
          variant: waiting.payment_overdue ? 'danger' : 'secondary',
        },
        tile('draft', 'Drafts', 'DRAFT', waiting.by_status.DRAFT || 0, 'secondary', 'not submitted'),
      ]
    : [];

  const columns = useMemo(() => buildSettlementColumns(), []);
  const open = (row) => router.push(settlementHref(row.id, row.company_id));

  return (
    <>
      <RepaymentFilters
        companyId={companyId}
        fields={FIELDS}
        list={list}
        guideId="loan-repayments.settlement-filters"
      />
      <KpiStrip items={kpis} minWidth={170} guideId="loan-repayments.settlement-kpis" />
      <div className="mt-3">
        <RepaymentTable
          list={list}
          companyId={companyId}
          guideId="loan-repayments.settlements"
          label="Loan Settlements"
          titleIcon="solar:card-recive-broken"
          columns={columns}
          actions={[{ key: 'view', label: 'Open settlement', onClick: open }]}
          onRowClick={open}
          searchPlaceholder="Search by employee, ID or loan type..."
          emptyText="No loan settlements match these filters."
          searchActions={
            can.create ? (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={createModal.show}
                {...guideAnchor('loan-repayments.settle')}
              >
                Settle a Loan
              </AppButton>
            ) : null
          }
        />
      </div>
      <SettlementFormModal
        show={createModal.open}
        onHide={createModal.hide}
        api={loanSettlementApi}
        companyId={companyId}
        onSaved={open}
        guideId="loan-repayments.settle-modal"
      />
    </>
  );
}
