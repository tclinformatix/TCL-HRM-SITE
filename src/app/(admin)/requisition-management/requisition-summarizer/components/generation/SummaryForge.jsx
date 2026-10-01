'use client'

import { memo, useEffect, useMemo, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatDuration } from '../../utils/formatters'

const RING_RADIUS = 52
const RING_LENGTH = 2 * Math.PI * RING_RADIUS
const MESSAGE_MS = 2800

const MODE_CHIPS = {
  gpu: { icon: 'solar:bolt-bold-duotone', label: 'GPU accelerated', tone: 'success' },
  hybrid: { icon: 'solar:cpu-bolt-bold-duotone', label: 'GPU + CPU', tone: 'info' },
  cpu: { icon: 'solar:cpu-bold-duotone', label: 'CPU mode', tone: 'warning' },
  hosted: { icon: 'solar:cloud-bolt-bold-duotone', label: 'Hosted model', tone: 'success' },
  configured: { icon: 'solar:settings-bold-duotone', label: 'Fixed concurrency', tone: 'secondary' },
  offline: { icon: 'solar:shield-check-bold-duotone', label: 'Exact template mode', tone: 'secondary' },
}

const LANE_STATES = {
  queued: { icon: 'solar:clock-circle-linear', label: 'Queued' },
  thinking: { icon: 'solar:pen-new-round-bold-duotone', label: 'Writing' },
  done: { icon: 'solar:check-circle-bold', label: 'Ready' },
  reused: { icon: 'solar:bolt-circle-bold', label: 'Unchanged, reused' },
  kept: { icon: 'solar:pen-2-bold', label: 'Manual edit kept' },
  fallback: { icon: 'solar:shield-check-bold', label: 'Exact figures kept' },
  failed: { icon: 'solar:danger-circle-bold', label: 'Kept previous' },
}

const buildMessages = (job) => {
  const messages = []
  const items = job?.items_pending || job?.items || 0
  const projects = job?.total || 0
  if (items) messages.push(`Reading ${items} line item${items === 1 ? '' : 's'} across ${projects} project${projects === 1 ? '' : 's'}`)
  messages.push('Weaving quantities, units and rates into each line')
  ;(job?.current || []).slice(0, 3).forEach((name) => messages.push(`Writing the summary for ${name}`))
  messages.push('Cross-checking every amount against the sheet')
  if (job?.skipped) messages.push(`Reusing ${job.skipped} unchanged summar${job.skipped === 1 ? 'y' : 'ies'}, no work needed`)
  if (job?.mode === 'cpu') messages.push('Running on CPU: slower, but steady')
  return messages
}

/**
 * The generation stage shown in place of the top sheet while a run is going.
 * Every number on it is live: the ring is items written, the lane is each
 * project's real state, the ETA comes from the placement the server measured.
 */
const SummaryForge = ({ job, dateLabel }) => {
  const [tick, setTick] = useState(0)
  const [clock, setClock] = useState(0)

  useEffect(() => {
    const rotate = setInterval(() => setTick((n) => n + 1), MESSAGE_MS)
    const second = setInterval(() => setClock((n) => n + 1), 1000)
    return () => {
      clearInterval(rotate)
      clearInterval(second)
    }
  }, [])

  const queued = !job || job.state === 'QUEUED' || !job.projects?.length
  const pending = job?.items_pending || 0
  const percent = pending ? Math.min(100, Math.round(((job.items_done || 0) / pending) * 100)) : queued ? 0 : 100
  const messages = useMemo(() => buildMessages(job), [job])
  const message = queued ? 'Warming up the summarizer…' : messages[tick % messages.length]
  const mode = MODE_CHIPS[job?.mode]

  // The server's elapsed is only as fresh as the last poll; count seconds locally between polls.
  const [anchor, setAnchor] = useState({ elapsed: 0, clock: 0 })
  useEffect(() => {
    setAnchor({ elapsed: job?.elapsed || 0, clock })
  }, [job?.elapsed]) // eslint-disable-line react-hooks/exhaustive-deps
  const elapsed = anchor.elapsed + (clock - anchor.clock)
  const remaining = job?.estimated_seconds ? Math.max(0, job.estimated_seconds - elapsed) : null

  const projects = job?.projects || []
  const counts = projects.reduce((acc, p) => ({ ...acc, [p.state]: (acc[p.state] || 0) + 1 }), {})

  return (
    <div className="rs-forge" role="status" aria-live="polite">
      <div className="rs-forge__stage">
        <div className="rs-forge__orb-wrap">
          <div className="rs-forge__orb" aria-hidden="true">
            <span className="rs-forge__spark rs-forge__spark--1" />
            <span className="rs-forge__spark rs-forge__spark--2" />
            <span className="rs-forge__spark rs-forge__spark--3" />
          </div>
          <svg className="rs-forge__ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle className="rs-forge__ring-track" cx="60" cy="60" r={RING_RADIUS} />
            <circle
              className="rs-forge__ring-value"
              cx="60"
              cy="60"
              r={RING_RADIUS}
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - percent / 100)}
            />
          </svg>
          <div className="rs-forge__percent">
            <span className="rs-forge__percent-value">{percent}</span>
            <span className="rs-forge__percent-unit">%</span>
          </div>
        </div>

        <div className="rs-forge__copy">
          <span className="rs-kicker-badge mb-2">
            <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="fs-14" />
            Writing top sheet · {dateLabel}
          </span>
          <h5 key={message} className="rs-forge__message mb-2">
            {message}
            <span className="rs-forge__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </h5>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {mode && (
              <span className={`rs-forge__chip rs-forge__chip--${mode.tone}`}>
                <IconifyIcon icon={mode.icon} className="fs-14" />
                {mode.label}
                {job?.concurrency > 1 ? ` · ${job.concurrency} in parallel` : ''}
              </span>
            )}
            {pending > 0 && (
              <span className="rs-forge__chip">
                <IconifyIcon icon="solar:list-check-bold-duotone" className="fs-14" />
                {job.items_done || 0}/{pending} lines written
              </span>
            )}
            <span className="rs-forge__chip">
              <IconifyIcon icon="solar:stopwatch-bold-duotone" className="fs-14" />
              {formatDuration(elapsed)}
              {remaining === null ? '' : remaining >= 1 ? ` · ~${formatDuration(remaining)} left` : ' · finishing up'}
            </span>
          </div>
          {job?.message && <div className="rs-forge__note mt-2">{job.message}</div>}
        </div>
      </div>

      {projects.length > 0 && (
        <div className="rs-forge__lane">
          <div className="rs-forge__lane-head">
            <span>Projects</span>
            <span className="text-muted">
              {['done', 'reused', 'kept', 'fallback', 'failed']
                .filter((s) => counts[s])
                .map((s) => `${counts[s]} ${LANE_STATES[s].label.toLowerCase()}`)
                .join(' · ') || 'Starting…'}
            </span>
          </div>
          <div className="rs-forge__chips">
            {projects.map((project, index) => {
              const state = LANE_STATES[project.state] || LANE_STATES.queued
              return (
                <span
                  key={project.id}
                  className={`rs-lane-chip rs-lane-chip--${project.state}`}
                  style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
                  title={`${project.name}: ${state.label}`}
                >
                  <IconifyIcon icon={state.icon} className="fs-14 flex-shrink-0" />
                  <span className="text-truncate">{project.name}</span>
                </span>
              )
            })}
          </div>
        </div>
      )}

      <div className="rs-forge__skeleton" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <div key={row} className="rs-forge__skeleton-row">
            <span style={{ width: '4%' }} />
            <span style={{ width: '14%' }} />
            <span style={{ width: `${46 - row * 7}%` }} />
            <span style={{ width: '10%' }} />
            <span style={{ width: '10%' }} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default memo(SummaryForge)
