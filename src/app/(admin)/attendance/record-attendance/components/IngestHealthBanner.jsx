'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { attendanceRecordApi } from '../utils/attendanceRecordApi'
import { guideAnchor } from '@/guidance/anchor'

/**
 * Says out loud when attendance ingestion has stopped.
 *
 * This is deliberately driven by the page load rather than by a background job. Celery
 * beat died at 04:15 one morning and nothing reported it — nothing scheduled *could*,
 * because a monitor beat runs dies together with beat. The gap was found a day later by
 * a person noticing that one employee's punches looked wrong, by which point a whole
 * morning of punches for the entire company had never been fetched.
 *
 * So the check runs where the failure cannot hide it: in the request the user just made.
 * Silent on a healthy system, and it never blocks the page — if the health call itself
 * fails, the banner simply stays hidden rather than adding a second error to the screen.
 */

const SEVERITY_STYLES = {
  critical: { variant: 'danger', icon: 'solar:danger-triangle-bold', label: 'Attendance sync is not running' },
  warning: { variant: 'warning', icon: 'solar:shield-warning-broken', label: 'Attendance sync is falling behind' },
}

const REFRESH_MS = 2 * 60 * 1000

const IngestHealthBanner = () => {
  const [health, setHealth] = useState(null)
  const [dismissed, setDismissed] = useState(false)
  const [showDetail, setShowDetail] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await attendanceRecordApi.getIngestHealth()
      setHealth(data)
      // A problem that comes back after being dismissed is a new problem, not the same
      // one the user waved away — otherwise dismissing once hides it forever.
      if (data && !data.healthy) {
        setDismissed((wasDismissed) => (health?.severity === data.severity ? wasDismissed : false))
      }
    } catch {
      /* Health is advisory. A failure here must not add noise to the page. */
    }
    // `health` is read inside only to compare severities; re-creating the callback on
    // every health change would restart the interval below on every poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  if (!health || health.healthy || dismissed) return null

  const style = SEVERITY_STYLES[health.severity] || SEVERITY_STYLES.warning
  const affected = (health.companies || []).filter((c) => c.severity !== 'ok')

  return (
    <Alert {...guideAnchor('record-attendance.health')} variant={style.variant} className="d-flex align-items-start gap-2 mb-3" onClose={() => setDismissed(true)} dismissible>
      <IconifyIcon icon={style.icon} className="fs-20 flex-shrink-0 mt-1" />
      <div className="flex-grow-1">
        <div className="fw-semibold">{style.label}</div>
        <div className="fs-13">
          {affected.length === 1
            ? affected[0].detail
            : `${affected.length} companies are not ingesting attendance normally.`}
        </div>

        <div className="fs-12 mt-1 text-body-secondary">
          Attendance shown below may be missing recent punches until this is resolved.
        </div>

        {affected.length > 0 && (
          <>
            <Button
              variant="link"
              size="sm"
              className="p-0 mt-1 text-decoration-none fw-medium"
              onClick={() => setShowDetail((open) => !open)}
              aria-expanded={showDetail}>
              {showDetail ? 'Hide details' : 'Show details'}
            </Button>

            <Collapse in={showDetail}>
              <div className="mt-2">
                {affected.map((company) => (
                  <div key={company.company_id} className="mb-2">
                    <div className="fw-semibold fs-13">{company.company_name}</div>
                    <div className="fs-12 text-body-secondary">
                      Last poll {company.last_poll_age} · last reconcile {company.last_reconcile_age} ·{' '}
                      {company.punches_today} punch(es) today
                    </div>
                    <ul className="mb-0 ps-3 fs-12">
                      {(company.issues || []).map((issue) => (
                        <li key={issue.code}>{issue.message}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Collapse>
          </>
        )}
      </div>
    </Alert>
  )
}

export default IngestHealthBanner
