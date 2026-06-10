import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS, fmt } from '../utils/helper'

export const useVoucherTableConfig = ({
  uiPermissions,
  exportingId,
  setEntry,
  submitModal,
  deleteModal,
  recordHistory,
  handleExport,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'doc_no',
        label: 'Voucher No',
        underlineOnHover: true,
        render: (v) => <span className="fw-semibold font-monospace fs-14">{v || '--'}</span>,
      },
      {
        key: 'date',
        label: 'Date',
        render: (v) => (v ? new Date(v).toLocaleDateString() : '—'),
      },
      {
        key: 'journal_name',
        label: 'Voucher Type',
        render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small>,
      },
      {
        key: 'period_name',
        label: 'Period',
        render: (v) => <small className="text-muted">{v || '—'}</small>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge>,
      },
      {
        key: 'total_debit',
        label: 'Debit',
        align: 'end',
        render: (v) => fmt(v),
      },
      {
        key: 'total_credit',
        label: 'Credit',
        align: 'end',
        render: (v) => fmt(v),
      },
    ],
    [],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'view',
          label: 'View Details',
          icon: 'solar:eye-broken',
          variant: 'soft-info',
          visible: uiPermissions.canView,
          onClick: (r) => {
            // handleView(r)
          },
        },
        {
          key: 'delete',
          label: 'Delete Entry',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: uiPermissions.canDelete,
          visibleWhen: (r) => r.status === 'DRAFT' || r.status === 'SUBMITTED' || r.status === 'RESUBMITTED',
          onClick: (r) => {
            setEntry(r)
            deleteModal.show()
          },
        },
        {
          key: 'export',
          label: 'Export Voucher',
          icon: 'solar:download-broken',
          variant: 'soft-success',
          visible: uiPermissions.canExport,
          loading: (r) => exportingId === r.id,
          onClick: (r) => {
            handleExport(r)
          },
        },
        {
          key: 'history',
          label: 'Audit History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: uiPermissions.canAuditView,
          onClick: (r) => {
            setEntry(r)
            recordHistory.show()
          },
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, exportingId, setEntry, submitModal, deleteModal, recordHistory, handleExport],
  )

  return { columns, actions }
}
