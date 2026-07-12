import { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

export const useTrialBalanceTableConfig = () => {
  const columns = useMemo(
    () => [
      {
 key: 'code',
label: 'Account Code',
render: (v) => <span className="fw-semibold font-monospace">{v || '—'}</span> 
},
      {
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
      },
      {
 key: 'opening',
label: 'Opening',
align: 'end',
render: (v) => <span className="font-monospace">{formatAmount(v)}</span> 
},
      {
 key: 'debit',
label: 'Debit',
align: 'end',
render: (v) => <span className="font-monospace">{formatAmount(v)}</span> 
},
      {
 key: 'credit',
label: 'Credit',
align: 'end',
render: (v) => <span className="font-monospace">{formatAmount(v)}</span> 
},
      {
 key: 'closing',
label: 'Closing',
align: 'end',
render: (v) => <span className="fw-semibold font-monospace">{formatAmount(v)}</span> 
},
    ],
    [],
  )

  return { columns }
}
