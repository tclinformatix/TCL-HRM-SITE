'use client'

/**
 * Past bulk jobs for a feature.
 *
 * This closes the biggest gap in the existing bulk uploads in this codebase: there,
 * the results live only in the HTTP response, so a page refresh loses the record of
 * what was imported and what failed. Here the job rows are durable, so the error
 * report is still downloadable days later.
 *
 * Two things here exist for jobs that nobody in this browser started. The
 * assistant creates imports of its own, and they arrive at VALIDATED the same
 * as any other — checked, nothing written, waiting on a person:
 *
 * * **`focusJobId`** opens this modal already scrolled to one job and already
 *   expanded. It is what the `?bulk_job=` in an assistant's redirect resolves
 *   to, so "they are being checked in ERP" ends on the screen where that is
 *   visible instead of leaving the user to find it.
 * * **the rows expand in place.** A row of counts is not enough to confirm an
 *   import on; see `BulkJobRowsPanel`.
 */
import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PaginationBar from '@/components/table/PaginationBar'
import { showToast } from '@/utils/toast'
import BulkJobRowsPanel from './BulkJobRowsPanel'

const PAGE_SIZE = 10

/**
 * Statuses where ERP is still working, so the numbers on screen will change.
 *
 * `VALIDATED` is deliberately not one of them: that is ERP finished and
 * waiting for a person, which is a resting state no amount of polling moves.
 */
const WORKING = new Set(['QUEUED', 'PARSING', 'VALIDATING', 'COMMITTING'])

/** Slow enough not to hammer ERP, fast enough that a short job resolves
    while the user is still looking at it. */
const POLL_MS = 2000

const formatWhen = (value) => {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}

const BulkJobHistoryModal = ({
  show, onHide, api, company, title = 'Bulk Upload History',
  /** Called after a job's rows are imported from here, so the page behind
      the modal can reload its list. */
  onCompleted,
  /** Open expanded on this job and scroll to it — see the note above. */
  focusJobId = null,
  /** Passed straight through to the row tables for specs that have them. */
  documentLabel = '',
  sectionLabels = null,
}) => {
  const [jobs, setJobs] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  // Whether a load has *finished*. `loading` starts false, so an effect that
  // waits on `!loading` runs once against an empty list before the first
  // request has even gone out -- which is how the focused job was missed on
  // every first open.
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  // The job currently being imported, so its own button spins rather than
  // every row's.
  const [committing, setCommitting] = useState(null)
  // The job whose rows are open. One at a time: two open row tables is two
  // scrolling regions inside a modal, and neither ends up readable.
  const [expanded, setExpanded] = useState(null)
  const focusRow = useRef(null)
  // Which job to open on. Seeded from the prop, but **state**, because a retry
  // moves it: the corrected rows are a new job and that is the one the person
  // now cares about. Reading the prop directly meant the URL's `bulk_job` won
  // every time and the modal snapped back to the job they had just fixed.
  const [focus, setFocus] = useState(null)
  // Whether the current focus has already been honoured. Without this,
  // collapsing the row would re-expand it on the next render and the row would
  // refuse to close.
  const focused = useRef(null)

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
      setLoaded(true)
    }
  }, [api, company, page, show])

  useEffect(() => { load() }, [load])

  // Reset when the modal closes, so reopening it from the page's own button
  // does not land on whatever the assistant pointed at last time.
  useEffect(() => {
    if (!show) {
      focused.current = null
      setFocus(null)
      setExpanded(null)
      setPage(1)
      setLoaded(false)
    }
  }, [show])

  // The prop seeds the focus and then stops governing it.
  useEffect(() => {
    if (show && focusJobId) setFocus(String(focusJobId))
  }, [show, focusJobId])

  // Land on the job the caller named. It is the newest job for this feature
  // whenever the assistant has just created it, so page one holds it; if it
  // does not, the note under the header says so rather than silently opening
  // nothing.
  useEffect(() => {
    if (!show || !focus || !loaded) return
    if (focused.current === focus) return
    focused.current = focus
    if (jobs.some((job) => String(job.id) === String(focus))) {
      setExpanded(String(focus))
      // After paint, so the row and its panel both have a height to scroll to.
      requestAnimationFrame(() => {
        focusRow.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      })
    }
  }, [show, focus, jobs, loaded])

  // Keep reloading while anything on screen is mid-flight.
  //
  // This matters most on arrival. The assistant redirects here the moment ERP
  // accepts the rows, which is *before* ERP has checked them — so without this
  // the user lands on a job marked "Queued", an expanded panel reading
  // "Nothing to show", and no reason to think refreshing would help. Jobs that
  // have settled poll nothing, so an ordinary history modal is one request.
  useEffect(() => {
    if (!show || loading) return undefined
    if (!jobs.some((job) => WORKING.has(job.status))) return undefined
    const timer = setTimeout(() => { load() }, POLL_MS)
    return () => clearTimeout(timer)
  }, [show, loading, jobs, load])

  const missingFocus = Boolean(
    focus && loaded && !loading
    && !jobs.some((job) => String(job.id) === String(focus)),
  )

  // Import the valid rows of a job that is sitting at VALIDATED.
  //
  // `skipInvalid: true` matches what the upload modal does from its own
  // review step: the rows ERP could not validate stay out, and the error
  // report beside this button is how somebody sees why.
  const confirmJob = useCallback(async (job) => {
    setCommitting(job.id)
    try {
      await api.commit(job.id, { skipInvalid: true })
      showToast('Importing the valid rows…', 'success')
      await load()
      onCompleted?.(job)
    } catch (err) {
      showToast(err.message || 'Those rows could not be imported.', 'danger')
    } finally {
      setCommitting(null)
    }
  }, [api, load, onCompleted])

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {missingFocus ? (
          <div className="alert alert-warning py-2 px-3 fs-13 mb-2">
            That import is not on this page of the history — it may belong to a
            different company or have been started some time ago.
          </div>
        ) : null}
        <div className="table-responsive">
          <Table size="sm" bordered hover className="mb-0">
            <thead className="bg-light">
              <tr>
                <th style={{ width: 30 }} />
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
                  <td colSpan={10} className="text-center py-4">
                    <Spinner animation="border" size="sm" />
                    <span className="ms-2 fs-13">Loading…</span>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4 fs-13">
                    No bulk uploads yet for this company.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => {
                  const isOpen = expanded === String(job.id)
                  const isFocus = String(job.id) === String(focus)
                  return (
                  <Fragment key={job.id}>
                  <tr
                    ref={isFocus ? focusRow : null}
                    className={isFocus ? 'table-active' : undefined}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setExpanded(isOpen ? null : String(job.id))}
                    title={isOpen ? 'Hide the rows' : 'Show what this will and will not create'}
                  >
                    <td className="text-center">
                      <IconifyIcon
                        icon={isOpen ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
                        className="fs-16 text-muted"
                      />
                    </td>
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
                      {/* Says the two rows are one attempt. Without it a
                          corrected re-run looks like somebody importing the
                          same file twice. */}
                      {job.retry_of ? (
                        <div className="text-muted fs-12">
                          <IconifyIcon icon="solar:refresh-broken" className="fs-12 me-1" />
                          corrected rows from an earlier import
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
                    <td className="text-center" onClick={(event) => event.stopPropagation()}>
                      {/* A job that has been checked and is waiting for a
                          person is finishable from here.

                          Without this the history modal is read-only, and a
                          job that reached VALIDATED by any route other than
                          this session's own upload modal could not be
                          finished at all — the rows are checked, the button
                          that imports them lives in component state on a
                          modal that has since closed, and the only way back
                          was to upload the file again. That is the state
                          every AI-created import lands in. */}
                      {job.status === 'VALIDATED' ? (
                        <AppButton
                          variant="soft-primary"
                          title="Import the valid rows"
                          disabled={committing === job.id}
                          onClick={() => confirmJob(job)}
                        >
                          {committing === job.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                          )}
                        </AppButton>
                      ) : null}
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
                  {isOpen ? (
                    <tr>
                      <td colSpan={10} className="p-0">
                        <BulkJobRowsPanel
                          /* Remount when the job moves on. The row tables
                             fetch on their own arguments, none of which
                             change as ERP works, so a panel opened on a
                             QUEUED job would sit on "Nothing to show" even
                             after the rows had been checked. */
                          key={`${job.id}-${job.status}`}
                          api={api}
                          job={job}
                          documentLabel={documentLabel}
                          sectionLabels={sectionLabels}
                          // A retry is a new job, so the history has a new row
                          // to show — and it is the one the person now cares
                          // about, so open on it.
                          onRetried={(created) => {
                            // Move the focus onto the retry and let the effect
                            // expand and scroll to it once the list reloads.
                            if (created?.id) setFocus(String(created.id))
                            setExpanded(null)
                            setPage(1)
                            load()
                          }}
                        />
                      </td>
                    </tr>
                  ) : null}
                  </Fragment>
                  )
                })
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
