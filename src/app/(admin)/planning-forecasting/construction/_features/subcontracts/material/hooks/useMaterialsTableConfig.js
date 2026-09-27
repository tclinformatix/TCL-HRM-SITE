import { useMemo } from 'react'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

const n = (v) => Number(v) || 0

export const useMaterialsTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
  optionMaps = {},
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'item_ref',
      label: 'Item / Issue Ref',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v, r) => (
        <div className="d-flex flex-column">
          <span className="fw-semibold text-primary">{v || '—'}</span>
          {r.material_issue_ref && (
            <span className="text-muted font-monospace fs-11">{r.material_issue_ref}</span>
          )}
        </div>
      ),
    },
    {
      key: 'package',
      label: 'Package',
      whiteSpace: 'normal',
      render: (v, r) => {
        const pkg = r.package
        if (!pkg) return '—'
        return `${pkg.title || ''} (${pkg.package_no || ''})`
      },
    },
    {
      key: 'subcontractor',
      label: 'Subcontractor',
      whiteSpace: 'normal',
      render: (v, r) => {
        const sc = r.subcontractor
        if (!sc) return '—'
        const name = sc.supplier_name || sc.name || ''
        const code = sc.vendor_code || ''
        if (name && code) return `${name} (${code})`
        return name || code || '—'
      },
    },
    {
      key: 'issued_qty',
      label: 'Issued Qty',
      align: 'end',
      render: (v) => (v != null ? n(v).toFixed(3) : '—'),
    },
    {
      key: 'issue_value',
      label: 'Issue Value',
      align: 'end',
      render: (v) => <span className="font-monospace">{formatMoney(n(v))}</span>,
    },
    {
      key: 'recovered_value',
      label: 'Recovered',
      align: 'end',
      render: (v) => <span className="font-monospace text-success">{formatAmount(n(v))}</span>,
    },
    {
      key: 'outstanding_recovery',
      label: 'Outstanding',
      align: 'end',
      render: (v) => <span className="font-monospace text-warning fw-semibold">{formatMoney(n(v))}</span>,
    },
    {
      key: 'issue_date',
      label: 'Date',
      render: (v) => (v ? formatDate(v) : '—'),
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      onClick: onView,
    },
    {
      key: 'edit',
      visibleWhen: () => can.update,
      onClick: onEdit,
    },
    {
      key: 'delete',
      visibleWhen: () => can.delete,
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onView, onEdit, onDelete, onHistory, can])

  return {
    columns,
    actions,
  }
}

export default useMaterialsTableConfig

