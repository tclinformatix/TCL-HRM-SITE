'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Badge, Collapse, Table } from 'react-bootstrap'
import Link from 'next/link'
import { useChartTheme } from '../../warehouse-management/components/dashboard/dashboardHelpers'
import { bucketMeta, bucketRowLink, fmtMoney, isMaterial } from './reconHelpers'
import { AppButton, IconifyIcon } from '@/core'

/**
 * VarianceWaterfall — walks the gross variance down to the residual, one named cause
 * at a time, with the source documents for each behind a disclosure.
 *
 * Only leg-B buckets carry a running total. Leg-A and context buckets are listed
 * separately below the walk: they are real findings, but they explain a different
 * comparison, and folding them into the same running total would make the residual
 * look smaller than it is.
 */

const BucketRow = ({ bucket, running, onRoute, canRoute, isDark, companyId }) => {
  const [open, setOpen] = useState(false)
  const meta = bucketMeta(bucket.bucket)
  const material = isMaterial(bucket.amount)
  const hasLines = (bucket.lines || []).length > 0
  const isResidual = bucket.is_residual

  return (
    <>
      <tr
        className={isResidual && material ? 'table-danger' : undefined}
        style={{ cursor: hasLines ? 'pointer' : 'default' }}
        onClick={hasLines ? () => setOpen((o) => !o) : undefined}>
        <td style={{ width: 34 }}>
          {hasLines ? (
            <IconifyIcon icon={open ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'} className="fs-14 text-muted" />
          ) : null}
        </td>
        <td>
          <div className="d-flex align-items-center gap-2">
            <div className={`bg-soft-${meta.variant} text-${meta.variant} p-1 rounded-2 d-flex`}>
              <IconifyIcon icon={meta.icon} className="fs-16" />
            </div>
            <div className="min-w-0">
              <div className="fw-semibold text-dark fs-13">{bucket.label}</div>
              {meta.hint && <div className="text-muted fs-11">{meta.hint}</div>}
            </div>
          </div>
        </td>
        <td className="text-end">
          {bucket.count > 0 && (
            <Badge bg="light" text="dark" className="fw-semibold">
              {bucket.count}
              {bucket.truncated ? '+' : ''}
            </Badge>
          )}
        </td>
        <td className={`text-end font-monospace fw-bold ${material ? `text-${meta.variant}` : 'text-muted'}`}>{fmtMoney(bucket.amount)}</td>
        {running !== undefined && <td className="text-end font-monospace text-secondary fs-12">{fmtMoney(running)}</td>}
        <td className="text-end" onClick={(e) => e.stopPropagation()}>
          {canRoute && material && !isResidual && hasLines && (
            <AppButton size="sm" variant="soft-primary" className="rounded-3 py-0 px-2 fs-11" style={{ height: 'auto' }} onClick={() => onRoute(bucket)}>
              Route
            </AppButton>
          )}
        </td>
      </tr>

      {hasLines && (
        <tr>
          <td colSpan={running !== undefined ? 6 : 5} className="p-0 border-0">
            <Collapse in={open}>
              <div>
                <div className="p-3" style={{ background: isDark ? '#0b1220' : '#f9fafb' }}>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <thead>
                      <tr className="text-muted fs-11 text-uppercase">
                        <th>Detail</th>
                        <th>Date</th>
                        <th className="text-end">Amount</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bucket.lines.map((row, i) => {
                        const link = bucketRowLink(bucket.bucket, row, companyId)
                        return (
                          <tr key={i}>
                            <td className="fs-12">
                              {row.item_name || row.voucher_no || row.account_name || row.stock_status || '—'}
                              {row.voucher_status && (
                                <Badge bg="soft-warning" text="warning" className="ms-2 fs-10">
                                  {row.voucher_status}
                                </Badge>
                              )}
                              {row.warehouse_name && <span className="text-muted ms-2 fs-11">@ {row.warehouse_name}</span>}
                            </td>
                            <td className="fs-12 text-muted">{row.voucher_date || row.date || '—'}</td>
                            <td className="text-end font-monospace fs-12">{fmtMoney(row.amount)}</td>
                            <td className="text-end">
                              {link && (
                                <Link href={link.href} className="btn btn-sm btn-soft-secondary rounded-3 py-0 px-2 fs-11">
                                  {link.label}
                                </Link>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </Table>
                  {bucket.truncated && (
                    <div className="text-muted fs-11 mt-2">
                      Showing the first {bucket.lines.length} of a larger set — the amount above is the full total.
                    </div>
                  )}
                </div>
              </div>
            </Collapse>
          </td>
        </tr>
      )}
    </>
  )
}

const VarianceWaterfall = ({ buckets = [], figures, onRoute, canRoute = false, companyId }) => {
  const { isDark, cardBg, borderColor } = useChartTheme()

  const { walk, diagnostics } = useMemo(() => {
    const legB = buckets.filter((b) => bucketMeta(b.bucket).leg === 'B')
    const rest = buckets.filter((b) => bucketMeta(b.bucket).leg !== 'B')
    // Running total starts at the gross variance and is reduced by each explanation,
    // so the last row lands exactly on the residual.
    let running = Number(figures?.gross_variance || 0)
    const walked = legB.map((b) => {
      if (b.is_residual) return { bucket: b, running: undefined }
      running -= Number(b.amount || 0)
      return { bucket: b, running }
    })
    return { walk: walked, diagnostics: rest }
  }, [buckets, figures])

  const visibleWalk = walk.filter(({ bucket }) => isMaterial(bucket.amount) || bucket.is_residual)
  const visibleDiagnostics = diagnostics.filter((b) => isMaterial(b.amount))

  return (
    <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
      <CardBody className="p-3 p-md-4">
        <div className="mb-3">
          <h5 className="fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Why the two sides differ
          </h5>
          <small className="text-muted">Each cause is removed from the variance in turn. Whatever survives is unexplained.</small>
        </div>

        <Table responsive className="align-middle mb-0">
          <thead>
            <tr className="text-muted fs-11 text-uppercase border-bottom">
              <th />
              <th>Reconciling item</th>
              <th className="text-end">Docs</th>
              <th className="text-end">Amount</th>
              <th className="text-end">Remaining</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr className="border-bottom">
              <td />
              <td className="fw-bold text-dark fs-13">Gross variance (ledger − GL)</td>
              <td />
              <td className="text-end font-monospace fw-bold text-dark">{fmtMoney(figures?.gross_variance)}</td>
              <td />
              <td />
            </tr>
            {visibleWalk.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  Nothing to explain — the ledger and the GL agree.
                </td>
              </tr>
            ) : (
              visibleWalk.map(({ bucket, running }) => (
                <BucketRow
                  key={bucket.bucket}
                  bucket={bucket}
                  running={running}
                  onRoute={onRoute}
                  canRoute={canRoute}
                  isDark={isDark}
                  companyId={companyId}
                />
              ))
            )}
          </tbody>
        </Table>

        {visibleDiagnostics.length > 0 && (
          <>
            <div className="mt-4 mb-2 pt-3 border-top">
              <h6 className="fw-bold text-dark mb-0">Other findings</h6>
              <small className="text-muted">
                Real issues, but they describe the ledger-vs-balance comparison — not the GL variance above, so they are never netted against it.
              </small>
            </div>
            <Table responsive className="align-middle mb-0">
              <tbody>
                {visibleDiagnostics.map((bucket) => (
                  <BucketRow key={bucket.bucket} bucket={bucket} onRoute={onRoute} canRoute={canRoute} isDark={isDark} companyId={companyId} />
                ))}
              </tbody>
            </Table>
          </>
        )}
      </CardBody>
    </Card>
  )
}

export default VarianceWaterfall
