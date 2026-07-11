'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import useScopeItemsTableConfig from '../hooks/useScopeItemsTableConfig'

export default function ScopeItemsTable({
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
  const { columns, actions } = useScopeItemsTableConfig({
    can,
    isDraft,
    acting,
    onHistory,
    onEdit,
    onDelete,
  })

  return (
    <Card className="border shadow-sm">
      <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
        <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:list-check-broken" className="text-primary" />
          Scope Items
        </span>
        <div className="d-flex align-items-center gap-2">
          {isDraft && can.update && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={onAddClick}
            >
              Add Scope Item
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
          emptyText="No scope items defined."
          bordered={false}
          showSerial={false}
        />
      </CardBody>
    </Card>
  )
}
