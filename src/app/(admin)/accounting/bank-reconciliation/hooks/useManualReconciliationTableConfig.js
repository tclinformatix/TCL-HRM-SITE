
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useMemo } from 'react'
import { Form, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Button from '@/components/ui/AppButton'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

export const useManualReconciliationTableConfig = ({
  selected,
  toggle,
  allSelected,
  toggleAll,
  selectable,
  passDates,
  setPass,
  unreconcile,
  busy,
  canUpdate,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'select',
        label: (
          <Form.Check
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            disabled={selectable.length === 0}
          />
        ),
        width: 36,
        render: (_, r) => {
          const reconciled = r.status === 'RECONCILED'
          return reconciled ? (
            <IconifyIcon icon="solar:lock-keyhole-bold" className="text-success" />
          ) : (
            <Form.Check
              type="checkbox"
              checked={selected.has(r.journal_line)}
              onChange={() => toggle(r.journal_line)}
            />
          )
        },
      },
      {
        key: 'voucher_date',
        label: 'Voucher Date',
        render: (v) => <span className="text-nowrap">{v}</span>,
        
      },
      {
        key: 'voucher_no',
        label: 'V-NO',
        render: (v) => <span className="text-nowrap">{v}</span>,
        underlineOnHover: true,
      },
      {
        key: 'account_code',
        label: 'Code',
        render: (v) => <span className="text-nowrap">{v}</span>,
      },
      {
        key: 'account_name',
        label: 'Acc Name',
        width: 350,
        render: (v) => (
          <div className="text-wrap" style={{ maxWidth: 350 }} title={v}>
            {v}
          </div>
        ),
      },
      {
        key: 'particular',
        label: 'Particular',
        width: 220,
        render: (v) => (
          <div className="text-truncate" style={{ maxWidth: 220 }} title={v}>
            {v}
          </div>
        ),
      },
      {
        key: 'debit',
        label: 'Debit',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'credit',
        label: 'Credit',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'bank_pass_date',
        label: 'Bank Pass Date',
        width: 150,
        render: (v, r) => {
          const reconciled = r.status === 'RECONCILED'
          return reconciled ? (
            <span className="text-muted">{v}</span>
          ) : (
            <UniversalDatePicker
              type="date"
              size="sm"
              value={passDates[r.journal_line] || ''}
              onChange={(e) => setPass(r.journal_line, e.target.value)}
            />
          )
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, r) => {
          const reconciled = r.status === 'RECONCILED'
          return (
            <div className="d-flex align-items-center justify-content-center">
              <StatusBadge value={v} />
              {reconciled && canUpdate && (
                <Button
                  variant="link"
                  size="sm"
                  className="p-0 ms-2 text-danger border-0 bg-transparent"
                  title="Un-reconcile"
                  onClick={() => unreconcile(r.journal_line)}
                  disabled={busy}
                >
                  <IconifyIcon icon="solar:close-circle-broken" />
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [selected, toggle, allSelected, toggleAll, selectable, passDates, setPass, unreconcile, busy, canUpdate]
  )

  return { columns }
}
