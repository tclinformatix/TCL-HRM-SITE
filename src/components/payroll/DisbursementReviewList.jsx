'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Form } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import { fuzzyFilter } from '@/utils/fuzzySearch'
import { methodLabel } from '@/utils/paymentSourceApi'

const PAGE_SIZE = 6

const METHOD_TONE = { BANK: 'primary', CASH: 'success', CHEQUE: 'info' }

const defaultSearchFields = (row) => ({
  fuzzy: [row.employee_full_name],
  literal: [row.id, row.location_name],
  exact: row.id,
})

const initialsOf = (name) => String(name || '?')
  .split(/\s+/).filter(Boolean).slice(0, 2)
  .map((part) => part[0].toUpperCase()).join('')

/**
 * Who the Review step is about to pay, one line each.
 *
 * The totals above it say *how much*; this says *who*, which is what somebody checks last
 * before money moves. A batch can be the whole run, so it is paged, searchable, and split
 * by the two groups worth a second look — part-payments and exceptions — rather than
 * printed as one long table under the totals.
 */
const DisbursementReviewList = ({
  rows,
  payAmountOf,
  owedOf,
  methodOf,
  isException,
  /** Where an exception's money comes from — shown only on exception rows. */
  sourceOf = () => '',
  /** What the search box matches a row on — see `fuzzyFilter`. */
  searchFields = defaultSearchFields,
}) => {
  const [view, setView] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const isPartial = (row) => payAmountOf(row) < owedOf(row) - 0.001

  const counts = useMemo(() => ({
    all: rows.length,
    partial: rows.filter(isPartial).length,
    exception: rows.filter(isException).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [rows, payAmountOf, owedOf, isException])

  const filtered = useMemo(() => fuzzyFilter(
    rows.filter((row) => {
      if (view === 'partial' && !isPartial(row)) return false
      if (view === 'exception' && !isException(row)) return false
      return true
    }),
    search,
    searchFields,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [rows, view, search, payAmountOf, owedOf, isException, searchFields])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  useEffect(() => { setPage(1) }, [view, search])
  useEffect(() => { if (page > pageCount) setPage(pageCount) }, [page, pageCount])

  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const from = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0
  const to = Math.min(page * PAGE_SIZE, filtered.length)

  const tabs = [
    { key: 'all', label: 'Everyone' },
    { key: 'partial', label: 'Part-paid', icon: 'solar:wallet-money-broken' },
    { key: 'exception', label: 'Exceptions', icon: 'solar:user-hand-up-broken' },
  ].filter((tab) => tab.key === 'all' || counts[tab.key] > 0)

  return (
    <div className="border rounded mt-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 pt-3 pb-2">
        <div className="fs-11 text-uppercase text-muted fw-semibold">
          Being paid <span className="text-body">({rows.length})</span>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {tabs.length > 1 && (
            <div className="btn-group btn-group-sm" role="group" aria-label="Filter who is paid">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`btn ${view === tab.key ? 'btn-primary' : 'btn-outline-secondary'} fs-12`}
                  onClick={() => setView(tab.key)}
                >
                  {tab.icon && <IconifyIcon icon={tab.icon} className="me-1" />}
                  {tab.label} <span className="opacity-75">{counts[tab.key]}</span>
                </button>
              ))}
            </div>
          )}
          <div className="position-relative">
            <IconifyIcon
              icon="solar:magnifer-broken"
              className="position-absolute top-50 translate-middle-y text-muted"
              style={{ left: 8 }}
            />
            <Form.Control
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, ID or location"
              style={{ paddingLeft: 28, width: 180 }}
            />
          </div>
        </div>
      </div>

      <div className="px-3">
        {pageRows.length === 0 && (
          <div className="text-center text-muted fs-13 py-4">Nobody matches.</div>
        )}
        {pageRows.map((row) => {
          const amount = payAmountOf(row)
          const owed = owedOf(row)
          const partial = isPartial(row)
          const method = methodOf(row)
          const share = owed > 0 ? Math.min(100, (amount / owed) * 100) : 100
          return (
            <div
              key={row.id}
              className="d-flex align-items-center gap-3 py-2 border-top"
            >
              <div
                className="rounded-circle bg-primary-subtle text-primary fw-semibold d-flex align-items-center justify-content-center flex-shrink-0 fs-12"
                style={{ width: 32, height: 32 }}
              >
                {initialsOf(row.employee_full_name)}
              </div>
              <div className="flex-grow-1 min-w-0">
                <div className="fs-13 fw-semibold text-truncate" title={row.employee_full_name}>
                  {row.employee_full_name}
                </div>
                <div className="fs-12 text-muted text-truncate">
                  <span className="font-monospace">{row.id}</span>
                  {' · '}{row.location_name || 'Unassigned'}
                  {isException(row) && sourceOf(row) && ` · from ${sourceOf(row)}`}
                </div>
              </div>
              <div className="d-none d-sm-flex align-items-center gap-1 flex-shrink-0">
                <Badge bg="" className={`bg-${METHOD_TONE[method] || 'secondary'}-subtle text-${METHOD_TONE[method] || 'secondary'} fs-11`}>
                  {methodLabel(method)}
                </Badge>
                {isException(row) && (
                  <Badge bg="" className="bg-secondary-subtle text-secondary fs-11" title="Paid differently from the batch">
                    Exception
                  </Badge>
                )}
              </div>
              <div className="text-end flex-shrink-0" style={{ minWidth: 130 }}>
                <div className="font-monospace fs-13 fw-semibold">{formatCurrency(amount)}</div>
                {partial ? (
                  <div className="d-flex align-items-center justify-content-end gap-1" title={`${share.toFixed(0)}% of what is owed`}>
                    <div className="progress flex-grow-1" style={{ height: 4, maxWidth: 50 }}>
                      <div className="progress-bar bg-warning" style={{ width: `${share}%` }} />
                    </div>
                    <span className="fs-11 text-warning font-monospace">of {formatCurrency(owed)}</span>
                  </div>
                ) : (
                  <div className="fs-11 text-success">In full</div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="d-flex align-items-center justify-content-between px-3 py-2 border-top bg-light-subtle rounded-bottom">
        <span className="fs-12 text-muted">
          {from}–{to} of {filtered.length}
        </span>
        {pageCount > 1 && (
          <div className="d-flex align-items-center gap-1">
            <AppButton
              size="sm"
              variant="outline-secondary"
              icon="solar:alt-arrow-left-broken"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            />
            <span className="fs-12 text-muted px-2">
              Page {page} of {pageCount}
            </span>
            <AppButton
              size="sm"
              variant="outline-secondary"
              icon="solar:alt-arrow-right-broken"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default DisbursementReviewList
