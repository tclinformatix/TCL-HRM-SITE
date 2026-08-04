'use client'

/**
 * Drives one bulk upload job from upload through to import.
 *
 * The backend returns 202 immediately and carries progress on the job row, so this
 * hook's whole job is to poll that row and expose a stage the UI can render. It
 * takes the feature's api object (from `createBulkApi`) so one hook serves every
 * module.
 *
 * Polling follows the pattern already used in
 * `requisition-summarizer/components/TopSheetTab.jsx`: a timer in a ref, an explicit
 * stop, and cleanup on unmount — so navigating away mid-import never leaves an
 * interval running. It backs off after a while: a 5,000-row import should not be
 * polled 400 times.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const FAST_INTERVAL = 1500
const SLOW_INTERVAL = 5000
/** Switch to the slower cadence once a job has been running this long. */
const BACKOFF_AFTER_MS = 30000

/** Stages the modal renders. Derived from job status, never set by hand. */
export const STAGE = {
  CHOOSE: 'choose',
  WORKING: 'working',
  REVIEW: 'review',
  DONE: 'done',
  FAILED: 'failed',
}

const stageForJob = (job) => {
  if (!job) return STAGE.CHOOSE
  switch (job.status) {
    case 'QUEUED':
    case 'PARSING':
    case 'VALIDATING':
    case 'COMMITTING':
      return STAGE.WORKING
    case 'VALIDATED':
      return STAGE.REVIEW
    case 'COMPLETED':
    case 'PARTIAL':
      return STAGE.DONE
    case 'FAILED':
    case 'CANCELLED':
      return STAGE.FAILED
    default:
      return STAGE.CHOOSE
  }
}

export const useBulkUploadJob = (api, { companyId, onCompleted } = {}) => {
  const [job, setJob] = useState(null)
  // Which action is in flight, if any — not just whether one is. The review stage
  // has two competing buttons (Discard, Import); tracking the action by name means
  // only the one the user actually clicked shows a spinner, instead of both.
  const [busyAction, setBusyAction] = useState(null)
  const [error, setError] = useState('')

  const timerRef = useRef(null)
  // The cadence currently in effect. Kept in its own ref because `setInterval`
  // returns a number in the browser, and a number cannot carry a property.
  const intervalRef = useRef(FAST_INTERVAL)
  const startedAtRef = useRef(null)
  const completedRef = useRef(false)
  const onCompletedRef = useRef(onCompleted)

  // Keep the callback fresh without making it a polling dependency — otherwise a
  // parent re-render would restart the interval on every tick.
  useEffect(() => {
    onCompletedRef.current = onCompleted
  }, [onCompleted])

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => stopPolling, [stopPolling])

  const applyJob = useCallback((next) => {
    setJob(next)
    if (!next) return
    const terminal = ['COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'].includes(next.status)
    if (terminal || next.status === 'VALIDATED') {
      stopPolling()
    }
    // Fire the "list needs refreshing" callback exactly once per job.
    if ((next.status === 'COMPLETED' || next.status === 'PARTIAL') && !completedRef.current) {
      completedRef.current = true
      onCompletedRef.current?.(next)
    }
  }, [stopPolling])

  const startPolling = useCallback((jobId) => {
    stopPolling()
    startedAtRef.current = Date.now()

    const tick = async () => {
      try {
        const response = await api.status(jobId)
        const next = response?.data
        if (!next) return
        applyJob(next)

        const elapsed = Date.now() - (startedAtRef.current || Date.now())
        const wanted = elapsed > BACKOFF_AFTER_MS ? SLOW_INTERVAL : FAST_INTERVAL
        // Only re-arm if the job is still running — `applyJob` clears the timer on a
        // terminal status, and re-arming here would restart polling a finished job.
        if (timerRef.current && wanted !== intervalRef.current) {
          stopPolling()
          intervalRef.current = wanted
          timerRef.current = setInterval(tick, wanted)
        }
      } catch (err) {
        // A transient failure should not kill the run; a persistent one will be
        // visible because the job row stops advancing.
        setError(err.message || 'Lost contact with the server.')
        stopPolling()
      }
    }

    intervalRef.current = FAST_INTERVAL
    timerRef.current = setInterval(tick, FAST_INTERVAL)
    tick()
  }, [api, applyJob, stopPolling])

  /** Upload a file and begin polling. */
  const start = useCallback(async (format, { file, spec, strictMode, params } = {}) => {
    setError('')
    setBusyAction('start')
    completedRef.current = false
    try {
      const response = await api.upload(format, {
        file, companyId, spec, strictMode, params,
      })
      const created = response?.data
      applyJob(created)
      if (created?.id) startPolling(created.id)
      return created
    } catch (err) {
      setError(err.message || 'Upload failed.')
      throw err
    } finally {
      setBusyAction(null)
    }
  }, [api, companyId, applyJob, startPolling])

  /** Import the validated rows. `skipInvalid: false` refuses a partial import. */
  const commit = useCallback(async ({ skipInvalid = true } = {}) => {
    if (!job?.id) return null
    setError('')
    setBusyAction('commit')
    try {
      const response = await api.commit(job.id, { skipInvalid })
      const next = response?.data
      applyJob(next)
      startPolling(job.id)
      return next
    } catch (err) {
      setError(err.message || 'Import failed.')
      throw err
    } finally {
      setBusyAction(null)
    }
  }, [api, job?.id, applyJob, startPolling])

  const cancel = useCallback(async () => {
    if (!job?.id) return null
    setBusyAction('cancel')
    try {
      const response = await api.cancel(job.id)
      stopPolling()
      applyJob(response?.data)
      return response?.data
    } catch (err) {
      setError(err.message || 'Could not cancel.')
      throw err
    } finally {
      setBusyAction(null)
    }
  }, [api, job?.id, applyJob, stopPolling])

  const reset = useCallback(() => {
    stopPolling()
    completedRef.current = false
    startedAtRef.current = null
    setJob(null)
    setError('')
    setBusyAction(null)
  }, [stopPolling])

  return {
    job,
    stage: stageForJob(job),
    // Whether *any* action is in flight — for disabling controls elsewhere on the
    // form (e.g. the dropzone). Buttons that can conflict with one another use
    // `busyAction` directly so only the one actually clicked shows its spinner.
    busy: busyAction !== null,
    busyAction,
    error,
    setError,
    start,
    commit,
    cancel,
    reset,
  }
}

export default useBulkUploadJob
