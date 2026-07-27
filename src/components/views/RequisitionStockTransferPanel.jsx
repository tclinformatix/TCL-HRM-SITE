'use client'

import { useEffect, useState } from 'react'
import { Card, Table, Badge, Spinner } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'
import { fulfilmentVariant, humanizeStatus } from './fulfilmentStatus'

/** Quantity in accounting format; a dash when there is nothing to show. */
const Amount = ({ v }) =>
  v != null && v !== '' ? <>{formatAmount(v)}</> : <span className="text-muted">—</span>

/**
 * "What has been delivered against this requisition by stock transfer?"
 *
 * The delivery (inter-warehouse) fulfilment counterpart of the material-issue consumption
 * panel. Fed by the requisition module's `stock-transfers` endpoint so a requisition viewer
 * needs no stock-transfer grants.
 *
 * @param {Function} fetchFn   - (requisitionId) => Promise<{ data: { transfers, line_fulfilment } }>
 * @param {string}   recordId  - requisition id
 * @param {string}   companyId - carried into transfer links
 */
const RequisitionStockTransferPanel = ({ fetchFn, recordId, companyId = '' }) => {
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
        if (!cancelled) setError(err?.message || 'Failed to load stock transfers.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [recordId, fetchFn])

  const transfers = data?.transfers || []
  const lineFulfilment = data?.line_fulfilment || []
  const totals = data?.totals || {}

  return (
    <Card className="mt-3">
      <Card.Header className="d-flex align-items-center justify-content-between py-2">
        <span className="fw-semibold fs-14 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:transfer-horizontal-broken" className="fs-18 text-primary" />
          Stock Transfers (Delivery Fulfilment)
        </span>
        {transfers.length > 0 && (
          <span className="text-muted fs-12">
            {transfers.length} transfer{transfers.length === 1 ? '' : 's'}
            {/* Only APPROVED, unreversed transfers moved the requisition's transferred qty. */}
            {totals.counted_transfer_count != null
              && totals.counted_transfer_count !== transfers.length && (
              <span className="ms-1">({totals.counted_transfer_count} counted)</span>
            )}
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

        {!loading && !error && lineFulfilment.length > 0 && (
          <div className="p-3 border-bottom">
            <div className="fw-semibold fs-13 mb-2 text-muted">Line Delivery</div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Item</th>
                    <th className="text-end">Requisitioned</th>
                    <th className="text-end">Transferred</th>
                    <th className="text-end">Pending</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lineFulfilment.map((l) => (
                    <tr key={l.line_no}>
                      <td className="text-muted fs-12">{l.line_no}</td>
                      <td>
                        <div className="d-flex flex-column">
                          <span className="text-dark">{l.item_name || '—'}</span>
                          {l.item_sku && <small className="text-muted font-monospace">{l.item_sku}</small>}
                        </div>
                      </td>
                      <td className="text-end font-monospace">
                        <Amount v={l.requisition_quantity} />
                      </td>
                      <td className="text-end font-monospace">
                        <Amount v={l.transferred_quantity} />
                      </td>
                      <td className="text-end font-monospace text-muted">
                        <Amount v={l.pending_quantity} />
                      </td>
                      <td>
                        <Badge bg={fulfilmentVariant(l.transfer_status)} className="fw-normal fs-10">
                          {l.transfer_status_display || humanizeStatus(l.transfer_status, 'Not Transferred')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !error && transfers.length === 0 && lineFulfilment.length === 0 && (
          <div className="p-3">
            <InfoAlert className="mb-0">No stock has been transferred against this requisition yet.</InfoAlert>
          </div>
        )}

        {!loading && !error && transfers.length > 0 && (
          <div className="table-responsive">
            <Table size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Transfer No</th>
                  <th>Date</th>
                  <th>From</th>
                  <th>To</th>
                  <th className="text-end">Delivered Qty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t) => (
                  // In-flight (DRAFT / PENDING_APPROVAL) and reversed transfers are listed for a
                  // complete trail but dimmed — they have not moved the transferred quantity.
                  <tr
                    key={t.id}
                    className={t.counts_towards_fulfilment === false ? 'opacity-50' : undefined}
                  >
                    <td>
                      <Link
                        href={`/inventory-management/stock-transfer/${t.id}?company=${companyId}`}
                        className="text-primary fw-semibold font-monospace fs-12"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t.transfer_no}
                      </Link>
                    </td>
                    <td className="text-muted fs-12">
                      {t.transfer_date ? new Date(t.transfer_date).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="text-muted fs-12">{t.source_warehouse_name || '—'}</td>
                    <td className="text-muted fs-12">{t.destination_warehouse_name || '—'}</td>
                    <td className="text-end font-monospace fs-12">
                      {/* One transfer can serve several requisition lines — sum what it
                          delivered against this requisition rather than its whole quantity. */}
                      <Amount
                        v={(t.served_lines || []).reduce((sum, l) => sum + Number(l.quantity || 0), 0)}
                      />
                    </td>
                    <td>
                      <Badge
                        bg={
                          t.is_reversed ? 'secondary'
                            : t.counts_towards_fulfilment === false ? 'warning'
                              : 'success'
                        }
                        className="fw-normal fs-10"
                      >
                        {t.is_reversed ? 'Reversed' : (t.status_display || t.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card.Body>
    </Card>
  )
}

export default RequisitionStockTransferPanel
