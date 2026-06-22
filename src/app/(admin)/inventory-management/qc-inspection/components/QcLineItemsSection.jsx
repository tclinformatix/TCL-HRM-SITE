import React from 'react'
import { Card, CardHeader, CardBody, Spinner } from 'react-bootstrap'
import TableView from '@/components/TableView'
import TableSearch from '@/components/TableSearch'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useQcLineItemsTableConfig } from '../hooks/useQcLineItemsTableConfig'

export const QcLineItemsSection = ({
  isEditing = false,
  setIsEditing = () => {},
  setLineItemsData = () => {},
  filteredLineItems = [],
  dispositionOptions = [],
  submitting = false,
  searchText = '',
  setSearchText = () => {},
  canUpdate = false,
  status = '',
  handleSubmitEdit = () => {},
  handleCancelEdit = () => {},
}) => {
  const { columns: lineItemColumns } = useQcLineItemsTableConfig({
    isEditing,
    setLineItemsData,
    dispositionOptions,
    submitting,
  })

  const isDraft = status === 'DRAFT'

  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <h6 className="mb-0">Line Items</h6>
          
          <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
            {/* Search Input Box */}
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search by SKU, quantity, remarks..."
              width={280}
              disabled={submitting}
            />

            {/* Inline Action Controls */}
            {!isEditing ? (
              <>
                {isDraft && canUpdate && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={() => setIsEditing(true)}>
                    <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                    <span>Record Result</span>
                  </AppButton>
                )}
              </>
            ) : (
              <>
                <AppButton
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={handleSubmitEdit}
                  disabled={submitting}>
                  {submitting ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                  )}
                  <span>Record Result</span>
                </AppButton>
                <AppButton
                  variant="light"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap"
                  onClick={handleCancelEdit}
                  disabled={submitting}>
                  Cancel
                </AppButton>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={filteredLineItems}
          columns={lineItemColumns}
          showSerial={true}
          bordered={true}
          emptyText="No line items found."
        />
      </CardBody>
    </Card>
  )
}
