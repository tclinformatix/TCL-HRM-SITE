'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  CrudDocumentLinesSection,
  StatusBadge,
  formatAmount,
  showToast,
  sumMoney,
} from '@/core';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';
import {
  contractApi,
  contractMilestoneApi,
} from '../../utils/constructionApi';
import MilestoneModal from '../../_features/contracts/modals/MilestoneModal';
import { CONTRACT_DETAIL_MODULE_CONFIG } from './config/module.config';
import { CONTRACT_DETAIL_CONFIG } from './config/detail.config';
import EditContractModal from './modals/EditContractModal';

export default function ContractDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const milestoneColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Name',
        render: (v, m) => (
          <span className="fw-medium">
            {v}
            {m.milestone ? ` · ${m.milestone}` : ''}
          </span>
        ),
      },
      {
        key: 'milestone_value',
        label: 'Value',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">{formatAmount(v || 0)}</span>
        ),
      },
      {
        key: 'trigger',
        label: 'Trigger',
        render: (v, m) => (
          <span className="text-capitalize">{m.trigger_display || v || '—'}</span>
        ),
      },
      {
        key: 'target_pct',
        label: 'Target %',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">{v != null ? `${v}%` : '—'}</span>
        ),
      },
      {
        key: 'target_date',
        label: 'Target Date',
        render: (v) => (v ? formatDate(v) : '—'),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, m) => (
          <StatusBadge value={v} status_display={m.status_display} />
        ),
      },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={CONTRACT_DETAIL_MODULE_CONFIG}
      api={contractApi}
      detailsConfig={CONTRACT_DETAIL_CONFIG}
      recordId={id}
      EditModal={EditContractModal}
      title={(doc) =>
        doc ? `${doc.contract_no} · ${doc.title}` : 'Contract Details'
      }
      subtitle={(doc) => doc?.project_code || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=contracts');
      }}
      stats={(doc) => {
        if (!doc) return [];
        const curr = doc.currency_code ? ` ${doc.currency_code}` : '';
        const msTotal = sumMoney((doc.milestones || []).map((m) => m.milestone_value));
        return [
          {
            label: 'Contract Value',
            value:
              doc.contract_value != null
                ? `${formatMoney(doc.contract_value)}${curr}`
                : '—',
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'Original Value',
            value: Number(doc.original_value)
              ? `${formatMoney(doc.original_value)}${curr}`
              : 'Pending',
            sub: Number(doc.original_value) ? 'Awarded baseline' : 'Set on approval',
            icon: 'solar:shield-check-broken',
            variant: 'info',
          },
          {
            label: 'Retention',
            value:
              doc.retention_pct != null ? `${formatMoney(doc.retention_pct)}%` : '—',
            sub:
              doc.retention_cap_pct != null
                ? `Cap ${formatMoney(doc.retention_cap_pct)}%`
                : undefined,
            icon: 'solar:lock-keyhole-broken',
            variant: 'warning',
          },
          {
            label: 'Milestones',
            value: `${formatAmount(msTotal)}${curr}`,
            sub: `${(doc.milestones || []).length} milestone${(doc.milestones || []).length === 1 ? '' : 's'}`,
            icon: 'solar:flag-broken',
            variant: 'success',
          },
        ];
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const milestones = doc.milestones || [];
        const milestonesTotal = sumMoney(
          milestones.map((m) => m.milestone_value)
        );
        return (
          <CrudDocumentLinesSection
            mode="modal"
            title="Contract Milestones"
            titleIcon="solar:flag-broken"
            lines={milestones}
            columns={milestoneColumns}
            can={can}
            readOnly={!can?.update}
            canAdd={Boolean(can?.update)}
            canEdit={false}
            canDelete={Boolean(can?.update)}
            addLabel="Add Milestone"
            emptyText="No milestones assigned."
            showSerial={false}
            LineModal={MilestoneModal}
            modalProps={{ contractId: doc.id }}
            onAddLine={async (payload) => {
              await contractMilestoneApi.create(payload);
              showToast('Milestone added.', 'success');
              await reload?.();
            }}
            onDeleteLine={async (row) => {
              await contractMilestoneApi.remove(row.id);
              showToast('Milestone removed.', 'success');
              await reload?.();
            }}
            deleteConfirmTitle="Remove Milestone"
            deleteConfirmMessage="Are you sure you want to remove this contract milestone?"
            showTotals={milestones.length > 0}
            totals={{ grandTotal: milestonesTotal }}
            totalsProps={{
              currencyCode: doc.currency_code || '',
              rows: [
                {
                  key: 'contract_val',
                  label: 'Contract Value',
                  value: doc.contract_value ?? 0,
                },
              ],
              totalLabel: 'Total Milestones Value',
            }}
          />
        );
      }}
    />
  );
}
