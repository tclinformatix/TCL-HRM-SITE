'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import useDeliverablesTableConfig from '../hooks/useDeliverablesTableConfig'

export default function DeliverablesTable({
  data = [],
  can = {},
  isDraft = false,
  acting = false,
  onHistory,
  onEdit,
  onDelete,
  onAuditHistoryClick,
  onAddClick,
}) {
  const { columns, actions } = useDeliverablesTableConfig({
    can,
    isDraft,
    acting,
    onHistory,
    onEdit,
    onDelete,
  })

  return (
    <Card className="border mb-3 shadow-sm">
      <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
        <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:box-broken" className="text-primary" />
          Deliverables
        </span>
        <div className="d-flex align-items-center gap-2">
          {isDraft && can.update && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={onAddClick}
            >
              Add Deliverable
            </AppButton>
          )}
          {can.auditViewModel && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:history-broken"
              onClick={onAuditHistoryClick}
            >
              Audit History
            </AppButton>
          )}
        </div>
      </Card.Header>
      <CardBody className="p-0">
        <TableView
          data={data}
          columns={columns}
          actions={actions}
          can={can}
          emptyText="No deliverables defined."
          bordered={false}
          showSerial={false}
        />
      </CardBody>
    </Card>
  )
}
