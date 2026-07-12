import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useItemSupplierTableConfig = ({
  can,
  handleTogglePreferredSupplier,
  setSelectedSupplierLink,
  supplierModal,
  deleteSupplierConfirm,
}) => {
  const supplierColumns = useMemo(
    () => [
      {
        key: 'is_preferred',
        label: 'Preferred',
        width: 80,
        align: 'center',
        render: (value, record) => (
          <div
            onClick={(e) => {
              e.stopPropagation()
              handleTogglePreferredSupplier(record)
            }}
            style={{ cursor: can.update ? 'pointer' : 'default' }}
          >
            <IconifyIcon
              icon={value ? 'solar:star-bold' : 'solar:star-broken'}
              className={`fs-18 ${value ? 'text-warning' : 'text-muted'}`}
            />
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier Name',
        width: 250,
        render: (value) => <div className="fw-semibold text-dark fs-13">{value || '—'}</div>,
      },
      {
        key: 'supplier_sku',
        label: 'Supplier SKU',
        width: 150,
        render: (value) => <span className="font-monospace text-muted fs-12">{value || '—'}</span>,
      },
      {
        key: 'last_purchase_price',
        label: 'Last Purchase Price',
        width: 150,
        align: 'end',
        render: (value) => <span className="font-monospace text-dark fs-12">{value ? Number(value).toFixed(2) : '—'}</span>,
      },
      {
        key: 'lead_time_days',
        label: 'Lead Time (Days)',
        width: 120,
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border-light-subtle rounded-pill font-monospace">
            {value != null ? value : '—'}
          </Badge>
        ),
      },
    ],
    [can.update, handleTogglePreferredSupplier],
  )

  const supplierActions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.update,
        onClick: (record) => {
          setSelectedSupplierLink(record)
          supplierModal.show()
        },
      },
      {
        key: 'delete',
        label: 'Remove Supplier',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: (record) => {
          setSelectedSupplierLink(record)
          deleteSupplierConfirm.show()
        },
      },
    ],
    [can.update, can.delete, setSelectedSupplierLink, supplierModal, deleteSupplierConfirm],
  )

  return {
 supplierColumns,
supplierActions 
}
}
