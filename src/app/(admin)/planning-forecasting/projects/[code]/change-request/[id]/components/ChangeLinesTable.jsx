'use client'

import { Card, CardBody, CardHeader } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import useChangeLinesTableConfig from '../hooks/useChangeLinesTableConfig'

export default function ChangeLinesTable({
  data = [],
  isDraft = false,
  can = {},
  onAddLineClick,
}) {
  const { columns, actions } = useChangeLinesTableConfig()

  return (
    <Card className="border shadow-sm mt-3">
      <CardHeader className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
        <h6 className="mb-0">Change Lines</h6>
        {isDraft && can.update && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={onAddLineClick}
          >
            Add Line
          </AppButton>
        )}
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          can={can}
          emptyText="No change lines added yet."
          bordered={false}
          showSerial={false}
        />
      </CardBody>
    </Card>
  )
}
