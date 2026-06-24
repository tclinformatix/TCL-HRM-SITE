'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/TableView'
import TableSearch from '@/components/TableSearch'
import { useDebitNoteLineItemsTableConfig } from '../hooks/useDebitNoteLineItemsTableConfig'

const DebitNoteLineItemsTable = ({ lineItems = [] }) => {
  const [searchText, setSearchText] = useState('')
  const { columns } = useDebitNoteLineItemsTableConfig()

  const filteredLineItems = useMemo(() => {
    if (!searchText.trim()) return lineItems
    const q = searchText.toLowerCase()
    return lineItems.filter((li) => {
      const matchText = (
        (li.item_name || '') + ' ' +
        (li.item_sku || '') + ' ' +
        (li.item || '')
      ).toLowerCase()

      const matchQty = (
        String(li.quantity || '') + ' ' +
        String(li.unit_cost || '') + ' ' +
        String(li.line_total || '')
      )

      return matchText.includes(q) || matchQty.includes(q)
    })
  }, [lineItems, searchText])

  return (
    <Card className="border shadow-none">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <h6 className="mb-0 text-dark fw-semibold">Line Items</h6>
          <TableSearch
            value={searchText}
            onChange={setSearchText}
            placeholder="Search line items..."
            width={280}
          />
        </div>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={filteredLineItems}
          columns={columns}
          bordered={true}
          emptyText="No line items found."
        />
      </CardBody>
    </Card>
  )
}

export default DebitNoteLineItemsTable
