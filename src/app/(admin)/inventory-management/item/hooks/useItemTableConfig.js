import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

export const useItemTableConfig = ({
  can,
  onView,
  onClone,
  onDelete,
  onHistory,
  selectedIds = [],
  onSelectRow = () => { },
  isAllSelected = false,
  onSelectAll = () => { },
}) => {
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''

  const columns = useMemo(
    () => [
      {
        key: 'checkbox',
        label: <Form.Check type="checkbox" checked={isAllSelected} onChange={(e) => onSelectAll(e.target.checked)} className="mb-0" />,
        width: 40,
        render: (value, record) => (
          <Form.Check
            type="checkbox"
            checked={selectedIds.includes(record.id)}
            onChange={(e) => onSelectRow(record.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()} // Prevent row click
            className="mb-0"
          />
        ),
      },
      {
        key: 'sku',
        label: 'SKU',
        width: 120,
        copyable: true,
        render: (value) => (
          <div className="font-monospace fw-semibold text-secondary fs-13" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Item Name',
        underlineOnHover: true,
        width: 220,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <div className="fw-semibold text-dark">{value || '—'}</div>
            {record.brand && <span className="text-muted fs-12 me-2">Brand: {record.brand}</span>}
            {record.manufacturer && <span className="text-muted fs-12">Mfg: {record.manufacturer}</span>}
          </div>
        ),
      },
      {
        key: 'category_name',
        label: 'Category/Sub-category',
        width: 180,
        render: (value, record) => {
          const catName = record.category?.name || record.category_name || '—'
          const subCatId = record.sub_category || record.sub_category_id
          const subCatName = record.sub_category_name || '—'
          return (
            <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              <span className="fw-semibold text-dark d-block fs-13">{catName}</span>
              {subCatId ? (
                <Link
                  href={`/inventory-management/item-sub-category/${subCatId}?company=${company}&from=item`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-muted fs-12 text-decoration-none link-hover-underline"
                >
                  {subCatName}
                </Link>
              ) : (
                <span className="text-muted fs-12">{subCatName}</span>
              )}
            </div>
          )
        },
      },
      {
        key: 'base_uom_name',
        label: 'Base UoM',
        width: 120,
        render: (value, record) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value || '—'} {record.base_uom_symbol ? `(${record.base_uom_symbol})` : ''}
          </div>
        ),
      },
      {
        key: 'flags',
        label: 'Type',
        width: 60,
        align: 'center',
        render: (value, record) => (
          <div className="d-flex flex-wrap gap-1 align-items-center justify-content-center" style={{ minWidth: '60px' }}>
            {record.is_stock_item && (
              <Badge bg="soft-primary" className="text-primary font-monospace">
                Stock
              </Badge>
            )}
            {record.is_service && (
              <Badge bg="soft-info" className="text-info font-monospace">
                Service
              </Badge>
            )}
            {record.is_producible && (
              <Badge bg="soft-success" className="text-success font-monospace">
                Producible
              </Badge>
            )}
            {record.is_tool && (
              <Badge bg="soft-warning" className="text-warning font-monospace">
                Tool
              </Badge>
            )}
            {!record.is_stock_item && !record.is_service && !record.is_producible && !record.is_tool && <span className="text-muted fs-12">—</span>}
          </div>
        ),
      },
      {
        key: 'min_stock_level',
        label: 'Min / Reorder',
        align: 'right',
        width: 140,
        render: (_, record) => {
          const minVal = record.min_stock_level ?? 0
          const reorderVal = record.reorder_qty ?? 0
          return (
            <div className="text-end font-monospace fs-12">
              <span className="text-dark d-block">
                Min: {Number(minVal).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
              </span>
              <span className="text-muted d-block small">
                Reorder: {Number(reorderVal).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
              </span>
            </div>
          )
        },
      },
      {
        key: 'tracking',
        label: 'Batch/Serial',
        width: 130,
        render: (_, record) => {
          const badges = []
          if (record.is_batch_tracked) {
            badges.push(
              <Badge key="batch" bg="soft-info" className="text-info font-monospace">
                Batch
              </Badge>
            )
          }
          if (record.is_serial_tracked) {
            badges.push(
              <Badge key="serial" bg="soft-primary" className="text-primary font-monospace">
                Serial
              </Badge>
            )
          }
          return (
            <div className="d-flex flex-wrap gap-1 align-items-center" style={{ minWidth: '100px' }}>
              {badges.length > 0 ? badges : <span className="text-muted fs-12">—</span>}
            </div>
          )
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => (
          <Badge bg={value ? 'success' : 'danger'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [selectedIds, isAllSelected, onSelectAll, onSelectRow, company],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View / Edit Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'clone',
        label: 'Clone Item',
        icon: 'solar:copy-broken',
        variant: 'soft-primary',
        visible: () => can.create,
        onClick: onClone,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: (record) => can.delete && record?.is_active,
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
    [can.create, can.delete, can.auditView, onView, onClone, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by name, sku...' }
}
