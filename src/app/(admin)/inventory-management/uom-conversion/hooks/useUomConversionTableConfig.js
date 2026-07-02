import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useUomConversionTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'from_uom_name',
        label: 'From UOM',
        underlineOnHover: true,
        width: 180,
        render: (value, row) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}{' '}
            {row.from_uom_symbol ? (
              <span className="text-muted font-monospace fs-12">({row.from_uom_symbol})</span>
            ) : null}
          </div>
        ),
      },
      {
        key: 'to_uom_name',
        label: 'To UOM',
        width: 180,
        render: (value, row) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}{' '}
            {row.to_uom_symbol ? (
              <span className="text-muted font-monospace fs-12">({row.to_uom_symbol})</span>
            ) : null}
          </div>
        ),
      },
      {
        key: 'conversion_type_display',
        label: 'Conversion Type',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'details',
        label: 'Factor / Formula Details',
        width: 250,
        render: (_, row) => {
          if (row.conversion_type === 'FACTOR') {
            const numFactor = parseFloat(row.factor)
            return (
              <div className="text-wrap text-dark fw-medium" style={{ whiteSpace: 'normal', minWidth: '250px' }}>
                Factor: <span className="font-monospace text-primary">{isNaN(numFactor) ? row.factor : numFactor}</span>
              </div>
            )
          } else if (row.conversion_type === 'FORMULA') {
            return (
              <div className="text-wrap fs-13 text-muted" style={{ whiteSpace: 'normal', minWidth: '250px' }}>
                <div>Formula: <span className="font-monospace text-dark fw-medium">{row.formula || '—'}</span></div>
                <div>Inverse: <span className="font-monospace text-dark fw-medium">{row.inverse_formula || '—'}</span></div>
              </div>
            )
          }
          return <span className="text-muted">—</span>
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by uom name...' }
}
