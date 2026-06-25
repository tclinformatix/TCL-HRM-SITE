'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/TableView'
import TableSearch from '@/components/TableSearch'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLineItemsTable } from '../hooks/useLineItemsTable'

const LineItemsTable = ({
  data = [],
  isDraft = false,
  canUpdate = false,
  onAddClick = () => {},
  onEditClick = () => {},
  onDeleteClick = () => {},
}) => {
  const [searchText, setSearchText] = useState('')

  const { columns, actions } = useLineItemsTable({
    canUpdate,
    onEdit: onEditClick,
    onDelete: onDeleteClick,
    isDraft,
  })

  // Filter line items client-side
  const filteredData = useMemo(() => {
    if (!searchText.trim()) return data
    const query = searchText.toLowerCase()
    return data.filter((item) => {
      return (
        (item.item_name || '').toLowerCase().includes(query) ||
        (item.item_sku || '').toLowerCase().includes(query) ||
        (item.remarks || '').toLowerCase().includes(query) ||
        (item.source_bin_code || '').toLowerCase().includes(query) ||
        (item.destination_bin_code || '').toLowerCase().includes(query) ||
        (item.batch_number || '').toLowerCase().includes(query)
      )
    })
  }, [data, searchText])

  return (
    <Card className="border mb-3">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <h6 className="mb-0 fs-13 fw-semibold text-dark">Line Items</h6>

          <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
            {/* Search Input Box */}
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search items, SKU, bin, batch..."
              width={260}
            />

            {/* Add action */}
            {isDraft && canUpdate && (
              <AppButton
                variant="soft-primary"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1"
                onClick={onAddClick}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                <span>Add Item</span>
              </AppButton>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={filteredData}
          columns={columns}
          actions={actions}
          showSerial={true}
          bordered={true}
          emptyText="No line items added yet."
        />
      </CardBody>
    </Card>
  )
}

export default LineItemsTable
