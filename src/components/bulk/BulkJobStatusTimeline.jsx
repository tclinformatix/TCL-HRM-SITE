'use client'

/**
 * The step-by-step progress display for an async job.
 *
 * This is the piece that answers "what is happening right now" — the thing the
 * existing bulk uploads in this codebase cannot do at all, because they run inside
 * the request and can only show a spinner. Steps are derived from the job's status,
 * so there is no client-side state to drift out of sync with the server.
 *
 * Generic on purpose: nothing here knows about bulk upload specifically, so any
 * future long-running job can reuse it.
 */
import { ProgressBar, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Ordered stages of a job's life. `match` lists the statuses that mean "here".
 * `waitsForUser` marks a stage that sits idle until the person looking at it acts
 * (e.g. the review pause) — nothing is running, so it must not look like it is.
 */
const STEPS = [
  { key: 'upload', label: 'Uploading', match: [] },
  { key: 'read', label: 'Reading file', match: ['QUEUED', 'PARSING'] },
  { key: 'check', label: 'Checking rows', match: ['VALIDATING'] },
  { key: 'review', label: 'Review', match: ['VALIDATED'], waitsForUser: true },
  { key: 'import', label: 'Importing', match: ['COMMITTING'] },
  { key: 'done', label: 'Completed', match: ['COMPLETED', 'PARTIAL'] },
]

const BulkJobStatusTimeline = ({ job, uploading = false }) => {
  const status = job?.status
  const failed = status === 'FAILED' || status === 'CANCELLED'

  // Where the job has reached, expressed against the STEPS list. STEPS[0] is the
  // upload itself, which is done as soon as we have a job — it has no status of its
  // own to match, so it is only ever passed over on the way to a later step.
  const currentStep = (() => {
    if (uploading || !status) return 0
    const index = STEPS.findIndex((step) => step.match.includes(status))
    return index === -1 ? 0 : index
  })()

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        {STEPS.map((step, index) => {
          const isDone = index < currentStep
          const isActive = index === currentStep && !failed
          const isFailedHere = failed && index === currentStep
          // Active, but nothing is running — the job is sitting still until the
          // user decides. A spinner here would tell them the opposite of the truth.
          const isWaitingOnUser = isActive && step.waitsForUser
          const isCompleted = index === STEPS.length - 1 && step.match.includes(status)

          let icon = 'solar:record-circle-broken'
          let tone = 'text-muted'
          if (isFailedHere) {
            icon = 'solar:close-circle-bold'
            tone = 'text-danger'
          } else if (isDone || isCompleted) {
            icon = 'solar:check-circle-bold'
            tone = 'text-success'
          } else if (isWaitingOnUser) {
            icon = 'solar:pen-2-broken'
            tone = 'text-warning'
          } else if (isActive) {
            tone = 'text-primary'
          }

          return (
            <div key={step.key} className="d-flex align-items-center gap-1">
              {isActive && !isWaitingOnUser && !isCompleted ? (
                <Spinner animation="border" size="sm" variant="primary" style={{ width: 14, height: 14 }} />
              ) : (
                <IconifyIcon icon={icon} className={`fs-16 ${tone}`} />
              )}
              <span className={`fs-12 ${isDone || isActive ? 'fw-semibold' : 'text-muted'} ${isFailedHere ? 'text-danger' : ''}`}>
                {step.label}
              </span>
              {index < STEPS.length - 1 ? (
                <IconifyIcon icon="solar:alt-arrow-right-broken" className="fs-12 text-muted ms-1" />
              ) : null}
            </div>
          )
        })}
      </div>

      <ProgressBar
        now={failed ? 100 : (job?.progress_percent ?? (uploading ? 8 : 0))}
        variant={failed ? 'danger' : status === 'PARTIAL' ? 'warning' : status === 'COMPLETED' ? 'success' : 'primary'}
        animated={!failed && !['COMPLETED', 'PARTIAL', 'VALIDATED'].includes(status)}
        style={{ height: 6 }}
      />

      {/* The backend's own message, verbatim — it is written to be shown. */}
      <div className={`fs-12 mt-2 ${failed ? 'text-danger' : 'text-muted'}`}>
        {uploading && !job
          ? 'Uploading your file…'
          : job?.status_message || 'Waiting…'}
      </div>

      {job?.is_stale && !failed ? (
        <div className="fs-12 text-warning mt-1 d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-14" />
          This job has not reported progress for a while. An administrator can
          recover it with <code className="fs-12">manage.py run_bulk_jobs</code>.
        </div>
      ) : null}
    </div>
  )
}

export default BulkJobStatusTimeline
