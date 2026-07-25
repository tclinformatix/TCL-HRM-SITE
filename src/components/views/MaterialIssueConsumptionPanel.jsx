'use client'

import { useEffect, useState } from 'react'
import { Card, Table, Badge, Spinner } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { formatAmount } from '@/utils/numberFormatter'
import { fulfilmentVariant, humanizeStatus } from './fulfilmentStatus'

/** Money/quantity in accounting format; a dash when there is nothing to show. */
const Amount = ({ v }) =>
  v != null && v !== '' ? <>{formatAmount(v)}</> : <span className="text-muted">—</span>

/**
 * "What has been issued against this document?" — the reverse of the source linkage
 * shown on a Material Issue.
 *
 * Shared by the Purchase Order, GRN and Requisition detail pages. Each of those passes
 * its OWN module's API function, so the request is gated by the permission of the page
 * the user is already on rather than requiring `material-issue` grants.
 *
 * @param {Function} fetchFn      - (recordId) => Promise<{ data: { rows, totals, line_fulfilment? } }>
 * @param {string}   recordId     - id of the PO / GRN / requisition
 * @param {string}   companyId    - carried into issue links
 * @param {string}   title        - card heading
 * @param {string}   emptyText    - shown when nothing has been consumed yet
 * @param {boolean}  showQuantity - PO/GRN report consumed quantity; requisitions report documents
 */
const MaterialIssueConsumptionPanel = ({
  fetchFn,
  recordId,
  companyId = '',
  title = 'Material Issues',
  emptyText = 'No material has been issued against this document yet.',
  showQuantity = true,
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
        if (!cancelled) setError(err?.message || 'Failed to load material issues.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [recordId, fetchFn])

  const rows = data?.rows || []
  const totals = data?.totals || {}
  // Per-line store-issue fulfilment (requisition page only): NOT_ISSUED → PARTIALLY_ISSUED
  // → FULLY_ISSUED as approved material issues accumulate against each requisition line.
  const lineFulfilment = data?.line_fulfilment || []

  return (
    <Card className="border">
      <Card.Header className="d-flex align-items-center justify-content-between py-2 border-bottom">
        <span className="fw-medium fs-14 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:box-minimalistic-broken" className="fs-18 text-primary" />
          {title}
        </span>
        {rows.length > 0 && (
          <span className="text-muted fs-12">
            {showQuantity ? (
              <>
                Consumed qty{' '}
                <span className="font-monospace text-dark fw-semibold">
                  <Amount v={totals.total_quantity} />
                </span>
                {' · '}value{' '}
                <span className="font-monospace text-dark fw-semibold">
                  <Amount v={totals.total_value} />
                </span>
              </>
            ) : (
              <>
                {totals.issue_count ?? rows.length} issue
                {(totals.issue_count ?? rows.length) === 1 ? '' : 's'}
                {/* Only APPROVED, unreversed issues moved the requisition's issued quantity —
                    call that out when the panel is also listing in-flight documents. */}
                {totals.counted_issue_count != null
                  && totals.counted_issue_count !== (totals.issue_count ?? rows.length) && (
                  <span className="ms-1">({totals.counted_issue_count} counted)</span>
                )}
              </>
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
          <div className="p-3">
            <InfoAlert variant="danger" className="mb-0">{error}</InfoAlert>
          </div>
        )}

        {!loading && !error && lineFulfilment.length > 0 && (
          <div className="p-3 border-bottom">
            <div className="fw-semibold fs-13 mb-2 text-muted">Line Fulfilment</div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Item</th>
                    <th className="text-end">Requisitioned</th>
                    <th className="text-end">Issued</th>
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
                          {l.item_sku && (
                            <small className="text-muted font-monospace">{l.item_sku}</small>
                          )}
                        </div>
                      </td>
                      <td className="text-end font-monospace">
                        <Amount v={l.requisition_quantity} />
                      </td>
                      <td className="text-end font-monospace">
                        <Amount v={l.issued_quantity} />
                      </td>
                      <td className="text-end font-monospace text-muted">
                        <Amount v={l.pending_quantity} />
                      </td>
                      <td>
                        <Badge bg={fulfilmentVariant(l.issue_status)} className="fw-normal fs-10">
                          {l.issue_status_display || humanizeStatus(l.issue_status, 'Not Issued')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !error && rows.length === 0 && lineFulfilment.length === 0 && (
          <div className="p-3">
            <InfoAlert className="mb-0">{emptyText}</InfoAlert>
          </div>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="table-responsive">
            <Table size="sm" className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Issue No</th>
                  <th>Date</th>
                  {showQuantity && <th>Item</th>}
                  <th>Warehouse</th>
                  <th>Cost Center</th>
                  {showQuantity && <th className="text-end">Quantity</th>}
                  {showQuantity && <th className="text-end">Value</th>}
                  {!showQuantity && <th className="text-end">Issue Value</th>}
                  <th>Status</th>
                  <th>Voucher</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  // In-flight (DRAFT / PENDING_APPROVAL) and reversed issues are listed so the
                  // trail is complete, but dimmed — they have not moved the requisition's
                  // issued quantity. `counts_towards_fulfilment` is absent on the PO/GRN feeds,
                  // which only ever return consumed rows, so undefined must read as counted.
                  <tr
                    key={`${row.material_issue_id}-${idx}`}
                    className={row.counts_towards_fulfilment === false ? 'opacity-50' : undefined}
                  >
                    <td>
                      <Link
                        href={`/inventory-management/material-issue/${row.material_issue_id}?company=${companyId}`}
                        className="text-primary fw-semibold font-monospace fs-12"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {row.issue_no}
                      </Link>
                    </td>
                    <td className="text-muted fs-12">
                      {row.issue_date
                        ? new Date(row.issue_date).toLocaleDateString('en-GB')
                        : '—'}
                    </td>
                    {showQuantity && (
                      <td>
                        <div className="d-flex flex-column">
                          <span className="text-dark">{row.item_name || '—'}</span>
                          {row.item_sku && (
                            <small className="text-muted font-monospace">{row.item_sku}</small>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="text-muted fs-12">{row.warehouse_name || '—'}</td>
                    <td className="text-muted fs-12">{row.cost_center_name || '—'}</td>
                    {showQuantity && (
                      <td className="text-end font-monospace">
                        <Amount v={row.quantity} />
                      </td>
                    )}
                    <td className="text-end font-monospace">
                      <Amount v={showQuantity ? row.total_cost : row.issue_value_base} />
                    </td>
                    <td>
                      <Badge
                        bg={
                          row.is_reversed ? 'secondary'
                            : row.counts_towards_fulfilment === false ? 'warning'
                              : 'success'
                        }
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

export default MaterialIssueConsumptionPanel
