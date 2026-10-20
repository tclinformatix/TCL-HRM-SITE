import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'

export const useGrnTableConfig = ({
  onView,
  onDelete,
  onHistory,
  onExportPdf,
  canExport = false,
  exportingId = null,
  // Selection support for bulk submit. The checkbox column is dropped by the page
  // when selection mode is off — see `filteredColumns` there.
  selectedIds = [],
  onSelectRow = () => { },
  isAllSelected = false,
  onSelectAll = () => { },
  isSelectable = () => true,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'checkbox',
        label: (
          <Form.Check
            type="checkbox"
            checked={isAllSelected}
            onChange={(e) => onSelectAll(e.target.checked)}
            className="mb-0"
          />
        ),
        width: 40,
        render: (value, record) =>
          isSelectable(record) ? (
            <Form.Check
              type="checkbox"
              checked={selectedIds.includes(record.id)}
              onChange={(e) => onSelectRow(record.id, e.target.checked)}
              onClick={(e) => e.stopPropagation()}
              className="mb-0"
            />
          ) : (
            // Only drafts can be submitted, so anything else is not selectable.
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'grn_no',
        label: 'GRN No',
        underlineOnHover: true,
        width: 140,
        copyable: true,
        render: (value) => (
          <div className="text-wrap text-secondary font-monospace" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'po_no',
        label: 'PO / Requisition No',
        width: 140,
        copyable: true,
        render: (value) => (
          <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier / Shops',
        width: 150,
        render: (value, row) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal' }}>
            <span className="text-dark fw-semibold fs-12">{value || '—'}</span>
            {/* An employee-paid purchase has no supplier — the column shows the
                shops the items came from, so it is worth saying who paid. */}
            {row?.settlement_mode === 'EMPLOYEE' && (
              <small className="d-block text-muted fs-11">Paid in cash by an employee</small>
            )}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 120,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'challan_no',
        label: 'Challan',
        width: 90,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '90px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'receive_date',
        label: 'Receive Date',
        width: 100,
        render: (value) => (
          <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'grn_value_base',
        label: 'Value',
        align: 'right',
        width: 110,
        render: (value) => {
          if (value == null || isNaN(Number(value))) return '—'
          return (
            <span className="fw-semibold text-dark font-monospace">
              {Number(value).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
          )
        },
      },
      {
        key: 'is_reversed',
        label: 'Reversed?',
        align: 'center',
        width: 90,
        render: (value) => (
          <Badge className={`badge-soft-${value ? 'danger' : 'secondary'} fw-semibold`}>
            {value ? 'Yes' : 'No'}
          </Badge>
        ),
      },
      {
        key: 'line_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => (
          <span className="font-monospace text-muted">{value ?? 0}</span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
      },
    ],
    [isAllSelected, onSelectAll, onSelectRow, selectedIds, isSelectable],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'delete',
        visibleWhen: (row) => row.status === 'DRAFT',
        onClick: onDelete,
      },
      {
        key: 'exportPdf',
        label: 'Receipt PDF',
        title: 'Download Receipt PDF',
        icon: 'solar:file-download-broken',
        variant: 'soft-success',
        visible: canExport,
        loading: (row) => exportingId === row.id,
        onClick: onExportPdf,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onDelete, onHistory, onExportPdf, canExport, exportingId],
  )

  // The backend search also matches the shop name and challan of an employee
  // purchase's lines, which is the only way to find such a receipt by its paper.
  return { columns, actions, searchPlaceholder: 'search by grn no, po no, challan, shop...' }
}
