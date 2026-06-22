import React from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import TableView from '@/components/TableView'
import { useQcLineItemsTableConfig } from '../hooks/useQcLineItemsTableConfig'

export const QcLineItemsSection = ({
  isEditing = false,
  lineItemsData = [],
  setLineItemsData = () => {},
  dispositionOptions = [],
  submitting = false,
}) => {
  const { columns: lineItemColumns } = useQcLineItemsTableConfig({
    isEditing,
    lineItemsData,
    setLineItemsData,
    dispositionOptions,
    submitting,
  })

  return (
    <Card>
      <CardHeader className="py-2 border-bottom">
        <h6 className="mb-0">Line Items</h6>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={lineItemsData}
          columns={lineItemColumns}
          showSerial={true}
          bordered={true}
          emptyText="No line items found."
        />
      </CardBody>
    </Card>
  )
}
