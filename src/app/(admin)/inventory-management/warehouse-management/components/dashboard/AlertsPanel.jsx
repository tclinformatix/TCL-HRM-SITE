'use client'

import { Card, CardBody, Badge } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtInt, fmtQty, balanceHref } from './dashboardHelpers'

/**
 * AlertsPanel — the warnings hub. Summarizes the count-based warnings at the top
 * (low-stock / out-of-stock / reorder / quarantine / rejected) and lists the most
 * urgent low-stock items below. Each summary chip deep-links to the stock list
 * pre-filtered to the matching status, so the button and the page agree.
 */
const AlertBadge = ({ icon, label, value, variant, href }) => {
  const body = (
    <div className={`d-flex align-items-center justify-content-between p-2 rounded-3 border border-${variant}-subtle bg-${variant}-subtle h-100`}>
      <div className="d-flex align-items-center gap-2 min-w-0">
        <IconifyIcon icon={icon} className={`text-${variant} fs-18 flex-shrink-0`} />
        <span className={`fw-semibold text-${variant}-emphasis text-truncate`} style={{ fontSize: '0.76rem' }}>{label}</span>
      </div>
      <span className={`fw-bold text-${variant}-emphasis flex-shrink-0`} style={{ fontSize: '1rem' }}>{value}</span>
    </div>
  )
  return href ? <Link href={href} className="text-decoration-none d-block h-100">{body}</Link> : body
}

const AlertsPanel = ({ kpis = {}, lowStockItems = [], companyId, warehouseId, reorderHref }) => {
  const stockList = (status) => balanceHref(companyId, { status, warehouse: warehouseId })

  const alerts = [
    { key: 'low', icon: 'solar:danger-triangle-broken', label: 'Low Stock', value: fmtInt(kpis.low_stock_count || 0), variant: 'warning', href: stockList('AVAILABLE') },
    { key: 'out', icon: 'solar:box-broken', label: 'Out of Stock', value: fmtInt(kpis.out_of_stock_count || 0), variant: 'danger', href: stockList('AVAILABLE') },
    { key: 'reorder', icon: 'solar:cart-plus-broken', label: 'Reorder', value: fmtInt(kpis.reorder_count || 0), variant: 'primary', href: reorderHref },
    { key: 'quar', icon: 'solar:hourglass-broken', label: 'Quarantine', value: fmtInt(kpis.quarantine_lines || 0), variant: 'warning', href: stockList('QUARANTINE') },
    { key: 'rej', icon: 'solar:close-circle-broken', label: 'Rejected', value: fmtInt(kpis.rejected_lines || 0), variant: 'danger', href: stockList('REJECTED') },
  ]

  return (
    <Card className="border shadow-none rounded-4 h-100">
      <CardBody className="p-3 p-md-4 d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="card-title fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontFamily: 'Outfit, sans-serif' }}>
            <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-20" /> Stock Warnings
          </h5>
        </div>

        <div className="row g-2 mb-3">
          {alerts.map((a) => (
            <div key={a.key} className="col-6 col-xl-4">
              <AlertBadge {...a} />
            </div>
          ))}
        </div>

        <div className="flex-grow-1 d-flex flex-column">
          <small className="text-muted fw-semibold text-uppercase d-block mb-2" style={{ letterSpacing: '0.05em', fontSize: '0.68rem' }}>
            Most Urgent Shortfalls
          </small>
          {lowStockItems && lowStockItems.length > 0 ? (
            <div className="d-flex flex-column gap-2 flex-grow-1" style={{ maxHeight: 240, overflowY: 'auto' }}>
              {lowStockItems.map((it) => (
                <div key={it.item_id} className="d-flex align-items-center justify-content-between p-2 rounded-3 border">
                  <div className="min-w-0">
                    <div className="fw-semibold text-truncate text-dark" style={{ fontSize: '0.8rem' }}>{it.name}</div>
                    <div className="text-muted font-monospace text-truncate" style={{ fontSize: '0.7rem' }}>{it.sku}</div>
                  </div>
                  <div className="text-end flex-shrink-0 ms-2">
                    <Badge bg="warning-subtle" className="text-warning-emphasis fw-semibold">
                      {fmtQty(it.available_qty)} / {fmtQty(it.min_stock_level)} {it.base_uom_symbol || ''}
                    </Badge>
                    <div className="text-danger fw-semibold mt-1" style={{ fontSize: '0.68rem' }}>
                      Short {fmtQty(it.shortfall)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-muted flex-grow-1 d-flex flex-column align-items-center justify-content-center">
              <IconifyIcon icon="solar:check-circle-broken" className="fs-32 text-success mb-2" />
              <span className="small">No shortfalls — every stocked item is above its minimum.</span>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  )
}

export default AlertsPanel
