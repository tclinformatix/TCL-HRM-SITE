import { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

export const useLedgerTableConfig = () => {
  const columns = useMemo(
    () => [
      { key: 'date', label: 'Date', render: (v) => v || '—' },
      {
        key: 'doc',
        label: 'Voucher No',
        underlineOnHover: true,
        render: (v, r) =>
          r.isOpening ? (
            <span className="text-muted fst-italic">{v}</span>
          ) : (
            <span className="fw-semibold d-inline-flex align-items-center gap-1">
              {v || '—'}
              <IconifyIcon icon="solar:arrow-right-up-broken" className="fs-12 text-muted" />
            </span>
          ),
      },
      { key: 'narration', label: 'Narration', render: (v, r) => (r.isOpening ? '' : <small className="text-muted">{v || '—'}</small>) },
      { key: 'debit', label: 'Debit', align: 'end', render: (v, r) => (r.isOpening ? '' : formatAmount(v)) },
      { key: 'credit', label: 'Credit', align: 'end', render: (v, r) => (r.isOpening ? '' : formatAmount(v)) },
      { key: 'balance', label: 'Balance', align: 'end', render: (v) => <span className="fw-semibold">{formatAmount(v)}</span> },
    ],
    [],
  )

  return { columns }
}
