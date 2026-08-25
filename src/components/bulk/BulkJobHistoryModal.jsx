'use client'

/**
 * Past bulk jobs for a feature.
 *
 * This closes the biggest gap in the existing bulk uploads in this codebase: there,
 * the results live only in the HTTP response, so a page refresh loses the record of
 * what was imported and what failed. Here the job rows are durable, so the error
 * report is still downloadable days later.
 */
import { useCallback, useEffect, useState } from 'react'
import { Modal, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PaginationBar from '@/components/table/PaginationBar'
import { showToast } from '@/utils/toast'

const PAGE_SIZE = 10

const formatWhen = (value) => {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}

const BulkJobHistoryModal = ({ show, onHide, api, company, title = 'Bulk Upload History' }) => {
  const [jobs, setJobs] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!show || !company) return
    setLoading(true)
    setError('')
    try {
      const response = await api.history(company, { page, pageSize: PAGE_SIZE })
      setJobs(response?.data || [])
      setPagination(response?.pagination || null)
    } catch (err) {
      const msg = err.message || 'Could not load the upload history.'
      setError(msg)
      showToast(msg, 'danger')
    } finally {
      setLoading(false)
    }
  }, [api, company, page, show])

  useEffect(() => { load() }, [load])

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error ? <div className="text-danger fs-13 mb-2">{error}</div> : null}
        <div className="table-responsive">
          <Table size="sm" bordered hover className="mb-0">
            <thead className="bg-light">
              <tr>
                <th>When</th>
                <th>What</th>
                <th>Format</th>
                <th>Status</th>
                <th className="text-end">Rows</th>
                <th className="text-end">Imported</th>
                <th className="text-end">Failed</th>
                <th>By</th>
                <th style={{ width: 60 }} />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-4">
                    <Spinner animation="border" size="sm" />
                    <span className="ms-2 fs-13">Loading…</span>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4 fs-13">
                    No bulk uploads yet for this company.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="fs-12 text-nowrap">{formatWhen(job.created_at)}</td>
                    <td className="fs-12">
                      {job.spec_label}
                      {job.kind === 'SUBMIT' ? (
                        <span className="text-muted"> (bulk submit)</span>
                      ) : null}
                      {job.original_filename ? (
                        <div className="text-muted fs-12 text-truncate" style={{ maxWidth: 220 }}>
                          {job.original_filename}
                        </div>
                      ) : null}
                    </td>
                    <td className="fs-12">{job.format_display}</td>
                    <td>
                      <StatusBadge value={job.status} status_display={job.status_display} />
                      {job.status_message ? (
                        <div className="text-muted fs-12" style={{ maxWidth: 260 }}>
                          {job.status_message}
                        </div>
                      ) : null}
                    </td>
                    <td className="text-end font-monospace fs-12">{job.total_rows}</td>
                    <td className="text-end font-monospace fs-12 text-success">{job.committed_rows}</td>
                    <td className="text-end font-monospace fs-12 text-danger">
                      {(job.failed_rows || 0) + (job.invalid_rows || 0)}
                    </td>
                    <td className="fs-12">{job.created_by_name || '—'}</td>
                    <td className="text-center">
                      {job.has_error_report ? (
                        <AppButton
                          variant="soft-secondary"
                          title="Download error report"
                          onClick={() => api.downloadErrorReport(job.id).catch((err) =>
                            showToast(err.message || 'Could not download the report.', 'danger'))}
                        >
                          <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
                        </AppButton>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>

        {pagination && pagination.total_pages > 1 ? (
          <div className="mt-2">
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
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="secondary" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default BulkJobHistoryModal
