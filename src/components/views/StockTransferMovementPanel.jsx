'use client'

import { useEffect, useState } from 'react'
import { Card, Table, Badge, Spinner } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * "What stock received against this document has been moved to another warehouse?"
 *
 * The stock-transfer twin of `MaterialIssueConsumptionPanel`: material delivered by a PO leaves
 * the warehouse either by consumption (material issue) or by inter-warehouse movement, and the
 * PO page needs both halves to tell the full story. Rows come from `StockTransferLineSource`,
 * the receipt-level provenance split, so a FIFO withdrawal spanning several receipts is
 * attributed correctly.
 *
 * Each host page passes its OWN module's API function, so the request is gated by the
 * permission of the page the user is already on rather than requiring `stock-transfer` grants.
 *
 * @param {Function} fetchFn   - (recordId) => Promise<{ data: { rows, totals } }>
 * @param {string}   recordId  - id of the PO / GRN
 * @param {string}   companyId - carried into transfer links
 * @param {string}   title     - card heading
 * @param {string}   emptyText - shown when nothing has been transferred yet
 */
const Amount = ({ v }) =>
  v != null && v !== '' ? <>{formatAmount(v)}</> : <span className="text-muted">—</span>

const StockTransferMovementPanel = ({
  fetchFn,
  recordId,
  companyId = '',
  title = 'Stock Transfers (Movement)',
  emptyText = 'No material received against this document has been transferred to another warehouse yet.',
}) => {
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

  const rows = data?.rows || []
  const totals = data?.totals || {}

  return (
    <Card className="border">
      <Card.Header className="d-flex align-items-center justify-content-between py-2 border-bottom">
        <span className="fw-medium fs-14 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:transfer-horizontal-broken" className="fs-18 text-primary" />
          {title}
        </span>
        {rows.length > 0 && (
          <span className="text-muted fs-12">
            Transferred qty{' '}
            <span className="font-monospace text-dark fw-semibold">
              <Amount v={totals.total_quantity} />
            </span>
            {' · '}value{' '}
            <span className="font-monospace text-dark fw-semibold">
              <Amount v={totals.total_value} />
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

        {!loading && !error && rows.length === 0 && (
          <div className="p-3"><InfoAlert className="mb-0">{emptyText}</InfoAlert></div>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="table-responsive">
            <Table size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Transfer No</th>
                  <th>Date</th>
                  <th>Item</th>
                  <th>From</th>
                  <th>To</th>
                  <th className="text-end">Quantity</th>
                  <th className="text-end">Value</th>
                  <th>Status</th>
                  <th>Voucher</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.stock_transfer_id}-${idx}`}>
                    <td>
                      <Link
                        href={`/inventory-management/stock-transfer/${row.stock_transfer_id}?company=${companyId}`}
                        className="text-primary fw-semibold font-monospace fs-12"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {row.transfer_no}
                      </Link>
                    </td>
                    <td className="text-muted fs-12">
                      {row.transfer_date
                        ? new Date(row.transfer_date).toLocaleDateString('en-GB')
                        : '—'}
                    </td>
                    <td>
                      <div className="d-flex flex-column">
                        <span className="text-dark">{row.item_name || '—'}</span>
                        {row.item_sku && (
                          <small className="text-muted font-monospace">{row.item_sku}</small>
                        )}
                      </div>
                    </td>
                    <td className="text-muted fs-12">{row.source_warehouse_name || '—'}</td>
                    <td className="text-muted fs-12">{row.destination_warehouse_name || '—'}</td>
                    <td className="text-end font-monospace"><Amount v={row.quantity} /></td>
                    <td className="text-end font-monospace"><Amount v={row.total_cost} /></td>
                    <td>
                      <Badge
                        bg={row.is_reversed ? 'secondary' : 'success'}
                        className="fw-normal fs-10"
                      >
                        {row.is_reversed ? 'Reversed' : (row.status_display || row.status)}
                      </Badge>
                    </td>
                    <td>
                      {row.journal_entry ? (
                        <span className="d-inline-flex align-items-center gap-1">
                          <Link
                            href={`/accounting/voucher-details/${row.journal_entry}?company=${companyId}`}
                            className="text-primary fw-semibold font-monospace fs-12"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {row.journal_doc_no || 'View'}
                          </Link>
                          {row.journal_entry_status && (
                            <Badge
                              bg={row.journal_entry_status === 'POSTED' ? 'success' : 'secondary'}
                              className="fw-normal fs-10"
                            >
                              {row.journal_entry_status}
                            </Badge>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted fs-12">—</span>
                      )}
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

export default StockTransferMovementPanel
