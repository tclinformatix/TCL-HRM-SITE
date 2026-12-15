import { useMemo } from 'react';
import {
  StatusBadge,
  defineColumn,
  formatAmount,
  makeBadgeColumn,
  makeTextColumn,
} from '@/core';
import { EFT_STATUS_COLORS } from '../utils/eftApi';

const EFT_STATUS_DISPLAY = {
  GENERATED: 'Generated',
  TRANSMITTED: 'Transmitted',
  ACKED: 'Acknowledged',
  SETTLED: 'Settled',
  REJECTED: 'Rejected',
};

export const useTableConfig = ({
  canUpdate,
  canReject,
  canAuditView,
  onAction,
  onHistory,
  busy,
} = {}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'file_ref',
        label: 'File Ref',
        weight: 'semibold',
        tone: 'emphasis',
        underlineOnHover: true,
      }),
      makeBadgeColumn({
        key: 'channel',
        label: 'Channel',
        align: 'start',
        variant: 'secondary',
        badgeClassName: 'border border-secondary border-opacity-25 px-2 py-0.5 rounded fw-medium',
      }),
      makeTextColumn({
        key: 'file_format',
        label: 'Format',
      }),
      defineColumn({
        key: 'item_count',
        label: 'Items',
        align: 'center',
        render: (_v, r) => (
          <span className="badge badge-soft-primary border border-primary border-opacity-25 px-2 py-0.5 rounded fw-semibold font-monospace">
            {r.item_count ?? 0}
          </span>
        ),
      }),
      defineColumn({
        key: 'total_amount',
        label: 'Total',
        align: 'end',
        render: (_v, r) => (
          <span className="fw-semibold font-monospace">{formatAmount(r.total_amount)}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (_v, r) => (
          <StatusBadge
            value={r.status}
            variant={EFT_STATUS_COLORS[r.status] || 'secondary'}
            status_display={EFT_STATUS_DISPLAY[r.status] || r.status}
          />
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      'view',
      {
        key: 'transmit',
        label: 'Transmit',
        icon: 'solar:upload-broken',
        variant: 'soft-primary',
        visible: canUpdate,
        visibleWhen: (r) => r.status === 'GENERATED',
        disabled: busy,
        onClick: (r) =>
          onAction?.(r, {
            key: 'transmit',
            label: 'Transmit',
            variant: 'primary',
            icon: 'solar:upload-broken',
          }),
      },
      {
        key: 'acknowledge',
        label: 'Acknowledge',
        icon: 'solar:check-read-broken',
        variant: 'soft-info',
        visible: canUpdate,
        visibleWhen: (r) => r.status === 'TRANSMITTED',
        disabled: busy,
        onClick: (r) =>
          onAction?.(r, {
            key: 'acknowledge',
            label: 'Acknowledge',
            variant: 'info',
            icon: 'solar:check-read-broken',
            needs: 'ref',
          }),
      },
      {
        key: 'settle',
        label: 'Settle',
        icon: 'solar:money-bag-broken',
        variant: 'soft-success',
        visible: canUpdate,
        visibleWhen: (r) => ['TRANSMITTED', 'ACKED'].includes(r.status),
        disabled: busy,
        onClick: (r) =>
          onAction?.(r, {
            key: 'settle',
            label: 'Settle',
            variant: 'success',
            icon: 'solar:money-bag-broken',
            needs: 'ref',
          }),
      },
      {
        key: 'reject',
        label: 'Reject',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: canReject ?? canUpdate,
        visibleWhen: (r) => ['GENERATED', 'TRANSMITTED', 'ACKED'].includes(r.status),
        disabled: busy,
        onClick: (r) =>
          onAction?.(r, {
            key: 'reject',
            label: 'Reject',
            variant: 'danger',
            icon: 'solar:close-circle-broken',
            needs: 'reason',
          }),
      },
      {
        key: 'history',
        visible: canAuditView,
        onClick: (r) => onHistory?.(r),
      },
    ],
    [canUpdate, canReject, canAuditView, onAction, onHistory, busy]
  );

  return { columns, actions };
};

export default useTableConfig;
