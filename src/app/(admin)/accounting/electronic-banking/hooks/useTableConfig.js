import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'
import { EFT_STATUS_COLORS } from '../utils/eftApi'

export const useTableConfig = ({
  uiPermissions,
  onView,
  onAction,
  onHistory,
  busy,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'file_ref',
        label: 'File Ref',
        underlineOnHover: true,
        render: (v, r) => <span className="fw-semibold">{r.file_ref || '—'}</span>,
      },
      {
        key: 'channel',
        label: 'Channel',
        render: (v, r) => <Badge bg="light" text="dark">{r.channel}</Badge>,
      },
      {
        key: 'file_format',
        label: 'Format',
        render: (v, r) => <span>{r.file_format || '—'}</span>,
      },
      {
        key: 'item_count',
        label: 'Items',
        align: 'center',
        render: (v, r) => <Badge bg="info">{r.item_count}</Badge>,
      },
      {
        key: 'total_amount',
        label: 'Total',
        align: 'end',
        render: (v, r) => <span className="fw-semibold font-monospace">{formatAmount(r.total_amount)}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, r) => (
          <Badge bg={EFT_STATUS_COLORS[r.status] || 'secondary'} className="text-capitalize fw-semibold">
            {r.status_display || String(r.status || '').toLowerCase()}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: uiPermissions.canView,
        onClick: (r) => onView(r.id),
      },
      {
        key: 'transmit',
        label: 'Transmit',
        icon: 'solar:upload-broken',
        variant: 'soft-primary',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => r.status === 'GENERATED',
        disabled: busy,
        onClick: (r) => onAction(r, { key: 'transmit', label: 'Transmit', variant: 'primary', icon: 'solar:upload-broken' }),
      },
      {
        key: 'acknowledge',
        label: 'Acknowledge',
        icon: 'solar:check-read-broken',
        variant: 'soft-info',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => r.status === 'TRANSMITTED',
        disabled: busy,
        onClick: (r) => onAction(r, { key: 'acknowledge', label: 'Acknowledge', variant: 'info', icon: 'solar:check-read-broken', needs: 'ref' }),
      },
      {
        key: 'settle',
        label: 'Settle',
        icon: 'solar:money-bag-broken',
        variant: 'soft-success',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => ['TRANSMITTED', 'ACKED'].includes(r.status),
        disabled: busy,
        onClick: (r) => onAction(r, { key: 'settle', label: 'Settle', variant: 'success', icon: 'solar:money-bag-broken', needs: 'ref' }),
      },
      {
        key: 'reject',
        label: 'Reject',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => ['GENERATED', 'TRANSMITTED', 'ACKED'].includes(r.status),
        disabled: busy,
        onClick: (r) => onAction(r, { key: 'reject', label: 'Reject', variant: 'soft-danger', icon: 'solar:close-circle-broken', needs: 'reason' }),
      },
      {
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canAuditView,
        onClick: (r) => onHistory(r),
      },
    ].filter((a) => a.visible !== false),
    [uiPermissions, onView, onAction, onHistory, busy],
  )

  return { columns, actions }
}
