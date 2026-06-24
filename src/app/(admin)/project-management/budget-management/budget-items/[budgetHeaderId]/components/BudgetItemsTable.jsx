'use client'

import { memo } from 'react'
import { Badge, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { useBudgetItemTableConfig } from '../../../hooks/useBudgetItemTableConfig'
import { formatNumber } from '@/utils/numberFormatter'

const formatQty = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

const BudgetItemsTable = ({
  categories = [],
  typeTotalCost,
  typeTotalQuantity,
  actions = [],
  loading = false,
  emptyText = 'No records found.'
}) => {
  const { columns } = useBudgetItemTableConfig()
  const totalItems = categories.reduce((a, c) => a + (c.data?.length ?? 0), 0)

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" size="sm" className="me-2" />
        <span className="text-muted">Loading records…</span>
      </div>
    )
  }

  if (totalItems === 0) {
    return (
      <div className="text-center py-5">
        <IconifyIcon icon="solar:inbox-broken" className="text-muted d-block mx-auto mb-1" style={{ fontSize: 38 }} />
        <span className="text-muted">{emptyText}</span>
      </div>
    )
  }

  let cumulativeCount = 0

  return (
    <div className="p-2 table-responsive">
      {categories.map((category, catIdx) => {
        const catItems = category.data ?? []
        const currentSrStartsFrom = cumulativeCount
        cumulativeCount += catItems.length

        return (
          <div key={category.name || catIdx} className="mb-4">
            {/* Category Header Bar */}
            <div className="bg-primary bg-opacity-10 p-2 d-flex align-items-center justify-content-between rounded-top border border-bottom-0">
              <span className="fw-semibold text-dark fs-12">
                {category.name}
              </span>
              <Badge bg="info" className="bg-opacity-10 text-primary fw-normal fs-11" style={{ fontSize: 10 }}>
                {catItems.length} item{catItems.length !== 1 ? 's' : ''}
              </Badge>
            </div>
            
            <TableView
              data={catItems}
              columns={columns}
              actions={actions}
              showSerial={true}
              srStartsFrom={currentSrStartsFrom}
              bordered={true}
              striped={false}
              loading={false}
            />
          </div>
        )
      })}

      {/* Global Section Totals Footer */}
      <div className="border rounded p-3 d-flex justify-content-end align-items-center gap-4 bg-light fw-semibold mt-2" style={{ fontSize: '0.82rem', letterSpacing: '0.04em' }}>
        <span className="text-muted">Total Quantity:</span>
        <strong className="text-dark">{formatQty(typeTotalQuantity)}</strong>
        <span className="text-muted ms-3">Total Cost:</span>
        <strong className="text-primary">{formatCost(typeTotalCost)}</strong>
      </div>
    </div>
  )
}

export default memo(BudgetItemsTable)
