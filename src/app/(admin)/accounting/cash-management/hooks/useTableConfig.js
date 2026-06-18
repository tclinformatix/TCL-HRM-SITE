import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

export const useTableConfig = ({
  uiPermissions,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'bank_account',
        label: 'Bank Account',
        underlineOnHover: true,
        render: (v, r) => (
          <span className="fw-semibold">
            {r.bank_name || '—'}{r.account_number ? ` (${r.account_number})` : ''}
          </span>
        ),
      },
      {
        key: 'gl_balance',
        label: 'GL Balance',
        align: 'end',
        render: (v, r) => <span className="font-monospace">{formatAmount(r.gl_balance)}</span>,
      },
      {
        key: 'restricted',
        label: 'Restricted',
        align: 'end',
        render: (v, r) => <span className="font-monospace">{formatAmount(r.restricted)}</span>,
      },
      {
        key: 'outstanding_cheques',
        label: 'Outstanding Cheques',
        align: 'end',
        render: (v, r) => <span className="font-monospace">{formatAmount(r.outstanding_cheques)}</span>,
      },
      {
        key: 'available',
        label: 'Available',
        align: 'end',
        render: (v, r) => <span className="fw-semibold text-success font-monospace">{formatAmount(r.available)}</span>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canAuditView,
        onClick: (r) => onHistory(r),
      },
    ].filter((a) => a.visible !== false),
    [uiPermissions, onHistory],
  )

  return { columns, actions }
}
