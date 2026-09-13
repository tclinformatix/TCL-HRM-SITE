import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'

export const useBankAccountTableConfig = ({ openEdit, onViewDetails, onChangeStatus, canUpdate }) => {
  const columns = useMemo(
    () => [
      {
        key: 'account_name',
        label: 'Account',
        underlineOnHover: true,
        render: (v, r) => (
          <span className="fw-semibold">
            {v || r.account_number}
          </span>
        ),
      },
      {
        key: 'account_number',
        label: 'Number',
        render: (v) => <small className="text-muted font-monospace">{v}</small>,
      },
      { key: 'bank_name', label: 'Bank', render: (v) => v || '—' },
      {
        key: 'account_type_display',
        label: 'Type',
        align: 'center',
        render: (v) => <small>{v || '—'}</small>,
      },
      {
        key: 'currency_code',
        label: 'Currency',
        align: 'center',
        render: (v) => v || '—',
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, record) => (
          <StatusBadge
            value={v}
            status_display={record?.status_display || record?.status_label}
          />
        ),
      },
    ],
    [openEdit],
  )

  const actions = useMemo(
    () => [
      {
        key: 'details',
        label: 'GL Balance & History',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onViewDetails,
      },
      {
        key: 'status',
        label: 'Change Status',
        icon: 'solar:shield-keyhole-broken',
        variant: 'soft-primary',
        visible: canUpdate,
        onClick: onChangeStatus,
      },
      {
        key: 'edit',
        onClick: openEdit,
      },
    ],
    [canUpdate, openEdit, onViewDetails, onChangeStatus],
  )

  return { columns, actions }
}
