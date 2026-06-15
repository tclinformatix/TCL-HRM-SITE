import { useMemo } from 'react'
import { Badge, Button, Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmt, STATUS_COLORS, allowedActions } from '../utils/helper'

export const useChequeTableConfig = ({
  uiPermissions,
  busy,
  setDetailId,
  openPrint,
  openEdit,
  isEditable,
  handleAction,
}) => {
  return useMemo(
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
        render: (v, r) => <Badge bg={r.direction === 'ISSUED' ? 'primary' : 'info'}>{r.direction_display || r.direction}</Badge>
      },
      {
        key: 'bank_account_number',
        label: 'Bank A/C',
        render: (v, r) => r.bank_account_number || '—'
      },
      {
        key: 'party',
        label: 'Payee / Drawer',
        render: (v, r) => r.payee_name || r.drawer_name || '—'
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
        render: (v, r) => (
          <Badge bg={STATUS_COLORS[r.status] || 'secondary'}>
            {r.status_display || r.status}{r.is_post_dated ? ' · PDC' : ''}
          </Badge>
        )
      },
      {
        key: 'actions',
        label: 'Actions',
        align: 'end',
        render: (v, r) => {
          const acts = uiPermissions.canUpdate ? allowedActions(r) : []
          return (
            <div className="d-flex gap-1 justify-content-end flex-wrap" onClick={(e) => e.stopPropagation()}>
              <Button variant="soft-secondary" size="sm" title="View" onClick={() => setDetailId(r.id)}>
                <IconifyIcon icon="solar:eye-broken" />
              </Button>
              {r.direction === 'ISSUED' && r.status !== 'CANCELLED' && (
                <Button variant="soft-info" size="sm" title={(r.print_count || 0) > 0 ? 'Reprint' : 'Print'} onClick={() => openPrint(r)}>
                  <IconifyIcon icon="solar:printer-broken" />
                </Button>
              )}
              {uiPermissions.canUpdate && isEditable(r) && (
                <Button variant="soft-primary" size="sm" title="Edit" disabled={busy} onClick={() => openEdit(r)}>
                  <IconifyIcon icon="solar:pen-2-broken" />
                </Button>
              )}
              {acts.slice(0, 3).map((a) => (
                <Button key={a.key} variant={a.variant?.startsWith('soft-') ? a.variant : `soft-${a.variant}`} size="sm" title={a.label} disabled={busy}
                  onClick={() => handleAction(r, a)}>
                  <IconifyIcon icon={a.icon} />
                </Button>
              ))}
              {acts.length > 3 && (
                <Dropdown>
                  <Dropdown.Toggle variant="soft-secondary" size="sm" className="btn-icon" />
                  <Dropdown.Menu align="end">
                    {acts.slice(3).map((a) => (
                      <Dropdown.Item key={a.key} disabled={busy} onClick={() => handleAction(r, a)}>
                        <IconifyIcon icon={a.icon} className="me-2" />{a.label}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              )}
            </div>
          )
        }
      }
    ],
    [uiPermissions, busy, setDetailId, openPrint, openEdit, isEditable, handleAction]
  )
}
