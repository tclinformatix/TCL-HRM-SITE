'use client'

import { CardBody, CardHeader } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ItemSuppliersTab = ({
  can,
  suppliers = [],
  suppliersLoading = false,
  supplierColumns = [],
  supplierActions = [],
  setSelectedSupplierLink,
  supplierModal,
}) => {
  return (
    <>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between bg-light-subtle">
        <h6 className="mb-0 text-muted fs-13">Linked Suppliers List</h6>
        {(can.create || can.update) && (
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
        )}
      </CardHeader>
      <CardBody className="p-3">
        <TableView
          data={suppliers}
          columns={supplierColumns}
          actions={supplierActions}
          loading={suppliersLoading}
          emptyText="No suppliers linked to this item."
          bordered
        />
      </CardBody>
    </>
  )
}

export default ItemSuppliersTab
