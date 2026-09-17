'use client'

import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import StatTile from '@/components/dashboard/StatTile'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { canDo } from './inventoryActions'
import { amount } from './inventoryAnalytics'
import { grnsLink, purchaseOrderLink, purchaseOrdersLink, qcLink } from './inventoryLinks'

const dueTone = (days) => {
  if (typeof days !== 'number') return 'secondary'
  if (days < 0) return 'danger'
  if (days <= 7) return 'warning'
  return 'secondary'
}

const dueLabel = (days) => {
  if (typeof days !== 'number') return 'no date'
  if (days < 0) return `${fmtInt(-days)}d late`
  if (days === 0) return 'today'
  return `in ${fmtInt(days)}d`
}

/**
 * Goods on their way in, from purchase orders -- and what is stuck between the
 * dock and the shelf.
 *
 * Order figures are company-wide (a purchase order names no receiving store);
 * the receipt and inspection counts are narrowed to the warehouses this reader
 * may see. "Receive" opens the goods-receipt module's own form here.
 */
const InboundBand = ({ query, widget, exportFilters, companyId, grants, onAction }) => {
  const { value: data } = useLastGood(query.data)
  const open = data?.open || {}
  const receipts = data?.receipts || {}
  const inspections = data?.inspections || {}
  const nextDue = data?.next_due || []
  const waiting = (receipts.awaiting || 0) + (inspections.pending || 0) + (inspections.drafts || 0)
  const canReceive = canDo(grants, 'create_grn')

  return (
    <Card className="h-100 mb-0">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
          <div className="min-w-0">
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Inbound from purchase orders</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              Ordered, approved and not yet received · as at {data?.as_of || 'today'}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            {canReceive && (
              <button type="button" className="btn btn-sm btn-soft-primary py-0 px-2"
                      style={{ fontSize: '0.7rem' }} onClick={() => onAction({ key: 'create_grn' })}>
                Receive goods
              </button>
            )}
            <WidgetExports widget={widget} filters={exportFilters} />
          </div>
        </div>

        <WidgetBoundary bare minHeight={180} status={query.status} error={query.error}
                        onRetry={query.refetch}
                        isEmpty={query.status === 'ready' && !open.orders && !waiting}
                        emptyMessage="Nothing on order"
                        emptyHint="Every approved purchase order has been received.">
          <>
            <Row className="g-2 mb-2">
              <Col xs={6} md={3}>
                <StatTile compact label="On order" value={fmtCompact(amount(open.pending_value) || 0)}
                          sub={`${fmtInt(open.orders || 0)} orders`} icon="solar:cart-large-broken"
                          variant="info" href={purchaseOrdersLink(companyId, { status: 'APPROVED' })} />
              </Col>
              <Col xs={6} md={3}>
                <StatTile compact label="Overdue" value={fmtInt(open.overdue_orders || 0)}
                          sub={`${fmtCompact(amount(open.overdue_value) || 0)} late`} icon="solar:truck-broken"
                          variant={open.overdue_orders > 0 ? 'danger' : 'success'}
                          href={purchaseOrdersLink(companyId, { status: 'APPROVED' })} />
              </Col>
              <Col xs={6} md={3}>
                <StatTile compact label={`Due ${open.due_soon_days || 7} days`} value={fmtInt(open.due_soon_orders || 0)}
                          sub={`${fmtCompact(amount(open.due_soon_value) || 0)} expected`} icon="solar:calendar-mark-broken"
                          variant={open.due_soon_orders > 0 ? 'warning' : 'secondary'}
                          href={purchaseOrdersLink(companyId, { status: 'APPROVED' })} />
              </Col>
              <Col xs={6} md={3}>
                <StatTile compact label="At the dock" value={fmtInt(waiting)}
                          sub={`${fmtInt(receipts.drafts || 0)} draft receipts`} icon="solar:shield-check-broken"
                          variant={waiting > 0 ? 'warning' : 'success'}
                          href={waiting ? qcLink(companyId, { status: 'PENDING_APPROVAL' }) : grnsLink(companyId, { status: 'DRAFT' })} />
              </Col>
            </Row>

            {nextDue.length > 0 && (
              <div className="d-flex flex-column gap-1" style={{ maxHeight: 220, overflowY: 'auto' }}>
                {nextDue.slice(0, 6).map((row) => (
                  <div key={row.id} className="d-flex align-items-center gap-2 px-2 py-1 rounded-3 border">
                    <div className="min-w-0 flex-grow-1">
                      <Link href={purchaseOrderLink(companyId, row.id)}
                            className="fw-semibold text-body text-decoration-none" style={{ fontSize: '0.74rem' }}>
                        {row.po_no}
                      </Link>
                      <span className="text-muted text-truncate d-block" style={{ fontSize: '0.66rem' }}>
                        {row.supplier} · {fmtInt(row.lines)} lines
                      </span>
                    </div>
                    <span className="fw-semibold flex-shrink-0 font-monospace" style={{ fontSize: '0.72rem' }}>
                      {fmtCompact(amount(row.value) || 0)}
                    </span>
                    <Badge bg={`${dueTone(row.days)}-subtle`} text={`${dueTone(row.days)}-emphasis`}
                           className="flex-shrink-0" style={{ fontSize: '0.62rem' }}>
                      {dueLabel(row.days)}
                    </Badge>
                    <Link href={grnsLink(companyId, { purchaseOrder: row.id })}
                          className="text-decoration-none flex-shrink-0 d-none d-sm-inline" style={{ fontSize: '0.66rem' }}>
                      receipts
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default InboundBand
