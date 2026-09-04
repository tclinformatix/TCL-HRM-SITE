'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, Table } from 'react-bootstrap'
import Link from 'next/link'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { voucherApi } from '../../../voucher-management/utils/voucherApi'

/**
 * The HRM documents a payroll voucher covers.
 *
 * A per-employee voucher covers one thing, and the Source Document panel above already says
 * what it is. A consolidated one — a legacy opening-balance backfill, a batch disbursement —
 * covers hundreds, and without this it is an anonymous wall of employee-tagged lines with
 * nothing to open behind any of them. This is the answer to "which loans is this?".
 *
 * The voucher payload carries only the first page, because serialising five hundred rows into
 * every voucher detail response would slow the page down for the ninety-nine percent of
 * vouchers that cover one document. The rest are fetched on demand.
 */
const HrmDocumentsSection = ({ entry, companyId }) => {
  const initial = entry?.hrm_documents || {}
  const total = initial.count || 0

  const [rows, setRows] = useState(initial.results || [])
  const [loading, setLoading] = useState(false)

  // A different voucher means a different set — reset rather than append to the last one's.
  useEffect(() => {
    setRows(entry?.hrm_documents?.results || [])
  }, [entry?.id, entry?.hrm_documents])

  const loadMore = useCallback(async () => {
    setLoading(true)
    try {
      const data = await voucherApi.getHrmDocuments(entry.id, { offset: rows.length, limit: 100 })
      setRows((previous) => [...previous, ...(data.results || [])])
    } catch {
      // A related-documents panel is an aid. Failing to extend it must not take the page
      // down, and the rows already shown stay valid.
    } finally {
      setLoading(false)
    }
  }, [entry?.id, rows.length])

  // A voucher covering exactly one document says nothing here that Source Document does not.
  if (!total || total <= 1) return null

  return (
    <Card>
      <Card.Header className="d-flex align-items-center justify-content-between">
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:documents-broken" className="me-2 fs-18 text-primary" />
          <h5 className="mb-0">Payroll Documents</h5>
        </div>
        <span className="badge badge-soft-primary">{total} covered</span>
      </Card.Header>
      <Card.Body className="p-0">
        <div style={{ maxHeight: 420, overflowY: 'auto' }}>
          <Table hover responsive className="mb-0 align-middle">
            <thead className="table-light position-sticky top-0">
              <tr>
                <th>Document</th>
                <th>Employee</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.source_model}-${row.source_id}`}>
                  <td>
                    <Link
                      href={`/${row.frontend_route}`}
                      target="_blank"
                      className="text-decoration-underline"
                    >
                      {row.source_label || row.source_id}
                    </Link>
                    <div className="text-muted small">{row.source_type}</div>
                  </td>
                  <td className="font-monospace small">{row.employee_id || '—'}</td>
                  <td className="text-end font-monospace">{formatAmount(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Card.Body>
      {rows.length < total && (
        <Card.Footer className="text-center">
          <AppButton variant="soft-primary" size="sm" onClick={loadMore} disabled={loading}>
            {loading ? 'Loading…' : `Show more (${total - rows.length} remaining)`}
          </AppButton>
        </Card.Footer>
      )}
    </Card>
  )
}

export default HrmDocumentsSection
