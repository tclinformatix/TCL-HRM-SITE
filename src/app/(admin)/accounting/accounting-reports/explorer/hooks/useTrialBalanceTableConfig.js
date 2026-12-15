import { useMemo } from 'react'
import { IconifyIcon, defineColumn, formatAmount, makeCodeColumn } from '@/core'

export const useTrialBalanceTableConfig = () => {
  const columns = useMemo(
    () => [
      makeCodeColumn({ key: 'code', label: 'Account Code', asBadge: false, copyable: false }),
      defineColumn({
        key: 'name',
        label: 'Account Name',
        underlineOnHover: true,
        render: (v, r) => (
          <span className="d-inline-flex align-items-center gap-2">
            <IconifyIcon
              icon={r.has_children ? 'solar:folder-with-files-broken' : 'solar:document-text-broken'}
              className={r.has_children ? 'text-primary' : 'text-muted'}
            />
            {v || '—'}
            <IconifyIcon
              icon={r.has_children ? 'solar:alt-arrow-right-broken' : 'solar:eye-broken'}
              className="text-muted fs-14"
            />
          </span>
        ),
      }),
      defineColumn({ key: 'opening', label: 'Opening', align: 'end', render: (v) => <span className="font-monospace">{formatAmount(v)}</span> }),
      defineColumn({ key: 'debit', label: 'Debit', align: 'end', render: (v) => <span className="font-monospace">{formatAmount(v)}</span> }),
      defineColumn({ key: 'credit', label: 'Credit', align: 'end', render: (v) => <span className="font-monospace">{formatAmount(v)}</span> }),
      defineColumn({ key: 'closing', label: 'Closing', align: 'end', render: (v) => <span className="fw-semibold font-monospace">{formatAmount(v)}</span> }),
    ],
    [],
  )

  return { columns }
}
