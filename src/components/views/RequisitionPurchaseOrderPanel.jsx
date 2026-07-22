'use client'

import { useEffect, useState } from 'react'
import { Card, Table, Badge, Spinner } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'
import { fulfilmentVariant, humanizeStatus } from './fulfilmentStatus'

/**
 * "What has been ordered against this requisition?" — the procurement counterpart of the
 * material-issue and stock-transfer fulfilment panels, and the reverse of the requisition link
 * shown on a Purchase Order.
 *
 * Fed by the requisition module's own `purchase-orders` endpoint, so a requisition viewer needs
 * no `purchase-order` grants. The link is resolved through
 * `PurchaseOrderLineItems.tagged_requisition_line`, not the stale `Requisition.purchase_order_no`
 * header field — which is routinely NULL even when a PO exists.
 *
 * @param {Function} fetchFn   - (requisitionId) => Promise<{ data: { purchase_orders, line_procurement, raised_for_po, totals } }>
 * @param {string}   recordId  - requisition id
 * @param {string}   companyId - carried into PO links
 */
const Amount = ({ v }) =>
  v != null && v !== '' ? <>{formatAmount(v)}</> : <span className="text-muted">—</span>

const RequisitionPurchaseOrderPanel = ({ fetchFn, recordId, companyId = '' }) => {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!recordId || typeof fetchFn !== 'function') return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetchFn(recordId)
        if (!cancelled) setData(res?.data || null)
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load purchase orders.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [recordId, fetchFn])

  const purchaseOrders = data?.purchase_orders || []
  const lineProcurement = data?.line_procurement || []
  const raisedForPo = data?.raised_for_po || []
  const totals = data?.totals || {}

  return (
    <Card className="mt-3">
      <Card.Header className="d-flex align-items-center justify-content-between py-2">
        <span className="fw-semibold fs-14 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:cart-large-broken" className="fs-18 text-primary" />
          Purchase Orders (Procurement)
        </span>
        {purchaseOrders.length > 0 && (
          <span className="text-muted fs-12">
            {purchaseOrders.length} PO{purchaseOrders.length === 1 ? '' : 's'}
            {' · '}ordered value{' '}
            <span className="font-monospace text-dark fw-semibold">
              <Amount v={totals.ordered_value} />
            </span>
          </span>
        )}
      </Card.Header>

      <Card.Body className="p-0">
        {loading && (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading…
          </div>
        )}

        {!loading && error && (
          <div className="p-3"><InfoAlert variant="danger" className="mb-0">{error}</InfoAlert></div>
        )}

        {!loading && !error && lineProcurement.length > 0 && (
          <div className="p-3 border-bottom">
            <div className="fw-semibold fs-13 mb-2 text-muted">Line Procurement</div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Item</th>
                    <th className="text-end">Requisitioned</th>
                    <th className="text-end">Ordered</th>
                    <th>Order Status</th>
                    <th className="text-end">Received</th>
                    <th>Receive Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lineProcurement.map((l) => (
                    <tr key={l.line_no}>
                      <td className="text-muted fs-12">{l.line_no}</td>
                      <td>
                        <div className="d-flex flex-column">
                          <span className="text-dark">{l.item_name || '—'}</span>
                          {l.item_sku && <small className="text-muted font-monospace">{l.item_sku}</small>}
                        </div>
                      </td>
                      <td className="text-end font-monospace"><Amount v={l.requisition_quantity} /></td>
                      <td className="text-end font-monospace"><Amount v={l.ordered_quantity} /></td>
                      <td>
                        <Badge bg={fulfilmentVariant(l.order_status)} className="fw-normal fs-10">
                          {l.order_status_display || humanizeStatus(l.order_status, 'Not Ordered')}
                        </Badge>
                      </td>
                      <td className="text-end font-monospace"><Amount v={l.received_quantity} /></td>
                      <td>
                        <Badge bg={fulfilmentVariant(l.receive_status)} className="fw-normal fs-10">
                          {l.receive_status_display || humanizeStatus(l.receive_status, 'Not Received')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !error && purchaseOrders.length === 0 && (
          <div className="p-3">
            <InfoAlert className="mb-0">
              {raisedForPo.length > 0
                ? 'This requisition has been raised for a purchase order, but no PO has been created against it yet.'
                : 'No purchase order has been raised against this requisition yet.'}
            </InfoAlert>
          </div>
        )}

        {!loading && !error && purchaseOrders.length > 0 && (
          <div className="table-responsive">
            <Table size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>PO No</th>
                  <th>Vendor</th>
                  <th>Expected Delivery</th>
                  <th className="text-end">Ordered Qty</th>
                  <th className="text-end">Ordered Value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.map((po) => (
                  // DRAFT / PENDING_APPROVAL POs are listed so a freshly raised PO is visible,
                  // but dimmed — only committed POs move the requisition's ordered quantity.
                  <tr
                    key={po.purchase_order_id}
                    className={po.counts_towards_fulfilment === false ? 'opacity-50' : undefined}
                  >
                    <td>
                      <Link
                        href={`/procurement-management/purchase-order/${po.purchase_order_id}?company=${companyId}`}
                        className="text-primary fw-semibold font-monospace fs-12"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {po.po_no}
                      </Link>
                    </td>
                    <td className="text-muted fs-12">{po.supplier_name || '—'}</td>
                    <td className="text-muted fs-12">
                      {po.expected_delivery_date
                        ? new Date(po.expected_delivery_date).toLocaleDateString('en-GB')
                        : '—'}
                    </td>
                    <td className="text-end font-monospace">
                      <Amount
                        v={(po.lines || []).reduce((sum, l) => sum + Number(l.ordered_quantity || 0), 0)}
                      />
                    </td>
                    <td className="text-end font-monospace">
                      <Amount v={po.ordered_value} />
                      {po.currency_code && (
                        <small className="text-muted ms-1 fs-11">{po.currency_code}</small>
                      )}
                    </td>
                    <td>
                      <Badge
                        bg={po.counts_towards_fulfilment === false ? 'warning' : 'success'}
                        className="fw-normal fs-10"
                      >
                        {po.status_display || po.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}

        {!loading && !error && raisedForPo.length > 0 && (
          <div className="px-3 py-2 border-top d-flex flex-wrap align-items-center gap-2">
            <span className="text-muted fs-12">Raised for PO:</span>
            {raisedForPo.map((r) => (
              <Badge key={r.id} bg="light" text="dark" className="border fw-normal fs-11">
                {r.status_display || r.status} · {r.line_item_count} line
                {r.line_item_count === 1 ? '' : 's'}
              </Badge>
            ))}
          </div>
        )}
      </Card.Body>
    </Card>
  )
}

export default RequisitionPurchaseOrderPanel
