import { useCallback, useEffect, useRef, useState } from 'react'
import { summarizerApi } from '../utils/summarizerApi'

const FAST_POLL_MS = 1500
const SLOW_POLL_MS = 5000
const BACKOFF = 1.35

const progressSignature = (job) =>
  job ? `${job.state}|${job.items_done ?? 0}|${(job.completed_ids || []).length}|${(job.current || []).join(',')}` : ''

/**
 * Follows a summarize run for one date.
 *
 * Polls quickly while progress is moving and backs off to 5s while a slow (CPU)
 * call is generating, pauses entirely while the browser tab is hidden, and stops
 * the moment the run ends — so a long run costs a handful of cheap cache reads,
 * not a request every second for ten minutes.
 *
 * onProgress(newlyCompletedIds) fires as projects finish; onFinished(job) once.
 */
const useSummarizeJob = ({ date, enabled = true, onProgress, onFinished }) => {
  const [job, setJob] = useState(null)
  const [starting, setStarting] = useState(false)
  const timer = useRef(null)
  const delay = useRef(FAST_POLL_MS)
  const lastSignature = useRef('')
  const seenCompleted = useRef(new Set())
  const running = useRef(false)
  const resumeOnVisible = useRef(false)
  const callbacks = useRef({ onProgress, onFinished })
  callbacks.current = { onProgress, onFinished }

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const poll = useCallback(async () => {
    stop()
    if (typeof document !== 'undefined' && document.hidden) {
      resumeOnVisible.current = true
      return
    }
    resumeOnVisible.current = false
    let next
    try {
      next = await summarizerApi.getSummarizeStatus(date)
    } catch {
      timer.current = setTimeout(poll, SLOW_POLL_MS)
      return
    }
    setJob(next)

    const fresh = (next.completed_ids || []).filter((id) => !seenCompleted.current.has(id))
    fresh.forEach((id) => seenCompleted.current.add(id))
    // A finished run found on first load is history, not progress: the tab loads its list anyway.
    if (fresh.length && (next.is_running || running.current)) callbacks.current.onProgress?.(fresh)

    if (!next.is_running) {
      if (running.current) callbacks.current.onFinished?.(next)
      running.current = false
      return
    }
    running.current = true
    const signature = progressSignature(next)
    delay.current = signature !== lastSignature.current ? FAST_POLL_MS : Math.min(SLOW_POLL_MS, delay.current * BACKOFF)
    lastSignature.current = signature
    timer.current = setTimeout(poll, delay.current)
  }, [date, stop])

  // Pick up a run that is already going (another tab, another user, a reload).
  useEffect(() => {
    if (!enabled || !date) return undefined
    seenCompleted.current = new Set()
    running.current = false
    setJob(null)
    poll()
    return stop
  }, [date, enabled, poll, stop])

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && resumeOnVisible.current && !timer.current) {
        delay.current = FAST_POLL_MS
        poll()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [poll])

  const start = useCallback(
    async ({ force = false, headerIds = null } = {}) => {
      setStarting(true)
      try {
        const response = await summarizerApi.summarize(date, { force, headerIds })
        seenCompleted.current = new Set()
        running.current = true
        lastSignature.current = ''
        delay.current = FAST_POLL_MS
        setJob({ state: 'QUEUED', is_running: true, total: 0, items_done: 0, projects: [] })
        timer.current = setTimeout(poll, 600)
        return response
      } finally {
        setStarting(false)
      }
    },
    [date, poll],
  )

  const isRunning = Boolean(job?.is_running)
  return { job, isRunning, starting, start }
}

export default useSummarizeJob
