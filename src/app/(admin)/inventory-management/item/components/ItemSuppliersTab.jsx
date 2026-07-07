'use client'

import { CardHeader } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ItemSuppliersTab = ({
  can,
  suppliers = [],
  suppliersPagination,
  suppliersLoading = false,
  supplierColumns = [],
  supplierActions = [],
  supplierPageSize = 10,
  supplierSearchText = '',
  onSupplierSearchChange,
  onSupplierPageChange,
  onSupplierPageSizeChange,
  setSelectedSupplierLink,
  supplierModal,
  itemId,
}) => {
  const linkSupplierButton = (can.create || can.update) ? (
    <AppButton
      variant="soft-primary"
      size="sm"
      className="d-inline-flex align-items-center gap-1"
      style={{ height: 32 }}
      onClick={() => {
        setSelectedSupplierLink(null)
        supplierModal.show()
      }}>
      <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
      Link Supplier
    </AppButton>
  ) : null

  return (
    <>
      <SmartTableSection
        data={suppliers}
        columns={supplierColumns}
        actions={supplierActions}
        searchPlaceholder="Search by Supplier name, Item name, SKU..."
        pagination={suppliersPagination}
        tableLoading={suppliersLoading}
        searchText={supplierSearchText}
        onSearchChange={onSupplierSearchChange}
        pageSize={supplierPageSize}
        onPageSizeChange={onSupplierPageSizeChange}
        onPageChange={onSupplierPageChange}
        company={itemId}
        emptyText="No suppliers linked to this item."
        selectCompanyText="No item selected."
        searchActions={linkSupplierButton}
        label="Linked Suppliers List"
        bordered
      />
    </>
  )
}

export default ItemSuppliersTab
