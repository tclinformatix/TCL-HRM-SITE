'use client'

import { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ChartPanel from '@/components/planning/ChartPanel'

/**
 * Milestones on a time axis.
 *
 * A three-row table tells you the dates; it does not tell you that two of them
 * sit inside the next six weeks while the third is a year out. The rail places
 * every milestone between the schedule's planning start and end, marks today,
 * and colours each by status — the reading the table cannot give.
 */

const STATUS = {
  achieved: { variant: 'success', icon: 'solar:check-circle-bold' },
  at_risk: { variant: 'warning', icon: 'solar:danger-triangle-bold' },
  missed: { variant: 'danger', icon: 'solar:close-circle-bold' },
  upcoming: { variant: 'secondary', icon: 'solar:flag-bold' },
}

const MilestoneTimeline = ({ milestones = [], schedule, projectCode }) => {
  const rail = useMemo(() => {
    const dates = milestones.map((m) => m.target_date).filter(Boolean).map((d) => new Date(d))
    if (schedule?.planning_start_date) dates.push(new Date(schedule.planning_start_date))
    if (schedule?.planning_end_date) dates.push(new Date(schedule.planning_end_date))
    if (dates.length < 2) return null

    const min = new Date(Math.min(...dates))
    const max = new Date(Math.max(...dates))
    const span = max - min
    if (span <= 0) return null

    const at = (d) => ((new Date(d) - min) / span) * 100
    const now = Date.now()
    return {
      min,
      max,
      today: now >= min && now <= max ? ((now - min) / span) * 100 : null,
      points: milestones
        .filter((m) => m.target_date)
        .map((m) => ({ ...m, left: at(m.target_date) }))
        .sort((a, b) => a.left - b.left),
    }
  }, [milestones, schedule])

  if (!rail || rail.points.length === 0) return null

  const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

  return (
    <ChartPanel
      title="Milestone timeline"
      subtitle={`${rail.points.length} milestones · ${fmt(rail.min)} → ${fmt(rail.max)}`}
      scope={projectCode}
      className="mb-3">
      <div className="d-flex justify-content-between text-muted mb-4" style={{ fontSize: '0.68rem' }}>
        <span>{fmt(rail.min)}</span>
        <span>{fmt(rail.max)}</span>
      </div>

      <div className="position-relative" style={{ height: '46px' }}>
        {/* the rail */}
        <div className="position-absolute w-100 rounded-pill"
          style={{ top: '7px', height: '4px', backgroundColor: 'var(--bs-border-color)' }} />

        {/* today */}
        {rail.today !== null && (
          <div className="position-absolute" style={{ left: `${rail.today}%`, top: 0 }} title="Today">
            <div className="bg-dark" style={{ width: '2px', height: '18px', opacity: 0.4, transform: 'translateX(-1px)' }} />
          </div>
        )}

        {rail.points.map((m, i) => {
          const cfg = STATUS[(m.status || '').toLowerCase()] || STATUS.upcoming
          // A milestone on the first or last day would centre its label half
          // outside the card, so the ends anchor their labels inward instead.
          const edge = m.left < 8 ? 'start' : m.left > 92 ? 'end' : 'center'
          const shift = { start: 'translateX(0)', end: 'translateX(-100%)', center: 'translateX(-50%)' }[edge]
          return (
            <div
              key={m.id || m.name}
              className={`position-absolute d-flex flex-column align-items-${edge === 'center' ? 'center' : edge}`}
              // Labels alternate high/low so neighbouring milestones do not
              // print on top of each other on a crowded programme.
              style={{ left: `${m.left}%`, top: i % 2 ? '20px' : 0, transform: shift, maxWidth: '130px' }}>
              <IconifyIcon icon={cfg.icon} className={`text-${cfg.variant}`}
                style={{
                  fontSize: '1rem',
backgroundColor: 'var(--bs-body-bg)',
borderRadius: '50%',
                  transform: { start: 'translateX(-50%)', end: 'translateX(50%)', center: 'none' }[edge],
                }} />
              <span className={`text-truncate text-${edge} lh-sm mt-1`} style={{ fontSize: '0.66rem', maxWidth: '130px' }}
                title={`${m.name} — ${m.target_date}`}>
                {m.name}
              </span>
            </div>
          )
        })}
      </div>
    </ChartPanel>
  )
}

export default MilestoneTimeline
