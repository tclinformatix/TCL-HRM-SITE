'use client'

import { Card, CardBody, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtQty, fmtMoney } from './dashboardHelpers'

/**
 * RecentMovementsList — compact feed of the latest ledger movements. Inbound rows
 * show a green up-arrow with quantity_in; outbound rows a red down-arrow with
 * quantity_out. Reversals are flagged.
 */
const RecentMovementsList = ({ movements = [], title = 'Recent Stock Movements', showWarehouse = true }) => {
  return (
    <Card className="border shadow-none rounded-4 h-100">
      <CardBody className="p-4">
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:history-broken" className="text-primary fs-20" />
          <h5 className="card-title fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>{title}</h5>
        </div>

        {movements && movements.length > 0 ? (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr className="text-muted text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}>
                  <th className="border-0">Date</th>
                  <th className="border-0">Item</th>
                  {showWarehouse && <th className="border-0">Warehouse</th>}
                  <th className="border-0">Movement</th>
                  <th className="border-0 text-end">Qty</th>
                  <th className="border-0 text-end">Value</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => {
                  const isIn = Number(m.quantity_in) > 0
                  return (
                    <tr key={m.id}>
                      <td className="text-muted">{m.date}</td>
                      <td>
                        <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: 180 }}>{m.item_name}</div>
                        <div className="text-muted font-monospace" style={{ fontSize: '0.68rem' }}>{m.item_sku}</div>
                      </td>
                      {showWarehouse && <td className="text-muted text-truncate" style={{ maxWidth: 140 }}>{m.warehouse_name}</td>}
                      <td>
                        <span className="d-inline-flex align-items-center gap-1">
                          <span className="text-truncate" style={{ maxWidth: 150 }} title={m.movement_type_display}>{m.movement_type_display}</span>
                          {m.is_reversal && <Badge bg="secondary-subtle" className="text-secondary-emphasis" style={{ fontSize: '0.6rem' }}>REV</Badge>}
                        </span>
                      </td>
                      <td className="text-end">
                        <span className={`fw-semibold d-inline-flex align-items-center gap-1 justify-content-end ${isIn ? 'text-success' : 'text-danger'}`}>
                          <IconifyIcon icon={isIn ? 'solar:arrow-up-broken' : 'solar:arrow-down-broken'} className="fs-14" />
                          {fmtQty(isIn ? m.quantity_in : m.quantity_out)}
                        </span>
                      </td>
                      <td className="text-end font-monospace text-dark">{fmtMoney(m.total_cost)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-4 text-muted small">No recent movements.</div>
        )}
      </CardBody>
    </Card>
  )
}

export default RecentMovementsList
