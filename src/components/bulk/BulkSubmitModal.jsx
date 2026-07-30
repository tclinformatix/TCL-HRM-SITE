'use client'

/**
 * Submit a selection of draft documents for approval, one job.
 *
 * Reuses the same job machinery as bulk upload — `useBulkUploadJob`'s polling,
 * `BulkJobStatusTimeline`, the row table — because a submit *is* a bulk job on the
 * backend (`kind='SUBMIT'`). The only difference is that it starts from ids the user
 * ticked rather than from a file.
 *
 * Per-document isolation is the point: a company with no configured signatory engine
 * fails that document with the existing friendly message while the rest go through.
 * So the result view lists outcomes per document rather than a single verdict.
 */
import { useCallback, useEffect, useState } from 'react'
import { Alert, Modal, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BulkJobStatusTimeline from './BulkJobStatusTimeline'

const TERMINAL = ['COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED']

const BulkSubmitModal = ({
  show,
  onHide,
  api,
  company,
  /** The spec key that owns the documents, e.g. 'grn-po'. */
  spec,
  /** Ids of the selected draft rows. */
  ids = [],
  /** What the documents are called, for the copy. */
  documentLabel = 'document',
  title = 'Bulk Submit for Approval',
  onCompleted,
}) => {
  const [job, setJob] = useState(null)
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const plural = ids.length === 1 ? documentLabel : `${documentLabel}s`
  const finished = job && TERMINAL.includes(job.status)

  useEffect(() => {
    if (show) return
    setJob(null)
    setRows([])
    setError('')
    setBusy(false)
  }, [show])

  // Poll while the job runs. Deliberately simple: a submit is a handful of
  // documents, so there is no backoff to tune.
  useEffect(() => {
    if (!job?.id || finished) return
    const timer = setInterval(async () => {
      try {
        const response = await api.status(job.id)
        if (response?.data) setJob(response.data)
      } catch (err) {
        setError(err.message || 'Lost contact with the server.')
        clearInterval(timer)
      }
    }, 1500)
    return () => clearInterval(timer)
  }, [api, job?.id, finished])

  // Load the per-document outcomes once the job is done.
  useEffect(() => {
    if (!job?.id || !finished) return
    let cancelled = false
    api.rows(job.id, { state: 'all', pageSize: 100 })
      .then((response) => { if (!cancelled) setRows(response?.data || []) })
      .catch(() => { /* the counters still tell the story */ })
    if (job.status === 'COMPLETED' || job.status === 'PARTIAL') onCompleted?.(job)
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, job?.id, finished])

  const start = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const response = await api.bulkSubmit({ companyId: company, spec, ids })
      setJob(response?.data || null)
    } catch (err) {
      setError(err.message || 'Could not start the submission.')
    } finally {
      setBusy(false)
    }
  }, [api, company, spec, ids])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{title}</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {error ? <Alert variant="danger" className="fs-13">{error}</Alert> : null}

        {!job ? (
          <>
            <div className="fs-14 mb-2">
              Submit <strong>{ids.length}</strong> draft {plural} for approval.
            </div>
            <Alert variant="info" className="fs-12 py-2 mb-0">
              <ul className="mb-0 ps-3">
                <li>Each {documentLabel} is submitted on its own — if one fails, the
                  others still go through and you get told which failed and why.</li>
                <li>Only drafts can be submitted. Anything already submitted is
                  rejected before the job starts.</li>
              </ul>
            </Alert>
          </>
        ) : (
          <>
            <BulkJobStatusTimeline job={job} />
            {finished ? (
              <div className="table-responsive mt-3" style={{ maxHeight: 320 }}>
                <Table size="sm" bordered hover className="mb-0">
                  <thead className="bg-light sticky-top">
                    <tr>
                      <th style={{ width: 60 }}>#</th>
                      <th>Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="text-center text-muted py-3 fs-13">
                          {job.status_message}
                        </td>
                      </tr>
                    ) : (
                      rows.map((row) => (
                        <tr key={row.id}>
                          <td className="font-monospace">{row.row_number}</td>
                          <td className="fs-12">
                            {row.commit_state === 'COMMITTED' ? (
                              <span className="text-success d-inline-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:check-circle-broken" className="fs-14" />
                                {row.created_object_label}
                              </span>
                            ) : (
                              <span className="text-danger">{row.commit_error || '—'}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            ) : (
              <div className="text-center text-muted fs-13 mt-3">
                <Spinner animation="border" size="sm" className="me-2" />
                Working through the selection…
              </div>
            )}
          </>
        )}
      </Modal.Body>

      <Modal.Footer className="d-flex justify-content-between align-items-center">
        <div>
          {job ? <StatusBadge value={job.status} status_display={job.status_display} /> : null}
        </div>
        <div className="d-flex gap-2">
          {!job ? (
            <>
              <AppButton variant="secondary" onClick={onHide}>Cancel</AppButton>
              <AppButton
                variant="success"
                icon="solar:file-send-broken"
                onClick={start}
                loading={busy}
                disabled={!ids.length || !company}
              >
                Submit {ids.length} {plural}
              </AppButton>
            </>
          ) : (
            <AppButton variant="primary" onClick={onHide} disabled={!finished}>
              {finished ? 'Done' : 'Run in background'}
            </AppButton>
          )}
        </div>
      </Modal.Footer>
    </Modal>
  )
}

export default BulkSubmitModal
