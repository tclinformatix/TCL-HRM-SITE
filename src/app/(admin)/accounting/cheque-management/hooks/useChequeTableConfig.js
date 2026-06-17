import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { fmt, STATUS_COLORS } from '../utils/helper'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

const handleCopy = (e, text) => {
  e.stopPropagation()
  if (!text) return
  navigator.clipboard.writeText(text)
    .then(() => {
      showToast('Copied to clipboard', 'success')
    })
    .catch(() => {
      showToast('Failed to copy', 'danger')
    })
}

export const useChequeTableConfig = ({
  uiPermissions,
  actionLoading,
  setDetailId,
  openPrint,
  openEdit,
  isEditable,
  handleAction,
  handleShowRecordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'cheque_number',
        label: 'Cheque No',
        underlineOnHover: true,
        render: (v, r) => <strong>{r.cheque_number}</strong>
      },
      {
        key: 'direction',
        label: 'Direction',
        align: 'center',
        render: (v, r) => {
          const baseLabel = r.direction_display || r.direction || '';
          const formatted = baseLabel.charAt(0).toUpperCase() + baseLabel.slice(1).toLowerCase();
          return (
            <Badge bg={r.direction === 'ISSUED' ? 'primary' : 'info'} className="fw-semibold">
              {formatted}
            </Badge>
          );
        }
      },
      {
        key: 'bank_account_number',
        label: 'Bank A/C',
        render: (v, r) => {
          const bankDetails = [r.bank_name || 'N/A', r.branch_name || 'N/A'].filter(Boolean).join(' – ')
          return (
            <div className="d-flex flex-column justify-content-center">
              {r.bank_account_number ? (
                <div className="d-flex align-items-center justify-content-between gap-2 lh-sm w-100">
                  <span className="text-dark fw-semibold">{r.bank_account_number}</span>
                  <span
                    role="button"
                    className="text-muted cursor-pointer hover-text-primary d-inline-flex align-items-center justify-content-center p-1"
                    onClick={(e) => handleCopy(e, r.bank_account_number)}
                    title="Copy Account Number"
                  >
                    <IconifyIcon icon="solar:copy-broken" className="fs-14" />
                  </span>
                </div>
              ) : (
                <span className="text-muted">—</span>
              )}
              <span className="text-secondary fs-12 mt-0.5">{r.account_name || 'N/A'}</span>
              <span className="text-muted fs-11 mt-0.5">{bankDetails}</span>
            </div>
          )
        }
      },
      {
        key: 'payee_name',
        label: 'Payee',
        render: (v, r) => r.payee_name || '—'
      },
      {
        key: 'drawer_name',
        label: 'Drawer',
        render: (v, r) => r.drawer_name || '—'
      },
      {
        key: 'amount',
        label: 'Amount',
        align: 'end',
        render: (v, r) => <span className="fw-semibold">{fmt(r.amount)}</span>
      },
      {
        key: 'cheque_date',
        label: 'Cheque Date',
        align: 'center',
        render: (v) => v || '—'
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, r) => {
          const baseLabel = r.status_display || r.status || '';
          const formatted = baseLabel.charAt(0).toUpperCase() + baseLabel.slice(1).toLowerCase();
          return (
            <Badge bg={STATUS_COLORS[r.status] || 'secondary'} className="fw-semibold">
              {formatted}{r.is_post_dated ? ' · PDC' : ''}
            </Badge>
          )
        }
      },
    ],
    []
  )

  const baseActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-secondary',
        visible: true,
        onClick: (r) => setDetailId(r.id),
      },
      {
        key: 'print',
        label: 'Print',
        icon: 'solar:printer-broken',
        variant: 'soft-info',
        visible: uiPermissions.canExport,
        visibleWhen: (r) => r.direction === 'ISSUED' && r.status !== 'CANCELLED',
        onClick: (r) => openPrint(r),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visibleWhen: (r) => uiPermissions.canUpdate && isEditable(r),
        onClick: (r) => openEdit(r),
      },
      {
        key: 'issue',
        label: 'Issue',
        icon: 'solar:arrow-right-up-broken',
        variant: 'soft-primary',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'ISSUED' && r.status === 'DRAFT',
        onClick: (r) => handleAction(r, { key: 'issue', label: 'Issue' }),
      },
      {
        key: 'cancel',
        label: 'Cancel',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visibleWhen: (r) => uiPermissions.canUpdate && ((r.direction === 'ISSUED' && r.status === 'DRAFT') || (r.direction === 'RECEIVED' && r.status === 'RECEIVED')),
        onClick: (r) => handleAction(r, { key: 'cancel', label: 'Cancel', needs: 'reason' }),
      },
      {
        key: 'present',
        label: 'Present',
        icon: 'solar:hand-money-broken',
        variant: 'soft-info',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'ISSUED' && r.status === 'ISSUED',
        onClick: (r) => handleAction(r, { key: 'present', label: 'Present' }),
      },
      {
        key: 'stop',
        label: 'Stop',
        icon: 'solar:forbidden-circle-broken',
        variant: 'soft-dark',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'ISSUED' && ['ISSUED', 'PRESENTED'].includes(r.status),
        onClick: (r) => handleAction(r, { key: 'stop', label: 'Stop', needs: 'reason' }),
      },
      {
        key: 'postDuePdc',
        label: 'Post PDC',
        icon: 'solar:calendar-mark-broken',
        variant: 'soft-primary',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'ISSUED' && r.is_post_dated && ['DRAFT', 'ISSUED'].includes(r.status),
        onClick: (r) => handleAction(r, { key: 'postDuePdc', label: 'Post PDC' }),
      },
      {
        key: 'deposit',
        label: 'Deposit',
        icon: 'solar:download-minimalistic-broken',
        variant: 'soft-info',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'RECEIVED' && r.status === 'RECEIVED',
        onClick: (r) => handleAction(r, { key: 'deposit', label: 'Deposit' }),
      },
      {
        key: 'receivePost',
        label: 'Post Receipt',
        icon: 'solar:bill-check-broken',
        variant: 'soft-primary',
        visibleWhen: (r) => uiPermissions.canUpdate && r.direction === 'RECEIVED' && r.status === 'RECEIVED',
        onClick: (r) => handleAction(r, { key: 'receivePost', label: 'Post Receipt' }),
      },
      {
        key: 'clear',
        label: 'Clear',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        visibleWhen: (r) => uiPermissions.canUpdate && ['ISSUED', 'PRESENTED', 'RECEIVED', 'DEPOSITED'].includes(r.status),
        onClick: (r) => handleAction(r, { key: 'clear', label: 'Clear', needs: 'clear' }),
      },
      {
        key: 'bounce',
        label: 'Bounce',
        icon: 'solar:bell-bing-broken',
        variant: 'soft-danger',
        visibleWhen: (r) => uiPermissions.canUpdate && ['ISSUED', 'PRESENTED', 'RECEIVED', 'DEPOSITED'].includes(r.status),
        onClick: (r) => handleAction(r, { key: 'bounce', label: 'Bounce', needs: 'bounce' }),
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canAuditView,
        onClick: (r) => handleShowRecordHistory(r),
      },
    ],
    [uiPermissions, setDetailId, openPrint, openEdit, isEditable, handleAction, handleShowRecordHistory]
  )

  const actions = useMemo(() => {
    return baseActions.map((act) => ({
      ...act,
      disabled: (r) => actionLoading?.id === r.id,
      loading: (r) => actionLoading?.id === r.id && actionLoading?.key === act.key,
    }))
  }, [baseActions, actionLoading])

  return { columns, actions }
}
