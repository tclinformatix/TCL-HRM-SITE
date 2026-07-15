'use client'

import { useMemo } from 'react'
import { Card, CardBody, Col, ProgressBar, Row, Table } from 'react-bootstrap'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatNumber } from '@/utils/numberFormatter'

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

const pct = (part, whole) => (whole > 0 ? Math.min(100, (part / whole) * 100) : 0)

/**
 * Receipt and billing progress against what was ordered.
 *
 * The PO statuses already model PARTIALLY_RECEIVED / PARTIALLY_BILLED, but nothing
 * on the page surfaced how far along a PO actually was.
 */
const PurchaseOrderFulfillmentCard = ({ items = [] }) => {
  const { lines, totalOrdered, totalReceived, totalBilled } = useMemo(() => {
    let totalOrdered = 0
    let totalReceived = 0
    let totalBilled = 0

    const lines = items.map((item) => {
      const ordered = num(item.ordered_quantity)
      const received = num(item.received_quantity)
      const billed = num(item.billed_quantity)
      totalOrdered += ordered
      totalReceived += received
      totalBilled += billed
      return {
        id: item.id,
        name: item.item_name || item.item_sku || '—',
        uom: item.unit_symbol || item.unit_name || '',
        ordered,
        received,
        billed,
        receivedPct: pct(received, ordered),
        billedPct: pct(billed, ordered),
      }
    })

    return { lines, totalOrdered, totalReceived, totalBilled }
  }, [items])

  if (!lines.length) return null

  const receivedPct = pct(totalReceived, totalOrdered)
  const billedPct = pct(totalBilled, totalOrdered)

  return (
    <Card>
      <CardBody className="p-3">
        <h6 className="mb-3 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:box-broken" className="text-primary fs-18" />
          Fulfillment Progress
        </h6>

        <Row className="g-3 mb-3">
          <Col md={6}>
            <div className="d-flex justify-content-between align-items-baseline mb-1">
              <span className="text-muted fs-12">Received</span>
              <span className="fw-semibold font-monospace fs-13">
                {formatNumber(totalReceived)} / {formatNumber(totalOrdered)}{' '}
                <span className="text-muted">({receivedPct.toFixed(1)}%)</span>
              </span>
            </div>
            <ProgressBar now={receivedPct} variant="success" style={{ height: '6px' }} />
          </Col>
          <Col md={6}>
            <div className="d-flex justify-content-between align-items-baseline mb-1">
              <span className="text-muted fs-12">Billed</span>
              <span className="fw-semibold font-monospace fs-13">
                {formatNumber(totalBilled)} / {formatNumber(totalOrdered)}{' '}
                <span className="text-muted">({billedPct.toFixed(1)}%)</span>
              </span>
            </div>
            <ProgressBar now={billedPct} variant="info" style={{ height: '6px' }} />
          </Col>
        </Row>

        <div className="table-responsive">
          <Table size="sm" hover className="mb-0 fs-13 align-middle">
            <thead className="bg-light-subtle">
              <tr className="text-muted">
                <th>Item</th>
                <th className="text-end">Ordered</th>
                <th className="text-end">Received</th>
                <th className="text-end">Billed</th>
                <th style={{ width: '20%' }}>Progress</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id}>
                  <td className="fw-medium">
                    {line.name}
                    {line.uom && <small className="text-muted ms-1">({line.uom})</small>}
                  </td>
                  <td className="text-end font-monospace">{formatNumber(line.ordered)}</td>
                  <td className="text-end font-monospace">
                    <span className={line.received > 0 ? 'text-success fw-semibold' : 'text-muted'}>
                      {formatNumber(line.received)}
                    </span>
                  </td>
                  <td className="text-end font-monospace">
                    <span className={line.billed > 0 ? 'text-info fw-semibold' : 'text-muted'}>
                      {formatNumber(line.billed)}
                    </span>
                  </td>
                  <td>
                    <ProgressBar className="mb-1" style={{ height: '4px' }}>
                      <ProgressBar now={line.receivedPct} variant="success" key="r" />
                    </ProgressBar>
                    <ProgressBar style={{ height: '4px' }}>
                      <ProgressBar now={line.billedPct} variant="info" key="b" />
                    </ProgressBar>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </CardBody>
    </Card>
  )
}

export default PurchaseOrderFulfillmentCard
