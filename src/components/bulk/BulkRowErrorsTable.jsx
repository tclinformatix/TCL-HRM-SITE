'use client'

/**
 * The failed rows, with the row number from the user's own file and why each failed.
 *
 * Server-paginated deliberately: a 5,000-row import with 400 problems must not push
 * 400 rows of JSON into the browser, and the user only ever reads the first screen
 * before going back to fix their file.
 *
 * `Row #` is the row number **as it appears in their spreadsheet**, which is what
 * makes the report actionable — that guarantee is maintained end-to-end by
 * `bulk_operations/engine/parser.py`.
 */
import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PaginationBar from '@/components/table/PaginationBar'

const PAGE_SIZE = 10

const BulkRowErrorsTable = ({
  api,
  jobId,
  documentLabel = '',
  state = 'invalid',
  /** Section key → sheet title, e.g. { works: 'Works', boq_items: 'BOQ Items' }. Present only for sectioned specs. */
  sectionLabels = null,
}) => {
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!jobId) return
    setLoading(true)
    setError('')
    try {
      const response = await api.rows(jobId, { state, page, pageSize: PAGE_SIZE, search })
      setRows(response?.data || [])
      setPagination(response?.pagination || null)
    } catch (err) {
      setError(err.message || 'Could not load the row results.')
    } finally {
      setLoading(false)
    }
  }, [api, jobId, state, page, search])

  useEffect(() => {
    load()
  }, [load])

  // Debounce the search so typing does not fire a request per keystroke.
  const [searchInput, setSearchInput] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  if (error) {
    return <div className="text-danger fs-13">{error}</div>
  }

  const colCount = 2 + (sectionLabels ? 1 : 0) + (documentLabel ? 1 : 0)

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="fw-semibold fs-13">
          {pagination?.total_count ? `${pagination.total_count} row(s) need attention` : 'Rows'}
        </span>
        <div className="position-relative" style={{ maxWidth: 240 }}>
          <input
            type="search"
            className="form-control form-control-sm ps-4"
            placeholder="Search errors…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <IconifyIcon
            icon="solar:magnifer-broken"
            className="fs-14 text-muted position-absolute top-50 translate-middle-y"
            style={{ left: 8 }}
          />
        </div>
      </div>

      <div className="table-responsive" style={{ maxHeight: 320, overflowY: 'auto' }}>
        <Table size="sm" bordered hover className="mb-0">
          <thead className="sticky-top bg-light">
            <tr>
              <th style={{ width: 70 }}>Row</th>
              {sectionLabels ? <th style={{ width: 130 }}>Sheet</th> : null}
              {documentLabel ? <th style={{ width: 140 }}>{documentLabel}</th> : null}
              <th>What went wrong</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={colCount} className="text-center py-4">
                  <Spinner animation="border" size="sm" /> <span className="ms-1 fs-13">Loading…</span>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="text-center text-muted py-4 fs-13">
                  Nothing to show.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="font-monospace fw-semibold">{row.row_number}</td>
                  {sectionLabels ? (
                    <td className="fs-12">{sectionLabels[row.section] || row.section || '—'}</td>
                  ) : null}
                  {documentLabel ? (
                    <td className="font-monospace fs-12">{row.document_key || '—'}</td>
                  ) : null}
                  <td className="text-danger fs-12">
                    {(row.errors_list || []).length ? (
                      <ul className="mb-0 ps-3">
                        {row.errors_list.map((entry, index) => (
                          <li key={index}>
                            {entry.field ? <strong>{entry.field}: </strong> : null}
                            {entry.message}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      row.commit_error || '—'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      {pagination && pagination.total_pages > 1 ? (
        <div className="mt-2">
          {/* PaginationBar takes `info` + `onPage` (see components/table/PaginationBar.jsx) */}
          <PaginationBar
            compact
            info={{
              currentPage: pagination.current_page,
              totalPage: pagination.total_pages,
              previousPage: pagination.has_previous,
              nextPage: pagination.has_next,
            }}
            onPage={setPage}
          />
        </div>
      ) : null}
    </div>
  )
}

export default BulkRowErrorsTable
