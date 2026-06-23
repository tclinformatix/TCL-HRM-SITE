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
  onSelectRow = () => {},
  isAllSelected = false,
  onSelectAll = () => {},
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
        render: (value) => (
          <div className="font-monospace fw-semibold text-dark fs-13" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Item Name',
        underlineOnHover: true,
        width: 250,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '220px' }}>
            <div className="fw-semibold text-dark">{value || '—'}</div>
            {record.brand && <span className="text-muted fs-12 me-2">Brand: {record.brand}</span>}
            {record.manufacturer && <span className="text-muted fs-12">Mfg: {record.manufacturer}</span>}
          </div>
        ),
      },
      {
        key: 'category_name',
        label: 'Sub-category',
        width: 180,
        render: (value, record) => {
          const subCatId = record.sub_category || record.sub_category_id
          const subCatName = record.sub_category_name || '—'
          if (subCatId) {
            const queryParams = new URLSearchParams()
            if (company) queryParams.set('company', company)
            queryParams.set('from', 'item')
            return (
              <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
                <Link
                  href={`/inventory-management/item-sub-category/${subCatId}?${queryParams.toString()}`}
                  onClick={(e) => e.stopPropagation()}
                  className="fw-semibold fs-13  text-decoration-none link-hover-underline"
                >
                  {subCatName}
                </Link>
              </div>
            )
          }
          return (
            <div className="text-wrap text-muted fs-13" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              {subCatName}
            </div>
          )
        },
      },
      {
        key: 'base_uom_name',
        label: 'Base UOM',
        width: 120,
        render: (value, record) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value || '—'} {record.base_uom_symbol ? `(${record.base_uom_symbol})` : ''}
          </div>
        ),
      },
      {
        key: 'flags',
        label: 'Type Flags',
        width: 200,
        align: 'center',
        render: (value, record) => (
          <div className="d-flex flex-wrap gap-1 align-items-center justify-content-center" style={{ minWidth: '150px' }}>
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
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => (
          <Badge bg={value ? 'soft-success' : 'soft-danger'} className={value ? 'text-success' : 'text-danger'}>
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

  return { columns, actions }
}
