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
  onView,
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
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'journal_name',
        label: 'Voucher Type',
        align: 'center',
        render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small>,
      },
      {
        key: 'period_name',
        label: 'Period',
        align: 'center',
        render: (v) => <small className="text-muted">{v || '—'}</small>,
      },
      {
        key: 'total_debit',
        label: 'Debit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'total_credit',
        label: 'Credit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={STATUS_COLORS[v] ?? 'secondary'} className="text-capitalize fw-semibold">
            {String(v || '').toLowerCase()}
          </Badge>
        ),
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
          onClick: onView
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
    [uiPermissions, exportingId, setEntry, submitModal, deleteModal, recordHistory, handleExport, onView],
  )

  return { columns, actions }
}
